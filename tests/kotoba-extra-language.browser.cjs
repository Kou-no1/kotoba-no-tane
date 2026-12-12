"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const C=require("../kotoba-sort-core.js"),Sound=require("../kotoba-sound-chain-core.js"),root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]||"artifacts/extra-language");
const mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const data=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(data);}catch(_){if(!res.headersSent)res.writeHead(404);res.end();}});
const sentinel={"kotoba-v1":"legacy-a","kotoba-test-draft-v1":"legacy-b","kotoba-test-library-v1":"legacy-c","kotoba-play-v1":"original-d"};
async function main(){
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,browser=await chromium.launch();
 try{
  for(const width of [320,390,1024,1440]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});const external=[],errors=[];
   await context.addInitScript(values=>{for(const [k,v] of Object.entries(values))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);Object.defineProperty(window,"speechSynthesis",{value:{getVoices:()=>[],cancel(){}}});},sentinel);
   await context.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
   const p=await context.newPage();p.on("pageerror",e=>errors.push(e.message));
   await p.goto(origin+"/kotoba-play.html");await p.locator('a[href="./kotoba-sort.html"]').first().click();
   await p.locator("#cards button").first().waitFor();
   const ids=await p.locator("#cards button").evaluateAll(es=>es.map(e=>e.dataset.cardId));assert.equal(ids.length,6);
   const label=(await p.locator("#criteria").textContent()).trim(),board=C.boards.find(b=>(b.shortLabel||b.label)===label);assert.ok(board);
   const a=ids.filter(id=>C.get(id).tags.includes(board.tag)),b=ids.filter(id=>C.get(id).morae.length===2),both=a.filter(id=>b.includes(id));
   await p.locator("#listen").click();assert.match(await p.locator("#audioStatus").textContent(),/おとなに/);
   for(const [i,answer] of [a,b,both].entries()){
    assert.deepEqual(await p.locator("#cards button").evaluateAll(es=>es.map(e=>e.dataset.cardId)),ids);
    assert.equal(await p.locator("#cards [aria-pressed=true]").count(),0);
    assert.equal(await p.locator("#reason").isHidden(),true);
    const wrong=ids.find(id=>!answer.includes(id));await p.locator('[data-card-id="'+wrong+'"]').click();await p.locator("#check").click();assert.match(await p.locator("#feedback").textContent(),/もういちど/);
    await p.locator("#reset").click();
    for(const id of answer){const button=p.locator('[data-card-id="'+id+'"]');await button.focus();await p.keyboard.press("Enter");}
    await p.locator("#check").click();assert.ok(await p.locator("#reason").isVisible());assert.equal(await p.locator("#reasonRows .reason-row").count(),answer.length);assert.equal(await p.locator("#cards button:disabled").count(),6);
    assert.ok(await p.locator("#cards img").evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));return es.length===6&&es.every(e=>e.naturalWidth>0);}));
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
    if(width===390&&i===2)await p.screenshot({path:path.join(out,"sort-mobile.png"),fullPage:true});
    await p.locator("#next").click();
   }
   assert.match(await p.locator("#roundTitle").textContent(),/^1 \/ 3/);
   assert.equal(await p.locator("#reason").isHidden(),true);
   // The v0.68 page is actually included and playable from its link.
   await p.locator('a[href="./kotoba-sound-chain.html"]').click();
   for(const mode of ["chain","first"]){
    await p.locator('[data-mode="'+mode+'"]').click();const name=await p.locator("#word").textContent(),from=Sound.words.find(w=>w.name===name);assert.ok(from);
    const sound=mode==="chain"?Sound.last(from):Sound.first(from);
    const choices=await p.locator("#choices button").evaluateAll(es=>es.map(e=>e.dataset.id));const wrong=choices.find(id=>Sound.first(Sound.get(id))!==sound),right=choices.find(id=>Sound.first(Sound.get(id))===sound);assert.ok(wrong&&right);
    await p.locator('[data-id="'+wrong+'"]').click();assert.equal(await p.locator("#result").getAttribute("data-state"),"retry");
    await p.locator('[data-id="'+right+'"]').click();assert.equal(await p.locator("#result").getAttribute("data-state"),"correct");
    assert.ok(await p.locator("#next").isVisible());assert.ok(await p.locator("#choices img, #source img").evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));return es.length>=4&&es.every(e=>e.naturalWidth>0);}));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   }
   assert.deepEqual(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(sentinel)),sentinel);
   assert.deepEqual(external,[]);assert.deepEqual(errors,[]);await context.close();
  }
  const context=await browser.newContext({viewport:{width:390,height:900}});await context.route("**/*",r=>{if(/\.(webp|png)$/.test(new URL(r.request().url()).pathname))return r.fulfill({status:404,body:""});return r.continue();});const p=await context.newPage();await p.goto(origin+"/kotoba-sort.html");await p.locator("#cards .missing").first().waitFor();assert.equal(await p.locator("#cards button").count(),6);assert.ok(await p.locator("#cards button").first().isEnabled());await context.close();
  console.log("Extra language browser checks passed: four widths, 3 stages, sound chain, offline local assets, keyboard, missing image and storage isolation");
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
