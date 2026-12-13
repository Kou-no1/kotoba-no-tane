"use strict";
const a=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),{pathToFileURL}=require("node:url"),{chromium}=require("playwright");
async function main(){
 const file=path.resolve(process.argv[2],"review-console.html"),browser=await chromium.launch();
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:900},acceptDownloads:true}),p=await ctx.newPage(),errors=[],external=[];
  p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>{if(/^https?:/.test(r.url()))external.push(r.url());});p.on("dialog",d=>d.accept());
  await p.goto(pathToFileURL(file).href);await p.locator('[data-gate="app-device"]').waitFor();
  const M=await p.locator("#model").evaluate(e=>JSON.parse(e.textContent)),$=s=>p.locator(s),card=id=>$('[data-gate="'+id+'"]');
  a.equal(await $("#gates section").count(),10);a.match(await $("#pageCounts").textContent(),/未確認 233/);a.match(await card("book-review").textContent(),/未確認/);a.equal(await card("book-review").locator("button").count(),0);
  await card("app-device").locator('[data-action="checked"]').click();a.match(await card("app-device").locator(".gate-message").textContent(),/確認者/);
  await $("#reviewer-app-device").fill("テスト確認者");await $("#note-app-device").fill("動作テスト");await $("#note-app-content").fill("未保存の入力");
  await card("app-device").locator('[data-action="checked"]').click();a.match(await card("app-device").locator(".gate-status").textContent(),/確認記録あり/);a.equal(await $("#note-app-content").inputValue(),"未保存の入力");
  const first=M.visual.pages[0],v={schemaVersion:1,sourceCommit:M.evidence.sourceCommit,reviewOnly:true,decisions:[{id:first.id,sha256:first.sha256,status:"fix",reviewer:"テスト",note:"確認用の修正事項"}]};
  const upload=(id,value)=>$(id).setInputFiles({name:"review.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(value))});
  await upload("#importPages",{...v,sourceCommit:"b".repeat(40)});await p.waitForFunction(()=>document.getElementById("message").textContent.includes("読み込めません"));
  await upload("#importPages",v);await p.waitForFunction(()=>document.getElementById("pageCounts").textContent.includes("修正必要 1"));a.match(await card("book-review").locator(".gate-status").textContent(),/修正必要/);
  const download=p.waitForEvent("download");await $("#exportRecord").click();const d=await download,record=JSON.parse(await fs.readFile(await d.path(),"utf8"));a.equal(record.reviewOnly,true);a.equal(record.decisions.length,1);a.equal(record.visualReview.decisions.length,1);a.equal(record.evidenceSha256,M.evidenceSha256);
  await p.reload();a.match(await $("#pageCounts").textContent(),/未確認 233/);
  await upload("#importRecord",{...record,evidenceSha256:"c".repeat(64)});await p.waitForFunction(()=>document.getElementById("message").textContent.includes("読み込めません"));
  await upload("#importRecord",record);await p.waitForFunction(()=>document.getElementById("pageCounts").textContent.includes("修正必要 1"));a.match(await card("app-device").locator(".gate-status").textContent(),/確認記録あり/);
  await $("#clearPages").click();a.match(await $("#pageCounts").textContent(),/未確認 233/);
  for(const width of [320,390,768,1440]){await p.setViewportSize({width,height:900});a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow at "+width);}
  a.deepEqual(errors,[]);a.deepEqual(external,[]);a.match(await p.locator(".notice").textContent(),/公開・販売未承認/);await ctx.close();
  console.log("RC review console browser PASS: validation, partial review, export/import, 4 widths, no external requests");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
