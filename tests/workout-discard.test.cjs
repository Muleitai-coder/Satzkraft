const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(new URL('../'+file,`file://${__filename}`),'utf8');
const between=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const copy=x=>JSON.parse(JSON.stringify(x));
function harness(){
 const fixture=JSON.parse(read('TESTBACKUP-AUSWERTUNG.json')),program=fixture.programs[fixture.active],store=fixture.store[fixture.active];
 const c={S:{...store,active:fixture.active,programs:fixture.programs,tg:{},timeDrafts:{},removedEx:{},notes:{A_0:'Allgemeine Notiz'}},clone:copy,Date,console,saveOk:true,blocked:false,cleared:0,
  PROG:()=>program,dayByKey:key=>program.days.find(d=>d.key===key),localWriteBlocked:()=>c.blocked,
  plainObject:x=>!!x&&typeof x==='object'&&!Array.isArray(x),finiteNumber:(x,min,max,int)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max&&(!int||Number.isInteger(x)),
  esc:String,LIMITS:{maxWeeks:16,maxExPerDay:12,maxSets:10},setsForProgramExercise:()=>3,
  clearDonePrompt(){},cancelAllAutoRest(){},unlockAudio(){},requestWakeLock(){},askNotifyPermission(){},cancelAllDoneCollapse(){},
  renderView(){},renderBar(){},save(){},syncStore(){},flushSave:()=>c.saveOk,clearRestFocus(){},releaseWakeLock(){},resetRestState(){c.cleared++;},
  dayWasInterrupted:()=>false,unitComplete:()=>false,expandedDoneExercises:{},showModal(title,message,actions){c.modal={title,message,actions};}
 };
 vm.createContext(c);
 vm.runInContext(read('src/app/activity-history.js'),c);
 vm.runInContext(between(read('src/app/reports.js'),'function historicalExercise','function reportTrackingKey'),c);
 vm.runInContext(between(read('src/app/state.js'),'function validTimeDraftEntry','function initState'),c);
 vm.runInContext(between(read('src/app/backup.js'),'function validBackupNumber','function confirmBackupRestore'),c);
 vm.runInContext(between(read('src/app/training-model.js'),'function historyForDay','function changeWeek'),c);
 vm.runInContext(between(read('src/app/timers-workout.js'),'function captureWorkoutStart','function laterWeeksHaveData'),c);
 c.S.week=8;c.S.day='A';return c;
}
test('discard fresh session removes only its values and preserves older days, notes and history',()=>{
 const c=harness(),logs=copy(c.S.logs),history=copy(c.S.history);c.beginWorkout('fresh');
 c.S.logs['8|A|A_0']={sets:[{reps:'6',weight:'75'}]};c.S.tg['8|A_0']=80;c.S.removedEx.w8_A=['A_1'];
 assert.equal(c.discardWorkout(),true);assert.deepEqual(copy(c.S.logs),logs);assert.deepEqual(copy(c.S.history),history);
 assert.deepEqual(copy(c.S.tg),{});assert.deepEqual(copy(c.S.removedEx),{});assert.equal(c.S.notes.A_0,'Allgemeine Notiz');assert.equal(c.S.workout,null);assert.equal(c.cleared,1);
});
test('continuation can discard after JSON roundtrip without losing earlier partial sets or time drafts',()=>{
 const c=harness();c.S.logs['8|A|A_0']={sets:[{reps:'8',weight:'60'}]};c.S.timeDrafts['8|A|A_2|0']={value:'00:45',digits:'0045',base:''};
 const before=copy({logs:c.S.logs,drafts:c.S.timeDrafts});c.beginWorkout('continue');c.S.workout=copy(c.S.workout);
 c.S.logs['8|A|A_0'].sets.push({reps:'7',weight:'60'});c.S.timeDrafts={};assert.equal(c.discardWorkout(),true);
 assert.deepEqual(copy(c.S.logs),before.logs);assert.deepEqual(copy(c.S.timeDrafts),before.drafts);
});
test('repeat captures original finished workout before clearing and restores its recorded values',()=>{
 const c=harness();c.S.week=7;const before=copy({logs:c.S.logs,history:c.S.history});c.beginWorkout('repeat');
 assert.equal(c.S.logs['7|A|A_0'],undefined);c.S.logs['7|A|A_0']={sets:[{reps:'1',weight:'100'}]};assert.equal(c.discardWorkout(),true);
 assert.deepEqual(copy(c.S.logs),before.logs);assert.deepEqual(copy(c.S.history),before.history);
});
test('failed storage and write conflicts retain the current session and entered values',()=>{
 const c=harness();c.beginWorkout('fresh');c.S.logs['8|A|A_0']={sets:[{reps:'6',weight:'75'}]};const before=JSON.stringify(c.S);
 c.saveOk=false;assert.equal(c.discardWorkout(),false);assert.equal(JSON.stringify(c.S),before);assert.equal(c.cleared,0);
 c.blocked=true;assert.equal(c.discardWorkout(),false);assert.equal(JSON.stringify(c.S),before);
});
test('legacy or invalid snapshots cannot roll back another day, and confirmation itself changes no values',()=>{
 const c=harness();c.beginWorkout('fresh');const before=JSON.stringify(c.S);c.confirmDiscardWorkout();assert.equal(JSON.stringify(c.S),before);assert.equal(c.modal.actions[1].action,null);
 c.S.workout.discardSnapshot.logs['7|B|B_0']={sets:[]};assert.equal(c.discardWorkout(),false);
 delete c.S.workout.discardSnapshot;assert.equal(c.discardWorkout(),false);
});

test('Bei Speicherfehler bleibt das Training mit Satzpause offen und Beenden ist erneut möglich',()=>{
 const c=harness();
 c.beginWorkout('fresh');
 c.S.logs['8|A|A_0']={swap:'Klimmzüge',swapDecision:'training',sets:[{reps:'7',weight:'0'}]};
 const req={programId:c.S.active,week:8,day:'A',exId:'A_0',name:'Klimmzüge'};
 Object.assign(c,{postWorkoutSwapQueue:[],postWorkoutSwapProgramId:null,dayComplete:()=>true,
  completedWorkoutSwaps:()=>[req],
  restPhase:'countdown',resetRestState(){c.restPhase=null;},continuePostWorkoutFlow(){}});
 vm.runInContext(between(read('src/app/timers-workout.js'),'function stopWorkout','function confirmStop'),c);
 const before=JSON.stringify(c.S);
 c.saveOk=false;assert.equal(c.stopWorkout(),false);
 assert.equal(JSON.stringify(c.S),before);assert.equal(c.restPhase,'countdown');
 c.saveOk=true;c.stopWorkout();
 assert.equal(c.S.workout,null);assert.equal(c.restPhase,null);
 assert.equal(c.S.history.filter(h=>h.week===8&&h.day==='A').length,1);
 assert.equal(c.S.logs['8|A|A_0'].swapDecision,'pending');
});
