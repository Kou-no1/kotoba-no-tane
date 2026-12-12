"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright"),C=require("../kotoba-reading-core.js");
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);const types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const d=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(d);}catch(_){if(!res.headersSent)res.writeHead(404);res.end();}});
const sentinels={"kotoba-v1":"a","kotoba-test-draft-v1":"b","kotoba-test-library-v1":"c","kotoba-play-v1":"d"};
async function main(){await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,b=await chromium.launch();let runs=0;try{
 for(const width of [320,390,768,1440]){
  const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:"reduce"}),errors=[],external=[];
  await ctx.addInitScript(values=>{for(const [k,v] of Object.entries(values))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);window.__spoken=[];window.__noVoice=true;Object.defineProperty(window,"SpeechSynthesisUtterance",{value:class{constructor(t){this.text=t;}}});Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>window.__noVoice?[]:[{lang:"ja-JP",localService:true}],cancel(){},speak(u){window.__spoken.push(u);}}});},sentinels);
  await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
  const p=await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));
  await p.goto(origin+"/kotoba-story.html");await p.locator("#readingExtension").click();await p.locator("#readingCards button").first().waitFor();assert.equal(await p.locator("#readingCards button").count(),6);
  assert.ok(await p.locator("#readingCards img").evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));return es.length===6&&es.every(e=>e.naturalWidth===508);}));
  for(const id of width===390?C.catalogue().map(s=>s.id):["park"]){
   await p.goto(origin+"/kotoba-reading.html?story="+id+"&seed=42");await p.locator("#choices button").first().waitFor();const t=C.make(id,42);
   assert.equal(await p.locator(".passage-group").count(),2);assert.equal(await p.locator("#passage button:disabled").count(),6);assert.deepEqual(await p.locator(".sentence span:last-child").allTextContents(),t.sentences);
   await p.locator("#listen").click();assert.match(await p.locator("#audioStatus").textContent(),/おとなに/);await p.evaluate(()=>window.__noVoice=false);await p.locator("#listen").click();assert.equal(await p.evaluate(()=>window.__spoken.at(-1).text),t.sentences.join(" "));
   for(let i=0;i<3;i++){const q=t.questions[i],wrong=q.options.find(o=>o.id!==q.answer),badEvidence=(q.evidence[0]+1)%6;
    await p.locator('[data-option="'+wrong.id+'"]').click();assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"retry");assert.ok(await p.locator("#explanation").isHidden());
    await p.locator('[data-option="'+q.answer+'"]').click();assert.equal(await p.locator("#passage button:enabled").count(),6);assert.ok(await p.locator("#next").isHidden());
    if(i===0){await p.locator("#changeAnswer").click();assert.equal(await p.locator("#passage button:disabled").count(),6);await p.locator('[data-option="'+q.answer+'"]').click();}
    await p.locator('[data-sentence="'+badEvidence+'"]').click();assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"retry-evidence");
    await p.locator('[data-sentence="'+q.evidence[0]+'"]').focus();await p.keyboard.press("Enter");assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"correct");assert.ok((await p.locator("#explanation").textContent()).includes(t.sentences[q.evidence[0]]));assert.equal(await p.locator("#passage .correct").count(),1);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
    if(width===390&&id==="park"&&i===1)await p.screenshot({path:path.join(out,"reading-evidence-mobile.png"),fullPage:true});
    await p.locator("#next").click();
   }
   assert.ok(await p.locator("#finish").isVisible());assert.equal(await p.locator("#reflection").textContent(),t.reflection);assert.equal(await p.locator("#simpleStory").getAttribute("href"),"./kotoba-story.html?story="+id);
   assert.deepEqual(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(sentinels)),sentinels);runs++;
  }
  await p.goto(origin+"/kotoba-reading.html?story=park&seed=1");await p.evaluate(()=>window.__noVoice=false);await p.locator("#listen").click();await p.locator("#menuBack").click();await p.locator('[data-reading="rainy"]').click();await p.evaluate(()=>window.__spoken[0].onerror?.());assert.ok(await p.locator("#audioStatus").isHidden());
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();
 }
 console.log("Reading browser PASS: "+runs+" complete stories, 4 widths, answer/evidence retry, audio fallback, stale callback, storage isolation");
 }finally{await b.close();server.close();}}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
