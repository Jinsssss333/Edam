import {expect,it} from "vitest";
import {initial,reducer} from "../src/checkin/reducer";
import {order} from "../src/checkin/schedule";

it("excludes practice, aborts pending work and rejects stale taps",()=>{
  const practice=reducer(initial,{type:"practice"});
  expect(reducer(practice,{type:"ready"}).trials).toEqual([]);
  const gap=reducer(initial,{type:"start"});
  const aborted=reducer(gap,{type:"cancel"});
  expect(reducer(aborted,{type:"show",token:gap.token})).toBe(aborted);
  const visible=reducer(gap,{type:"show",token:gap.token});
  const tap={type:"settle",token:gap.token,input:"touch",elapsed:42} as const;
  const once=reducer(visible,tap);
  expect(reducer(once,tap)).toBe(once);
  expect(reducer(once,{type:"cancel"}).trials).toEqual([]);
});

it("enforces the deadline even when timers run late",()=>{
  let state=reducer(initial,{type:"start"});
  for (const elapsed of [3499.9,3500,6000,210]) {
    const token=state.token;
    state=reducer(state,{type:"show",token});
    state=reducer(state,{type:"settle",elapsed,input:"keyboard",token});
  }
  expect(state.phase).toBe("complete");
  expect(state.trials.map(t=>t.band)).toEqual(order);
  expect(state.trials.map(t=>t.responseMs)).toEqual([3499,null,null,210]);
});

import {summary} from "../src/checkin/summary";
import {csv} from "../src/storage/csv";
import {validRun} from "../src/storage/runStore";
import type {Run} from "../src/checkin/types";
it("summarizes only hits, leaves missing cells blank and rejects fixtures",()=>{
  const run:Run={version:1,origin:"live-demo",runId:"unit",protocol:"quick4",deadlineMs:3500,
    trials:order.map((band,i)=>({index:i+1,band,condition:"quiet",input:i===1?null:"touch",
      outcome:i===1?"timeout":"hit",responseMs:[610,null,730,820][i]}))};
  expect(summary(run.trials.filter(t=>t.band.endsWith("Left")))).toMatchObject({hits:1,total:2,median:820});
  expect(summary(run.trials.filter(t=>t.band.endsWith("Right")))).toMatchObject({hits:2,total:2,median:670});
  expect(summary([run.trials[1]])).toMatchObject({median:null,timeoutFraction:1});
  expect(csv(run)).toContain('"timeout","",""');
  expect(validRun({...run,origin:"test-fixture"})).toBe(false);
  expect(validRun({...run,trials:[]})).toBe(false);
});
