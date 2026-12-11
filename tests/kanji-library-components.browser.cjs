"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);if(!p.startsWith(root+path.sep))throw Error("path");res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(await fs.readFile(p));}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port;
 try{
  const out=process.env.KOTOBA_COMPONENT_QA_DIR;if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
   await page.locator("#componentContent").waitFor({state:"visible"});
   const main=page.locator("#componentDiagram");
   assert.equal(await main.locator("path").count(),9);
   assert.equal(await page.locator(".component-card").count(),2);
   await page.locator('[data-component="0"]').click();
   assert.equal(await main.locator('[data-active="true"]').count(),3);
   assert.equal(await page.locator('[data-component="0"]').getAttribute("aria-pressed"),"true");
   await page.locator('[data-component="1"]').click();
   assert.equal(await main.locator('[data-active="true"]').count(),6);
   await page.locator("#componentAll").click();
   assert.equal(await main.locator('[data-active="true"]').count(),9);
   await page.locator("#componentRadicals").click();
   assert.equal(await main.locator('[data-active="true"]').count(),3);
   assert.match(await page.locator(".component-card").first().textContent(),/氵/);
   if(out)await page.locator("#componentPanel").screenshot({path:path.join(out,"sea-"+width+".png")});
   await page.locator("#query").fill("学");assert.equal(await page.locator("#selectedKanji").textContent(),"学");assert.equal(await page.locator(".component-card").count(),2);
   await page.locator("#query").fill("木");assert.equal(await page.locator(".component-card").count(),1);
   assert.match(await page.locator("#componentHint").textContent(),/一つのまとまり/);
   await page.locator("#query").fill("xyz");assert.ok(await page.locator("#componentPanel").isHidden());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);await page.close();
  }
  const page=await browser.newPage();
  await page.route("**/data/kanjivg/components.json",route=>route.fulfill({status:200,contentType:"application/json",body:"{}"}));
  await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
  await page.waitForFunction(()=>document.getElementById("componentStatus").textContent.includes("未読込"));
  assert.ok(await page.locator("#componentContent").isHidden());
  assert.equal(await page.locator("#strokeCount").textContent(),"9画");
  await page.locator("#next").click();assert.equal(await page.locator("#diagram path").count(),10);
  await page.close();
  console.log("Component observer browser checks passed at 4 viewport widths; invalid-data fallback passed");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
