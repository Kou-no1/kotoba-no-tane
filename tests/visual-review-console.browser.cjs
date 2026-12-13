"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{pathToFileURL}=require("node:url");
const {chromium}=require("playwright"),{validateReview,summarize}=require("../scripts/visual-review-console.cjs");
(async()=>{
 const dir=path.resolve(process.argv[2]||"artifacts/release-readiness/visual-review"),m=JSON.parse(fs.readFileSync(path.join(dir,"manifest.json"),"utf8"));
 assert.equal(m.pages.length,233);assert.equal(m.reviewOnly,true);assert.equal(new Set(m.pages.map(p=>p.id)).size,233);
 for(const p of m.pages)assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(dir,p.image))).digest("hex"),p.sha256);
 const browser=await chromium.launch({headless:true}),errors=[],external=[];
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
  const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/i.test(r.url()))external.push(r.url());});
  const $=s=>page.locator(s),wait=async()=>page.waitForFunction(()=>{const img=document.getElementById("pageImage");return img.complete&&img.naturalWidth>0&&!document.getElementById("checked").disabled;});
  const counts=async()=>$("#counts").textContent();
  await page.goto(pathToFileURL(path.join(dir,"index.html")).href);await wait();
  assert.match(await counts(),/未確認 233/);assert.equal(await $("#page option").count(),233);
  assert.match(await $("#position").textContent(),/読んで伝える国語ワーク/);assert.equal(await $("#openImage").getAttribute("href"),m.pages[0].image);assert.equal(await $("#openImage").getAttribute("target"),"_blank");
  await $("#reviewer").fill("校閲テスト");await $("#note").fill("文字・図を確認");await $("#checked").click();await wait();assert.match(await counts(),/確認済み 1/);
  await $("#next").click();await wait();await $("#note").fill("");await $("#fix").click();assert.match(await $("#message").textContent(),/理由/);assert.match(await counts(),/修正必要 0/);
  await $("#note").fill("説明の重なりを修正");await $("#fix").click();await wait();assert.match(await counts(),/修正必要 1/);
  await $("#status").selectOption("fix");await wait();assert.equal(await $("#page option").count(),1);
  const [download]=await Promise.all([page.waitForEvent("download"),$("#export").click()]);const review=JSON.parse(fs.readFileSync(await download.path(),"utf8"));
  assert.deepEqual(summarize(m,validateReview(m,review)),{total:233,checked:1,fix:1,pending:231});
  const upload=async value=>$("#import").setInputFiles({name:"review.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(value))});
  await upload({...review,sourceCommit:"0".repeat(40)});await page.waitForFunction(()=>document.getElementById("message").textContent.includes("版が一致"));assert.match(await counts(),/未確認 231/);
  await upload({...review,decisions:[{...review.decisions[0],sha256:"0".repeat(64)}]});await page.waitForFunction(()=>document.getElementById("message").textContent.includes("確認記録が不正"));assert.match(await counts(),/未確認 231/);
  await $("#clear").click();assert.match(await counts(),/修正必要 0/);
  page.once("dialog",d=>d.accept());await upload(review);await page.waitForFunction(()=>document.getElementById("message").textContent.includes("読み込みました"));await wait();assert.match(await counts(),/修正必要 1/);
  await $("#status").selectOption("all");await $("#edition").selectOption("trial");await wait();assert.equal(await $("#page option").count(),24);
  for(const width of [768,540,390,320]){
   await page.setViewportSize({width,height:850});
   for(const edition of ["all","trial"]){
    await $("#edition").selectOption(edition);await wait();
    const metrics=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll("main *")].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&(b.right>innerWidth+1||b.left< -1);}).map(e=>e.id||e.tagName).slice(0,20)}));
    assert.ok(metrics.scroll<=metrics.width,"horizontal overflow at "+width+" / "+edition+": "+JSON.stringify(metrics));
    assert.equal(await $("#openImage").isVisible(),true);
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await context.close();
  console.log("Visual review console PASS: 233 image hashes, page navigation, review/export/import, wrong-version and wrong-image rejection, offline, responsive.");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
