// SPDX-License-Identifier: AGPL-3.0-only
// Universal Workflow additions by gikipil.
import {normalizeVideoReferences} from './video_reference_state.js';

export const MINIMAX_EDIT_LIMITS={picture:8};
export function miniMaxEditReferences(settings){
    return normalizeVideoReferences(settings.miniMaxReferences,MINIMAX_EDIT_LIMITS);
}

export function prepareMiniMaxEdit(output,s,size){
    const h=s.minimax,prepare=output[h.prepare].inputs;
    const files=miniMaxEditReferences(s).picture.filter(item=>item.enabled!==false&&item.file.trim());
    Object.assign(prepare,{width:size.width,height:size.height});
    for(const [index,id] of h.references.entries()){
        const key='reference_image_'+(index+2);
        if(index<files.length){
            output[id].inputs.image=files[index].file;
            prepare[key]=[String(id),0];
        }else delete prepare[key];
    }
}
