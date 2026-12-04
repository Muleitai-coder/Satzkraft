// Fixed choices share one list and one interaction model across app surfaces.
function choiceListHtml(listId,label,rows) {
 return '<div class="choice-reveal" inert><div class="choice-clip"><div class="choice-options" role="listbox" id="'+attr(listId)+'" aria-label="'+attr(label)+'">'+rows+'</div></div></div>';
}

function choiceFieldHtml(field) {
 var id=field.id, options=field.options;
 var selected=options.find(function(option){return option.value===field.value;})||options[0];
 var rows=options.map(function(option,index){
  return '<button type="button" class="choice-option" role="option" tabindex="-1" id="'+attr(id)+'-option-'+index+'" data-choice-value="'+attr(option.value)+'" aria-selected="'+(option===selected)+'"><span class="choice-option-label">'+esc(option.label)+'</span>'+icon('check')+'</button>';
 }).join('');
 return '<div class="choice-field"><button type="button" class="choice-trigger" id="'+attr(id)+'" role="combobox" aria-label="'+attr(field.label)+'" aria-haspopup="listbox" aria-controls="'+attr(id)+'-options" aria-expanded="false" value="'+attr(selected?selected.value:'')+'" '+(field.attributes||'')+(selected?'':' disabled')+'><span class="choice-value">'+esc(selected?selected.label:'')+'</span>'+icon('chevron-right')+'</button>'+
  choiceListHtml(id+'-options',field.label,rows)+'</div>';
}

function setChoiceValue(trigger,value) {
 var options=trigger.parentElement.querySelectorAll('.choice-option');
 options.forEach(function(option){
  var selected=option.dataset.choiceValue===value;
  option.setAttribute('aria-selected',String(selected));
  if(selected){
   trigger.value=value;
   trigger.querySelector('.choice-value').textContent=option.querySelector('.choice-option-label').textContent;
  }
 });
}

function activeChoiceOption(trigger,option) {
 if(!option)return;
 var list=option.parentElement, previous=list.querySelector('.choice-active');
 if(previous)previous.classList.remove('choice-active');
 option.classList.add('choice-active');
 trigger.setAttribute('aria-activedescendant',option.id);
 // Scroll inside the options without moving the surrounding form.
 var top=option.offsetTop, bottom=top+option.offsetHeight;
 if(top<list.scrollTop)list.scrollTop=top;
 else if(bottom>list.scrollTop+list.clientHeight)list.scrollTop=bottom-list.clientHeight;
}

function animateChoiceClose(trigger) {
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)trigger.parentElement.classList.add('choice-closing');
}

function closeChoiceField(trigger) {
 if(trigger.getAttribute('aria-expanded')!=='true')return;
 choiceSearches.delete(trigger);
 trigger.setAttribute('aria-expanded','false');
 trigger.removeAttribute('aria-activedescendant');
 trigger.nextElementSibling.inert=true;
 animateChoiceClose(trigger);
}

function closeOtherChoiceFields(field) {
 document.querySelectorAll('.choice-trigger[aria-expanded="true"],.choice-suggestions>input[aria-expanded="true"]').forEach(function(trigger){
  if(trigger.parentElement!==field)closeChoiceField(trigger);
 });
}

function openChoiceField(trigger) {
 closeOtherChoiceFields(trigger.parentElement);
 trigger.parentElement.classList.remove('choice-closing');
 trigger.nextElementSibling.inert=false;
 trigger.setAttribute('aria-expanded','true');
 trigger.focus({preventScroll:true});
 activeChoiceOption(trigger,trigger.parentElement.querySelector('[aria-selected="true"]'));
}

function commitChoiceField(trigger,option) {
 var value=option.dataset.choiceValue, changed=value!==trigger.value;
 closeChoiceField(trigger);
 trigger.focus({preventScroll:true});
 if(!changed)return;
 setChoiceValue(trigger,value);
 trigger.dispatchEvent(new Event('change',{bubbles:true}));
 // Editors and filters can synchronously render a new field after a selection.
 if(!trigger.isConnected){
  var replacement=document.getElementById(trigger.id);
  if(replacement&&replacement.classList.contains('choice-trigger'))animateChoiceClose(replacement);
 }
}

function choiceFieldClick(event) {
 var field=event.target.closest('.choice-field,.choice-suggestions');
 closeOtherChoiceFields(field);
 if(!field||!field.classList.contains('choice-field'))return;
 var trigger=field.querySelector('.choice-trigger'), option=event.target.closest('.choice-option');
 if(option&&trigger.getAttribute('aria-expanded')==='true')commitChoiceField(trigger,option);
 else if(event.target.closest('.choice-trigger')){
  if(trigger.getAttribute('aria-expanded')==='true')closeChoiceField(trigger);
  else openChoiceField(trigger);
 }
}

var choiceSearches=new WeakMap();
function choiceFieldKeydown(event) {
 var trigger=event.target.closest('.choice-trigger');
 if(!trigger||event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey)return;
 var key=event.key, open=trigger.getAttribute('aria-expanded')==='true';
 if(key==='Tab'||key==='Escape'){
  if(open){
   closeChoiceField(trigger);
   if(key==='Escape')event.preventDefault();
  }
  return;
 }
 var options=Array.from(trigger.parentElement.querySelectorAll('.choice-option'));
 if(!options.length)return;
 var index=options.findIndex(function(option){return open?option.id===trigger.getAttribute('aria-activedescendant'):option.getAttribute('aria-selected')==='true';});
 if(key==='Enter'||key===' '){
  event.preventDefault();
  if(event.repeat)return;
  if(open)commitChoiceField(trigger,options[index]);
  else openChoiceField(trigger);
  return;
 }
 if(key==='Home')index=0;
 else if(key==='End')index=options.length-1;
 else if(key==='ArrowDown'||key==='ArrowUp'){
  if(open)index=Math.max(0,Math.min(options.length-1,index+(key==='ArrowDown'?1:-1)));
 }else if(key.length===1&&!event.altKey){
  var now=Date.now(), last=choiceSearches.get(trigger), letter=key.toLocaleLowerCase('de');
  var query=last&&now-last.time<700?last.query+letter:letter;
  choiceSearches.set(trigger,{time:now,query:query});
  var repeated=Array.from(query).every(function(ch){return ch===letter;});
  var start=repeated?(index+1)%options.length:index;
  var match=options.slice(start).concat(options.slice(0,start)).find(function(option){
   return option.textContent.trim().toLocaleLowerCase('de').startsWith(repeated?letter:query);
  });
  if(!match)return;
  index=options.indexOf(match);
 }else return;
 event.preventDefault();
 if(!open)openChoiceField(trigger);
 activeChoiceOption(trigger,options[index]);
}
