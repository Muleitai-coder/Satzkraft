// A small, resumable guide. These UI drafts never replace a training program.
var PLAN_SETUP_KEY="satzkraft-plan-setup-v1",FIRST_RUN_KEY="satzkraft-first-run-v1";
var importEntryFromAi=false;
var guideOrigin='',setupFromGuide=false,guideSettingsSection='plans';
var planSetupView="",planSetupDrafts={transfer:"",create:""},planSetupSaveTimer=null,planSetupDirty=false,planSetupSaveFailed=false;
function flushPlanSetupDraft(){
 clearTimeout(planSetupSaveTimer);planSetupSaveTimer=null;
 if(!planSetupDirty||localWriteBlocked())return !planSetupDirty;
 try{
  var draft={version:1,importFromAi:importEntryFromAi,view:planSetupView,mode:externalAiMode,drafts:planSetupDrafts,input:importInputText,sourceName:importSourceName};
  if(!draft.view&&!draft.input&&!draft.drafts.transfer&&!draft.drafts.create)localStorage.removeItem(PLAN_SETUP_KEY);
  else localStorage.setItem(PLAN_SETUP_KEY,JSON.stringify(draft));
  planSetupDirty=false;planSetupSaveFailed=false;return true;
 }catch(e){planSetupSaveFailed=true;var notice=document.getElementById("setup-save-status");if(notice)notice.textContent="Dein Text konnte nicht auf diesem Gerät gesichert werden. Kopiere ihn, bevor du die App schließt.";return false;}
}
function rememberPlanSetup(view){
 if(view!==undefined)planSetupView=view;
 planSetupDrafts[externalAiMode==="create"?"create":"transfer"]=externalAiWish;
 planSetupDirty=true;clearTimeout(planSetupSaveTimer);planSetupSaveTimer=setTimeout(flushPlanSetupDraft,180);
}
function restorePlanSetupDraft(){
 clearTimeout(planSetupSaveTimer);planSetupSaveTimer=null;planSetupDirty=false;planSetupSaveFailed=false;
 importEntryFromAi=false;planSetupView="";planSetupDrafts={transfer:"",create:""};externalAiMode="transfer";externalAiWish="";importInputText="";importSourceName="";
 try{
  var raw=localStorage.getItem(PLAN_SETUP_KEY);if(!raw)return;
  var draft=JSON.parse(raw);
  if(!draft||draft.version!==1||!draft.drafts||!["transfer","create"].includes(draft.mode)||!["","choice","ai-text","ai-copy","import"].includes(draft.view))return;
  if([draft.drafts.transfer,draft.drafts.create].some(function(value){return typeof value!=="string"||value.length>30000;})||typeof draft.input!=="string"||draft.input.length>5000000)return;
  externalAiMode=draft.mode;planSetupDrafts={transfer:draft.drafts.transfer,create:draft.drafts.create};externalAiWish=planSetupDrafts[externalAiMode];importInputText=draft.input;importSourceName=typeof draft.sourceName==="string"?draft.sourceName.slice(0,255):"";planSetupView=draft.view;importEntryFromAi=typeof draft.importFromAi==='boolean'?draft.importFromAi:!!externalAiWish.trim();
 }catch(e){/* An unreadable UI draft must not affect stored training data. */}
}
function markFirstRunSeen(){if(localWriteBlocked())return;try{localStorage.setItem(FIRST_RUN_KEY,"1");}catch(e){}}
function setupHeader(title,backId){return pageHeaderHtml(title,{backId:backId||'setupback'});}
function setupSteps(current){return '<ol class="setup-progress" aria-label="Dein Plan in drei Schritten">'+['Dein Plan','Deine KI','Prüfen'].map(function(label,index){return '<li'+(current===index+1?' aria-current="step"':'')+'><span>'+(index+1)+'</span>'+label+'</li>';}).join('')+'</ol>';}
function setupSaveStatus(){return '<p id="setup-save-status" class="libnote" role="status">'+(planSetupSaveFailed?'Dein Text konnte nicht gesichert werden. Kopiere ihn, bevor du die App schließt.':'Dein Entwurf bleibt auf diesem Gerät, wenn du zur KI wechselst.')+'</p>';}
function returnFromGuide(){
 if(guideOrigin!=='settings'){
  renderLib();
  focusSurface(document.getElementById('lib'),'#setuphelp');
  return;
 }
 renderLib();
 navigateAppSection(guideSettingsSection).then(function(){
  var root=document.getElementById(guideSettingsSection==='plans'?'lib':guideSettingsSection==='progress'?'report':'app');
  var opener=root.querySelector('[data-app-settings],#settingsbtn');
  if(opener)opener.focus();
  showSettings();
  focusSurface(document.getElementById('modal'),'[data-settings-help]');
 });
}
function renderFirstRunGuide(origin){
 var fromImport=origin==='import';
 if(!fromImport)guideOrigin=origin||'welcome';
 var welcome=!origin||origin==='welcome';
 var intro='<div class="libbox setupbox"><div class="topright">'+brandHtml()+'</div><h1 class="ptitle" id="welcome-title" tabindex="-1">Dein Plan.<br>Dein Training.</h1><p class="setup-lead">Deinen Plan einrichten. Trainieren. Fortschritte sehen.</p>';
 var steps='<ol class="setup-explainer"><li><b>Plan mitbringen</b><span>Nutze deinen eigenen Plan oder erstelle einen mit deiner KI.</span></li><li><b>In Ruhe prüfen</b><span>Sieh dir die Übungen vor dem Speichern an.</span></li><li><b>Loslegen</b><span>Starte dein Training und halte deine Sätze fest.</span></li></ol>';
 var backId=fromImport?'importguideback':'guideback';
 var h=welcome?intro:'<div class="libbox setupbox">'+pageHeaderHtml('So geht’s',{backId:backId});
 h+=steps;
 if(!fromImport)h+='<button type="button" class="smallbtn go setup-primary" id="setupstart">Plan hinzufügen</button>';
 if(welcome)h+='<button type="button" class="progtextaction setup-secondary" id="setupskip">Erst einmal ansehen</button>';
 h+='<p class="libnote">Ohne Konto. Deine Trainingsdaten bleiben auf diesem Gerät.</p></div>';
 var lib=document.getElementById("lib");
 setPlanPageHtml(h);
 lib.scrollTop=0;
 focusSurface(lib,welcome?'#welcome-title':'[data-page-back]');
}
function setupChoiceHtml(attributes,symbol,title,detail){
 return '<button type="button" class="setup-choice" '+attributes+'><span>'+icon(symbol)+'</span><span><b>'+title+'</b><small>'+detail+'</small></span>'+icon('chevron-right')+'</button>';
}
function renderPlanSetup(){
 if(programWriteLocked()){showProgramWriteLocked();return;}
 markFirstRunSeen();rememberPlanSetup("choice");
 var h='<div class="libbox setupbox">'+setupHeader('Plan hinzufügen','createhubback');
 h+=setupChoiceHtml('id="setupimport"','download','Vorhandenen Plan übernehmen','Aus Text, einer Datei oder deiner KI.');
 h+=setupChoiceHtml('data-ai-mode="create"','sparkle','Mit KI erstellen','Aus deinem Ziel und deinen Trainingstagen.');
 h+=setupChoiceHtml('id="setuptemplates"','plans','Vorlage auswählen','Mit einem fertigen Satzkraft-Plan beginnen.');
 h+=setupChoiceHtml('id="manualcreate"','edit','Selbst zusammenstellen','Übungen, Sätze und Wochen festlegen.');
 setPlanPageHtml(h+'</div>');focusSurface(document.getElementById("lib"),"#createhubback");
}
function renderPlanImportChoice(){
 if(programWriteLocked()){showProgramWriteLocked();return;}
 rememberPlanSetup('choice');
 var h='<div class="libbox setupbox">'+setupHeader('Plan übernehmen');
 h+=setupChoiceHtml('id="importbtn"','download','Antwort oder Datei einfügen','Dein Plan liegt schon im Satzkraft-Format vor.');
 h+=setupChoiceHtml('data-ai-mode="transfer"','edit','Text oder Notizen vorbereiten','Deine KI bringt den Plan ins passende Format.');
 setPlanPageHtml(h+'</div>');focusSurface(document.getElementById('lib'),'#setupback');
}
function chooseExternalAiMode(mode){
 if(programWriteLocked()){showProgramWriteLocked();return;}
 planSetupDrafts[externalAiMode==="create"?"create":"transfer"]=externalAiWish;
 externalAiMode=mode==="create"?"create":"transfer";externalAiWish=planSetupDrafts[externalAiMode];renderExternalAiCreate();
}
function renderAiCopyStep(){
 if(!externalAiWish.trim()){renderExternalAiCreate();return;}
 rememberPlanSetup("ai-copy");
 var h='<div class="libbox setupbox">'+setupHeader('Bei deiner KI einfügen','aitextback')+setupSteps(2)+'<h2 class="setup-title">Text kopieren und zur KI wechseln.</h2><ol class="setup-explainer"><li><b>Text kopieren</b><span>Der Text enthält deinen '+(externalAiMode==='create'?'Wunsch':'Plan')+' und die Regeln, die Satzkraft braucht.</span></li><li><b>Bei deiner KI einfügen</b><span>Öffne zum Beispiel ChatGPT oder Claude. Füge den Text in einen Chat ein und sende ihn ab.</span></li><li><b>Die Antwort mitbringen</b><span>Kopiere die Antwort und füge sie hier ein.</span></li></ol>';
 h+='<button type="button" class="smallbtn go setup-primary" id="tplpromptcopy">Text für meine KI kopieren</button><button type="button" class="smallbtn setup-primary" id="importbtn">Ich habe die Antwort</button>'+setupSaveStatus()+'<details class="setup-details"><summary>Was wird an die KI geschickt?</summary><p>Nur der Text, den du selbst kopierst und dort einfügst. Satzkraft verbindet sich nicht mit deiner KI und überträgt keine Trainingsdaten automatisch.</p></details></div>';
 setPlanPageHtml(h);focusSurface(document.getElementById("lib"),"#aitextback");
}
function copySetupPrompt(){
 var text=externalAiPrompt(externalAiWish,externalAiMode);flushPlanSetupDraft();
 copyText(text).then(function(ok){
  if(ok)showModal('Text kopiert','Sende den Text an deine KI. Füge ihre Antwort anschließend hier ein.',[{label:'Alles klar',cls:'primary',action:null}]);
  else showModal('Text selbst kopieren','Halte den Text gedrückt und wähle „Alles auswählen“ → „Kopieren“.<textarea class="libta setup-copy-fallback" aria-label="Text für deine KI" readonly>'+esc(text)+'</textarea>',[{label:'Zurück',cls:'primary',action:null}]);
 });
}
function copyImportRepair(){
 var issue=importIssue||pendingProgramImport;if(!issue)return;
 var text=externalAiRepairPrompt(issue);
 copyText(text).then(function(ok){showModal(ok?'Korrekturtext kopiert':'Text selbst kopieren',ok?'Füge den Text in denselben KI-Chat ein. Bringe danach die korrigierte Antwort zurück. Dein bisheriger Plan bleibt unverändert.':'Kopiere diesen Text in deinen KI-Chat.<textarea class="libta setup-copy-fallback" aria-label="Korrekturtext für deine KI" readonly>'+esc(text)+'</textarea>',[{label:'Antwort einfügen',cls:'primary',action:renderImportEntry},{label:'Zurück',action:null}]);});
}
function clearSavedPlanSetupDraft(){
 planSetupDrafts[externalAiMode]="";externalAiWish="";importInputText="";importSourceName="";rememberPlanSetup("");flushPlanSetupDraft();markFirstRunSeen();
}
function completePlanSetup(){
 clearSavedPlanSetupDraft();
 showModal('Dein Plan ist bereit','<ol class="setup-explainer"><li><b>Trainingstag wählen</b><span>Öffne den Tag, den du heute trainieren möchtest.</span></li><li><b>Training starten</b><span>Tippe auf „Training starten“. Die Zeit läuft jetzt mit.</span></li><li><b>Nach jedem Satz eintragen</b><span>Trage Wiederholungen oder Zeit ein – und bei Gewichtsübungen das benutzte Gewicht. Die Satzpause startet nach einer vollständigen Eingabe.</span></li></ol>',[{label:'Zum Training',cls:'primary',action:function(){focusSurface(document.getElementById('app'),'#startw');}}]);
}
function maybeShowFirstRunGuide(){
 if(loadIssueText||active()||pendingProgramImport||importIssue||resumedPendingWorkoutSwaps||localWriteBlocked())return false;
 try{if(localStorage.getItem(FIRST_RUN_KEY)||hasExistingTrainingData(S))return false;}catch(e){return false;}
 openLib();renderFirstRunGuide();return true;
}
function maybeResumePlanSetup(){
 if(!planSetupView||loadIssueText||active()||pendingProgramImport||importIssue||resumedPendingWorkoutSwaps||localWriteBlocked())return false;
 openLib();if(planSetupView==='import')renderImportEntry();else if(planSetupView==='ai-copy')renderAiCopyStep();else if(planSetupView==='ai-text')renderExternalAiCreate();else renderPlanSetup();return true;
}
function openTrainingFromNative(){
 if(localWriteBlocked()||backupRestorePending)return false;
 var modal=document.getElementById('modal');if(modal.style.display!=='none'&&modal.children.length)return false;
 if(document.getElementById('wucd').classList.contains('open'))return true;
 if(editorHasUnsavedChanges()||(personalDraft&&personalExerciseHasChanges())){showModal('Dein Entwurf ist noch offen','Speichere deinen Entwurf oder gehe zurück. Dein Training bleibt erhalten.',[{label:'Weiter bearbeiten',cls:'primary',action:null}]);return false;}
 try{if(!localStorage.getItem(FIRST_RUN_KEY)&&!hasExistingTrainingData(S)){openLib();renderFirstRunGuide();return true;}}catch(e){}
 if(planSetupView){rememberPlanSetup('');flushPlanSetupDraft();}
 closeProtocol();closeReport();var lib=document.getElementById('lib');if(lib.classList.contains('open'))closeLib();
 unlockSurfaceScroll();renderView();renderBar();updateSurfaceIsolation();focusSurface(document.getElementById('app'),active()?(S.workout.running?'#pausew':'#resumew'):'#startw');return true;
}
document.addEventListener('visibilitychange',function(){if(document.hidden)flushPlanSetupDraft();});
window.addEventListener('pagehide',flushPlanSetupDraft);
