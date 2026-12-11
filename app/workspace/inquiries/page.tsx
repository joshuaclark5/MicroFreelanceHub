import {notFound} from 'next/navigation';
import InquiryInbox from './InquiryInbox';
export const dynamic='force-dynamic';
export const metadata={title:'Project inquiries'};
export default function Page(){
 if(process.env.PUBLIC_INQUIRY_ENABLED!=='true')notFound();
 return <InquiryInbox/>;
}
