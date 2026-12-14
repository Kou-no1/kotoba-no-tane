"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright"),C=require("../kotoba-learning-core.js");
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png",".json":"application/json",".svg":"image/svg+xml"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const data=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(data);}catch(_){res.writeHead(404);res.end();}});
const sentinel={"kotoba-v1":"old","kotoba-test-draft-v1":"draft","kotoba-test-library-v1":"test","kotoba-play-v1":"language"};
async function main(){await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,b=await chromium.launch();let views=0,links=0;
try{for(const width of [320,390,768,1440]){
 const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:"reduce"}),external=[],errors=[];
 await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 const p=await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));await p.goto(origin+"/kotoba-learning.html");
 await p.locator("#areaButtons button").first().waitFor();
 await p.evaluate(values=>{for(const [k,v] of Object.entries(values))localStorage.setItem(k,v);},sentinel);
 assert.equal(await p.locator("#areaButtons button").count(),6);
 for(const area of ["all",...C.domains().map(d=>d.id)])for(const style of ["all","picture","text","paper"]){
  await p.locator('button[data-area="'+area+'"]').click();await p.locator('button[data-style="'+style+'"]').click();
  const v=C.select(area,style),want=v.domains.filter(d=>d.activities.length);
  assert.equal(await p.locator('button[data-area][aria-pressed="true"]').getAttribute("data-area"),area);assert.equal(await p.locator('button[data-style][aria-pressed="true"]').getAttribute("data-style"),style);
  assert.equal(await p.locator("button[data-area][aria-pressed=true]").count(),1);assert.equal(await p.locator("button[data-style][aria-pressed=true]").count(),1);assert.equal(await p.locator("#results").getAttribute("aria-pressed"),null);assert.equal(await p.locator("#results").getAttribute("data-area"),area);assert.equal(await p.locator("#results").getAttribute("data-style"),style);
  assert.equal(await p.locator("#empty").isVisible(),v.activities.length===0);assert.ok((await p.locator("#selectionStatus").textContent()).includes(v.activities.length+"教材"));assert.ok((await p.locator("#resultCount").textContent()).startsWith(v.activities.length+"教材"));assert.ok(await p.locator("#resultCount").evaluate(e=>e.getBoundingClientRect().top>=document.getElementById("resultsTitle").getBoundingClientRect().bottom));
  assert.deepEqual(await p.locator(".domain-group").evaluateAll(es=>es.map(e=>e.dataset.domain)),want.map(d=>d.id));
  for(const d of want){const cards=p.locator('[data-domain="'+d.id+'"] .activity-card');assert.deepEqual(await cards.evaluateAll(es=>es.map(e=>[e.dataset.activity,e.getAttribute("href")])),d.activities.map(a=>[a.id,a.href]));}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
  assert.ok(await p.locator("#areaButtons button").evaluateAll(es=>es.every(e=>e.getBoundingClientRect().height>=48)));views++;
 }
 await p.locator('button[data-area="kanji"]').click();await p.locator('button[data-style="picture"]').click();await p.locator("#clearArea").click();assert.equal(await p.locator("#results").getAttribute("data-area"),"all");assert.equal(await p.locator("#results").getAttribute("data-style"),"picture");assert.equal(await p.evaluate(()=>document.activeElement.id),"allAreas");await p.locator('button[data-area="kanji"]').click();await p.locator("#clearFormat").click();assert.equal(await p.locator("#results").getAttribute("data-style"),"all");
 await p.locator("#reset").click();assert.equal(await p.locator(".activity-card").count(),34);await p.locator("#showResults").click();assert.equal(await p.evaluate(()=>document.activeElement.id),"resultsTitle");
 await p.locator("#mapQuery").fill("どっかい");assert.ok((await p.locator("#selectionStatus").textContent()).includes("どっかい"));
 assert.deepEqual(await p.locator(".activity-card").evaluateAll(es=>[...new Set(es.map(e=>e.dataset.activity))]),C.select("all","all","どっかい").activities.map(a=>a.id));
 assert.equal(new URL(p.url()).searchParams.get("q"),"どっかい");await p.locator("#mapQuery").focus();await p.locator("#mapQuery").evaluate(e=>e.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",isComposing:true,bubbles:true})));assert.equal(await p.evaluate(()=>document.activeElement.id),"mapQuery");await p.locator("#mapQuery").press("Enter");assert.equal(await p.evaluate(()=>document.activeElement.id),"resultsTitle");
 await p.reload();await p.locator("#areaButtons button").first().waitFor();assert.equal(await p.locator("#mapQuery").inputValue(),"どっかい");
 await p.locator('button[data-area="read"]').click();await p.locator('button[data-style="paper"]').click();
 assert.deepEqual(await p.locator(".activity-card").evaluateAll(es=>es.map(e=>e.dataset.activity)),["storywork","readingwork"]);
 await p.locator("#mapQuery").fill("ない教材123");assert.equal(await p.locator("#empty").isVisible(),true);await p.locator("#clearSearchEmpty").click();assert.equal(await p.locator("#mapQuery").inputValue(),"");
 await p.locator("#reset").click();await p.locator('button[data-query="しりとり"]').click();assert.equal(await p.locator(".activity-card").count(),2);assert.equal(new URL(p.url()).searchParams.get("q"),"しりとり");
 await p.locator("#clearQuery").click();assert.equal(await p.locator(".activity-card").count(),34);await p.locator("#mapQuery").fill("存在しない教材123");assert.equal(await p.locator("#clearFormat").isVisible(),false);assert.match(await p.locator("#emptyTitle").textContent(),/ことばに 合う/);await p.locator("#clearSearchEmpty").click();assert.equal(await p.locator(".activity-card").count(),34);assert.equal(new URL(p.url()).searchParams.has("q"),false);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
 await p.locator(".activity-visual img").evaluateAll(async es=>{for(const e of es){e.loading="eager";}await Promise.all(es.map(e=>e.decode()));});assert.ok(await p.locator(".activity-visual img").evaluateAll(es=>es.every(e=>e.naturalWidth>0)));
 if(width===390||width===1440)await p.screenshot({path:path.join(out,"learning-map-"+width+".png"),fullPage:true});
 if(width===390)for(const a of C.activities()){const r=await ctx.request.get(new URL(a.href,origin+"/kotoba-learning.html").href);assert.equal(r.status(),200,a.href);assert.match(r.headers()["content-type"],/text\/html/);links++;}
 assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))),sentinel);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();
 const nav=await b.newContext({viewport:{width,height:900}}),n=await nav.newPage();
 await n.goto(origin+"/kanji-home.html?grade=4");await n.locator('[data-home-grade="4"][aria-pressed="true"]').waitFor();assert.ok(await n.locator(".purpose").first().evaluate(e=>e.getBoundingClientRect().top<600));
 await n.locator("#learningMapQuick").click();await n.locator("#areaButtons button").first().waitFor();assert.match(n.url(),/kotoba-learning\.html/);await n.goto(origin+"/kanji-home.html?grade=4");await n.locator("#learningMapHome").click();await n.locator("#areaButtons button").first().waitFor();
 await n.goto(origin+"/kotoba-play.html");await n.locator("#learningMapPlay").click();await n.locator("#areaButtons button").first().waitFor();assert.match(n.url(),/kotoba-learning\.html/);
 await nav.close();
}
const p=await b.newPage({viewport:{width:390,height:900}});
await p.goto(origin+"/kotoba-learning.html?area=read&style=paper");await p.locator(".activity-card").first().waitFor();assert.deepEqual(await p.locator(".activity-card").evaluateAll(es=>es.map(e=>e.dataset.activity)),["storywork","readingwork"]);
await p.locator(".activity-card[data-activity=readingwork]").click();await p.locator("#workSelect button").first().waitFor();assert.match(p.url(),/kotoba-reading-work\.html/);
await p.goto(origin+"/kotoba-learning.html?area=bad&style=bad");await p.locator(".activity-card").first().waitFor();assert.equal(await p.locator(".activity-card").count(),34);
await p.route("**/*",r=>/\.webp$/.test(new URL(r.request().url()).pathname)?r.fulfill({status:404,body:""}):r.continue());await p.goto(origin+"/kotoba-learning.html?area=listen&style=picture");await p.locator(".activity-card").first().waitFor();await p.locator(".activity-visual img").evaluateAll(es=>{for(const e of es)e.loading="eager";});await p.waitForFunction(()=>document.querySelectorAll(".activity-visual img").length===0);assert.ok(await p.locator('.activity-card[data-activity="listen"]').isVisible());await p.close();
console.log("Learning map browser PASS: "+views+" filter views, "+links+" live local entry links, 4 widths, home geometry, navigation, image fallback, no storage changes");
}finally{await b.close();server.close();}}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
