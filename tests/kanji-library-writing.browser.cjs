"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{
 const p=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
 if(!p.startsWith(root+path.sep))throw Error("path");
 const body=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(body);
}catch{res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port;
 try{
  const out=process.env.KOTOBA_WRITING_QA_DIR;if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));
   await page.locator("#writingSurface").waitFor({state:"visible"});
   const surface=page.locator("#writingSurface"),ink=page.locator("#writingInk path"),guides=page.locator("#writingGuides path");
   const draw=async(x1=.2,y1=.15,x2=.35,y2=.25,finish=true)=>{
    await surface.scrollIntoViewIfNeeded();const b=await surface.boundingBox();
    await page.mouse.move(b.x+b.width*x1,b.y+b.height*y1);await page.mouse.down();
    await page.mouse.move(b.x+b.width*x2,b.y+b.height*y2,{steps:6});if(finish)await page.mouse.up();
   };
   assert.equal(await page.locator("#selectedKanji").textContent(),"海");
   assert.equal(await guides.count(),9);assert.equal(await ink.count(),0);
   await draw();assert.equal(await ink.count(),0);
   await page.locator("#writingTrace").click();await draw();await draw(.2,.36,.35,.48);
   assert.equal(await ink.count(),2);assert.match(await page.locator("#writingCount").textContent(),/2本/);
   await page.locator("#writingUndo").click();assert.equal(await ink.count(),1);
   await page.locator("#writingFree").click();assert.equal(await guides.count(),0);assert.equal(await ink.count(),0);
   await draw();assert.equal(await ink.count(),1);
   await page.locator("#writingOverlay").click();assert.equal(await guides.count(),9);assert.equal(await ink.count(),1);
   if(out&&width===390)await page.locator("#writingPanel").screenshot({path:path.join(out,"writing-mobile.png")});
   await page.locator("#writingTrace").click();assert.equal(await ink.count(),1);
   await page.locator("#writingClear").click();assert.equal(await ink.count(),0);
   await page.locator("#writingFree").click();assert.equal(await ink.count(),1);
   await draw(.2,.2,.4,.4,false);
   await page.evaluate(()=>window.dispatchEvent(new Event("blur")));await page.mouse.up();
   assert.equal(await ink.count(),1);
   await page.locator("#query").fill("木");assert.equal(await guides.count(),4);assert.equal(await ink.count(),0);
   assert.equal(await page.locator("#writingModel").getAttribute("aria-pressed"),"true");
   await page.locator("#query").fill("xyz");assert.ok(await page.locator("#writingPanel").isHidden());
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);await page.close();
  }
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  await p.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("海"));await p.locator("#writingTrace").click();
  const s=p.locator("#writingSurface");await s.scrollIntoViewIfNeeded();const b=await s.boundingBox(),x=b.x+b.width*.25,y=b.y+b.height*.2;
  const cdp=await p.context().newCDPSession(p);
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+20,y:y+20}]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  assert.equal(await p.locator("#writingInk path").count(),1);
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
  await cdp.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
  assert.equal(await p.locator("#writingInk path").count(),1);
  await p.close();console.log("Handwriting mouse QA: 4 widths; emulated touch and cancellation passed");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
