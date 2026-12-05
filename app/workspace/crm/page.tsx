import {Suspense} from 'react';
import CrmWorkspace from '../../components/workspace-crm/CrmWorkspace';
export const dynamic='force-dynamic';
export default function Page(){return <Suspense fallback={<main><h1>Opportunities</h1><p role="status">Loading workspace...</p></main>}><CrmWorkspace inquiriesEnabled={process.env.PUBLIC_INQUIRY_ENABLED==='true'}/></Suspense>;}
