"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png",".webp":"image/webp"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("path");const body=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(body);}catch{res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port,out=process.env.KOTOBA_COLLECTION_QA_DIR;
 try{
  if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const p=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];
   p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>requests.push(r.url()));
   await p.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("日"));
   await p.waitForFunction(()=>!document.getElementById("originPack02").disabled);
   assert.match(await p.locator("#originCollectionCount").textContent(),/10字.*5字/);
   assert.deepEqual(await p.locator("#originChoices button").allTextContents(),["日","月","山","川","火"]);
   assert.ok(await p.locator("#originWorkControls").isVisible());
   await p.locator("#originPack02").click();
   assert.deepEqual(await p.locator("#originChoices button").allTextContents(),["木","水","人","目","口"]);
   assert.ok(await p.locator("#originWorkControls").isHidden());assert.ok(await p.locator("#originWorkPending").isVisible());
   for(const k of ["木","水","人","目","口"]){
    await p.locator('[data-origin-kanji="'+k+'"]').click();
    assert.equal(await p.locator("#originTitle").textContent(),k+"の成り立ち");
    assert.ok(await p.locator("#originAnswer").isHidden());
    await p.locator("#originAncient img").waitFor({state:"visible"});
    assert.deepEqual(await p.locator("#originAncient img").evaluate(e=>[e.naturalWidth,e.naturalHeight]),[600,600]);
    await p.locator("#originReveal").click();
    assert.ok(await p.locator("#originAnswer").isVisible());
    assert.ok(await p.locator("#originSceneImage").isHidden());
    assert.match(await p.locator("#originSceneStatus").textContent(),/準備中/);
    assert.match(await p.locator("#originAssetLink").getAttribute("href"),/^https:\/\/commons\.wikimedia\.org\/w\/index\.php/);
    if(k==="木")assert.match(await p.locator("#originAssetCredit").textContent(),/Yug/);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   }
   assert.equal(requests.filter(u=>/\/scenes\/(tree|water|person|eye|mouth)\./.test(u)).length,0,"Do not request unavailable scene assets");
   if(out&&width===390)await p.locator("#originPanel").screenshot({path:path.join(out,"collection02-mobile.png")});
   // Quiz uses the same pinned glyphs, not pending scene images. All five questions are playable.
   await p.locator("#originQuizStart").click();
   const byId={tree:"木",water:"水",person:"人",eye:"目",mouth:"口"},seen=new Set();
   for(let i=0;i<5;i++){
    const img=p.locator("#originQuizPicture img");await img.waitFor({state:"visible"});
    const id=(await img.getAttribute("src")).split("/").pop().replace(".png","");
    const k=byId[id];assert.ok(k&&!seen.has(k));seen.add(k);
    assert.equal(await p.locator("#originQuizProgress").textContent(),(i+1)+" / 5 もん");
    const wrong=Object.values(byId).find(x=>x!==k);
    await p.locator('[data-quiz-kanji="'+wrong+'"]').click();assert.match(await p.locator("#originQuizStatus").textContent(),/もういちど/);
    await p.locator('[data-quiz-kanji="'+k+'"]').click();assert.match(await p.locator("#originQuizStatus").textContent(),/せいかい/);
    assert.equal(await p.locator(".origin-quiz-correct").textContent(),k);
    await p.locator("#originQuizNext").click();
   }
   assert.equal(seen.size,5);assert.match(await p.locator("#originQuizStatus").textContent(),/5もん ぜんぶ/);
   await p.locator("#originQuizStart").click();
   await p.locator("#originPack01").click();assert.ok(await p.locator("#originQuizBody").isHidden());
   await p.locator("#originQuizStart").click();
   await p.locator("#originQuizPicture img").waitFor({state:"visible"});
   assert.ok((await p.locator("#originQuizPicture img").getAttribute("src")).startsWith("./data/origins/images/"));
   await p.locator("#originPack02").click();assert.ok(await p.locator("#originQuizBody").isHidden());
   await p.locator('[data-origin-kanji="口"]').click();
   await p.locator("#originOpenStudy").click();assert.equal(await p.locator("#selectedKanji").textContent(),"口");
   assert.equal(await p.locator("#originPack02").getAttribute("aria-pressed"),"true");
   await p.locator("#query").fill("月");assert.equal(await p.locator("#originPack01").getAttribute("aria-pressed"),"true");
   assert.equal(await p.locator("#originTitle").textContent(),"月の成り立ち");
   assert.ok(await p.locator("#originWorkControls").isVisible());
   await p.locator("#query").fill("木");assert.equal(await p.locator("#originPack02").getAttribute("aria-pressed"),"true");
   assert.equal(await p.locator("#originTitle").textContent(),"木の成り立ち");
   await p.locator("#originPack01").click();await p.locator("#originWorkControls summary").click();
   await p.evaluate(()=>{window.__printed=0;window.print=()=>window.__printed++;});
   await p.locator("#originWorkPrint").click();await p.waitForFunction(()=>window.__printed===1&&document.querySelectorAll(".origin-work-page").length===2);
   assert.deepEqual(await p.locator(".origin-work-page[data-kind=student] [data-origin-work-kanji]").evaluateAll(es=>es.map(e=>e.dataset.originWorkKanji)),["日","月","山","川","火"]);
   await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);await p.close();
  }
  const noGlyph=await browser.newPage();await noGlyph.route("**/collection-02/images/tree.png",r=>r.fulfill({status:404,body:""}));
  await noGlyph.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("木"));
  await noGlyph.waitForFunction(()=>document.getElementById("originPack02").getAttribute("aria-pressed")==="true"&&document.getElementById("originImageStatus").textContent.includes("同梱画像がありません"));
  await noGlyph.locator("#originReveal").click();assert.ok(await noGlyph.locator("#originAnswer").isVisible());assert.ok(await noGlyph.locator("#originWorkControls").isHidden());
  await noGlyph.locator("#originQuizStart").click();
  // The missing tree question may occur at any position. Skip only that unavailable raster.
  let skipped=0;
  for(let i=0;i<5;i++){
   await noGlyph.waitForFunction(()=>!document.getElementById("originQuizNext").hidden||[...document.querySelectorAll("#originQuizChoices button")].some(b=>!b.disabled));
   const src=await noGlyph.locator("#originQuizPicture img").getAttribute("src");
   const id=src.split("/").pop().replace(".png","");
   if(id==="tree"){skipped++;assert.match(await noGlyph.locator("#originQuizStatus").textContent(),/よめませんでした/);}
   else{const k={water:"水",person:"人",eye:"目",mouth:"口"}[id];await noGlyph.locator('[data-quiz-kanji="'+k+'"]').click();}
   await noGlyph.locator("#originQuizNext").click();
  }
  assert.equal(skipped,1);assert.match(await noGlyph.locator("#originQuizStatus").textContent(),/4もん.*1もん/);
  await noGlyph.close();
  const missing=await browser.newPage();
  await missing.route("**/data/origins/collection-02.json",r=>r.fulfill({status:200,contentType:"application/json",body:"{}"}));
  await missing.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("日"));
  await missing.waitForFunction(()=>document.getElementById("originPack02").textContent.includes("未読込"));
  assert.ok(await missing.locator("#originPack02").isDisabled());assert.ok(await missing.locator("#originContent").isVisible());
  await missing.locator("#originReveal").click();await missing.locator("#originSceneImage").waitFor({state:"visible"});
  assert.ok(await missing.locator("#originWorkControls").isVisible());await missing.close();
  console.log("Origins collections: 4 widths, review labels, exact set selection, preserved first workbook and invalid-second fallback passed");
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close();});
