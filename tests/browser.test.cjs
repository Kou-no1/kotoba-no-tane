"use strict";
// Optional real-browser regression test. Run after installing Playwright and Chromium.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.join(__dirname,".."),qaDir=process.env.KOTOBA_QA_DIR;
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml"};
const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,"http://127.0.0.1"),name=u.pathname==="/"?"/index.html":u.pathname;
  const file=path.resolve(root,"."+decodeURIComponent(name));
  if(!file.startsWith(root+path.sep))throw Error("path");
  const body=await fs.readFile(file);res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});res.end(body);
 }catch{res.writeHead(404);res.end("Not found");}
});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const origin="http://127.0.0.1:"+server.address().port,browser=await chromium.launch({headless:true});
 if(qaDir)await fs.mkdir(qaDir,{recursive:true});
 const draft=page=>page.evaluate(()=>JSON.parse(localStorage.getItem("kotoba-test-draft-v1")));
 const errors=[];
 const click=(page,selector)=>page.locator(selector).click();
 try{
  for(const viewport of [{width:1440,height:900},{width:1024,height:768},{width:390,height:844}]){
   const context=await browser.newContext({viewport}),page=await context.newPage();
   page.on("pageerror",e=>errors.push(e.message));
   page.on("dialog",d=>d.accept());
   await page.route("https://kanjiapi.dev/**",route=>route.fulfill({contentType:"application/json",body:"[]"}));
   await page.goto(origin+"/test.html");
   await page.waitForFunction(()=>document.querySelectorAll("#testPages .sheet").length>0);
   await click(page,'[data-quick="50"]');
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem("kotoba-test-draft-v1")).quiz.config.count===50);
   let s=await draft(page);
   assert.equal(s.quiz.questions.filter(Boolean).length,50);
   assert.equal(new Set(s.quiz.questions.map(q=>q.word.w)).size,50);
   assert.equal(s.layout.paper,"A3");
   assert.equal(s.layout.orientation,"landscape");
   assert.equal(s.layout.direction,"vertical");
   assert.equal(await page.locator('#testPages .sheet[data-kind="problems"] .q-item').count(),50);
   assert.equal(await page.locator('#testPages .sheet[data-kind="answers"] .q-item').count(),50);
   const count=await page.locator('#testPages .sheet[data-kind="problems"]').count();
   const printDisabled=await page.locator("#printTest").isDisabled();
   assert.equal(printDisabled,false,"A3 vertical test must fit across its pages");
   const cellWidth=await page.locator(".sheet .answer-cell").first().evaluate(e=>parseFloat(getComputedStyle(e).width));
   assert.ok(Math.abs(cellWidth-13*96/25.4)<2,"13mm answer cell must be preserved");
   const horizontalOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);
   assert.equal(horizontalOverflow,false,"page UI overflows at "+viewport.width);
   console.log("A3/50/vertical",viewport.width,"px:",count,"problem pages");
   assert.equal(await page.locator("#workSummary").textContent(), "3年 ｜ 50問 ｜ 書き取り ｜ A3横・縦書き");
   assert.equal(await page.locator("#workState").textContent(),"作成済み 50問");
   // Every vertical glyph occupies its own cell and the full text is preserved.
   const geometry=await page.locator('#testPages .sheet[data-kind="problems"]').evaluateAll(sheets=>sheets.flatMap(sheet=>[...sheet.querySelectorAll(".q-item")].map(item=>{
    const p=item.querySelector(".q-prompt"),c=item.querySelector(".q-context");
    const check=el=>!el||[...el.querySelectorAll(".v-column")].every(col=>{const a=[...col.querySelectorAll(".v-glyph")];return a.every((g,i)=>!i||g.getBoundingClientRect().top>=a[i-1].getBoundingClientRect().bottom-1);});
    return {prompt:p.getAttribute("aria-label"),glyphs:p.querySelectorAll(".v-glyph").length,context:c?.getAttribute("aria-label")||"",contextGlyphs:c?.querySelectorAll(".v-glyph").length||0,ok:check(p)&&check(c)};
   })));
   assert.equal(geometry.length,50);
   assert.ok(geometry.every(x=>x.ok&&[...x.prompt].length===x.glyphs&&[...x.context].length===x.contextGlyphs));
   if(qaDir&&viewport.width===1440){
    await page.screenshot({path:path.join(qaDir,"studio-desktop.png"),fullPage:false});
    const downloadPromise=page.waitForEvent("download",{timeout:120000});
    const sheetCount=await page.locator("#testPages .sheet").count();
    await click(page,'[data-action="download-pdf"]');
    const file=await downloadPromise;
    const buf=await fs.readFile(await file.path()),pdf=buf.toString("latin1");
    assert.equal(buf.subarray(0,4).toString(),"%PDF");
    assert.match(pdf,new RegExp("/Count "+sheetCount+"\\b"));
    const media=pdf.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
    assert.ok(Math.abs(Number(media[1])-420*72/25.4)<.001);
    assert.ok(Math.abs(Number(media[2])-297*72/25.4)<.001);
    await fs.writeFile(path.join(qaDir,"A3-50-questions-and-answers.pdf"),buf);
    await page.locator('#testPages .sheet[data-kind="problems"]').first().screenshot({path:path.join(qaDir,"A3-50-preview.png")});
    assert.equal(await page.locator("#pdfDownloadLink").isVisible(),true);
    await click(page,'[data-preview-output="problems"]');
    assert.equal(await page.locator("#pdfDownloadLink").isVisible(),false);
    assert.equal(await page.locator('#testPages .sheet[data-kind="answers"]').count(),0);
    assert.equal(await page.locator('[data-layout="output"][data-value="problems"]').getAttribute("aria-pressed"),"true");
    await click(page,'[data-preview-output="both"]');
   }
   await page.locator("#saveName").fill("50問 ブラウザ検証");
   await click(page,'[data-action="save"]');
   await click(page,'[data-review="0"]');
   await click(page,'[data-review="2"]');
   const old=await draft(page),wanted=[old.quiz.questions[0],old.quiz.questions[2]].map(q=>q.answer);
   const studyHref=await page.locator("#review-study").getAttribute("href");
   assert.ok(await page.locator("#review-study").isVisible());
   assert.equal(new URL(studyHref,origin).searchParams.get("kanji"),[...new Set([old.quiz.questions[0],old.quiz.questions[2]].flatMap(q=>q.covered))].join(""));
   assert.equal(await page.locator("#review-study").getAttribute("target"),"_blank");
   await page.reload();
   assert.equal((await draft(page)).review.length,2);
   assert.equal(await page.locator('[data-review][aria-pressed="true"]').count(),2);
   await click(page,'[data-action="review-test"]');
   s=await draft(page);
   assert.equal(s.quiz.config.count,2);
   assert.deepEqual(s.quiz.questions.map(q=>q.answer),wanted);
   assert.equal(s.review.length,0);
   await click(page,'[data-action="move-toggle"]');
   await click(page,'[data-move-down="0"]');
   const moved=await draft(page);
   assert.deepEqual(moved.quiz.questions.map(q=>q.answer),wanted.slice().reverse());
   await click(page,'[data-action="move-toggle"]');
   assert.equal(await page.locator('[data-move-down]').count(),0);
   assert.equal(await page.locator('#testPages .sheet[data-kind="problems"] .q-item').count(),2);
   // Check each independent direction combination on a short test.
   for(const paper of ["A4","A3"])for(const orientation of ["portrait","landscape"])for(const direction of ["vertical","horizontal"]){
    await click(page,'[data-layout="paper"][data-value="'+paper+'"]');
    await click(page,'[data-layout="orientation"][data-value="'+orientation+'"]');
    await click(page,'[data-layout="direction"][data-value="'+direction+'"]');
    assert.equal(await page.locator("#printTest").isDisabled(),false);
    const pages=await page.locator("#testPages .sheet").count();
    assert.ok(pages>=2);
   }
   if(viewport.width===1440){
    const downloading=page.waitForEvent("download",{timeout:120000});
    await click(page,'[data-action="download-pdf"]');
    const download=await downloading;
    const downloaded=await fs.readFile(await download.path());
    assert.equal(downloaded.subarray(0,4).toString(),"%PDF");
    assert.match(downloaded.toString("latin1"),/\/Count \d+/);
    assert.match(download.suggestedFilename(),/\.pdf$/);
    await page.emulateMedia({media:"print"});
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
    assert.equal(pdf.subarray(0,4).toString(),"%PDF");
    await page.emulateMedia({media:"screen"});
   }
   await click(page,'[data-action="practice"]');
   await page.waitForURL("**/index.html");
   const selected=await page.evaluate(()=>JSON.parse(localStorage.getItem("kotoba-v1")));
   assert.equal(selected.selected.length,2);
   assert.ok(selected.kanji.length>=1);
   assert.equal(await page.locator(".modeSwitch a[href='./test.html']").count(),1);
   // Teacher-edit workflow: fill an empty slot, save it, reload, and reuse the same question.
   await page.goto(origin+"/test.html");
   await click(page,'[data-cfg="count"][data-value="free"]');
   await page.locator("#customCount").fill("1");
   await page.locator("#customCount").press("Tab");
   await click(page,'[data-cfg="format"][data-value="sentence"]');
   await click(page,'[data-cfg="kanjiMode"][data-value="manual"]');
   await page.locator("#kanjiInput").fill("海岸");
   await click(page,'[data-action="empty-test"]');
   assert.equal(await page.locator("#printTest").isDisabled(),true);
   await page.locator("#editWord").fill("海岸");
   await page.locator("#editReading").fill("かいがん");
   await page.locator("#editMeaning").fill("水と陸の境");
   await page.locator("#editParts").fill("かい/がん");
   await page.locator("#editSentence").fill("{}で貝をひろう。");
   if(await page.locator('[data-edit-focus="海"]').getAttribute("aria-pressed")==="true")await click(page,'[data-edit-focus="海"]');
   if(await page.locator('[data-edit-focus="岸"]').getAttribute("aria-pressed")!=="true")await click(page,'[data-edit-focus="岸"]');
   assert.equal(await page.locator('[data-action="edit-apply-bank"]').isDisabled(),false);
   await click(page,'[data-action="edit-apply-bank"]');
   const authored=(await draft(page)).quiz.questions[0];
   assert.equal(authored.answer,"岸");
   assert.equal(authored.prompt,"海ガンで貝をひろう。");
   assert.equal(authored.locked,true);
   assert.equal(await page.locator("#printTest").isDisabled(),false);
   await page.reload();
   assert.deepEqual((await draft(page)).quiz.questions[0],authored);
   await click(page,'[data-action="reroll"]');
   assert.equal((await draft(page)).quiz.questions[0].prompt,authored.prompt);
   await click(page,'[data-action="empty-test"]');
   await click(page,'[data-action="open-bank"]');
   await page.locator("[data-bank-pick]").first().click();
   assert.equal(await page.locator("#editWord").inputValue(),"海岸");
   await click(page,'[data-action="edit-apply"]');
   assert.equal((await draft(page)).quiz.questions[0].answer,"岸");
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   // Kun-reading / okurigana editor uses explicit alignment and retains kana.
   await click(page,'[data-cfg="kanjiMode"][data-value="manual"]');
   await page.locator("#kanjiInput").fill("走");
   await click(page,'[data-action="empty-test"]');
   await page.locator("#editWord").fill("走る");
   await page.locator("#editReading").fill("はしる");
   await page.locator("#editMeaning").fill("足を使って速く進む");
   await page.locator("#editParts").fill("はし/る");
   await page.locator("#editSentence").fill("公園を{}。");
   await click(page,'[data-action="edit-apply"]');
   const kun=(await draft(page)).quiz.questions[0];
   assert.equal(kun.prompt,"公園をハシる。");
   assert.equal(kun.answer,"走");
   await page.reload();
   assert.equal((await draft(page)).quiz.questions[0].prompt,kun.prompt);
   // Related-word review preserves the target and format, not the old surface.
   await click(page,'[data-review="0"]');
   assert.equal(await page.locator('[data-action="review-related"]').isDisabled(),false);
   await click(page,'[data-action="review-related"]');
   const related=(await draft(page)).quiz;
   assert.equal(related.config.count,1);
   assert.equal(related.config.format,"sentence");
   assert.equal(related.targets.join(""),"走");
   assert.equal(related.questions[0].answer,"走");
   assert.notEqual(related.questions[0].word.w,"走る");
   assert.equal(await page.locator("#printTest").isDisabled(),false);
   await page.reload();
   assert.deepEqual((await draft(page)).quiz.questions[0],related.questions[0]);
   // Whole-word reading: explicit mode, two answer cells, save and reopen.
   await page.locator("#kanjiInput").fill("明日");
   await click(page,'[data-action="empty-test"]');
   await page.locator("#editWord").fill("明日");
   await page.locator("#editReading").fill("あした");
   await page.locator("#editMeaning").fill("今日の次の日");
   await click(page,"#editWholeWord");
   await page.locator("#editSentence").fill("{}ははれるといいな。");
   assert.equal(await page.locator("#editParts").inputValue(),"一括");
   assert.equal(await page.locator('[data-edit-focus="明"]').isDisabled(),true);
   await click(page,'[data-action="edit-apply-bank"]');
   const whole=(await draft(page)).quiz.questions[0];
   assert.equal(whole.prompt,"アシタははれるといいな。");
   assert.equal(whole.answer,"明日");
   assert.equal(whole.cells,2);
   assert.equal(whole.word.sentence.mode,"whole");
   assert.equal(await page.locator("#printTest").isDisabled(),false);
   await page.reload();
   assert.deepEqual((await draft(page)).quiz.questions[0],whole);
   await page.goto(origin+"/guide.html");
   assert.equal(await page.locator("h1").count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.ok(await page.locator('a[href="./test.html"]').count()>=1);
   if(qaDir&&[1440,390].includes(viewport.width))await page.screenshot({path:path.join(qaDir,"guide-"+viewport.width+".png"),fullPage:true});
   await context.close();
  }
  assert.deepEqual(errors,[]);
  console.log("Browser regression checks passed");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
