// Local library organization; no training or exchange-format fields are changed.
function emptyPlanCollections(){return {folders:[],assignments:{}};}
function planCollectionsError(value,programs){
 if(value===undefined)return '';
 if(!plainObject(value)||!Array.isArray(value.folders)||value.folders.length>24||!plainObject(value.assignments))return 'Die Plansammlungen sind ungültig.';
 var ids=new Set(),names=new Set(['alle','meine pläne','satzkraft-vorlagen','vorlagen','archiv']);
 for(var folder of value.folders){
  if(!plainObject(folder)||typeof folder.id!=='string'||!/^collection_[a-z0-9_-]{1,64}$/.test(folder.id)||ids.has(folder.id)){
   return 'Eine Sammlung hat keine gültige Kennung.';
  }
  if(typeof folder.name!=='string'||!folder.name.trim()||folder.name.length>40)return 'Gib einen Namen mit höchstens 40 Zeichen ein.';
  var key=folder.name.trim().toLowerCase();
  if(names.has(key))return 'Sammlungsnamen müssen eindeutig sein.';
  ids.add(folder.id);
  names.add(key);
 }
 for(var id of Object.keys(value.assignments)){
  if(!Object.prototype.hasOwnProperty.call(programs,id)||!ids.has(value.assignments[id]))return 'Eine Planzuordnung ist ungültig.';
 }
 return '';
}
function planCollectionName(id){
 var folders=(S.planCollections||emptyPlanCollections()).folders;
 var folder=folders.find(function(item){return item.id===id;});
 return folder?folder.name:'';
}
function commitPlanCollections(next){
 if(localWriteBlocked()||programWriteLocked())return false;
 var error=planCollectionsError(next,S.programs);
 if(error){
  showModal('Sammlung nicht gespeichert',esc(error),[{label:'OK',action:null}]);
  return false;
 }
 var previous=S.planCollections;
 S.planCollections=next;
 if(flushSave()!==false)return true;
 if(previous===undefined)delete S.planCollections;
 else S.planCollections=previous;
 return false;
}
function savePlanCollectionName(id,name){
 var next=cloneJSON(S.planCollections||emptyPlanCollections());
 name=String(name||'').trim();
 if(id){
  var folder=next.folders.find(function(item){return item.id===id;});
  if(!folder)return false;
  folder.name=name;
 }else{
  do{id='collection_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8);}
  while(next.folders.some(function(item){return item.id===id;}));
  next.folders.push({id:id,name:name});
 }
 if(!commitPlanCollections(next))return false;
 selectPlanCollection(id);
 return id;
}
function removePlanCollection(id){
 var next=cloneJSON(S.planCollections||emptyPlanCollections());
 next.folders=next.folders.filter(function(folder){return folder.id!==id;});
 Object.keys(next.assignments).forEach(function(pid){
  if(next.assignments[pid]===id)delete next.assignments[pid];
 });
 if(!commitPlanCollections(next))return false;
 selectPlanCollection('own');
 return true;
}
function movePlanToCollection(id,target){
 if(localWriteBlocked()||programWriteLocked()){showProgramWriteLocked();return false;}
 var program=S.programs[id];
 if(!program)return false;
 var previous=S.planCollections,next=cloneJSON(previous||emptyPlanCollections());
 if(target!=='own'&&target!=='archive'&&!next.folders.some(function(folder){return folder.id===target;}))return false;

 var previousActive=S.active,previousArchive=program.archived,nextActive=previousActive;
 if(target==='archive'&&id===previousActive){
  nextActive=Object.keys(S.programs).find(function(pid){return pid!==id&&!S.programs[pid].archived;});
  if(!nextActive){
   showModal('Plan bleibt aktiv','Füge zuerst einen weiteren Plan hinzu.',[{label:'OK',action:null}]);
   return false;
  }
 }
 if(target==='own')delete next.assignments[id];
 else if(target!=='archive')next.assignments[id]=target;
 S.planCollections=next;
 if(target==='archive')program.archived=true;
 else delete program.archived;

 var switched=nextActive===previousActive||setActive(nextActive);
 if(!switched||flushSave()===false){
  if(previous===undefined)delete S.planCollections;
  else S.planCollections=previous;
  if(previousArchive===undefined)delete program.archived;
  else program.archived=previousArchive;
  if(S.active!==previousActive){
   S.active=previousActive;
   alias(S);
   refreshPostWorkoutReplacements();
   renderView();
   renderBar();
  }
  return false;
 }
 selectPlanCollection(target);
 return true;
}
function openPlanCollectionForm(id){
 if(localWriteBlocked()||programWriteLocked()){showProgramWriteLocked();return;}
 var name=id?planCollectionName(id):'';if(id&&!name)return;
 var h='<div class="libbox">'+pageHeaderHtml(id?'Sammlung umbenennen':'Neue Sammlung',{backId:'planoverviewback'})+'<label class="edfield"><span>Name</span><input id="collectionname" maxlength="40" value="'+attr(name)+'" placeholder="Zum Beispiel Zuhause oder Gym"></label><div class="librow"><button class="smallbtn go" data-collection-save="'+attr(id||'')+'">Speichern</button></div></div>';
 setPlanPageHtml(h);focusSurface(document.getElementById('lib'),'#collectionname');
}
function showPlanCollectionMenu(id){
 var name=planCollectionName(id);if(!name)return;
 showModal(esc(name),'',[
  {label:'Umbenennen',cls:'menu',action:function(){openPlanCollectionForm(id);}},
  {label:'Sammlung entfernen',cls:'menu',action:function(){showModal('Sammlung entfernen?','Deine Pläne und Trainingswerte bleiben erhalten.',[{label:'Sammlung entfernen',cls:'danger',action:function(){removePlanCollection(id);}},{label:'Abbrechen',action:null}]);}},
  {label:'Schließen',action:null}
 ]);
}
function showPlanMove(id){
 var p=S.programs[id];if(!p||programWriteLocked()){showProgramWriteLocked();return;}
 var current=p.archived?'archive':(S.planCollections||emptyPlanCollections()).assignments[id]||'own';
 var groups=[{id:'own',name:'Meine Pläne · ohne Sammlung'}].concat((S.planCollections||emptyPlanCollections()).folders,[{id:'archive',name:'Archiv'}]);
 var actions=groups.filter(function(group){return group.id!==current;}).map(function(group){return {label:esc(group.name),cls:'menu',action:function(){movePlanToCollection(id,group.id);}};});
 actions.push({label:'Abbrechen',action:null});showModal('Plan verschieben','„'+esc(p.name)+'“',actions);
}
