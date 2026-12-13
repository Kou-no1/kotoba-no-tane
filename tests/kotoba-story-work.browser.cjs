"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{execFileSync}=require("node:child_process"),{chromium}=require("playwright"),C=require("../kotoba-story-core.js");
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),illustrated=["park","salad","rainy","letter","train","moon","fish","music"],types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const data=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(data);}catch(_){res.writeHead(404);res.end();}});
async function main(){
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,browser=await chromium.launch();
 try{
  const ctx=await browser.newContext({viewport:{width:1440,height:900}});const external=[],errors=[];await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});const p=await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));
  await p.goto(origin+"/kotoba-story.html");await p.locator("#storyWorkMenu").click();await p.locator("#storySelect button").first().waitFor();assert.equal(await p.locator("#storySelect button").count(),8);
  const keys={"kotoba-v1":"old","kotoba-test-draft-v1":"draft","kotoba-test-library-v1":"test","kotoba-play-v1":"language"};await p.evaluate(keys=>{for(const [k,v] of Object.entries(keys))localStorage.setItem(k,v);},keys);
  let pdfCount=0,singleCount=0;
  for(const s of C.catalogue()){
   await p.locator('#storySelect [data-story="'+s.id+'"]').click();
   const student=p.locator('[data-role="student"]'),adult=p.locator('[data-role="answer"]');assert.equal(await student.getAttribute("data-story"),s.id);const task=C.make(s.id,Number(await student.getAttribute("data-seed")));
   assert.deepEqual(await student.locator(".text-block p").allTextContents(),task.sentences);assert.deepEqual(await adult.locator(".text-block p").allTextContents(),task.sentences);
   assert.equal(await student.locator(".work-question").count(),3);
   assert.deepEqual(await student.locator(".order-card").evaluateAll(es=>es.map(e=>e.dataset.event)),task.questions[3].options.map(o=>o.id));
   assert.deepEqual(await adult.locator("[data-event]").evaluateAll(es=>es.map(e=>e.dataset.event)),["e0","e1","e2"]);
   for(let i=0;i<3;i++){const q=task.questions[i],j=q.options.findIndex(o=>o.id===q.answer[0]);assert.deepEqual(await student.locator('[data-question="'+q.id+'"] [data-option]').evaluateAll(es=>es.map(e=>e.dataset.option)),q.options.map(o=>o.id));assert.ok((await adult.locator('[data-question="'+q.id+'"]').textContent()).includes(["ア","イ","ウ"][j]+"　"+q.options[j].text));}
   const imgs=student.locator(".scene");assert.equal(await imgs.count(),illustrated.includes(s.id)?3:0);await imgs.evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));if(!es.every(e=>e.naturalWidth===508&&e.naturalHeight===508))throw Error("Image decode");});
   for(const mono of [false,true])for(const listen of [false,true]){
    await p.locator("#mono").setChecked(mono);await p.locator("#listenOnly").setChecked(listen);assert.equal(await student.locator(".text-block p").count(),listen?0:3);assert.deepEqual(await adult.locator(".text-block p").allTextContents(),task.sentences);assert.equal(await p.locator("body").evaluate(el=>el.classList.contains("mono")),mono);
    await p.evaluate(()=>document.fonts.ready);await student.locator(".scene").evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));if(!es.every(e=>e.naturalWidth===508&&e.naturalHeight===508))throw Error("Image decode before PDF");});await p.emulateMedia({media:"print"});const filename=path.join(out,s.id+(listen?"-listen":"-read")+(mono?"-mono":"-color")+".pdf");await p.pdf({path:filename,preferCSSPageSize:true,printBackground:true});
    const info=execFileSync("pdfinfo",[filename],{encoding:"utf8"});assert.match(info,/^Pages:\s+2\s*$/m,s.id+" must fit two pages");assert.match(info,/^Page size:.*\(A4\)/m);
    if(mono===listen)execFileSync("pdftoppm",["-r","85","-png",filename,filename.replace(/\.pdf$/,"")]);pdfCount++;await p.emulateMedia({media:"screen"});
    await p.locator("#listenOnly").setChecked(false);
   }
   await p.locator("#mono").setChecked(false);
   for(const scope of ["student","answer"]){
    await p.locator('input[name="scope"][value="'+scope+'"]').check();
    assert.equal(await student.isVisible(),scope==="student");assert.equal(await adult.isVisible(),scope==="answer");
    await p.evaluate(()=>document.fonts.ready);if(scope==="student")await student.locator(".scene").evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));});
    await p.emulateMedia({media:"print"});const filename=path.join(out,s.id+"-"+scope+"-only.pdf");await p.pdf({path:filename,preferCSSPageSize:true,printBackground:true});
    const info=execFileSync("pdfinfo",[filename],{encoding:"utf8"});assert.match(info,/^Pages:\s+1\s*$/m,s.id+" "+scope+" must fit one page");assert.match(info,/^Page size:.*\(A4\)/m);singleCount++;await p.emulateMedia({media:"screen"});
   }
   await p.locator('input[name="scope"][value="both"]').check();assert.ok(await student.isVisible()&&await adult.isVisible());
  }
  await p.evaluate(()=>{window.__prints=0;window.print=()=>window.__prints++;});await p.locator("#print").click();await p.waitForFunction(()=>window.__prints===1);
  assert.deepEqual(await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(keys)),keys);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);await ctx.close();
  for(const width of [320,390,1024]){const p=await browser.newPage({viewport:{width,height:900}});await p.goto(origin+"/kotoba-story-work.html?story=fish");await p.locator(".work-page").first().waitFor();assert.equal(await p.locator('[data-role="student"]').getAttribute("data-story"),"fish");assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);await p.close();}
  const p2=await browser.newPage();await p2.route("**/story-scenes/*.webp",r=>r.fulfill({status:404,body:""}));await p2.goto(origin+"/kotoba-story-work.html?story=fish");await p2.waitForFunction(()=>document.querySelectorAll(".order-card").length===3&&document.querySelectorAll(".scene").length===0);assert.equal(await p2.locator(".event-label").count(),3);await p2.close();
  console.log("Story worksheet PASS: 8 stories, "+pdfCount+" A4 two-page PDFs (all four read/listen and color/mono combinations), "+singleCount+" one-page PDFs (student or answer only), exact answer order, missing-image fallback and storage isolation");
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});