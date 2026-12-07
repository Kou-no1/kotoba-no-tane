"use strict";
// Optional real-browser regression test. Run after installing Playwright and Chromium.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.join(__dirname,"..");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml"};
const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,"http://127.0.0.1"),name=u.pathname==="/"?"/index.html":u.pathname;
  const file=path.resolve(root,"."+decodeURIComponent(name));
  if(!file.startsWith(root+path.sep))throw Error("path");
  const body=await fs.readFile(file);res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});res.end(body);
 }catch{res.writeHead(404);res.end("Not found");}
});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const origin="http://127.0.0.1:"+server.address().port,browser=await chromium.launch({headless:true});
 const draft=page=>page.evaluate(()=>JSON.parse(localStorage.getItem("kotoba-test-draft-v1")));
 const errors=[];
 const click=(page,selector)=>page.locator(selector).click();
 try{
  for(const viewport of [{width:1440,height:900},{width:1024,height:768},{width:390,height:844}]){
   const context=await browser.newContext({viewport}),page=await context.newPage();
   page.on("pageerror",e=>errors.push(e.message));
   page.on("dialog",d=>d.accept());
   await page.route("https://kanjiapi.dev/**",route=>route.fulfill({contentType:"application/json",body:"[]"}));
   await page.goto(origin+"/test.html");
   await page.waitForFunction(()=>document.querySelectorAll("#testPages .sheet").length>0);
   await click(page,'[data-quick="50"]');
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem("kotoba-test-draft-v1")).quiz.config.count===50);
   let s=await draft(page);
   assert.equal(s.quiz.questions.filter(Boolean).length,50);
   assert.equal(new Set(s.quiz.questions.map(q=>q.word.w)).size,50);
   assert.equal(s.layout.paper,"A3");
   assert.equal(s.layout.orientation,"landscape");
   assert.equal(s.layout.direction,"vertical");
   assert.equal(await page.locator('#testPages .sheet[data-kind="problems"] .q-item').count(),50);
   assert.equal(await page.locator('#testPages .sheet[data-kind="answers"] .q-item').count(),50);
   const count=await page.locator('#testPages .sheet[data-kind="problems"]').count();
   const printDisabled=await page.locator("#printTest").isDisabled();
   assert.equal(printDisabled,false,"A3 vertical test must fit across its pages");
   const cellWidth=await page.locator(".sheet .answer-cell").first().evaluate(e=>parseFloat(getComputedStyle(e).width));
   assert.ok(Math.abs(cellWidth-13*96/25.4)<2,"13mm answer cell must be preserved");
   const horizontalOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
   assert.equal(horizontalOverflow,false,"page UI overflows at "+viewport.width);
   console.log("A3/50/vertical",viewport.width,"px:",count,"problem pages");
   await page.locator("#saveName").fill("50問 ブラウザ検証");
   await click(page,'[data-action="save"]');
   await click(page,'[data-review="0"]');
   await click(page,'[data-review="2"]');
   const old=await draft(page),wanted=[old.quiz.questions[0],old.quiz.questions[2]].map(q=>q.answer);
   await page.reload();
   assert.equal((await draft(page)).review.length,2);
   assert.equal(await page.locator('[data-review][aria-pressed="true"]').count(),2);
   await click(page,'[data-action="review-test"]');
   s=await draft(page);
   assert.equal(s.quiz.config.count,2);
   assert.deepEqual(s.quiz.questions.map(q=>q.answer),wanted);
   assert.equal(s.review.length,0);
   assert.equal(await page.locator('#testPages .sheet[data-kind="problems"] .q-item').count(),2);
   // Check each independent direction combination on a short test.
   for(const paper of ["A4","A3"])for(const orientation of ["portrait","landscape"])for(const direction of ["vertical","horizontal"]){
    await click(page,'[data-layout="paper"][data-value="'+paper+'"]');
    await click(page,'[data-layout="orientation"][data-value="'+orientation+'"]');
    await click(page,'[data-layout="direction"][data-value="'+direction+'"]');
    assert.equal(await page.locator("#printTest").isDisabled(),false);
    const pages=await page.locator("#testPages .sheet").count();
    assert.ok(pages>=2);
   }
   if(viewport.width===1440){
    await page.emulateMedia({media:"print"});
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
    assert.equal(pdf.subarray(0,4).toString(),"%PDF");
    await page.emulateMedia({media:"screen"});
   }
   await click(page,'[data-action="practice"]');
   await page.waitForURL("**/index.html");
   const selected=await page.evaluate(()=>JSON.parse(localStorage.getItem("kotoba-v1")));
   assert.equal(selected.selected.length,2);
   assert.ok(selected.kanji.length>=1);
   assert.equal(await page.locator(".modeSwitch a[href='./test.html']").count(),1);
   await context.close();
  }
  assert.deepEqual(errors,[]);
  console.log("Browser regression checks passed");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
