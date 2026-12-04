// One hierarchy: roots have settings, child pages have one labelled back action.
function pageHeaderHtml(title,options){
 var o=options||{},back=o.backId||o.backAttribute,actions=o.actions||'',heading='<h1 class="ptitle"'+(o.titleId?' id="'+attr(o.titleId)+'"':'')+' tabindex="-1">'+esc(title)+'</h1>';
 if(o.settings)actions+='<button type="button" class="iconbtn" data-app-settings="1" aria-label="Einstellungen">'+icon('gear')+'</button>';
 var backButton=back?'<button type="button" class="page-back" data-page-back="1" '+(o.backId?'id="'+attr(o.backId)+'"':o.backAttribute)+' aria-label="'+attr(o.backLabel||'Zurück')+'">'+icon('chevron-left')+'<span>Zurück</span></button>':'';
 return '<header class="page-head'+(back?' page-head-child':'')+'"><div class="page-head-row">'+(back?backButton:heading)+(actions?'<div class="page-head-actions">'+actions+'</div>':'')+'</div>'+(back?heading:'')+'</header>';
}
function activatePageBack(surface){var button=surface.querySelector('[data-page-back]');if(!button)return false;button.click();return true;}

// Observe only docking; elapsed time and workout state remain untouched.
var workoutDockObserver=null;
function observeWorkoutDock(){
 if(workoutDockObserver){workoutDockObserver.disconnect();workoutDockObserver=null;}
 var dock=document.querySelector('.live-dock'),marker=document.querySelector('.live-dock-marker');
 if(!dock||!marker)return;
 var top=parseFloat(getComputedStyle(dock).top)||0;
 dock.classList.toggle('is-docked',marker.getBoundingClientRect().bottom<=top);
 if(typeof IntersectionObserver==='undefined')return;
 workoutDockObserver=new IntersectionObserver(function(entries){
  dock.classList.toggle('is-docked',entries[0].boundingClientRect.bottom<=top);
 },{rootMargin:'-'+top+'px 0px 0px 0px',threshold:0});
 workoutDockObserver.observe(marker);
}
