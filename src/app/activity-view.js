var activitySelection=null,activityData=null,reportScreen="block";
var activityViews=[
 {id:"overview",label:"Übersicht",render:activityOverviewView},
 {id:"workouts",label:"Workouts",render:activityWorkoutsView}
];
function refreshActivityHistory() {
 activityData=activityHistory(S);
 activityData.lifetime=activityLifetimeSummary(activityData);
}
function activityInitialSelection(today) {
 return {view:"overview",period:"year",anchor:today,block:"",compare:"",series:"steps",healthOpen:false};
}
function activityDateText(iso,options) {
 return iso?new Date(iso+"T12:00:00").toLocaleDateString("de-DE",options||{day:"2-digit",month:"2-digit",year:"numeric"}):"Datum unbekannt";
}
function activityRange(selection,data) {
 var a=selection.anchor,y=a.getFullYear(),m=a.getMonth(),d=a.getDate();
 var period=selection.period,start,end,label;
 if(period==="allRecorded"){
  var runs=data.runs.filter(function(r){return !selection.block||r.id===selection.block||r.id===selection.compare;});
  var first=runs.map(function(r){return r.first;}).filter(Boolean).sort(),last=runs.map(function(r){return r.last;}).filter(Boolean).sort();
  var type=selection.block?(runs.length>1?"planComparison":"planBlock"):"allRecorded";
  return {type:type,startDate:first[0]||null,endDate:last[last.length-1]||null};
 }
 if(period==="week"){
  var monday=d-(a.getDay()+6)%7;start=new Date(y,m,monday,12);end=new Date(y,m,monday+6,12);
  label=activityDateText(activityLocalDate(start),{day:"numeric",month:"short"})+" – "+activityDateText(activityLocalDate(end));
 }else if(period==="month"){
  start=new Date(y,m,1,12);end=new Date(y,m+1,0,12);label=start.toLocaleDateString("de-DE",{month:"long",year:"numeric"});
 }else{start=new Date(y,0,1,12);end=new Date(y,11,31,12);label=String(y);}
 return {type:period,startDate:activityLocalDate(start),endDate:activityLocalDate(end),label:label};
}
function activityFiltered(selection,data,range) {
 return data.workouts.filter(function(record){
  if(selection.block&&record.blockId!==selection.block&&!(range.type==="planComparison"&&record.blockId===selection.compare))return false;
  return selection.period==="allRecorded"||record.date&&record.date>=range.startDate&&record.date<=range.endDate;
 });
}
function activityExport(selection,data) {
 var range=activityRange(selection,data),records=activityFiltered(selection,data,range);
 var ids=selection.block?[selection.block].concat(range.type==="planComparison"?[selection.compare]:[]):Array.from(new Set(records.map(function(r){return r.blockId;})));
 var planIds=Array.from(new Set(data.runs.filter(function(r){return ids.includes(r.id);}).map(function(r){return r.planId;})));
 return {format:"satzkraft.activity",schemaVersion:1,scope:{type:range.type,startDate:range.startDate,endDate:range.endDate,
  blockIds:ids,planIds:planIds,planId:selection.block&&planIds.length===1?planIds[0]:null,
  dateBasis:"localFirstStart"},completedWorkoutCount:records.filter(function(r){return r.status==="completed";}).length,
  blocks:data.runs.filter(function(r){return ids.includes(r.id);}).map(function(r){return {blockId:r.id,planId:r.planId,
   currentName:r.name,plannedWeeks:r.weeks,firstRecordedDate:r.first,lastRecordedDate:r.last};}),
  workouts:records.slice().reverse()};
}
function activityDuration(seconds,workoutRow) {
 if(seconds==null)return "—";
 var total=Math.round(seconds/60),h=Math.floor(total/60),m=total%60;
 function amount(value,unit){
  if(workoutRow)return '<span class="activity-duration-number">'+value+'</span> <span class="rvalsuf">'+unit+'</span>';
  return value+'<span class="rvalsuf"> '+unit+'</span>';
 }
 if(seconds>0&&seconds<60)return amount(Math.round(seconds),"Sek");
 if(!h)return amount(m,"Min");
 var hours=amount(h,"Std");
 if(workoutRow)return hours+" "+amount(String(m).padStart(2,"0"),"Min");
 return m?hours+" "+amount(m,"Min"):hours;
}
function activityChart(today,series) {
 var week=Array.from({length:7},function(_,i){return new Date(today.getFullYear(),today.getMonth(),today.getDate()-6+i,12);});
 var label="Letzte 7 Tage · "+activityDateText(activityLocalDate(week[0]))+" – "+activityDateText(activityLocalDate(today));
 return '<figure class="activity-chart"><figcaption>'+esc(label)+'</figcaption><p role="status">'+
  (series==="steps"?"Noch keine Schrittdaten.":"Noch keine Daten zu Aktivitätskalorien.")+
  ' Der Verlauf erscheint mit der späteren Apple-Health-Anbindung.</p><div class="activity-axis" aria-hidden="true">'+
  week.map(function(day){return '<span>'+esc(day.toLocaleDateString("de-DE",{weekday:"short"}).replace(".",""))+'</span>';}).join('')+'</div></figure>';
}
function activityTotalsHtml(summary) {
 var since=summary.firstDate?"Seit "+activityDateText(summary.firstDate):summary.completedWorkouts?"Erstes Datum unbekannt":"Noch kein datiertes Workout";
 var metrics=[
  {id:"workouts", label:"Abgeschlossene Workouts", value:summary.completedWorkouts},
  {id:"volume", label:"Bewegtes Gewicht", value:summary.volumeKg, unit:"kg"},
  {id:"sets", label:"Erfasste Sätze", value:summary.sets}
 ];
 return '<section class="activity-panel activity-lifetime" aria-labelledby="activity-total-title"><h2 id="activity-total-title">Deine Gesamtbilanz</h2><p class="activity-note">'+esc(since)+'</p><dl class="activity-stats">'+metrics.map(function(metric){
  var value=metric.value==null?'<span aria-label="Unbekannt">—</span>':metric.value.toLocaleString("de-DE",{maximumFractionDigits:2});
  return '<div id="activity-lifetime-'+metric.id+'"><dt>'+metric.label+'</dt><dd><span class="activity-value">'+value+'</span>'+(metric.unit?' <span class="rvalsuf">'+metric.unit+'</span>':'')+'</dd></div>';
 }).join('')+'</dl></section>';
}
function activityWorkoutRow(record) {
 var status={completed:"Abgeschlossen",incomplete:"Unvollständig",unconfirmed:"Abschluss unbestätigt"}[record.status];
 var weekday=record.date?activityDateText(record.date,{weekday:"long"}):"";
 return '<li class="activity-workout"><div><span class="activity-workout-title">'+esc((weekday?weekday+" · ":"")+record.title)+'</span><p>'+esc(activityDateText(record.date))+' · Planwoche '+esc(record.planWeek)+'</p></div><div class="activity-row-state"><p>'+esc(status)+'</p><span class="activity-duration">'+activityDuration(record.duration&&record.duration.value,true)+'</span></div></li>';
}
function activityWorkoutList(records) {
 if(!records.length)return '<p class="activity-empty">Für diese Auswahl sind keine Workouts erfasst.</p>';
 var groups=[];
 records.forEach(function(record){
  var group=groups[groups.length-1];
  if(!group||group[0].blockId!==record.blockId||group[0].planName!==record.planName)groups.push([record]);
  else group.push(record);
 });
 return groups.map(function(group){
  return '<section class="activity-group"><h3>'+esc(group[0].planName)+'</h3><ul>'+group.map(activityWorkoutRow).join('')+'</ul></section>';
 }).join('');
}
function activityPlanPicker(id,label,runs,selected,emptyLabel) {
 var options=[{value:"",label:emptyLabel}].concat(runs.map(function(run){return {value:run.id,label:run.name};}));
 return '<div class="activity-plan-field"><label for="'+attr(id)+'">'+esc(label)+'</label>'+
  choiceFieldHtml({id:id,label:label,value:selected,options:options})+'</div>';
}
function activityControls(selection,data,range,bounds) {
 var html='<div class="activity-segment" role="group" aria-label="Kalenderzeitraum">'+[["week","Woche"],["month","Monat"],["year","Jahr"],["allRecorded","Gesamt"]].map(function(pair){
  return '<button id="period-'+pair[0]+'" data-activity-period="'+pair[0]+'" aria-pressed="'+(selection.period===pair[0])+'">'+pair[1]+'</button>';
 }).join('')+'</div>';
 if(selection.period!=="allRecorded")html+='<div class="activity-calendar"><button id="activity-prev" aria-label="Vorheriger Zeitraum"'+(range.startDate<=bounds.minDate?' disabled':'')+'>'+icon('chevron-left')+'</button><span>'+esc(range.label)+'</span><button id="activity-next" aria-label="Nächster Zeitraum"'+(range.endDate>=bounds.maxDate?' disabled':'')+'>'+icon('chevron-right')+'</button></div>';
 return html+activityPlanPicker("activity-plan","Trainingsplan",data.runs,selection.block,"Alle Pläne");
}
function activityOverviewView(selection,data) {
 var series=selection.series;
 return {content:activityTotalsHtml(data.lifetime)+
  '<section class="activity-panel" aria-labelledby="activity-today-title"><h2 id="activity-today-title">Heute</h2>'+
  '<dl class="activity-today"><div><dt>Schritte</dt><dd aria-label="Noch keine Schrittdaten">—</dd></div><div><dt>Aktivitätskalorien</dt><dd aria-label="Noch keine Aktivitätskalorien">— <span class="rvalsuf">kcal</span></dd></div></dl>'+
  '<p class="activity-note">Noch keine Daten aus Apple Health.</p>'+
  '<details class="activity-health"'+(selection.healthOpen?' open':'')+'><summary>Verlauf der letzten 7 Tage</summary><div class="activity-segment" role="group" aria-label="Diagramm auswählen">'+
  [["steps","Schritte"],["energy","Aktivitätskalorien"]].map(function(pair){return '<button id="series-'+pair[0]+'" data-activity-series="'+pair[0]+'" aria-pressed="'+(series===pair[0])+'">'+pair[1]+'</button>';}).join('')+
  '</div>'+activityChart(new Date(),series)+'</details></section>'};
}
function activityWorkoutsView(selection,data) {
 var bounds=activityCalendarBounds(data,selection.block,new Date());
 var anchor=activityLocalDate(selection.anchor);
 if(anchor<bounds.minDate||anchor>bounds.maxDate)selection.anchor=new Date((anchor<bounds.minDate?bounds.minDate:bounds.maxDate)+"T12:00:00");
 var range=activityRange(selection,data),records=activityFiltered(selection,data,range);
 var comparison='';
 if(selection.period==="allRecorded"&&selection.block&&data.runs.length>1){
  var otherRuns=data.runs.filter(function(run){return run.id!==selection.block;});
  comparison=activityPlanPicker("activity-compare","Zweiter Planblock",otherRuns,selection.compare,"Kein Vergleich");
 }
 var disabled=records.length?'':' disabled';
 var headerLabel="Ausgewählte Workouts als PDF exportieren";
 return {
  actions:'<button type="button" id="activity-pdf-header" class="iconbtn" data-activity-pdf="1" aria-label="'+headerLabel+'" title="'+headerLabel+'"'+disabled+'>'+icon('download')+'</button>',
  content:'<section class="activity-panel activity-log" aria-labelledby="activity-workouts"><h2 id="activity-workouts">Workouts</h2>'+
   activityControls(selection,data,range,bounds)+activityWorkoutList(records)+comparison+
   '<button type="button" id="activity-pdf" class="activity-action" data-activity-pdf="1"'+disabled+'>'+icon('download')+'Protokoll als PDF exportieren</button></section>'
 };
}
function activityRender(focusId) {
 var report=document.getElementById("report"),scroll=report.scrollTop,selection=activitySelection;
 var priorHealth=report.querySelector(".activity-health");
 if(priorHealth&&report.classList.contains("open"))selection.healthOpen=priorHealth.open;
 var view=activityViews.find(function(item){return item.id===selection.view;});
 var switches=activityViews.map(function(item){
  return '<button type="button" id="activity-view-'+item.id+'" data-activity-view="'+item.id+'" aria-controls="activity-view-content" aria-pressed="'+(item===view)+'">'+esc(item.label)+'</button>';
 }).join("");
 var page=view.render(selection,activityData);
 report.innerHTML='<div class="owrap reportwrap progress-page activity-page">'+pageHeaderHtml("Aktivität",{titleId:"reporttitle",settings:true,actions:page.actions})+
  '<div class="segmented-control activity-views" role="group" aria-label="Ansicht innerhalb von Aktivität">'+switches+'</div>'+
  '<div id="activity-view-content" role="region" aria-labelledby="activity-view-'+view.id+'">'+page.content+'</div>'+
  appNavHtml("progress")+'</div>';
 report.scrollTop=scroll;
 if(focusId){
  var target=document.getElementById(focusId);
  if(!target||target.disabled)target=document.getElementById("period-"+selection.period)||document.getElementById("activity-plan");
  if(target)target.focus({preventScroll:true});
 }
}
function activityClick(button) {
 if(!activitySelection)return false;
 var s=activitySelection,id=button.id;
 if(button.dataset.activityView){
  var next=activityViews.find(function(item){return item.id===button.dataset.activityView;});
  if(next&&s.view!==next.id){
   s.view=next.id;
   document.getElementById("report").scrollTop=0;
   activityRender(id);
  }
  return true;
 }
 if(button.dataset.activityPeriod){s.period=button.dataset.activityPeriod;if(s.period!=="allRecorded")s.compare="";}
 else if(button.dataset.activitySeries)s.series=button.dataset.activitySeries;
 else if(id==="activity-prev"||id==="activity-next"){
  var step=id==="activity-prev"?-1:1,anchor=s.anchor;
  if(s.period==="week")s.anchor=new Date(anchor.getFullYear(),anchor.getMonth(),anchor.getDate()+step*7,12);
  else if(s.period==="month")s.anchor=new Date(anchor.getFullYear(),anchor.getMonth()+step,1,12);
  else s.anchor=new Date(anchor.getFullYear()+step,0,1,12);
 }else if(button.dataset.activityPdf){openActivityProtocolPdf(activityExport(s,activityData),button);return true;}
 else return false;
 activityRender(id);return true;
}
