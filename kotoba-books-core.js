"use strict";
(function(root,factory){const c=typeof module==="object"&&module.exports;const v=factory(c?require("./kotoba-books-data.js"):root.KotobaBookData,c?require("./kotoba-book-offers.js"):root.KotobaBookOffers);if(c)module.exports=v;else root.KotobaBooks=v;})(typeof globalThis!=="undefined"?globalThis:this,function(D,DEFAULT){
 const ids=["reading","vocabulary","homophones"];
 const exact=(o,keys)=>o!==null&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join("|")===keys.slice().sort().join("|");
 const validText=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=240;
 const local=/^\.\/(?:kotoba-learning\.html\?area=(?:read|vocabulary)|kotoba-homophones\.html|kotoba-story-work\.html\?story=park|kotoba-reading-work\.html\?kind=reading&text=rainy|kotoba-vocabulary-work\.html\?kind=(?:map&text=water|opposite&text=opposite-1)|kotoba-homophone-work\.html\?kind=daily&text=bridge-chopsticks-edge&variant=[01])$/;
 function validateData(){
  if(!Array.isArray(D)||D.length!==3||D.some((d,i)=>d.id!==ids[i]||d.number!=="0"+(i+1)))throw Error("教材の 構成");
  for(const d of D){
   if(![d.title,d.lead,d.description,d.note].every(validText)||!Array.isArray(d.example)||d.example.length!==3||!d.example.every(validText)||!Number.isInteger(d.forms)||!Number.isInteger(d.pages)||d.trialPages!==8||!Array.isArray(d.works)||d.works.length!==2||![d.learning,...d.works].every(a=>validText(a.label)&&local.test(a.href)))throw Error("教材: "+d.id);
  }
  if(D.map(d=>d.forms).join(",")!=="20,13,64"||D.map(d=>d.pages).join(",")!=="44,30,135")throw Error("冊子数");
  return {books:3,forms:97,pages:209,trialPages:24,freeWorksheetLinks:6};
 }
 function secureUrl(s,host,pattern){
  if(typeof s!=="string"||s.length>512||s.trim()!==s||!/^[\x21-\x7e]+$/.test(s)||s.includes("\\")||s.includes("%"))return false;
  try{const u=new URL(s);return u.protocol==="https:"&&u.hostname===host&&u.host===host&&!u.username&&!u.password&&!u.search&&!u.hash&&pattern.test(u.pathname)&&u.href===s;}catch(_){return false;}
 }
 // An explicit allowlist, not a claim that any example path is already published.
 const trialUrl=s=>secureUrl(s,"manabitane.jp",/^\/downloads\/kotoba\/[a-z0-9][a-z0-9-]{0,90}\.pdf$/);
 const purchaseUrl=s=>secureUrl(s,"note.com",/^\/manabitane_jp\/n\/n[0-9a-f]{6,40}$/);
 function validateConfig(c){
  if(!exact(c,["schemaVersion","previewOnly","offers"])||c.schemaVersion!==1||typeof c.previewOnly!=="boolean"||!exact(c.offers,ids))return false;
  for(const id of ids){
   const o=c.offers[id];if(!exact(o,["trial","purchase"]))return false;
   if(c.previewOnly&&(o.trial!==null||o.purchase!==null))return false;
   if(o.trial!==null&&(!exact(o.trial,["approved","url","sha256"])||o.trial.approved!==true||!trialUrl(o.trial.url)||typeof o.trial.sha256!=="string"||!/^[a-f0-9]{64}$/.test(o.trial.sha256)))return false;
   if(o.purchase!==null&&(!exact(o.purchase,["approved","url","priceYen"])||o.purchase.approved!==true||!purchaseUrl(o.purchase.url)||!Number.isSafeInteger(o.purchase.priceYen)||o.purchase.priceYen<=0))return false;
  }
  return true;
 }
 function resolve(id,c=DEFAULT){
  if(!ids.includes(id))return null;
  const inactive={trial:null,purchase:null};
  if(!validateConfig(c)||c.previewOnly)return inactive;
  const o=c.offers[id];return {trial:o.trial?{url:o.trial.url,sha256:o.trial.sha256}:null,purchase:o.purchase?{url:o.purchase.url,priceYen:o.purchase.priceYen}:null};
 }
 validateData();
 return Object.freeze({validateData,validateConfig,resolve,catalogue:()=>D.slice()});
});
