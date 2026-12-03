import {gradingComparison} from "./grading-comparison";
import {driverIdentityKey} from "../models/driver-identity";
import type {GradingDriver,GradingMode} from "./workbook-grading";
export const coverBlocks:{mode:GradingMode;title:string;labels:string[]}[]=[
 {mode:"Qualifying",title:"Qualifying",labels:["Qualifying Time","Qualifying Position","Delta - Fastest in Qualifying","Qualifying Average","Delta - Qualifying Average","Top 10 Qualifying Average","Delta - Top 10 Qualifying Average","Corrected Qualifying Average","Delta - Corrected Qualifying Average","Qualifying Average in Team / car","Delta - Qualifying Average in Team / car","Fastest in Team / car","Delta - Fastest in Team / car"]},
 {mode:"Race",title:"Race - Best",labels:["Race - Best Time","Race - Best Position","Delta - Fastest in Race - Best","Race - Best Average","Delta - Race - Best Average","Top 10 Race - Best Average","Delta - Top 10 Race - Best Average","Corrected Race - Best Average","Delta - Corrected Race - Best Average","Race - Best Average in Team / car","Delta - Race - Best Average in Team / car","Fastest in Team / car","Delta - Fastest in Team / car"]},
 {mode:"Race 20",title:"Race - 20LapAvg",labels:["Race - 20LapAvg Time","Race - 20LapAvg Position","Delta - Fastest in Race - 20LapAvg","Race - 20LapAvg Average","Delta - Race - 20LapAvg Average","Top 10 Race - 20LapAvg Average","Delta - Top 10 Race - 20LapAvg Average","Corrected Race - 20LapAvg Average","Delta - Corrected Race - 20LapAvg Average","Race - 20LapAvg Average in Team / car","Delta - Race - 20LapAvg Average in Team / car","Fastest in Team / car","Delta - Fastest in Team / car"]},
];
export const coverKeys=["focus","position","deltaFastest","average","deltaAverage","top10","deltaTop10","corrected","deltaCorrected","teamAverage","deltaTeamAverage","teamBest","deltaTeamBest"] as const;
export function coverEventValues(included:GradingDriver[],context:GradingDriver[],driver:string){
 const values=gradingComparison(included,driver,context).columns[0].values;
 const timed=included.filter(r=>Number.isFinite(r.value)).sort((a,b)=>a.value-b.value);
 const rank=timed.findIndex(r=>driverIdentityKey(r.driver)===driverIdentityKey(driver));
 return {...values,position:rank<0?"—":`${rank+1} / ${timed.length}`};
}
export function availableMean(values:(number|string)[]){
 const valid=values.filter((n):n is number=>typeof n==="number"&&Number.isFinite(n));
 return {count:valid.length,value:valid.length?valid.reduce((a,b)=>a+b,0)/valid.length:NaN};
}
