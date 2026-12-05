# Hosted Free acceptance
The previous rejection was a fixture mismatch, not a demonstrated application defect: the fixture omitted status; staging defaults to Awaiting Signature, whereas app/create and the atomic RPC explicitly insert Draft. Updated the fixture to send Draft without changing/disabling any guard.
Hosted authenticated SQL now accepts three Free draft saves, rejects the fourth with the expected quota error, evaluates deferred constraints, rolls back, and verifies the synthetic auth user is absent after rollback. PASS.
Scope: SQL authenticated-role acceptance, not HTTP/JWT transport or concurrent hosted acceptance. No committed fixtures, production changes, or billing changes. Existing build/browser evidence remains applicable; no app source changed.
Next: hosted Starter atomic RPC/lifecycle/concurrency acceptance and REST cache checks, followed by release gates.
