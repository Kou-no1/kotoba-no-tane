"use strict";
// Offline page-review evidence. Never publishes, sells, or changes student data.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const digest=b=>crypto.createHash("sha256").update(b).digest("hex");
const hex=/^[a-f0-9]{64}$/;
function validateReview(manifest,review){
 if(!review||review.schemaVersion!==1||review.sourceCommit!==manifest.sourceCommit||review.reviewOnly!==true||!Array.isArray(review.decisions))throw Error("版が一致しません");
 const pages=new Map(manifest.pages.map(p=>[p.id,p])),seen=new Set();
 const clean=[];
 for(const d of review.decisions){
  if(!d||typeof d.id!=="string"||seen.has(d.id)||!pages.has(d.id)||pages.get(d.id).sha256!==d.sha256||!["checked","fix"].includes(d.status)||typeof d.reviewer!=="string"||!d.reviewer.trim()||d.reviewer.length>100||typeof d.note!=="string"||d.note.length>2000||(d.status==="fix"&&!d.note.trim()))throw Error("確認記録が不正です");
  seen.add(d.id);clean.push({id:d.id,sha256:d.sha256,status:d.status,reviewer:d.reviewer.trim(),note:d.note.trim()});
 }
 return clean;
}
function summarize(manifest,decisions){
 const checked=decisions.filter(d=>d.status==="checked").length,fix=decisions.filter(d=>d.status==="fix").length;
 return {total:manifest.pages.length,checked,fix,pending:manifest.pages.length-checked-fix};
}
function browser(){
 const $=id=>document.getElementById(id),M=JSON.parse($("manifest").textContent);
 const decisions=new Map();let current=null,visible=[],imageReady=false,epoch=0;
 const labels={full:"本編",trial:"体験版",checked:"確認済み",fix:"修正必要",pending:"未確認"},bookNames={reading:"読んで伝える国語ワーク",vocabulary:"ことばを広げる語彙ワーク",homophones:"同じ読み・違う意味 国語ワーク"},bookName=id=>bookNames[id]||id;
 const status=p=>decisions.get(p.id)?.status||"pending";
 const msg=s=>{$("message").textContent=s;};
 const buttons=()=>{$("checked").disabled=!current||!imageReady;$("fix").disabled=!current||!imageReady;$("clear").disabled=!current||!decisions.has(current.id);};
 function refresh(){
  const s=summarize(M,[...decisions.values()]);
  $("counts").textContent="全 "+s.total+" ページ／確認済み "+s.checked+"／修正必要 "+s.fix+"／未確認 "+s.pending;
  visible=M.pages.filter(p=>($("edition").value==="all"||p.edition===$("edition").value)&&($("book").value==="all"||p.book===$("book").value)&&($("status").value==="all"||status(p)===$("status").value));
  const keep=current&&visible.find(p=>p.id===current.id);current=keep||visible[0]||null;
  $("page").replaceChildren(...visible.map(p=>{const o=document.createElement("option");o.value=p.id;o.textContent=labels[p.edition]+"｜"+bookName(p.book)+" p."+p.page+"｜"+labels[status(p)];return o;}));
  if(current)$("page").value=current.id;
  render();
 }
 function render(){
  const token=++epoch,p=current,i=visible.indexOf(p);imageReady=false;
  $("previous").disabled=i<=0;$("next").disabled=i<0||i>=visible.length-1;
  $("page").disabled=!p;$("empty").hidden=!!p;$("pagePanel").hidden=!p;buttons();
  if(!p){$("pageImage").removeAttribute("src");$("openImage").hidden=true;$("openImage").removeAttribute("href");return;}
  const d=decisions.get(p.id);$("position").textContent=labels[p.edition]+" / "+bookName(p.book)+" / p."+p.page+"（絞り込み "+(i+1)+"/"+visible.length+"）";
  $("pageState").textContent=labels[status(p)];$("note").value=d?.note||"";
  if(d)$("reviewer").value=d.reviewer;
  const old=$("pageImage"),img=document.createElement("img");img.id="pageImage";img.alt=$("position").textContent;
  old.replaceWith(img);$("openImage").hidden=true;$("openImage").removeAttribute("href");
  img.onload=()=>{if(token!==epoch)return;imageReady=true;$("openImage").href=p.image;$("openImage").hidden=false;buttons();};
  img.onerror=()=>{if(token!==epoch)return;msg("画像を読み込めません。ZIPをすべて展開してください。");buttons();};
  img.src=p.image;
 }
 function move(delta){const next=visible[visible.indexOf(current)+delta];if(next){current=next;$("page").value=next.id;render();}}
 function mark(value){
  if(!current||!imageReady)return;
  const d={id:current.id,sha256:current.sha256,status:value,reviewer:$("reviewer").value,note:$("note").value};
  try{const [clean]=validateReview(M,{schemaVersion:1,sourceCommit:M.sourceCommit,reviewOnly:true,decisions:[d]});decisions.set(clean.id,clean);msg("記録しました。JSONを書き出して保管してください。");refresh();}catch(e){msg("確認者を入力してください。修正必要の場合は理由も必要です。");}
 }
 const choice=$("book");for(const b of new Set(M.pages.map(p=>p.book))){const o=document.createElement("option");o.value=b;o.textContent=bookName(b);choice.append(o);}
 for(const id of ["edition","book","status"])$(id).onchange=refresh;
 $("page").onchange=()=>{current=visible.find(p=>p.id===$("page").value)||null;render();};
 $("previous").onclick=()=>move(-1);$("next").onclick=()=>move(1);
 $("checked").onclick=()=>mark("checked");$("fix").onclick=()=>mark("fix");
 $("clear").onclick=()=>{if(current){decisions.delete(current.id);msg("このページを未確認に戻しました。");refresh();}};
 $("export").onclick=()=>{
  const review={schemaVersion:1,sourceCommit:M.sourceCommit,reviewOnly:true,decisions:[...decisions.values()]};
  const url=URL.createObjectURL(new Blob([JSON.stringify(review,null,2)+"\n"],{type:"application/json"})),a=document.createElement("a");
  a.href=url;a.download="kotoba-visual-review-"+M.sourceCommit.slice(0,12)+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  msg("JSONを書き出しました。公開・販売の承認にはなりません。");
 };
 let importEpoch=0;
 $("import").onchange=async()=>{
  const f=$("import").files[0],token=++importEpoch;$("import").value="";if(!f)return;
  try{
   if(f.size>2*1024*1024)throw Error("ファイルが大きすぎます");
   const clean=validateReview(M,JSON.parse(await f.text()));if(token!==importEpoch)return;
   if(decisions.size&&!window.confirm("現在の確認記録を取り込むJSONの記録で置き換えますか？"))return;
   decisions.clear();for(const d of clean)decisions.set(d.id,d);msg("同じ版の確認記録を読み込みました。");refresh();
  }catch(e){if(token===importEpoch)msg("読み込めません： "+e.message+"。現在の記録は変更していません。");}
 };
 $("source").textContent=M.sourceCommit;
 refresh();
}
function selfTest(){
 const h="a".repeat(64),m={sourceCommit:"b".repeat(40),pages:[{id:"full:a:1",sha256:h},{id:"trial:a:1",sha256:h}]};
 const d={id:"full:a:1",sha256:h,status:"checked",reviewer:"先生",note:""};
 const make=decisions=>({schemaVersion:1,sourceCommit:m.sourceCommit,reviewOnly:true,decisions});
 assert.deepEqual(summarize(m,validateReview(m,make([d]))),{total:2,checked:1,fix:0,pending:1});
 assert.throws(()=>validateReview(m,make([d,d])));
 for(const patch of [{sha256:"c".repeat(64)},{id:"full:a:2"},{status:"approved"},{reviewer:" "},{status:"fix",note:" "}])assert.throws(()=>validateReview(m,make([{...d,...patch}])));
 assert.throws(()=>validateReview(m,{...make([d]),sourceCommit:"c".repeat(40)}));
 assert.throws(()=>validateReview(m,{...make([d]),reviewOnly:false}));
 assert.equal(validateReview(m,make([{...d,status:"fix",note:"文字が重なる"}]))[0].status,"fix");
 assert.equal(validateReview(m,make([])).length,0);
}
function generate(out,bookDir,trialDir,sourceCommit,pages){
 selfTest();assert.match(sourceCommit,/^[a-f0-9]{40}$/);assert.equal(pages.length,233);
 const dir=path.join(out,"visual-review"),images=path.join(dir,"images");fs.mkdirSync(images,{recursive:true});
 const seen=new Set(),items=pages.map(p=>{
  assert.ok(["full","trial"].includes(p.edition));assert.match(p.book,/^[a-z][a-z0-9-]*$/);assert.ok(Number.isInteger(p.page)&&p.page>0);
  assert.match(p.image,/^[a-z][a-z0-9-]*-renders\/page-\d+\.png$/);
  assert.equal(Number(p.image.match(/page-(\d+)\.png$/)[1]),p.page);
  assert.ok(p.image.startsWith(p.book+"-renders/"));
  const id=p.edition+":"+p.book+":"+p.page;assert.ok(!seen.has(id));seen.add(id);
  const bytes=fs.readFileSync(path.join(p.edition==="full"?bookDir:trialDir,p.image));assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  const name=p.edition+"-"+p.book+"-"+p.page+".png",target=path.join(images,name),sha256=digest(bytes);
  assert.match(sha256,hex);fs.writeFileSync(target,bytes);assert.equal(digest(fs.readFileSync(target)),sha256);
  return {id,edition:p.edition,book:p.book,page:p.page,image:"images/"+name,sha256};
 });
 const m={schemaVersion:1,sourceCommit,reviewOnly:true,pages:items};
 assert.equal(items.filter(p=>p.edition==="full").length,209);assert.equal(items.filter(p=>p.edition==="trial").length,24);
 fs.writeFileSync(path.join(dir,"manifest.json"),JSON.stringify(m,null,2)+"\n");
 const safe=JSON.stringify(m).replace(/</g,"\\u003c");
 const html='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ことばのたね｜全ページ校閲</title><style>*{box-sizing:border-box}body{margin:0;background:#f2f4f6;color:#23364c;font:16px/1.6 system-ui,sans-serif}main{width:100%;max-width:1150px;min-width:0;margin:auto;padding:20px}section,aside{min-width:0;max-width:100%;overflow-wrap:anywhere;background:white;padding:16px;border:1px solid #c9d4dc;border-radius:12px;margin:12px 0}h1,h2,p{margin:0 0 8px}button,select,input,textarea{font:inherit;color:inherit;padding:8px;border:1px solid #8c9ba9;border-radius:7px;background:white;min-height:44px;min-width:0;max-width:100%}button{cursor:pointer}button:disabled{opacity:.45;cursor:default}button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #2f6690;outline-offset:2px}.row{display:flex;gap:10px;flex-wrap:wrap;align-items:end}.row>*{min-width:0;max-width:100%}.row label{display:grid;grid-template-columns:minmax(0,1fr);gap:3px;min-width:0;max-width:100%}.row label input,.row label select{width:100%;min-width:0;max-width:100%}input[type=file]{width:100%;min-width:0;max-width:100%}#pagePanel>*{min-width:0;max-width:100%}#openImage{display:inline-block;max-width:100%;margin:8px 0;color:#285b76;overflow-wrap:anywhere}#openImage[hidden]{display:none}#page{max-width:100%;width:100%}#pagePanel{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px}#pagePanel[hidden]{display:none}#pageImage{width:100%;height:auto;border:1px solid #c9d4dc;display:block}textarea{width:100%;min-height:110px}#reviewer{width:100%}#source{overflow-wrap:anywhere;font-size:12px}#checked{background:#23364c;color:white}#fix{border:2px solid #a34b27}#message{min-height:1.5em}@media(max-width:740px){#pagePanel{grid-template-columns:minmax(0,1fr)}main{padding:12px}section,aside{padding:12px}.row label{flex:1 1 100%;width:100%}.row button{white-space:normal;overflow-wrap:anywhere}#page{width:100%;min-width:0}}</style></head><body><main><h1>ことばのたね 全ページ校閲</h1><p>内部確認専用。確認済みは目視記録であり、公開・販売・権利の承認ではありません。</p><p id="source"></p><section><h2 id="counts" role="status"></h2><div class="row"><label>版<select id="edition"><option value="all">すべて</option><option value="full">本編</option><option value="trial">体験版</option></select></label><label>冊子<select id="book"><option value="all">すべて</option></select></label><label>確認状態<select id="status"><option value="all">すべて</option><option value="pending">未確認</option><option value="checked">確認済み</option><option value="fix">修正必要</option></select></label></div><p><label for="page">確認するページ</label><select id="page"></select></p><div class="row"><button id="previous">前のページ</button><button id="next">次のページ</button></div></section><p id="empty" hidden>条件に合うページはありません。</p><section id="pagePanel" hidden><div><h2 id="position"></h2><img id="pageImage" alt=""><a id="openImage" target="_blank" rel="noopener noreferrer" hidden>原寸画像を別タブで開く ↗</a></div><aside><p id="pageState"></p><p>文字の欠け・重なり、絵と本文の対応、余白、問題・解答の分離を確認します。</p><label for="reviewer">確認者</label><input id="reviewer" maxlength="100"><label for="note">備考・修正理由</label><textarea id="note" maxlength="2000"></textarea><div class="row"><button id="checked">確認済みにする</button><button id="fix">修正必要</button><button id="clear">未確認に戻す</button></div></aside></section><section><h2>確認記録を保存・再開</h2><p>記録はこの画面のメモリだけにあります。閉じる前にJSONを書き出してください。同じコミットと画像ハッシュの記録だけを読み込めます。</p><div class="row"><button id="export">確認記録JSONを書き出す</button><label>確認記録JSONを読み込む<input id="import" type="file" accept=".json,application/json"></label></div><p id="message" role="status" aria-live="polite"></p></section></main><script id="manifest" type="application/json">'+safe+'</script><script>'+validateReview.toString()+'\n'+summarize.toString()+'\n('+browser.toString()+')();</script></body></html>';
 fs.writeFileSync(path.join(dir,"index.html"),html);
 console.log("Visual review console: "+items.length+" pages, PNG SHA-256, offline, no publication approval.");
 return m;
}
module.exports={generate,validateReview,summarize,selfTest};
if(require.main===module)selfTest();
