"""Owner isolation, admission, and real concurrent replay on a fresh disposable localhost PostgreSQL.
No production connection parameters, hosted data or third-party Python packages. Use PG_BIN for local binaries.
"""
import json
import os
from pathlib import Path
import shutil
import socket
import subprocess
import tempfile
import time
import uuid
import secrets
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[1]
MIG = ROOT / "supabase" / "migrations"
BIN = Path(os.environ.get("PG_BIN") or (Path(shutil.which("pg_ctl")).parent if shutil.which("pg_ctl") else "C:/Program Files/PostgreSQL/18/bin"))
ID = lambda: str(uuid.uuid4())
A, B, CA, CB, IA, IB = (ID() for _ in range(6))
def literal(s):
    return "'" + s.replace("'", "''") + "'"
def js(x):
    return literal(json.dumps(x)) + "::jsonb"

def run(root):
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = str(sock.getsockname()[1])
    password = secrets.token_hex(32)
    env = {k:v for k,v in os.environ.items() if not k.startswith("PG")}
    env.update(PGHOST="127.0.0.1", PGPORT=port, PGDATABASE="postgres", PGUSER="inq_test",
               PGPASSWORD=password, PGCLIENTENCODING="UTF8", PGCONNECT_TIMEOUT="5")
    def proc(cmd, args, inp="", check=True, timeout=30):
        if cmd == "pg_ctl":
            # A server child may inherit capture pipes on Windows. Never wait for its pipe EOF.
            with (root / "control.log").open("a", encoding="utf-8") as log:
                return subprocess.run([str(BIN / cmd), *args],stdin=subprocess.DEVNULL,stdout=log,stderr=log,env=env,
                                      timeout=timeout,check=True,creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
        out = subprocess.run([str(BIN / cmd), *args], input=inp, text=True, capture_output=True, env=env,
                             timeout=timeout, encoding="utf-8", errors="replace",
                             creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
        if check and out.returncode:
            raise RuntimeError(f"{cmd}: {out.stderr[-1600:]} {out.stdout[-800:]}")
        return out
    data = root / "data"
    passfile = root / "one-use-auth"
    passfile.write_text(password+"\n", encoding="ascii")
    proc("initdb",["-D",str(data),"-U","inq_test","--auth=scram-sha-256","--pwfile="+str(passfile),"--locale=C","-E","UTF8","--no-sync"],timeout=90)
    passfile.unlink()
    options = "-h 127.0.0.1 -p " + port
    if os.name != "nt": options += " -k " + str(root)
    def sql(text, state=None):
        result = proc("psql",["-X","-v","ON_ERROR_STOP=1","-qAt"],"\\set VERBOSITY verbose\n"+text,check=False)
        if state:
            assert result.returncode and state in result.stderr, (state,result.stderr)
            return
        assert result.returncode == 0, result.stderr
        return result.stdout.strip()
    def actor(who): return "set role authenticated; set request.jwt.claim.sub = '"+who+"'; "
    def manage(who, fields):
        return "select public.workspace_inquiry_manage("+js(dict(expectedActorId=who,**fields))+");"
    def public(h,p):
        arg="null::jsonb" if p is None else js(p)
        return "select public.public_inquiry_service("+literal(h)+","+arg+");"
    try:
        proc("pg_ctl",["start","-D",str(data),"-w","-t","20","-l",str(root/"postgres.log"),"-o",options])
        sql("""create role anon; create role authenticated; create role service_role bypassrls;
            create schema auth; create table auth.users(id uuid primary key);
            create function auth.uid() returns uuid language sql stable as $$
             select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
            grant usage on schema auth to anon,authenticated,service_role;
            create table public.sow_documents(id uuid primary key, user_id uuid);""")
        for migration in ("20261118000000_connected_workspace.sql","20261118020000_workspace_scheduling.sql",
                          "20261118050000_workspace_crm.sql","20261205010000_project_inquiries.sql"):
            sql((MIG/migration).read_text(encoding="utf-8-sig"))
        fields=[{"id":"q1","label":"Requested service","required":True}]
        for owner,client,intake in ((A,CA,IA),(B,CB,IB)):
            sql(f"insert into auth.users values('{owner}'); insert into workspace_clients(id,owner_id,name) values('{client}','{owner}','Synthetic client');"
                f"insert into workspace_scheduling_intakes(id,owner_id,title,consent,fields,version) values('{intake}','{owner}','Project inquiry','I agree to share this request.',{js(fields)},1);")
        command=dict(action="publish",intakeId=IA,operationId=ID())
        sql(actor(B)+manage(B,command),"P0002")
        link=json.loads(sql(actor(A)+manage(A,command)))
        assert json.loads(sql(actor(A)+manage(A,command)))==link
        sql(actor(A)+manage(A,dict(command,intakeId=IB)),"40001")
        h=link["handle"]; assert len(h)==64
        svc="set role service_role; "
        definition=json.loads(sql(svc+public(h,None)))
        assert set(definition)=={"title","consent","fields","version"} and definition["fields"]==fields
        sql("set role anon; "+public(h,None),"42501")
        sql(actor(A)+public(h,None),"42501")
        for role in ("anon","authenticated","service_role"):
            sql(f"set role {role}; update workspace_inquiries set answers='{{}}';","42501")
        sql("set role anon; select * from workspace_inquiries;","42501")
        sql(svc+"select * from workspace_inquiries;","42501")
        print("PASS explicit publication, owner role/operation constraints, service-only public schema",flush=True)
        sub=dict(operationId=ID(),version=1,name="Example requester",email="synthetic@example.invalid",brief="Design an illustrated sign",answers={"q1":"Illustration"},consented=True)
        for patch,err in [({"answers":{}},"22023"),({"answers":{"q2":"No"}},"22023"),({"consented":False},"22023"),
                          ({"version":2},"40001"),({"brief":"\t\n"},"22023"),({"email":"not-email"},"22023"),
                          ({"ownerId":B},"22023"),({"operationId":None},"22023"),({"answers":{"q1":None}},"22023")]:
            sql(svc+public(h,dict(sub,**patch)),err)
        # Hold the first transaction open *after* its write; observe its sleep before another backend attempts the same action.
        def overlap(first, second):
            label="inquiry_race_"+uuid.uuid4().hex[:12]
            with ThreadPoolExecutor(2) as pool:
                one=pool.submit(sql,"begin; set application_name="+literal(label)+"; "+first+"select pg_sleep(1.2); commit;")
                for _ in range(30):
                    if sql("select exists(select 1 from pg_stat_activity where application_name="+literal(label)+" and wait_event='PgSleep');")=="t": break
                    if one.done(): raise AssertionError("first transaction never reached pause: "+str(one.result()))
                    time.sleep(.025)
                else: raise AssertionError("first transaction not observed")
                two=pool.submit(sql,second)
                return one.result(),two.result()
        r1,r2=overlap(svc+public(h,sub),svc+public(h,sub))
        assert json.loads(r1)==json.loads(r2)=={"received":True}
        sql(svc+public(h,dict(sub,brief="other")),"40001")
        assert sql(actor(B)+"select count(*) from workspace_inquiries;")=="0"
        assert sql(actor(B)+"select count(*) from workspace_inquiry_links;")=="0"
        assert sql(actor(A)+"select count(*) from workspace_inquiries;")=="1"
        receipt=json.loads(sql(actor(A)+"select to_jsonb(i) from workspace_inquiries i;"))
        assert receipt["form_snapshot"]==definition and receipt["status"]=="new" and receipt["answers"]==sub["answers"]
        assert sql("select count(*) from workspace_crm_opportunities;")=="0"
        accept=dict(action="accept",clientId=CA,title="Illustrated sign inquiry",inquiryId=receipt["id"])
        sql(actor(B)+manage(B,accept),"P0002"); sql(actor(A)+manage(A,dict(accept,clientId=CB)),"23503")
        assert sql(actor(A)+"select status from workspace_inquiries;")=="new"
        a1,a2=overlap(actor(A)+manage(A,accept),actor(A)+manage(A,accept))
        assert json.loads(a1)==json.loads(a2) and json.loads(a1)["status"]=="accepted"
        sql(actor(A)+manage(A,dict(accept,title="Changed title")),"40001")
        assert sql("select count(*) from workspace_crm_opportunities where stage='lead' and amount_minor is null;")=="1"
        assert sql("select count(*) from workspace_crm_activity;")=="1"
        assert sql("select count(*) from workspace_projects;")=="0"
        print("PASS validation, owner-isolated snapshot, concurrent submit and CRM accept replay; failed routing preserves inquiry",flush=True)
        throttle=lambda tok,ident,write: f"select public.public_inquiry_throttle('{tok}','{ident}',{write});"
        assert sql(svc+throttle("0"*64,"1"*64,"true"))=="f"
        assert sql("select count(*) from workspace_inquiry_limits;")=="0"
        assert sql(svc+throttle(h,"1"*64,"true")*11).splitlines()==["t"]*10+["f"]
        assert sql(svc+throttle(h,"1"*64,"false"))=="t"
        for _ in range(29): sql(svc+public(h,dict(sub,operationId=ID())))
        sql(svc+public(h,dict(sub,operationId=ID())),"53300")
        assert json.loads(sql(svc+public(h,sub)))=={"received":True}
        disable=dict(action="disable",linkId=link["id"])
        sql(actor(B)+manage(B,disable),"P0002")
        off=json.loads(sql(actor(A)+manage(A,disable))); assert off=={"id":link["id"],"active":False}
        assert json.loads(sql(actor(A)+manage(A,command)))["active"] is False
        sql(svc+public(h,None),"P0002");sql(svc+public(h,dict(sub,operationId=ID())),"P0002")
        assert sql(actor(A)+"select count(*) from workspace_inquiries;")=="30"
        print("PASS identity/link rate caps, recover at capacity, owner-only disable and preserved receipts",flush=True)
    finally:
        if (data/"postmaster.pid").exists():
            proc("pg_ctl",["stop","-D",str(data),"-w","-t","20","-m","fast"])

if __name__=="__main__":
    # Only the randomly allocated test directory is ever removed, after shutdown. Existing databases are never used.
    with tempfile.TemporaryDirectory(prefix="mfh-inquiry-local-") as tmp:
        run(Path(tmp))
