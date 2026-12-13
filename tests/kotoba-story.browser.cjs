"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const C=require("../kotoba-story-core.js"),root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]||"artifacts/story-review");
const illustratedIds=["park","salad","rainy","letter","train","moon","fish","music"];
const types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const data=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(data);}catch(_){if(!res.headersSent)res.writeHead(404);res.end();}});
const sentinel={"kotoba-v1":"legacy-a","kotoba-test-draft-v1":"legacy-b","kotoba-test-library-v1":"legacy-c","kotoba-play-v1":"original-d"};
async function main(){
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,browser=await chromium.launch();let completed=0;
 try{
  for(const width of [320,390,768,1024,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"}),errors=[],external=[];
   await ctx.addInitScript(values=>{for(const [k,v] of Object.entries(values))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);window.__speech=[];window.__noVoice=true;Object.defineProperty(window,"SpeechSynthesisUtterance",{value:class{constructor(t){this.text=t;}}});Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>window.__noVoice?[]:[{lang:"ja-JP",localService:true}],cancel(){},speak(u){window.__speech.push(u);}}});},sentinel);
   await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
   const p=await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));
   await p.goto(origin+"/kotoba-play.html");await p.locator('a[href="./kotoba-story.html"]').click();await p.locator("#storyCards button").first().waitFor({state:"visible",timeout:10000}).catch(e=>{throw Error("Story menu did not render: "+e.message+"; page errors: "+errors.join(" | "));});assert.equal(await p.locator("#storyCards button").count(),8);
   assert.ok(await p.locator("#storyCards img").evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));return es.every(e=>e.naturalWidth>0);}));
   if(width===390)await p.screenshot({path:path.join(out,"story-menu-mobile.png"),fullPage:true});
   const ids=width===390?C.catalogue().map(s=>s.id):illustratedIds;
   for(const id of ids){
    await p.goto(origin+"/kotoba-story.html?story="+id+"&seed=42");const task=C.make(id,42);await p.locator("#question").waitFor();
    assert.ok(await p.locator("#storyText").isHidden());assert.ok(await p.locator("#finishReview").isHidden());assert.equal(await p.locator("#reviewScenes li").count(),0);assert.equal(await p.evaluate(()=>window.__speech.length),0);
    await p.locator("#hearStory").click();assert.ok(await p.locator("#storyText").isVisible());assert.match(await p.locator("#voiceStatus").textContent(),/おとなに/);
    await p.locator("#showText").click();assert.ok(await p.locator("#storyText").isHidden());
    await p.evaluate(()=>window.__noVoice=false);await p.locator("#hearStory").click();assert.equal(await p.evaluate(()=>window.__speech.at(-1).text),task.sentences.join(" "));
    for(let i=0;i<4;i++){const q=task.questions[i];
     assert.equal(await p.locator("#question").textContent(),q.prompt);assert.ok(await p.locator("#evidenceBox").isHidden());
     const illustrated=i===3&&illustratedIds.includes(id);assert.equal(await p.locator("#options .story-event-art").count(),illustrated?3:0);assert.equal(await p.locator("#scenePrompt").isVisible(),illustrated);
     if(illustrated){const urls=await p.locator("#options .story-event-art img").evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));if(!es.every(e=>e.naturalWidth===508&&e.naturalHeight===508))throw Error("scene decode failed");return es.map(e=>e.getAttribute("src"));});assert.deepEqual(urls,q.options.map(o=>"./data/language/story-scenes/"+id+"-"+o.id+".webp"));}
     if(i===0){await p.evaluate(()=>window.__speech[0].onend?.());await p.locator("#hearQuestion").click();assert.ok((await p.evaluate(()=>window.__speech.at(-1).text)).includes(q.prompt));}
     if(q.type==="choice"){const bad=q.options.find(o=>o.id!==q.answer[0]);await p.locator('[data-option="'+bad.id+'"]').click();assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"retry");assert.ok(await p.locator("#evidenceBox").isHidden());await p.locator('[data-option="'+q.answer[0]+'"]').click();}
     else{for(const id of q.answer.slice().reverse())await p.locator('[data-option="'+id+'"]').click();await p.locator("#checkOrder").click();assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"retry");await p.locator("#resetOrder").click();for(const id of q.answer){await p.locator('[data-option="'+id+'"]').focus();await p.keyboard.press("Enter");}await p.locator("#checkOrder").click();}
     assert.equal(await p.locator("#feedback").getAttribute("data-outcome"),"correct");assert.deepEqual(await p.locator("#evidence p").allTextContents(),q.evidence.map(i=>task.sentences[i]));
     if(illustrated){assert.deepEqual(await p.locator("#orderSlots .story-event-art img").evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));return es.map(e=>e.getAttribute("src"));}),q.answer.map(id2=>"./data/language/story-scenes/"+id+"-"+id2+".webp"));}
     assert.equal(await p.locator("#options button:disabled").count(),3);assert.ok(await p.locator("#nextQuestion").isVisible());
     assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
     if(width===390&&illustrated&&i===3)await p.screenshot({path:path.join(out,"story-order-"+id+"-mobile.png"),fullPage:true});
     await p.locator("#nextQuestion").click();
    }
    assert.ok(await p.locator("#finish").isVisible());assert.equal(await p.locator("#reflection").textContent(),task.reflection);
    assert.equal(await p.locator("#finishWork").getAttribute("href"),"./kotoba-story-work.html?story="+id);assert.ok(await p.locator("#finishReview").isVisible());assert.deepEqual(await p.locator("#reviewScenes li").evaluateAll(es=>es.map(e=>e.dataset.eventId)),["e0","e1","e2"]);
    assert.deepEqual(await p.locator("#reviewScenes .review-sentence").allTextContents(),task.sentences);
    const expectedImages=illustratedIds.includes(id)?["e0","e1","e2"].map(e=>"./data/language/story-scenes/"+id+"-"+e+".webp"):[];
    const urls=await p.locator("#reviewScenes img").evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));if(!es.every(e=>e.naturalWidth===508&&e.naturalHeight===508))throw Error("review image decode");return es.map(e=>e.getAttribute("src"));});
    assert.deepEqual(urls,expectedImages);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
    if(width===390&&illustratedIds.includes(id))await p.screenshot({path:path.join(out,"story-review-"+id+"-mobile.png"),fullPage:true});
    assert.deepEqual(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(sentinel)),sentinel);
    completed++;await p.locator("#finishMenu").click();assert.ok(await p.locator("#menu").isVisible());assert.equal(await p.locator("#reviewScenes li").count(),0);
   }
   // A stale speech callback must not reveal text in the next story.
   await p.goto(origin+"/kotoba-story.html?story=park&seed=1");await p.evaluate(()=>window.__noVoice=false);await p.locator("#hearStory").click();await p.locator("#back").click();await p.locator('[data-story-id="rainy"]').click();await p.evaluate(()=>window.__speech[0].onerror?.());assert.ok(await p.locator("#storyText").isHidden());
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();
  }
  const ctx=await browser.newContext({viewport:{width:390,height:900}});await ctx.route("**/*",r=>/\.(png|webp)$/.test(new URL(r.request().url()).pathname)?r.fulfill({status:404,body:""}):r.continue());const p=await ctx.newPage();await p.goto(origin+"/kotoba-story.html?story=rainy&seed=4");await p.locator("#vocabulary .missing").first().waitFor();assert.equal(await p.locator("#options button").count(),3);assert.ok(await p.locator("#options button").first().isEnabled());
  const missing=C.make("rainy",4);for(let i=0;i<3;i++){await p.locator('[data-option="'+missing.questions[i].answer[0]+'"]').click();await p.locator("#nextQuestion").click();}
  await p.locator("#options .scene-missing").first().waitFor();assert.equal(await p.locator("#options .scene-missing").count(),3);
  for(const id of missing.questions[3].answer)await p.locator('[data-option="'+id+'"]').click();await p.locator("#checkOrder").click();await p.locator("#nextQuestion").click();
  await p.locator("#reviewScenes .scene-missing").first().waitFor();assert.equal(await p.locator("#reviewScenes .scene-missing").count(),3);assert.deepEqual(await p.locator("#reviewScenes .review-sentence").allTextContents(),missing.sentences);await ctx.close();
  console.log("Story browser PASS: "+completed+" complete story runs, five widths, eight stories, text/audio fallback, stale callback, missing images, order, storage isolation");
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
