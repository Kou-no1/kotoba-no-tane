"use strict";
(function(root,factory){let v=factory(typeof module==="object"&&module.exports?require("./kotoba-play-data.js"):root.KotobaPlayData);if(typeof module==="object"&&module.exports)module.exports=v;else root.KotobaSoundChain=v;})(typeof globalThis!=="undefined"?globalThis:this,function(D){
 const words=D.items.map(i=>({id:i.id,name:i.name,image:i.image,sounds:i.morae.map(m=>m.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)))}));
 const lookup=new Map(words.map(i=>[i.id,i]));const first=i=>i.sounds[0],last=i=>i.sounds.at(-1);
 const pairs=words.flatMap(a=>["ん","っ","ー"].includes(last(a))?[]:words.filter(b=>b.id!==a.id&&first(b)===last(a)).map(b=>({from:a.id,to:b.id,sound:last(a)})));
 const starters=words.filter(a=>words.some(b=>a.id!==b.id&&first(a)===first(b)));
 function shuffle(xs,n){let a=n>>>0||1,out=xs.slice();for(let i=out.length-1;i>0;i--){a=(Math.imul(a,1664525)+1013904223)>>>0;let j=a%(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
 function make(mode,seed){
 if(!["chain","first"].includes(mode)||!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error("bad parameters");
 let p=mode==="chain"?pairs[seed%pairs.length]:starters[seed%starters.length],source=mode==="chain"?lookup.get(p.from):p,sound=mode==="chain"?p.sound:first(source);
 let yes=words.filter(w=>w.id!==source.id&&first(w)===sound),no=words.filter(w=>w.id!==source.id&&first(w)!==sound);
 let candidates=shuffle([...shuffle(yes,seed+17).slice(0,2),...shuffle(no,seed+41).slice(0,3)],seed+29);
 if(!candidates.some(w=>first(w)===sound)||!candidates.some(w=>first(w)!==sound))throw Error("invalid pool");
 let q={mode,seed,sourceId:source.id,sound,candidateIds:candidates.map(w=>w.id),answerIds:candidates.filter(w=>first(w)===sound).map(w=>w.id)};
 return Object.freeze(q);
 }
 function check(q,id){if(!q||typeof q!=="object")throw Error("invalid task");let expected=make(q.mode,q.seed);if(JSON.stringify(expected)!==JSON.stringify(q))throw Error("modified task");return expected.answerIds.includes(id);}
 return Object.freeze({words,pairs,starters,first,last,make,check,get:id=>lookup.get(id)||null});
});