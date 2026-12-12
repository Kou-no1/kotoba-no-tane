"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{execFileSync}=require("node:child_process"),{chromium}=require("playwright"),C=require("../kotoba-reading-work-core.js");
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);const types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const bytes=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(bytes);}catch(_){if(!res.headersSent)res.writeHead(404);res.end();}});
const sentinels={"kotoba-v1":"a","kotoba-test-draft-v1":"b","kotoba-test-library-v1":"c","kotoba-play-v1":"d"};
async function main(){await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,b=await chromium.launch();let pdfs=0;try{
 const ctx=await b.newContext({viewport:{width:1440,height:900}}),errors=[],external=[];
 await ctx.addInitScript(values=>{for(const [k,v] of Object.entries(values))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);},sentinels);
 await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 const p=await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));
 for(const [kind,page] of [["reading","kotoba-reading.html"],["explain","kotoba-explain.html"]]){await p.goto(origin+"/"+page);await p.locator("#readingWorkMenu").click();await p.locator("#workSelect button").first().waitFor();assert.equal(await p.locator(".kind-buttons [aria-pressed=true]").getAttribute("data-kind"),kind);assert.equal(await p.locator("#workSelect button").count(),6);}
 await p.goto(origin+"/kotoba-reading-work.html?kind=reading&text=park&seed=42");await p.locator(".work-page").first().waitFor();assert.equal(await p.locator('[data-role="student"]').getAttribute("data-seed"),"42");
 for(const t of C.catalogue()){
  await p.locator('.kind-buttons [data-kind="'+t.kind+'"]').click();await p.locator('#workSelect [data-text="'+t.id+'"]').click();
  const w=C.make(t.kind,t.id),student=p.locator('[data-role="student"]'),answer=p.locator('[data-role="answer"]');
  assert.equal(await student.getAttribute("data-seed"),String(w.seed));assert.equal(await answer.getAttribute("data-seed"),String(w.seed));
  assert.deepEqual(await student.locator(".line-text").allTextContents(),w.paragraphs.flat());assert.deepEqual(await answer.locator(".line-text").allTextContents(),w.paragraphs.flat());
  assert.equal(await student.locator(".evidence-write").count(),w.student.filter(q=>q.needsEvidence).length);assert.equal(await student.locator(".writing-line").count(),3);assert.equal(await student.locator(".answer-support,.sample-text,.answer-detail").count(),0);
  for(const q of w.student){assert.deepEqual(await student.locator('[data-question="'+q.id+'"] [data-option]').evaluateAll(es=>es.map(e=>e.dataset.option)),q.options.map(o=>o.id));}
  for(const [i,q] of w.answer.entries()){const r=answer.locator('[data-question="'+q.id+'"]');assert.equal(await r.locator(".answer-detail").textContent(),(i+1)+". "+q.label+"　"+q.text);assert.deepEqual(await r.locator("[data-evidence]").allTextContents(),q.evidence.map(e=>e.number+"ばん　"+e.text));}
  assert.deepEqual(await answer.locator(".sample-text p").allTextContents(),w.example);
  // Check both color modes, as well as each independently selected sheet.
  for(const [scope,mono] of [["both",false],["both",true],["student",false],["answer",false]]){
   await p.locator('input[name="scope"][value="'+scope+'"]').check();await p.locator("#mono").setChecked(mono);assert.equal(await student.isVisible(),scope!=="answer");assert.equal(await answer.isVisible(),scope!=="student");
   await p.evaluate(()=>document.fonts.ready);await p.emulateMedia({media:"print"});const file=path.join(out,t.kind+"-"+t.id+"-"+scope+(mono?"-mono":"-color")+".pdf");await p.pdf({path:file,preferCSSPageSize:true,printBackground:true});const info=execFileSync("pdfinfo",[file],{encoding:"utf8"});assert.match(info,new RegExp("^Pages:\\s+"+(scope==="both"?2:1)+"\\s*$","m"),file);assert.match(info,/^Page size:.*\(A4\)/m);pdfs++;
   if(scope==="both"&&!mono)execFileSync("pdftoppm",["-r","85","-png",file,file.replace(/\.pdf$/,"")]);
   await p.emulateMedia({media:"screen"});
  }
  await p.locator('input[name="scope"][value="both"]').check();
 }
 await p.evaluate(()=>{window.__prints=0;window.print=()=>window.__prints++;});await p.locator("#print").click();await p.waitForFunction(()=>window.__prints===1);assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))),sentinels);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);await ctx.close();
 for(const width of [320,390,768,1440]){const page=await b.newPage({viewport:{width,height:900}});await page.goto(origin+"/kotoba-reading-work.html?kind=explain&text=umbrella");await page.locator(".work-page").first().waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);if(width===390)await page.screenshot({path:path.join(out,"reading-work-mobile.png"),fullPage:true});await page.close();}
 // Reuse the exact completed online question order, not a newly shuffled key.
 const p2=await b.newPage();for(const [kind,page,id,core] of [["reading","kotoba-reading.html","park",require("../kotoba-reading-core.js")],["explain","kotoba-explain.html","library",require("../kotoba-explain-core.js")]]){await p2.goto(origin+"/"+page+"?"+(kind==="reading"?"story":"text")+"="+id+"&seed=42");const task=core.make(id,42);for(const [i,q] of task.questions.entries()){await p2.locator('[data-option="'+q.answer+'"]').click();if(kind==="reading"||i===1)await p2.locator('[data-sentence="'+q.evidence[0]+'"]').click();await p2.locator("#next").click();}assert.ok(await p2.locator("#finish").isVisible());await p2.locator("#readingWorkFinish").click();await p2.locator(".work-page").first().waitFor();assert.equal(await p2.locator('[data-role="student"]').getAttribute("data-seed"),"42");}
 await p2.close();console.log("Reading worksheets browser PASS: "+pdfs+" PDFs (24 two-page, 24 one-page), 12 titles, four widths, exact answer/evidence correspondence, completed-task links, storage isolation");
 }finally{await b.close();server.close();}}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
