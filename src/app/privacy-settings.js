// Altbestand des entfernten API-Coachs: nur Antworten entfernen, Programme erhalten.
function removeLegacyCoachAnswers(){
 if(localWriteBlocked())return false;
 try{
  if(localStorage.getItem("satzkraft-coach-prefs")!=null){
   localStorage.setItem("satzkraft-coach-reset-v1","removed-api-"+Date.now());
   localStorage.removeItem("satzkraft-coach-prefs");
  }
  return true;
 }catch(e){return false;}
}
// Alte Testdaten bleiben ungenutzt erhalten; nur die bewusst bestätigte Komplettlöschung entfernt sie.
function localAppStorageKeys(){return[KEY,"cali-plan-v2",THEME_KEY,"satzkraft-first-run-v1","satzkraft-plan-setup-v1","satzkraft-training-view-v1",BACKUP_META_KEY,PERSIST_REQUEST_KEY,REDESIGN_NOTICE_KEY,"satzkraft-design-update-v1","satzkraft-coach-prefs","satzkraft-coach-reset-v1","satzkraft-device-test-mode-v1","satzkraft-device-test-reports-v1","satzkraft-device-test-v1:cali-plan-v3","satzkraft-device-test-v1:training-theme-v1","satzkraft-device-test-v1:satzkraft-backup-meta-v1","satzkraft-device-test-v1:satzkraft-storage-persist-v1","satzkraft-device-test-v1:satzkraft-design-update-v1","satzkraft-device-test-v1:satzkraft-reset-v1"];}
function clearLocalAppData(){
 if(typeof localWriteBlocked==="function"&&localWriteBlocked())return false;
 var keys=localAppStorageKeys(),previous={},previousGeneration="",nextGeneration=Date.now()+"-"+Math.random().toString(36).slice(2),snapshotComplete=false,mutationStarted=false,savePaused=false;
 try{
  keys.forEach(function(key){previous[key]=localStorage.getItem(key);});previousGeneration=localStorage.getItem(RESET_GENERATION_KEY)||"";snapshotComplete=true;
  clearTimeout(saveT);saveT=null;savePaused=true;backupRestorePending=true;localDataDeletionPending=true;
  mutationStarted=true;
  localStorage.setItem(RESET_GENERATION_KEY,nextGeneration);localResetGeneration=nextGeneration;
  keys.forEach(function(key){localStorage.removeItem(key);});
  setTimeout(function(){location.reload();},150);return true;
 }catch(error){
  if(snapshotComplete&&mutationStarted){
   try{keys.forEach(function(key){if(previous[key]==null)localStorage.removeItem(key);else localStorage.setItem(key,previous[key]);});}catch(restoreError){}
   try{if(previousGeneration)localStorage.setItem(RESET_GENERATION_KEY,previousGeneration);else localStorage.removeItem(RESET_GENERATION_KEY);localResetGeneration=previousGeneration;}catch(resetError){}
  }
  backupRestorePending=false;localDataDeletionPending=false;if(savePaused&&typeof save==="function")save();return false;
 }
}
function confirmClearAllLocalData(){
 showModal("Alle lokalen Daten löschen?","Programme, Fortschritt, Protokolle, Notizen und Einstellungen werden auf diesem Gerät dauerhaft entfernt. Ein vollständiges Backup sichert Programme und Trainingsdaten, aber nicht den Farbmodus.",[
  {label:"Backup herunterladen",cls:"primary",action:function(){if(!downloadFullBackup("satzkraft-vor-loeschen")){showModal("Löschen abgebrochen","Das Backup konnte nicht heruntergeladen werden. Deine Daten wurden nicht verändert.",[{label:"Zurück zu Einstellungen",cls:"primary",action:showSettings}]);return;}showModal("Backup gespeichert?","Prüfe, ob die Backup-Datei wirklich auf deinem Gerät angekommen ist. Erst der nächste Schritt löscht die lokalen Daten.",[{label:"Backup geprüft – Daten löschen",cls:"danger",action:function(){if(!clearLocalAppData())showModal("Löschen fehlgeschlagen","Der Browser hat das Löschen nicht vollständig zugelassen. Deine bisherigen Daten wurden soweit möglich wiederhergestellt.",[{label:"Zurück zu Einstellungen",action:showSettings}]);}},{label:"Abbrechen",action:showSettings}]);}},
  {label:"Ohne Backup löschen",cls:"danger",action:function(){if(!clearLocalAppData())showModal("Löschen fehlgeschlagen","Der Browser hat das Löschen nicht vollständig zugelassen. Deine bisherigen Daten wurden soweit möglich wiederhergestellt.",[{label:"Zurück zu Einstellungen",action:showSettings}]);}},
  {label:"Abbrechen",action:showSettings}
 ]);
}
// Settings share the protected surface, but are presented as a page. Keeping the
// underlying view mounted preserves editor drafts, workout inputs and scroll.
var settingsPage="main";
function showSettings(page){
 settingsPage=page==="about"||page==="versions"?page:"main";
 modalActions=[];
 var light=currentTheme()==="light",title=settingsPage==="about"?"Über Satzkraft":settingsPage==="versions"?"Version & Änderungen":"Einstellungen";
 var back=settingsPage==="versions"?"about":settingsPage==="about"?"main":"origin",backLabel=back==="about"?"Zurück zu Über Satzkraft":back==="main"?"Zurück zu Einstellungen":"Zurück";
 var h='<div class="settings-page">'+pageHeaderHtml(title,{titleId:'modaltitle',backAttribute:'data-settings-back="'+back+'"',backLabel:backLabel});
 if(settingsPage==="versions"){
  h+='<p class="settings-intro">Aktuelle App-Version <b>v'+esc(APP_VERSION)+'</b>. Dokumentierte App-Stände und ihre Änderungen.</p>'+versionHistoryHtml();
 }else if(settingsPage==="about"){
  h+='<section class="settings-section"><h2>Satzkraft</h2><p>Dein Plan. Dein Training. Dein Fortschritt.</p><p class="settings-secondary">Berlin Neon</p><p class="settings-secondary">App-Version v'+esc(APP_VERSION)+'</p></section>';
  h+='<button type="button" class="settings-row" data-settings-page="versions"><span><b>Version & Änderungen</b><small>Neue Funktionen und Verbesserungen</small></span>'+icon("chevron-right")+'</button>';
  h+='<p class="settings-credit">Entwickelt von Christian Woyack</p>';
 }else{
  var locked=typeof programWriteLocked==="function"&&programWriteLocked();
  h+='<section class="settings-section"><h2>Darstellung</h2><div class="setseg" role="group" aria-label="Farbmodus"><button type="button" class="setopt'+(light?'':' sel')+'" data-settheme="dark" aria-pressed="'+(!light)+'">Dunkel</button><button type="button" class="setopt'+(light?' sel':'')+'" data-settheme="light" aria-pressed="'+light+'">Hell</button></div></section>';
  h+='<section class="settings-section"><h2>Datensicherung</h2><p class="setbackupstatus" role="status">'+esc(backupStatusText())+'</p><div class="setactions"><button type="button" class="setbackupbtn" data-settings-backup="1">Vollständiges Backup sichern</button><button type="button" class="setbackupbtn" data-settings-restore="1"'+(locked?' disabled':'')+'>Backup wiederherstellen</button><input type="file" id="backupfile" hidden accept=".json,application/json"'+(locked?' disabled':'')+'></div><p class="settings-secondary">'+(locked?'Beende zuerst dein Training, um ein Backup wiederherzustellen.':'Vor dem Ersetzen wird dein aktueller Stand gesichert. Das Backup enthält Programme und Trainingsdaten und bleibt als Datei bei dir.')+'</p></section>';
  h+='<section class="settings-section"><h2>Datenschutz & Daten</h2><p>Programme und Trainingsdaten bleiben auf diesem Gerät. Es gibt keine automatische Synchronisierung. Inhalte für eine externe KI teilst du selbst.</p><button type="button" class="setbackupbtn danger" data-settings-clear-all="1">Alle lokalen App-Daten löschen</button></section>';
  h+='<section class="settings-section settings-information"><h2>Information</h2>'+(!programWriteLocked()?'<button type="button" class="settings-row" data-settings-help="1"><span><b>So geht’s</b><small>Deinen Plan in Satzkraft übernehmen</small></span>'+icon("chevron-right")+'</button>':'')+'<button type="button" class="settings-row" data-settings-page="about"><span><b>Über Satzkraft</b><small>Version v'+esc(APP_VERSION)+' · Berlin Neon Beta</small></span>'+icon("chevron-right")+'</button></section>';
 }
 var m=document.getElementById("modal");m.innerHTML=h+'</div>';m.scrollTop=0;openModalSurface(m);
}
function settingsBack(destination){
 if(destination==="origin"){hideModal();return;}
 showSettings(destination);
 focusSurface(document.getElementById("modal"),destination==="about"?'[data-settings-page="versions"]':'[data-settings-page="about"]');
}
function openSettingsAction(action){
 if(action==="restore"){
  if(programWriteLocked())return;
  var input=document.getElementById("backupfile");
  if(input){input.value="";input.click();}
  return;
 }
 guideSettingsSection=document.getElementById('report').classList.contains('open')?'progress':
  document.getElementById('lib').classList.contains('open')?'plans':'start';
 hideModal();
 navigateAppSection("plans").then(function(opened){
  if(!opened)return;
  renderFirstRunGuide("settings");
 }).catch(function(){showModal("Pläne nicht geöffnet","Versuche es bitte erneut.",[{label:"Zurück zu Einstellungen",cls:"primary",action:showSettings}]);});
}
function readSettingsBackupFile(input){
 if(programWriteLocked()||!input.files||!input.files[0])return;
 var file=input.files[0];input.value="";
 function returnToRestore(){showSettings();focusSurface(document.getElementById("modal"),"[data-settings-restore]");}
 function failed(message){showModal("Backup nicht geladen",message+" Deine aktuellen Daten bleiben unverändert.",[{label:"Zurück zu Einstellungen",cls:"primary",action:returnToRestore}]);}
 if(backupFileTooLarge(file.size)){failed("Die Datei ist größer als 20 MB.");return;}
 var reader=new FileReader();
 reader.onload=function(){importBackup(String(reader.result),returnToRestore);};
 reader.onerror=function(){failed("Die Datei konnte nicht gelesen werden.");};
 reader.readAsText(file);
}
function showExerciseMenu(ex){
 var nm=esc(currentExerciseSwap(ex)||ex.name);
 var btns=[];
 btns.push({label:icon("reorder")+' Übungen neu ordnen',cls:"menu",action:function(){showReorderModal();}});
 btns.push({label:icon("undo")+' Übung ersetzen',cls:"menu",action:function(){showExerciseSwap(ex);}});
 if(ex.w&&!ex.bw)btns.push({label:icon("info")+' Scheibenrechner',cls:"menu",action:function(){showPlateCalculator(ex);}});
 btns.push({label:icon("close")+' Übung entfernen',cls:"menu danger",action:function(){confirmRemoveExercise(ex);}});
 btns.push({label:"Abbrechen",action:null});
 showModal(nm,"",btns);
}
function confirmRemoveExercise(ex){
 showModal("Übung entfernen?",esc(currentExerciseSwap(ex)||ex.name)+" wird nur aus dieser Einheit entfernt. Dein Programm bleibt unverändert.",[
  {label:"Entfernen",cls:"danger",action:function(){removeExerciseToday(ex);}},
  {label:"Abbrechen",action:null}
 ]);
}
function exerciseRemovedToday(ex,w,dayKey){return exerciseRemovedFrom(S.removedEx,ex,w,dayKey);}
function removeExerciseToday(ex){if(typeof localWriteBlocked==="function"&&localWriteBlocked())return false;
 if(!S.removedEx||typeof S.removedEx!=="object")S.removedEx={};
 var k="w"+S.week+"_"+S.day;if(!Array.isArray(S.removedEx[k]))S.removedEx[k]=[];
 if(S.removedEx[k].indexOf(ex.id)<0)S.removedEx[k].push(ex.id);
 delete expandedPreviewRows[ex.id];
 flushSave();renderView();renderBar();
}
function reorderMove(spec){
 var pr=String(spec).split(","),i=+pr[0],dir=+pr[1],dx=dayByKey(S.day).ex,j=i+dir;
 while(j>=0&&j<dx.length&&(!exerciseValidForWeek(dx[j],S.week)||exerciseRemovedToday(dx[j],S.week,S.day)))j+=dir;
 if(j<0||j>=dx.length)return;
 var t=dx[i];dx[i]=dx[j];dx[j]=t;
 flushSave();renderView();showReorderModal(j);
}
function showReorderModal(focusIndex){
 var d=dayByKey(S.day);
 modalActions=[null];
 var h='<div class="mbox"><div class="mtitle" id="modaltitle">Übungen neu ordnen</div><div class="mmsg">Ziehe eine Übung am Griff oder verschiebe sie mit den Pfeiltasten.</div><div class="reorderlist">';
 d.ex.forEach(function(e,i){
  if(!exerciseValidForWeek(e,S.week)||exerciseRemovedToday(e,S.week,d.key))return;
  h+='<div class="reorderrow" data-ro="'+i+'"><span class="reordername">'+esc(currentExerciseSwap(e)||e.name)+'</span><button type="button" class="reorderhandle" data-reorder-grip data-ro="'+i+'" aria-label="'+attr(e.name)+' verschieben – mit den Pfeiltasten nach oben oder unten"><span class="grip" aria-hidden="true"></span></button></div>';
 });
 h+='</div><div class="mbtns" style="margin-top:12px"><button class="mbtn primary" data-mi="0">Fertig</button></div></div>';
 var m=document.getElementById("modal");m.innerHTML=h;openModalSurface(m,focusIndex==null?null:'[data-reorder-grip][data-ro="'+focusIndex+'"]');
}
function applyReorderOrder(order){
 var d=dayByKey(S.day),dx=d.ex,slots=[];
 dx.forEach(function(e,i){if(exerciseValidForWeek(e,S.week)&&!exerciseRemovedToday(e,S.week,d.key))slots.push(i);});
 if(order.length!==slots.length)return;
 var items=order.map(function(oi){return dx[oi];});
 slots.forEach(function(pos,k){dx[pos]=items[k];});
 flushSave();renderView();showReorderModal();
}
function exercisePredecessor(ex){
 if(!ex||!ex.prevId)return null;var all=dayByKey(S.day).ex;
 for(var i=0;i<all.length;i++)if(all[i].id===ex.prevId)return all[i];
 return null;
}
function showExerciseTimeline(ex){
 var previous=exercisePredecessor(ex);if(!previous)return;
 var from=previous.fromWeek==null?1:previous.fromWeek,until=previous.untilWeek==null?(ex.fromWeek-1):previous.untilWeek,rows=exHistory(previous),body='<p><b>davor: '+esc(previous.name)+' (Woche '+from+'–'+until+')</b></p>';
 if(!rows.length)body+='<p class="muted">Für die Vorgängerin wurde noch nichts eingetragen.</p>';
 else{body+='<table class="htbl"><thead><tr><th>Woche</th><th>Sätze</th></tr></thead><tbody>';rows.forEach(function(row){body+='<tr><td class="wk">W'+row.w+'<span class="hwl">'+esc(row.label)+'</span></td><td>'+esc(row.parts.join(" · "))+'</td></tr>';});body+='</tbody></table>';}
 showModal("Übungs-Zeitachse · "+esc(ex.name),body,[{label:"Schließen",cls:"primary",action:null}]);
}
var expandedDoneExercises={};
