"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright"),C=require("../kotoba-relations-core.js");
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const d=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(d);}catch(_){if(!res.headersSent)res.writeHead(404);res.end();}});
const keys={"kotoba-v1":"old","kotoba-test-draft-v1":"draft","kotoba-test-library-v1":"test","kotoba-play-v1":"language"};
async function main(){await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,b=await chromium.launch();let individual=0,mixed=0;
 try{
  for(const width of [320,390,768,1440]){
   const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:"reduce"}),errors=[],external=[];
   await ctx.addInitScript(values=>{for(const [k,v] of Object.entries(values))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);window.__noVoice=true;window.__spoken=[];Object.defineProperty(window,"SpeechSynthesisUtterance",{value:class{constructor(t){this.text=t;}}});Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>window.__noVoice?[]:[{lang:"ja-JP",localService:true}],cancel(){},speak(u){window.__spoken.push(u);}}});},keys);
   await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
   const p=await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));await p.goto(origin+"/kotoba-map.html");await p.locator("#relationsEntry").click();await p.locator("#pairs button").first().waitFor();
   async function solve(kind,id){
    const task=C.make(kind,id,Number(await p.locator("#quiz").getAttribute("data-seed")));
    for(const [i,q] of task.questions.entries()){
     assert.equal(await p.locator("#prompt").textContent(),q.prompt);assert.ok(await p.locator("#answerDetail").isHidden());assert.equal(await p.locator("#options button").count(),2);
     const wrong=q.options.find(o=>o.id!==q.answer);await p.locator('[data-option="'+wrong.id+'"]').click();assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"retry");
     await p.locator('[data-option="'+q.answer+'"]').focus();await p.keyboard.press("Enter");assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"correct");assert.equal(await p.locator("#options button:disabled").count(),2);assert.ok((await p.locator("#answerDetail").textContent()).includes(C.check(task,i,q.answer).detail.explain));
     assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);if(width===390&&id==="look"&&i===0)await p.screenshot({path:path.join(out,"near-quiz-mobile.png"),fullPage:true});await p.locator("#next").click();
    }assert.ok(await p.locator("#finish").isVisible());await p.locator("#finishMenu").click();
   }
   for(const kind of ["opposite","near"]){
    await p.locator('[data-kind="'+kind+'"]').click();const cat=C.catalogue(kind);assert.equal(await p.locator("#pairs button").count(),cat.length);
    for(const pair of width===390?cat:cat.slice(0,1)){
     await p.locator('[data-pair="'+pair.id+'"]').click();const detail=C.get(pair.id);assert.deepEqual(await p.locator("#wordCards .word").allTextContents(),detail.words.map(w=>w.word));assert.deepEqual(await p.locator("#wordCards .example").allTextContents(),detail.words.map(w=>w.example));assert.equal(await p.locator("#note").textContent(),detail.note);
     await p.locator("#listenStudy").click();assert.match(await p.locator("#studyAudio").textContent(),/おとなに/);await p.evaluate(()=>window.__noVoice=false);await p.locator("#listenStudy").click();assert.ok((await p.evaluate(()=>window.__spoken.at(-1).text)).includes(detail.words[0].reading));await p.locator("#stopStudy").click();await p.evaluate(()=>window.__noVoice=true);
     if(width===390&&pair.id==="look")await p.screenshot({path:path.join(out,"near-study-mobile.png"),fullPage:true});
     await p.locator("#practice").click();await solve(kind,pair.id);individual++;
    }
    await p.locator("#mix").click();await solve(kind,null);mixed++;
   }
   await p.goto(origin+"/kotoba-relations.html?kind=near&pair=look");await p.evaluate(()=>window.__noVoice=false);await p.locator("#listenStudy").click();await p.locator("#back").click();await p.locator('[data-pair="say"]').click();await p.evaluate(()=>window.__spoken[0].onerror?.());assert.ok(await p.locator("#studyAudio").isHidden());assert.ok(await p.locator("#quizAudio").isHidden());
   assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))),keys);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();
  }
  console.log("Relations browser PASS: "+individual+" individual pairs, "+mixed+" mixed rounds, four widths, audio fallback, stale callback, keyboard, storage isolation");
 }finally{await b.close();server.close();}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
