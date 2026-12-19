import {PassPapersSubject} from '../../../../components/PassPapers';
import meta from '../../../../lib/passpapers-meta.json';
export function generateStaticParams(){
 const seen=new Set(),out=[];
 for(const [g,info] of Object.entries(meta.grades))for(const s of info.subjects)out.push({grade:g,subject:s})
 return out;
}
export default function Page({params}){return <PassPapersSubject grade={params.grade} subject={params.subject}/>}
