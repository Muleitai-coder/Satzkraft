// ---------- Timer ----------
var restRevision=0;
var restEnd=null,restTotal=0,restBaseSec=0,restExId=null,restExerciseName="",restPhase=null,restNextSet=-1,restAfterExercise=false,holdStartedAt=0,holdMin=null,holdMax=null,holdTimerMode="max",holdMaxAlerted=false,holdBest=0,actx=null;
function unlockAudio(){try{if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();if(actx.state==="suspended")actx.resume().catch(function(){});}catch(e){}}
function beep(){try{unlockAudio();if(!actx)return;var o=actx.createOscillator(),g=actx.createGain();o.connect(g);g.connect(actx.destination);o.type="sine";o.frequency.value=880;var t=actx.currentTime;g.gain.setValueAtTime(0.001,t);g.gain.exponentialRampToValueAtTime(0.32,t+0.03);g.gain.setValueAtTime(0.32,t+1.05);g.gain.exponentialRampToValueAtTime(0.001,t+1.45);o.start(t);o.stop(t+1.5);}catch(e){}}
function signalWorkoutTimer(pattern){
 beep();
 try{if(navigator.vibrate)navigator.vibrate(pattern);}catch(e){/* State transitions also work without haptics. */}
}
function focusRest(exid){
 var card=document.getElementById("card-"+exid);if(!card)return;
 if(document.body.classList.contains("rest-lock")){card.classList.add("rest-focus");return;}
 var rect=card.getBoundingClientRect(),viewport=window.innerHeight||document.documentElement.clientHeight;
 if(!setKeyboardOpen&&(rect.top<0||rect.bottom>viewport))card.scrollIntoView({block:"nearest",behavior:"auto"});
 document.body.classList.add("rest-lock");
 card.classList.add("rest-focus");
}
function clearRestFocus(){
 document.body.classList.remove("rest-lock");
 document.querySelectorAll(".rest-focus").forEach(function(el){el.classList.remove("rest-focus");});
}
function startRest(sec,exid,allowAfterLast){
 var ex=exid?findEx(exid):null;if(!ex)return;
 var sets=getSets(ex),next=firstOpenSet(ex,sets);if(!canStartRest(ex,sets,next,allowAfterLast))return;
 restRevision++;cancelAutoRest(exid);collapseDoneExcept(exid);
 unlockAudio();restTotal=sec;restBaseSec=sec;restEnd=Date.now()+sec*1000;restExId=exid;restExerciseName=currentExerciseSwap(ex)||ex.name;restPhase="countdown";restNextSet=next;restAfterExercise=next>=sets.length;
 applyAllLocks();renderBar();requestAnimationFrame(function(){if(restPhase&&restExId)focusRest(restExId);});
}
function holdBestSeconds(ex){var best=0,suffix="|"+ex.id;for(var key in S.logs){if(key.slice(-suffix.length)!==suffix)continue;var cell=S.logs[key],sets=cell&&cell.sets;if(normalizeSwapName(cell&&cell.swap)||!Array.isArray(sets))continue;sets.forEach(function(set){var value=reportFinite(set&&set.reps);if(value!=null&&value>best)best=value;});}return Math.round(best);}
function startHold(exid){
 var ex=exid?findEx(exid):null;if(!ex)return;var sets=getSets(ex),next=firstOpenSet(ex,sets);if(!canStartHold(ex,sets,next))return;
 restRevision++;collapseDoneExcept(exid);
 var range=catReps(ex,PROG().weeks[S.week-1].phase);unlockAudio();requestWakeLock();restEnd=null;restTotal=0;restBaseSec=catRest(ex);restExId=exid;restExerciseName=currentExerciseSwap(ex)||ex.name;restPhase="hold";restNextSet=next;restAfterExercise=false;holdStartedAt=Date.now();holdMin=Array.isArray(range)?Number(range[0]):null;holdMax=Array.isArray(range)?Number(range[1]):null;holdTimerMode=timeMode(ex);holdMaxAlerted=false;holdBest=holdBestSeconds(ex);
 applyAllLocks();renderBar();requestAnimationFrame(function(){if(restPhase==="hold")focusRest(exid);});
}
function holdElapsedSeconds(){return holdStartedAt?Math.max(0,Math.floor((Date.now()-holdStartedAt)/1000)):0;}
function cancelHold(){resetRestState();clearRestFocus();applyAllLocks();renderBar();}
function finishHold(forcedSeconds){if(typeof localWriteBlocked==="function"&&localWriteBlocked())return false;
 if(restPhase!=="hold")return;var ex=findEx(restExId),seconds=Math.max(1,forcedSeconds==null?holdElapsedSeconds():Math.round(forcedSeconds)),exid=restExId,index=restNextSet,pause=restBaseSec;resetRestState();clearRestFocus();
 var input=document.getElementById("rep-"+exid+"-"+index);if(ex&&input){input.disabled=false;setTimeInputValue(input,ex,seconds);onSetInput(input);}if(ex){var sets=getSets(ex),next=firstOpenSet(ex,sets);if(next<=sets.length)startRest(pause,exid,true);else{applyAllLocks();renderBar();}}
}
function adjustRest(d){
 if(restPhase!=="countdown"||!restEnd)return;
 var now=Date.now();
 if(restEnd<=now){endRest();return;}
 restEnd=Math.max(now,restEnd+d*1000);
 if(restEnd===now){endRest();return;}
 restTotal=Math.max(restTotal,(restEnd-now)/1000);
 renderBar();
}
function resetRestState(){restRevision++;restEnd=null;restTotal=0;restBaseSec=0;restExId=null;restExerciseName="";restPhase=null;restNextSet=-1;restAfterExercise=false;holdStartedAt=0;holdMin=null;holdMax=null;holdTimerMode="max";holdMaxAlerted=false;holdBest=0;}
function stopRest(){var finishedExercise=restAfterExercise;resetRestState();clearRestFocus();applyAllLocks();renderBar();if(finishedExercise)maybeAskDone();}
function endRest(){
 var finishedExercise=restAfterExercise,finishedName=restExerciseName;signalWorkoutTimer([400,150,400,150,700]);
 if(finishedExercise){resetRestState();clearRestFocus();applyAllLocks();renderBar();notifyRestDone(finishedName);maybeAskDone();return;}
 restEnd=null;restTotal=0;restPhase="set";applyAllLocks();renderBar();
 var input=document.getElementById("rep-"+restExId+"-"+restNextSet);
 // Moving focus on touch screens can reopen the keyboard and pan the viewport.
 if(input&&document.visibilityState==="visible"&&!input.closest("[inert]")&&!window.matchMedia("(pointer: coarse)").matches){
  input.focus({preventScroll:true});
 }
 notifyRestDone(finishedName);
}

