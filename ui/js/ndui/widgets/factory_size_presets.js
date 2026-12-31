// SPDX-License-Identifier: AGPL-3.0-only
// Universal Workflow size presets shared by photo, edit and video controls.
import {el} from './util.js';
import {factoryDialog} from './factory_dialog.js';

const storageKey='UniversalWorkflow.SizePresets.v1';
const changeEvent='universal-workflow:size-presets';
const limit=128;
const presetKey=name=>name.trim().toLowerCase();
const validPreset=p=>typeof p?.name==='string'&&p.name.trim().length>0&&p.name.length<=64&&
 [p.width,p.height].every(side=>Number.isInteger(side)&&side>=16&&side<=16384);

export function readSizePresets(storage){
 const value=JSON.parse(storage.getItem(storageKey)||'[]');
 return Array.isArray(value)?value.filter(validPreset).slice(0,limit):[];
}

export function saveSizePreset(storage,name,width,height){
 const preset={name:name.trim(),width,height};
 if(!validPreset(preset))throw Error('Проверь название и размер пресета.');
 const presets=readSizePresets(storage);
 const index=presets.findIndex(item=>presetKey(item.name)===presetKey(name));
 if(index>=0)presets[index]=preset;
 else{
  if(presets.length>=limit)throw Error('Достигнут лимит пресетов размера.');
  presets.push(preset);
 }
 storage.setItem(storageKey,JSON.stringify(presets));
 return preset;
}

export function mountSizePresets(ctx,{size,apply,accepts}){
 const row=el('div'),select=el('select','ndk-input'),save=el('button','ndk-chip','+');
 row.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) 36px;gap:8px;align-items:center';
 select.style.cssText='width:100%;min-width:0;height:34px;padding:0 8px;box-sizing:border-box;border:1px solid var(--ndk-border);border-radius:8px;background:var(--ndk-field,#20252d);color:var(--ndk-text,#e8eaf0);color-scheme:dark;font:inherit';
 select.setAttribute('aria-label',ctx.tr('Пресеты размера'));
 save.type='button';save.style.cssText='width:36px;height:34px;padding:0;font-size:20px';
 save.title=ctx.tr('Сохранить пресет размера');save.setAttribute('aria-label',save.title);
 row.append(select,save);
 let presets=[],dialog;
 function refresh(){
  try{presets=readSizePresets(window.localStorage);}catch{presets=[];}
  const placeholder=el('option','',ctx.tr('Пресеты размера'));
  placeholder.value='';select.replaceChildren(placeholder);
  for(const [index,preset] of presets.entries()){
   const option=el('option','',`${preset.name} · ${preset.width} × ${preset.height}`);
   option.value=String(index);option.disabled=!accepts(preset.width,preset.height);
   select.append(option);
  }
  for(const option of select.options){option.style.background='#20252d';option.style.color='#e8eaf0';}
 }
 select.addEventListener('keydown',event=>event.stopPropagation());
 select.addEventListener('change',()=>{
  const preset=select.value===''?null:presets[Number(select.value)];
  select.value='';
  if(preset&&accepts(preset.width,preset.height))apply(preset.width,preset.height);
 });
 save.addEventListener('click',()=>{
  const [width,height]=size();
  dialog?.close();
  dialog=factoryDialog(ctx,{title:ctx.tr('Сохранить пресет размера'),width:420,onClose:()=>{dialog=null;}});
  const label=el('label'),name=el('input','ndk-input'),status=el('small'),submit=el('button','ndk-chip',ctx.tr('Сохранить'));
  label.style.cssText='display:grid;gap:8px';name.type='text';name.maxLength=64;
  name.style.cssText='width:100%;height:36px;box-sizing:border-box;padding:0 8px;background:var(--ndk-field,#20252d);color:inherit;border:1px solid var(--ndk-border);border-radius:8px';
  status.setAttribute('role','status');status.style.cssText='display:block;margin-top:8px';
  label.append(el('span','',ctx.tr('Название пресета')),name);
  dialog.body.append(el('p','',`${width} × ${height} px`),label,status);dialog.footer.append(submit);
  submit.type='button';submit.disabled=true;
  name.addEventListener('input',()=>{
   submit.disabled=!name.value.trim();
   status.textContent=presets.some(item=>presetKey(item.name)===presetKey(name.value))?ctx.tr('Пресет с таким названием будет обновлён.'):'';
  });
  const persist=()=>{
   if(submit.disabled)return;
   try{saveSizePreset(window.localStorage,name.value,width,height);window.dispatchEvent(new Event(changeEvent));dialog.close();}
   catch(error){status.textContent=ctx.tr(error instanceof Error&&error.message.startsWith('Достигнут')?error.message:'Не удалось сохранить пресет размера.');}
  };
  name.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Enter'){event.preventDefault();persist();}});
  submit.addEventListener('click',persist);name.focus();
 });
 const onStorage=event=>{if(event.key===storageKey||event.key===null)refresh();};
 window.addEventListener(changeEvent,refresh);window.addEventListener('storage',onStorage);refresh();
 return{row,destroy(){window.removeEventListener(changeEvent,refresh);window.removeEventListener('storage',onStorage);dialog?.close();}};
}
