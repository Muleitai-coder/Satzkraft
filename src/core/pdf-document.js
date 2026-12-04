// Pure layout: formatted report values arrive from the existing report surface.
// PDF encoding/font subsetting is delegated to the pinned jsPDF implementation.
function reportPdfDocument(Pdf,fontBase64,title) {
 var pdf = new Pdf({unit:"pt",format:"a4",compress:true,putOnlyUsedFonts:true});
 pdf.addFileToVFS("HankenGrotesk.ttf",fontBase64);
 pdf.addFont("HankenGrotesk.ttf","HankenGrotesk","normal");
 pdf.setFont("HankenGrotesk","normal");
 pdf.setProperties({title:title,author:"Satzkraft",creator:"Satzkraft"});
 return pdf;
}
function createReportPdf(Pdf, fontBase64, content) {
 var pdf=reportPdfDocument(Pdf,fontBase64,content.title+" – "+content.kind);
 var palette=content.palette;
 var margin=44,width=pdf.internal.pageSize.getWidth(),height=pdf.internal.pageSize.getHeight(),bottom=height-margin-20,y=margin;
 function newPage(){
  pdf.addPage();pdf.setFontSize(9);pdf.setTextColor.apply(pdf,palette.muted);
  var title=pdf.splitTextToSize(content.title+' · '+content.kind,width-2*margin);
  pdf.text(title[0]+(title.length>1?' …':''),margin,margin);
  pdf.setDrawColor(210,210,210);pdf.line(margin,margin+10,width-margin,margin+10);y=margin+26;
 }
 function lineCount(value,size){pdf.setFontSize(size);return pdf.splitTextToSize(String(value||''),width-2*margin).length;}
 function blockHeight(block){var size=block.section?(block.level==='day'?12:15):12;return (block.heading?lineCount(block.heading,size)*size*1.4+6:0)+(block.lines||[]).reduce(function(sum,line){return sum+lineCount(line,11)*15.4+4;},0)+10;}
 function text(value,size,color,after){
  pdf.setFontSize(size);pdf.setTextColor.apply(pdf,color);
  var lines=pdf.splitTextToSize(String(value||""),width-2*margin),lineHeight=size*1.4;
  lines.forEach(function(line){
   if(y+lineHeight>bottom){newPage();pdf.setFontSize(size);pdf.setTextColor.apply(pdf,color);}
   pdf.text(line,margin,y+size);y+=lineHeight;
  });
  y+=after||0;
 }
 text("SATZKRAFT · "+content.kind.toUpperCase(),10,palette.accent,12);
 text(content.title,22,palette.ink,8);
 text(content.subtitle,11,palette.muted,18);
 content.blocks.forEach(function(block,index){
  // Keep section headings with the first exercise and ordinary exercises together.
  var required=blockHeight(block),next=index+1;
  while(block.section&&next<content.blocks.length){var following=content.blocks[next++];required+=blockHeight(following);if(!following.section)break;}
  required=Math.min(required,bottom-margin-26);
  if(y+required>bottom&&y>margin+26)newPage();
  if(block.heading)text(block.heading,block.section?(block.level==='day'?12:15):12,palette.accent,6);
  (block.lines||[]).forEach(function(line){text(line,11,palette.ink,4);});
  y+=10;
 });
 var pages=pdf.getNumberOfPages();
 for(var page=1;page<=pages;page++){
  pdf.setPage(page);pdf.setFontSize(8);pdf.setTextColor.apply(pdf,palette.muted);
  pdf.setDrawColor(210,210,210);pdf.line(margin,height-40,width-margin,height-40);
  pdf.text("Satzkraft · "+content.kind,margin,height-25);
  pdf.text(page+" / "+pages,width-margin,height-25,{align:"right"});
 }
 return pdf.output("arraybuffer");
}

