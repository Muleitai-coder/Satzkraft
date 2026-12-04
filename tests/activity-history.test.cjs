const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function harness() {
  const c = {Date, console};
  vm.createContext(c);
  for (const script of ['activity-history','activity-view','reports']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/app/'+script+'.js'),'utf8'),c);
  }
  return c;
}
function program(name,parent) {
  return {name,parent,weeks:Array(8).fill({}),days:[{key:'A',title:'Kraft',ex:[
    {id:'p',exerciseId:'bankdruecken',name:'Bankdrücken',w:true,unit:'reps'},
    {id:'t',name:'Halten',w:false,unit:'seconds'}
  ]}]};
}
function at(year,month,day,hour=12) { return new Date(year,month-1,day,hour).getTime(); }
function entry(start,complete=true,dur=60) { return {start,end:start+dur*1000,dur,week:1,day:'A',complete}; }
function logs(weight) {
  return {'1|A|p':{sets:[{reps:'8',weight:String(weight)},{reps:'',weight:'0'}]},
    '1|A|t':{sets:[{reps:'30',weight:''}]}};
}
function asPlain(x) { return JSON.parse(JSON.stringify(x)); }

test('Calendar uses local first start, ISO weeks, immutable scope, archived unrelated plans and undated records',()=>{
  const c=harness(),programs={alt:program('Früher'),next:program('Neuer Block','alt'),other:program('Anderer Plan')};
  const first=entry(at(2025,12,31)),second=entry(at(2026,1,1)),missing={...entry(0),start:0,complete:undefined};
  const crossMidnight={...entry(at(2026,1,4,23)),end:at(2026,1,5,1)};
  const state={active:'next',programs,store:{alt:{history:[first],logs:logs(20)},next:{history:[second],logs:logs(30)},other:{history:[missing,crossMidnight],logs:logs(42)}}};
  const source=JSON.stringify(state),data=c.activityHistory(state),selection=c.activityInitialSelection(new Date(2026,0,4));
  assert.equal(c.activityExport(selection,data).completedWorkoutCount,2);
  selection.period='week';let out=c.activityExport(selection,data);
  assert.equal(out.scope.startDate,'2025-12-29');assert.equal(out.scope.endDate,'2026-01-04');assert.equal(out.workouts.length,3);
  assert.deepEqual(asPlain(out.workouts.map(r=>r.date)),['2025-12-31','2026-01-01','2026-01-04']);
  assert.equal(out.workouts[0].exercises[0].sets[0].load.value,20);
  assert.equal(out.workouts[0].exercises[1].sets[0].unit,'s');
  assert.equal(out.workouts[0].exercises[0].sets[1].load.value,0);
  assert.equal(out.workouts[0].exercises[0].sets[1].value,null);
  assert.equal(out.workouts[2].exercises,null);
  selection.period='allRecorded';out=c.activityExport(selection,data);assert.equal(out.workouts.length,4);assert.equal(out.completedWorkoutCount,3);
  selection.block='next';out=c.activityExport(selection,data);
  assert.equal(out.scope.type,'planBlock');assert.deepEqual(asPlain(out.scope.blockIds),['next']);
  selection.compare='other';out=c.activityExport(selection,data);
  assert.equal(out.scope.type,'planComparison');assert.equal(out.scope.planId,null);assert.deepEqual(asPlain(out.scope.planIds).sort(),['alt','other']);
  assert.equal(out.blocks.length,2);assert.equal(JSON.stringify(state),source);
});

test('Repeat keeps its own historical data; corrections update the current session; discard and retry never append a copy',()=>{
  const c=harness(),programs={alt:program('Ursprünglicher Plan')},start=at(2026,2,1),original=entry(start);
  c.S={programs,active:'alt',logs:logs(40),history:[original]};
  c.historyForDay=()=>c.S.history.slice();
  const after=entry(at(2026,3,1)),workout={mode:'repeat',sessionId:'new-session',discardSnapshot:{logs:logs(25)}};
  let saved=c.activityFinishEntry(workout,after);
  assert.equal(original.activity,undefined);assert.equal(saved.previousSessions[0].exercises[0].sets[0].load.value,25);
  assert.equal(saved.activity.exercises[0].sets[0].load.value,40);
  c.S.history=[saved];c.S.logs=logs(42);c.activityCorrectedDay(c.S,1,'A');
  assert.equal(saved.activity.exercises[0].sets[0].load.value,42);assert.equal(saved.activity.sessionId,'new-session');
  const imported=asPlain(c.S.history),ids=new Set();
  assert.ok(c.activityValidEntry(imported[0],'alt',ids));assert.equal(ids.size,2);
  assert.ok(!c.activityValidEntry(imported[0],'alt',ids));assert.ok(!c.activityValidEntry(imported[0],'wrong',new Set()));
  programs.alt.name='Umbenannt';const state={active:'alt',programs,store:{alt:{history:imported,logs:logs(55)}}};
  assert.deepEqual(asPlain(c.activityHistory(state).workouts.map(r=>r.planName)),['Ursprünglicher Plan','Ursprünglicher Plan']);
  state.store.alt={history:[],logs:{}};assert.equal(c.activityHistory(state).workouts.length,0);
});

