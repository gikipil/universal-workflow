// SPDX-License-Identifier: AGPL-3.0-only
// Universal Workflow browser profile. Persist settings, never workflow or media data.
import {resolveSlot,writeSlot} from './bind.js';
import {allNodes} from './sources.js';
import {readUserLoraBank,writeUserLoraBank} from './factory_lora_bank_params.js';
import {readSliderBank,writeSliderBank} from './factory_slider_params.js';
import {appearanceProfile,applyAppearanceProfile,readAppearanceControls,applyAppearanceControls} from './factory_appearance.js';

const storageKey='UniversalWorkflow.PersonalProfile.v1';
const restored=new WeakSet();
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const parse=value=>{try{return record(value)?value:JSON.parse(value);}catch{return null;}};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const scalar=v=>typeof v==='boolean'||Number.isFinite(v)||(typeof v==='string'&&v.length<=1024);
const keys=value=>value.split(' ');
const schemas={
 factory_edit_config:keys('backend adapter steps cfg denoise sampler scheduler longest refLongest shift double cacheDevice cacheDtype save maskBlur cropEnabled cropWidth cropHeight cropContext samThreshold samIterations finishSteps extraSteps sourceFidelity solAttention thinking blend megapixels'),
 factory_video_config:keys('gguf turboStrength fps refSampler refScheduler steps seconds width height transition lowScale extraSteps tau refiner refSteps refTotal sampler scheduler save upscale upSize upFactor upLong upBatch upOverlap'),
 factory_audio_config:keys('mode max_new_tokens temperature top_p top_k longform_chunking words_per_chunk pause_between_chunks pause_between_speakers designLanguage designSample designPenalty designDevice designPrecision designAttention designUnload save seedMode'),
 factory_outpaint_config:keys('targetWidth targetHeight megapixels inputMode left right top bottom'),
 factory_background_config:keys('model sensitivity process_res mask_blur mask_offset refine_foreground save'),
 factory_pose_config:keys('enabled strength detect_hand detect_body detect_face resolution'),
 factory_upscale_config:keys('enabled mode size factor long simple seed'),
 factory_local_config:keys('model seed steps sampler scheduler'),
 settings:keys('engine max_tokens quantization florence_task save'),
};
const nested={
 factory_edit_config:{outputSize:keys('mode width height')},
 factory_audio_config:{song:keys('duration bpm keyscale language timesignature codes lmCfg lmTemperature lmTopP lmTopK lmMinP steps cfg sampler scheduler denoise shift')},
 factory_upscale_config:{ultimate:keys('steps sampler_name scheduler denoise tile_width tile_height mask_blur tile_padding seam_fix_mode seam_fix_denoise seam_fix_width seam_fix_mask_blur seam_fix_padding force_uniform_tiles tiled_decode'),seedvr:['color_correction'],dit:keys('blocks_to_swap attention_mode'),vae:keys('encode_tiled encode_tile_size encode_tile_overlap decode_tiled decode_tile_size decode_tile_overlap')},
};
const localModes=['face','hands','sam','manual'];
const modeFields={factory_edit_config:'backend',factory_audio_config:'mode'};
const globalFields={factory_edit_config:['outputSize']};
const bankSlots=new Set(['factory_user_lora_bank','factory_slider_bank','factory_edit_loras','factory_video_main_loras','factory_video_ref_loras']);
const scalarControls=new Set(['factorygenmode_v029','factoryrefmode_v0214','factorysize_v0213','seed','number','factorysavetoggle_v023']);

