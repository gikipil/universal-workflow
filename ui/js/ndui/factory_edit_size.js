// SPDX-License-Identifier: AGPL-3.0-only
// Universal Workflow additions by gikipil.
import {fileUrl,refFromName} from './media/io.js';

export const EDIT_SIZE_DEFAULT={mode:'reference',width:1024,height:1536};
export function editSize(settings){
    return {...EDIT_SIZE_DEFAULT,...settings.outputSize};
}
export function normalizeEditSize(size){
    if(!size||!['reference','manual'].includes(size.mode)||
        ![size.width,size.height].every(side=>Number.isInteger(side)&&side>=64&&side<=4096&&side%32===0)){
        throw Error('Размер кадра должен быть кратен 32 (64–4096 px).');
    }
    return {mode:size.mode,width:size.width,height:size.height};
}
export function measureEditSource(file){
    return new Promise((resolve,reject)=>{
        const image=new Image();
        const finish=(size)=>{
            clearTimeout(timer);
            image.onload=image.onerror=null;
            image.removeAttribute('src');
            if(size)resolve(size);
            else reject(Error('Не удалось прочитать размер основного фото.'));
        };
        const timer=setTimeout(()=>finish(null),20000);
        image.onload=()=>finish({width:image.naturalWidth,height:image.naturalHeight});
        image.onerror=()=>finish(null);
        image.src=fileUrl(refFromName(file))+'&editSize='+Date.now();
    });
}
export function editWorkingDimensions(size,multiple){
    const round=side=>Math.max(multiple,Math.round(side/multiple)*multiple);
    return {width:round(size.width),height:round(size.height)};
}

export function editSizeNodes(output){
    let next=Math.max(0,...Object.keys(output).map(Number).filter(Number.isFinite));
    const add=(class_type,inputs)=>{
        const id=String(++next);
        output[id]={class_type,inputs};
        return [id,0];
    };
    const resize=(image,size,crop='center')=>add('ImageScale',{image,upscale_method:'lanczos',width:size.width,height:size.height,crop});
    function fitInputs(scale,size,withMask){
        scale.image=resize(scale.image,size);
        if(withMask&&scale.mask){
            const mask=add('MaskToImage',{mask:scale.mask});
            scale.mask=add('ImageToMask',{image:resize(mask,size),channel:'red'});
        }
        Object.assign(scale,{aspect_ratio:'original',scale_to_longest_side:false});
    }
    return {resize,fitInputs};
}
