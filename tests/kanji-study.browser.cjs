"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),pilot=process.env.KOTOBA_STUDY_PILOT==="1",
 full=pilot?null:path.join(root,"data/kanjivg/strokes.json"),pilotFixture=path.join(root,"tests/fixtures/kanjivg-pilot.json"),mode=full?"bundled-full":"pilot-fixture",mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json"};
const server=http.createServer(async(req,res)=>{try{const pathname=new URL(req.url,"http://localhost").pathname,p=path.resolve(root,"."+pathname);if(!p.startsWith(root+path.sep))throw Error("path");const body=await fs.readFile(pilot&&pathname==="/data/kanjivg/strokes.json"?pilotFixture:p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(body);}catch{res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch({headless:true}),origin="http://127.0.0.1:"+server.address().port;
 try{
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"/kanji-study.html?kanji="+encodeURIComponent("海"));
   await page.locator('[data-kanji="海"]').click();
   assert.match(await page.locator("#dataStatus").textContent(),full?/1,026 \/ 1,026字.*全件/:/12 \/ 1,026字.*一部データ/);
   assert.equal(await page.locator("#dataOptions").isVisible(),!full);
   assert.equal(await page.locator("#strokeCount").textContent(),"9画");
   assert.match(await page.locator("#radical").textContent(),/氵/);
   assert.ok(await page.locator("#comparePanel").isVisible());
   assert.ok(await page.locator('[data-compare="毎"]').isVisible());
   await page.evaluate(()=>{window.print=()=>{};});
   await page.locator("#printPractice").click();
   assert.equal(await page.locator("#practicePrint .print-step").count(),9);
   assert.equal(await page.locator("#practicePrint .print-cell").count(),8);
   if(width===1440){
    await page.emulateMedia({media:"print"});
    assert.ok(await page.locator("#practicePrint").isVisible());
    assert.equal(await page.locator(".worksheet-page").count(),1);
    // Chromium emits afterprint during page.pdf(); measure while the print DOM is still visible.
    const cellMm=await page.locator(".print-cell").first().evaluate(e=>e.getBoundingClientRect().height*25.4/96);
    assert.ok(Math.abs(cellMm-28)<.5,"expected 28mm for grade 2 before PDF: "+cellMm);
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});assert.equal(pdf.subarray(0,4).toString(),"%PDF");
    await page.emulateMedia({media:"screen"});
    await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    const qa=process.env.KOTOBA_STUDY_PRINT_QA_DIR;
    for(const tone of ["Color","Mono"]){
     await page.locator("#practiceBoth").click();await page.locator("#practice"+tone).click();await page.locator("#printPractice").click();
     await page.emulateMedia({media:"print"});
     assert.equal(await page.locator(".worksheet-page").count(),2);
     assert.equal(await page.locator('.worksheet-page[data-kind="student"] .worksheet-response div').count(),2);
     assert.equal(await page.locator('.worksheet-page[data-kind="answer"] .worksheet-word-answer').count()>0,true);
     assert.equal(await page.locator('[data-task="trace"]').count(),2);
     assert.equal(await page.locator('[data-task="independent"]').count(),6);
     assert.equal(await page.locator("#practicePrint").getAttribute("data-tone"),tone.toLowerCase());
     assert.equal(await page.locator('.worksheet-page[data-kind="student"]').getAttribute("data-size"),"large");
     assert.ok(Math.abs(await page.locator(".print-cell").first().evaluate(e=>e.getBoundingClientRect().height*25.4/96)-28)<.5);
     const strokes=await page.locator('.print-step').first().locator('path').evaluateAll(paths=>paths.map(p=>({color:p.getAttribute("stroke"),width:p.getAttribute("stroke-width")})));
     assert.equal(strokes[0].width,"5");
     assert.equal(strokes[0].color,tone==="Mono"?"#111111":"#b64b23");
     assert.ok(strokes.slice(1).every(s=>s.width==="2.8"&&s.color==="#d0d0d0"));
     const result=await page.pdf({preferCSSPageSize:true,printBackground:true});assert.equal(result.subarray(0,4).toString(),"%PDF");
     if(qa){await fs.mkdir(qa,{recursive:true});await fs.writeFile(path.join(qa,"sea-"+tone.toLowerCase()+".pdf"),result);}
     await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    }
    await page.locator("#practiceStandard").click();await page.locator("#printPractice").click();await page.emulateMedia({media:"print"});
    assert.ok(Math.abs(await page.locator(".print-cell").first().evaluate(e=>e.getBoundingClientRect().height*25.4/96)-21)<.5);
    await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    await page.locator("#practiceAutoSize").click();await page.locator("#practiceStudent").click();await page.locator("#practiceColor").click();
   }
   await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   // Batch from a review deep link: add, remove, select across grades, keep pupil and key separate.
   if(width===1440){
    await page.locator("#query").fill("海木");
    await page.locator("#packAddVisible").click();
    assert.equal(await page.locator("[data-pack-remove]").count(),2);
    await page.locator('[data-pack-remove="木"]').click();
    assert.equal(await page.locator("[data-pack-remove]").count(),1);
    await page.locator('[data-kanji="木"]').click();
    await page.locator("#packAddCurrent").click();
    await page.locator("#practiceBoth").click();await page.locator("#practiceMono").click();
    await page.locator("#packPrint").click();await page.emulateMedia({media:"print"});
    const sheets=await page.locator(".worksheet-page").evaluateAll(xs=>xs.map(x=>[x.dataset.kind,x.dataset.worksheetKanji]));
    const order=await page.locator("[data-pack-remove]").evaluateAll(xs=>xs.map(x=>x.dataset.packRemove));
    assert.deepEqual(sheets,[...order.map(k=>["student",k]),...order.map(k=>["answer",k])]);
    const result=await page.pdf({preferCSSPageSize:true,printBackground:true});assert.equal(result.subarray(0,4).toString(),"%PDF");
    const qa=process.env.KOTOBA_STUDY_PRINT_QA_DIR;if(qa){await fs.mkdir(qa,{recursive:true});await fs.writeFile(path.join(qa,"batch-mono.pdf"),result);}
    await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    // Staged pack contains both independent practice pages and keys, with no answers on student pages.
    await page.locator("#packStages").click();await page.emulateMedia({media:"print"});
    const stageSheets=await page.locator(".worksheet-page").evaluateAll(xs=>xs.map(x=>[x.dataset.kind,x.dataset.stage||"stroke"]));
    assert.deepEqual(stageSheets,[["student","stroke"],["student","stroke"],["student","read"],["student","sentence"],["answer","stroke"],["answer","stroke"],["answer","read"],["answer","sentence"]]);
    assert.equal(await page.locator('.stage-worksheet[data-kind="student"] .stage-answer').count(),0);
    assert.equal(await page.locator('.stage-worksheet[data-kind="student"][data-stage="sentence"] .stage-writing-cell').count(),2);
    assert.equal(await page.locator('.stage-worksheet[data-kind="answer"] .stage-answer').count(),4);
    const stagePdf=await page.pdf({preferCSSPageSize:true,printBackground:true});assert.equal(stagePdf.subarray(0,4).toString(),"%PDF");
    if(qa)await fs.writeFile(path.join(qa,"staged-mono.pdf"),stagePdf);
    await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    await page.locator("#query").fill("一二三十川山口日");
    await page.locator("#packAddVisible").click();
    assert.equal(await page.locator("[data-pack-remove]").count(),2);
    assert.match(await page.locator("#packStatus").textContent(),/6字まで/);
    await page.locator("#packClear").click();assert.equal(await page.locator("#packPrint").isDisabled(),true);
    await page.locator("#practiceStudent").click();await page.locator("#practiceColor").click();
    await page.locator("#query").fill("海");await page.locator('[data-kanji="海"]').click();
   }
   assert.ok(await page.locator(".word-card").count()>0);
   const before=await page.locator("#wordCount").textContent();
   await page.locator("#allWords").click();
   assert.equal(await page.locator("#allWords").getAttribute("aria-pressed"),"true");
   assert.ok(await page.locator(".word-card").count()>0);
   assert.notEqual(await page.locator("#wordCount").textContent(),before);
   assert.equal(await page.locator("#diagram path").count(),9);
   await page.locator("#next").click();
   assert.equal(await page.locator("#diagram path").count(),10);
   await page.locator("#all").click();
   assert.equal(await page.locator("#diagram path").count(),18);
   assert.equal(await page.locator("#next").isDisabled(),true);
   await page.locator("#reset").click();
   await page.locator("#play").click();
   await page.waitForFunction(()=>document.querySelectorAll("#diagram path").length>9);
   await page.locator("#play").click();
   await page.locator("#sameRadical").click();
   assert.equal(await page.locator('[data-radical="水"]').getAttribute("aria-pressed"),"true");
   assert.ok(await page.locator('[data-kanji="海"]').isVisible());
   await page.locator("#query").fill("");
   await page.locator('[data-grade="6"]').click();
   assert.match(await page.locator("#listCount").textContent(),/^191字/);
   assert.equal(await page.locator("#kanjiList button").count(),80);
   assert.equal(await page.locator("#strokeUnavailable").isVisible(),!full);
   await page.locator("#pageNext").click();
   assert.equal(await page.locator("#pageLabel").textContent(),"2 / 3");
   await page.locator('[data-grade="1"]').click();
   await page.locator("#query").fill("木");
   await page.locator('[data-kanji="木"]').click();
   assert.equal(await page.locator("#strokeCount").textContent(),"4画");
   assert.ok(await page.locator(".word-card").count()>0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await page.evaluate(()=>localStorage.length),0);
   assert.deepEqual(errors,[]);
   await page.close();
  }
  // Independent comparison module: 4 viewport widths and no stored records.
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"/kanji-contrast.html");
   await page.locator('[data-course-grade="4"]').click();
   assert.equal(await page.locator(".course-card").count(),3);
   await page.locator('[data-course-start="g4-1"]').click();
   assert.match(await page.locator("#coursePosition").textContent(),/1 \/ 3組/);
   await page.locator("#courseNext").click();assert.match(await page.locator("#coursePosition").textContent(),/2 \/ 3組/);
   await page.locator("#coursePrev").click();assert.match(await page.locator("#coursePosition").textContent(),/1 \/ 3組/);
   await page.locator("#courseQuiz").click();assert.equal(await page.locator("#progress").textContent(),"1 / 7問");
   await page.locator("#backLearn").click();assert.ok(await page.locator("#courseProgress").isVisible());
   if(width===1440){
    await page.evaluate(()=>{window.print=()=>{};});
    await page.locator("#mono").click();await page.locator('[data-course-print="g4-1"]').click();
    await page.emulateMedia({media:"print"});
    const kinds=await page.locator(".contrast-sheet").evaluateAll(xs=>xs.map(x=>x.dataset.kind));
    assert.deepEqual(kinds,["student","student","student","guide","answer","answer","answer"]);
    assert.equal(await page.locator(".course-guide .guide-step").count(),4);
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
    const qa=process.env.KOTOBA_STUDY_PRINT_QA_DIR;if(qa){await fs.mkdir(qa,{recursive:true});await fs.writeFile(path.join(qa,"contrast-course-mono.pdf"),pdf);}
    await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   }
   await page.locator("#courseLeave").click();
   await page.locator('[data-grade="0"]').click();
   await page.locator('[data-group="population"]').click();
   assert.equal(await page.locator("#comparison .meaning-card").count(),2);
   assert.equal(await page.locator("#comparison .meaning-visual svg[role=img]").count(),2);
   await page.locator("#hideVisuals").click();assert.equal(await page.locator("#comparison .meaning-visual").count(),0);
   await page.locator("#showVisuals").click();assert.equal(await page.locator("#comparison .meaning-visual").count(),2);
   await page.locator('[data-grade="2"]').click();assert.equal(await page.locator("#groups button").count(),2);
   await page.locator('[data-group="decimal-few"]').click();
   assert.match(await page.locator("#prerequisiteNote").textContent(),/小数を学んだ後/);
   assert.equal(await page.locator("#prerequisiteNote").isVisible(),true);
   await page.locator("#teachingGuidance summary").click();
   assert.match(await page.locator("#guidanceText").textContent(),/配当は2年/);
   await page.locator('[data-group="population"]').click();assert.equal(await page.locator("#prerequisiteNote").isVisible(),false);
   assert.equal(await page.locator("#teachingGuidance").getAttribute("open"),null);
   await page.locator("#startQuiz").click();assert.equal(await page.locator("#learn").isVisible(),false);
   assert.equal(await page.locator("#feedbackVisual .meaning-visual").count(),0);
   const prompt=await page.locator("#question").textContent(),correct=prompt.includes("この市")?"人口":"人工",wrong=correct==="人口"?"人工":"人口";
   await page.locator('[data-choice="'+wrong+'"]').click();assert.match(await page.locator("#feedback").textContent(),/答え：/);
   assert.equal(await page.locator("#feedbackVisual .meaning-visual").count(),1);
   await page.locator("#nextQuestion").click();assert.equal(await page.locator("#feedbackVisual .meaning-visual").count(),0);
   await page.locator('[data-choice="'+wrong+'"]').click();assert.match(await page.locator("#feedback").textContent(),/正解/);
   assert.equal(await page.locator("#summaryCount").textContent(),"1 / 2問 正解");
   assert.equal(await page.locator("[data-review-word]").count(),1);
   assert.equal(await page.locator("[data-review-word]").getAttribute("data-review-word"),correct);
   assert.match(await page.locator("#reviewPaperCount").textContent(),/1問.*問題 1枚・解説 1枚/);
   if(width===1440){
    await page.evaluate(()=>{window.print=()=>{};});
    const qa=process.env.KOTOBA_STUDY_PRINT_QA_DIR;
    for(const tone of ["Color","Mono"]){
     await page.locator("#review"+tone).click();await page.locator("#reviewPrintBoth").click();await page.emulateMedia({media:"print"});
     assert.equal(await page.locator(".review-sheet").count(),2);
     assert.equal(await page.locator('.review-sheet[data-kind="student"] .review-question').count(),1);
     assert.equal(await page.locator('.review-sheet[data-kind="student"] .paper-answer').count(),0);
     assert.equal(await page.locator('.review-sheet[data-kind="student"] .meaning-visual').count(),0);
     assert.equal(await page.locator('.review-sheet[data-kind="answer"] .meaning-visual').count(),1);
     assert.equal(await page.locator('.review-sheet[data-kind="answer"] .paper-answer').textContent(),"答え："+correct);
     assert.equal(await page.locator('.review-sheet[data-kind="student"] .review-question').getAttribute("data-review-variant"),"alternate");
     assert.ok(!(await page.locator('.review-sheet[data-kind="student"] h3').textContent()).includes(correct));
     const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
     if(qa)await fs.writeFile(path.join(qa,"contrast-review-"+tone.toLowerCase()+".pdf"),pdf);
     await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
     assert.equal(await page.locator("#summaryCount").textContent(),"1 / 2問 正解");
    }
    await page.locator("#reviewPrintStudent").click();await page.emulateMedia({media:"print"});
    assert.equal(await page.locator(".review-sheet").count(),1);assert.equal(await page.locator('.review-sheet[data-kind="answer"]').count(),0);
    await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   }
   await page.locator("#retryMissed").click();
   assert.equal(await page.locator("#progress").textContent(),"1 / 1問");assert.equal(await page.locator("#progress").getAttribute("data-round"),"review");
   assert.notEqual(await page.locator("#question").textContent(),prompt);
   assert.equal(await page.locator("#roundSummary").isVisible(),false);
   await page.locator('[data-choice="'+correct+'"]').click();
   assert.equal(await page.locator("#summaryCount").textContent(),"1 / 1問 正解");
   assert.equal(await page.locator("#retryMissed").isVisible(),false);
   assert.equal(await page.locator("#reviewPaper").isVisible(),false);
   assert.equal(await page.locator("#summaryTitle").textContent(),"復習のふり返り");
   await page.locator("#backLearn").click();assert.equal(await page.locator("#comparison .meaning-card").count(),2);
   await page.locator("#addGroup").click();
   await page.locator("#scopeKnown").click();assert.equal(await page.locator("#groups button").count(),3);
   await page.locator("#scopeExact").click();
   await page.locator('[data-grade="4"]').click();await page.locator('[data-group="shouka"]').click();
   await page.locator("#addGroup").click();assert.equal(await page.locator("[data-pack-remove]").count(),2);
   await page.locator("#mixedQuiz").click();assert.equal(await page.locator("#progress").textContent(),"1 / 5問");
   assert.ok((await page.locator("#questionReading").textContent()).includes("読み"));
   if(width===1440){
    // Five intentionally incorrect answers ensure the packet crosses a page boundary.
    for(let i=0;i<5;i++){
     const p=await page.locator("#question").textContent();
     const right=p.includes("この市")?"人口":p.includes("公園に")?"人工":p.includes("食べ物")?"消化":p.includes("しょうぼう")?"消火":"唱歌";
     const options=await page.locator("#answers button").evaluateAll(xs=>xs.map(x=>x.dataset.choice));
     assert.ok(options.includes(right),p);
     const incorrect=options.find(x=>x!==right);
     await page.locator('[data-choice="'+incorrect+'"]').click();assert.match(await page.locator("#feedback").textContent(),/答え：/);
     if(i<4)await page.locator("#nextQuestion").click();
    }
    assert.equal(await page.locator("#summaryCount").textContent(),"0 / 5問 正解");
    assert.match(await page.locator("#reviewPaperCount").textContent(),/5問.*問題 2枚・解説 2枚/);
    await page.locator("#reviewMono").click();await page.locator("#reviewPrintBoth").click();await page.emulateMedia({media:"print"});
    assert.deepEqual(await page.locator(".review-sheet").evaluateAll(xs=>xs.map(x=>x.dataset.kind)),["student","student","answer","answer"]);
    const student=await page.locator('.review-sheet[data-kind="student"] .review-question').evaluateAll(xs=>xs.map(x=>[x.dataset.reviewQuestionId,x.dataset.number]));
    const answer=await page.locator('.review-sheet[data-kind="answer"] .review-question').evaluateAll(xs=>xs.map(x=>[x.dataset.reviewQuestionId,x.dataset.number]));
    assert.equal(student.length,5);assert.deepEqual(student,answer);
    assert.equal(await page.locator('.review-sheet[data-kind="student"] .meaning-visual').count(),0);
    assert.equal(await page.locator('.review-sheet[data-kind="answer"] .meaning-visual').count(),5);
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
    const qa=process.env.KOTOBA_STUDY_PRINT_QA_DIR;if(qa)await fs.writeFile(path.join(qa,"contrast-review-batch-mono.pdf"),pdf);
    await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    assert.equal(await page.locator("#summaryCount").textContent(),"0 / 5問 正解");
   }
   await page.locator("#backLearn").click();
   await page.locator("#addVisible").click();assert.equal(await page.locator("[data-pack-remove]").count(),2);
   assert.match(await page.locator("#packStatus").textContent(),/4組まで/);
   assert.equal(await page.locator("#comparison .meaning-card").count(),3);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.equal(await page.evaluate(()=>localStorage.length),0);
   if(width===1440){
    await page.evaluate(()=>{window.print=()=>{};});
    for(const tone of ["color","mono"]){
     await page.locator("#"+tone).click();await page.locator("#printBoth").click();await page.emulateMedia({media:"print"});
     assert.equal(await page.locator(".contrast-sheet").count(),2);assert.equal(await page.locator('.contrast-sheet[data-kind="student"] .paper-answer').count(),0);assert.equal(await page.locator('.contrast-sheet[data-kind="answer"] .paper-answer').count(),3);
     assert.equal(await page.locator('.contrast-sheet[data-kind="student"] .reason-lines div').count(),6);
     assert.equal(await page.locator('.contrast-sheet[data-kind="student"] .meaning-visual').count(),0);
     assert.equal(await page.locator('.contrast-sheet[data-kind="answer"] .meaning-visual').count(),3);
     assert.equal(await page.locator('.contrast-sheet[data-kind="student"] .teacher-note').count(),0);
     assert.equal(await page.locator('.contrast-sheet[data-kind="answer"] .teacher-note').count(),1);
     const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});assert.equal(pdf.subarray(0,4).toString(),"%PDF");
     const qa=process.env.KOTOBA_STUDY_PRINT_QA_DIR;if(qa){await fs.mkdir(qa,{recursive:true});await fs.writeFile(path.join(qa,"contrast-"+tone+".pdf"),pdf);}
     await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    }
    await page.locator("#printPack").click();await page.emulateMedia({media:"print"});
    const packPages=await page.locator(".contrast-sheet").evaluateAll(xs=>xs.map(x=>[x.dataset.kind,x.dataset.printGroup]));
    assert.deepEqual(packPages,[["student","population"],["student","shouka"],["answer","population"],["answer","shouka"]]);
    assert.equal(await page.locator('.contrast-sheet[data-kind="student"] .paper-answer').count(),0);
    assert.equal(await page.locator('.contrast-sheet[data-kind="answer"] .paper-answer').count(),5);
    assert.equal(await page.locator('.contrast-sheet[data-kind="student"] .meaning-visual').count(),0);
    assert.equal(await page.locator('.contrast-sheet[data-kind="answer"] .meaning-visual').count(),5);
    const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true});
    const qa=process.env.KOTOBA_STUDY_PRINT_QA_DIR;if(qa)await fs.writeFile(path.join(qa,"contrast-batch-mono.pdf"),pdf);
    await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    await page.locator('[data-grade="5"]').click();await page.locator('[data-group="heat-thickness"]').click();
    assert.equal(await page.locator("#comparison .meaning-visual").count(),3);
    for(const tone of ["color","mono"]){
     await page.locator("#"+tone).click();await page.locator("#printBoth").click();await page.emulateMedia({media:"print"});
     assert.equal(await page.locator('.contrast-sheet[data-kind="student"] .meaning-visual').count(),0);
     assert.equal(await page.locator('.contrast-sheet[data-kind="answer"] .meaning-visual').count(),3);
     const result=await page.pdf({preferCSSPageSize:true,printBackground:true});
     assert.equal(result.subarray(0,4).toString(),"%PDF");
     if(qa)await fs.writeFile(path.join(qa,"contrast-visual-"+tone+".pdf"),result);
     await page.emulateMedia({media:"screen"});await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    }
   }
   if(width===1440){
    await page.locator('[data-grade="0"]').click();
    const ids=await page.locator("#groups button").evaluateAll(xs=>xs.map(x=>x.dataset.group));
    assert.equal(ids.length,24);let figureCount=0;
    for(const id of ids){
     await page.locator('[data-group="'+id+'"]').click();
     const cards=await page.locator("#comparison .meaning-card").count(),figs=await page.locator("#comparison .meaning-visual").count();
     assert.equal(figs,cards,"missing diagram "+id);figureCount+=figs;
     const errors=await page.locator("#comparison .meaning-visual svg").evaluateAll(xs=>xs.flatMap(x=>{const r=x.getBBox();return r.width<=0||r.height<=0||r.x<-3||r.y<-3||r.x+r.width>243||r.y+r.height>113?[x.getAttribute("aria-label")]:[];}));
     assert.deepEqual(errors,[],"diagram outside its viewBox: "+id);
    }
    assert.equal(figureCount,52);
   }
   await page.locator('[data-pack-remove="population"]').click();assert.equal(await page.locator("[data-pack-remove]").count(),1);
   await page.locator("#clearPack").click();assert.equal(await page.locator("#mixedQuiz").isDisabled(),true);
   assert.deepEqual(errors,[]);await page.close();
  }
  if(full){
   const qa=process.env.KOTOBA_STUDY_PRINT_QA_DIR;
   if(qa){
    const data=JSON.parse(await fs.readFile(full,"utf8")),max=Object.entries(data.characters).sort((a,b)=>b[1].strokeCount-a[1].strokeCount)[0],p=await browser.newPage({viewport:{width:1440,height:900}});
    await p.goto(origin+"/kanji-study.html?kanji="+encodeURIComponent(max[0]));await p.locator('[data-kanji="'+max[0]+'"]').click();
    await p.evaluate(()=>{window.print=()=>{};});await p.locator("#practiceBoth").click();await p.locator("#practiceMono").click();await p.locator("#printPractice").click();
    await p.emulateMedia({media:"print"});assert.equal(await p.locator(".print-step").count(),max[1].strokeCount);
    assert.ok(Math.abs(await p.locator(".print-cell").first().evaluate(e=>e.getBoundingClientRect().height*25.4/96)-21)<.5);
    await fs.writeFile(path.join(qa,"max-strokes-mono.pdf"),await p.pdf({preferCSSPageSize:true,printBackground:true}));await p.close();
   }
   const page=await browser.newPage();
   await page.route("**/data/kanjivg/strokes.json",route=>route.fulfill({path:pilotFixture,contentType:"application/json"}));
   await page.goto(origin+"/kanji-study.html?kanji="+encodeURIComponent("慣"));
   await page.locator('[data-kanji="慣"]').click();
   assert.equal(await page.locator("#strokeUnavailable").isVisible(),true);
   await page.locator("#dataOptions summary").click();
   await page.locator("#fullData").setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from("{}")});
   await page.waitForFunction(()=>document.getElementById("importStatus").textContent.startsWith("読込失敗"));
   assert.equal(await page.locator("#strokeUnavailable").isVisible(),true);
   await page.locator("#fullData").waitFor({state:"visible"});
   await page.waitForFunction(()=>!document.getElementById("fullData").disabled);
   const bytes=await fs.readFile(full);
   assert.equal(require("node:crypto").createHash("sha256").update(bytes).digest("hex"),"8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6");
   await page.locator("#fullData").setInputFiles({name:"strokes.json",mimeType:"application/json",buffer:bytes});
   await page.waitForFunction(()=>["success","error"].includes(document.getElementById("importStatus").dataset.state));
   assert.equal(await page.locator("#importStatus").getAttribute("data-state"),"success",await page.locator("#importStatus").textContent());
   assert.match(await page.locator("#dataStatus").textContent(),/1,026 \/ 1,026字/);
   assert.equal(await page.locator("#strokeCount").textContent(),"14画");
   assert.equal(await page.locator("#strokeUnavailable").isVisible(),false);
   assert.equal(await page.evaluate(()=>localStorage.length),0);
   await page.close();
  }
  // New read-only navigation: all six grades, real catalogue routes, legacy direct links, no writes.
  for(const width of [320,390,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.goto(origin+"/kanji-home.html?grade=4");
   await page.locator('[data-home-grade="4"][aria-pressed="true"]').waitFor();
   await page.evaluate(()=>{localStorage.setItem("kotoba-v1","fixture-practice");localStorage.setItem("kotoba-test-draft-v1","fixture-draft");localStorage.setItem("kotoba-test-library-v1","fixture-library");});
   assert.match(await page.locator("#gradeStatus").textContent(),/4年配当.*202字/);
   assert.match(await page.locator("#homeCounts").textContent(),/1,026字.*4,812語.*52語/);
   assert.equal(await page.locator("#homeTest").getAttribute("href"),"./test.html");
   assert.equal(await page.locator("#homePractice").getAttribute("href"),"./index.html");
   for(let g=1;g<=6;g++){
    await page.locator('[data-home-grade="'+g+'"]').click();
    assert.match(await page.locator("#gradeStatus").textContent(),new RegExp("^"+g+"年配当"));
    assert.equal(await page.locator("#homeStudy").getAttribute("href"),"./kanji-study.html?grade="+g);
    assert.equal(await page.locator("#homeContrast").getAttribute("href"),"./kanji-contrast.html?grade="+g);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   // The grade selector and first usable purpose must appear without scrolling on common devices.
   await page.locator('[data-home-grade="4"]').click();
   const geometry=await page.evaluate(()=>({first:document.querySelector(".purpose").getBoundingClientRect().top,grades:[...document.querySelectorAll(".grade")].map(e=>e.getBoundingClientRect().height),cards:[...document.querySelectorAll(".purpose")].map(e=>e.getBoundingClientRect().height)}));
   assert.ok(geometry.first<600,"purpose cards too far below the top: "+geometry.first);
   assert.ok(geometry.grades.every(h=>h>=48)&&geometry.cards.every(h=>h>=96));
   assert.equal(await page.locator("#testSample").textContent(),"機械");
   assert.equal(await page.locator(".test-sample .answer-line").count(),1);
   assert.equal(await page.locator(".test-sample .answer-box").count(),0);
   await page.locator('[data-home-grade="6"]').click();
   await page.locator("#homeStudy").click();await page.locator('#grades [data-grade="6"][aria-pressed="true"]').waitFor();
   assert.match(await page.locator("#listCount").textContent(),/^191字/);
   await page.locator("#studyHome").click();await page.locator('[data-home-grade="6"][aria-pressed="true"]').waitFor();
   await page.locator('[data-home-grade="4"]').click();await page.locator("#homeContrast").click();
   await page.locator('[data-course-grade="4"][aria-pressed="true"]').waitFor();
   assert.equal(await page.locator("#gradeChoices [data-grade=\"4\"]").getAttribute("aria-pressed"),"true");
   assert.equal(await page.locator(".course-card").count(),3);
   await page.locator("#contrastHome").click();await page.locator('[data-home-grade="4"][aria-pressed="true"]').waitFor();
   await page.goto(origin+"/kanji-study.html?grade=6&kanji="+encodeURIComponent("海"));
   await page.locator('#grades [data-grade="0"][aria-pressed="true"]').waitFor();
   assert.equal(await page.locator('[data-kanji="海"]').count(),1);
   await page.goto(origin+"/kanji-home.html?grade=99");
   await page.locator('[data-home-grade="1"][aria-pressed="true"]').waitFor();
   assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),{"kotoba-v1":"fixture-practice","kotoba-test-draft-v1":"fixture-draft","kotoba-test-library-v1":"fixture-library"});
   assert.deepEqual(errors,[]);await page.close();
  }
  if(full){
   // Normal bundled page: recovery from HTTP errors, invalid JSON, and a partial dataset.
   for(const initial of ["http","invalid","partial"]){
    const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    let requests=0;
    await page.route("**/data/kanjivg/strokes.json",async route=>{
     requests++;
     if(requests===1){
      if(initial==="http")return route.fulfill({status:503,body:"Unavailable"});
      if(initial==="invalid")return route.fulfill({status:200,contentType:"application/json",body:"{\"bad\":true}"});
      return route.fulfill({path:pilotFixture,contentType:"application/json"});
     }
     // A second failure must preserve existing partial data and visible vocabulary.
     if(requests===2)return route.fulfill({status:503,body:"Unavailable"});
     return route.continue();
    });
    await page.goto(origin+"/kanji-study.html?grade=2&kanji="+encodeURIComponent("海"));
    await page.locator('[data-kanji="海"]').waitFor();
    assert.ok(await page.locator("#fetchRecovery").isVisible());
    assert.equal(await page.locator("#fetchStatus").getAttribute("data-state"),initial==="partial"?"partial":"error");
    assert.equal(await page.locator("#selectedKanji").textContent(),"海");
    assert.ok(await page.locator("#wordList .word-card").count()>0);
    const before=await page.locator("#dataStatus").textContent();
    await page.locator("#retryFetch").click();
    await page.waitForFunction(()=>document.getElementById("fetchStatus").dataset.state==="error"&&!document.getElementById("retryFetch").disabled);
    assert.equal(await page.locator("#dataStatus").textContent(),before);
    assert.equal(await page.locator("#selectedKanji").textContent(),"海");
    if(initial==="partial")assert.equal(await page.locator("#strokeUnavailable").isVisible(),false);
    await page.locator("#retryFetch").click();
    await page.waitForFunction(()=>document.getElementById("fetchStatus").dataset.state==="success");
    assert.match(await page.locator("#dataStatus").textContent(),/1,026 \/ 1,026字.*全件/);
    assert.equal(await page.locator("#fetchRecovery").isVisible(),false);
    assert.equal(await page.locator("#dataOptions").isVisible(),false);
    assert.equal(await page.locator("#selectedKanji").textContent(),"海");
    assert.equal(await page.locator("#strokeCount").textContent(),"9画");
    assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
    assert.deepEqual(errors,[]);
    await page.close();
   }
   console.log("Bundled-data recovery: HTTP failure, invalid JSON and partial-data retry passed");
  }
  console.log("Kanji study and home navigation browser checks passed ("+mode+", 4 viewport widths)");
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