function activityPdfDate(value,options) {
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return "";
 var date=new Date(value+"T12:00:00Z");
 if(!Number.isFinite(date.getTime()))return "";
 return date.toLocaleDateString("de-DE",Object.assign({timeZone:"UTC"},options));
}
function activityPdfScope(scope) {
 var shortDate={day:"2-digit",month:"2-digit",year:"numeric"};
 var start=activityPdfDate(scope.startDate,shortDate),end=activityPdfDate(scope.endDate,shortDate);
 var range=start&&end&&start!==end?start+" – "+end:start||end;
 if(scope.type==="month"&&start)return activityPdfDate(scope.startDate,{month:"long",year:"numeric"});
 if(scope.type==="year"&&start)return scope.startDate.slice(0,4);
 var label={week:"Woche",planBlock:"Vollständiger Planblock",planComparison:"Planvergleich",allRecorded:"Gesamter Verlauf"}[scope.type]||"Auswahl";
 return range?label+" · "+range:label;
}
function activityPdfDuration(seconds) {
 if(!Number.isFinite(seconds)||seconds<0)return "Dauer unbekannt";
 seconds=Math.round(seconds);
 var hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60,remainder=seconds%60;
 return [hours?hours+" Std":"",minutes?minutes+" Min":"",remainder||!seconds?remainder+" Sek":""].filter(Boolean).join(" ");
}
function activityPdfNumber(value) {
 return Number.isFinite(value)?value.toLocaleString("de-DE",{maximumFractionDigits:4}):"–";
}
// Fixed columns stay aligned across pages. Render from exactly the selected snapshot.
function createActivityProtocolPdf(Pdf,fontBase64,payload,palette) {
 var scope=activityPdfScope(payload.scope),pdf=reportPdfDocument(Pdf,fontBase64,"Trainingsprotokoll – "+scope);
 var pageWidth=pdf.internal.pageSize.getWidth(),height=pdf.internal.pageSize.getHeight(),margin=44;
 var right=pageWidth-margin,bodyWidth=right-margin,bottom=height-54,y=margin;
 var columns=[margin+7,margin+236,margin+304,margin+414,right-8];
 var muted=palette.muted,ink=palette.ink;
 var statuses={completed:"Abgeschlossen",incomplete:"Unvollständig",unconfirmed:"Abschluss unbestätigt"};
 var setsStatus={partial:"unvollständig",unconfirmed:"unbestätigt"};
 var conventions={total:"Gesamtgewicht",per_dumbbell:"Gewicht pro Hantel",device:"Geräteanzeige"};
 function text(value,x,baseline,size,color,align) {
  pdf.setFontSize(size);pdf.setTextColor.apply(pdf,color);pdf.text(value,x,baseline,{align:align||"left"});
 }
 function lines(value,size,maxWidth) {
  pdf.setFontSize(size);return pdf.splitTextToSize(String(value||""),maxWidth);
 }
 function rule(top) {pdf.setDrawColor(204,204,211);pdf.setLineWidth(.55);pdf.line(margin,top,right,top);}
 function page() {
  pdf.addPage();text("SATZKRAFT  /  TRAININGSPROTOKOLL",margin,margin,9,muted);
  text(scope,right,margin,9,muted,"right");rule(margin+10);y=margin+30;
 }
 function flowing(parts,size,color,leading) {
  parts.forEach(function(t){text(t,margin,y+size,size,color);y+=leading;});
 }
 function tableHead() {
  pdf.setFillColor(237,237,240);pdf.rect(margin,y,bodyWidth,20,"F");
  ["Übung","Satz","Wdh.","Gewicht","Zeit"].forEach(function(label,i){
   text(label,columns[i],y+13,9,ink,i===0?"left":"right");
  });y+=20;
 }
 function workoutHead(workout,continued) {
  var date=activityPdfDate(workout.date,{weekday:"long",day:"2-digit",month:"long",year:"numeric"})||"Datum unbekannt";
  var title=(workout.title||"Training")+(continued?" (Fortsetzung)":"");
  var meta=[workout.planName||"Plan unbekannt",workout.planWeek?"Planwoche "+workout.planWeek:null,
   statuses[workout.status]||"Abschluss unbestätigt",activityPdfDuration(workout.duration&&workout.duration.value)].filter(Boolean);
  return [lines(date,10,bodyWidth),lines(title,17,bodyWidth),lines(meta.join("  ·  "),10.5,bodyWidth)];
 }
 function headSize(wrapped){return wrapped[0].length*14+wrapped[1].length*21+wrapped[2].length*14+10;}
 function drawHead(wrapped){
  flowing(wrapped[0],10,muted,14);flowing(wrapped[1],17,ink,21);flowing(wrapped[2],10.5,muted,14);y+=10;
 }
 function rowFor(exercise,set,first) {
  var note=setsStatus[set.status]||"";
  if(set.value!=null&&set.unit!=="repetitions"&&set.unit!=="s")note+=(note?" · ":"")+"Messwert "+activityPdfNumber(set.value)+", Einheit unbekannt";
  var name=first?lines(exercise.name||"Übung ohne Namen",10.5,185):[];
  var features=first?[exercise.perSide?"Je Seite":"",conventions[exercise.weightConvention]||""].filter(Boolean):[];
  return {name:name,details:lines(features.concat(note?[note]:[]).join(" · "),8.5,185).filter(Boolean),
   values:[activityPdfNumber(set.setNumber),set.unit==="repetitions"?activityPdfNumber(set.value):"–",
    set.load&&Number.isFinite(set.load.value)?activityPdfNumber(set.load.value)+" "+(set.load.unit||""):"–",
    set.unit==="s"&&Number.isFinite(set.value)?activityPdfNumber(set.value)+" s":"–"]};
 }
 function rowSize(row){return Math.max(19,row.name.length*13+row.details.length*11+7);}
 function drawRow(row) {
  var baseline=y+13;
  row.name.forEach(function(name){text(name,columns[0],baseline,10.5,ink);baseline+=13;});
  row.details.forEach(function(detail){text(detail,columns[0],baseline-1,8.5,muted);baseline+=11;});
  row.values.forEach(function(value,i){text(value,columns[i+1],y+13,10.5,ink,"right");});
  y+=rowSize(row);rule(y);
 }
 text("SATZKRAFT",margin,y+9,11,ink);text("AKTIVITÄT",right,y+9,9,muted,"right");y+=21;rule(y);y+=13;
 flowing(["Trainingsprotokoll"],28,ink,36);
 flowing(lines(scope,15,bodyWidth),15,ink,21);
 var workouts=payload.workouts.slice().reverse();
 flowing([workouts.length+(workouts.length===1?" Workout":" Workouts")+"  ·  "+payload.completedWorkoutCount+" abgeschlossen"],10.5,muted,15);y+=18;
 workouts.forEach(function(workout){
  var groups=(workout.exercises||[]).filter(function(ex){return ex&&Array.isArray(ex.sets)&&ex.sets.length;}).map(function(ex){
   return {exercise:ex,rows:ex.sets.map(function(set,i){return rowFor(ex,set,i===0);})};
  });
  var heading=workoutHead(workout,false),continued=workoutHead(workout,true),total=headSize(heading);
  var missing=workout.setDetails==="ambiguous"?"Die gespeicherten Satzwerte lassen sich diesem Workout nicht eindeutig zuordnen.":"Für dieses Workout sind keine Satzwerte gespeichert.";
  var missingLines=groups.length?[]:lines(missing,10.5,bodyWidth);
  total+=groups.length?20+groups.reduce(function(sum,g){return sum+g.rows.reduce(function(h,r){return h+rowSize(r);},0);},0):missingLines.length*14;
  var firstRows=groups.length?20+rowSize(groups[0].rows[0]):missingLines.length*14;
  if(y+total>bottom&&(total<=bottom-margin-30||y+headSize(heading)+firstRows>bottom))page();
  drawHead(heading);
  if(!groups.length){flowing(missingLines,10.5,muted,14);y+=20;return;}
  tableHead();
  groups.forEach(function(g){
   g.rows.forEach(function(row,i){
    if(y+rowSize(row)>bottom){
     page();drawHead(continued);tableHead();
     if(i>0)row=rowFor(g.exercise,g.exercise.sets[i],true);
    }
    drawRow(row);
   });
  });
  y+=22;
 });
 var pages=pdf.getNumberOfPages();
 for(var i=1;i<=pages;i++){
  pdf.setPage(i);rule(height-39);text("Satzkraft · Trainingsprotokoll",margin,height-24,8.5,muted);
  text(i+" / "+pages,right,height-24,8.5,muted,"right");
 }
 return pdf.output("arraybuffer");
}
if(typeof module!=="undefined"&&module.exports)module.exports={createReportPdf:createReportPdf,createActivityProtocolPdf:createActivityProtocolPdf};
