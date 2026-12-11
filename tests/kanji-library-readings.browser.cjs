"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{
 const p=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
 if(!p.startsWith(root+path.sep))throw Error("path");
 const body=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(body);
}catch{res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port;
 try{
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
   await page.waitForFunction(()=>!document.getElementById("searchReadings").disabled);
   assert.equal(await page.locator("#selectedKanji").textContent(),"海");
   assert.equal(await page.locator("#onReadings button").textContent(),"カイ");
   assert.equal(await page.locator("#kunReadings button").textContent(),"うみ");
   assert.match(await page.locator("#readingStatus").textContent(),/学校段階は未分類/);
   await page.locator("#onReadings button").click();
   assert.equal(await page.locator("#searchReadings").getAttribute("aria-pressed"),"true");
   assert.equal(await page.locator("#query").inputValue(),"カイ");
   assert.ok(await page.locator('[data-kanji="海"]').isVisible());
   await page.locator("#query").fill("ｳﾐ");
   assert.ok(await page.locator('[data-kanji="海"]').isVisible());
   await page.locator("#query").fill("かいがん");
   assert.ok(await page.locator("#empty").isVisible());
   await page.locator("#searchWords").click();
   assert.ok(await page.locator('[data-kanji="海"]').isVisible());
   await page.locator("#searchKanji").click();await page.locator("#query").fill("学");
   assert.equal(await page.locator("#onReadings button").textContent(),"ガク");
   assert.equal(await page.locator("#kunReadings button").textContent(),"まなぶ");
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);
   await page.close();
  }
  const p=await browser.newPage();
  await p.route("**/data/joyo/readings.json",route=>route.fulfill({status:200,contentType:"application/json",body:"{}"}));
  await p.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
  await p.waitForFunction(()=>document.getElementById("readingStatus").textContent.includes("未読込"));
  assert.ok(await p.locator("#searchReadings").isDisabled());
  assert.ok(await p.locator("#readingCards").isHidden());
  assert.equal(await p.locator("#strokeCount").textContent(),"9画");
  await p.locator("#next").click();
  assert.equal(await p.locator("#diagram path").count(),10);
  await p.close();
  console.log("Joyo reading browser checks passed at 4 widths; invalid data fallback passed");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
