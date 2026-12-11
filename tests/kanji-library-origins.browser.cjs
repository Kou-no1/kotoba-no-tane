"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png"};
const server=http.createServer(async(req,res)=>{try{
 const p=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
 if(!p.startsWith(root+path.sep))throw Error("path");
 const body=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(body);
}catch{res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port;
 try{
  const out=process.env.KOTOBA_ORIGINS_QA_DIR;if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   if(process.env.KOTOBA_ORIGINS_ASSETS!=="1")await page.route("**/data/origins/images/*.png",route=>route.fulfill({status:404,body:""}));
   await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("日"));
   await page.locator("#originContent").waitFor({state:"visible"});
   await page.locator("#selectedKanji").waitFor({state:"visible"});
   assert.equal(await page.locator("#originChoices button").count(),5);
   assert.equal(await page.locator("#originTitle").textContent(),"日の成り立ち");
   assert.equal(await page.locator("#originModern path").count(),4);
   assert.ok(await page.locator("#originAnswer").isHidden());
   assert.match(await page.locator("#originProgress").textContent(),/1 \/ 5字目.*見た漢字 0 \/ 5字/);
   assert.ok(await page.locator("#originPrevious").isDisabled());
   assert.ok(await page.locator("#originNext").isEnabled());
   await page.locator("#originReveal").click();
   assert.match(await page.locator("#originProgress").textContent(),/見た漢字 1 \/ 5字/);
   await page.locator("#originReveal").click();
   await page.locator("#originReveal").click();
   assert.match(await page.locator("#originProgress").textContent(),/見た漢字 1 \/ 5字/);
   await page.locator("#originNext").click();
   assert.equal(await page.locator("#originTitle").textContent(),"月の成り立ち");
   assert.ok(await page.locator("#originAnswer").isHidden());
   assert.match(await page.locator("#originProgress").textContent(),/2 \/ 5字目.*見た漢字 1 \/ 5字/);
   await page.locator("#originPrevious").click();
   assert.equal(await page.locator("#originTitle").textContent(),"日の成り立ち");
   assert.ok(await page.locator("#originPrevious").isDisabled());
   for(const k of ["日","月","山","川","火"]){
    await page.locator('[data-origin-kanji="'+k+'"]').click();
    if(process.env.KOTOBA_ORIGINS_ASSETS==="1"){
     await page.locator("#originAncient img").waitFor({state:"visible"});
     assert.equal(await page.locator("#originAncient img").evaluate(e=>e.naturalWidth),600);
    }else{
     await page.waitForFunction(()=>document.getElementById("originImageStatus").textContent.includes("同梱画像がありません"));
    }
    assert.ok(await page.locator("#originAnswer").isHidden());
    await page.locator("#originReveal").click();assert.ok(await page.locator("#originAnswer").isVisible());
    assert.match(await page.locator("#originMotif").textContent(),/もとになった形/);
    assert.match(await page.locator("#originAssetLink").getAttribute("href"),/^https:\/\/commons\.wikimedia\.org\//);
    await page.locator("#originReveal").click();assert.ok(await page.locator("#originAnswer").isHidden());
   }
   assert.ok(await page.locator("#originNext").isDisabled());
   assert.match(await page.locator("#originProgress").textContent(),/見た漢字 5 \/ 5字.*全部の説明/);
   await page.locator('[data-origin-kanji="月"]').click();await page.locator("#originReveal").click();
   if(out&&width===390)await page.locator("#originPanel").screenshot({path:path.join(out,"origins-mobile.png")});
   await page.locator("#originOpenStudy").click();assert.equal(await page.locator("#selectedKanji").textContent(),"月");
   await page.locator("#query").fill("海");assert.match(await page.locator("#originStatus").textContent(),/未収録/);
   assert.equal(await page.locator("#strokeCount").textContent(),"9画");
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   await page.reload();await page.locator("#originContent").waitFor({state:"visible"});
   assert.match(await page.locator("#originProgress").textContent(),/見た漢字 0 \/ 5字/);
   assert.deepEqual(errors,[]);await page.close();
  }
  const p=await browser.newPage();
  await p.route("**/data/origins/catalogue.json",route=>route.fulfill({status:200,contentType:"application/json",body:"{}"}));
  await p.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
  await p.waitForFunction(()=>document.getElementById("originStatus").textContent.includes("読み込めません"));
  assert.ok(await p.locator("#originContent").isHidden());
  await p.locator("#next").click();assert.equal(await p.locator("#diagram path").count(),10);await p.close();
  console.log("Historical forms pilot: 4 widths, source links, navigation and unavailable-data fallback passed");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
