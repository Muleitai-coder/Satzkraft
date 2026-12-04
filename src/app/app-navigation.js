// Navigation between existing views. Workout state and rendering stay owned by
// training-view/timers-workout; switching views never starts or pauses a session.
var appNavigationRequest=0;
function initializeAppNavigation(){
 var nav=document.getElementById("appnav");
 var app=document.getElementById("app"),lib=document.getElementById("lib"),report=document.getElementById("report");
 var items=[{key:"start",label:"Training",icon:"dumbbell"},{key:"plans",label:"Pläne",icon:"plans"},{key:"progress",label:"Aktivität",icon:"chart"}];
 nav.innerHTML='<div class="appnav-inner">'+items.map(function(item){
  return '<button type="button" data-app-section="'+item.key+'">'+icon(item.icon)+'<span>'+item.label+'</span></button>';
 }).join('')+'</div>';
 nav.addEventListener("click",handleAppSectionClick);
 function sync(){
  var surface=report.classList.contains("open")?report:lib.classList.contains("open")?lib:app;
  var page=surface.firstElementChild,section=page&&!surface.inert&&page.dataset.mainSection;
  nav.hidden=!section;
  nav.querySelectorAll("button").forEach(function(button){
   if(button.dataset.appSection===section)button.setAttribute("aria-current","page");
   else button.removeAttribute("aria-current");
  });
  var reportIsPage=!!(report.firstElementChild&&report.firstElementChild.dataset.mainSection);
  report.setAttribute("role",reportIsPage?"main":"dialog");
  if(reportIsPage)report.removeAttribute("aria-modal");else report.setAttribute("aria-modal","true");
 }
 // Only observe the page boundary. Set edits and scrolling never rebuild the tab bar.
 var observer=new MutationObserver(sync);
 [app,lib,report].forEach(function(surface){
  observer.observe(surface,{childList:true,attributes:true,attributeFilter:["inert","class"]});
 });
 sync();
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
