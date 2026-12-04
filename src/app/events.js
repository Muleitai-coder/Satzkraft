// ---------- Events ----------
var app=document.getElementById("app");
app.addEventListener("beforeinput",function(e){var t=e.target;if(t&&t.id&&t.id.indexOf("rep-")===0)onTimeBeforeInput(e,t);});
app.addEventListener("keydown",function(e){var t=e.target;if(t&&t.id&&t.id.indexOf("rep-")===0)onTimeKeyDown(e,t);});
app.addEventListener("keydown",function(e){
 var step=e.target.closest("[data-week]");
 if(!step||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 var weeks=PROG().weeks.length,number=Number(step.dataset.week),target;
 if(e.key==="ArrowLeft")target=Math.max(1,number-1);
 else if(e.key==="ArrowRight")target=Math.min(weeks,number+1);
 else if(e.key==="Home")target=1;
 else if(e.key==="End")target=weeks;
 else return;
 e.preventDefault();
 if(target===S.week)document.getElementById("training-week").focus({preventScroll:true});
 else changeWeek(target,step);
});
app.addEventListener("paste",function(e){var t=e.target;if(t&&t.id&&t.id.indexOf("rep-")===0)onTimePaste(e,t);});
app.addEventListener("input",function(e){var t=e.target;if(!t.id)return;if(t.id.indexOf("rep-")===0||t.id.indexOf("wt-")===0){if(!onSetDraftInput(t))onSetInput(t);}});
app.addEventListener("focusin",function(e){var t=e.target;if(!t.id)return;if(timeFieldExercise(t)){if(t.dataset.clockDigits==null)t.dataset.clockDigits=timeDraftDigits(t.value);placeTimeCaret(t);return;}if(!active()||!t.value)return;if(t.id.indexOf("rep-")===0||t.id.indexOf("wt-")===0){try{t.select();}catch(err){}}});
app.addEventListener("change",function(e){var t=e.target;if(!t.id)return;if(t.id.indexOf("rep-")===0||t.id.indexOf("wt-")===0)onSetCommit(t);});
app.addEventListener("focusout",function(e){var t=e.target;if(t&&t.dataset&&t.dataset.timeDraft==="1"&&timeFieldExercise(t))onSetCommit(t);});
app.addEventListener("click",function(e){
 var timeInput=e.target.closest&&e.target.closest('input[data-set-kind="rep"]');if(timeInput&&timeFieldExercise(timeInput)){placeTimeCaret(timeInput);return;}
 var b=e.target.closest("button");if(!b)return;
 if(b.dataset.calibrationGuide){showCalibrationGuide();return;}
 if(b.dataset.versionInfo){showVersionInfo();return;}
 if(b.dataset.step){onStep(b);return;}
 if(b.dataset.rest){startRest(+b.dataset.rest,b.dataset.restEx);return;}
 if(b.dataset.holdEx){startHold(b.dataset.holdEx);return;}
 if(b.dataset.holdRow!=null){if(restPhase==="hold"&&restExId===b.dataset.holdRow)finishHold();else startHold(b.dataset.holdRow);return;}
 if(b.dataset.collapsePrev||b.dataset.expandPrev){toggleTrainingPreview(b);return;}
 if(b.dataset.expandDone){var expanded=findEx(b.dataset.expandDone);if(expanded){expandedDoneExercises[expanded.id]=true;var compact=document.getElementById("card-"+expanded.id);if(compact)replaceCardKeepingViewport(compact,exCardHtml(expanded),compact);applyLocks(expanded);}return;}
 if(b.dataset.collapseDone){var collapsed=findEx(b.dataset.collapseDone);if(collapsed){delete expandedDoneExercises[collapsed.id];cancelDoneCollapse(collapsed.id);var full=document.getElementById("card-"+collapsed.id);if(full)replaceCardKeepingViewport(full,exCardHtml(collapsed),full);}return;}
 if(b.dataset.plates){var plateEx=findEx(b.dataset.plates);if(plateEx)showPlateCalculator(plateEx);return;}
 if(b.dataset.exmenu){var menuEx=findEx(b.dataset.exmenu);if(menuEx)showExerciseMenu(menuEx);return;}
 if(b.dataset.note){var noteEx=findEx(b.dataset.note);if(noteEx)showExerciseNote(noteEx);return;}
 if(b.dataset.swapEx){var swapEx=findEx(b.dataset.swapEx);if(swapEx)showExerciseSwap(swapEx);return;}
 if(b.dataset.timeline){var timelineEx=findEx(b.dataset.timeline);if(timelineEx)showExerciseTimeline(timelineEx);return;}
 if(b.dataset.workoutDetail){var detailEx=findEx(b.dataset.workoutDetail);if(detailEx)openWorkoutExerciseDetail(detailEx);return;}
 if(b.dataset.hist){var hex=findEx(b.dataset.hist);if(hex)showHistory(hex);return;}
 if(b.id==="pausew"){pauseWorkout();return;}
 if(b.id==="resumew"){resumeWorkout();return;}
 if(b.id==="stopw"){confirmStop();return;}
 if(b.id==="wubtn"){startWucd("wu");return;}
 if(b.id==="cdbtn"){startWucd("cd");return;}
 if(b.id==="settingsbtn"){openAppSettings();return;}
 if(b.id==="libbtn"){openLib();return;}
 if(b.id==="pdf"){openReport();return;}
 if(b.dataset.week){changeWeek(Number(b.dataset.week),b);return;}
 if(b.id==="prev"){changeWeek(S.week-1,b);return;}
 if(b.id==="next"){changeWeek(S.week+1,b);return;}
 if(b.dataset.day){changeDay(b.dataset.day,b);return;}
});
document.getElementById("bar").addEventListener("click",function(e){
 var b=e.target.closest("button");if(!b)return;
 if(b.id==="startw"){startWorkout();}
 else if(b.id==="correctvalues"){startCorrection();}
 else if(b.id==="finishcorrection"){finishCorrection();}else if(b.id==="cancelcorrection"){cancelCorrection();}
 else if(b.id==="barpausew"){pauseWorkout();}
 else if(b.id==="barresumew"){resumeWorkout();}
 else if(b.id==="barstopw"){confirmStop();}
 else if(b.id==="stopr"){stopRest();}
 else if(b.id==="stophold"){finishHold();}
 else if(b.id==="cancelhold"){cancelHold();}
 else if(b.id==="nextpause"){startRest(restBaseSec,restExId);}
 else if(b.dataset.radj){adjustRest(+b.dataset.radj);}
});
document.getElementById("report").addEventListener("click",function(e){if(e.target.id==="report")return;var b=e.target.closest("button");if(!b)return;if(activityClick(b))return;if(b.id==="activityback"){closeReport();openReport();}else if(b.id==="repclose"||b.id==="repback")closeReport();else if(b.id==="reprint")openPdfExport("report");else if(b.id==="repprotocol")openProtocol(b);else if(b.id==="repexercises")showReportExercises();else if(b.id==="repexercisesback")showReportExercises(true);else if(b.id==="repoverview")showReportOverview();else if(b.hasAttribute("data-report-exercise"))showReportExercise(Number(b.dataset.reportExercise));else if(b.hasAttribute("data-report-page")){reportExercisePage=Number(b.dataset.reportPage);showReportExercises();}});
document.getElementById("protocol").addEventListener("click",function(e){if(e.target.id==="protocol"){closeProtocol();return;}var b=e.target.closest("button");if(!b)return;if(b.id==="protback")closeProtocol();else if(b.id==="protprint")openPdfExport("protocol");});
window.addEventListener("keydown",function(e){
 var modal=document.getElementById("modal"),protocol=document.getElementById("protocol"),report=document.getElementById("report"),lib=document.getElementById("lib"),wucd=document.getElementById("wucd"),surface=modal.style.display==="flex"?modal:protocol.classList.contains("open")?protocol:report.classList.contains("open")?report:lib.classList.contains("open")?lib:wucd.classList.contains("open")?wucd:null;
 if(e.key==="Tab"&&surface&&surface.getAttribute("aria-modal")==="true"){trapSurfaceFocus(e,surface);return;}
 if(e.defaultPrevented||e.key!=="Escape"||!surface)return;e.preventDefault();e.stopPropagation();
 if(surface===modal){var dismiss=modalDismissButton();if(dismiss)dismiss.click();return;}
 if(surface===protocol){closeProtocol();return;}
 if(surface===report){if(!activatePageBack(report))closeReport();return;}
 if(surface===lib){if(!activatePageBack(lib))closeLib();return;}
 if(surface===wucd)endWucd();
});
document.getElementById("lib").addEventListener("click",function(e){
 if(e.target.matches('.choice-suggestions > input')){renderEditorSuggestions(e.target,true);return;}
 var b=e.target.closest("button");if(!b)return;
 if(b.id==="setupimport"||b.id==="setuptransferback"){renderPlanImportChoice();return;}
 if(b.id==="setupstart"){setupFromGuide=true;renderPlanSetup();return;}
 if(b.id==="setupback"){renderPlanSetup();return;}
 if(b.id==="guideback"){returnFromGuide();return;}
 if(b.id==="importguideback"){renderImportEntry();return;}
 if(b.id==="importguide"){renderFirstRunGuide("import");return;}
 if(b.id==="setuphelp"){renderFirstRunGuide("plans");return;}
 if(b.id==="setupskip"){markFirstRunSeen();rememberPlanSetup('');closeLib();return;}
 if(b.dataset.aiMode){chooseExternalAiMode(b.dataset.aiMode);return;}
 if(b.id==="aitextnext"){renderAiCopyStep();return;}
 if(b.id==="aitextback"){renderExternalAiCreate();return;}
 if(b.id==="importentryback"){if(importEntryFromAi)renderAiCopyStep();else renderPlanImportChoice();return;}
 if(b.id==="importaifix"){copyImportRepair();return;}
 if(b.id==="setuptemplates"){rememberPlanSetup('');selectPlanCollection('templates');return;}
 if(b.id==="exercisesbtn"){renderExerciseLibrary();focusSurface(document.getElementById("lib"),"#exercisesback");return;}
 if(b.id==="exercisesback"){exerciseLibraryView="";renderLib();focusSurface(document.getElementById("lib"),"#exercisesbtn");return;}
 if(b.dataset.exerciseDetail){renderExerciseDetail(b.dataset.exerciseDetail,"library");return;}
 if(b.id==="exercisedetailback"){
  if(personalReturnView==="training"){exerciseLibraryView="";closeLib(true);}
  else{
   renderExerciseLibrary();
   var identity=currentExerciseDetail&&currentExerciseDetail.identity;
   focusSurface(document.getElementById("lib"),identity?'[data-exercise-detail="'+CSS.escape(identity)+'"]':'#exercisessearch');
  }
  return;
 }
 if(b.id==="personalnew"){openPersonalExerciseForm(null,"library",false);return;}
 if(b.dataset.editorPersonalNew){syncEditorForm();openPersonalExerciseForm(null,"editor",false);return;}
 if(b.dataset.personalEdit){openPersonalExerciseForm(b.dataset.personalEdit,"detail",false);return;}
 if(b.dataset.personalDuplicate){openPersonalExerciseForm(b.dataset.personalDuplicate,"detail",true);return;}
 if(b.dataset.personalArchive){archivePersonalExercise(b.dataset.personalArchive,false);return;}
 if(b.id==="personalsave"){savePersonalExerciseForm();return;}
 if(b.id==="personalback"||b.id==="personalcancel"){leavePersonalExerciseForm();return;}
 if(b.dataset.versionInfo){showVersionInfo();return;}
 if(b.hasAttribute('data-exercise-suggestion')||b.hasAttribute('data-timed-suggestion')){chooseEditorSuggestion(b);return;}
 if(b.dataset.info){e.preventDefault();var info=EDITOR_INFO[b.dataset.info];if(info)showModal(info.t,esc(info.m),[{label:"OK",cls:"primary",action:null}]);return;}
 if(b.id==="libclose"||b.id==="libresume"){closeLib();return;}
 if(b.id==="collectionnew"){planReturnSelector='#collectionnew';openPlanCollectionForm();return;}
 if(b.dataset.collectionSave!==undefined){savePlanCollectionName(b.dataset.collectionSave,document.getElementById('collectionname').value);return;}
 if(b.dataset.collectionMenu){planReturnSelector='[data-collection-menu="'+CSS.escape(b.dataset.collectionMenu)+'"]';showPlanCollectionMenu(b.dataset.collectionMenu);return;}
 if(b.dataset.planCollection){selectPlanCollection(b.dataset.planCollection);return;}
 if(b.dataset.planPreview){planReturnSelector='[data-plan-preview="'+CSS.escape(b.dataset.planPreview)+'"]';openPlanOverview(b.dataset.planPreview);return;}
 if(b.dataset.templatePreview!=null){planReturnSelector='[data-template-preview="'+CSS.escape(b.dataset.templatePreview)+'"]';openTemplateOverview(+b.dataset.templatePreview);return;}
 if(b.id==="planoverviewback"){renderLib();focusSurface(document.getElementById('lib'),planReturnSelector);return;}
 if(b.id==="archivebtn"){renderArchive();return;}
 if(b.id==="archiveback"){renderLib();return;}
 if(b.id==="editorback"){returnToProgramList(false);return;}
 if(b.dataset.reportProgram){var reportId=b.dataset.reportProgram;reportArchiveOrigin={id:reportId,scroll:document.getElementById("lib").scrollTop};closeLib(true);openReport(reportId,"archive");return;}
 if(b.dataset.followup){createFollowupBlock(b.dataset.followup);return;}
 if(b.dataset.archive){archiveProgram(b.dataset.archive);return;}
 if(b.dataset.unarchive){unarchiveProgram(b.dataset.unarchive);return;}
 if(b.dataset.edit){rememberPlanAction(b,"data-edit");openProgramEditor(b.dataset.edit,"plan-action");return;}
 if(b.id==="editorhelp"){showEditorHelp();return;}
 if(b.id==="editorundo"){editorUndo();return;}
 if(b.dataset.edTab){syncEditorForm();editorView=b.dataset.edTab;editorExerciseIndex=null;renderProgramEditor();focusSurface(document.getElementById("lib"),'[data-ed-tab="'+editorView+'"]');return;}
 if(b.dataset.edDaypick!=null){if(Date.now()<editorSuppressClickUntil)return;syncEditorForm();editorDayIndex=+b.dataset.edDaypick;editorExerciseIndex=null;renderProgramEditor();focusSurface(document.getElementById("lib"),'[data-ed-daypick="'+editorDayIndex+'"]');return;}
 if(b.dataset.edWeekpick!=null){syncEditorForm();editorWeekIndex=+b.dataset.edWeekpick;renderProgramEditor();focusSurface(document.getElementById("lib"),'[data-ed-weekpick="'+editorWeekIndex+'"]');return;}
 if(b.dataset.edReleaseReference!=null){syncEditorForm();editorReleaseReference(+b.dataset.edDay,+b.dataset.edReleaseReference,false);return;}
 if(b.dataset.edOpenex!=null){if(Date.now()<editorSuppressClickUntil)return;syncEditorForm();var opened=+b.dataset.edOpenex;editorExerciseIndex=editorExerciseIndex===opened?null:opened;renderProgramEditor();focusSurface(document.getElementById("lib"),'[data-ed-openex="'+opened+'"]');return;}
 if(b.id==="edsavecopy"){editorStoreProgram(false,"back",false);return;}
 if(b.id==="edreplace"){editorStoreProgram(true,"back",false);return;}
 if(b.id==="edsavenew"){editorStoreProgram(false,"back",false);return;}
 if(b.id==="edsavenewactive"){editorStoreProgram(false,null,true);return;}
 if(b.id==="edaddcat"){editorPushUndo("Trainingsgruppe hinzugefügt");editorAddCategory();renderProgramEditor("details");return;}
 if(b.dataset.edDelcat){if(editorDraft.categories[b.dataset.edDelcat]&&!editorCategoryInUse(editorDraft,b.dataset.edDelcat)){editorPushUndo("Trainingsgruppe gelöscht");editorDeleteCategory(b.dataset.edDelcat);}renderProgramEditor("details");return;}
 if(b.id==="edaddweek"){editorPushUndo("Woche hinzugefügt");var wi=editorAddWeek();renderProgramEditor("weeks",wi);return;}
 if(b.dataset.edCopyweek!=null){editorPushUndo("Woche dupliziert");var cwi=editorAddWeek(+b.dataset.edCopyweek);renderProgramEditor("weeks",cwi);return;}
 if(b.dataset.edDelweek!=null){confirmEditorDeleteWeek(+b.dataset.edDelweek);return;}
 if(b.id==="edaddday"){editorPushUndo("Trainingstag hinzugefügt");var di=editorAddDay();renderProgramEditor("days",di);return;}
 if(b.dataset.edDelday!=null){confirmEditorDeleteDay(+b.dataset.edDelday);return;}
 if(b.dataset.edAddex!=null){var adi=+b.dataset.edAddex;editorPushUndo("Übung hinzugefügt");editorAddExercise(adi);renderProgramEditor("days",adi,editorDraft.days[adi].exercises.length-1);return;}
 if(b.dataset.edWucdAdd){var awd=+b.dataset.edDay,awk=b.dataset.edWucdAdd,awl=editorDraft.days[awd][awk]||(editorDraft.days[awd][awk]=[]);if(awl.length<8){editorPushUndo((awk==="warmup"?"Warm-up":"Cool-down")+" ergänzt");awl.push({name:WUCD_LIB[awk][0],seconds:45});renderProgramEditor("days",awd,editorExerciseIndex);focusSurface(this,'input[data-ed-wucd="'+awk+'"][data-ed-wucd-index="'+(awl.length-1)+'"][data-ed-field="name"]');}return;}
 if(b.dataset.edWucdDelete){var dwd=+b.dataset.edDay,dwk=b.dataset.edWucdDelete,dwi=+b.dataset.edWucdIndex,dwl=editorDraft.days[dwd][dwk];if(dwl&&dwl[dwi]){editorPushUndo("Timer-Eintrag gelöscht");dwl.splice(dwi,1);renderProgramEditor("days",dwd,editorExerciseIndex);}return;}
 if(b.dataset.edWucdMove){var mwd=+b.dataset.edDay,mwk=b.dataset.edWucdKind,mwi=+b.dataset.edWucdIndex,mto=mwi+(+b.dataset.edWucdMove),mwl=editorDraft.days[mwd][mwk];if(mwl&&mto>=0&&mto<mwl.length){editorPushUndo("Timer-Eintrag verschoben");var mit=mwl.splice(mwi,1)[0];mwl.splice(mto,0,mit);renderProgramEditor("days",mwd,editorExerciseIndex);}return;}
 if(b.dataset.edDelex){var ddi=+b.dataset.edDay,dei=+b.dataset.edEx;editorPushUndo("Übung gelöscht");editorDraft.days[ddi].exercises.splice(dei,1);editorExerciseIndex=null;renderProgramEditor("days",ddi,null);return;}
 if(b.dataset.edMoveex){var mdi=+b.dataset.edDay,mei=+b.dataset.edEx,move=+b.dataset.edMoveex;editorPushUndo("Übung verschoben");editorMoveExercise(mdi,mei,move);renderProgramEditor("days",mdi,mei+move);return;}
 if(b.dataset.sel){if(setActive(b.dataset.sel))closeLib();return;}
 if(b.id==="createhubback"){rememberPlanSetup('');if(setupFromGuide){renderFirstRunGuide(guideOrigin);return;}renderLib();focusSurface(document.getElementById('lib'),'#externalaibtn');return;}
 if(b.id==="subclose"){syncManualCreatorForm();rememberPlanSetup('');pendingProgramImport=null;importIssue=null;renderLib();focusSurface(document.getElementById('lib'),'#externalaibtn');return;}
 if(b.dataset.templateMenu!=null){showTemplateMenu(+b.dataset.templateMenu);return;}
 if(b.dataset.progmenu){showProgramMenu(b.dataset.progmenu);return;}
 if(b.dataset.libraryEdit!=null){rememberPlanAction(b,"data-library-edit");editProgramLibraryItem(+b.dataset.libraryEdit,b);return;}
 if(b.dataset.libraryShare!=null){shareProgramLibraryItem(+b.dataset.libraryShare);return;}
 if(b.dataset.libraryIndex!=null){rememberPlanAction(b,"data-library-index");loadProgramLibraryItem(+b.dataset.libraryIndex,b);return;}
 if(b.id==="manualcreate"){markFirstRunSeen();rememberPlanSetup('');renderManualCreator();focusSurface(document.getElementById('lib'),'#manualback');return;}
 if(b.id==="manualback"||b.id==="manualcancel"){syncManualCreatorForm();renderPlanSetup();return;}
 if(b.id==="manualstart"){startManualProgram();return;}
 if(b.dataset.manualDay!=null){syncManualCreatorForm();var md=+b.dataset.manualDay,pos=manualCreatorState.days.indexOf(md);if(pos>=0)manualCreatorState.days.splice(pos,1);else manualCreatorState.days.push(md);manualCreatorState.days.sort(function(a,b){return a-b;});renderManualCreator();return;}
 if(b.id==="externalaibtn"){setupFromGuide=false;renderPlanSetup();return;}
 if(b.id==="importbtn"){renderImportEntry(planSetupView==='ai-copy');return;}
 if(b.id==="importclear"){importInputText="";importSourceName="";renderImportEntry();var cleared=document.getElementById("libpaste");if(cleared)cleared.focus();return;}
 if(b.id==="importback"||b.id==="importeditjson"||b.id==="importpreviewback"){returnFromImportFlow();return;}
 if(b.id==="importrepair"){repairImportInEditor();return;}
 if(b.id==="importactivate"){if(storeImportedProgram(true,false))completePlanSetup();return;}
 if(b.id==="importcopy"){storeImportedProgram(false,true);return;}
 if(b.id==="importexisting"){useExistingDuplicate();return;}
 if(b.id==="importupdate"){importUpdateExisting();return;}
 if(b.id==="importedit"){if(pendingProgramImport)openProgramDraft(pendingProgramImport.external,"preview",pendingProgramImport.origin);return;}

 if(b.id==="libload"){var ta=document.getElementById("libpaste");beginProgramImport(ta?ta.value:importInputText,"json","");return;}
 if(b.id==="proshare"){showShareModal();return;}
 if(b.id==="explink"){ensureProgramCode(PROG());var eo=exportTranslate(PROG());delete eo._anleitung;var u=location.origin+location.pathname+"#p="+btoa(unescape(encodeURIComponent(JSON.stringify(eo))));copyWithFeedback(u,"Link kopiert","Wer den Link öffnet, bekommt dein Programm zum Laden angeboten (ohne deinen Fortschritt). Bei sehr großen Programmen kann der Link von Messengern gekürzt werden – dann Datei-Export nutzen.","Nutze stattdessen den Datei-Export.");return;}
 if(b.id==="expfile"){downloadText((PROG().name||"programm").replace(/[^a-z0-9]+/gi,"_")+".json",exportCurrentJSON());return;}
 if(b.id==="expcopy"){copyWithFeedback(exportCurrentJSON(),"Kopiert","Das Programm liegt als JSON in der Zwischenablage – mit deinen aktuellen Arbeitsgewichten als Startgewichten. Jetzt einer KI geben oder selbst bearbeiten, dann über „Import“ wieder einfügen.","Konnte nicht kopieren. Nutze stattdessen „Als Datei“.");return;}
 if(b.id==="tplcopy"){copyWithFeedback(JSON.stringify(MINIMAL_PROGRAM_TEMPLATE,null,2),"Beispiel kopiert","Das kleine Beispiel liegt in deiner Zwischenablage. Es zeigt deiner KI das passende Format.","Das Kopieren hat nicht funktioniert. Versuche es erneut.",true);return;}
 if(b.id==="tplpromptcopy"){copySetupPrompt();return;}
 if(b.id==="tplfile"){downloadText("vorlage-trainings-block.json",JSON.stringify(MINIMAL_PROGRAM_TEMPLATE,null,2));return;}
});
document.getElementById("lib").addEventListener("toggle",function(e){var section=e.target;
 if(section.matches&&section.matches('details[data-plan-section]')&&this.contains(section)){
  planSectionsOpen[section.dataset.planSection]=section.open;
  fillPlanSection(section);
  return;
 }
 if(editorDraft&&section.matches&&section.matches("details[data-ed-section]"))editorOpenSections[section.dataset.edSection]=section.open;},true);
function rememberEditorInputChange(t){
 if(editorUndoField!==t){
  editorPushUndo("Eingabe geändert",editorFieldSelector(t));
  editorUndoField=t;
 }
}
document.getElementById("lib").addEventListener("focusout",function(e){if(editorUndoField===e.target)editorUndoField=null;});
document.getElementById("lib").addEventListener("pointerdown",function(e){
 if(!editorDraft||(e.button!=null&&e.button!==0))return;var handle=e.target.closest("[data-ed-drag-ex],[data-ed-drag-day]");if(!handle)return;
 var type=handle.dataset.edDragEx!=null?"exercise":"day";editorDragState={type:type,source:+(type==="exercise"?handle.dataset.edDragEx:handle.dataset.edDragDay),day:+(handle.dataset.edDay||editorDayIndex),pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,handle:handle,active:false,target:null,position:null,previewOrder:null,previewIndex:null,previewMoved:false,timer:null};
 if(handle.setPointerCapture)try{handle.setPointerCapture(e.pointerId);}catch(err){}
 editorDragState.timer=setTimeout(function(){if(!editorDragState||editorDragState.handle!==handle)return;activateEditorDrag();},180);
});
document.getElementById("lib").addEventListener("pointermove",function(e){
 var drag=editorDragState;if(!drag||e.pointerId!==drag.pointerId)return;if(!drag.active){var distance=Math.abs(e.clientX-drag.startX)+Math.abs(e.clientY-drag.startY);if(distance<6)return;if(drag.timer)clearTimeout(drag.timer);activateEditorDrag();}e.preventDefault();clearEditorDropTargets();var box=document.querySelector("#lib .editorbox");if(box)box.classList.add("dragging");var under=document.elementFromPoint(e.clientX,e.clientY),target;
 if(drag.type==="exercise"){target=under&&under.closest("[data-ed-ex-card]");if(target&&target!==drag.handle.closest("[data-ed-ex-card]")){var rect=target.getBoundingClientRect();drag.target=+target.dataset.edDragOriginal;drag.position=e.clientY<rect.top+rect.height/2?"before":"after";editorPreviewExerciseMove(drag,target,drag.position);}else{drag.target=null;drag.position=null;}}
 else{target=under&&under.closest("[data-ed-weekday-slot]");if(target){drag.target=+target.dataset.edWeekdaySlot;target.classList.add("eddaytarget");}else drag.target=null;}
});
document.getElementById("lib").addEventListener("pointerup",function(e){if(editorDragState&&e.pointerId===editorDragState.pointerId)finishEditorDrag(e,false);});
document.getElementById("lib").addEventListener("pointercancel",function(e){if(editorDragState&&e.pointerId===editorDragState.pointerId)finishEditorDrag(e,true);});
document.getElementById("lib").addEventListener("keydown",function(e){
 var current=e.target.closest('[role="tab"][data-ed-tab]');
 if(!current)return;
 var tabs=Array.from(current.parentElement.querySelectorAll('[role="tab"]')),index=tabs.indexOf(current);
 if(e.key==="ArrowRight")index=(index+1)%tabs.length;
 else if(e.key==="ArrowLeft")index=(index+tabs.length-1)%tabs.length;
 else if(e.key==="Home")index=0;
 else if(e.key==="End")index=tabs.length-1;
 else return;
 e.preventDefault();tabs[index].click();
});
document.getElementById("lib").addEventListener("keydown",editorSuggestionKeydown);
document.getElementById("lib").addEventListener("mousedown",function(e){
 if(e.target.closest('.choice-suggestions [role="option"]'))e.preventDefault();
});
document.getElementById("lib").addEventListener("focusout",function(e){
 var input=e.target;
 if(input.matches('.choice-suggestions > input[aria-expanded="true"]')&&!input.parentElement.contains(e.relatedTarget))closeChoiceField(input);
});
document.getElementById("lib").addEventListener("change",function(e){var t=e.target;if(t.id==="libfile"&&t.files&&t.files[0]){var file=t.files[0];importSourceName=file.name||"Ausgewählte Datei";if(file.size>5000000){importIssue={error:explainProgramError("Die Datei ist größer als 5 MB."),sourceText:"",corrections:[],origin:"file",sourceName:importSourceName};renderImportError();return;}var r=new FileReader();r.onload=function(){beginProgramImport(String(r.result),"file",importSourceName);};r.onerror=function(){importIssue={error:explainProgramError("Die Datei konnte nicht gelesen werden."),sourceText:"",corrections:[],origin:"file",sourceName:importSourceName};renderImportError();};r.readAsText(file);return;}if(t.dataset.personalField){syncPersonalExerciseForm();return;}if(!editorDraft)return;
 if(t.dataset.edField==="weekday"){
  var dayIndex=Number(t.dataset.edDay),weekdayIndex=EDITOR_WEEKDAYS.indexOf(t.value);
  if(editorDayIndexAtWeekday(weekdayIndex,dayIndex)!=null){
   setChoiceValue(t,editorDraft.days[dayIndex].weekday);
   confirmEditorDaySwap(dayIndex,weekdayIndex,t);return;
  }
 }
 if(!(t.dataset.edProgram||t.dataset.edReps||t.dataset.edCat||t.dataset.edWeek!=null||t.dataset.edDay!=null||t.dataset.edWucd))return;
 rememberEditorInputChange(t);
 var rerender=updateEditorInput(t);
 var focusSelector=editorFieldSelector(t);
 if(t.dataset.edReps)renderProgramEditor("details");
 else if(t.dataset.edWeek!=null&&t.dataset.edField==="phase")renderProgramEditor("weeks",+t.dataset.edWeek);
 else if(t.dataset.edDay!=null&&(rerender||t.dataset.edField==="weekday"||t.dataset.edField==="category"))renderProgramEditor("days",+t.dataset.edDay,t.dataset.edEx==null?null:+t.dataset.edEx);
 else return;
 focusSurface(this,focusSelector);
});
document.getElementById("lib").addEventListener("input",function(e){var t=e.target;if(t.id==="libpaste"){importInputText=t.value;var clear=document.getElementById("importclear");if(clear)clear.hidden=!t.value;rememberPlanSetup();return;}if(t.id==="externalwish"){externalAiWish=t.value;var next=document.getElementById("aitextnext");if(next)next.disabled=!externalAiWish.trim();rememberPlanSetup();return;}if(t.id==="manualname"||t.id==="manualdescription"||t.id==="manualweeks"){syncManualCreatorForm();return;}if(editorDraft&&t.type!=="checkbox"&&t.tagName!=="SELECT"&&(t.dataset.edProgram||t.dataset.edCat||t.dataset.edWeek!=null||t.dataset.edDay!=null)){rememberEditorInputChange(t);updateEditorInput(t);editorRefreshFieldWarnings(t);if(t.matches('.choice-suggestions > input'))renderEditorSuggestions(t,false);}});
window.addEventListener("beforeunload",function(e){if(!localWindowHasDraft()||localWriterDraftSecured)return;e.preventDefault();e.returnValue="";});

document.addEventListener("click",choiceFieldClick);
document.addEventListener("keydown",choiceFieldKeydown);
document.addEventListener("animationend",function(e){
 if(e.animationName==="choice-close")e.target.parentElement.classList.remove("choice-closing");
});
document.getElementById("report").addEventListener("change",function(e){
 var field=e.target;
 if(!activitySelection)return;
 if(field.id==="activity-plan"){activitySelection.block=field.value;activitySelection.compare="";}
 else if(field.id==="activity-compare")activitySelection.compare=field.value;
 else return;
 activityRender(field.id);
});
document.getElementById("report").addEventListener("input",function(e){if(e.target.id!=="reportexercisesearch")return;reportExerciseQuery=e.target.value;reportExercisePage=0;document.getElementById("reportexerciseresults").innerHTML=reportExerciseResultsHtml();});
