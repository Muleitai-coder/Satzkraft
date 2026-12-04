// ---------- PWA ----------
// Favicon und Apple-Touch-Icon werden statisch aus der gemeinsamen Shell geladen.
if("serviceWorker" in navigator){
 window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){});});
}

var localWriterInitialized=false,resumedPendingWorkoutSwaps=false;
function loadWorkingExample() {
 if(location.origin!=="http://localhost:4198"||window.top!==window)return;
 var marker="satzkraft-working-example-v2";
 if(localStorage.getItem(marker))return;
 import("./qa/preview/example-data.js").then(function(module){
  return module.ensureWorkingExample(window,"satzkraft-working-example-v1",marker);
 }).catch(function(error){console.warn("Beispieldaten der Arbeitsversion:",error.message);});
}
function initializeWritableApp(){
// Decide from the loaded profile, before setup, import or local examples can add a plan.
if(!hasExistingTrainingData(S))markRedesignNoticeSeen();
try{localStorage.removeItem("satzkraft-training-view-v1");}catch(e){}
removeLegacyCoachAnswers();
restorePlanSetupDraft();
loadWorkingExample();
renderView();renderBar();
// Übungsbibliothek früh laden: liefert u. a. den Kurzhantel-Hinweis in der Trainingsansicht.
loadExerciseLibrary().then(function(){renderView();});
(function(){
 try{
  if(loadIssueText)return;
  if(location.hash.indexOf("#p=")===0){
   var json=decodeURIComponent(escape(atob(location.hash.slice(3))));
   history.replaceState(null,"",location.pathname);
   openLib();beginProgramImport(json,"link","Geteilter Link");
  }
 }catch(e){}
})();
resumedPendingWorkoutSwaps=false;
if(!loadIssueText&&!active()&&!pendingProgramImport)resumedPendingWorkoutSwaps=resumePendingWorkoutSwapFlow(S.active);

if(maybeResumePlanSetup()||maybeShowFirstRunGuide())return;
if(!maybeShowRedesignNotice())maybeShowBackupReminder();
}
// ---------- Einmaliger Hinweis auf das Design-Update ----------
function hasExistingTrainingData(state){
 if(!state||!state.programs||!state.store)return false;
 if(Object.keys(state.programs).length>1)return true;
 if(state.active&&state.active!=="default")return true;
 if(state.programs.default&&state.programs.default.updatedAt)return true;
 var ids=Object.keys(state.store);
 for(var i=0;i<ids.length;i++){
  var st=state.store[ids[i]];
  if(!st)continue;
  if(Array.isArray(st.history)&&st.history.length)return true;
  if(st.logs&&typeof st.logs==="object"&&Object.keys(st.logs).length)return true;
  if([st.tg,st.barw,st.notes,st.timeDrafts].some(function(values){return values&&Object.keys(values).length;}))return true;
  if(st.week>1)return true;
  if(st.workout)return true;
 }
 return false;
}
function redesignNoticeSeen(){try{return !!localStorage.getItem(REDESIGN_NOTICE_KEY);}catch(e){return true;}}
function markRedesignNoticeSeen(){if(localWriteBlocked())return;try{localStorage.setItem(REDESIGN_NOTICE_KEY,"1");}catch(e){}}
function showRedesignNotice(){
 var plan=S.programs[S.active],store=S.store[S.active];
 var workouts=activityBlockRecords(S.programs,S.active,store);
 var sets=activityLifetimeSummary({workouts:workouts}).sets;
 var saved=[];
 if(workouts.length)saved.push(workouts.length===1?"1 Workout":workouts.length+" Workouts");
 if(sets)saved.push(sets===1?"1 erfasster Satz":sets+" erfasste Sätze");
 showModal("Dein Trainingsstand ist bereit",
  'Berlin Neon hat deinen Plan <b>'+esc(plan.name)+'</b> auf diesem Gerät geladen. Du trainierst in Woche '+esc(String(store.week))+'.'+
  (saved.length?'<p>'+saved.join(' · ')+'</p>':''),
  [{label:"Weiter zum Plan",cls:"primary",action:null},{label:"Alle Neuerungen ansehen",action:showVersionInfo}]);
}
function maybeShowRedesignNotice(){
 if(loadIssueText||localWriteBlocked()||active()||pendingProgramImport||importIssue||resumedPendingWorkoutSwaps||redesignNoticeSeen())return false;
 if(!hasExistingTrainingData(S)){markRedesignNoticeSeen();return false;}
 markRedesignNoticeSeen();
 showRedesignNotice();
 return true;
}
initializeAppNavigation();
renderView();renderBar();
renderLocalWindowNotice();
requestLocalWriter();
