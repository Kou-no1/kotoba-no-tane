"use strict";
// A local review ledger, not a release or sales authorization.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const {validateReview,summarize}=require("./visual-review-console.cjs");
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
function validateRecord(model,record){
 const exact=(o,keys)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join("|")===keys.slice().sort().join("|");
 if(!exact(record,["schemaVersion","sourceCommit","evidenceSha256","reviewOnly","decisions","visualReview"])||record.schemaVersion!==1||record.sourceCommit!==model.evidence.sourceCommit||record.evidenceSha256!==model.evidenceSha256||record.reviewOnly!==true||!Array.isArray(record.decisions))throw Error("確認記録の版が一致しません");
 const allowed=new Set(model.evidence.manualGates.filter(g=>g.id!=="book-review").map(g=>g.id)),seen=new Set(),decisions=[];
 for(const d of record.decisions){
  if(!exact(d,["id","status","reviewer","note"])||!allowed.has(d.id)||seen.has(d.id)||!["checked","fix"].includes(d.status)||typeof d.reviewer!=="string"||d.reviewer.length>100||!d.reviewer.trim()||typeof d.note!=="string"||d.note.length>2000||!d.note.trim())throw Error("確認者と根拠・修正事項を入力してください");
  seen.add(d.id);decisions.push({id:d.id,status:d.status,reviewer:d.reviewer.trim(),note:d.note.trim()});
 }
 let visualReview=null;
 if(record.visualReview!==null){
  const v=record.visualReview;if(!exact(v,["schemaVersion","sourceCommit","reviewOnly","decisions"]))throw Error("ページ校閲記録の形式が違います");
  visualReview={schemaVersion:1,sourceCommit:model.evidence.sourceCommit,reviewOnly:true,decisions:validateReview(model.visual,v)};
 }
 return {schemaVersion:1,sourceCommit:model.evidence.sourceCommit,evidenceSha256:model.evidenceSha256,reviewOnly:true,decisions,visualReview};
}
function reviewSummary(model,record){
 const r=validateRecord(model,record),page=summarize(model.visual,r.visualReview?.decisions||[]);
 const statuses=new Map(r.decisions.map(d=>[d.id,d.status]));
 statuses.set("book-review",page.fix?"fix":page.pending?"pending":"checked");
 const groups={};
 for(const scope of ["app","books","app and books"]){
  const gates=model.evidence.manualGates.filter(g=>g.scope===scope),values=gates.map(g=>statuses.get(g.id)||"pending");
  groups[scope]={total:gates.length,checked:values.filter(s=>s==="checked").length,fix:values.filter(s=>s==="fix").length,pending:values.filter(s=>s==="pending").length};
 }
 return {groups,page,statuses:Object.fromEntries(model.evidence.manualGates.map(g=>[g.id,statuses.get(g.id)||"pending"])),appPublication:"not-approved",salesPublication:"not-approved"};
}
function browser(){
 const M=JSON.parse(document.getElementById("model").textContent),$=id=>document.getElementById(id);
 const blank=()=>({schemaVersion:1,sourceCommit:M.evidence.sourceCommit,evidenceSha256:M.evidenceSha256,reviewOnly:true,decisions:[],visualReview:null});
 let record=blank();const fields=new Map();
 const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const labels={pending:"未確認",checked:"確認記録あり",fix:"修正必要"},scopeLabels={app:"アプリ",books:"冊子・体験版","app and books":"共通"};
 const msg=s=>{$("message").textContent=s;};
 function render(syncFields=true){
  const summary=reviewSummary(M,record),map=new Map(record.decisions.map(d=>[d.id,d]));
  for(const g of M.evidence.manualGates){
   const f=fields.get(g.id);f.status.textContent=labels[summary.statuses[g.id]];
   if(g.id==="book-review")continue;
   if(syncFields){const d=map.get(g.id);f.reviewer.value=d?.reviewer||"";f.note.value=d?.note||"";f.message.textContent="";}
  }
  $("groupCounts").replaceChildren(...Object.entries(summary.groups).map(([k,v])=>node("p",scopeLabels[k]+"："+v.checked+"/"+v.total+" 確認記録あり、"+v.fix+" 修正必要、"+v.pending+" 未確認")));
  const p=summary.page;$("pageCounts").textContent="全"+p.total+"ページ／確認済み "+p.checked+"／修正必要 "+p.fix+"／未確認 "+p.pending;
  $("clearPages").disabled=record.visualReview===null;
 }
 function commitDecision(g,status){
  const f=fields.get(g.id),decisions=record.decisions.filter(d=>d.id!==g.id);
  if(status!=="pending")decisions.push({id:g.id,status,reviewer:f.reviewer.value,note:f.note.value});
  try{record=validateRecord(M,{...record,decisions});if(status==="pending"){f.reviewer.value="";f.note.value="";}render(false);f.message.textContent="記録を更新しました。JSONを書き出して保管してください。";}catch(e){f.message.textContent=e.message;}
 }
 for(const g of M.evidence.manualGates){
  const card=node("section");card.dataset.gate=g.id;const h=node("h3",scopeLabels[g.scope]+"｜"+g.description);card.append(h);
  const status=node("p");status.className="gate-status";card.append(status);
  if(g.id==="book-review"){
   card.append(node("p","全ページ校閲画面から書き出したJSONを下の欄で読み込むと、この項目の記録を集計します。ここで手動の確認済みにはできません。"));
   fields.set(g.id,{status});$("gates").append(card);continue;
  }
  const reviewer=document.createElement("input");reviewer.id="reviewer-"+g.id;reviewer.maxLength=100;
  const note=document.createElement("textarea");note.id="note-"+g.id;note.maxLength=2000;
  const l1=node("label","確認者");l1.htmlFor=reviewer.id;const l2=node("label","確認した根拠・結果、または修正事項");l2.htmlFor=note.id;
  card.append(l1,reviewer,l2,note);
  const row=node("div");row.className="actions";for(const [value,label] of [["checked","確認記録を残す"],["fix","修正必要"],["pending","未確認に戻す"]]){
   const b=node("button",label);b.type="button";b.dataset.action=value;b.addEventListener("click",()=>commitDecision(g,value));row.append(b);
  }const message=node("p","");message.setAttribute("role","status");message.className="gate-message";card.append(row,message);fields.set(g.id,{status,reviewer,note,message});$("gates").append(card);
 }
 async function readFile(input,kind){
  const f=input.files[0];if(!f)return;try{
   if(f.size>2*1024*1024)throw Error("ファイルが大きすぎます");
   const value=JSON.parse(await f.text());
   const candidate=validateRecord(M,kind==="visual"?{...record,visualReview:value}:value);
   if(!window.confirm(kind==="visual"?"ページ校閲記録を置き換えますか？":"現在の記録を置き換えますか？"))return;
   record=candidate;render(kind!=="visual");msg("同じコミット・画像ハッシュの記録を読み込みました。");
  }catch(e){msg("読み込めません："+e.message);}finally{input.value="";}
 }
 $("importRecord").addEventListener("change",e=>readFile(e.target,"record"));
 $("importPages").addEventListener("change",e=>readFile(e.target,"visual"));
 $("clearPages").addEventListener("click",()=>{if(window.confirm("読み込んだページ校閲記録を外しますか？")){record={...record,visualReview:null};render(false);msg("ページ校閲記録を外しました。元ファイルは変更しません。");}});
 $("exportRecord").addEventListener("click",()=>{
  const bytes=JSON.stringify(validateRecord(M,record),null,2)+"\n",url=URL.createObjectURL(new Blob([bytes],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download="kotoba-rc-review-"+M.evidence.sourceCommit.slice(0,12)+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);msg("確認記録を書き出しました。公開・販売の承認ではありません。");
 });
 $("candidate").textContent=M.evidence.candidateVersion+" / "+M.evidence.sourceCommit;
 $("autoCounts").textContent="自動照合："+M.evidence.automated.worksheetPdfs+" PDF・"+M.evidence.automated.visualImages+" 校閲画像・"+M.evidence.automated.noteDrafts+" 原稿";
 render();
}
function generate(out,visualDir){
 const eb=fs.readFileSync(path.join(out,"rc-evidence.json")),vb=fs.readFileSync(path.join(visualDir,"manifest.json")),evidence=JSON.parse(eb),visual=JSON.parse(vb);
 assert.equal(evidence.reviewOnly,true);assert.equal(evidence.appPublication,"not-approved");assert.equal(evidence.salesPublication,"not-approved");assert.equal(evidence.sourceCommit,visual.sourceCommit);assert.equal(evidence.manifests.visual,sha(vb));assert.equal(visual.reviewOnly,true);assert.equal(visual.pages.length,233);assert.equal(evidence.manualGates.length,10);assert.equal(new Set(evidence.manualGates.map(g=>g.id)).size,10);assert.ok(evidence.manualGates.some(g=>g.id==="book-review"));
 const model={evidence,evidenceSha256:sha(eb),visual};
 const safe=JSON.stringify(model).replaceAll("<","\\u003c").replaceAll("\u2028","\\u2028").replaceAll("\u2029","\\u2029");
 const html='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ことばのたね｜正式版候補の確認</title><style>*{box-sizing:border-box}body{margin:0;background:#f1f5f6;color:#23364c;font:16px/1.65 system-ui,sans-serif}main{max-width:900px;margin:auto;padding:16px;min-width:0}section,aside{background:#fff;border:1px solid #b5c6d0;border-radius:10px;padding:14px;margin:12px 0;min-width:0;overflow-wrap:anywhere}h1{font-size:24px}h2{font-size:20px}h3{font-size:18px}p,h1,h2,h3{margin:0 0 8px}button,input,textarea{font:inherit;color:inherit;border:1px solid #8096a4;border-radius:7px;min-height:44px;max-width:100%;min-width:0;padding:8px;background:white}input,textarea{width:100%;display:block;margin:0 0 8px}textarea{min-height:85px}label{display:block;font-weight:700}button{cursor:pointer;overflow-wrap:anywhere}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #9a4b1f;outline-offset:2px}.actions{display:flex;flex-wrap:wrap;gap:8px}.gate-status{font-weight:700}.notice{border-left:4px solid #285b76;padding-left:10px}#candidate{font-size:13px;overflow-wrap:anywhere}@media(max-width:450px){main{padding:10px}section,aside{padding:10px}.actions button{width:100%}}</style></head><body><main><h1>正式版候補の確認記録</h1><p id="candidate"></p><p class="notice"><strong>公開・販売未承認。</strong>この画面は確認記録をまとめるためのものです。全項目に記録があっても、自動で公開・販売は行いません。</p><p id="autoCounts"></p><aside><h2>確認状況</h2><div id="groupCounts" role="status"></div><p id="pageCounts"></p></aside><p id="message" role="status" aria-live="polite"></p><h2>ページ校閲記録</h2><section><label for="importPages">全ページ校閲から書き出したJSON</label><input type="file" id="importPages" accept=".json,application/json"><button id="clearPages" type="button">ページ校閲記録を外す</button></section><h2>確認項目</h2><div id="gates"></div><h2>保存・再開</h2><section><p>記録は画面内だけにあります。閉じる前にJSONを書き出してください。</p><label for="importRecord">保存した確認記録JSON</label><input type="file" id="importRecord" accept=".json,application/json"><button id="exportRecord" type="button">確認記録JSONを書き出す</button></section></main><script type="application/json" id="model">'+safe+'</script><script>'+validateReview.toString()+'\n'+summarize.toString()+'\n'+validateRecord.toString()+'\n'+reviewSummary.toString()+'\n('+browser.toString()+')();</script></body></html>';
 fs.writeFileSync(path.join(out,"review-console.html"),html);return model;
}
module.exports={validateRecord,reviewSummary,generate};
if(require.main===module){const [o,v]=process.argv.slice(2);if(!o||!v)throw Error("Usage: rc-review-console.cjs RC_EVIDENCE VISUAL_REVIEW");generate(path.resolve(o),path.resolve(v));}
