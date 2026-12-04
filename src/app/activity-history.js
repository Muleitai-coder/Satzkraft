// The block report uses the latest result per plan day. Activity retains distinct
// workouts across repetitions and reuses the same identity when a session continues.
function activityNumber(value) {
 if(value==null||typeof value==="string"&&!value.trim()||typeof value!=="number"&&typeof value!=="string")return null;
 var n=Number(value);return Number.isFinite(n)&&n>=0?n:null;
}
function activityDate(timestamp) {
 var n=activityNumber(timestamp);if(n==null||n===0)return null;
 var date=new Date(n);return Number.isFinite(date.getTime())?date:null;
}
function activityLocalDate(date) {
 if(!date)return null;
 return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");
}
function activityPlanId(programs,id) {
 var seen=new Set([id]),parent=programs[id]&&programs[id].parent;
 while(parent&&programs[parent]&&!seen.has(parent)){id=parent;seen.add(id);parent=programs[id].parent;}
 return programs[id]&&typeof programs[id].activityRootId==="string"?programs[id].activityRootId:id;
}
function activityNewId() {
 return typeof crypto!=="undefined"&&crypto.randomUUID?crypto.randomUUID():"workout-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
}
function activityLegacyId(block,entry,ordinal) {
 return ["legacy",encodeURIComponent(block),entry.week,encodeURIComponent(entry.day),activityNumber(entry.start)||0,ordinal].join(":");
}
function activityExerciseSets(program,logs,week,dayKey) {
 var day=(program.days||[]).find(function(item){return item.key===dayKey;});
 var positions=new Map((day&&day.ex||[]).map(function(ex){return [ex.id,ex];})),prefix=week+"|"+dayKey+"|",exercises=[];
 Object.keys(logs||{}).filter(function(key){return key.indexOf(prefix)===0;}).forEach(function(key){
  var cell=logs[key],positionId=key.slice(prefix.length),position=positions.get(positionId);
  if(!cell||!Array.isArray(cell.sets))return;
  var saved=cell.performedExercise||cell.pendingPerformedExercise;
  var performed=saved?historicalExercise(position||{},cell):position||{};
  var swapped=!saved&&cell.swap,unit=swapped?null:performed.unit||(position?"reps":null);
  var sets=[];
  cell.sets.forEach(function(set,index){
   if(!set)return;
   var value=activityNumber(set.reps),weight=activityNumber(set.weight);
   if(value==null&&weight==null)return;
   sets.push({setNumber:index+1,status:value===null?"partial":!unit?"unconfirmed":value>0&&(!performed.w||weight!==null)?"completed":"partial",value:value,unit:unit==="seconds"?"s":unit==="reps"?"repetitions":null,
    load:weight==null?null:{value:weight,unit:"kg"}});
  });
  if(sets.length)exercises.push({positionId:positionId,exerciseId:swapped?null:performed.exerciseId||null,
   name:swapped||performed.name||null,identitySource:saved?"recorded":swapped?"recordedSwap":"storedPlan",
   perSide:swapped||!position&&!saved?null:!!performed.perSide,
   weightConvention:swapped?null:performed.weightConvention||null,sets:sets});
 });
 return exercises;
}
function activityRecord(programs,block,entry,logs,ordinal,details) {
 var program=programs[block],day=(program.days||[]).find(function(item){return item.key===entry.day;});
 var date=activityDate(entry.start),end=activityDate(entry.end);
 return {sessionId:activityLegacyId(block,entry,ordinal),date:activityLocalDate(date),startedAt:date?date.toISOString():null,
  endedAt:end?end.toISOString():null,status:entry.complete===true?"completed":entry.complete===false?"incomplete":"unconfirmed",
  planId:activityPlanId(programs,block),planName:program.name,blockId:block,blockWeeks:(program.weeks||[]).length,
  planWeek:entry.week,dayKey:entry.day,title:day&&day.title||day&&day.wd||entry.day,
  duration:activityNumber(entry.dur)==null?null:{value:activityNumber(entry.dur),unit:"s"},segments:activityNumber(entry.segments),
  planSource:"storedPlan",setDetails:details,exercises:details==="ambiguous"?null:activityExerciseSets(program,logs,entry.week,entry.day)};
}
function activityDayEntries(programs,block,records,logs) {
 var ordinals=new Map();
 return records.map(function(entry){
  var key=String(entry.start),ordinal=ordinals.get(key)||0;ordinals.set(key,ordinal+1);
  if(entry.activity)return entry.activity;
  return activityRecord(programs,block,entry,logs,ordinal,records.length===1?"storedDay":"ambiguous");
 });
}
function activityContinuationId(block,records) {
 var first=records.reduce(function(earliest,e){
  if(!activityDate(earliest.start))return e;
  return activityDate(e.start)&&Number(e.start)<Number(earliest.start)?e:earliest;
 });
 return first.activity?first.activity.sessionId:activityLegacyId(block,first,0);
}
function activityFinishEntry(workout,entry) {
 var previous=historyForDay(entry.week,entry.day),previousLogs=workout.discardSnapshot?workout.discardSnapshot.logs:{};
 var prior=activityDayEntries(S.programs,S.active,previous,previousLogs);
 var retained=previous.flatMap(function(item){return item.previousSessions||[];});
 var continued=workout.mode==="continue"||!workout.mode&&prior.some(function(r){return r.startedAt&&Date.parse(r.startedAt)===workout.firstStart&&r.status!=="completed";});
 var source=continued&&(prior.find(function(r){return r.sessionId===workout.sessionId;})||
  prior.find(function(r){return r.startedAt&&Date.parse(r.startedAt)===workout.firstStart&&r.status!=="completed";})||prior[0]);
 // beginWorkout folds the durations/segments of every current day entry into one continuation.
 // Earlier repetitions live in previousSessions and are independent of those segments.
 if(!continued)retained=retained.concat(prior);
 var session=activityRecord(S.programs,S.active,entry,S.logs,0,"recorded");
 if(continued&&prior.length>1){
  session.setDetails="resumedDay";
  session.legacySegments=prior.flatMap(function(r){
   return r.legacySegments||[{sessionId:r.sessionId,date:r.date,startedAt:r.startedAt,endedAt:r.endedAt,duration:r.duration,status:r.status}];
  });
 }else if(source&&source.legacySegments)session.legacySegments=source.legacySegments;
 session.sessionId=workout.sessionId||activityNewId();
 session.planSource="recorded";
 if(source){
  session.sessionId=source.sessionId;session.date=source.date||session.date;session.startedAt=source.startedAt||session.startedAt;
  session.planId=source.planId;session.planName=source.planName;session.planSource=source.planSource;
 }
 entry.activity=session;
 if(retained.length)entry.previousSessions=retained;
 return entry;
}
function activityBlockRecords(programs,block,store) {
 var groups=new Map(),output=[];
 (Array.isArray(store.history)?store.history:[]).forEach(function(entry){
  if(!entry||!entry.day||!entry.week)return;
  var key=entry.week+"|"+entry.day;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(entry);
 });
 groups.forEach(function(entries){
  var workout=store.workout,first=entries[0],logs=store.logs||{};
  if(workout&&workout.week===first.week&&workout.day===first.day){
   logs=workout.discardSnapshot?workout.discardSnapshot.logs:{};
  }
  entries.forEach(function(entry){if(Array.isArray(entry.previousSessions))output.push.apply(output,entry.previousSessions);});
  output.push.apply(output,activityDayEntries(programs,block,entries,logs));
 });
 return output;
}
function activityHistory(state) {
 var runs=[],all=[];
 Object.keys(state.programs).forEach(function(block){
  var program=state.programs[block],store=state.store[block]||{},items=activityBlockRecords(state.programs,block,store);
  var dates=items.map(function(item){return item.date;}).filter(Boolean).sort();
  runs.push({id:block,planId:activityPlanId(state.programs,block),name:program.name,weeks:(program.weeks||[]).length,
   archived:program.archived===true,first:dates[0]||null,last:dates[dates.length-1]||null});
  all=all.concat(items);
 });
 runs.sort(function(a,b){return Number(b.id===state.active)-Number(a.id===state.active)||(b.last||"").localeCompare(a.last||"")||a.name.localeCompare(b.name,"de");});
 all.sort(function(a,b){return (b.startedAt||"").localeCompare(a.startedAt||"")||a.sessionId.localeCompare(b.sessionId);});
 return {runs:runs,workouts:all};
}
function activityLifetimeSummary(data) {
 var completedWorkouts=0,sets=0,volumeKg=0,firstDate=null;
 var hasMeasuredLoad=false,hasMissingLoad=false;
 data.workouts.forEach(function(workout){
  if(workout.status==="completed")completedWorkouts++;
  if(workout.date&&(!firstDate||workout.date<firstDate))firstDate=workout.date;
  // Ambiguous legacy days have no session-specific sets. Their shared day log must not be added.
  if(!workout.exercises||!workout.exercises.length){hasMissingLoad=true;return;}
  workout.exercises.forEach(function(exercise){
   exercise.sets.forEach(function(set){
    if(set.status==="unconfirmed"||!(set.value>0)||(set.unit!=="repetitions"&&set.unit!=="s")){
     if(set.status==="unconfirmed"||set.value==null)hasMissingLoad=true;
     return;
    }
    sets++;
    if(set.unit!=="repetitions")return;
    if(set.load&&set.load.unit==="kg"){
     hasMeasuredLoad=true;
     volumeKg+=set.value*set.load.value;
    }else if(set.status==="partial"){
     // Repetitions confirm the set even when the working weight is missing.
     hasMissingLoad=true;
    }
   });
  });
 });
 return {completedWorkouts:completedWorkouts,volumeKg:hasMeasuredLoad||!hasMissingLoad?volumeKg:null,
  sets:sets||(!data.workouts.length?0:null),firstDate:firstDate};
}
function activityCalendarBounds(data,blockId,today) {
 var maxDate=activityLocalDate(today),minDate=maxDate;
 data.runs.forEach(function(run){
  if((!blockId||blockId===run.id)&&run.first&&run.first<minDate)minDate=run.first;
 });
 return {minDate:minDate,maxDate:maxDate};
}
// Preserve the last known plan labels and sets before an in-place plan edit.
function activityFreezePlan(programs,id,store) {
 if(!programs[id]||!store||!(store.history||[]).length)return;
 var grouped=new Map();
 store.history.forEach(function(e){var key=e.week+"|"+e.day;if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(e);});
 grouped.forEach(function(entries){
  var snapshots=activityDayEntries(programs,id,entries,store.logs||{});
  entries.forEach(function(entry,index){if(!entry.activity)entry.activity=snapshots[index];});
 });
}
function activityCorrectedDay(state,week,day){
 var entries=state.history.filter(function(e){return e.week===week&&e.day===day;});
 if(entries.length!==1)return;
 var entry=entries[0],before=entry.activity;
 if(!before)return; // A uniquely attributable legacy entry already reads the corrected day directly.
 var now=activityExerciseSets(state.programs[state.active],state.logs,week,day);
 var old=new Map((before.exercises||[]).map(function(ex){return [ex.positionId,ex];}));
 now=now.map(function(ex){
  var previous=old.get(ex.positionId);
  return previous&&ex.identitySource==="storedPlan"?Object.assign({},previous,{sets:ex.sets}):ex;
 });
 if(typeof correctionBackup!=="undefined"&&correctionBackup&&correctionBackup.activity&&
    correctionBackup.activity.sessionId===before.sessionId&&JSON.stringify(now)===JSON.stringify(correctionBackup.activity.exercises)){
  entry.activity=correctionBackup.activity;return;
 }
 if(JSON.stringify(now)!==JSON.stringify(before.exercises))entry.activity=Object.assign({},before,{setDetails:"corrected",exercises:now});
}
function activityValidSnapshot(row,block){
 function text(v,max){return typeof v==="string"&&v.length>0&&v.length<=max;}
 function optionalText(v,max){return v===null||text(v,max);}
 function numeric(v,max){return typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=max;}
 function iso(v){return v===null||text(v,35)&&Number.isFinite(Date.parse(v));}
 if(!row||row.blockId!==block||!text(row.sessionId,480)||!text(row.planId,160)||!text(row.planName,250)||
  !text(row.dayKey,12)||!text(row.title,250)||!Number.isInteger(row.planWeek)||row.planWeek<1||row.planWeek>100||
  !Number.isInteger(row.blockWeeks)||row.blockWeeks<1||row.blockWeeks>100||
  !["recorded","storedPlan"].includes(row.planSource)||!["completed","incomplete","unconfirmed"].includes(row.status)||
  row.date!==null&&(!text(row.date,10)||!/^\d{4}-\d{2}-\d{2}$/.test(row.date))||!iso(row.startedAt)||!iso(row.endedAt)||
  row.duration!==null&&(!row.duration||row.duration.unit!=="s"||!numeric(row.duration.value,Number.MAX_SAFE_INTEGER))||
  row.segments!==null&&!numeric(row.segments,Number.MAX_SAFE_INTEGER))return false;
 if(row.legacySegments!==undefined&&(!Array.isArray(row.legacySegments)||!row.legacySegments.every(function(segment){
  return segment&&text(segment.sessionId,480)&&iso(segment.startedAt)&&iso(segment.endedAt)&&
   (segment.date===null||typeof segment.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(segment.date))&&
   ["completed","incomplete","unconfirmed"].includes(segment.status)&&
   (segment.duration===null||segment.duration&&segment.duration.unit==="s"&&numeric(segment.duration.value,Number.MAX_SAFE_INTEGER));
 })))return false;
 if(row.setDetails==="ambiguous")return row.exercises===null;
 if(!["recorded","corrected","storedDay","resumedDay"].includes(row.setDetails)||!Array.isArray(row.exercises)||row.exercises.length>500)return false;
 return row.exercises.every(function(ex){
  return ex&&text(ex.positionId,100)&&optionalText(ex.exerciseId,160)&&optionalText(ex.name,250)&&
   ["recorded","recordedSwap","storedPlan"].includes(ex.identitySource)&&(ex.perSide===null||typeof ex.perSide==="boolean")&&
   optionalText(ex.weightConvention,80)&&Array.isArray(ex.sets)&&ex.sets.length<=100&&ex.sets.every(function(s){
    return s&&["completed","partial","unconfirmed"].includes(s.status)&&Number.isInteger(s.setNumber)&&s.setNumber>=1&&s.setNumber<=100&&
     (s.value===null||numeric(s.value,9999))&&[null,"s","repetitions"].includes(s.unit)&&
     (s.load===null||s.load&&s.load.unit==="kg"&&numeric(s.load.value,2000));
   });
 });
}
function activityValidEntry(entry,block,ids) {
 var records=[];
 if(entry.previousSessions!==undefined){
  if(!Array.isArray(entry.previousSessions))return false;
  records=entry.previousSessions;
 }
 if(entry.activity!==undefined)records=records.concat([entry.activity]);
 return records.every(function(row){
  if(!activityValidSnapshot(row,block)||ids.has(row.sessionId))return false;
  ids.add(row.sessionId);return true;
 });
}

function activityCheckStoredHistory(programs,stores){
 Object.keys(programs).forEach(function(block){
  var program=programs[block],store=stores[block],rows=store&&store.history,ids=new Set();
  if(program.activityRootId!==undefined&&(typeof program.activityRootId!=="string"||!program.activityRootId||program.activityRootId.length>160)){
   throw new Error("Ungültige Plankennung im Aktivitätsverlauf");
  }
  if(!Array.isArray(rows))return;
  rows.forEach(function(entry){
   if(entry&&(entry.activity!==undefined||entry.previousSessions!==undefined)&&!activityValidEntry(entry,block,ids)){
    throw new Error("Gespeicherter Aktivitätsverlauf ist beschädigt");
   }
  });
 });
}
