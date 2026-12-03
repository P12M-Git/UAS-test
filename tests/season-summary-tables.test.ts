import test from "node:test";
import assert from "node:assert/strict";
import {driverGapRows,includedGradingRows} from "../src/analysis/season-summary-data";
import {coverEventValues,availableMean,coverBlocks,coverKeys} from "../src/analysis/cover-summary";
import type {GradingDriver} from "../src/analysis/workbook-grading";
const rows=(focus:number,rival:number):GradingDriver[]=>[
 {driver:"Focus DRIVER",car:"22",team:"Team",className:"LMP2",category:"Bronze",value:focus,total:30},
 {driver:"Rival DRIVER",car:"2",team:"Team",className:"LMP2",category:"Silver",value:rival,total:30},
 {driver:"Co DRIVER",car:"22",team:"Other spelling",className:"LMP2",category:"Gold",value:focus+2,total:30},
];
test("driver gap ranks mean per-event deltas with equal weight and excludes missing samples",()=>{
 const ranked=driverGapRows([{id:"one",rows:rows(100,90)},{id:"two",rows:rows(200,180)},{id:"missing",rows:rows(NaN,200)}],"best");
 assert.equal(ranked[0].driver,"Rival DRIVER");const focus=ranked.find(r=>r.driver==="Focus DRIVER")!;
 assert.equal(focus.count,2);assert.equal(focus.mean,15);
 assert.equal(driverGapRows([{id:"one",rows:rows(100,90)}],"goldPlatinum").find(r=>r.driver==="Focus DRIVER")!.mean,-2);
});
test("Cover preserves event-specific times, pace rank, car-only references and available-event delta means",()=>{
 const one=coverEventValues(rows(100,90),rows(100,90),"Focus DRIVER");
 const two=coverEventValues(rows(200,180),rows(200,180),"Focus DRIVER");
 assert.equal(one.focus,100);assert.equal(two.focus,200);assert.equal(one.position,"2 / 3");
 assert.equal(one.teamAverage,101);assert.equal(one.teamBest,100);assert.equal(one.deltaTeamAverage,-1);
 assert.equal(one.deltaFastest,10);assert.equal(two.deltaFastest,20);
 assert.deepEqual(availableMean([one.deltaFastest,two.deltaFastest,NaN,"—"]),{value:15,count:2});
 assert.equal(coverBlocks.length,3);assert.equal(coverBlocks[0].labels.length,coverKeys.length);
});
test("summary filters share class, category, explicit exclusions and absolute cutoff",()=>{
 const input=[...rows(100,90),{...rows(100,90)[1],driver:"Other class",className:"GT3",value:50}];
 assert.deepEqual(includedGradingRows(input,"LMP2",["Silver","Gold"],["Co DRIVER"]).map(r=>r.driver),["Rival DRIVER"]);
 assert.equal(includedGradingRows(rows(150,100),"LMP2",["Bronze","Silver","Gold"],[],110,100).length,1);
});
