const exampleName = 'Beispieldaten · Ganzkörper';
const exampleDescription = 'Fiktive Trainingswerte für die Designvorschau: drei Tage, neun Übungen, sieben dokumentierte Wochen. Kein Trainingsvorschlag.';

async function readExampleFixture(app) {
 const response = await app.fetch('/TESTBACKUP-AUSWERTUNG.json');
 if (!response.ok) throw new Error('Die Beispieldatei konnte nicht geladen werden.');
 const fixture = await response.json();
 const error = app.validateBackupFile(fixture);
 if (error) throw new Error(error);
 return {program: fixture.programs[fixture.active], store: fixture.store[fixture.active]};
}

const comparisonDescription = 'Synthetische Daten für den lokalen Vergleich.';
const novemberPlans = [
 {id: 'basis_demo', name: 'Ganzkörper · Basis', tag: 'november-basis-v1', start: '2026-11-02T17:00:00+01:00', archived: true},
 {id: 'aufbau_demo', name: 'Kraftaufbau', tag: 'november-aufbau-v1', start: '2026-11-16T17:00:00+01:00', archived: false}
];

function novemberExample(source, plan) {
 const {program, store} = structuredClone(source);
 Object.assign(program, {id: plan.id, name: plan.name, description: comparisonDescription, archived: plan.archived, workingExample: plan.tag});
 const shift = Date.parse(plan.start) - store.history[0].start;
 store.history = store.history.slice(0, 6).map(entry => ({...entry, start: entry.start + shift, end: entry.end + shift}));
 const days = new Set(store.history.map(entry => entry.week + '|' + entry.day));
 store.logs = Object.fromEntries(Object.entries(store.logs).filter(([key]) => days.has(key.split('|').slice(0, 2).join('|'))));
 store.week = 2;
 store.day = program.days[0].key;
 return {program, store};
}

// Install only missing examples in the canonical development profile.
// The original marker also records a previous installation that the user later deleted.
export async function ensureWorkingExample(app, originalMarker, completeMarker = 'satzkraft-working-example-v2') {
 if (app.location.origin !== 'http://localhost:4198' || app.top !== app) return;
 function ready() {
  return !app.localStorage.getItem(completeMarker) && !app.backupRestorePending &&
   !app.programWriteLocked() && !app.correctionCell && !app.localWriteBlocked() && !app.localWindowHasDraft();
 }
 if (!ready()) return;
 const source = await readExampleFixture(app);
 if (!ready()) return;
 const {programs, store} = app.S;
 const existing = Object.values(programs);
 const additions = [];
 let originalId = app.localStorage.getItem(originalMarker);
 function stageExample(example) {
  const preferred = example.program.id;
  let id = preferred, suffix = 2;
  while (programs[id] || store[id]) id = preferred + '_' + suffix++;
  example.program.id = id;
  additions.push(example);
  return id;
 }
 if (!originalId) {
  const original = existing.find(p =>
   p.workingExample === 'auswertung-v1' ||
   (typeof p.id === 'string' && p.id.startsWith('beispiel_') && p.description === exampleDescription) ||
   (p.id === source.program.id && p.name === source.program.name && p.description === source.program.description)
  );
  originalId = original ? original.id : stageExample({
   program: {...source.program, id: 'beispiel_auswertung_v1', name: exampleName, description: exampleDescription, workingExample: 'auswertung-v1'},
   store: source.store
  });
 }
 for (const plan of novemberPlans) {
  const present = existing.some(p => p.workingExample === plan.tag || (p.id === plan.id && p.description === comparisonDescription));
  if (!present) stageExample(novemberExample(source, plan));
 }
 if (additions.length) {
  for (const example of additions) {
   programs[example.program.id] = example.program;
   store[example.program.id] = example.store;
  }
  try {
   if (!app.persist()) throw new Error('Der Beispieldatensatz konnte nicht gespeichert werden.');
  } catch (error) {
   for (const {program} of additions) {
    delete programs[program.id];
    delete store[program.id];
   }
   throw error;
  }
 }
 if (!app.localStorage.getItem(originalMarker)) app.localStorage.setItem(originalMarker, originalId);
 app.localStorage.setItem(completeMarker, '1');
 if (!additions.length) return;
 if (app.document.querySelector('#report.open .activity-views')) {
  app.refreshActivityHistory();
  app.activityRender();
 }
 if (app.document.querySelector('#lib.open .plans-root')) app.renderLib();
}

// Explicit preview command on the separate development review surface.
export async function addDesignExample(app){
 if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname))throw new Error('Beispieldaten sind nur in der lokalen Vorschau verfügbar.');
 const {program,store}=await readExampleFixture(app);
 if(app.programWriteLocked()||app.localWriteBlocked())throw new Error('Beende zuerst das Training und schließe offene Entwürfe.');
 if(app.localWindowHasDraft())throw new Error('Speichere zuerst deinen offenen Entwurf.');
 if(!app.flushSave())throw new Error('Dein aktueller Stand konnte nicht gesichert werden.');
 var previousId=app.S.active,id='beispiel_'+app.genId();
 while(app.S.programs[id])id='beispiel_'+app.genId();
 Object.assign(program, {id, name: exampleName, description: exampleDescription});
 // Keep the fixture's chronology, ending before today. Only synthetic dates shift.
 var lastEnd=Math.max.apply(null,store.history.map(function(entry){return entry.end;}));
 var lastFriday=new Date();lastFriday.setHours(12,0,0,0);
 var offset=(lastFriday.getDay()+2)%7;lastFriday.setDate(lastFriday.getDate()-(offset||7));
 var shift=lastFriday.getTime()-lastEnd;
 store.history.forEach(function(entry){entry.start+=shift;entry.end+=shift;});
 store.week=7;store.day=program.days[0].key;
 app.S.programs[id]=program;app.S.store[id]=store;
 if(!app.setActive(id)||!app.flushSave()){
  clearTimeout(app.saveT);app.saveT=null;
  app.S.active=previousId;delete app.S.programs[id];delete app.S.store[id];app.alias(app.S);
  app.renderView();app.renderBar();
  throw new Error('Der Beispielplan konnte nicht gespeichert werden. Der bisherige Plan bleibt aktiv.');
 }
 return {id:id,days:program.days.length,exercises:program.days.reduce(function(n,day){return n+day.ex.length;},0),sessions:store.history.length};
}
