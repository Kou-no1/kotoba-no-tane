"use strict";
// Exhaustive browser verification against the actual bundled JSON, not a mock renderer.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http"),crypto=require("node:crypto");
const root=path.resolve(__dirname,".."),qa=path.resolve(process.argv[2]||"artifacts/kanji-all-browser"),hash="8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6";
const mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"application/javascript",".json":"application/json",".svg":"image/svg+xml"};
const server=http.createServer(async(req,res)=>{
 try{const pathname=new URL(req.url,"http://localhost").pathname,file=path.resolve(root,"."+decodeURIComponent(pathname));
 if(!file.startsWith(root+path.sep))throw Error("path");
 const bytes=await fs.readFile(file);
 res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
async function auditGrade(g){
 const $=id=>document.getElementById(id),data=await(await fetch("./data/kanjivg/strokes.json",{cache:"no-cache"})).json();
 const result={grade:g,characters:0,strokes:0,forward:0,backward:0,playback:0,pages:0,failures:[],outOfView:[]};
 const check=(ok,msg)=>{if(!ok)throw Error(msg);},paths=()=>[...$("diagram").querySelectorAll("path")];
 const position=(r,n)=>{
  const a=paths();
  check(a.length===r.strokeCount+n,"path count at "+n);
  check(a.slice(0,r.strokeCount).every((p,i)=>p.getAttribute("d")===r.strokes[i].d),"base path sequence at "+n);
  check(a.slice(r.strokeCount).every((p,i)=>p.getAttribute("d")===r.strokes[i].d),"overlay sequence at "+n);
  check($("prev").disabled===(n===0)&&$("next").disabled===(n===r.strokeCount),"step button state at "+n);
  check($("reset").disabled===(n===0)&&$("all").disabled===(n===r.strokeCount),"endpoint controls at "+n);
  check($("stepText").textContent.includes(n+" / "+r.strokeCount+"画"),"step text at "+n);
  if(n){check(a[a.length-1].getAttribute("stroke")==="#b64b23","highlight at "+n);}
 };
 check(data.complete&&Object.keys(data.characters).length===1026,"full dataset not loaded");
 check($("dataStatus").textContent.includes("1,026 / 1,026字"),"full status");
 check($("dataOptions").hidden,"manual import visible on full bundle");
 $("query").value="";document.querySelector('[data-grade="'+g+'"]').click();
 const seen=new Set();
 for(let page=0;;page++){
  result.pages++;
  for(const b of [...$("kanjiList").querySelectorAll("button[data-kanji]")]){
   const k=b.dataset.kanji,r=data.characters[k];
   try{
    check(!seen.has(k),"duplicate catalogue entry");seen.add(k);
    check(r&&r.grade===g&&b.dataset.ready==="true","missing/wrong grade");
    b.click();check($("selectedKanji").textContent===k,"wrong selected kanji");
    check(!$("strokePanel").hidden&&$("strokeUnavailable").hidden,"diagram unavailable");
    check($("strokeCount").textContent===r.strokeCount+"画","incorrect stroke count");
    position(r,0);
    const base=paths();
    for(let i=0;i<base.length;i++){
     const p=base[i],len=p.getTotalLength(),box=p.getBBox();
     check(p.getAttribute("d")===r.strokes[i].d&&Number.isFinite(len)&&len>0,"unrenderable path "+(i+1));
     check([box.x,box.y,box.width,box.height].every(Number.isFinite),"nonfinite SVG bounds");
     if(box.x<-.01||box.y<-.01||box.x+box.width>109.01||box.y+box.height>109.01)result.outOfView.push({kanji:k,stroke:i+1});
    }
    for(let n=1;n<=r.strokeCount;n++){$("next").click();position(r,n);result.forward++;}
    for(let n=r.strokeCount-1;n>=0;n--){$("prev").click();position(r,n);result.backward++;}
    $("all").click();position(r,r.strokeCount);$("reset").click();position(r,0);
    // Exercise the real timer callback with an accelerated clock. Wall-clock timing is separately checked below.
    const set=window.setInterval,clear=window.clearInterval;let tick=null;
    try{
     window.setInterval=(cb,delay)=>{check(delay===650,"unexpected normal playback delay");tick=cb;return 987654;};
     window.clearInterval=id=>{if(id===987654)tick=null;else clear.call(window,id);};
     $("play").click();check(typeof tick==="function","playback did not start");
     for(let n=1;n<=r.strokeCount;n++){check(typeof tick==="function","playback stopped early");tick();position(r,n);result.playback++;}
     check(tick===null&&$("play").textContent==="自動再生","playback did not stop");
    }finally{if(tick)$("play").click();window.setInterval=set;window.clearInterval=clear;}
    check($("sourceLink").href.endsWith("/"+r.sourceFile),"wrong source link");
    check(!$("practiceOptions").hidden,"print unavailable");
    check(KanjiStudyCore.radicalKeys(r).length>0,"no radical classification");
    check(!!$("wordList").querySelector(".word-card"),"no grade-level words");
    $("allWords").click();check(!!$("wordList").querySelector(".word-card"),"no all-grade vocabulary");
    result.characters++;result.strokes+=r.strokeCount;
   }catch(e){result.failures.push({kanji:k,grade:g,error:e.message});}
  }
  if($("pageNext").disabled)break;
  $("pageNext").click();check(page<10,"pagination loop");
 }
 result.seen=seen.size;
 check(localStorage.length===0&&sessionStorage.length===0,"unexpected browser storage");
 return result;
}
async function main(){
 await fs.mkdir(qa,{recursive:true});
 const report={source:"bundled KanjiVG r20250816",datasetSha256:hash,grades:[],timing:null,errors:[]};
 let browser;
 try{
  assert.equal(crypto.createHash("sha256").update(await fs.readFile(path.join(root,"data/kanjivg/strokes.json"))).digest("hex"),hash);
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  browser=await chromium.launch({headless:true});
  const origin="http://127.0.0.1:"+server.address().port,context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage();
  const external=[],failed=[];
  page.on("pageerror",e=>report.errors.push(e.message));
  page.on("response",r=>{if(r.status()>=400)failed.push(r.status()+" "+r.url());});
  page.on("requestfailed",r=>failed.push(r.url()+" "+r.failure()?.errorText));
  await context.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
  await page.goto(origin+"/kanji-study.html?grade=1");
  await page.waitForFunction(()=>document.getElementById("dataStatus")?.textContent.includes("1,026 / 1,026字"));
  for(let g=1;g<=6;g++){
   const r=await page.evaluate(auditGrade,g);
   report.grades.push(r);console.log("Grade "+g+": "+JSON.stringify({...r,failures:r.failures.slice(0,4),outOfView:r.outOfView.slice(0,4)}));
   await fs.writeFile(path.join(qa,"all-kanji-report.json"),JSON.stringify(report,null,2)+"\n");
   assert.equal(r.seen,[80,160,200,202,193,191][g-1]);
   assert.deepEqual(r.failures,[],"grade "+g+" UI failures");
   assert.deepEqual(r.outOfView,[],"grade "+g+" paths outside viewBox");
  }
  const sums=Object.fromEntries(["characters","strokes","forward","backward","playback"].map(key=>[key,report.grades.reduce((n,r)=>n+r[key],0)]));
  assert.deepEqual(sums,{characters:1026,strokes:9662,forward:9662,backward:9662,playback:9662});
  report.totals=sums;
  // Representative real timer and UI cancellation/resume. Timing windows are deliberately generous.
  await page.goto(origin+"/kanji-study.html?kanji="+encodeURIComponent("一"));
  await page.locator('[data-kanji="一"]').waitFor();
  const observed=[];
  for(const [name,delay] of [["slow",1100],["normal",650],["fast",350]]){
   await page.locator('[data-speed="'+name+'"]').click();
   assert.equal(await page.locator('[data-speed="'+name+'"]').getAttribute("aria-pressed"),"true");
   if(await page.locator("#reset").isEnabled())await page.locator("#reset").click();
   const ms=await page.evaluate(async()=>{
    const start=performance.now();
    document.getElementById("play").click();
    return await new Promise((resolve,reject)=>{
     const observer=new MutationObserver(()=>{
      if(document.getElementById("play").textContent==="自動再生"&&document.getElementById("next").disabled){observer.disconnect();clearTimeout(timeout);resolve(Math.round(performance.now()-start));}
     });
     const timeout=setTimeout(()=>{observer.disconnect();reject(Error("playback did not finish"));},6000);
     observer.observe(document.getElementById("strokePanel"),{childList:true,subtree:true,attributes:true});
    });
   });
   assert.ok(ms>=delay-100&&ms<delay+4000,name+" wall-clock playback: "+ms);
   observed.push({name,delay,observedMs:ms});
  }
  await page.goto(origin+"/kanji-study.html?kanji="+encodeURIComponent("海"));
  await page.locator('[data-kanji="海"]').waitFor();
  await page.locator("#next").click();
  await page.locator('[data-speed="slow"]').click();
  // Synchronous clicks avoid depending on the runner scheduling speed.
  await page.evaluate(()=>{
   document.getElementById("play").click();
   document.querySelector('[data-speed="fast"]').click();
  });
  assert.equal(await page.locator("#play").textContent(),"自動再生");
  assert.match(await page.locator("#stepText").textContent(),/^1 \/ 9画/);
  await page.waitForTimeout(1300);
  assert.match(await page.locator("#stepText").textContent(),/^1 \/ 9画/);
  await page.locator("#play").click();
  await page.waitForFunction(()=>!document.getElementById("stepText").textContent.startsWith("1 / 9画"));
  await page.locator("#reset").click();
  assert.match(await page.locator("#stepText").textContent(),/0 \/ 9画/);
  assert.equal(await page.locator("#play").textContent(),"自動再生");
  assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  await page.locator("#study").screenshot({path:path.join(qa,"playback-controls.png")});
  report.timing={observed,changePauses:true,resumeContinues:true,resetStops:true};
  assert.deepEqual(report.errors,[]);assert.deepEqual(external,[]);assert.deepEqual(failed,[]);
  report.passed=true;
  console.log("All 1,026 browser entries and 9,662 forward/backward/accelerated playback steps passed; real timer samples passed.");
 }finally{
  await fs.writeFile(path.join(qa,"all-kanji-report.json"),JSON.stringify(report,null,2)+"\n");
  if(browser)await browser.close();server.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close();});
