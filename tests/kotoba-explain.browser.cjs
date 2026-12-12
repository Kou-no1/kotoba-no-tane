"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright"),C=require("../kotoba-explain-core.js");
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);const types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const d=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(d);}catch(_){if(!res.headersSent)res.writeHead(404);res.end();}});
const saved={"kotoba-v1":"old","kotoba-test-draft-v1":"draft","kotoba-test-library-v1":"tests","kotoba-play-v1":"language"};
async function main(){await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,b=await chromium.launch();let runs=0;
try{for(const width of [320,390,768,1440]){
 const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:"reduce"}),external=[],errors=[];
 await ctx.addInitScript(values=>{for(const [k,v] of Object.entries(values))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);window.__noVoice=true;window.__spoken=[];Object.defineProperty(window,"SpeechSynthesisUtterance",{value:class{constructor(t){this.text=t;}}});Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>window.__noVoice?[]:[{lang:"ja-JP",localService:true}],cancel(){},speak(u){window.__spoken.push(u);}}});},saved);
 await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 const p=await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));await p.goto(origin+"/kotoba-reading.html");await p.locator("#explainExtension").click();await p.locator("#textCards button").first().waitFor();assert.equal(await p.locator("#textCards button").count(),6);
 for(const id of width===390?C.catalogue().map(t=>t.id):["library"]){
  await p.goto(origin+"/kotoba-explain.html?text="+id+"&seed=42");await p.locator("#choices button").first().waitFor();const t=C.make(id,42);
  assert.deepEqual(await p.locator(".sentence span:last-child").allTextContents(),t.sentences);assert.equal(await p.locator(".passage-group").count(),2);
  await p.locator("#listen").click();assert.match(await p.locator("#audioStatus").textContent(),/おとなに/);await p.evaluate(()=>window.__noVoice=false);await p.locator("#listen").click();assert.equal(await p.evaluate(()=>window.__spoken.at(-1).text),t.sentences.join(" "));
  for(let i=0;i<3;i++){
   const q=t.questions[i],wrong=q.options.find(o=>o.id!==q.answer);
   assert.ok(await p.locator("#explanation").isHidden());await p.locator('[data-option="'+wrong.id+'"]').click();assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"retry");
   await p.locator('[data-option="'+q.answer+'"]').click();
   if(i===1){assert.equal(await p.locator("#passage button:enabled").count(),6);assert.ok(await p.locator("#next").isHidden());await p.locator("#changeAnswer").click();await p.locator('[data-option="'+q.answer+'"]').click();await p.locator('[data-sentence="'+((q.evidence[0]+1)%6)+'"]').click();assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"retry-evidence");await p.locator('[data-sentence="'+q.evidence[0]+'"]').focus();await p.keyboard.press("Enter");}
   assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"correct");assert.ok(await p.locator("#explanation").isVisible());assert.equal(await p.locator("#explanation li").count(),q.evidence.length);assert.equal(await p.locator("#passage .correct, #passage .support").count(),q.evidence.length);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   if(width===390&&id==="library"&&i===1)await p.screenshot({path:path.join(out,"explain-evidence-mobile.png"),fullPage:true});await p.locator("#next").click();
  }
  assert.ok(await p.locator("#finish").isVisible());assert.equal(await p.locator("#writingFields textarea").count(),3);assert.ok(await p.locator("#example").isHidden());await p.locator("#draft0").fill("これは れんしゅうの 文です。");await p.locator("#showExample").click();assert.deepEqual(await p.locator("#example p").allTextContents(),t.example);assert.equal(await p.locator("#draft0").inputValue(),"これは れんしゅうの 文です。");await p.locator("#clearDraft").click();await p.locator("#cancelClear").click();assert.notEqual(await p.locator("#draft0").inputValue(),"");await p.locator("#clearDraft").click();await p.locator("#confirmClear").click();assert.equal(await p.locator("#draft0").inputValue(),"");await p.locator("#draft1").fill("保存しない 文");if(width===390&&id==="library")await p.screenshot({path:path.join(out,"explain-writing-mobile.png"),fullPage:true});
  assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))),saved);await p.locator("#nextText").click();assert.equal(await p.locator("#writingFields textarea").count(),0);assert.ok(await p.locator("#finish").isHidden());runs++;
 }
 await p.goto(origin+"/kotoba-explain.html?text=library&seed=1");await p.evaluate(()=>window.__noVoice=false);await p.locator("#listen").click();await p.locator("#menuBack").click();await p.locator('[data-text="observe"]').click();await p.evaluate(()=>window.__spoken[0].onerror?.());assert.ok(await p.locator("#audioStatus").isHidden());
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();
}
console.log("Explain browser PASS: "+runs+" completed runs, four viewport widths, answer/evidence, optional writing, reset, stale audio, no external requests or storage changes");
}finally{await b.close();server.close();}}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
