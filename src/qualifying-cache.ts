import {download} from "./reliable-download";
import type {QualifyingLap} from "./analysis/qualifying";
const cache=new Map<string,Promise<QualifyingLap[]>>();
export function loadQualifying(championship:string,path:string){
  const key=championship+"|"+path;
  let pending=cache.get(key);
  if(!pending){pending=download(`/api/alkamel/qualifying?${new URLSearchParams({championship,path})}`,r=>r.json() as Promise<{laps:QualifyingLap[]}>).then(r=>r.laps);
    cache.set(key,pending);void pending.catch(()=>cache.delete(key));}
  return pending;
}
