import {randomBytes} from 'node:crypto';
import {validHandle} from '../../lib/publicBooking';
import {inquiryDocument} from '../../lib/server/inquiryDocument';

export const dynamic='force-dynamic';
// A static shell without the site's analytics, feedback widget or authenticated layout.
export function GET(request:Request,{params}:{params:{token:string}}){
 const headers:Record<string,string>={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
 if(process.env.PUBLIC_INQUIRY_ENABLED!=='true'||!validHandle(params.token)||new URL(request.url).search)
   return new Response('Inquiry form unavailable.',{status:404,headers});
 const nonce=randomBytes(18).toString('base64');
 headers['Content-Type']='text/html; charset=utf-8';
 headers['Content-Security-Policy']="default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
 return new Response(inquiryDocument(nonce),{headers});
}