function load(storage=window.localStorage){
 const value=parse(storage.getItem(storageKey));
 return {values:record(value?.values)?value.values:{},banks:record(value?.banks)?value.banks:{},visual:record(value?.visual)?value.visual:null};
}
function store(profile,storage=window.localStorage){storage.setItem(storageKey,JSON.stringify(profile));}
const filter=(obj,fields)=>Object.fromEntries(fields.filter(k=>scalar(obj?.[k])).map(k=>[k,obj[k]]));
export function profileConfig(name,value){
 const input=parse(value);if(!record(input)||!schemas[name])return null;
 const result=filter(input,schemas[name]);
 for(const [key,fields] of Object.entries(nested[name]||{}))if(record(input[key]))result[key]=filter(input[key],fields);
 if(name==='settings'&&record(input.models))result.models=filter(input.models,['florence','qwen','joy']);
 if(name==='factory_local_config'){
  if(Array.isArray(input.order)&&input.order.length===localModes.length&&new Set(input.order).size===localModes.length&&input.order.every(k=>localModes.includes(k)))result.order=input.order;
  if(record(input.modes))result.modes=Object.fromEntries(localModes.filter(k=>record(input.modes[k])).map(k=>[k,filter(input.modes[k],keys('enabled lora denoise guide max feather crop threshold'))]));
 }
 return result;
}
const differences=(before,after)=>Object.fromEntries(Object.entries(after).flatMap(([k,v])=>{
 if(equal(before?.[k],v))return [];
 const delta=record(v)?differences(before?.[k],v):v;
 return record(delta)&&!Object.keys(delta).length?[]:[[k,delta]];
}));
const overlay=(base,delta)=>({...base,...Object.fromEntries(Object.entries(delta).map(([k,v])=>[k,record(v)?overlay(base?.[k],v):v]))});
const merge=(base,delta)=>({...base,...Object.fromEntries(Object.entries(delta).filter(([k])=>Object.hasOwn(base,k)).map(([k,v])=>[k,record(v)&&record(base[k])?merge(base[k],v):v]))});
function rememberConfig(entry,name,before,after){
 const src=profileConfig(name,before),dst=profileConfig(name,after);if(!dst)return null;
 const modeField=modeFields[name];
 const edits=differences(src,dst),next={global:{...entry?.global},modes:{...entry?.modes}};
 const switched=modeField&&src?.[modeField]!==dst[modeField];
 for(const key of [modeField,...(globalFields[name]||[])].filter(Boolean))if(Object.hasOwn(edits,key)){next.global[key]=record(edits[key])?overlay(next.global[key],edits[key]):edits[key];delete edits[key];}
 if(modeField){
  // Mode switches expose a different set of defaults. They are not user edits.
  if((!switched||!src)&&Object.keys(edits).length){const k=String(dst[modeField]);next.modes[k]=overlay(next.modes[k],edits);}
 }else next.global=overlay(next.global,edits);
 if(!Object.keys(next.global).length&&!Object.keys(next.modes).length)return null;
 return next;
}
function bindingKey(w,slot,st){
 const binding=w.slots?.[slot],name=binding?.name;
 if(!name||!st.p||st.lost||st.linked)return null;
 if(bankSlots.has(name))return {bank:name==='factory_slider_bank'?'sliders':'loras'};
 const tag=st.p.node?.properties?.nd_ui_src?.tag||binding.src;
 if(typeof tag!=='string')return null;
 if(schemas[name])return {key:JSON.stringify([tag,name]),config:name};
 if(slot==='lightweight')return {lightweight:true};
 if(w.type==='factorytaskbar_v0215'&&!slot.startsWith('status_'))return {key:JSON.stringify(['models',slot])};
 if((scalarControls.has(w.type)&&!slot.startsWith('status_')&&!slot.endsWith('prompt')&&!slot.endsWith('negative'))||w.id==='generation_accelerator'){
  return {key:JSON.stringify([tag,name])};
 }
 return null;
}
function bankTargets(nodes){
 const targets=new Map();
 for(const node of nodes){
  const p=node.properties||{};
  const tag=p.nd_ui_src?.tag;
  if(tag&&(p.nd_ui_user_lora_ids||p.nd_ui_slider_bank))targets.set(tag,node);
  for(const [mode,branch] of Object.entries(p.acf_outpaint?.branches||{})){
   const target=node.graph?.getNodeById(branch.lora);if(target)targets.set('outpaint:'+mode,target);
  }
  const edit=p.acf_edit?.minimax?.lora;
  if(edit){const target=node.graph?.getNodeById(edit);if(target)targets.set('edit:minimax',target);}
 }
 return targets;
}
function saveBank(profile,kind,value,nodes){
 const bank=parse(value);
 if(!Array.isArray(bank?.items))return;
 const role=[...bankTargets(nodes)].find(([,node])=>String(node.id)===String(bank.owner))?.[0];
 if(role)profile.banks[role]={...profile.banks[role],[kind]:bank.items};
}
function applyBank(node,items,kind){
 const sliders=kind==='sliders',read=sliders?readSliderBank:readUserLoraBank,write=sliders?writeSliderBank:writeUserLoraBank;
 const before=read(node),minimum=sliders?6:5,step=sliders?2:1;
 if(!before||!Array.isArray(items)||items.length<minimum||items.length>128||sliders&&items.length%2)return;
 const ids=new Set();
 const next=items.map((item,i)=>{
  let id=before.items[i]?.id||item?.id;
  if(typeof id!=='string'||!id||ids.has(id)){id='profile_'+(i+1);while(ids.has(id))id+='x';}
  ids.add(id);return {...item,id};
 });
 if(next.some(item=>typeof item.lora!=='string'||!item.lora||typeof item.on!=='boolean'||(sliders?
  ![item.min,item.max,item.value].every(v=>Number.isFinite(v)&&Math.abs(v)<=100)||item.min>=item.max:
  !Number.isFinite(item.strength)||Math.abs(item.strength)>100)))return;
 let current=before;
 while(current.items.length>next.length){write(node,{owner:current.owner,items:current.items.slice(0,-step)});current=read(node);}
 if(!equal(current.items,next))write(node,{owner:current.owner,items:next});
}
function applyConfig(binding,name,entry){
 const read=()=>parse(binding().value),modeField=modeFields[name],initial=read();if(!record(initial))return;
 const write=patch=>{
  // Some virtual settings write one category at a time (mode, size, sampler).
  for(let i=0;i<5;i++){
   const before=read();if(!record(before))return;
   const next=merge(before,patch);if(equal(before,next))return;
   writeSlot(binding(),JSON.stringify(next));if(equal(before,read()))return;
  }
 };
 const global=profileConfig(name,entry.global)||{};
 if(modeField){
  const selection=global[modeField]??initial[modeField];delete global[modeField];
  for(const [key,config] of Object.entries(entry.modes||{})){
   const mode=typeof initial[modeField]==='number'?Number(key):key;
   write({[modeField]:mode});
   if(read()?.[modeField]===mode)write(profileConfig(name,config)||{});
  }
  write({[modeField]:selection});
 }
 write(global);
}
function slots(ui){
 const seen=new Set(),bindings=[];
 for(const w of ui.widgets)for(const [slot,binding] of Object.entries(w.slots||{})){
  const name=binding?.name;
  if(!(schemas[name]||bankSlots.has(name)||w.type==='factorytaskbar_v0215'||scalarControls.has(w.type)||w.id==='generation_accelerator'))continue;
  if(slot.startsWith('status_')||slot.endsWith('prompt')||slot.endsWith('negative'))continue;
  const key=JSON.stringify([w.type==='factorytaskbar_v0215'?slot:'',binding?.src,name]);
  if(seen.has(key))continue;
  seen.add(key);bindings.push([w,slot]);
 }
 return bindings;
}
const usable=value=>scalar(value)&&value!=='';
function visualState(ui){return {profile:appearanceProfile(ui),controls:readAppearanceControls(ui),glow:ui.widgets.find(w=>w.id==='taskbar')?.props?.glow};}