test('Continuing two legacy segments counts 100+200+10 seconds once and preserves both observed dates',()=>{
  const c=harness(),programs={alt:program('Trainingsplan')};
  const a=entry(at(2026,3,1),false,100),b=entry(at(2026,3,2),false,200);
  c.S={active:'alt',programs,history:[b,a],logs:logs(10)};
  c.historyForDay=()=>c.S.history.slice();
  const id=c.activityContinuationId('alt',c.S.history);
  const resumed=c.activityFinishEntry({mode:'continue',sessionId:id,firstStart:a.start,discardSnapshot:{logs:logs(10)}},{...entry(a.start,true,310),end:at(2026,3,4),segments:3});
  const records=c.activityBlockRecords(programs,'alt',{history:[resumed],logs:{}});
  assert.equal(records.length,1);assert.equal(records[0].sessionId,id);assert.equal(records[0].duration.value,310);
  assert.equal(records[0].date,'2026-03-01');assert.equal(records[0].setDetails,'resumedDay');
  assert.deepEqual(asPlain(records[0].legacySegments.map(s=>s.date)).sort(),['2026-03-01','2026-03-02']);
  assert.ok(c.activityValidEntry(resumed,'alt',new Set()));
});

test('Legacy collisions keep both IDs and suppress ambiguous sets, snapshots preserve pre-edit metadata and missing data',()=>{
 const c=harness(),programs={alt:program('Original')},timestamp=at(2026,5,5);
 const store={history:[entry(timestamp),entry(timestamp)],logs:logs(50)};
 const before=c.activityBlockRecords(programs,'alt',store);assert.notEqual(before[0].sessionId,before[1].sessionId);
 assert.equal(before[0].exercises,null);c.activityFreezePlan(programs,'alt',store);programs.alt.name='Neu';
 assert.equal(c.activityBlockRecords(programs,'alt',store)[1].planName,'Original');
 assert.equal(c.activityNumber(' '),null);
 assert.match(c.activityDuration(31),/31.*Sek/);assert.match(c.activityDuration(3600),/1.*Std/);
});

test('Existing active and archived activity snapshots validate on load and preserve the original source for recovery',()=>{
 const c=harness(),programs={alt:program('Archiv'),neuer:program('Aktiv','alt')};
 const stores={alt:{logs:logs(4),history:[entry(at(2026,1,1))]},neuer:{logs:{},history:[]}};
 c.activityCheckStoredHistory(programs,stores);
 c.activityFreezePlan(programs,'alt',stores.alt);c.activityCheckStoredHistory(programs,stores);
 const broken=asPlain(stores);broken.alt.history[0].activity.exercises='beschädigt';
 const source=JSON.stringify(broken);
 assert.throws(()=>c.activityCheckStoredHistory(programs,broken),/beschädigt/);
 assert.equal(JSON.stringify(broken),source);
});

test('Lifetime totals count recorded work across active and archived plans with partial and ambiguous legacy data',()=>{
 const c=harness(),programs={alt:program('Archiv'),neuer:program('Aktiv','alt'),collision:program('Altbestand')};
 programs.alt.archived=true;
 const timed={sets:[{reps:'30',weight:'20'}]},bodyweight={sets:[{reps:'12',weight:''}]};
 programs.alt.days[0].ex.push({id:'b',name:'Klimmzug',w:false,unit:'reps'});
 const store={
  alt:{history:[entry(at(2026,1,1))],logs:{'1|A|p':{sets:[{reps:'8',weight:'20.5'},{reps:'',weight:'40'}]},'1|A|t':timed,'1|A|b':bodyweight}},
  neuer:{history:[entry(at(2026,2,1),false)],logs:{'1|A|p':{sets:[{reps:'5',weight:''},{reps:'0',weight:'20'}]}}},
  collision:{history:[entry(at(2025,12,1)),entry(at(2025,12,2),false)],logs:logs(100)}
 };
 const data=c.activityHistory({active:'neuer',programs,store});
 assert.deepEqual(asPlain(c.activityLifetimeSummary(data)),{completedWorkouts:2,sets:4,volumeKg:164,firstDate:'2025-12-01'});
 const summaryFor=(id)=>c.activityLifetimeSummary({workouts:data.workouts.filter(row=>row.blockId===id)});
 assert.equal(summaryFor('collision').sets,null);
 assert.equal(summaryFor('collision').volumeKg,null);
 assert.equal(summaryFor('neuer').sets,1);
 assert.equal(summaryFor('neuer').volumeKg,null);
 assert.deepEqual(asPlain(c.activityLifetimeSummary({workouts:[]})),{completedWorkouts:0,volumeKg:0,sets:0,firstDate:null});
});

test('Calendar bounds start with the first dated workout in the selected run and stop today',()=>{
 const c=harness(),programs={a:program('Alt'),b:program('Neu'),c:program('Undatiert'),d:program('Zukünftig')};
 const store={a:{history:[entry(at(2025,12,29))]},b:{history:[entry(at(2026,4,6))]},
   c:{history:[entry(0)]},d:{history:[entry(at(2027,1,4))]}};
 const data=c.activityHistory({active:'b',programs,store}),today=new Date(2026,11,3);
 const bounds=block=>asPlain(c.activityCalendarBounds(data,block,today));
 assert.deepEqual(bounds(''),{minDate:'2025-12-29',maxDate:'2026-12-03'});
 assert.deepEqual(bounds('b'),{minDate:'2026-04-06',maxDate:'2026-12-03'});
 assert.deepEqual(bounds('c'),{minDate:'2026-12-03',maxDate:'2026-12-03'});
 assert.deepEqual(bounds('d'),bounds('c'));
});
