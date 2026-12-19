import {OlPassPapersSubject} from '../../../../components/PassPapers';
import meta from '../../../../lib/passpapers-meta.json';
export function generateStaticParams(){return (meta.ol?.subjects||[]).map(s=>({subject:s}))}
export default function Page({params}){return <OlPassPapersSubject subject={params.subject}/>}
