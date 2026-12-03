"use client";
import {useEffect,useMemo,useState,type Dispatch,type SetStateAction} from "react";
import type {AlkamelRace} from "../src/alkamel";
import type {Lap} from "../src/models/race";
import type {GradingDriver,GradingMode} from "../src/analysis/workbook-grading";
import {raceGradingRows,qualifyingGradingRows,includedGradingRows,driverGapRows,type GapReference} from "../src/analysis/season-summary-data";
import {coverBlocks,coverKeys,coverEventValues,availableMean} from "../src/analysis/cover-summary";
import {driverIdentityKey,compareDriversBySurname} from "../src/models/driver-identity";
import {carClassKey} from "../src/models/car-class";
import {loadQualifying} from "../src/qualifying-cache";
import {formatTime,formatNumber} from "../src/models/number-format";
import {carColour,carTextColour} from "../src/models/car-colour";
import DriverName from "./driver-name";
import {DriverCategory,ClassBadge} from "./driver-categories";
const signed=(n:number)=>Number.isFinite(n)?`${Number(formatNumber(n,3))>0?"+":""}${formatNumber(n,3)} s`:"—";
type Props={kind:"gap"|"metrics";races:AlkamelRace[];laps:Lap[];mode:GradingMode;className:string;driver:string;setDriver:(name:string)=>void;driverCsv:string;categories:string[];cutoff?:number;excluded:Record<string,string[]>;sessions:Record<string,string>;setExcluded:Dispatch<SetStateAction<Record<string,string[]>>>;setSessions:Dispatch<SetStateAction<Record<string,string>>>;onQualifyingRows:(id:string,rows:GradingDriver[])=>void};
export default function SeasonSummaryTables(props:Props){
 const {kind,races,laps,mode,className,driver,driverCsv,categories,cutoff,excluded,sessions}=props;
 const [qualifying,setQualifying]=useState<Record<string,{signature:string;rows:GradingDriver[];error?:string}>>({});
 const [reference,setReference]=useState<GapReference>("best"),[editEvent,setEditEvent]=useState(""),[retry,setRetry]=useState(0);
 const signature=races.map(r=>r.id+"|"+(sessions[r.id]||"")+"|"+(r.qualifying||[]).map(s=>s.path).join("|")).join(";");
 useEffect(()=>{
  if(kind==="gap"&&mode!=="Qualifying")return;
  let cancelled=false;
  for(const race of races){const chosen=(race.qualifying||[]).filter(s=>sessions[race.id]?s.path===sessions[race.id]:!/Hyperpole/i.test(s.name));
   Promise.all(chosen.map(s=>loadQualifying(race.championship,s.path))).then(sets=>{
    if(!cancelled){const rows=qualifyingGradingRows(sets.flat(),race.sourceFile,driverCsv);setQualifying(p=>({...p,[race.id]:{signature,rows}}));props.onQualifyingRows(race.id,rows);}
   }).catch(error=>{if(!cancelled)setQualifying(p=>({...p,[race.id]:{signature,rows:[],error:String(error)}}));});
  }
  return()=>{cancelled=true;};
 },[signature,driverCsv,kind,mode,retry]);
 const events=useMemo(()=>races.map(race=>{
  const eventLaps=laps.filter(l=>l.sourceFile===race.sourceFile);
  const raw={Qualifying:qualifying[race.id]?.signature===signature?qualifying[race.id].rows:[],Race:raceGradingRows(eventLaps,"Race"),"Race 20":raceGradingRows(eventLaps,"Race 20")};
  const absolute=Math.min(...eventLaps.filter(l=>carClassKey(l.className)===carClassKey(className)&&l.valid&&l.lapTime!==null).map(l=>l.lapTime!));
  const data=Object.fromEntries((["Qualifying","Race","Race 20"] as const).map(key=>[key,{context:raw[key].filter(r=>carClassKey(r.className)===carClassKey(className)),included:includedGradingRows(raw[key],className,categories,excluded[race.id]||[],cutoff,key==="Qualifying"?undefined:absolute)}])) as Record<GradingMode,{context:GradingDriver[];included:GradingDriver[]}>;
  return {race,data};
 }),[races,laps,qualifying,signature,className,categories,excluded,cutoff]);
 const edit=events.find(e=>e.race.id===editEvent)||events[0];
 const ranked=driverGapRows(events.map(e=>({id:e.race.id,rows:e.data[mode].included})),reference);
 const refs={best:"Best event",category:"Best own category",silver:"Silver AVG",goldPlatinum:"Gold / Platinum AVG",bronze:"Bronze AVG"};
 const loadingQualifying=(kind==="metrics"||mode==="Qualifying")&&races.some(r=>qualifying[r.id]?.signature!==signature);
 const errors=(kind==="metrics"||mode==="Qualifying")?races.filter(r=>qualifying[r.id]?.signature===signature&&qualifying[r.id].error):[];
 const focalRows=events.flatMap(e=>Object.values(e.data).flatMap(d=>d.context.filter(r=>driverIdentityKey(r.driver)===driverIdentityKey(driver))));
 return <section className="season-summary-mini">
  {loadingQualifying&&<p role="status">Loading qualifying sessions… Race data remains available.</p>}
  {!!errors.length&&<p role="alert">Qualifying unavailable for {errors.map(r=>r.event).join(", ")}. <button onClick={()=>setRetry(n=>n+1)}>Retry</button></p>}
  <details className="summary-source-controls"><summary>Event sessions and driver exclusions</summary>
   <label>Event<select value={edit?.race.id||""} onChange={e=>setEditEvent(e.target.value)}>{events.map(e=><option key={e.race.id} value={e.race.id}>{e.race.championship} · {e.race.season} · {e.race.event}</option>)}</select></label>
   {edit&&<><label>Qualifying session<select value={sessions[edit.race.id]||""} onChange={e=>props.setSessions(p=>({...p,[edit.race.id]:e.target.value}))}><option value="">Qualifying · all classes</option>{edit.race.qualifying?.map(s=><option key={s.path} value={s.path}>{s.name}</option>)}</select></label>
   <button onClick={()=>props.setExcluded(p=>({...p,[edit.race.id]:[]}))}>Restore drivers</button><div className="summary-exclusion-options">{[...new Set(edit.data[kind==="metrics"?"Race":mode].context.map(r=>r.driver))].sort(compareDriversBySurname).map(name=><label key={name}><input type="checkbox" checked={!(excluded[edit.race.id]||[]).includes(name)} onChange={()=>props.setExcluded(p=>{const old=p[edit.race.id]||[];return {...p,[edit.race.id]:old.includes(name)?old.filter(n=>n!==name):[...old,name]};})}/><DriverName name={name}/></label>)}</div></>}
  </details>
  {kind==="gap"?<>
   <div className="workspace-lap-controls"><label>Delta reference<select value={reference} onChange={e=>setReference(e.target.value as GapReference)}>{Object.entries(refs).map(([key,label])=><option value={key} key={key}>{label}</option>)}</select></label><span>{mode} · gaps in seconds · equal weight per available event</span></div>
   <div className="tableWrap"><table className="driver-gap-table"><thead><tr><th>P</th><th>#</th><th>CATEGORY</th><th>CLASS</th><th>DRIVER</th><th>EVENTS</th>{events.map(e=><th key={e.race.id}>{e.race.championship} · {e.race.season}<br/>{e.race.event}</th>)}<th>MEAN GAP</th></tr></thead><tbody>{ranked.map((row,i)=><tr key={row.identity} className={row.identity===driverIdentityKey(driver)?"comparison-focus":""}>
    <td>{Number.isFinite(row.mean)?i+1:"—"}</td><td>{[...new Set(row.samples.map(s=>s.row.car))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map(car=>{const event=events.find(e=>row.samples.some(s=>s.event===e.race.id&&s.row.car===car));const colour=carColour(car,event?.race.sourceFile);return <span className="carNumber" key={car} style={{background:colour,color:carTextColour(colour)}}>{car}</span>;})}</td><td>{[...new Set(row.samples.map(s=>s.row.category))].map(c=><DriverCategory key={c} category={c}/>)}</td><td><ClassBadge name={className}/></td><td><button className="ghost" onClick={()=>props.setDriver(row.driver)}><DriverName name={row.driver}/></button></td><td>{row.count} / {events.length}</td>
    {events.map(e=>{const sample=row.samples.find(s=>s.event===e.race.id);return <td key={e.race.id} className={sample?.delta!==undefined&&Number.isFinite(sample.delta)?sample.delta<=0?"summaryBetter":"summaryWorse":""} title={sample?`${formatTime(sample.row.value)} vs ${formatTime(sample.benchmark)}`:"No timed result"}>{signed(sample?.delta??NaN)}</td>;})}<td className={row.mean<=0?"summaryBetter":"summaryWorse"}><strong>{signed(row.mean)}</strong></td>
   </tr>)}</tbody></table>{!ranked.length&&<p>No timed drivers match the current selection.</p>}</div>
  </>:<div className="cover-summary-layout">
   <aside className="cover-driver-profile"><h3><DriverName name={driver}/></h3><dl><dt>Initials</dt><dd>{driver.split(/\s+/).map(w=>w[0]).join("")}</dd><dt>Category</dt><dd>{[...new Set(focalRows.map(r=>r.category))].map(c=><DriverCategory key={c} category={c}/>)}</dd>{["IMSA","ELMS","ALMS","WEC"].map(champ=><div key={champ}><dt>{champ} Races</dt><dd>{events.filter(e=>e.race.championship===champ&&Object.values(e.data).some(d=>d.context.some(r=>driverIdentityKey(r.driver)===driverIdentityKey(driver)))).length}</dd></div>)}</dl><p>Missing results are excluded from mean deltas. Timing-derived positions.</p></aside>
   <div className="tableWrap cover-metric-scroll"><table className="cover-metric-table"><thead><tr><th>METRIC</th>{events.map(e=><th key={e.race.id}>{e.race.championship} · {e.race.season}<br/>{e.race.event}</th>)}<th>MEAN</th></tr></thead>{coverBlocks.map(block=>{
    const cells=events.map(e=>coverEventValues(e.data[block.mode].included,e.data[block.mode].context,driver));
    return <tbody key={block.mode}><tr className="metric-section"><th colSpan={events.length+2}>{block.title}</th></tr>{coverKeys.map((key,index)=>{
     const values=cells.map(c=>c[key]),delta=key.startsWith("delta"),summary=availableMean(values);
     return <tr key={key}><th>{block.labels[index]}</th>{values.map((value,i)=><td key={events[i].race.id} className={delta&&typeof value==="number"&&Number.isFinite(value)?value<=0?"summaryBetter":"summaryWorse":""}>{typeof value==="string"?value:delta?signed(value):formatTime(value)}</td>)}<td title={delta?`${summary.count} available events`:undefined} className={delta&&Number.isFinite(summary.value)?summary.value<=0?"summaryBetter":"summaryWorse":""}>{delta?<strong>{signed(summary.value)}</strong>:"—"}</td></tr>;
    })}</tbody>;
   })}</table></div>
  </div>}
 </section>;
}
