const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(new URL('../'+file,`file://${__filename}`),'utf8');
const copy=value=>JSON.parse(JSON.stringify(value));
function source(name,file){const text=read(file),a=text.indexOf('function '+name+'('),b=text.indexOf('\nfunction ',a+1);return text.slice(a,b<0?undefined:b);}
function harness(){
 const c={S:{active:'a',programs:{a:{name:'A'},b:{name:'B'}},store:{a:{logs:{x:{sets:[{reps:'8',weight:'60'}]}},history:[{dur:120}]},b:{logs:{},history:[]}}},saved:true,blocked:false,training:false,planCollection:'own',cloneJSON:copy,
  plainObject:x=>!!x&&typeof x==='object'&&!Array.isArray(x),localWriteBlocked:()=>c.blocked,programWriteLocked:()=>c.training,flushSave:()=>c.saved,esc:x=>String(x),selectPlanCollection(id){c.planCollection=id;},renderLib(){},renderView(){},renderBar(){},showProgramWriteLocked(){},showModal(){},alias(){},refreshPostWorkoutReplacements(){},setActive(id){c.S.active=id;return true;}};
 vm.createContext(c);vm.runInContext(read('src/app/plan-collections.js'),c);return c;
}
test('collections move and rename plans without duplicating or changing their training data',()=>{
 const c=harness(),data=JSON.stringify({programs:c.S.programs,store:c.S.store}),id=c.savePlanCollectionName('', 'Gym');
 assert.ok(id);assert.equal(c.movePlanToCollection('a',id),true);assert.equal(c.S.planCollections.assignments.a,id);
 c.savePlanCollectionName(id,'Zuhause');assert.equal(c.planCollectionName(id),'Zuhause');
 assert.equal(c.removePlanCollection(id),true);assert.deepEqual(copy(c.S.planCollections),{folders:[],assignments:{}});
 assert.equal(JSON.stringify({programs:c.S.programs,store:c.S.store}),data);
});
test('archive moves keep sessions and restore into a collection; failed saves and locks roll back',()=>{
 const c=harness(),id=c.savePlanCollectionName('', 'Gym'),history=JSON.stringify(c.S.store);
 assert.equal(c.movePlanToCollection('a','archive'),true);assert.equal(c.S.active,'b');assert.equal(c.S.programs.a.archived,true);
 assert.equal(c.movePlanToCollection('a',id),true);assert.equal(c.S.programs.a.archived,undefined);assert.equal(c.S.planCollections.assignments.a,id);
 assert.equal(JSON.stringify(c.S.store),history);
 c.saved=false;const before=JSON.stringify(c.S);assert.equal(c.movePlanToCollection('b','archive'),false);assert.equal(JSON.stringify(c.S),before);
 assert.equal(c.savePlanCollectionName(id,'Nicht gespeichert'),false);assert.equal(JSON.stringify(c.S),before);
 c.saved=true;c.training=true;assert.equal(c.movePlanToCollection('a','archive'),false);assert.equal(JSON.stringify(c.S),before);
});
test('read-only overview uses the requested plan and week without changing active data or imports',()=>{
 const c=harness(),el={innerHTML:'',scrollTop:0};c.document={getElementById:()=>el};c.focusSurface=()=>{};c.pageHeaderHtml=t=>t;c.attr=c.esc;c.icon=()=>'';c.CAT_COLORS=['amber'];c.fmtTime=n=>String(n);c.fmtSecondsRange=(a,b)=>a+'–'+b;
 c.dayExercisesFor=(day,week,removed)=>day.ex.filter(ex=>!(removed['w'+week+'_'+day.key]||[]).includes(ex.id));
 c.S.programs.b={name:'Anderer Plan',days:[{key:'B',title:'Zug',ex:[{id:'e',name:'Rudern',cat:'kraft'}]}],weeks:[{label:'Aufbau',phase:'aufbau',sets:{kraft:3}}],categories:{kraft:{label:'Kraft',color:'amber',reps:{aufbau:[8,10]},rest:90}}};
 c.pendingProgramImport={untouched:true};const before=JSON.stringify({S:c.S,pending:c.pendingProgramImport});
 for(const name of ['planOutlineHtml','renderPlanOverview','openPlanOverview'])vm.runInContext(source(name,'src/app/library-view.js'),c);
 vm.runInContext(source('setsForProgramExercise','src/app/exercise-access.js'),c);
 vm.runInContext(source('artSubtitleText','src/app/reports.js'),c);
 c.openPlanOverview('b');assert.match(el.innerHTML,/Anderer Plan/);assert.match(el.innerHTML,/Rudern/);assert.match(el.innerHTML,/3 × 8–10/);
 assert.equal(JSON.stringify({S:c.S,pending:c.pendingProgramImport}),before);
});
test('restoring from the archive reuses the collection and the last available plan stays active', () => {
 const c = harness();
 const collection = c.savePlanCollectionName('', 'Zuhause');
 c.movePlanToCollection('a', collection);
 vm.runInContext(source('archiveProgram', 'src/app/program-editor.js'), c);
 vm.runInContext(source('unarchiveProgram', 'src/app/program-editor.js'), c);
 assert.equal(c.archiveProgram('a'), true);
 assert.equal(c.archiveProgram('b'), false);
 assert.equal(c.S.active, 'b');
 assert.equal(c.unarchiveProgram('a'), true);
 assert.equal(c.S.planCollections.assignments.a, collection);
 assert.equal(c.planCollection, collection);
 assert.equal(c.S.active, 'b');
});