function elapsedSec(){var w=S.workout;if(!w)return 0;return w.accrued+(w.running?(Date.now()-w.startedAt)/1000:0);}
function hardcapElapsedSec(){var w=S.workout;if(!w)return 0;return Math.max(0,elapsedSec()-(Number(w.hardcapBase)||0));}
// Only session-scoped data is restored; program notes and other days are untouched.
function captureWorkoutStart(){
 var prefix=S.week+"|"+S.day+"|",removedKey="w"+S.week+"_"+S.day;
 var snapshot={logs:{},timeDrafts:{},tg:{},removedEx:{}};
 ["logs","timeDrafts"].forEach(function(field){Object.keys(S[field]||{}).forEach(function(key){if(key.indexOf(prefix)===0)snapshot[field][key]=clone(S[field][key]);});});
 dayByKey(S.day).ex.forEach(function(ex){var key=S.week+"|"+ex.id;if(Object.prototype.hasOwnProperty.call(S.tg,key))snapshot.tg[key]=S.tg[key];});
 if(S.removedEx&&Object.prototype.hasOwnProperty.call(S.removedEx,removedKey))snapshot.removedEx[removedKey]=clone(S.removedEx[removedKey]);
 return snapshot;
}
function restoreWorkoutStart(snapshot,week,day){
 var prefix=week+"|"+day+"|",removedKey="w"+week+"_"+day;
 ["logs","timeDrafts"].forEach(function(field){if(!S[field])S[field]={};Object.keys(S[field]).forEach(function(key){if(key.indexOf(prefix)===0)delete S[field][key];});Object.keys(snapshot[field]).forEach(function(key){S[field][key]=clone(snapshot[field][key]);});});
 dayByKey(day).ex.forEach(function(ex){delete S.tg[week+"|"+ex.id];});Object.keys(snapshot.tg).forEach(function(key){S.tg[key]=snapshot.tg[key];});
 if(!S.removedEx)S.removedEx={};delete S.removedEx[removedKey];if(snapshot.removedEx[removedKey])S.removedEx[removedKey]=clone(snapshot.removedEx[removedKey]);
}
function discardWorkout(){
 if(localWriteBlocked())return false;
 var w=S.workout;if(!w||!validWorkoutDiscardSnapshot(w.discardSnapshot,w,PROG(),S.active))return false;
 var before={logs:clone(S.logs),timeDrafts:clone(S.timeDrafts||{}),tg:clone(S.tg),removedEx:clone(S.removedEx||{})};
 restoreWorkoutStart(w.discardSnapshot,w.week,w.day);S.workout=null;
 // Render restored fields before flushSave captures any visible time drafts.
 renderView();
 if(flushSave()===false){Object.keys(before).forEach(function(field){S[field]=before[field];});S.workout=w;syncStore();renderView();renderBar();return false;}
 clearDonePrompt();cancelAllAutoRest();resetRestState();clearRestFocus();releaseWakeLock();expandedDoneExercises={};cancelAllDoneCollapse();renderBar();return true;
}
function confirmDiscardWorkout(){
 var w=S.workout;if(!w||!validWorkoutDiscardSnapshot(w.discardSnapshot,w,PROG(),S.active))return;
 showModal("Diese Einheit verwerfen?","Satzwerte, Zeitentwürfe und Übungsänderungen dieser Einheit werden auf den Stand vor dem Start zurückgesetzt. Deine gespeicherten Übungsnotizen und frühere Trainings bleiben erhalten.",[
  {label:"Einheit verwerfen",cls:"danger",action:discardWorkout},
  {label:"Weiter trainieren",action:null}
 ]);
}
function beginWorkout(mode){if(S.workout||typeof localWriteBlocked==="function"&&localWriteBlocked())return false;
 clearDonePrompt();cancelAllAutoRest();unlockAudio();requestWakeLock();askNotifyPermission();var n=Date.now(),records=historyForDay(S.week,S.day);
 mode=mode||(dayWasInterrupted(S.week,S.day)&&!unitComplete(S.week,S.day)?"continue":"fresh");
 var discardSnapshot=captureWorkoutStart();if(mode==="repeat")resetDayLogs(S.week,S.day);
 var accrued=0,firstStart=n,segmentsBase=0;
 if(mode==="continue"&&records.length){
  accrued=records.reduce(function(sum,e){return sum+(Number(e.dur)||0);},0);
  firstStart=records.reduce(function(min,e){return e.start&&e.start<min?e.start:min;},n);
  segmentsBase=records.reduce(function(sum,e){return sum+(e.segments||1);},0);
 }
 expandedDoneExercises={};cancelAllDoneCollapse();S.workout={running:true,startedAt:n,accrued:accrued,hardcapBase:accrued,firstStart:firstStart,askedDone:false,completedAt:0,week:S.week,day:S.day,mode:mode,segmentsBase:segmentsBase,sessionId:mode==="continue"&&records.length?activityContinuationId(S.active,records):activityNewId(),pendingReplacements:[],discardSnapshot:discardSnapshot};
 save();renderBar();renderView();
}
function laterWeeksHaveData(w,dk){
 for(var key in S.logs){
  var parts=key.split("|");
  if(Number(parts[0])<=w||parts[1]!==dk)continue;
  var c=S.logs[key];if(!c||normalizeSwapName(c.swap)||!Array.isArray(c.sets))continue;
  for(var i=0;i<c.sets.length;i++){var s=c.sets[i];if(s&&s.reps!==""&&s.reps!=null)return true;}
 }
 return false;
}
function startWorkout(){
 if(S.workout||correctionActive())return;
 var programId=S.active,week=S.week,day=S.day,access=workoutAccess(week,day);
 if(!access.allowed){renderBar();return;}
 function startSelected(){
  if(S.active!==programId||S.week!==week||S.day!==day||S.workout||correctionActive())return;
  var current=workoutAccess(week,day);
  if(!current.allowed||current.mode!==access.mode)return;
  beginWorkout(access.mode==="start"?"fresh":access.mode);
 }
 if(access.mode==="repeat"){
  var repeatText="Für die Wiederholung erhält dieser Plantag leere Satzfelder. Nach dem Speichern zeigt der Trainingsplan die neuen Werte. In Aktivität bleibt das frühere Workout erhalten.";
  if(laterWeeksHaveData(S.week,S.day))repeatText+="<br><br>Empfehlungen der folgenden Wochen werden aus den neuen Werten neu berechnet. Deine eingetragenen Werte bleiben unverändert.";
  showModal("Training wiederholen?",repeatText,[
   {label:"Zurücksetzen & wiederholen",cls:"primary",action:startSelected},
   {label:"Abbrechen",action:null}
  ]);return;
 }
 var skipped=skippedBeforeSelection();
 if(!skipped.length){beginWorkout(access.mode==="start"?"fresh":access.mode);return;}
 var openSets=skipped.reduce(function(total,unit){return total+unit.openSets;},0);
 var setsText=openSets===1?"ist noch ein Satz":"sind noch "+openSets+" Sätze";
 var unitsText=skipped.length===1?"einer Trainingseinheit":skipped.length+" Trainingseinheiten";
 showModal("Offene Sätze überspringen?","Vor dieser Einheit in Woche "+week+" "+setsText+" in "+unitsText+" offen. Du kannst sie später nachholen.",[
  {label:access.mode==="continue"?"Trotzdem fortsetzen":"Trotzdem starten",cls:"primary",action:startSelected},
  {label:"Zur Auswahl",action:null}
 ],document.getElementById("startw"));
}
function pauseWorkout(){if(typeof localWriteBlocked==="function"&&localWriteBlocked())return false;var w=S.workout;if(w&&w.running){restRevision++;w.accrued+=(Date.now()-w.startedAt)/1000;w.running=false;releaseWakeLock();save();renderBar();renderView();}}
function resumeWorkout(){if(typeof localWriteBlocked==="function"&&localWriteBlocked())return false;var w=S.workout;if(w&&!w.running){w.startedAt=Date.now();w.running=true;requestWakeLock();save();renderBar();renderView();}}
function backupJSON(){syncStore();return JSON.stringify({schemaVersion:DATA_SCHEMA_VERSION,personalExercises:S.personalExercises||{},planCollections:S.planCollections,programs:S.programs,active:S.active,store:S.store},null,1);}
function readBackupMeta(){
 try{var m=JSON.parse(localStorage.getItem(BACKUP_META_KEY)||"{}");return{lastAt:finiteNumber(m.lastAt,0,Number.MAX_SAFE_INTEGER,false)?m.lastAt:0,historyCount:finiteNumber(m.historyCount,0,1000000,true)?m.historyCount:0,remindedAt:finiteNumber(m.remindedAt,0,1000000,true)?m.remindedAt:0,trackingAt:finiteNumber(m.trackingAt,0,Number.MAX_SAFE_INTEGER,false)?m.trackingAt:0,snoozeUntil:finiteNumber(m.snoozeUntil,0,Number.MAX_SAFE_INTEGER,false)?m.snoozeUntil:0};}catch(e){return{lastAt:0,historyCount:0,remindedAt:0,trackingAt:0,snoozeUntil:0};}
}
function writeBackupMeta(m){if(typeof localWriteBlocked==="function"&&localWriteBlocked())return false;try{var payload=JSON.stringify(m);if(typeof localWriteBlocked==="function"&&localWriteBlocked())return false;localStorage.setItem(BACKUP_META_KEY,payload);return true;}catch(e){return false;}}
function totalCompletedTrainings(){
 syncStore();var count=0;
 for(var id in S.store){var history=S.store[id]&&S.store[id].history;if(!Array.isArray(history))continue;for(var i=0;i<history.length;i++)if(history[i]&&history[i].complete===true)count++;}
 return count;
}
function backupDatePart(ts){var d=new Date(ts),p=function(n){return n<10?"0"+n:String(n);};return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());}
function downloadFullBackup(prefix){
 var now=Date.now(),text=backupJSON(),sizeError=backupSizeError(text);
 if(sizeError){showModal("Backup zu groß",sizeError,[{label:"Originalstand sichern",cls:"primary",action:function(){downloadText("satzkraft-originalstand.json",text);}},{label:"Abbrechen",action:null}]);return false;}
 var ok=downloadText((prefix||"satzkraft-backup")+"-"+backupDatePart(now)+".json",text);
 if(ok){var done=totalCompletedTrainings();writeBackupMeta({lastAt:now,historyCount:done,remindedAt:done,trackingAt:now,snoozeUntil:0});}
 return ok;
}
function backupStatusText(){var m=readBackupMeta();return m.lastAt?"Letzter Backup-Export: "+new Date(m.lastAt).toLocaleString("de-DE",{dateStyle:"medium",timeStyle:"short"}):"Noch keine vollständige Sicherung auf diesem Gerät gespeichert.";}
function firstCompletedTrainingAt(){
 syncStore();var first=0;for(var id in S.store){var history=S.store[id]&&S.store[id].history;if(!Array.isArray(history))continue;history.forEach(function(entry){if(!entry||entry.complete!==true)return;var at=Number(entry.end)||Number(entry.start)||0;if(at>0&&(!first||at<first))first=at;});}return first;
}
function backupReminderDue(now){
 now=Number(now)||Date.now();var done=totalCompletedTrainings(),meta=readBackupMeta(),newSince=done-meta.historyCount,reference=meta.lastAt||meta.trackingAt||firstCompletedTrainingAt();
 if(newSince<=0||now<meta.snoozeUntil)return false;
 if(newSince>=5)return true;
 return !!(reference>0&&now-reference>=14*86400000);
}
var backupReminderPrompted=false;
function maybeShowBackupReminder(){
 if(backupReminderPrompted||active()||!backupReminderDue())return false;
 var m=document.getElementById("modal");if(m&&m.style.display==="flex")return false;
 if(document.getElementById("lib").classList.contains("open"))return false;
 backupReminderPrompted=true;
 var message=readBackupMeta().lastAt?"Seit deiner letzten Sicherung sind Trainings dazugekommen. Sichere deinen aktuellen Stand.":"Sichere deine Trainings zum ersten Mal als Datei auf deinem Gerät.";
 showModal("Zeit für ein Backup",message,[
  {label:"Backup herunterladen",cls:"primary",action:function(){handleBackupReminder("download");}},
  {label:"Später",action:function(){handleBackupReminder("later");}}
 ]);
 return true;
}
function handleBackupReminder(action){
 var meta=readBackupMeta();if(action==="later"){meta.snoozeUntil=Date.now()+7*86400000;writeBackupMeta(meta);}else if(action==="download")downloadFullBackup("satzkraft-backup");
 if(document.getElementById("lib").classList.contains("open"))renderLib();else renderView();
}
function workoutProgress(week,dayKey){
 var selectedDay=dayByKey(dayKey),exercises=typeof dayExercisesFor==="function"?dayExercisesFor(selectedDay,week):(selectedDay.ex||[]),totalSets=0,completedSets=0,completedExercises=0;
 exercises.forEach(function(ex){var need=setsForExercise(ex,week),stored=S.logs[week+"|"+dayKey+"|"+ex.id],done=0;totalSets+=need;for(var i=0;i<need;i++)if(stored&&stored.sets&&stored.sets[i]&&setComplete(ex,stored.sets[i])){completedSets++;done++;}if(need>0&&done===need)completedExercises++;});
 return{completedSets:completedSets,totalSets:totalSets,completedExercises:completedExercises,totalExercises:exercises.length,complete:exercises.length>0&&completedExercises===exercises.length};
}
function stopWorkout(deferPostFlow){
 if(localWriteBlocked()||!S.workout)return false;
 var w=S.workout,programId=S.active,week=w.week||S.week,day=w.day||S.day,now=Date.now();
 var complete=dayComplete(week,day),duration=w.accrued+(w.running?(now-w.startedAt)/1000:0);
 var swaps=complete?completedWorkoutSwaps(programId,week,day):[];
 var previousHistory=S.history,previousLogs=S.logs;
 // Stage only the changed rows. A failed write must leave the session retryable.
 S.history=previousHistory.slice();
 if(swaps.length){
  S.logs=Object.assign({},previousLogs);
  swaps.forEach(function(request){
   var key=week+"|"+day+"|"+request.exId;
   S.logs[key]=Object.assign({},previousLogs[key],{swapDecision:"pending"});
  });
 }
 replaceDayHistory(week,day,activityFinishEntry(w,{start:w.firstStart,end:now,dur:Math.max(1,Math.round(duration)),week:week,day:day,complete:complete,segments:(w.segmentsBase||0)+1}));
 S.workout=null;
 if(flushSave()===false){
  S.workout=w;S.history=previousHistory;S.logs=previousLogs;syncStore();
  return false;
 }
 clearDonePrompt();cancelAllAutoRest();resetRestState();clearRestFocus();releaseWakeLock();
 expandedDoneExercises={};cancelAllDoneCollapse();
 postWorkoutSwapProgramId=programId;postWorkoutSwapQueue=swaps;
 renderBar();renderView();
 if(!deferPostFlow)continuePostWorkoutFlow(programId);
}
function confirmStop(){
 var w=S.workout;if(!w)return;var repeat=w.mode==="repeat",progress=workoutProgress(w.week||S.week,w.day||S.day),summary=progress.completedSets+" von "+progress.totalSets+" Sätzen · "+progress.completedExercises+" von "+progress.totalExercises+" Übungen erledigt.<br><br>",msg,label,cls="primary";
 if(repeat){msg=summary+"Der Trainingsplan übernimmt die Satzwerte und die Zeit dieser Wiederholung. In Aktivität bleiben beide Workouts erhalten.";label="Wiederholung speichern & beenden";cls="danger";}
 else if(progress.complete){msg=summary+"Alle Sätze sind erfasst. Die gesamte Trainingszeit wird gespeichert.";label="Training speichern & beenden";}
 else{msg=summary+"Deine Eingaben bleiben gespeichert. Du kannst später fortsetzen.";label="Speichern & später fortsetzen";}
 var actions=[{label:label,cls:cls,action:stopWorkout}];
 if(validWorkoutDiscardSnapshot(w.discardSnapshot,w,PROG(),S.active))actions.push({label:"Training verwerfen …",cls:"danger",action:confirmDiscardWorkout});
 else msg+='<br><br><small>Verwerfen ist ab der nächsten neu gestarteten Einheit verfügbar.</small>';
 actions.push({label:"Weiter trainieren",action:null});
 showModal("Training beenden?",msg,actions);
}
var donePromptTimer=null,DONE_PROMPT_DELAY=1200;
function clearDonePrompt(){if(donePromptTimer){clearTimeout(donePromptTimer);donePromptTimer=null;}}
function maybeAskDone(){
 var w=S.workout;
 clearDonePrompt();
 if(!w||w.askedDone||!dayExercisesFor(dayByKey(S.day),S.week).every(isDone))return;
 donePromptTimer=setTimeout(function(){
  donePromptTimer=null;
  if(localWriteBlocked()||!S.workout||S.workout!==w||w.askedDone||!dayExercisesFor(dayByKey(S.day),S.week).every(isDone))return;
  if(restPhase||Object.keys(autoRestTimers).length){maybeAskDone();return;}
  var modal=document.getElementById("modal");
  if(modal&&modal.style.display==="flex"){maybeAskDone();return;}
  w.askedDone=true;w.completedAt=Date.now();save();
  showModal("Alle Übungen erledigt 💪","Training beenden oder weitermachen? Bei „weiter“ stoppt die Zeit zur Sicherheit automatisch nach 60 Minuten.",[{label:"Training beenden",cls:"primary",action:stopWorkout},{label:"Weiter trainieren",action:null}]);
 },DONE_PROMPT_DELAY);
}
function autoStop(reason){if(typeof localWriteBlocked==="function"&&localWriteBlocked())return false;if(!S.workout||storageErrorShown)return;var programId=S.active;if(stopWorkout(true)===false)return;showModal("Training automatisch beendet",reason,[{label:"OK",cls:"primary",action:function(){continuePostWorkoutFlow(programId);}}]);}
// In Safari the keyboard shrinks the visual viewport. A native web view can
// resize the layout viewport too, so remember its height before set entry.
var restLayoutHeight=0,restLayoutWidth=0,setKeyboardOpen=false;
function syncRestViewport(){
 var viewport=window.visualViewport;
 if(!viewport)return;
 var layout=document.documentElement,field=document.activeElement;
 var editingSet=!!(field&&field.dataset&&field.dataset.setKind);
 if(!restLayoutHeight||restLayoutWidth!==layout.clientWidth||(!editingSet&&!setKeyboardOpen)){
  restLayoutHeight=layout.clientHeight;restLayoutWidth=layout.clientWidth;
 }
 var fullHeight=window.matchMedia("(pointer: coarse)").matches?Math.max(layout.clientHeight,restLayoutHeight):layout.clientHeight;
 // Exclude small changes from browser chrome and compensate for pinch zoom.
 setKeyboardOpen=!!(editingSet||setKeyboardOpen)&&fullHeight-viewport.height*viewport.scale>100;
 var bar=document.getElementById("bar");
 bar.hidden=setKeyboardOpen&&(restPhase==="countdown"||restPhase==="set");
 var inset=restPhase&&!bar.hidden&&Math.abs(viewport.scale-1)<0.01
  ? Math.max(0,Math.round(layout.clientHeight-viewport.height-viewport.offsetTop))
  : 0;
 var current=bar.style.getPropertyValue("--rest-viewport-inset");
 if(inset && current!==inset+"px")bar.style.setProperty("--rest-viewport-inset",inset+"px");
 else if(!inset && current)bar.style.removeProperty("--rest-viewport-inset");
}
if(window.visualViewport){
 window.visualViewport.addEventListener("resize",syncRestViewport);
 window.visualViewport.addEventListener("scroll",syncRestViewport);
 document.addEventListener("focusin",syncRestViewport);
 document.addEventListener("focusout",function(){requestAnimationFrame(syncRestViewport);});
}
function renderBar(){
 var bar=document.getElementById("bar"),w=S.workout,h="";
 if(!w){
  if(correctionActive())h='<div class="barwrap"><div class="start-only"><button class="bbtn" id="cancelcorrection">'+icon("close")+' Abbrechen</button><button class="bbtn go" id="finishcorrection">'+icon("check")+' Speichern</button></div></div>';
  else{
   var access=workoutAccess(S.week,S.day),completed=unitComplete(S.week,S.day);
   if(completed){
    h='<div class="barwrap"><div class="start-only"><button class="bbtn go" id="correctvalues">'+icon("edit")+' Workout bearbeiten</button></div></div>';
   }else if(access.allowed){
    h='<div class="barwrap"><div class="start-only"><button class="bbtn go" id="startw">'+icon("play")+' Training '+(access.mode==="continue"?"fortsetzen":"starten")+'</button></div></div>';
   }
  }
 }else if(restPhase==="hold"){
  var held=holdElapsedSeconds(),targetMode=holdTimerMode==="target",holdPct=targetMode&&holdMax?Math.max(0,Math.min(100,held/holdMax*100)):(holdBest?Math.max(0,Math.min(100,held/holdBest*100)):0),holdReached=targetMode&&holdMin!=null&&held>=holdMin,holdSub=targetMode&&holdMin!=null?(holdReached?"Ziel erreicht · Ende bei "+fmtSeconds(holdMax):"Ziel "+fmtSecondsRange(holdMin,holdMax)):(holdBest?"Maximalzeit · Bestwert "+fmtSeconds(holdBest):"Maximalzeit · selbst stoppen");
  h='<div class="barwrap"><div class="restbar holdmode" id="holdBar"><div class="restfill" id="holdFill" style="width:'+holdPct+'%"></div><div class="restcontent"><div class="restname"><div class="main">'+esc(restExerciseName)+'</div><div class="subline" id="holdStatus">'+holdSub+'</div></div><span class="tbig" id="holdCount">'+fmtTime(held)+'</span><div class="holdactions"><button class="bbtn go" id="stophold">Stopp &amp; eintragen</button><button class="bbtn stop mini" id="cancelhold" aria-label="Timer abbrechen">Abbrechen</button></div></div></div></div>';
 }else if(restPhase==="countdown"&&restEnd){
  var rem=Math.max(0,Math.ceil((restEnd-Date.now())/1000)),pct=restTotal>0?Math.max(0,Math.min(100,(rem/restTotal)*100)):0;
  h='<div class="barwrap"><div class="restbar"><div class="restfill" id="restFill" style="width:'+pct+'%"></div><div class="restcontent"><div class="restname"><div class="main">'+esc(restExerciseName)+'</div><div class="subline">Satzpause</div></div><button class="bbtn mini" data-radj="-15">−15</button><span class="tbig" id="rtCount">'+fmtTime(rem)+'</span><button class="bbtn mini" data-radj="15">+15</button><button class="bbtn stop mini" id="stopr" aria-label="Satzpause beenden">'+icon("stop")+'</button></div></div></div>';
 }else if(restPhase==="set"){
  var setEx=findEx(restExId),setList=setEx?getSets(setEx):[],setFinished=!!(setEx&&setList[restNextSet]&&setComplete(setEx,setList[restNextSet]));
  var isLast=restNextSet>=setList.length-1,setLabel=setFinished?(isLast?"Übung abgeschlossen":"Satz "+(restNextSet+1)+" abgeschlossen"):"Satz "+(restNextSet+1)+" eintragen";
  h='<div class="barwrap"><div class="restbar setmode"><div class="restfill" style="width:100%"></div><div class="restcontent"><div class="restname"><div class="main">'+esc(restExerciseName)+'</div><div class="subline">'+setLabel+'</div></div>'+(!isLast?'<button class="bbtn nextpause" id="nextpause"'+(setFinished?"":" disabled")+'>Nächste Satzpause</button>':'')+'<button class="bbtn stop mini" id="stopr" aria-label="Pausenmodus schließen">'+icon("stop")+'</button></div></div></div>';
 }else{
  h='';
 }
 bar.innerHTML=h;
 syncRestViewport();
 bar.classList.toggle("is-hidden",!h);
 document.body.classList.toggle("bar-hidden",!h);
}
function setClockText(node,text){
 if(node&&node.textContent!==text)node.textContent=text;
}
var lastWorkoutTick=0;
function tickWorkoutTimers(){
 var w=S.workout;
 if(!w||localWriteBlocked())return;
 lastWorkoutTick=Date.now();
 if(w.running){
  var elapsedText=fmtTime(elapsedSec());
  setClockText(document.getElementById("barWtElapsed"),elapsedText);
  setClockText(document.getElementById("liveWtElapsed"),elapsedText);
 }
 if(w.completedAt && Date.now()-w.completedAt>GRACE){
  autoStop("60 Minuten nach Abschluss automatisch gestoppt.");return;
 }
 if(hardcapElapsedSec()*1000>HARDCAP){
  autoStop("Zeitlimit (3 Std.) erreicht – automatisch gestoppt.");return;
 }
 if(restPhase==="countdown"&&restEnd){var rem=Math.ceil((restEnd-Date.now())/1000);if(rem<=0){endRest();}else{var rc=document.getElementById("rtCount");setClockText(rc,fmtTime(rem));var fill=document.getElementById("restFill");if(fill&&restTotal>0)fill.style.width=Math.max(0,Math.min(100,(rem/restTotal)*100))+"%";}}
 if(restPhase==="hold"){var held=holdElapsedSeconds(),targetMode=holdTimerMode==="target",count=document.getElementById("holdCount"),holdFill=document.getElementById("holdFill"),status=document.getElementById("holdStatus");setClockText(count,fmtTime(held));if(holdFill){var benchmark=targetMode?holdMax:holdBest;if(benchmark)holdFill.style.width=Math.max(0,Math.min(100,held/benchmark*100))+"%";}if(targetMode&&holdMin!=null&&held>=holdMin){setClockText(status,"Ziel erreicht · Ende bei "+fmtSeconds(holdMax));}if(targetMode&&holdMax!=null&&held>=holdMax&&!holdMaxAlerted){holdMaxAlerted=true;signalWorkoutTimer([250,100,400]);finishHold(holdMax);}}
}
function resumeWorkoutTimers(){
 syncRestViewport();
 tickWorkoutTimers();
}
document.addEventListener("visibilitychange",function(){
 if(document.visibilityState==="visible")resumeWorkoutTimers();
});
// Touch scrolling can delay interval callbacks. Only catch up a missed tick.
window.addEventListener("scroll",function(){
 if(restPhase && Date.now()-lastWorkoutTick>=1000)tickWorkoutTimers();
},{passive:true});
setInterval(tickWorkoutTimers,250);
