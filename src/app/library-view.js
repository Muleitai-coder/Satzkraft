function setPlanPageHtml(html){
 var surface=document.getElementById("lib");
 surface.innerHTML=html;
 var heading=surface.querySelector("h1");
 if(heading){
  if(!heading.id)heading.id="plan-page-title";
  surface.setAttribute("aria-labelledby",heading.id);
 }else surface.removeAttribute("aria-labelledby");
}

function exerciseLibraryResultsHtml(loaded) {
 var needle = normalizeExerciseLibraryName(exerciseLibraryQuery);
 var entries = personalExerciseEntries().concat(EXERCISE_LIBRARY || []);
 var matches = entries.filter(function(entry) {
  return !needle || exerciseLibraryEntryNames(entry).concat([entry.equipment || ""]).some(function(name) {
   return normalizeExerciseLibraryName(name).indexOf(needle) >= 0;
  });
 });
 var h = '<p class="exercise-library-count" role="status">' + matches.length + (needle ? ' Treffer' : ' Übungen') + '</p>';
 if (EXERCISE_LIBRARY === null) {
  h += '<p class="libnote">' + (loaded ? 'Die integrierten Übungen sind gerade nicht verfügbar. Deine eigenen Übungen bleiben erreichbar.' : 'Integrierte Übungen werden geladen …') + '</p>';
 }
 if (!matches.length && EXERCISE_LIBRARY !== null) {
  return h + '<div class="archiveempty"><b>Keine passende Übung</b><br>Versuche einen anderen Namen oder lege eine eigene Übung an.</div>';
 }
 h += '<ul class="exercise-library-list" aria-label="Übungen">';
 matches.slice(0, 50).forEach(function(entry) {
  var identity = entry.id || entry.de;
  var detail = entry.definition ? 'Eigene Übung' + (entry.equipment ? ' · ' + entry.equipment : '') : entry.equipment || 'Integrierte Übung';
  h += '<li><button type="button" class="exercise-library-row' + (entry.definition ? ' personal' : '') + '" data-exercise-detail="' + attr(identity) + '" aria-label="' + attr(entry.de + ' – Details und Verlauf') + '">' +
   '<span class="exercise-library-text"><span class="exercise-library-name">' + esc(entry.de) + '</span><span class="exercise-library-meta">' + esc(detail) + '</span></span>' + icon("chevron-right") + '</button></li>';
 });
 h += '</ul>';
 if (matches.length > 50) h += '<p class="libnote">Die ersten 50 Treffer. Mit der Suche findest du weitere Übungen.</p>';
 return h;
}
function renderExerciseLibrary(query, loaded) {
 exerciseLibraryView = "library";
 if (query !== undefined) exerciseLibraryQuery = String(query);
 var locked = programWriteLocked();
 var h = '<div class="libbox exercise-library">'+pageHeaderHtml('Deine Übungen',{backId:'exercisesback',backLabel:'Zurück zur Planübersicht'});
 h += '<div class="exercise-library-tools"><label class="exercise-library-search"><input aria-label="Übungen suchen" id="exercisessearch" data-personal-search="1" type="search" maxlength="80" value="' + attr(exerciseLibraryQuery) + '" placeholder="Name oder Gerät"></label><button type="button" class="smallbtn go" id="personalnew" aria-label="Eigene Übung erstellen" title="Eigene Übung erstellen"' + (locked ? ' disabled' : '') + '>' + icon("plus") + ' Neu</button></div>';
 h += '<p class="exercise-library-hint">Deine Trainingspläne funktionieren auch ohne Bibliothek.</p><div id="exercise-library-results">' + exerciseLibraryResultsHtml(loaded) + '</div></div>';
 setPlanPageHtml(h);
 if (EXERCISE_LIBRARY === null && !loaded) {
  loadExerciseLibrary().then(function() {
   var results = document.getElementById("exercise-library-results");
   if (exerciseLibraryView === "library" && results) results.innerHTML = exerciseLibraryResultsHtml(true);
  });
 }
}
function openExerciseLibrary(){openLib();renderExerciseLibrary();focusSurface(document.getElementById("lib"),"#exercisesback");}
function exerciseDetailRows(entry){
 var records=[];Object.keys(S.programs).forEach(function(pid){var program=S.programs[pid],store=S.store[pid]||{},logs=pid===S.active?S.logs:store.logs||{},history=pid===S.active?(S.history||store.history||[]):store.history||[],positions=Object.create(null);(program.days||[]).forEach(function(day){(day.ex||[]).forEach(function(ex){positions[day.key+"|"+ex.id]=ex;});});
 Object.keys(logs).forEach(function(key){var parts=key.split("|"),cell=logs[key],ex=positions[parts[1]+"|"+parts[2]];if(!ex||!cell||!Array.isArray(cell.sets))return;var performed=historicalExercise(ex,cell);if(!exerciseDetailMatches(entry,ex,cell))return;var sets=cell.sets.filter(reportSetHasData);if(!sets.length)return;var session=history.filter(function(item){return item.week===+parts[0]&&item.day===parts[1];})[0];records.push({program:program.name,week:+parts[0],day:parts[1],start:session&&session.start||0,name:performed.name,confirmed:!!cell.performedExercise,convention:performed.weightConvention||"unspecified",parts:sets.map(function(set){return historicalSetText(performed,set);})});});
 });return records.sort(function(a,b){return b.start-a.start||b.week-a.week;});
}
function exerciseDetailMatches(entry,ex,cell){
 var snapshot=cell.performedExercise||cell.pendingPerformedExercise,performed=historicalExercise(ex,cell),swap=normalizeSwapName(cell.swap);
 if(snapshot&&snapshot.exerciseId)return !!entry.id&&snapshot.exerciseId===entry.id;
 if(!exerciseSwapTypeCompatible(performed,entry))return false;
 if(entry.definition)return !snapshot&&!swap&&ex.exerciseId===entry.id;
 var name=normalizeExerciseLibraryName(snapshot?snapshot.name:swap||ex.name),matches=(EXERCISE_LIBRARY||[]).filter(function(candidate){return exerciseSwapTypeCompatible(performed,candidate)&&exerciseLibraryEntryNames(candidate).some(function(alias){return normalizeExerciseLibraryName(alias)===name;});});
 return matches.length===1&&matches[0]===entry;
}
function workoutExerciseDetail(ex){
 var cell=currentExerciseCell(ex),performed=historicalExercise(ex,cell),swap=currentExerciseSwap(ex),snapshot=cell&&(cell.performedExercise||cell.pendingPerformedExercise),identity=snapshot?snapshot.exerciseId:swap?null:ex.exerciseId,name=snapshot?snapshot.name:swap||ex.name;
 var libraryEntry=findExerciseLibraryEntryById(identity)||findExerciseLibraryEntry(name),compatible=libraryEntry&&exerciseSwapTypeCompatible(performed,libraryEntry),entry={de:name,typ:isTime(performed)?"zeit":performed.w?(performed.bw?"kgz":"gewicht"):"koerpergewicht",weightedTime:isTime(performed)&&performed.w,einseitig:!!performed.perSide,weightConvention:performed.weightConvention||"unspecified",technik:swap?(compatible?libraryEntry.technik:""):ex.sub||(compatible?libraryEntry.technik:""),equipment:compatible?libraryEntry.equipment:"Übung aus deinem Programm",programOnly:true};
 if(compatible&&identity&&libraryEntry.id===identity){entry.id=identity;entry.definition=libraryEntry.definition;entry.programOnly=false;}
 var rows=exHistory(ex).map(function(row){var recorded=S.logs[row.w+"|"+S.day+"|"+ex.id],historic=historicalExercise(ex,recorded);return{program:PROG().name,week:row.w,day:S.day,confirmed:row.confirmed,parts:recorded.sets.filter(reportSetHasData).map(function(set){return historicalSetText(historic,set);})};}).reverse();
 return{entry:entry,rows:rows};
}
function renderExerciseDetail(identity,returnView,workoutDetail){
 var entry=workoutDetail?workoutDetail.entry:findExerciseLibraryEntryById(identity)||findExerciseLibraryEntry(identity);if(!entry){showModal("Übung nicht gefunden","Diese Übung ist gerade nicht in der Bibliothek verfügbar.",[{label:"OK",cls:"primary",action:null}]);return;}
 currentExerciseDetail={identity:identity,returnView:returnView||"library",workoutDetail:workoutDetail};
 exerciseLibraryView="detail";personalReturnView=returnView||"library";var rows=workoutDetail?workoutDetail.rows:exerciseDetailRows(entry),last=rows[0],h='<div class="libbox exercisedetail">'+exerciseSubviewHeader("Übung",entry.de,"exercisedetailback")+'<div class="libnote">'+esc(entry.definition?'Deine persönliche Übung':entry.equipment||'Integrierte Übung')+'</div>';
 h+='<section class="eddaysettings"><h2 class="tplname">Letzte Leistung</h2><p>'+esc(last?last.parts.join(' / '):'Für diese Übung sind noch keine Satzwerte gespeichert.')+'</p>'+(last?'<div class="libnote">'+esc(last.program+' · Woche '+last.week+' · '+(last.confirmed?'Erfassung gespeichert':'Älterer Eintrag · Erfassung unbestätigt'))+'</div>':'')+'</section>';
 h+='<details class="edadvanced"><summary>Technik &amp; Erfassung</summary><div class="edbody"><p>'+esc(entry.technik||'Noch keine Technikangabe hinterlegt.')+'</p><p>'+esc(exerciseLibraryTypeSignature(entry)==='weighted_seconds'?'Zeit und Gewicht gemeinsam':entry.typ==='zeit'?'Zeit in Minuten und Sekunden':entry.typ==='gewicht'?'Wiederholungen und Gewicht':entry.typ==='kgz'?'Wiederholungen und Zusatzgewicht':'Wiederholungen')+(entry.einseitig?' · je Seite':'')+'</p>'+(entry.weightConvention?'<p>'+esc(weightConventionText(entry.weightConvention))+'</p>':'')+'</div></details>';
 h+='<details class="edadvanced" open><summary>Verlauf'+(rows.length?' ('+rows.length+')':'')+'</summary><div class="edbody">';if(rows.length){h+='<table class="htbl"><thead><tr><th>Training</th><th>Sätze</th></tr></thead><tbody>';rows.slice(0,30).forEach(function(row){h+='<tr><td>'+esc(row.program)+'<span class="hwl">W'+row.week+' · '+esc(row.day)+'</span></td><td>'+esc(row.parts.join(' / '))+'<span class="hwl">'+esc(row.confirmed?'Erfassung gespeichert':'Älterer Eintrag · Erfassung unbestätigt')+'</span></td></tr>';});h+='</tbody></table>'+(rows.length>30?'<p>Die letzten 30 Ausführungen. Alle Satzwerte bleiben im Backup erhalten.</p>':'');}else h+='<p>Der Verlauf erscheint nach deinem ersten eingetragenen Satz.</p>';h+='</div></details><div class="librow">';
 if(!entry.programOnly&&!programWriteLocked()){if(entry.definition)h+='<button type="button" class="smallbtn" data-personal-edit="'+attr(entry.id)+'">Übungsdaten bearbeiten</button><button type="button" class="progtextaction" data-personal-archive="'+attr(entry.id)+'">Archivieren</button>';else h+='<button type="button" class="smallbtn" data-personal-duplicate="'+attr(entry.id||entry.de)+'">Als eigene Variante speichern</button>';}h+='</div></div>';setPlanPageHtml(h);focusSurface(document.getElementById("lib"),"#exercisedetailback");
}
function openWorkoutExerciseDetail(ex){
 var detail=workoutExerciseDetail(ex);openLib();renderExerciseDetail(null,"training",detail);
}
function openPersonalExerciseForm(identity,returnView,duplicate){
 if(localWriteBlocked()||programWriteLocked()){showProgramWriteLocked();return;}personalReturnView=returnView||"library";var entry=identity&&(findExerciseLibraryEntryById(identity)||findExerciseLibraryEntry(identity)),definition=entry&&entry.definition;personalFormSourceId=definition&&!duplicate?definition.id:null;
 personalDraft=definition?cloneJSON(definition):{id:newPersonalExerciseId(),name:entry?entry.de:'',type:entry?exerciseLibraryTypeSignature(entry):'weight',perSide:!!(entry&&entry.einseitig),weightConvention:entry&&(entry.weightConvention||EXERCISE_WEIGHT_CONVENTIONS[entry.id])||'unspecified',technique:entry&&entry.technik||'',equipment:entry&&entry.equipment||''};
 if(duplicate){personalDraft.id=newPersonalExerciseId();personalDraft.name=(personalDraft.name+' (eigene Variante)').slice(0,80);}renderPersonalExerciseForm();
 syncPersonalExerciseForm();personalInitialJSON=JSON.stringify(personalDraft);
}
function renderPersonalExerciseForm(){
 exerciseLibraryView="personal-form";var d=personalDraft,h='<div class="libbox personal-exercise-form">'+exerciseSubviewHeader("Persönliche Übung",personalFormSourceId?'Übung bearbeiten':'Eigene Übung erstellen',"personalback")+'<div class="edgrid">';
 function input(label,field,max){return '<label class="edfield wide"><span class="edlabel">'+label+'</span><input id="personal-'+field+'" data-personal-field="'+field+'" maxlength="'+max+'" value="'+attr(d[field])+'"'+(field==="name"?" required":"")+'></label>';}
 h+=input('Name','name',80);
 h+=editorChoice({id:'personal-type',label:'Erfassung',wide:true,value:d.type,attributes:'data-personal-field="type"',options:[
  {value:'weight',label:'Wiederholungen und Gewicht'}, {value:'added_weight',label:'Wiederholungen und Zusatzgewicht'},
  {value:'bodyweight',label:'Nur Wiederholungen'}, {value:'seconds',label:'Nur Zeit'}, {value:'weighted_seconds',label:'Zeit und Gewicht'}
 ]});
 h+=editorChoice({id:'personal-weightConvention',label:'Gewicht bedeutet',wide:true,value:d.weightConvention,attributes:'data-personal-field="weightConvention"',options:[
  {value:'unspecified',label:'Noch nicht festgelegt'}, {value:'total',label:'Gesamtgewicht'},
  {value:'per_dumbbell',label:'Gewicht pro Hantel'}, {value:'device',label:'Anzeige an diesem Gerät'}
 ]});
 h+=input('Gerät oder Variante (optional)','equipment',80)+'<label class="edfield wide"><span class="edlabel">Technik (optional)</span><textarea id="personal-technique" data-personal-field="technique" maxlength="500">'+esc(d.technique)+'</textarea></label><label class="edcheck wide"><input id="personal-perSide" data-personal-field="perSide" type="checkbox"'+(d.perSide?' checked':'')+'> Angaben gelten je Seite</label></div><div class="libnote">Bei einer anderen Erfassung, Gewichtskonvention oder Gerätevariante wird eine neue Übung angelegt. Frühere Satzwerte behalten ihre ursprünglichen Angaben. Unterstützung durch Gegengewicht gehört noch nicht zu diesen Erfassungsarten.</div><div class="librow"><button type="button" class="smallbtn go" id="personalsave">Übung speichern</button><button type="button" class="progtextaction" id="personalcancel">Abbrechen</button></div></div>';
 setPlanPageHtml(h);focusSurface(document.getElementById("lib"),"#personal-name");
}
function syncPersonalExerciseForm(){if(!personalDraft)return;['name','type','weightConvention','equipment','technique','perSide'].forEach(function(field){var input=document.getElementById('personal-'+field);if(input)personalDraft[field]=field==='perSide'?input.checked:input.value;});}
var personalInitialJSON="";
function personalExerciseHasChanges(){
 if(!personalDraft)return false;
 syncPersonalExerciseForm();
 return JSON.stringify(personalDraft)!==personalInitialJSON;
}
function leavePersonalExerciseForm(){
 if(!personalExerciseHasChanges()){returnFromPersonalExerciseForm();return;}
 showModal("Entwurf verwerfen?","Die noch nicht gespeicherten Änderungen an der Übung werden verworfen.",[
  {label:"Weiter bearbeiten",cls:"primary",action:null},
  {label:"Entwurf verwerfen",action:returnFromPersonalExerciseForm}
 ]);
}
var currentExerciseDetail=null;
function returnFromPersonalExerciseForm(){
 personalDraft=null;
 personalFormSourceId=null;
 if(personalReturnView==='editor'){
  exerciseLibraryView='';
  renderProgramEditor();
  focusSurface(document.getElementById('lib'),'[data-editor-personal-new]');
 }else if(personalReturnView==='detail'&&currentExerciseDetail){
  var detail=currentExerciseDetail;
  renderExerciseDetail(detail.identity,detail.returnView,detail.workoutDetail);
  focusSurface(document.getElementById('lib'),'[data-personal-edit],[data-personal-duplicate]');
 }else{
  renderExerciseLibrary();
  focusSurface(document.getElementById('lib'),'#personalnew');
 }
}
function storePersonalExercise(def,sourceId){
 if(localWriteBlocked()||programWriteLocked())return {error:"Beende zuerst dein Training oder lade den aktuellen Stand."};var next=cloneJSON(def);next.name=next.name.trim();next.equipment=next.equipment.trim();next.technique=next.technique.trim();if(['bodyweight','seconds'].indexOf(next.type)>=0)next.weightConvention='unspecified';var error=personalExerciseError(next);if(error)return{error:error};
 var previous=S.personalExercises||{},old=sourceId&&previous[sourceId];if(old&&personalExerciseTrackingKey(old)!==personalExerciseTrackingKey(next))next.id=newPersonalExerciseId();
 if(!old&&previous[next.id])return{error:"Diese Übungskennung ist bereits vergeben."};var updated=cloneJSON(previous);updated[next.id]=next;var catalogError=personalExerciseCatalogError(updated);if(catalogError)return{error:catalogError};S.personalExercises=updated;
 if(flushSave()===false){S.personalExercises=previous;return{error:"Die Übung konnte nicht gespeichert werden. Dein Entwurf bleibt erhalten."};}return{definition:next,newVariant:!!old&&old.id!==next.id};
}
function savePersonalExerciseForm(){syncPersonalExerciseForm();var result=storePersonalExercise(personalDraft,personalFormSourceId);if(result.error){showModal("Übung nicht gespeichert",esc(result.error),[{label:"Weiter bearbeiten",cls:"primary",action:null}]);return;}var returnView=personalReturnView;personalDraft=null;personalFormSourceId=null;if(returnView==='editor'){exerciseLibraryView='';renderProgramEditor();}else{
  var parent=returnView==='detail'&&currentExerciseDetail?currentExerciseDetail.returnView:'library';
  renderExerciseDetail(result.definition.id,parent);
 }
}
function archivePersonalExercise(id,confirmed){
 var def=S.personalExercises&&S.personalExercises[id];if(!def||localWriteBlocked()||programWriteLocked())return false;
 if(!confirmed){showModal("Übung archivieren?","Die Übung verschwindet aus deiner Auswahl. Programme, Definition und sämtliche bisherigen Satzwerte bleiben erhalten.",[{label:"Archivieren",cls:"primary",action:function(){archivePersonalExercise(id,true);}},{label:"Abbrechen",action:null}]);return false;}
 var old=def.archived;def.archived=true;if(flushSave()===false){if(old===undefined)delete def.archived;else def.archived=old;return false;}renderExerciseLibrary();return true;
}
var planCollection='own',templateOverviewRequest=0;
var planSectionsOpen={templates:false,archive:false},planReturnSelector='#planstitle';
function templateItemHtml(item,index,lockedAttr){
 return planCardHtml({name:item.name,subtitle:item.level,meta:'<span>'+item.days+' Tage · '+esc(item.duration)+'</span><span>Vorlage</span>',menu:'<button type="button" class="iconbtn" data-template-menu="'+index+'" aria-label="Weitere Aktionen für Vorlage '+attr(item.name+' · '+item.level)+'">'+icon('more')+'</button>',actions:'<button class="progtextaction plan-card-open" data-template-preview="'+index+'">Ansehen</button><button class="progtextaction" data-library-edit="'+index+'"'+lockedAttr+'>Bearbeiten</button><button class="progtextaction plan-activate" data-library-index="'+index+'"'+lockedAttr+'>Aktivieren</button>'});
}
function showTemplateMenu(index){
 var item=PROGRAM_LIBRARY[index];if(!item)return;
 showModal(esc(item.name),'<b>'+esc(item.goal)+'</b><br>'+esc(item.description),[{label:'Vorlage teilen',cls:'menu',action:function(){shareProgramLibraryItem(index);}},{label:'Schließen',action:null}]);
}
function planDisclosureHtml(key,title,count){
 return '<details class="programothers" data-plan-section="'+key+'"'+(planSectionsOpen[key]?' open':'')+'><summary id="plan-section-'+key+'">'+title+' <span class="plan-count">· '+count+'</span></summary><div class="plan-card-list"></div></details>';
}
function fillPlanSection(section){
 var list=section.querySelector('.plan-card-list');
 if(!section.open||list.childElementCount)return;
 if(section.dataset.planSection==='templates'){
  var locked=programWriteLocked()?' disabled title="Training läuft – zuerst beenden"':'';
  list.innerHTML=PROGRAM_LIBRARY.map(function(item,index){return templateItemHtml(item,index,locked);}).join('');
 }else{
  var archived=Object.keys(S.programs).filter(function(id){return S.programs[id].archived;});
  list.innerHTML=archived.map(function(id){return programItemHtml(id,S.programs[id]);}).join('')||
   '<p class="programgroup-note">Dein Archiv ist leer.</p>';
 }
}
function renderLib(){
 currentPlanOverview=null;
 exerciseLibraryView="";
 var locked=programWriteLocked(),lockedAttr=locked?' disabled title="Training läuft – zuerst beenden"':'';
 var all=Object.keys(S.programs),ids=all.filter(function(id){return !S.programs[id].archived;});
 var organization=S.planCollections||emptyPlanCollections(),folderName=planCollectionName(planCollection);
 if(!folderName)planCollection='own';
 var shown=folderName?ids.filter(function(id){return organization.assignments[id]===planCollection;}):ids.slice();
 shown.sort(function(a,b){return a===S.active?-1:b===S.active?1:0;});

 var h='<div class="libbox plans-root" data-main-section="plans">'+pageHeaderHtml('Pläne',{titleId:'planstitle',settings:true})+'<div class="plans-tools"><button type="button" class="smallbtn go" id="externalaibtn"'+lockedAttr+'>'+icon('plus')+' Plan hinzufügen</button></div>';
 if(locked)h+='<div class="importnotice warn">Beende dein Training, um Pläne zu ändern.</div>';
 h+='<section aria-labelledby="own-plans-title"><div class="own-plans-heading"><h2 id="own-plans-title">Meine Pläne <span class="plan-count">· '+ids.length+'</span></h2><button type="button" id="collectionnew" class="progtextaction"'+lockedAttr+'>'+icon('plus')+' Sammlung</button></div>';
 if(organization.folders.length){
  h+='<div class="collection-filters" role="group" aria-label="Eigene Sammlungen"><button type="button" data-plan-collection="own" aria-pressed="'+(planCollection==='own')+'">Alle</button>';
  organization.folders.forEach(function(folder){
   var count=ids.filter(function(id){return organization.assignments[id]===folder.id;}).length;
   h+='<button type="button" data-plan-collection="'+attr(folder.id)+'" aria-pressed="'+(planCollection===folder.id)+'">'+esc(folder.name)+' <span>'+count+'</span></button>';
  });
  if(folderName)h+='<button type="button" class="iconbtn" data-collection-menu="'+attr(planCollection)+'" aria-label="Sammlung '+attr(folderName)+' bearbeiten">'+icon('more')+'</button>';
  h+='</div>';
 }
 h+='<div class="plan-card-list">'+shown.map(function(id){return programItemHtml(id,S.programs[id]);}).join('');
 if(!shown.length)h+='<p class="programgroup-note">'+(folderName?'Diese Sammlung ist leer. Öffne bei einem Plan das Menü und wähle „Verschieben“.':'Füge deinen ersten Plan hinzu oder wähle eine Vorlage.')+'</p>';
 h+='</div></section>'+planDisclosureHtml('templates','Satzkraft-Vorlagen',PROGRAM_LIBRARY.length)+planDisclosureHtml('archive','Archiv',all.length-ids.length);
 h+='<div class="plans-footer"><button type="button" class="progtextaction" id="exercisesbtn">Übungsbibliothek</button><button type="button" class="progtextaction" id="setuphelp">So geht’s</button></div>';
 var lib=document.getElementById('lib');
 setPlanPageHtml(h+'</div>');
 lib.querySelectorAll('details[data-plan-section][open]').forEach(fillPlanSection);
}
function selectPlanCollection(collection){
 var selector;
 if(Object.hasOwn(planSectionsOpen,collection)){
  planSectionsOpen[collection]=true;
  selector='#plan-section-'+collection;
 }else{
  if(collection!=='own'&&!planCollectionName(collection))return;
  planCollection=collection;
  selector=collection==='own'&&!(S.planCollections&&S.planCollections.folders.length)?'#collectionnew':'[data-plan-collection="'+CSS.escape(collection)+'"]';
 }
 renderLib();
 focusSurface(document.getElementById('lib'),selector);
}
function renderArchive(){selectPlanCollection('archive');}
function planOutlineHtml(p,week,removed){
 var wk=p.weeks[week-1]||p.weeks[0],h='<p class="plan-overview-scope">Vorgaben für Woche '+week+(wk.label?' · '+esc(wk.label):'')+'</p>';
 p.days.forEach(function(day,index){
  var exercises=dayExercisesFor(day,week,removed||{});
  h+='<details class="plan-overview-day"'+(index===0?' open':'')+'><summary><span><b>'+esc(day.wd||day.key)+'</b><span>'+esc(day.title||'Training')+' · '+exercises.length+(exercises.length===1?' Übung':' Übungen')+'</span></span>'+icon('chevron-right')+'</summary><ul>';
  exercises.forEach(function(ex){
   var cat=p.categories[ex.cat]||{},color=CAT_COLORS.indexOf(cat.color)>=0?cat.color:'slate',sets=setsForProgramExercise(p,ex,week),rr=Array.isArray(ex.reps)?ex.reps:cat.reps&&cat.reps[wk.phase];
   var prescription=sets+' × '+(Array.isArray(rr)?(ex.unit==='seconds'?fmtSecondsRange(rr[0],rr[1]):(rr[0]===rr[1]?rr[0]:rr[0]+'–'+rr[1])+' Wdh.'):esc(ex.target||'–'))+(ex.perSide?' je Seite':'');
   if(cat.rest!=null)prescription+=' · '+fmtTime(cat.rest)+' Pause';
   h+='<li class="'+color+'"><span class="plan-exercise-category">'+esc(cat.label||ex.cat)+'</span><strong>'+esc(ex.name)+'</strong><span>'+prescription+'</span></li>';
  });
  if(day.wu&&day.wu.length)h+='<li class="plan-overview-extra">Warm-up · '+day.wu.map(function(item){return esc(item.name);}).join(', ')+'</li>';
  if(day.cd&&day.cd.length)h+='<li class="plan-overview-extra">Cool-down · '+day.cd.map(function(item){return esc(item.name);}).join(', ')+'</li>';
  h+='</ul></details>';
 });return h;
}
// Remember the opener and expanded days when leaving a card or short overview.
var currentPlanOverview=null,planActionOrigin=null,templateActionRequest=0;
function rememberPlanAction(button,attribute){
 var lib=document.getElementById('lib');
 var overview=button.closest('.plan-overview');
 planActionOrigin={
  overview:overview?currentPlanOverview:null,
  days:overview?Array.from(overview.querySelectorAll('details'),function(day){return day.open;}):[],
  scroll:lib.scrollTop,
  selector:'['+attribute+'="'+CSS.escape(button.getAttribute(attribute))+'"]'
 };
}
function returnToPlanAction(){
 var lib=document.getElementById('lib'),origin=planActionOrigin;
 planActionOrigin=null;
 if(origin&&origin.overview){
  renderPlanOverview(origin.overview.program,origin.overview.options);
  lib.querySelectorAll('.plan-overview details').forEach(function(day,index){day.open=!!origin.days[index];});
 }else renderLib();
 if(origin){
  lib.scrollTop=origin.scroll;
  focusSurface(lib,origin.selector);
 }
}
function renderPlanOverview(p,options){
 currentPlanOverview={program:p,options:options};
 var o=options||{},store=o.id&&(S.store||{})[o.id]||{},week=Math.max(1,Math.min(p.weeks.length,Number(o.id===S.active?S.week:store.week)||1));
 var variant=artSubtitleText(p.name,p.art);
 var h='<div class="libbox plan-overview">'+pageHeaderHtml(p.name,{backId:'planoverviewback',backLabel:'Zurück zur Planübersicht'})+'<p class="plan-overview-meta">Kurzansicht'+(variant?' · '+esc(variant):'')+' · '+p.days.length+(p.days.length===1?' Tag':' Tage')+' · '+p.weeks.length+(p.weeks.length===1?' Woche':' Wochen')+'</p>';
 if(p.description)h+='<p class="libnote">'+esc(p.description)+'</p>';
 h+=planOutlineHtml(p,week,store.removedEx);
 var lockedAttr=programWriteLocked()?' disabled':'';
 h+='<div class="plan-overview-actions">';
 if(o.id&&p.archived)h+='<button class="smallbtn go" data-unarchive="'+attr(o.id)+'"'+lockedAttr+'>Zu meinen Plänen</button>';
 else if(o.id)h+='<button class="smallbtn" data-edit="'+attr(o.id)+'"'+lockedAttr+'>Bearbeiten</button>'+(o.id===S.active?'<button class="smallbtn go" id="libresume">Zum Training</button>':'<button class="smallbtn go" data-sel="'+attr(o.id)+'"'+lockedAttr+'>Aktivieren</button>');
 else h+='<button class="smallbtn" data-library-edit="'+o.template+'"'+lockedAttr+'>Bearbeiten</button><button class="smallbtn go" data-library-index="'+o.template+'"'+lockedAttr+'>Aktivieren</button>';
 setPlanPageHtml(h+'</div></div>');document.getElementById('lib').scrollTop=0;focusSurface(document.getElementById('lib'),'#planoverviewback');
}
function openPlanOverview(id){var p=S.programs[id];if(p)renderPlanOverview(p,{id:id});}
function openTemplateOverview(index){
 var item=PROGRAM_LIBRARY[index];if(!item)return;var request=++templateOverviewRequest;
 var loading='<div class="libbox plan-overview" id="planoverviewloading">'+pageHeaderHtml(item.name,{backId:'planoverviewback'})+'<p role="status">Vorlage wird geladen …</p></div>';
 setPlanPageHtml(loading);
 fetch(item.file).then(function(response){if(!response.ok)throw new Error('HTTP '+response.status);return response.text();}).then(function(text){
  if(request!==templateOverviewRequest||!document.querySelector('#lib.open #planoverviewloading'))return;
  var parsed=parseProgram(text);if(parsed.err)throw new Error('Ungültige Vorlage');renderPlanOverview(parsed.prog,{template:index});
 }).catch(function(){if(request===templateOverviewRequest&&document.querySelector('#lib.open #planoverviewloading')){renderLib();showModal('Vorlage nicht geladen','Versuche es mit einer Internetverbindung erneut.',[{label:'OK',action:null}]);}});
}
function loadProgramLibraryItem(index,button){
 if(programWriteLocked()){showProgramWriteLocked();return;}var item=PROGRAM_LIBRARY[index];if(!item)return;
 var request=++templateActionRequest;
 fetch(item.file).then(function(response){if(!response.ok)throw new Error("HTTP "+response.status);return response.text();}).then(function(text){if(templateActionCurrent(request,button))beginProgramImport(text,"library",item.name);}).catch(function(){if(templateActionCurrent(request,button))showModal("Programm nicht geladen","Das Programm konnte nicht geladen werden. Öffne die Liste einmal mit Internet – danach funktioniert sie auch offline.",[{label:"OK",cls:"primary",action:null}]);});
}
function templateActionCurrent(request,button){
 return request===templateActionRequest&&(!button||(button.isConnected&&button.closest('#lib.open')));
}
function editProgramLibraryItem(index,button){
 var request=++templateActionRequest;
 if(programWriteLocked()){showProgramWriteLocked();return;}var item=PROGRAM_LIBRARY[index];if(!item)return;
 fetch(item.file).then(function(response){if(!response.ok)throw new Error("HTTP "+response.status);return response.text();}).then(function(text){
  if(!templateActionCurrent(request,button))return;
  var checked=parseProgram(text);
  if(checked.err){showModal("Vorlage fehlerhaft",checked.err,[{label:"OK",action:null}]);return;}
  openProgramDraft(JSON.parse(text),"plan-action");
 }).catch(function(){if(templateActionCurrent(request,button))showModal("Vorlage nicht geladen","Die Vorlage konnte nicht geladen werden. Öffne die Liste einmal mit Internet – danach ist sie auch offline verfügbar.",[{label:"OK",action:null}]);});
}
function shareProgramLibraryItem(index){
 var item=PROGRAM_LIBRARY[index];if(!item)return;
 fetch(item.file).then(function(response){if(!response.ok)throw new Error("HTTP "+response.status);return response.text();}).then(function(text){
  showModal("Vorlage teilen",'„'+esc(item.name)+'“ wird als Programmdatei geteilt.',[
   {label:"Als Text kopieren",cls:"menu",action:function(){copyWithFeedback(text,"Kopiert","Die Vorlage liegt als JSON in der Zwischenablage.","Nutze stattdessen „Als Datei“.");}},
   {label:"Als Datei",cls:"menu",action:function(){downloadText(item.name.replace(/[^a-z0-9]+/gi,"_")+".json",text);}},
   {label:"Link teilen",cls:"menu",action:function(){try{var obj=JSON.parse(text);delete obj._anleitung;var u=location.origin+location.pathname+"#p="+btoa(unescape(encodeURIComponent(JSON.stringify(obj))));copyWithFeedback(u,"Link kopiert","Wer den Link öffnet, bekommt die Vorlage zum Laden angeboten.","Nutze stattdessen den Datei-Export.");}catch(e){showModal("Link nicht möglich","Die Vorlage konnte nicht in einen Link umgewandelt werden.",[{label:"OK",action:null}]);}}},
   {label:"Abbrechen",action:null}
  ]);
 }).catch(function(){showModal("Vorlage nicht geladen","Die Vorlage konnte nicht geladen werden. Öffne die Liste einmal mit Internet – danach ist sie auch offline verfügbar.",[{label:"OK",action:null}]);});
}
function renderExternalAiCreate(){
 rememberPlanSetup('ai-text');var creating=externalAiMode==='create',label=creating?'Was möchtest du trainieren?':'Dein vorhandener Trainingsplan';
 var h='<div class="libbox setupbox">'+setupHeader(creating?'Dein Wunsch':'Deinen Plan mitbringen',creating?'setupback':'setuptransferback')+setupSteps(1)+'<label class="setup-field" for="externalwish">'+label+'</label><p class="libnote">'+(creating?'Nenne dein Ziel, deine Trainingstage und deine Geräte.':'Füge deinen Plan ein. Deine KI bringt ihn ins Satzkraft-Format; deine Vorgaben bleiben erhalten.')+'</p>';
 h+='<textarea class="libta" id="externalwish" maxlength="30000" aria-label="'+label+'" placeholder="'+attr(creating?'Zum Beispiel: Ich möchte zweimal pro Woche zu Hause trainieren. Ich habe Kurzhanteln und jeweils 40 Minuten Zeit.':'Zum Beispiel: Montag – Kniebeugen 3 × 8, Liegestütze 3 × 10. Donnerstag – Rudern 3 × 10. Pausen jeweils 90 Sekunden.')+'">'+esc(externalAiWish)+'</textarea><button type="button" class="smallbtn go setup-primary" id="aitextnext"'+(externalAiWish.trim()?'':' disabled')+'>Weiter</button>'+setupSaveStatus()+'<details class="setup-details"><summary>Mein Plan ist ein Foto oder PDF</summary><p>Gib das Foto oder PDF direkt deiner KI. Schreibe hier zum Beispiel: „Übertrage den beigefügten Trainingsplan unverändert.“ Im nächsten Schritt kopierst du den vorbereiteten Text in denselben Chat.</p></details></div>';
 setPlanPageHtml(h);focusSurface(document.getElementById("lib"),creating?'#setupback':'#setuptransferback');
}
function renderImportEntry(fromAi){
 if(typeof fromAi==='boolean')importEntryFromAi=fromAi;
 rememberPlanSetup('import');var h='<div class="libbox setupbox">'+setupHeader('Plan einfügen','importentryback')+(importEntryFromAi?setupSteps(3):'')+'<p class="setup-lead">Füge die Antwort deiner KI ein oder wähle eine Programmdatei.</p>';
 h+='<div class="importtextwrap"><textarea class="libta" id="libpaste" maxlength="5000000" aria-label="Antwort deiner KI" placeholder="Hier gedrückt halten und „Einsetzen“ wählen …">'+esc(importInputText)+'</textarea><button class="importclear" id="importclear"'+(importInputText?'':' hidden')+'>'+icon("close")+' Leeren</button></div>';
 h+='<div class="importdrop" id="importdrop"><div><strong>'+(importSourceName?esc(importSourceName):'Oder eine Datei öffnen')+'</strong><small>JSON oder Textdatei · bis 5 MB</small></div><label class="smallbtn import-file-choice">Datei wählen<input type="file" id="libfile" tabindex="0" aria-label="Programmdatei auswählen" accept=".json,application/json,text/plain"></label></div>';
 h+='<button type="button" class="smallbtn go setup-primary" id="libload">Plan prüfen</button><p class="libnote">Du prüfst den Plan vor dem Speichern. Bestehende Daten bleiben erhalten.</p>'+setupSaveStatus()+'<details class="setup-details"><summary>Ich brauche noch Hilfe</summary><p>Die Antwort muss im Satzkraft-Format vorliegen. Die Anleitung bereitet dafür einen Text für deine KI vor.</p><div class="librow"><button type="button" class="progtextaction" id="importguide">Zur Anleitung</button><button type="button" class="progtextaction" id="tplcopy">Kleines Beispiel kopieren</button></div></details></div>';setPlanPageHtml(h);focusSurface(document.getElementById("lib"),'#importentryback');
}
function renderImportError(){
 rememberPlanSetup('import');
 var issue=importIssue&&importIssue.error?importIssue.error:explainProgramError("Das Programm konnte nicht geprüft werden."),origin=importIssue&&importIssue.origin||"json",h='<div class="libbox subviewbox">'+pageHeaderHtml('Import korrigieren',{backId:'importback'})+'<span class="sourcepill">'+esc(programSourceLabel(origin))+(importIssue&&importIssue.sourceName?' · '+esc(importIssue.sourceName):'')+'</span>';
 h+='<p class="setup-lead">Der Plan braucht noch eine kleine Korrektur.</p><p class="libnote">Deine KI kann das übernehmen. Du musst den Programmtext nicht selbst ändern. Bisher wurde nichts gespeichert.</p><div class="importnotice err"><strong>'+esc(issue.area)+'</strong>'+esc(issue.message)+'<br><br><b>So behebst du es:</b> '+esc(issue.remedy)+'</div>';
 if(issue.technical&&issue.technical!==issue.message)h+='<details class="importtechnical"><summary>JSON-Pfad &amp; Regel</summary><pre>'+esc(issue.technical)+'</pre></details>';
 if(importIssue&&importIssue.unsupportedFields&&importIssue.unsupportedFields.length)h+=unsupportedImportHtml(importIssue);
 h+='<button type="button" class="smallbtn go setup-primary" id="importaifix">Korrekturtext für meine KI kopieren</button><div class="librow">'+(importIssue&&importIssue.repair&&!(importIssue.unsupportedFields||[]).length?'<button class="smallbtn" id="importrepair">Im Editor beheben</button>':'')+'<button class="progtextaction" id="importeditjson">Antwort ändern</button></div></div>';setPlanPageHtml(h);focusSurface(document.getElementById("lib"),'#importback');
}
function unsupportedImportHtml(prepared){
 var unsupported=prepared.unsupportedFields||[],h='<div class="importnotice warn"><strong>Diese Angaben werden nicht übernommen</strong><p>Satzkraft kann diese Teile deines Plans noch nicht ausführen. Lass deine KI den Plan anpassen oder speichere ihn bewusst ohne diese Angaben.</p><ul class="import-unsupported">';
 unsupported.forEach(function(item){h+='<li><b>'+esc(item.field)+'</b><small>'+esc(item.path)+'</small></li>';});return h+'</ul></div>';
}
function renderImportPreview(){
 var prepared=pendingProgramImport;if(!prepared||!prepared.program){renderImportEntry();return;}var p=prepared.program,exerciseCount=p.days.reduce(function(sum,day){return sum+day.ex.length;},0),h='<div class="libbox subviewbox">'+pageHeaderHtml('Programm pr\u00fcfen',{backId:'importpreviewback'});
 rememberPlanSetup('import');var unsupported=prepared.unsupportedFields||[];
 if(unsupported.length)h+=unsupportedImportHtml(prepared)+'<button type="button" class="smallbtn" id="importaifix">Korrekturtext für meine KI kopieren</button>';
 h+='<div class="pvhdr"><h2 class="ptitle">'+esc(p.name)+'</h2><p class="libnote">'+esc(programSourceLabel(prepared.origin))+(prepared.sourceName&&prepared.sourceName!==p.name?' \u00b7 '+esc(prepared.sourceName):'')+'</p><div class="chiprow"><span class="chip">'+p.days.length+' Tage</span><span class="chip">'+p.weeks.length+' Wochen</span><span class="chip">'+exerciseCount+' \u00dcbungen</span>'+(p.bereich?'<span class="chip">'+esc(p.bereich)+'</span>':'')+'</div>'+(p.description?'<p class="pvdesc">'+esc(p.description)+'</p>':'')+'</div>';
 var w1=p.weeks[0]||{};
 p.days.forEach(function(day,di){
  h+='<details class="pvday"'+(di===0?' open':'')+'><summary><span class="pvmain"><span class="pvwd">'+esc(day.wd||'Tag '+(di+1))+'</span><span class="pvtitle">'+esc(day.title||day.key)+'</span><span class="pvmeta">'+day.ex.length+' \u00dcbungen'+((day.wu&&day.wu.length)||(day.cd&&day.cd.length)?' \u00b7 Warm-up/Cool-down':'')+'</span></span><span class="pvchev">'+icon("chevron-left")+'</span></summary><div class="pvrows">';
  if(day.wu&&day.wu.length)h+='<div class="pvextra">Warm-up \u00b7 '+day.wu.map(function(item){return esc(item.name)+' ('+fmtTime(item.sec)+' min)';}).join(', ')+'</div>';
  day.ex.forEach(function(ex,i){
   var category=p.categories[ex.cat]||{},color=CAT_COLORS.indexOf(category.color)>=0?category.color:"slate";
   var setCount=ex.sets!=null?ex.sets:(w1.sets&&w1.sets[ex.cat]!=null?w1.sets[ex.cat]:3),rr=Array.isArray(ex.reps)?ex.reps:category.reps&&category.reps[w1.phase];
   var summary=setCount+' \u00d7 '+(Array.isArray(rr)?(ex.unit==="seconds"?fmtSecondsRange(rr[0],rr[1]):rr[0]+'\u2013'+rr[1]):esc(ex.target||'\u2014'))+(ex.perSide?' je Seite':'');
   if(category.rest!=null)summary+=' \u00b7 '+fmtTime(category.rest);
   h+='<div class="pvrow '+color+'"><span class="rowbar"></span><span class="rowmain"><span class="rowcat">'+esc(category.label||ex.cat)+'</span><span class="rowname">'+esc(ex.name)+'</span><span class="rowpresc">'+summary+'</span></span><span class="rowidx">'+('0'+(i+1)).slice(-2)+'</span></div>';
  });
  if(day.cd&&day.cd.length)h+='<div class="pvextra">Cool-down \u00b7 '+day.cd.map(function(item){return esc(item.name)+' ('+fmtTime(item.sec)+' min)';}).join(', ')+'</div>';
  h+='</div></details>';
 });
 h+='<details class="pvweeks"><summary><span class="pvmain"><span class="pvwd">Wochenstruktur</span><span class="pvtitle">'+p.weeks.length+' Wochen im Block</span></span><span class="pvchev">'+icon("chevron-left")+'</span></summary><div class="pvweekrows">';
 p.weeks.forEach(function(week){h+='<div class="pvweekrow"><b>W'+week.n+'</b><span class="wklabel">'+esc(week.label||week.phase)+'</span>'+(week.rir?'<span class="wkrir">RIR '+esc(week.rir)+'</span>':'')+'</div>';});
 h+='</div></details>';
 if(prepared.corrections&&prepared.corrections.length){
  h+='<details class="importnotice"><summary>Hinweise zum Einlesen ('+prepared.corrections.length+')</summary><ul>';
  prepared.corrections.forEach(function(message){h+='<li>'+esc(message)+'</li>';});
  h+='</ul></details>';
 }
 // Duplikat-/Update-Erkennung läuft über das Popup weiter unten.
 if(prepared.duplicateId)h+='<div class="importactions"><button class="smallbtn go" id="importexisting">'+(prepared.duplicateId===S.active?'Vorhandenes bearbeiten':'Vorhandenes aktivieren')+'</button><button class="smallbtn" id="importcopy">'+(unsupported.length?'Ohne diese Angaben als Kopie speichern':'Als Kopie speichern')+'</button></div>';
 else{var canUpdate=importUpdateTargetId(prepared);h+='<div class="importactions">'+(canUpdate?'<button class="smallbtn go" id="importupdate">'+(unsupported.length?'Ohne diese Angaben aktualisieren':canUpdate===S.active?'Laufendes Programm aktualisieren':'Vorhandenes aktualisieren')+'</button><button class="smallbtn" id="importactivate">'+(unsupported.length?'Ohne diese Angaben neu speichern':'Als neues Programm speichern')+'</button>':'<button class="smallbtn go" id="importactivate">'+(unsupported.length?'Ohne diese Angaben speichern':'Plan übernehmen')+'</button>')+'<button class="smallbtn" id="importedit">'+(unsupported.length?'Ohne diese Angaben bearbeiten':'Bearbeiten')+'</button></div>';}
 setPlanPageHtml(h+'</div>');
 focusSurface(document.getElementById('lib'),'#importpreviewback');
 if(!prepared.matchPopupShown&&!unsupported.length){
  prepared.matchPopupShown=true;
  if(prepared.duplicateId){
   var dupName=S.programs[prepared.duplicateId]?S.programs[prepared.duplicateId].name:p.name;
   showModal("Programm bereits vorhanden","„"+esc(dupName)+"“ ist inhaltlich identisch bereits in deiner Bibliothek. Es wird nicht unbemerkt doppelt gespeichert.",[
    {label:prepared.duplicateId===S.active?"Vorhandenes bearbeiten":"Vorhandenes aktivieren",cls:"primary",action:useExistingDuplicate},
    {label:"Als Kopie speichern",action:function(){storeImportedProgram(false,true);}},
    {label:"Vorschau ansehen",action:null}]);
  }else{
   var popupTargetId=importUpdateTargetId(prepared),popupTarget=popupTargetId&&S.programs[popupTargetId];
   if(popupTarget){
    var popupByCode=!!(prepared.codeIds&&prepared.codeIds.length),popupRenamed=String(popupTarget.name||"").trim()!==String(p.name||"").trim();
    var popupMsg=popupByCode?"Dieses Programm gehört zu „"+esc(popupTarget.name)+"“ (gleiche Kennung).":"Ein Programm mit demselben Namen („"+esc(popupTarget.name)+"“) ist bereits vorhanden, der Inhalt unterscheidet sich.";
    if(popupByCode&&popupRenamed)popupMsg+=" Beim Aktualisieren wird es in „"+esc(p.name)+"“ umbenannt.";
    var popupTargetRev=Number(popupTarget.rev)||1,popupImportedRev=Number(prepared.program.rev)||0;
    if(popupByCode&&popupImportedRev&&popupTargetRev>popupImportedRev)popupMsg+="<br><br><b>Achtung:</b> Dein Programm wurde seit diesem Export geändert (Stand "+popupTargetRev+", Export basiert auf Stand "+popupImportedRev+") – beim Aktualisieren gehen diese Änderungen verloren.";
    popupMsg+="<br><br>Beim Aktualisieren bleiben Fortschritt, Gewichte und Protokoll erhalten.";
    showModal("Update erkannt",popupMsg,[
     {label:popupTargetId===S.active?"Laufendes Programm aktualisieren":"Vorhandenes aktualisieren",cls:"primary",action:importUpdateExisting},
     {label:"Als neues Programm speichern",action:function(){storeImportedProgram(true,false);}},
     {label:"Erst ansehen",action:null}]);
   }
  }
 }
}
function returnFromImportFlow(){var origin=(pendingProgramImport&&pendingProgramImport.origin)||(importIssue&&importIssue.origin)||"json";pendingProgramImport=null;importIssue=null;if(origin==="library")returnToPlanAction();else if(origin==="link")closeLib(true);else renderImportEntry();}
var manualCreatorState={name:"",description:"",weeks:8,days:[0,2,4]};
function syncManualCreatorForm(){var name=document.getElementById("manualname"),description=document.getElementById("manualdescription"),weeks=document.getElementById("manualweeks");if(name)manualCreatorState.name=name.value;if(description)manualCreatorState.description=description.value;if(weeks)manualCreatorState.weeks=Math.max(1,Math.min(LIMITS.maxWeeks,Math.round(Number(weeks.value)||8)));}
function renderManualCreator(){
 var s=manualCreatorState,h='<div class="libbox subviewbox">'+pageHeaderHtml('Manuell erstellen',{backId:'manualback',backLabel:'Zurück zur Planerstellung'})+'<div class="subviewlead">Lege nur die Grundlage fest. Übungen, Sätze und Wiederholungen bearbeitest du anschließend direkt im Programmeditor.</div><div class="manualgrid">';
 h+=editorInput('Programmname',s.name,'id="manualname"',{max:LIMITS.maxNameLen});h+=editorInput('Wochen',s.weeks,'id="manualweeks"',{type:'number',min:1,max:LIMITS.maxWeeks,step:'1'});h+='</div>';
 h+='<div class="edgrid" style="margin-top:10px">'+editorInput('Beschreibung (optional)',s.description,'id="manualdescription"',{wide:true,area:true,max:200})+'</div><div class="libsec" style="margin-top:16px">An welchen Tagen wird trainiert?</div><div class="manualdays" role="group" aria-label="Trainingstage auswählen">';
 WD_ABBR.forEach(function(label,index){h+='<button class="manualday'+(s.days.indexOf(index)>=0?' sel':'')+'" data-manual-day="'+index+'" aria-pressed="'+(s.days.indexOf(index)>=0)+'">'+label+'</button>';});h+='</div><div class="manualhint">Mindestens ein Trainingstag. Die Reihenfolge folgt Montag bis Sonntag und kann später im Editor geändert werden.</div>';
 h+='<div class="importnotice ok"><strong>Dein Startpunkt</strong>„Allgemein“ · 90 Sekunden Pause · 3 Sätze · 8–12 Wiederholungen. Ab vier Wochen wird die letzte Woche als leichtere Erholungswoche angelegt.</div><div class="importactions"><button class="smallbtn go" id="manualstart">Im Editor aufbauen</button><button class="smallbtn" id="manualcancel">Abbrechen</button></div></div>';setPlanPageHtml(h);
}
function createManualProgram(config){
 var weeks=Math.max(1,Math.min(LIMITS.maxWeeks,Math.round(Number(config.weeks)||8))),selected=(config.days||[]).slice().sort(function(a,b){return a-b;}),weekList=[],dayList=[];
 for(var i=1;i<=weeks;i++){var deload=weeks>=4&&i===weeks;weekList.push({n:i,phase:deload?"deload":"aufbau",label:deload?"Erholungswoche":"Aufbau",rir:deload?"4":"2",note:deload?"Bewusst leichter trainieren und erholen.":"Übungen sauber ausführen und kontrolliert steigern.",sets:{allgemein:deload?2:3}});}
 selected.forEach(function(dayIndex,index){var key=String.fromCharCode(65+index);dayList.push({key:key,weekday:WD_CANON[dayIndex],title:"Training "+key,exercises:[{name:"Neue Übung",category:"allgemein",unit:"reps"}]});});
 return{format:"trainings-block",version:2,name:String(config.name||"").trim(),description:String(config.description||"").trim(),categories:{allgemein:{label:"Allgemein",color:"emerald",rest:90,reps:{aufbau:[8,12],intensiv:[8,12],deload:[8,12]}}},weeks:weekList,days:dayList};
}
function startManualProgram(){syncManualCreatorForm();var s=manualCreatorState;if(!s.name.trim()){showModal("Programmname fehlt","Gib deinem neuen Programm zuerst einen Namen.",[{label:"Weiter bearbeiten",action:null}]);return;}if(s.name.trim().length>LIMITS.maxNameLen){showModal("Programmname zu lang","Der Name darf höchstens "+LIMITS.maxNameLen+" Zeichen haben.",[{label:"Weiter bearbeiten",action:null}]);return;}if(!s.days.length){showModal("Trainingstag fehlt","Wähle mindestens einen Trainingstag aus.",[{label:"Weiter bearbeiten",action:null}]);return;}var draft=createManualProgram(s),checked=parseProgram(JSON.stringify(draft));if(checked.err){showModal("Entwurf konnte nicht erstellt werden",checked.err,[{label:"OK",action:null}]);return;}openProgramDraft(draft,"manual");}
var surfaceScrollY=0;
function lockSurfaceScroll(){if(document.body.classList.contains("surface-locked"))return false;surfaceScrollY=window.scrollY||document.documentElement.scrollTop||0;document.getElementById("app").style.top="-"+surfaceScrollY+"px";document.body.classList.add("surface-locked");return true;}
function unlockSurfaceScroll(){if(!document.body.classList.contains("surface-locked"))return;var y=surfaceScrollY;document.body.classList.remove("surface-locked");document.getElementById("app").style.top="";window.scrollTo(0,y);}
function openLib(){guideOrigin='';setupFromGuide=false;planActionOrigin=null;libReturnFocus=document.activeElement;renderLib();lockSurfaceScroll();var lib=document.getElementById("lib");lib.classList.add("open");lib.scrollTop=0;updateSurfaceIsolation();focusSurface(lib,"#planstitle");}
function closeLib(force){if(!force&&personalExerciseHasChanges()){showModal("Eigene Übung noch nicht gespeichert","Dein Entwurf ist noch offen.",[{label:"Weiter bearbeiten",cls:"primary",action:null},{label:"Entwurf verwerfen",action:function(){personalDraft=null;personalFormSourceId=null;closeLib();}}]);return;}personalDraft=null;personalFormSourceId=null;exerciseLibraryView="";if(!force&&editorHasUnsavedChanges()){confirmEditorExit("close");return;}rememberPlanSetup("");flushPlanSetupDraft();resetProgramEditorState();pendingProgramImport=null;importIssue=null;document.getElementById("lib").classList.remove("open");updateSurfaceIsolation();unlockSurfaceScroll();if(libReturnFocus&&document.contains(libReturnFocus))libReturnFocus.focus();libReturnFocus=null;}

document.getElementById("lib").addEventListener("input",function(event) {
 var input = event.target;
 if (input.dataset.personalField) { syncPersonalExerciseForm(); return; }
 if (input.dataset.personalSearch) {
  exerciseLibraryQuery = input.value;
  var results = document.getElementById("exercise-library-results");
  if (results) results.innerHTML = exerciseLibraryResultsHtml(EXERCISE_LIBRARY === null && !EXERCISE_LIBRARY_PROMISE);
 }
});
