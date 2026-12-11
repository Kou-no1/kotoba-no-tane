"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);if(!p.startsWith(root+path.sep))throw Error("path");const body=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(body);}catch{res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port;
 try{
  const out=process.env.KOTOBA_RELATED_QA_DIR;if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
   await page.locator("#relatedPanel").waitFor({state:"visible"});
   assert.equal(await page.locator("#relatedElements button").count(),2);
   assert.equal(await page.locator('[data-related-element="氵"]').getAttribute("aria-pressed"),"true");
   await page.locator("#relatedAll").click();
   assert.match(await page.locator("#relatedCount").textContent(),/43字/);
   assert.equal(await page.locator(".related-card").count(),12);
   await page.locator("#relatedMore").click();
   assert.equal(await page.locator(".related-card").count(),24);
   await page.locator('[data-related-element="毎"]').click();
   assert.equal(await page.locator(".related-card").count(),1);
   assert.equal(await page.locator('[data-related-kanji="梅"]').count(),1);
   assert.ok(await page.locator('[data-related-kanji="梅"] [data-active="true"]').count()>0);
   if(out)await page.locator("#relatedPanel").screenshot({path:path.join(out,"related-"+width+".png")});
   await page.locator('[data-related-kanji="梅"]').click();
   assert.equal(await page.locator("#selectedKanji").textContent(),"梅");
   assert.equal(await page.locator("#relatedKnown").getAttribute("aria-pressed"),"true");
   await page.locator("#query").fill("海");
   await page.locator("#componentRadicals").click();
   assert.equal(await page.locator("#componentAll").textContent(),"すべての部首を強調");
   await page.locator("#query").fill("xyz");
   assert.ok(await page.locator("#relatedPanel").isHidden());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);await page.close();
  }
  const page=await browser.newPage();
  await page.route("**/data/kanjivg/components.json",route=>route.fulfill({status:200,contentType:"application/json",body:"{}"}));
  await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
  await page.waitForFunction(()=>document.getElementById("componentStatus").textContent.includes("未読込"));
  assert.ok(await page.locator("#relatedPanel").isHidden());
  assert.equal(await page.locator("#strokeCount").textContent(),"9画");
  await page.close();
  console.log("Related component browser QA passed at 4 viewport widths");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
