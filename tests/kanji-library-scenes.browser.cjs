"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png",".webp":"image/webp"};
const server=http.createServer(async(req,res)=>{try{
 const p=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
 if(!p.startsWith(root+path.sep))throw Error("path");
 const body=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(body);
}catch{res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port;
 const manifest=JSON.parse(await fs.readFile(path.join(root,"data/origins/scenes-lock.json"),"utf8"));
 const available=await fs.readdir(path.join(root,"data/origins/scenes")).catch(()=>[]);
 const actual=available.length>0;
 if(actual)assert.deepEqual(available.sort(),manifest.entries.map(r=>r.file).sort());
 try{
  const out=process.env.KOTOBA_SCENES_QA_DIR;if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];
   page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>requests.push(r.url()));
   await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("日"));
   await page.locator("#originContent").waitFor({state:"visible"});
   assert.ok(await page.locator("#originSceneQuestion").isVisible());assert.ok(await page.locator("#originSceneImage").isHidden());
   // Collection 06 deliberately loads its illustrated answer choices immediately.
   // The original reveal-only scene viewers must still make no pre-reveal requests.
   assert.equal(requests.filter(u=>/^\/data\/origins\/(?:collection-02\/)?scenes\//.test(new URL(u).pathname)).length,0);
   for(const r of manifest.entries){
    await page.locator('[data-origin-kanji="'+r.kanji+'"]').click();
    assert.ok(await page.locator("#originAnswer").isHidden());
    assert.ok(await page.locator("#originSceneQuestion").isVisible());
    await page.locator("#originReveal").click();
    assert.ok(await page.locator("#originAnswer").isVisible());
    assert.ok(await page.locator("#originSceneQuestion").isHidden());
    if(actual){
     await page.locator("#originSceneImage").waitFor({state:"visible"});
     assert.deepEqual(await page.locator("#originSceneImage").evaluate(e=>[e.naturalWidth,e.naturalHeight]),[508,508]);
     assert.equal(await page.locator("#originSceneImage").getAttribute("src"),"./data/origins/scenes/"+r.file);
    }else{
     await page.waitForFunction(()=>document.getElementById("originSceneStatus").textContent.includes("未同梱"));
     assert.ok(await page.locator("#originSceneImage").isHidden());
    }
    await page.locator("#originAncient img").waitFor({state:"visible"});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
    if(out&&width===390&&r.id==="mountain")await page.locator("#originPanel").screenshot({path:path.join(out,"origins-scene-mobile.png")});
    await page.locator("#originReveal").click();assert.ok(await page.locator("#originSceneImage").isHidden());
   }
   await page.route("**/data/origins/scenes/*.webp",route=>route.fulfill({status:404,body:""}));
   await page.locator('[data-origin-kanji="月"]').click();await page.locator("#originReveal").click();
   await page.waitForFunction(()=>document.getElementById("originSceneStatus").textContent.includes("未同梱"));
   assert.ok(await page.locator("#originAnswer").isVisible());
   await page.locator("#originOpenStudy").click();assert.equal(await page.locator("#selectedKanji").textContent(),"月");
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);await page.close();
  }
  console.log("Scene viewer: 4 widths, "+(actual?"real WebP files":"missing-artwork fallback")+", reveal, navigation, no storage passed");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
