// ---------- Warm-up & Cool-down (freie Namen, optionale Vorschläge) ----------
var WUCD_LIB={
 warmup:["Armkreisen","Schulterkreisen mit Band","Band Pull-Aparts","Cat-Cow","World's Greatest Stretch","H\u00fcftkreisen","Beinpendeln","Ausfallschritte dynamisch","Kniebeugen ohne Gewicht","Glute Bridges","Hampelm\u00e4nner","Seilspringen","Rumpfrotation stehend","Handgelenkkreisen","Nackenmobilisation","Schulterblatt-Liegest\u00fctze","Thorakale Rotation im Vierf\u00fc\u00dfler","Fersenheben","Marschieren auf der Stelle","Inchworm"],
 cooldown:["Brustdehnung T\u00fcrrahmen","Schulterdehnung \u00fcber Kreuz","Trizepsdehnung \u00fcber Kopf","Lat-Dehnung am Rack","Kindhaltung","Kobra-Dehnung","H\u00fcftbeuger-Dehnung im Ausfallschritt","Taubenhaltung","Beinr\u00fcckseiten-Dehnung","Quadrizeps-Dehnung stehend","Wadendehnung an der Wand","Ges\u00e4\u00dfdehnung liegend (Figur 4)","Unterarmdehnung","Tiefe Hocke halten"]
};
var WUCD_SET={};WUCD_LIB.warmup.concat(WUCD_LIB.cooldown).forEach(function(n){WUCD_SET[n]=1;});
ANLEITUNG.erlaubte_werte.warmup_uebungen=WUCD_LIB.warmup;
ANLEITUNG.erlaubte_werte.cooldown_uebungen=WUCD_LIB.cooldown;
ANLEITUNG.warmup_cooldown="OPTIONAL pro Tag: warmup:[{name,seconds}] und cooldown:[{name,seconds}]. Rein zeitbasiert (ganze seconds 15-180), max 8 Eintraege je Block. Freie Namen mit 1-80 Zeichen sind erlaubt. warmup_uebungen und cooldown_uebungen sind nur Vorschlaege, keine Pflichtliste.";
function wucdSan(arr){
 if(!Array.isArray(arr))return [];
 var out=[];
 arr.forEach(function(it){
  if(!it||typeof it.name!=="string"||!it.name.trim()||it.name.length>80)return;
  var sec=Math.round(+it.seconds||45);if(sec<15)sec=15;if(sec>180)sec=180;
  out.push({name:String(it.name),sec:sec});
 });
 return out.slice(0,8);
}
var wucdList=null,wucdIdx=0,wucdEnd=0,wucdTimer=null,wucdKind="";
function startWucd(kind){
 var d=dayByKey(S.day),list=kind==="wu"?(d.wu||[]):(d.cd||[]);
 if(!list.length)return;
 wucdReturnFocus=document.activeElement;
 wucdList=list;wucdIdx=0;wucdKind=kind;
 unlockAudio();requestWakeLock();
 openWucdStep();
}
function openWucdStep(){
 wucdEnd=Date.now()+wucdList[wucdIdx].sec*1000;
 renderWucd();
 clearInterval(wucdTimer);wucdTimer=setInterval(tickWucd,250);
}
function tickWucd(){
 var left=(wucdEnd-Date.now())/1000;
 if(left<=0){beep();if(navigator.vibrate)navigator.vibrate(200);nextWucd();return;}
 var el=document.getElementById("wut");if(el)el.textContent=fmtTime(left);
}
function nextWucd(){
 wucdIdx++;
 if(wucdIdx>=wucdList.length){beep();endWucd();return;}
 openWucdStep();
}
function endWucd(){
 clearInterval(wucdTimer);wucdTimer=null;wucdList=null;
 var el=document.getElementById("wucd");el.classList.remove("open");el.innerHTML="";updateSurfaceIsolation();
 if(!(S.workout&&S.workout.running))releaseWakeLock();
 if(wucdReturnFocus&&document.contains(wucdReturnFocus))wucdReturnFocus.focus();wucdReturnFocus=null;
}
function renderWucd(){
 var el=document.getElementById("wucd"),it=wucdList[wucdIdx],nx=wucdList[wucdIdx+1];
 var opening=!el.classList.contains("open");
 if(opening){
  el.innerHTML='<button class="iconbtn" id="wucdclose" aria-label="Beenden">'+icon("close")+'</button>'+
   '<div class="wuk">'+(wucdKind==="wu"?"Warm-up":"Cool-down")+'</div>'+
   '<div class="wup"></div><div class="wun" role="status" aria-atomic="true"></div>'+
   '<div class="wut" id="wut"></div><div class="wunext"></div>'+
   '<div class="wurow"><button class="smallbtn" id="wucdplus">'+icon("plus")+' 15 s</button><button class="smallbtn go" id="wucdskip">Weiter '+icon("chevron-right")+'</button></div>';
  el.classList.add("open");updateSurfaceIsolation();
 }
 el.querySelector(".wup").textContent=(wucdIdx+1)+" / "+wucdList.length;
 el.querySelector(".wun").textContent=it.name;
 el.querySelector("#wut").textContent=fmtTime(it.sec);
 el.querySelector(".wunext").textContent=nx?"Danach: "+nx.name:"Letzte Übung";
 if(opening)focusSurface(el,"#wucdskip");
}
document.getElementById("wucd").addEventListener("click",function(e){
 var b=e.target.closest("button");if(!b)return;
 if(b.id==="wucdclose"){endWucd();return;}
 if(b.id==="wucdskip"){nextWucd();return;}
 if(b.id==="wucdplus"){wucdEnd+=15000;var el=document.getElementById("wut");if(el)el.textContent=fmtTime((wucdEnd-Date.now())/1000);return;}
});
