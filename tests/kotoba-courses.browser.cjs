"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright"),C=require("../kotoba-courses-core.js");
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png",".json":"application/json",".svg":"image/svg+xml"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const d=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(d);}catch(_){res.writeHead(404);res.end();}});
const saved={"kotoba-v1":"old","kotoba-test-draft-v1":"draft","kotoba-test-library-v1":"test","kotoba-play-v1":"language"};
async function main(){await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,b=await chromium.launch();let routes=0,returns=0;
try{for(const width of [320,390,768,1440]){
 const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:"reduce"}),p=await ctx.newPage(),errors=[],external=[];
 await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 p.on("pageerror",e=>errors.push(e.message));await p.goto(origin+"/kotoba-learning.html");await p.locator("#coursesEntry").click();await p.locator("#courseCards a").first().waitFor();assert.equal(await p.locator("#courseCards a").count(),6);
 await p.evaluate(values=>{for(const [k,v] of Object.entries(values))localStorage.setItem(k,v);},saved);
 assert.equal(await p.locator("#goalButtons button").count(),6);
 assert.equal(await p.locator("#recommendationResult").isVisible(),false);await p.locator('button[data-preference="paper"]').click();assert.match(await p.locator("#recommendationStatus").textContent(),/紙を えらんだよ/);assert.equal(await p.locator("#recommendationResult").isVisible(),false);await p.locator("#clearRecommendation").click();
 for(const g of C.goals())for(const f of ["all","picture","text","paper"]){
  await p.locator('button[data-goal="'+g.id+'"]').click();await p.locator('button[data-preference="'+f+'"]').click();
  const expected=C.recommendation(g.id,f);
  assert.deepEqual(await p.locator("[data-recommend-step]").evaluateAll(es=>es.map(e=>[Number(e.dataset.recommendStep),e.getAttribute("href")])),expected.matches.map(m=>[m.step,m.href]));
  const broader=C.recommendation(g.id,"all");const fallback=!expected.available&&f!=="all"&&broader.available>0;assert.equal(await p.locator("#recommendationResult .course-secondary").count(),expected.available>0||fallback?1:0);assert.equal(await p.locator("#broadenRecommendation").count(),fallback?1:0);if(fallback)assert.equal(await p.locator("#broadenRecommendation").getAttribute("href"),broader.mapUrl);
  assert.equal(await p.locator('#goalButtons button[aria-pressed="true"]').count(),1);assert.equal(await p.locator('#preferredFormats button[aria-pressed="true"]').count(),1);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
 }
 await p.locator('button[data-goal="write"]').click();await p.locator('button[data-preference="paper"]').click();
 await p.locator('[data-recommend-step="3"]').click();await p.locator('#course[data-course="writing"][data-step="3"]:not([hidden])').waitFor();await p.locator(".back-courses").click();await p.locator("#goalButtons button").first().waitFor();
 await p.goto(origin+"/kotoba-learning.html?area=read&style=paper");await p.locator("#areaButtons button").first().waitFor();await p.locator("#coursesEntry").click();await p.locator("#recommendationResult").waitFor();
 assert.equal(await p.locator('button[data-goal="read"]').getAttribute("aria-pressed"),"true");assert.equal(await p.locator('button[data-preference="paper"]').getAttribute("aria-pressed"),"true");assert.equal(await p.locator("[data-recommend-step]").count(),0);assert.match(await p.locator("#recommendationResult").textContent(),/ステップが ない/);
 await p.locator("#recommendationResult .course-secondary").click();await p.locator('#results[data-area="read"][data-style="paper"]').waitFor();assert.equal(await p.locator(".activity-card").count(),2);
 await p.locator("#coursesEntry").click();await p.locator("#recommendationResult").waitFor();await p.locator("#clearRecommendation").click();assert.equal(await p.locator("#recommendationResult").isVisible(),false);assert.equal(await p.locator("#courseCards a").count(),6);

 for(const c of width===390?C.catalogue():C.catalogue().filter(c=>c.id==="listening"||c.id==="writing")){
  await p.locator('[data-course="'+c.id+'"]').click();await p.locator("#courseTitle").waitFor();assert.equal(await p.locator("#courseTitle").textContent(),c.title);
  for(let i=1;i<=3;i++){
   const s=C.stepFor(c.id,i);await p.locator('#course[data-step="'+i+'"]:not([hidden])').waitFor();await p.locator('#openLesson[href="'+C.lessonUrl(c.id,i)+'"]').waitFor();assert.equal(await p.locator("#course").getAttribute("data-step"),String(i));assert.equal(await p.locator("#aim").textContent(),s.aim);assert.equal(await p.locator("#check").textContent(),s.check);assert.equal(await p.locator("#openLesson").getAttribute("href"),C.lessonUrl(c.id,i));assert.equal(await p.locator("#previous").isVisible(),i>1);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   if(width===390&&c.id==="reading"&&i===2)await p.screenshot({path:path.join(out,"course-reading-mobile.png"),fullPage:true});
   await p.locator("#openLesson").click();await p.locator("#courseReturn").waitFor();assert.equal(await p.locator("#courseReturn").getAttribute("href"),C.courseUrl(c.id,i));
   await p.locator("#courseReturn").click();await p.locator('#course[data-step="'+i+'"]:not([hidden])').waitFor();await p.locator('#openLesson[href="'+C.lessonUrl(c.id,i)+'"]').waitFor();assert.equal(await p.locator("#course").getAttribute("data-step"),String(i));returns++;await p.locator("#next").click();routes++;
  }
  await p.locator("#review").waitFor();assert.equal(await p.locator("#reviewPosition").textContent(),"ふりかえり｜3ステップの あとに");assert.equal(await p.locator("#steps [aria-current]").count(),0);assert.equal(await p.locator("#reflection").textContent(),c.reflection);const goal=C.goals().find(g=>C.recommendation(g.id,"all")?.courseId===c.id);assert.equal(await p.locator("#reviewMore").count(),goal?1:0);if(goal)assert.equal(await p.locator("#reviewMore").getAttribute("href"),C.recommendation(goal.id,"all").mapUrl);await p.locator('#steps [data-step="2"]').click();await p.locator('#course[data-step="2"]:not([hidden])').waitFor();assert.equal(await p.locator("#course").getAttribute("data-step"),"2");await p.locator(".back-courses").click();await p.locator("#courseCards a").first().waitFor();
 }
 // Course interactions never write progress. The old fixture keys may be read by legacy apps.
 assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))),saved);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();
}
const p=await b.newPage({viewport:{width:390,height:900}});await p.goto(origin+"/kotoba-courses.html?course=bad&step=99");await p.locator("#courseCards a").first().waitFor();assert.ok(await p.locator("#menu").isVisible());await p.goto(origin+"/kotoba-map.html");assert.equal(await p.locator("#courseReturn").count(),0);await p.goto(origin+"/kotoba-map.html?course=reading&step=2");assert.equal(await p.locator("#courseReturn").count(),0);await p.goto(origin+"/kanji-home.html?grade=4");await p.locator('[data-home-grade="4"][aria-pressed=true]').waitFor();assert.ok(await p.locator(".purpose").first().evaluate(e=>e.getBoundingClientRect().top<600));assert.equal(await p.locator("#coursesHome").count(),1);await p.locator("#coursesHome").click();await p.locator("#courseCards a").first().waitFor();await p.close();
console.log("Courses browser PASS: "+routes+" steps, "+returns+" exact lesson returns, 4 widths, manual step navigation and unchanged storage");
}finally{await b.close();server.close();}}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
