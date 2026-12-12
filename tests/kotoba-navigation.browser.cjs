"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),{chromium}=require("playwright");
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),types={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".webp":"image/webp",".png":"image/png",".json":"application/json",".svg":"image/svg+xml"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("outside");const data=await fs.readFile(p);res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(data);}catch(_){res.writeHead(404);res.end();}});
const pages=[["kotoba-sound-chain.html","listen","all"],["kotoba-sort.html","vocabulary","all"],["kotoba-story.html","read","all"],["kotoba-reading.html","read","all"],["kotoba-explain.html","write","all"],["kotoba-map.html","vocabulary","all"],["kotoba-relations.html","vocabulary","all"],["kotoba-homophones.html","vocabulary","all"],["kotoba-story-work.html","read","paper"],["kotoba-reading-work.html","write","paper"],["kotoba-play-guide.html","listen","paper"],["kotoba-play.html","listen","all"]];
async function main(){await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port,b=await chromium.launch();let checked=0,printChecks=0;
try{for(const width of [320,390,768,1440]){
 const ctx=await b.newContext({viewport:{width,height:900},reducedMotion:"reduce"}),p=await ctx.newPage(),errors=[],external=[];
 await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 p.on("pageerror",e=>errors.push(e.message));
 for(const [file,area,format] of width===390?pages:pages.filter(x=>["kotoba-story.html","kotoba-homophones.html","kotoba-reading-work.html","kotoba-play.html"].includes(x[0]))){
  await p.goto(origin+"/"+file);const nav=p.locator(".kt-nav");await nav.waitFor();
  assert.equal(await nav.count(),1,file);assert.equal(await nav.locator("a").count(),2,file);
  assert.equal(await nav.locator(".kt-nav-all").getAttribute("href"),"./kotoba-learning.html?area=all");
  const target=new URL(await nav.locator(".kt-nav-related").getAttribute("href"),origin+"/");assert.equal(target.pathname,"/kotoba-learning.html");assert.equal(target.searchParams.get("area"),area);assert.equal(target.searchParams.get("style")||"all",format);
  assert.ok(await nav.locator("a").evaluateAll(es=>es.every(e=>e.getBoundingClientRect().height>=48)));
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,file);
  if(format==="paper"){await p.emulateMedia({media:"print"});assert.ok(await nav.isHidden(),file);await p.emulateMedia({media:"screen"});printChecks++;}
  await nav.locator(".kt-nav-related").click();await p.locator("#areaButtons button").first().waitFor();assert.equal(await p.locator("#results").getAttribute("data-area"),area);assert.equal(await p.locator("#results").getAttribute("data-style"),format);checked++;
 }
 await p.goto(origin+"/kanji-home.html?grade=4");await p.locator('[data-home-grade="4"][aria-pressed=true]').waitFor();assert.ok(await p.locator(".purpose").first().evaluate(e=>e.getBoundingClientRect().top<600));assert.ok(await p.locator("#learningMapQuick").isVisible());
 if(width===390||width===1440)await p.screenshot({path:path.join(out,"home-navigation-"+width+".png"),fullPage:true});
 await p.locator("#learningMapQuick").click();await p.locator("#areaButtons button").first().waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();
}
console.log("Unified navigation PASS: "+checked+" activity-area routes, "+printChecks+" print-hidden navigation checks, four widths and original home geometry");
}finally{await b.close();server.close();}}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
