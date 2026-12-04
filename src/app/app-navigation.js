// Navigation between existing views. Workout state and rendering stay owned by
// training-view/timers-workout; switching views never starts or pauses a session.
var appNavigationRequest=0;
function appNavHtml(selected){
 var items=[{key:"start",label:"Training",icon:"dumbbell"},{key:"plans",label:"Pläne",icon:"plans"},{key:"progress",label:"Aktivität",icon:"chart"}];
 return '<nav class="appnav" aria-label="Hauptnavigation"><div class="appnav-inner">'+items.map(function(item){return '<button type="button" data-app-section="'+item.key+'"'+(selected===item.key?' aria-current="page"':'')+'>'+icon(item.icon)+'<span>'+item.label+'</span></button>';}).join('')+'</div></nav>';
}
function appNavigationBlocked(){
 var modal=document.getElementById("modal"),notice=document.getElementById("windowNotice"),wucd=document.getElementById("wucd");
 return !!(modal&&modal.style.display==="flex"||notice&&!notice.hidden||wucd&&wucd.classList.contains("open")||typeof backupRestorePending!=="undefined"&&backupRestorePending);
}
async function navigateAppSection(section){
 if(["start","plans","progress"].indexOf(section)<0||appNavigationBlocked())return false;
 var request=++appNavigationRequest,lib=document.getElementById("lib"),report=document.getElementById("report"),protocol=document.getElementById("protocol");
 if(section==="plans"&&lib.classList.contains("open")||section==="progress"&&report.classList.contains("open")&&!protocol.classList.contains("open"))return true;
 if(protocol.classList.contains("open"))closeProtocol();
 if(report.classList.contains("open"))closeReport();
 if(lib.classList.contains("open")){
  closeLib();
  // Existing editor/personal-exercise confirmation owns unsaved drafts.
  if(lib.classList.contains("open"))return false;
 }
 if(section==="start")return true;
 if(section==="plans"){openLib();return true;}
 var workoutAtRequest=typeof S!=="undefined"?S.workout:null;
 if(typeof EXERCISE_LIBRARY!=="undefined"&&EXERCISE_LIBRARY===null)await loadExerciseLibrary();
 // A second tab selection or an intervening dialog cancels a late report open.
 if(request!==appNavigationRequest||appNavigationBlocked()||lib.classList.contains("open")||report.classList.contains("open")||protocol.classList.contains("open")||typeof S!=="undefined"&&S.workout!==workoutAtRequest)return false;
 openReport(undefined,undefined,true);return true;
}
function openAppSettings(){
 if(appNavigationBlocked())return false;
 ++appNavigationRequest;showSettings();return true;
}
function handleAppSectionClick(event){
 var settings=event.target.closest&&event.target.closest("button[data-app-settings]");
 if(settings){event.preventDefault();openAppSettings();return;}
 var button=event.target.closest&&event.target.closest("button[data-app-section]");
 if(!button)return;
 event.preventDefault();
 navigateAppSection(button.dataset.appSection).catch(function(){showModal("Auswertung nicht geöffnet","Versuche es bitte erneut.",[{label:"OK",cls:"primary",action:null}]);});
}
["app","lib","report"].forEach(function(id){document.getElementById(id).addEventListener("click",handleAppSectionClick);});
