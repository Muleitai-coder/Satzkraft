const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { jsPDF } = require('jspdf');
const { createReportPdf } = require('../src/core/pdf-document.js');
const tokens = fs.readFileSync(new URL('../src/styles/tokens.css', `file://${__filename}`), 'utf8');
const palette = Object.fromEntries(['ink','muted','accent'].map(role => {
  const hex = tokens.match(new RegExp('--pdf-'+role+':#([0-9a-f]{6})'))[1];
  return [role, [0,2,4].map(offset => parseInt(hex.slice(offset,offset+2),16))];
}));
const font = fs.readFileSync(new URL('../fonts/hanken-grotesk-pdf.ttf', `file://${__filename}`)).toString('base64');

test('creates an actual PDF with embedded font and valid object offsets without changing the report', () => {
  const content = {palette,title:'Rücken & Füße',kind:'Auswertung',subtitle:'Prüfung',blocks:[{heading:'Übung',lines:['1:00 min · 0 kg · je Seite']}]};
  const before = JSON.stringify(content);
  const bytes = Buffer.from(createReportPdf(jsPDF,font,content));
  const pdf = bytes.toString('latin1');
  assert.match(pdf, /^%PDF-1\./);
  assert.match(pdf, /\/FontFile2/);
  assert.match(pdf, /\/ToUnicode/);
  const offset = Number(pdf.match(/startxref\s+(\d+)/)[1]);
  assert.equal(bytes.subarray(offset,offset+4).toString(), 'xref');
  assert.equal(JSON.stringify(content),before);
});

test('paginates a long protocol and embeds its font once instead of truncating the last week', () => {
  const content = {palette,title:'Langes Protokoll',kind:'Trainingsprotokoll',subtitle:'Prüfung',blocks:Array.from({length:100},(_,i)=>({heading:'Woche '+(i+1),lines:['Notiz '.repeat(100)]}))};
  const pdf = Buffer.from(createReportPdf(jsPDF,font,content)).toString('latin1');
  const count = Number(pdf.match(/\/Type \/Pages\s+\/Kids[^]*?\/Count (\d+)/)[1]);
  assert.ok(count>10 && count<100, `unexpected page count ${count}`);
  assert.equal((pdf.match(/\/FontFile2/g)||[]).length,1);
});

test('activity protocol keeps selection order, preserves incomplete measurements and repeats workout/table headers on overflow',()=>{
  const {createActivityProtocolPdf}=require('../src/core/pdf-document.js');
  const drawn=[];
  function TracedPdf(options) {
    const pdf=new jsPDF(options), original=pdf.text.bind(pdf);
    pdf.text=(value,x,y,...rest)=>{
      drawn.push({value,x,y,page:pdf.getCurrentPageInfo().pageNumber});
      return original(value,x,y,...rest);
    };
    return pdf;
  }
  const older={date:'2026-10-10',title:'Älteres Workout',planName:'Erster Plan',planWeek:2,
    duration:null,status:'unconfirmed',setDetails:'ambiguous',exercises:null};
  const recorded={...older,date:'2026-11-18',title:'Jüngstes Workout',planName:'Neuer Plan',status:'incomplete',duration:{value:61,unit:'s'},setDetails:'recorded',
    exercises:[{name:'Zeit und Zusatzgewicht',perSide:true,weightConvention:'per_dumbbell',sets:[
      {setNumber:1,unit:'s',value:45,load:{unit:'kg',value:0},status:'completed'},
      {setNumber:2,unit:'repetitions',value:null,load:{unit:'kg',value:12.5},status:'partial'},
      {setNumber:3,unit:null,value:38,load:null,status:'unconfirmed'},
      ...Array.from({length:61},(_,i)=>({setNumber:i+4,unit:'repetitions',value:12,load:{unit:'kg',value:8},status:'completed'}))
    ]}]};
  const payload={scope:{type:'allRecorded',startDate:'2026-10-10',endDate:'2026-11-18'},completedWorkoutCount:0,workouts:[older,recorded]};
  const before=JSON.stringify(payload);
  const bytes=createActivityProtocolPdf(TracedPdf,font,payload,palette);
  assert.match(Buffer.from(bytes).subarray(0,8).toString('ascii'),/^%PDF-/);
  assert.equal(JSON.stringify(payload),before);
  const values=drawn.map(t=>t.value);
  assert.ok(values.indexOf(recorded.title)<values.indexOf(older.title));
  for (const value of ['45 s','0 kg','12,5 kg','unvollständig','unbestätigt · Messwert 38, Einheit','unbekannt']) {
    assert.ok(values.includes(value)||values.join(' ').includes(value),value);
  }
  assert.ok(values.join(' ').includes('diesem Workout nicht eindeutig zuordnen'));
  assert.ok(values.includes('Jüngstes Workout (Fortsetzung)'));
  assert.ok(values.filter(v=>v==='Satz').length>1);
  assert.ok(values.filter(v=>v==='Zeit und Zusatzgewicht').length>1);
  assert.ok(drawn.every(t=>t.x>=44&&t.x<=552&&t.y>=40&&t.y<830));
});
