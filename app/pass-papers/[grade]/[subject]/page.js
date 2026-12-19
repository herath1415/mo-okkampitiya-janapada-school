import {PassPapersSubject} from '../../../../components/PassPapers';
import data from '../../../../lib/passpapers.json';
export function generateStaticParams(){
 const seen=new Set(),out=[];
 for(const p of data.papers){const k=p.g+'/'+p.s;if(!seen.has(k)){seen.add(k);out.push({grade:String(p.g),subject:p.s})}}
 return out;
}
export default function Page({params}){return <PassPapersSubject grade={params.grade} subject={params.subject}/>}
