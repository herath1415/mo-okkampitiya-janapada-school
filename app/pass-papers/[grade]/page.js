import {PassPapersGrade} from '../../../components/PassPapers';
export function generateStaticParams(){return [6,7,8,9,10,11].map(g=>({grade:String(g)}))}
export default function Page({params}){return <PassPapersGrade grade={params.grade}/>}
