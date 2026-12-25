import {queueEditAutoMask} from '../factory_edit_automask.js';
import {modeFileSlots,mountModePresence,modeLabel} from './factory_mode_presence.js';
import {openEditMask} from './factory_edit_mask.js';
// SPDX-License-Identifier: AGPL-3.0-only
// Universal Workflow additions by gikipil, 2026-11-14.
import {MINIMAX_EDIT_LIMITS} from '../factory_edit_minimax.js';
import {factoryvidrefs_v0180} from './factory_video.js';
import {factorysize_v0213} from './factory_size_v0213.js';
import {fitFactoryContent} from './factory_content_height.js';
import {el} from './util.js';
import {factoryphoto_v060} from './factory_background.js';
import {generate} from './run.js';
import {dropdown} from './choice.js';
import {toggle} from './inputs.js';
import {factoryprogress_v037} from './factory_progress.js';
import {factoryDialog,gearIcon} from './factory_dialog.js';
import {queueEdit,editProgress,hasEditImage,EMPTY_EDIT_IMAGE} from '../factory_edit_run.js';
import {EDIT_PRESETS,editPresetText} from '../factory_edit_presets.js';
import {KREA_REFERENCE_FIELDS} from '../factory_edit_params.js';
export const factoryeditphoto_v070={...factoryphoto_v060,type:'factoryeditphoto_v070',slots:[...factoryphoto_v060.slots,{id:'config',accepts:['STRING'],required:false},{id:'media',accepts:['STRING'],required:false}],mount(ctx){
 const miniBody=el('div');let mini=null;miniBody.style.width='100%';
 const frame=ctx.body.parentElement,label=frame?.querySelector('.ndk-label');
 const frameStyles=['background','boxShadow','padding'];
 const savedFrameStyles=frameStyles.map(key=>frame?.style[key]||'');
 const savedLabelDisplay=label?.style.display||'';
 function setMiniFrame(enabled){
  if(frame)frameStyles.forEach((key,i)=>{frame.style[key]=enabled?(key==='padding'?'0':'none'):savedFrameStyles[i];});
  if(label)label.style.display=enabled?'none':savedLabelDisplay;
 }
 const wrap=el('div'),imageBody=el('div'),tools=el('div'),clear=el('button','ndk-chip','× Очистить');Object.assign(wrap.style,{display:'flex',flexDirection:'column',width:'100%',height:'100%',minHeight:'0',gap:'8px'});Object.assign(imageBody.style,{display:'flex',flexDirection:'column',flex:'1 1 auto',minHeight:'0'});Object.assign(tools.style,{display:'flex',justifyContent:'flex-end',flex:'0 0 32px'});clear.type='button';clear.setAttribute('aria-label','Очистить дополнительный референс');Object.assign(clear.style,{position:'static',height:'32px',padding:'0 12px',background:'#28333d',color:'#f2d9e4',border:'1px solid #7d596b',borderRadius:'8px',font:'inherit',fontSize:'12px',alignItems:'center',justifyContent:'center'});tools.append(clear);wrap.append(imageBody,tools);ctx.body.append(wrap,miniBody);const inst=factoryphoto_v060.mount({...ctx,body:imageBody,replacePhoto:true,overwriteImage:false});
 clear.addEventListener('click',e=>{e.stopPropagation();inst.cancelUpload();ctx.set('image',EMPTY_EDIT_IMAGE);show();});
 function show(){
  const useMini=ctx.info('config').bound&&JSON.parse(ctx.get('config')||'{}').backend==='minimax';
  wrap.style.display=useMini?'none':'flex';miniBody.style.display=useMini?'block':'none';
  if(useMini){
   if(!mini){setMiniFrame(true);mini=factoryvidrefs_v0180.mount({...ctx,body:miniBody,referenceLimits:MINIMAX_EDIT_LIMITS});}
   mini.update?.();
   return;
  }
  if(mini){mini.destroy?.();mini=null;miniBody.replaceChildren();setMiniFrame(false);ctx.setContentHeight?.(216);}
  inst.update?.();const present=hasEditImage(ctx.get('image'));clear.hidden=!present;clear.style.display=present?'inline-flex':'none';tools.style.display=present?'flex':'none';
 }
 show();return{update:show,destroy(){mini?.destroy?.();setMiniFrame(false);inst.destroy?.();}};
}};
export const factoryeditmain_v071={...factoryphoto_v060,type:'factoryeditmain_v071',slots:[...factoryphoto_v060.slots,...modeFileSlots('automask'),{id:'config',accepts:['STRING'],required:true}],mount(ctx){
 const wrap=el('div'),imageBody=el('div'),tools=el('div'),switchBody=el('div'),draw=el('button','ndk-chip');let dialog=null,lastPhoto=ctx.get('image');Object.assign(wrap.style,{display:'flex',flexDirection:'column',width:'100%',height:'100%',minHeight:'0',gap:'8px'});Object.assign(imageBody.style,{display:'flex',flexDirection:'column',flex:'1 1 auto',minHeight:'0'});Object.assign(tools.style,{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)',gap:'8px',alignItems:'center',flex:'0 0 40px'});Object.assign(draw.style,{height:'40px',width:'100%',padding:'0 8px',color:'#eed1ff',background:'#302739',border:'1px solid #8e69a2',borderRadius:'9px',font:'inherit',fontSize:'13px'});draw.type='button';draw.setAttribute('aria-label','Нарисовать маску основного кадра');tools.append(switchBody,draw);wrap.append(imageBody,tools);ctx.body.append(wrap);
 const read=()=>JSON.parse(ctx.get('config')),write=patch=>ctx.set('config',JSON.stringify({...read(),...patch})),reset=()=>write({maskEnabled:false,maskFile:EMPTY_EDIT_IMAGE,maskFor:''});
 const photo=factoryphoto_v060.mount({...ctx,body:imageBody,replacePhoto:true,overwriteImage:false}),control=toggle.mount({...ctx,body:switchBody,w:{...ctx.w,props:{label:''}},get:()=>read().maskEnabled,set:(_,v)=>write({maskEnabled:v}),prop:k=>k==='text'?'По маске':k==='description'?'':ctx.prop(k)});
 draw.addEventListener('click',()=>{const file=ctx.get('image');if(!hasEditImage(file))return;dialog?.close();dialog=openEditMask(ctx,{autoOptions:{target:read().samTarget,threshold:read().samThreshold,iterations:read().samIterations},onAutoMask:read().hasAutoMask?async(options,control)=>{write({samTarget:options.target,samThreshold:options.threshold,samIterations:options.iterations});const st=ctx.info('config');return queueEditAutoMask(st.p?.node||st.node,options,control);}:null,imageFile:file,maskFile:read().maskFor===file?read().maskFile:EMPTY_EDIT_IMAGE,onSave:name=>{if(ctx.get('image')!==file)throw Error('Исходник изменился. Нарисуй маску на новом фото.');write({maskFile:name,maskFor:file,maskEnabled:true});show();},onClear:()=>{reset();show();}});});
 function show(){const file=ctx.get('image');if(file!==lastPhoto){lastPhoto=file;reset();dialog?.close();}if(read().maskFor&&read().maskFor!==file)reset();photo.update?.();tools.style.display=read().backend==='minimax'?'none':'grid';control.update?.();draw.disabled=!hasEditImage(file);const ready=read().maskFor===file&&hasEditImage(read().maskFile);draw.textContent=ready?'🖌️ Маска ✓':'🖌️ Маска';draw.title=ready?'Изменить, заменить автомаской или удалить маску':'Нарисовать область или выделить её через SAM 3.1';}show();return{update:show,destroy(){photo.destroy?.();control.destroy?.();dialog?.close();}};
}};
export const factoryeditprog_v070={...factoryprogress_v037,type:'factoryeditprog_v070',mount:ctx=>factoryprogress_v037.mount({...ctx,progress:editProgress})};
export const factoryeditrun_v070={...generate,type:'factoryeditrun_v070',slots:[{id:'config',accepts:['STRING'],required:true}],mount(ctx){let dialog,alive=true;const inst=generate.mount({...ctx,queue:async batch=>{const st=ctx.info('config');try{await queueEdit(st.p?.node||st.node,batch);}catch(e){if(!alive)return;dialog?.close();dialog=factoryDialog(ctx,{title:'Редактирование',width:520});dialog.body.append(el('p','',e.message||String(e)));}}});return{...inst,destroy(){alive=false;inst.destroy?.();dialog?.close();}};}};
export const factoryeditpreset_v070={type:'factoryeditpreset_v070',label:'Готовые инструкции',group:'Inputs',noLabel:true,fill:true,live:true,slots:[{id:'value',accepts:['STRING'],required:true},{id:'reference',accepts:['COMBO'],required:true},{id:'config',accepts:['STRING'],required:false},{id:'media',accepts:['STRING'],required:false}],size:{w:1152,h:52,minW:400,minH:52},props:[],mount(ctx){
 const row=el('div'),label=el('strong','','💡 Готовые инструкции'),select=el('select','ndk-input'),apply=el('button','ndk-chip','Вставить в промт');select.setAttribute('aria-label','Готовая инструкция редактирования');apply.type='button';Object.assign(row.style,{display:'flex',gap:'12px',alignItems:'center',width:'100%',minWidth:'0'});Object.assign(label.style,{fontSize:'14px',color:'#c8e9d8',whiteSpace:'nowrap'});Object.assign(select.style,{flex:'1 1 auto',minWidth:'120px',height:'40px',padding:'0 12px',background:'#202a2e',color:'#e8eaf0',border:'1px solid #3d726c',borderRadius:'10px',colorScheme:'dark',font:'inherit'});Object.assign(apply.style,{height:'40px',whiteSpace:'nowrap',padding:'0 16px',color:'#b6f9d6',borderColor:'#3d726c'});
 for(const p of EDIT_PRESETS){const o=el('option','',p.title);o.value=p.id;o.style.background='#20252d';o.style.color='#e8eaf0';select.append(o);}select.addEventListener('keydown',e=>e.stopPropagation());apply.addEventListener('click',()=>{
  const mini=ctx.info('config').bound&&JSON.parse(ctx.get('config')||'{}').backend==='minimax';
  const hasSecond=mini?JSON.parse(ctx.get('media')||'{}').picture?.some(item=>item.enabled!==false&&hasEditImage(item.file)):hasEditImage(ctx.get('reference'));
  ctx.set('value',editPresetText(select.value,hasSecond));
 });row.append(label,select,apply);ctx.body.append(row);return{};
}};
export const factoryedit_v070={type:'factoryedit_v070',label:'Редактирование',group:'Inputs',noLabel:true,fill:true,live:true,slots:[{id:'config',accepts:['STRING'],required:true},{id:'sampler',accepts:['COMBO'],required:true},{id:'scheduler',accepts:['COMBO'],required:true},...modeFileSlots('edit')],size:{w:336,h:168,minW:270,minH:168},props:[],mount(ctx){
 const root=el('section'),row=el('div'),cropBody=el('div'),name=el('strong'),gear=el('button','ndk-chip'),hint=el('small','','Сохраняются пропорции основного кадра. Дополнительный референс можно оставить пустым.'),error=el('small');let dialog,instances=[],negativeBox=null;
 Object.assign(root.style,{width:'100%',height:'100%',boxSizing:'border-box',padding:'12px',display:'flex',flexDirection:'column',gap:'12px',border:'1px solid #3d726c',borderRadius:'12px',background:'linear-gradient(150deg,#192b2a,#191e28)'});Object.assign(row.style,{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'12px'});name.style.color='#78e4cd';Object.assign(gear.style,{width:'40px',height:'40px',padding:'0',display:'grid',placeItems:'center',flex:'0 0 40px'});gear.type='button';gear.setAttribute('aria-label','Настройки редактирования');gear.append(gearIcon());hint.style.cssText='font-size:12px;line-height:18px;color:#a4bcb9';error.style.color='#ffa7b9';error.hidden=true;const previous=el('button','ndk-chip','‹'),next=el('button','ndk-chip','›');for(const b of [previous,next]){b.type='button';b.setAttribute('aria-label',b===previous?'Предыдущий способ редактирования':'Следующий способ редактирования');b.style.cssText='height:36px;width:32px;flex:0 0 32px;padding:0;font-size:24px';}name.style.cssText='flex:1;text-align:center;color:#78e4cd;font-size:14px';row.style.gap='8px';if(ctx.prop('fixedBackend'))previous.style.display=next.style.display='none';row.append(previous,name,next,gear);root.append(row,cropBody,hint,error);ctx.body.append(root);ctx.body.style.justifyContent='flex-start';if(ctx.body.parentElement)ctx.body.parentElement.style.padding='0';
 const minHeight=Number(ctx.prop('flowBaseH'));
 const contentHeight=minHeight>0?fitFactoryContent(ctx,root,{min:minHeight}):null;
 if(contentHeight)root.style.height='auto';
 const labelText=modeLabel(name),presence=mountModePresence(ctx,name,'edit');
 const read=()=>JSON.parse(ctx.get('config')),write=(k,x)=>{try{const v=read();v[k]=x;ctx.set('config',JSON.stringify(v));if(JSON.stringify(read()[k])!==JSON.stringify(x))throw Error('Изменение не сохранилось. Проверь значение.');if(negativeBox)negativeBox.style.display=Number(read().cfg)>1?'grid':'none';error.hidden=true;}catch(e){error.hidden=false;error.textContent=e.message;}};
 const cropControl=toggle.mount({...ctx,body:cropBody,w:{...ctx.w,props:{label:''}},get:()=>read().cropEnabled,set:(_,v)=>{write('cropEnabled',v);show();},prop:k=>k==='text'?'✂️ Крупный план по маске':k==='description'?'':ctx.prop(k)});
 const backendNames={krea:'Krea Edit V2',qwen21:'Qwen 2.1',minimax:'MiniMax H3 Edit',qwen:'Qwen Edit 2511'};
 const sizePanel=el('div'),sizeMode=el('select','ndk-input'),sizeBody=el('div');
 const miniSize=el('div'),miniSizeModes=el('div'),sizeButtons=new Map();
 const sizeTitle=el('strong','',ctx.tr('Размер результата'));
 sizePanel.style.cssText='display:grid;gap:8px;width:100%';
 miniSize.style.cssText='display:grid;gap:6px;min-width:0';
 miniSizeModes.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px';
 sizeTitle.style.color='var(--ndk-ptitle,var(--ndk-text))';
 miniSizeModes.setAttribute('role','group');
 miniSizeModes.setAttribute('aria-label',ctx.tr('Размер результата'));
 sizeMode.style.cssText='min-height:36px;width:100%;padding:0 10px;color:var(--ndk-text);background:var(--ndk-field,#20252d);border:1px solid var(--ndk-border);border-radius:8px;color-scheme:dark';
 sizeMode.setAttribute('aria-label',ctx.tr('Размер результата'));
 const selectSizeMode=mode=>{write('outputSize',{...read().outputSize,mode});show();};
 for(const [value,text] of [['reference','Размер из основного фото'],['manual','Ручной размер']]){
  const option=el('option','',ctx.tr(text));option.value=value;sizeMode.append(option);
  const button=el('button','ndk-chip',ctx.tr(text));button.type='button';
  button.style.cssText='min-width:0;min-height:40px;padding:4px 8px;white-space:normal;line-height:1.2';
  button.addEventListener('click',()=>selectSizeMode(value));miniSizeModes.append(button);sizeButtons.set(value,button);
 }
 miniSize.append(sizeTitle,miniSizeModes);
 sizeMode.addEventListener('change',()=>selectSizeMode(sizeMode.value));
 const applySize=(width,height)=>{write('outputSize',{...read().outputSize,width,height});show();};
 const sizeControl=read().outputSize?factorysize_v0213.mount({...ctx,body:sizeBody,
  get:key=>read().outputSize[key],
  set:(key,value)=>{const next={...read().outputSize,[key]:value};applySize(next.width,next.height);},
  setSize:applySize,sizeOptions:{multiple:32,min:64,max:4096}}):null;
 if(sizeControl){sizePanel.append(miniSize,sizeMode,sizeBody);root.insertBefore(sizePanel,error);}
 const show=()=>{
  const v=read(),mini=v.backend==='minimax';
  cropBody.style.display=v.hasCrop&&!mini?'block':'none';
  if(!v.hasCrop&&ctx.prop('hint'))hint.textContent=ctx.prop('hint');
  if(v.hasCrop)hint.textContent=mini?ctx.tr('MiniMax H3 принимает основной кадр и до восьми дополнительных фото.'):v.cropEnabled?'Область с контекстом → возврат в исходный кадр. Нужна сохранённая маска.':'Дополнительный референс необязателен. Крупный план требует маску.';
  cropControl.update?.();
  if(sizeControl){
   miniSize.style.display=mini?'grid':'none';sizeMode.style.display=mini?'none':'';
   sizeMode.value=v.outputSize.mode;
   for(const [mode,button] of sizeButtons){
    const active=v.outputSize.mode===mode;
    button.classList.toggle('on',active);button.setAttribute('aria-pressed',String(active));
   }
   sizeBody.hidden=v.outputSize.mode!=='manual';sizeControl.update?.();
  }
  labelText.textContent=backendNames[v.backend];labelText.title=labelText.textContent;
  presence.update();gear.setAttribute('aria-label','Настройки '+labelText.textContent);
  contentHeight?.update();
 };
 for(const b of [previous,next])b.addEventListener('click',()=>{
  const v=read(),modes=v.hasMiniMax?['krea','qwen21','minimax']:['qwen','krea',...(v.hasQwen21?['qwen21']:[])];
  const index=modes.indexOf(v.backend);write('backend',modes[(index+(b===previous?-1:1)+modes.length)%modes.length]);show();
 });
 show();
 gear.addEventListener('click',()=>{const krea=read().backend==='krea',q21=read().backend==='qwen21',mini=read().backend==='minimax';dialog?.close();negativeBox=null;instances=[];dialog=factoryDialog(ctx,{title:'Настройки · '+backendNames[read().backend],width:600,onClose:()=>{for(const i of instances)i.destroy?.();instances=[];dialog=null;}});Object.assign(dialog.body.style,{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:'14px'});
  if(krea){const box=el('label'),select=el('select','ndk-input');box.style.cssText='display:grid;gap:6px;grid-column:1 / -1';select.style.cssText='height:42px;background:#20252d;color:#e8eaf0;border:1px solid #39635b;border-radius:9px;padding:0 10px;font:inherit;color-scheme:dark';for(const[value,label]of [['general','General Edit V2 · обычное редактирование'],['identity','Identity Edit V2 · перенос внешности']]){const o=el('option','',label);o.value=value;o.style.background='#20252d';o.style.color='#e8eaf0';select.append(o);}select.value=read().adapter;select.addEventListener('change',()=>write('adapter',select.value));box.append(el('small','','Адаптер редактирования'),select);dialog.body.append(box);}
  if(mini&&typeof read().solAttention==='boolean'){
   const solBody=el('div');solBody.style.gridColumn='1 / -1';dialog.body.append(solBody);
   instances.push(toggle.mount({...ctx,body:solBody,get:()=>read().solAttention,
    set:(_,enabled)=>write('solAttention',enabled),
    prop:key=>key==='text'?'Sol-Attention':key==='description'?'':ctx.prop(key)}));
  }
  const miniFields=[['steps','Шаги первого прохода',1,1000,1],['finishSteps','Шаги финального расписания',1,1000,1],['extraSteps','Финальные шаги',1,1000,1],['sourceFidelity','Сохранение исходного кадра',0,1,.05]];
  const kreaFields=krea?KREA_REFERENCE_FIELDS.filter(({key})=>Number.isFinite(read()[key])).map(({key,label,min,max,step})=>[key,label,min,max,step]):[];
  for(const[k,label,min,max,step]of(mini?miniFields:[['longest','Длинная сторона кадра',256,4096,16],['refLongest','Длинная сторона референса',256,4096,16],['steps','Шаги',1,1000,1],['cfg','CFG',0,30,.1],['denoise','Denoise',0,1,.05],['shift','Shift',0,100,.1],['maskBlur','Мягкость края маски',0,64,1],...kreaFields])){if((sizeControl&&k==='longest')||krea&&k==='cfg'||q21&&k==='shift'||ctx.prop('fixedBackend')&&['refLongest','maskBlur'].includes(k))continue;const box=el('label'),input=el('input','ndk-input');box.style.cssText='display:grid;gap:6px;min-width:0';input.type='number';input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(read()[k]);input.setAttribute('aria-label',ctx.tr(label));input.style.cssText='width:100%;box-sizing:border-box;min-width:0;height:42px;padding:0 10px;background:#20252d;border:1px solid #39635b;border-radius:9px;color:#e8eaf0;font:inherit';input.addEventListener('keydown',e=>e.stopPropagation());input.addEventListener('change',()=>{if(input.value.trim()===''){input.value=String(read()[k]);return;}write(k,Number(input.value));input.value=String(read()[k]);});box.append(el('small','',ctx.tr(label)),input);dialog.body.append(box);}
  if(read().hasCrop&&!mini){const title=el('strong','','✂️ Крупный план · рабочая область');title.style.cssText='grid-column:1 / -1;color:#dfb8f5;margin-top:4px';dialog.body.append(title);for(const[k,label,min,max,step]of[['cropWidth','Ширина области, px',256,4096,32],['cropHeight','Высота области, px',256,4096,32],['cropContext','Контекст вокруг маски',1,8,.1]]){const box=el('label'),input=el('input','ndk-input');box.style.cssText='display:grid;gap:6px;min-width:0';input.type='number';input.value=String(read()[k]);input.min=String(min);input.max=String(max);input.step=String(step);input.setAttribute('aria-label',label);input.style.cssText='width:100%;min-width:0;box-sizing:border-box;height:42px;padding:0 10px;background:#20252d;border:1px solid #79628f;border-radius:9px;color:#e8eaf0;font:inherit';input.addEventListener('keydown',e=>e.stopPropagation());input.addEventListener('change',()=>{if(input.value.trim())write(k,Number(input.value));input.value=String(read()[k]);});box.append(el('small','',label),input);dialog.body.append(box);}const note=el('small','','Размер относится только к вырезанному участку. После вставки сохраняется размер исходного кадра. Контекст 1.5 — стартовое значение; больше — шире окружение.');note.style.cssText='grid-column:1 / -1;color:#bba9c8;font-size:12px;line-height:1.5';dialog.body.append(note);}
  for(const[key,label]of[['sampler','Сэмплер'],['scheduler','Шедулер']]){const box=el('div'),body=el('div');box.style.cssText='display:grid;gap:6px;min-width:0';box.append(el('small','',label),body);dialog.body.append(box);instances.push(dropdown.mount({...ctx,body,get:()=>read()[key],set:(_,v)=>write(key,v),info:()=>ctx.info(key),prop:k=>k==='placeholder'?label:ctx.prop(k)}));}
  if(q21){
   for(const[key,label,values]of [['cacheDevice','Кэш · устройство',['auto','gpu','cpu','off']],['cacheDtype','Кэш · точность',['default','int8','int4']]]){const box=el('label'),input=el('select','ndk-input');box.style.cssText='display:grid;gap:6px';input.style.cssText='height:42px;background:#20252d;color:#e8eaf0;border:1px solid #39635b;border-radius:9px;padding:0 10px;color-scheme:dark;font:inherit';input.setAttribute('aria-label',label);for(const value of values){const o=el('option','',value);o.value=value;o.style.background='#20252d';o.style.color='#e8eaf0';input.append(o);}input.value=read()[key];input.addEventListener('change',()=>write(key,input.value));box.append(el('small','',label),input);dialog.body.append(box);}
   negativeBox=el('label');negativeBox.style.cssText='grid-column:1 / -1;display:grid;gap:6px';negativeBox.style.display=Number(read().cfg)>1?'grid':'none';const input=el('textarea','ndk-input');input.value=read().negative;input.setAttribute('aria-label','Негативный промт Qwen 2.1');input.style.cssText='min-height:96px;resize:vertical;background:#302126;color:#f2dce2;border:1px solid #8c5262;border-radius:9px;padding:10px;font:inherit;box-sizing:border-box;width:100%';input.addEventListener('keydown',e=>e.stopPropagation());input.addEventListener('change',()=>write('negative',input.value));negativeBox.append(el('small','','Негативный промт · CFG > 1'),input);dialog.body.append(negativeBox);
  }
  if(!mini&&!krea&&!q21&&!ctx.prop('fixedBackend')){const double=el('div');double.style.gridColumn='1 / -1';dialog.body.append(double);instances.push(toggle.mount({...ctx,body:double,get:()=>read().double,set:(_,v)=>write('double',v),prop:k=>k==='text'?'Double Ref · повторная подача референсов':k==='description'?'Double Ref · медленнее, эффект зависит от задачи':ctx.prop(k)}));}const note=el('small','',mini?ctx.tr('Указывай дополнительные фото как <Picture 2>, <Picture 3> и далее.'):ctx.prop('fixedBackend')?'Новые поля генерируются по маске одним проходом. Начни без дополнительных LoRA: 20 шагов, CFG 2.5, denoise 1. Размер исходной сцены не меняется.':q21?'Базовая Qwen 2.1: начальные 25 шагов; Turbo-модель — 8 шагов. Размеры округляются до 32. В промте можно ссылаться на <image1> и <image2>.':krea?'General — изменение кадра по инструкции; Identity — перенос внешности. Turbo: CFG 1, стартовые 8 шагов. Редактируй до финального апскейла.':'Редактируй до апскейла. 1920 — стартовый размер; на 4096 возможны искажения. Одежду сначала пробуй менять без LoRA.');note.style.cssText='grid-column:1 / -1;color:#a4adbf;line-height:1.5';dialog.body.append(note);
 });return{update:show,resize:()=>contentHeight?.update(),destroy(){contentHeight?.destroy();sizeControl?.destroy?.();presence.destroy();dialog?.close();}};
}};
