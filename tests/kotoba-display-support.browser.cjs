"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png",".svg":"image/svg+xml",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const b=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(b);}catch(_){res.writeHead(404);res.end();}});
const saved={"kotoba-v1":"old","kotoba-test-draft-v1":"draft","kotoba-test-library-v1":"test","kotoba-play-v1":"language"};
const scenarios=[
 {route:"kotoba-story.html?story=park&seed=42",target:"#options button",body:"#storyText"},
 {route:"kotoba-reading.html?story=park&seed=42",target:"#passage button",body:"#passage"},
 {route:"kotoba-explain.html?text=library&seed=42",target:"#passage button",body:"#passage"},
 {route:"kotoba-learning.html",target:"#areaButtons button",body:"#activityGroups"},
 {route:"kotoba-courses.html",target:"#goalButtons button",body:"#courseCards"},
 {route:"kotoba-play.html?mode=listen&seed=42",target:"#choiceCards button",body:"#activity"},
 {route:"kotoba-sound-chain.html",target:"#choices button",body:"#choices"},
 {route:"kotoba-sort.html",target:"#cards button",body:"#cards"},
 {route:"kotoba-map.html",target:"#mapCards button",body:"#mapCards"},
 {route:"kotoba-relations.html",target:"#pairs button",body:"#pairs"},
 {route:"kotoba-homophones.html",target:"#pairs button",body:"#pairs"},
 {route:"kanji-home.html?grade=4",target:"#homeGrades button",body:"#purposes"},
 {route:"kanji-library.html?kanji=%E6%B5%B7",target:"#kanjiList button",body:"#study"}
];
async function main(){
 await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,b=await chromium.launch();let views=0;
 try{for(const width of [320,390,768,1440]){
  const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:"reduce"}),p=await ctx.newPage(),errors=[],external=[];
  p.on("pageerror",e=>errors.push(e.message));
  await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
  await ctx.addInitScript(v=>{for(const [k,s] of Object.entries(v))if(localStorage.getItem(k)===null)localStorage.setItem(k,s);},saved);
  const $=s=>p.locator(s);
  for(const s of scenarios){
   await p.goto(origin+"/"+s.route);await $(s.target).first().waitFor();await $("#ktDisplaySupport summary").waitFor();
   assert.equal(await $("#ktDisplaySupport").getAttribute("open"),null);
   await $("#ktDisplaySupport summary").focus();await p.keyboard.press("Enter");assert.ok(await $("#ktLargeText").isVisible());
   await $("#ktLargeText").focus();await p.keyboard.press("Space");assert.equal(await $("#ktLargeText").getAttribute("aria-pressed"),"true");assert.match(await $("#ktLargeText").textContent(),/オン/);
   assert.ok(await $(s.target).first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)>=20));
   await $("#ktContrast").focus();await p.keyboard.press("Enter");assert.equal(await $("#ktContrast").getAttribute("aria-pressed"),"true");assert.match(await $("#ktContrast").textContent(),/オン/);
   assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector("main")).color),"rgb(17, 17, 17)");
   assert.equal(await p.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle),"solid");
   if(s.route.startsWith("kotoba-story")){
    assert.ok(await $("#storyText").isHidden());await $("#ktReadFirst").click();assert.ok(await $("#storyText").isVisible());assert.equal(await $("#showText").getAttribute("aria-expanded"),"true");
    await $("#back").click();await $('[data-story-id="rainy"]').click();assert.ok(await $("#storyText").isVisible());
    await $("#showText").click();assert.ok(await $("#storyText").isHidden());
   }else if(s.route.startsWith("kotoba-courses")){
    await $('button[data-goal="write"]').click();await $('button[data-preference="paper"]').click();assert.ok(await $('[data-recommend-step="3"]').isVisible());
   }else if(s.route.startsWith("kotoba-learning")){
    await $('button[data-area="read"]').click();await $('button[data-style="paper"]').click();assert.equal(await $(".activity-card").count(),2);
   }
   if(s.route.startsWith("kotoba-play")){
    const first=$("#choiceCards button").first();await first.click();assert.equal(await first.getAttribute("aria-pressed"),"true");assert.equal(await $("#placementBoard button").count(),3);
    const boxes=await $("#placementBoard button").evaluateAll(es=>es.map(e=>({top:e.getBoundingClientRect().top,left:e.getBoundingClientRect().left})));assert.ok(boxes.every(e=>Math.abs(e.top-boxes[0].top)<2));assert.ok(boxes[0].left<boxes[1].left&&boxes[1].left<boxes[2].left);
   }else if(s.route.startsWith("kotoba-sort")){
    const first=$("#cards button").first();await first.click();assert.equal(await first.getAttribute("aria-pressed"),"true");assert.match(await first.textContent(),/えらんだ/);
   }else if(s.route.startsWith("kotoba-map")){
    await $("#mapCards button").first().click();await $("#branches button").first().waitFor();await $("#branches button").first().click();assert.ok(await $("#detail").isVisible());
   }else if(s.route.startsWith("kotoba-relations")||s.route.startsWith("kotoba-homophones")){
    await $("#pairs button").first().click();await $("#wordCards").waitFor();assert.ok(await $("#study").isVisible());
   }
   if(s.route.startsWith("kanji-library")){
    await $("#kanjiList [data-kanji='海']").click();await $("#diagram path").first().waitFor({state:"attached"});
    const model=await $("#diagram path").evaluateAll(es=>es.map(e=>[e.getAttribute("d"),e.getAttribute("stroke")]));
    await $("#ktContrast").click();assert.deepEqual(await $("#diagram path").evaluateAll(es=>es.map(e=>[e.getAttribute("d"),e.getAttribute("stroke")])),model);
    await $("#ktContrast").click();assert.deepEqual(await $("#diagram path").evaluateAll(es=>es.map(e=>[e.getAttribute("d"),e.getAttribute("stroke")])),model);
   }
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,s.route+" width "+width);
   if(width===390||width===1440)await p.screenshot({path:path.join(out,s.route.split(".html")[0]+"-support-"+width+".png"),fullPage:!s.route.startsWith("kanji-library")});
   await p.emulateMedia({media:"print"});assert.ok(await $("#ktDisplaySupport").isHidden());await p.emulateMedia({media:"screen"});
   await $("#ktResetDisplay").click();assert.equal(await $("#ktLargeText").getAttribute("aria-pressed"),"false");assert.equal(await $("#ktContrast").getAttribute("aria-pressed"),"false");
   assert.equal(await p.evaluate(()=>document.documentElement.dataset.ktLarge),"false");
   if(s.route.startsWith("kotoba-story")){assert.equal(await $("#ktReadFirst").getAttribute("aria-pressed"),"false");await $("#back").click();await $('[data-story-id="park"]').click();assert.ok(await $("#storyText").isHidden());}
   assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))),saved);
   views++;
  }
  // Explicit opt-in; only the two display preferences cross pages in the current tab.
  await p.goto(origin+"/kotoba-learning.html");await $("#ktDisplaySupport summary").click();await $("#ktLargeText").click();await $("#ktContrast").click();
  assert.equal(await p.evaluate(()=>sessionStorage.getItem("kotoba-display-session-v1")),null);
  await $("#ktCarryDisplay").click();assert.deepEqual(await p.evaluate(()=>JSON.parse(sessionStorage.getItem("kotoba-display-session-v1"))),{version:1,large:true,contrast:true});
  await p.goto(origin+"/kotoba-story.html?story=park&seed=42");await $("#ktDisplaySupport summary").click();assert.equal(await $("#ktLargeText").getAttribute("aria-pressed"),"true");assert.equal(await $("#ktContrast").getAttribute("aria-pressed"),"true");assert.equal(await $("#ktReadFirst").getAttribute("aria-pressed"),"false");
  await $("#ktReadFirst").click();assert.ok(await $("#storyText").isVisible());await p.goto(origin+"/kanji-library.html?kanji=%E6%B5%B7");await $("#ktDisplaySupport summary").click();assert.equal(await $("#ktLargeText").getAttribute("aria-pressed"),"true");assert.equal(await $("#ktCarryDisplay").getAttribute("aria-pressed"),"true");
  await $("#ktCarryDisplay").click();assert.equal(await $("#ktLargeText").getAttribute("aria-pressed"),"true");assert.equal(await p.evaluate(()=>sessionStorage.getItem("kotoba-display-session-v1")),null);
  await p.goto(origin+"/kotoba-story.html?story=park&seed=42");await $("#ktDisplaySupport summary").click();assert.equal(await $("#ktLargeText").getAttribute("aria-pressed"),"false");assert.equal(await $("#ktReadFirst").getAttribute("aria-pressed"),"false");assert.ok(await $("#storyText").isHidden());
  await p.evaluate(()=>sessionStorage.setItem("kotoba-display-session-v1",JSON.stringify({version:1,large:true,contrast:true,extra:"bad"})));await p.reload();await $("#ktDisplaySupport summary").click();assert.equal(await $("#ktCarryDisplay").getAttribute("aria-pressed"),"false");assert.equal(await $("#ktLargeText").getAttribute("aria-pressed"),"false");await $("#ktResetDisplay").click();assert.equal(await p.evaluate(()=>sessionStorage.getItem("kotoba-display-session-v1")),null);
  assert.deepEqual(await p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))),saved);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();
 }
 console.log("Display support browser PASS: "+views+" screen/viewport combinations, keyboard toggles, text-first story, contrast, unchanged storage and no external traffic");
 }finally{await b.close();server.close();}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
