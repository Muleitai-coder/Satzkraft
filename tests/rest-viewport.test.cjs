const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function timerFixture() {
  let now = 100000;
  let interval;
  const windowEvents = new Map();
  const documentEvents = new Map(), viewportEvents = new Map();
  const barStyles = new Map();
  const count = {textContent:'0:10'};
  const bar = {innerHTML:'', classList:{toggle(){}}, style:{
    getPropertyValue:key=>barStyles.get(key)||'',
    setProperty(key,value){barStyles.set(key,value);},
    removeProperty(key){barStyles.delete(key);}
  }};
  const input = {closest:()=>null,focus(){throw new Error('Unangeforderter Fokus am Touchgerät');}};
  const nodes = {bar, rtCount:count, restFill:{style:{}}, 'rep-pull-1':input};
  const viewport = {height:560, offsetTop:0, scale:1,
    addEventListener(type,fn){viewportEvents.set(type,fn);}};
  const c = {
    Date:{now:()=>now}, S:{workout:{running:true,startedAt:now,accrued:0}},
    document:{visibilityState:'visible',body:{classList:{toggle(){},remove(){}}},
      documentElement:{clientHeight:800},getElementById:id=>nodes[id]||null,
      addEventListener(type,fn){documentEvents.set(type,fn);}},
    window:{innerHeight:800,visualViewport:viewport,matchMedia:()=>({matches:true}),addEventListener(type,fn){windowEvents.set(type,fn);}},
    navigator:{}, setInterval(fn){interval=fn;}, requestAnimationFrame(fn){fn();},
    localWriteBlocked:()=>false, GRACE:3600000,HARDCAP:10800000,
    fmtTime:s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0'), icon:()=>'',esc:String,
    findEx:()=>({id:'pull'}),getSets:()=>[{},{}],setComplete:()=>false,
    applyAllLocks(){},notifyRestDone(){}
  };
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/app/timers-workout.js'),'utf8'),c);
  Object.assign(c,{restPhase:'countdown', restEnd:now+10000,restTotal:10,
    restExId:'pull',restExerciseName:'Klimmzüge',restNextSet:1});
  return {c,count,bar,windowEvents,barStyles,viewport,documentEvents,viewportEvents,
    advance:ms=>{now+=ms;},tick:()=>interval()};
}

test('Satzpause holt unterbrochene Ticks beim Sichtbarwerden sofort nach',()=>{
  const f=timerFixture();
  f.advance(6200);
  f.documentEvents.get('visibilitychange')?.();
  assert.equal(f.count.textContent,'0:04');
  f.advance(3400);
  f.tick();
  assert.equal(f.c.restPhase,'countdown');
  f.advance(400);
  f.c.navigator.vibrate=()=>{throw new Error("Haptik nicht verfügbar");};
  f.documentEvents.get('visibilitychange')?.();
  assert.equal(f.c.restPhase,'set');
  assert.match(f.bar.innerHTML,/Satz 2 eintragen/);
});

test('Verspätetes Plus verlängert keine bereits abgelaufene Satzpause',()=>{
  const f=timerFixture();
  f.advance(11000);
  f.c.adjustRest(15);
  assert.equal(f.c.restPhase,'set');
});

test('Pausenleiste folgt sichtbarer Höhe und Verschiebung bei Tastatur und Scrollen',()=>{
  const f=timerFixture();
  f.c.renderBar();
  const inset=()=>parseFloat(f.barStyles.get('--rest-viewport-inset')||0);
  assert.equal(inset(),240);
  f.viewport.offsetTop=90;
  f.viewportEvents.get('scroll')?.();
  assert.equal(inset(),150);
  f.viewport.height=800;f.viewport.offsetTop=0;
  f.viewportEvents.get('resize')?.();
  assert.equal(inset(),0);
});

test('Scrollen holt einen verzögerten Tick nach und überspringt wiederholte Scrollereignisse',()=>{
  const f=timerFixture();
  let checks=0;
  f.c.localWriteBlocked=()=>{checks++;return false;};
  f.tick();f.advance(3100);
  f.windowEvents.get('scroll')();
  assert.equal(f.count.textContent,'0:07');
  for(let i=0;i<20;i++)f.windowEvents.get('scroll')();
  assert.equal(checks,2);
  f.c.S.workout=null;
  f.tick();
  assert.equal(checks,2);
});