export function rememberProfileWrite(w,slot,before,after){
 const binding=bindingKey(w,slot,after);if(!binding||equal(before.value,after.value))return;
 try{
  const profile=load();
  if(binding.bank)saveBank(profile,binding.bank,after.value,allNodes());
  else if(binding.lightweight){
   const mode=Number(after.p.node?.widgets?.find(w=>w.name==='index')?.value);
   if(mode!==0&&mode!==1)return;
   profile.values.lightweight={...profile.values.lightweight,[mode]:after.value===true};
  }
  else if(binding.config){const patch=rememberConfig(profile.values[binding.key],binding.config,before.value,after.value);if(!patch)return;profile.values[binding.key]=patch;}
  else if(usable(after.value))profile.values[binding.key]=after.value;
  else return;
  store(profile);
 }catch(error){console.warn('Universal Workflow: personal profile write failed',error);}
}
export function rememberProfileAppearance(ui){
 try{const profile=load();profile.visual=visualState(ui);store(profile);}catch(error){console.warn('Universal Workflow: personal profile write failed',error);}
}
export function snapshotPersonalProfile(ui){
 const profile=load(),seen=new Set();
 for(const [w,slot] of slots(ui)){
  const st=resolveSlot(ui,w,slot),id=bindingKey(w,slot,st);
  if(id?.lightweight){const saved=st.p.node.properties.acf_generation?.lightweight;profile.values.lightweight={0:saved?.[0]===true,1:saved?.[1]===true};continue;}
  if(!id?.key||seen.has(id.key))continue;seen.add(id.key);
  if(id.config){const next=rememberConfig(profile.values[id.key],id.config,null,st.value);if(next)profile.values[id.key]=next;}
  else if(usable(st.value))profile.values[id.key]=st.value;
 }
 for(const [key,node] of bankTargets(allNodes())){
  const loras=readUserLoraBank(node),sliders=readSliderBank(node);
  profile.banks[key]={...(loras?{loras:loras.items}:{}),...(sliders?{sliders:sliders.items}:{})};
 }
 profile.visual=visualState(ui);store(profile);
}
export function restorePersonalProfile(ui){
 const nodes=allNodes(),anchor=nodes.find(node=>node.properties?.nd_ui_src?.tag==='k2module-mode');
 if(!anchor||restored.has(anchor))return;
 let profile;
 try{profile=load();}catch{return;}
 restored.add(anchor);
 if(!Object.keys(profile.values).length&&!Object.keys(profile.banks).length&&!profile.visual)return;
 const seen=new Set(),bindings=slots(ui);
 function pass(configs){
  for(const [w,slot] of bindings){
   const read=()=>resolveSlot(ui,w,slot),state=read(),id=bindingKey(w,slot,state);
   if(!id?.key||Boolean(id.config)!==configs||seen.has(id.key))continue;
   const value=profile.values[id.key];seen.add(id.key);
   try{
    if(configs&&record(value))applyConfig(read,id.config,value);
    if(!configs&&usable(value)&&!equal(value,state.value))writeSlot(state,value);
   }catch(error){console.warn('Universal Workflow: personal setting was skipped',id.key,error);}
  }
 }
 pass(false);pass(true);
 const lightweight=profile.values.lightweight,generation=anchor.properties.acf_generation;
 if(generation&&record(lightweight))generation.lightweight=[0,1].map(i=>typeof lightweight[i]==='boolean'?lightweight[i]:generation.lightweight?.[i]===true);
 for(const [key,node] of bankTargets(nodes))for(const kind of ['loras','sliders']){
  try{applyBank(node,profile.banks[key]?.[kind],kind);}catch(error){console.warn('Universal Workflow: personal bank was skipped',key,kind,error);}
 }
 if(profile.visual){
  if(typeof profile.visual.profile==='string')applyAppearanceProfile(ui,profile.visual.profile);
  if(record(profile.visual.controls)){const {accentA,accentB,...controls}=profile.visual.controls;applyAppearanceControls(ui,controls);}
  if(['off','soft','bright'].includes(profile.visual.glow))for(const w of ui.widgets.filter(w=>w.type==='factorytaskbar_v0215')){w.props??={};w.props.glow=profile.visual.glow;}
 }
}
