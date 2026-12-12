"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright"),C=require("../kotoba-homophones-core.js");
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png",".json":"application/json",".svg":"image/svg+xml"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const d=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(d);}catch(_){res.writeHead(404);res.end();}});
const keys={"kotoba-v1":"old","kotoba-test-draft-v1":"draft","kotoba-test-library-v1":"test","kotoba-play-v1":"language"};
async function main(){await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,b=await chromium.launch();let individual=0,mixed=0;
try{for(const width of [320,390,768,1440]){
 const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:"reduce"}),errors=[],external=[];
 await ctx.addInitScript(values=>{for(const [k,v] of Object.entries(values))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);window.__noVoice=true;window.__spoken=[];Object.defineProperty(window,"SpeechSynthesisUtterance",{value:class{constructor(t){this.text=t;}}});Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>window.__noVoice?[]:[{lang:"ja-JP",localService:true}],cancel(){},speak(u){window.__spoken.push(u);}}});},keys);
 await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 const p=await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));await p.goto(origin+"/kotoba-relations.html");await p.locator("#homophoneEntry").click();await p.locator("#pairs button").first().waitFor();
 async function solve(kind,id,variant){const task=C.make(kind,id,variant,Number(await p.locator("#quiz").getAttribute("data-seed")));
  for(const [i,q] of task.questions.entries()){
   assert.equal(await p.locator("#prompt").textContent(),q.prompt);assert.equal(await p.locator("#quiz").getAttribute("data-step"),"meaning");assert.ok(await p.locator("#answerDetail").isHidden());
   const wrong=q.meaningOptions.find(o=>o.id!==q.answer);await p.locator('[data-option="'+wrong.id+'"]').click();assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"retry");await p.locator('[data-option="'+q.answer+'"]').click();assert.equal(await p.locator("#quiz").getAttribute("data-step"),"spelling");assert.ok(await p.locator("#next").isHidden());
   if(i===0){await p.locator("#changeMeaning").click();await p.locator('[data-option="'+q.answer+'"]').click();}
   await p.locator('[data-option="'+q.spellingOptions.find(o=>o.id!==q.answer).id+'"]').click();assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"retry");await p.locator('[data-option="'+q.answer+'"]').focus();await p.keyboard.press("Enter");assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"correct");assert.equal(await p.locator("#answerDetail .full").textContent(),q.full);assert.ok((await p.locator("#answerDetail").textContent()).includes(q.reason));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);if(width===390&&id==="bridge-chopsticks-edge"&&i===0)await p.screenshot({path:path.join(out,"homophone-mobile.png"),fullPage:true});await p.locator("#next").click();
  }assert.ok(await p.locator("#finish").isVisible());}
 for(const kind of ["daily","school"]){
  await p.locator('button[data-kind="'+kind+'"]').click();const cat=C.catalogue(kind);assert.equal(await p.locator("#pairs button").count(),cat.length);
  for(const group of width===390?cat:cat.slice(0,1)){
   await p.locator('[data-group="'+group.id+'"]').click();assert.deepEqual(await p.locator("#wordCards .word").allTextContents(),group.words);
   await p.locator('#study [data-variant="0"]').click();await p.locator("#practice").click();
   await p.locator("#listen").click();assert.match(await p.locator("#audioStatus").textContent(),/おとなに/);await p.evaluate(()=>window.__noVoice=false);await p.locator("#listen").click();assert.ok(await p.evaluate(()=>window.__spoken.length>0));await p.locator("#stop").click();await p.evaluate(()=>window.__noVoice=true);
   await solve(kind,group.id,0);individual++;if(width===390&&group.id===cat[0].id){await p.locator("#another").click();assert.equal(await p.locator("#quiz").getAttribute("data-variant"),"1");await solve(kind,group.id,1);individual++;}
   await p.locator("#finishMenu").click();
  }
  await p.locator('#menu [data-variant="1"]').click();await p.locator("#mix").click();await solve(kind,null,1);await p.locator("#finishMenu").click();mixed++;
 }
 await p.goto(origin+"/kotoba-homophones.html?kind=daily&group=rain-candy");await p.locator("#practice").click();await p.evaluate(()=>window.__noVoice=false);await p.locator("#listen").click();await p.locator("#quizBack").click();await p.locator('[data-group="flower-nose"]').click();await p.evaluate(()=>window.__spoken[0].onerror?.());assert.ok(await p.locator("#audioStatus").isHidden());
 assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))),keys);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();
 // Preserve the older grade-selection geometry assertion, run it early in the dedicated CI.
 const home=await b.newPage({viewport:{width,height:900}});await home.goto(origin+"/kanji-home.html?grade=4");await home.locator('[data-home-grade="4"][aria-pressed="true"]').waitFor();const top=await home.locator(".purpose").first().evaluate(e=>e.getBoundingClientRect().top);assert.ok(top<600,"purpose cards too far below the top: "+top);assert.equal(await home.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);await home.close();
}
console.log("Homophones browser PASS: "+individual+" individual and "+mixed+" mixed rounds, four widths, two stages, alternate examples, audio fallback, storage isolation and home geometry");
}finally{await b.close();server.close();}}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
