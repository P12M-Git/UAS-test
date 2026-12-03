import type {Lap} from "../models/race";
import type {GradingDriver,GradingMode} from "./workbook-grading";
import {absoluteSummaryDrivers} from "./season-comparison";
import {qualifyingResults,type QualifyingLap} from "./qualifying";
import {applyDriverCategories} from "../parser/uraice_adapter";
import {driverIdentityKey,compareDriversBySurname} from "../models/driver-identity";
import {carClassKey} from "../models/car-class";
import {cohortStatistics} from "./grading-comparison";
export function raceGradingRows(laps:Lap[],mode:GradingMode):GradingDriver[]{
 return absoluteSummaryDrivers(laps,{[laps[0]?.event||""]:20}).map(r=>({...r,team:laps.find(l=>l.carNumber===r.car&&driverIdentityKey(l.driver)===driverIdentityKey(r.driver)&&carClassKey(l.className)===carClassKey(r.className))?.team||"",value:mode==="Race"?r.best:r.avgBest}));
}
export function qualifyingGradingRows(laps:QualifyingLap[],sourceFile:string,ratings:string):GradingDriver[]{
 const results=qualifyingResults(laps),rated=applyDriverCategories(results.map(r=>({driver:r.driver,sourceFile,event:sourceFile}) as Lap),ratings);
 return results.map((r,i)=>({driver:r.driver,car:r.car,category:rated[i].category,className:r.className,team:r.team,value:r.best??NaN,total:r.laps}));
}
export function includedGradingRows(rows:GradingDriver[],className:string,categories:string[],excluded:string[],cutoff?:number,absoluteBest?:number){
 const field=rows.filter(r=>carClassKey(r.className)===carClassKey(className));
 const best=absoluteBest??Math.min(...field.map(r=>r.value).filter(Number.isFinite));
 return field.filter(r=>categories.includes(r.category)&&!excluded.some(name=>driverIdentityKey(name)===driverIdentityKey(r.driver))&&(cutoff===undefined||!(r.value>best*cutoff/100)));
}
export type GapReference="best"|"category"|"silver"|"goldPlatinum"|"bronze";
export function driverGapRows(events:{id:string;rows:GradingDriver[]}[],reference:GapReference){
 const drivers=new Map<string,string>();for(const event of events)for(const row of event.rows)if(Number.isFinite(row.value))drivers.set(driverIdentityKey(row.driver),row.driver);
 return [...drivers].map(([identity,driver])=>{
  const samples=events.flatMap(event=>{
   const row=event.rows.filter(r=>driverIdentityKey(r.driver)===identity&&Number.isFinite(r.value)).sort((a,b)=>a.value-b.value)[0];if(!row)return [];
   const peers=reference==="category"?event.rows.filter(r=>r.category===row.category):reference==="silver"?event.rows.filter(r=>r.category==="Silver"):reference==="goldPlatinum"?event.rows.filter(r=>r.category==="Gold"||r.category==="Platinum"):reference==="bronze"?event.rows.filter(r=>r.category==="Bronze"):event.rows;
   const stats=cohortStatistics(peers),benchmark=reference==="best"||reference==="category"?stats.best:stats.mean;
   return [{event:event.id,row,benchmark,delta:row.value-benchmark}];
  });
  const valid=samples.filter(s=>Number.isFinite(s.delta));return {identity,driver,samples,count:valid.length,mean:valid.length?valid.reduce((sum,s)=>sum+s.delta,0)/valid.length:NaN};
 }).sort((a,b)=>(Number.isFinite(a.mean)?a.mean:Infinity)-(Number.isFinite(b.mean)?b.mean:Infinity)||compareDriversBySurname(a.driver,b.driver));
}
