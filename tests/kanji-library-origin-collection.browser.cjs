"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs/promises"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,".."),mime={".html":"text/html; charset=utf-8",".css":"text/css",".js":"text/javascript",".json":"application/json",".png":"image/png",".webp":"image/webp"};
const server=http.createServer(async(req,res)=>{try{const p=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));if(!p.startsWith(root+path.sep))throw Error("path");const body=await fs.readFile(p);res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(body);}catch{res.writeHead(404);res.end();}});
async function main(){
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const browser=await chromium.launch(),origin="http://127.0.0.1:"+server.address().port,out=process.env.KOTOBA_COLLECTION_QA_DIR;
 try{
  if(out)await fs.mkdir(out,{recursive:true});
  for(const width of [320,390,1024,1440]){
   const p=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];
   p.on("pageerror",e=>errors.push(e.message));p.on("request",r=>requests.push(r.url()));
   await p.route("**/collection-02-scenes-ready.json",r=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({schemaVersion:1,collectionId:"02",ready:false})}));
   await p.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("日"));
   await p.waitForFunction(()=>!document.getElementById("originPack02").disabled);
   // A third collection of meaning models is independent of historical glyph assets.
   assert.ok(await p.locator("#originSigns").isVisible());
   assert.deepEqual(await p.locator("#signExamples button").allTextContents(),["一","二","三","上","下","本","末"]);
   for(const [k,v] of [["一","1"],["二","2"],["三","3"],["上","above"],["下","below"],["本","root"],["末","tip"]]){
    await p.locator('[data-sign-example="'+k+'"]').click();
    assert.equal(await p.locator("#signModel").getAttribute("data-value"),v);
    assert.ok(await p.locator("#signAnswer").isHidden());
    if(Number(v))assert.equal(await p.locator("#signModel .sign-bar").count(),Number(v));
    else if(["root","tip"].includes(v))assert.equal(await p.locator("#signModel .sign-tree").getAttribute("data-position"),v);
    else assert.equal(await p.locator("#signModel .sign-position").getAttribute("data-position"),v);
    await p.locator("#signReveal").click();assert.equal(await p.locator("#signAnswer").textContent(),k);
    await p.locator("#signReveal").click();assert.ok(await p.locator("#signAnswer").isHidden());
   }
   await p.locator("#signQuizStart").click();
   const signAnswers={"1":"一","2":"二","3":"三",above:"上",below:"下",root:"本",tip:"末"},signSeen=new Set();
   for(let i=0;i<7;i++){
    const k=signAnswers[await p.locator("#signModel").getAttribute("data-value")];assert.ok(k&&!signSeen.has(k));signSeen.add(k);
    assert.equal(await p.locator("#signOptions button").count(),7);
    const wrong=Object.values(signAnswers).find(x=>x!==k);
    await p.locator('[data-sign-option="'+wrong+'"]').click();assert.match(await p.locator("#signStatus").textContent(),/もういちど/);assert.ok(await p.locator("#signAnswer").isHidden());
    await p.locator('[data-sign-option="'+k+'"]').click();assert.equal(await p.locator("#signAnswer").textContent(),k);
    await p.locator("#signNext").click();
   }
   assert.equal(signSeen.size,7);assert.match(await p.locator("#signStatus").textContent(),/7もん ぜんぶ/);
   if(out&&width===390){await p.locator('[data-sign-example="上"]').click();await p.locator("#signReveal").click();await p.locator("#originSigns").screenshot({path:path.join(out,"collection03-signs-mobile.png")});}
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   // Build characters by tapping parts; an incorrect part must not fill a slot.
   assert.ok(await p.locator("#originCompounds").isVisible());
   const builders={"林":["木","木"],"森":["木","木","木"],"休":["亻","木"],"岩":["山","石"],"畑":["火","田"],"男":["田","力"],"明":["日","月"],"鳴":["口","鳥"],"品":["口","口","口"],"信":["亻","言"],"好":["女","子"],"意":["音","心"]};
   const clueToKanji=new Map();
   for(const [kanji,parts] of Object.entries(builders)){
    await p.locator('[data-compound-example="'+kanji+'"]').click();
    clueToKanji.set(await p.locator("#compoundClue").textContent(),kanji);
    assert.equal(await p.locator("#compoundBoard .compound-slot").count(),parts.length);
    assert.ok(await p.locator("#compoundAnswer").isHidden());
    const options=await p.locator("#compoundChoices button").allTextContents();assert.equal(options.length,6);assert.equal(new Set(options).size,6);assert.ok(parts.every(part=>options.includes(part)));const wrong=options.find(x=>x!==parts[0]);
    await p.locator('[data-compound-part="'+wrong+'"]').click();assert.equal(await p.locator("#compoundBoard").getAttribute("data-filled"),"0");
    assert.match(await p.locator("#compoundStatus").textContent(),/もういちど/);
    for(const part of parts)await p.locator('[data-compound-part="'+part+'"]').click();
    assert.equal(await p.locator("#compoundAnswer").textContent(),kanji);
    assert.match(await p.locator("#compoundSource").getAttribute("href"),/^https:\/\/www\.kanjipedia\.jp\/kanji\//);
    await p.locator("#compoundReset").click();assert.equal(await p.locator("#compoundBoard").getAttribute("data-filled"),"0");assert.ok(await p.locator("#compoundAnswer").isHidden());
   }
   await p.locator("#compoundQuizStart").click();const built=new Set();
   for(let i=0;i<5;i++){
    const clue=(await p.locator("#compoundClue").textContent()).replace(/^\d+ \/ 5 もん　/,""),k=clueToKanji.get(clue);
    assert.ok(k&&!built.has(k));built.add(k);
    for(const part of builders[k])await p.locator('[data-compound-part="'+part+'"]').click();
    assert.equal(await p.locator("#compoundAnswer").textContent(),k);
    await p.locator("#compoundNext").click();
   }
   assert.equal(built.size,5);assert.match(await p.locator("#compoundStatus").textContent(),/5もん ぜんぶ/);
   if(out&&width===390){
    await p.locator('[data-compound-example="森"]').click();
    await p.locator('[data-compound-part="木"]').click();await p.locator('[data-compound-part="木"]').click();await p.locator('[data-compound-part="木"]').click();
    await p.locator("#originCompounds").screenshot({path:path.join(out,"collection04-compounds-mobile.png")});
   }
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   // Meaning and sound are two distinct roles, not a single arbitrary component match.
   assert.ok(await p.locator("#originPhonetics").isVisible());
   const phonetics={"町":["田","丁","チョウ"],"晴":["日","青","セイ"],"語":["言","吾","ゴ"],"清":["氵","青","セイ"],"銅":["金","同","ドウ"],"精":["米","青","セイ"],"情":["忄","青","ジョウ"],"時":["日","寺","ジ"],"詩":["言","寺","シ"],"待":["彳","寺","タイ"],"持":["扌","寺","ジ"],"校":["木","交","コウ"],"洋":["氵","羊","ヨウ"],"油":["氵","由","ユ"],"宙":["宀","由","チュウ"]};
   assert.deepEqual(await p.locator("#phoneticExamples button").allTextContents(),Object.keys(phonetics));
   for(const [k,[meaning,sound,reading]] of Object.entries(phonetics)){
    await p.locator('[data-phonetic-example="'+k+'"]').click();
    assert.equal(await p.locator("#phoneticTarget").textContent(),k);
    assert.equal(await p.locator("#phoneticBoard").getAttribute("data-phase"),"meaning");
    const opts=await p.locator("#phoneticChoices button").allTextContents();assert.equal(opts.length,4);assert.equal(new Set(opts).size,4);
    await p.locator('[data-phonetic-part="'+sound+'"]').click();assert.equal(await p.locator("#phoneticBoard").getAttribute("data-phase"),"meaning");assert.match(await p.locator("#phoneticStatus").textContent(),/もういちど/);
    await p.locator('[data-phonetic-part="'+meaning+'"]').click();
    assert.equal(await p.locator("#phoneticBoard").getAttribute("data-phase"),"sound");assert.ok(await p.locator('[data-phonetic-part="'+meaning+'"]').isDisabled());
    assert.ok(await p.locator("#phoneticResult").isHidden());
    await p.locator('[data-phonetic-part="'+sound+'"]').click();
    assert.equal(await p.locator("#phoneticBoard").getAttribute("data-phase"),"done");
    assert.equal(await p.locator('[data-role="meaning"] .phonetic-part').textContent(),meaning);
    assert.equal(await p.locator('[data-role="sound"] .phonetic-part').textContent(),sound);
    assert.match(await p.locator('[data-role="sound"] small').textContent(),new RegExp(reading));
    assert.ok(await p.locator("#phoneticResult").isVisible());
    assert.equal(await p.locator("#phoneticSeries").isVisible(),["青","寺","由"].includes(sound));
    if(out&&width===390&&k==="晴")await p.locator("#originPhonetics").screenshot({path:path.join(out,"collection05-phonetics-mobile.png")});
    await p.locator("#phoneticReset").click();assert.equal(await p.locator("#phoneticBoard").getAttribute("data-phase"),"meaning");assert.ok(await p.locator("#phoneticResult").isHidden());
   }
   await p.locator("#phoneticQuizStart").click();const phoneticSeen=new Set();
   for(let i=0;i<5;i++){
    const k=await p.locator("#phoneticTarget").textContent();assert.ok(phonetics[k]&&!phoneticSeen.has(k));phoneticSeen.add(k);
    assert.equal(await p.locator("#phoneticProgress").textContent(),(i+1)+" / 5 もん");
    for(const part of phonetics[k].slice(0,2))await p.locator('[data-phonetic-part="'+part+'"]').click();
    await p.locator("#phoneticNext").click();
   }
   assert.equal(phoneticSeen.size,5);assert.match(await p.locator("#phoneticStatus").textContent(),/5もん ぜんぶ/);
   // Family filters and sibling navigation keep actual sound relationships and independent readings.
   for(const [sound,expected] of [["青",["晴","清","精","情"]],["寺",["時","詩","待","持"]],["由",["油","宙"]]]){
    await p.locator('[data-phonetic-filter="'+sound+'"]').click();
    assert.deepEqual(await p.locator("#phoneticExamples button:visible").allTextContents(),expected);
    const k=expected[0];
    for(const part of phonetics[k].slice(0,2))await p.locator('[data-phonetic-part="'+part+'"]').click();
    assert.equal(await p.locator("#phoneticSeries button").count(),expected.length);
    await p.locator('[data-phonetic-family-member="'+expected[1]+'"]').click();assert.equal(await p.locator("#phoneticTarget").textContent(),expected[1]);
    assert.equal(await p.locator("#phoneticBoard").getAttribute("data-phase"),"meaning");
    await p.locator("#phoneticQuizStart").click();const seen=new Set();
    for(let i=0;i<expected.length;i++){
     const member=await p.locator("#phoneticTarget").textContent();assert.ok(expected.includes(member)&&!seen.has(member));seen.add(member);
     assert.equal(await p.locator("#phoneticProgress").textContent(),(i+1)+" / "+expected.length+" もん");
     for(const part of phonetics[member].slice(0,2))await p.locator('[data-phonetic-part="'+part+'"]').click();
     await p.locator("#phoneticNext").click();
    }
    assert.equal(seen.size,expected.length);
   }
   await p.locator('[data-phonetic-filter="all"]').click();assert.equal(await p.locator("#phoneticExamples button:visible").count(),15);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   // Cross-collection review: four choices, balanced quick round, retry only missed.
   // Collection 06: exact six creative scene illustrations, not historical glyphs.
   assert.ok(await p.locator("#originPictureModels").isVisible());
   const pictureKeys=["田","雨","魚","鳥","馬","牛"];
   assert.deepEqual(await p.locator("#pictureExamples button").allTextContents(),pictureKeys);
   assert.equal(requests.filter(url=>url.includes("/collection-06/images/")).length,0);
   for(const k of pictureKeys){
    await p.locator('[data-picture-example="'+k+'"]').click();assert.equal(await p.locator("#pictureTarget").textContent(),k);
    assert.ok(await p.locator("#pictureAnswer").isHidden());
    const opts=await p.locator("#pictureChoices button").evaluateAll(es=>es.map(e=>e.dataset.pictureOption));
    assert.equal(opts.length,4);assert.equal(new Set(opts).size,4);assert.ok(opts.includes(k));
    await p.locator('[data-picture-option="'+opts.find(x=>x!==k)+'"]').click();
    assert.match(await p.locator("#pictureStatus").textContent(),/もういちど/);assert.ok(await p.locator("#pictureAnswer").isHidden());
    await p.locator('[data-picture-option="'+k+'"]').click();
    assert.ok(await p.locator("#pictureAnswer").isVisible());assert.match(await p.locator("#pictureSource").getAttribute("href"),/^https:\/\/www\.kanjipedia\.jp\/kanji\//);
    const sceneId={"田":"field","雨":"rain","魚":"fish","鳥":"bird","馬":"horse","牛":"cow"}[k];
    assert.equal(await p.locator("#pictureChoices button img").count(),4);
    assert.equal(await p.locator("#pictureScene img").getAttribute("src"),"./data/origins/collection-06/scenes/"+sceneId+".webp");
    assert.ok(await p.locator("#pictureChoices img, #pictureScene img").evaluateAll(async es=>{await Promise.all(es.map(e=>e.decode()));return es.every(e=>e.naturalWidth===508&&e.naturalHeight===508&&!e.hidden);}));
    const ancient=p.locator("#pictureHistorical img");await ancient.waitFor({state:"visible"});
    assert.equal(await ancient.getAttribute("src"),"./data/origins/collection-06/images/"+sceneId+".png");
    assert.deepEqual(await ancient.evaluate(e=>[e.naturalWidth,e.naturalHeight]),[600,600]);
    assert.match(await ancient.getAttribute("alt"),new RegExp(k+"の甲骨文字の一例"));assert.equal(await p.locator("#pictureModern").textContent(),k);
    assert.ok(await p.locator("#pictureComparePrompt").isVisible());assert.equal(await p.locator("#pictureHistoricalStatus").textContent(),"");
    assert.match(await p.locator("#pictureHistoricalSource").getAttribute("href"),/^https:\/\/commons\.wikimedia\.org\/w\/index\.php\?title=File:.*&oldid=\d+$/);
    if(k==="鳥")assert.match(await p.locator("#pictureHistoricalCredit").textContent(),/Richard Sears/);
    assert.ok(await p.locator("#pictureAnswer").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    if(out&&width===390&&k==="牛")await p.locator("#originPictureModels").screenshot({path:path.join(out,"collection06-pictures-mobile.png")});
    await p.locator("#pictureReset").click();assert.ok(await p.locator("#pictureAnswer").isHidden());assert.equal(await p.locator("#pictureHistorical img").count(),0);
   }
   await p.locator("#pictureQuizStart").click();const extraPictureSeen=new Set();
   for(let i=0;i<6;i++){
    const k=await p.locator("#pictureTarget").textContent();assert.ok(pictureKeys.includes(k)&&!extraPictureSeen.has(k));extraPictureSeen.add(k);
    assert.match(await p.locator("#picturePrompt").textContent(),new RegExp("^"+(i+1)+" / 6"));
    await p.locator('[data-picture-option="'+k+'"]').click();await p.locator("#pictureNext").click();
   }
   assert.equal(extraPictureSeen.size,6);assert.match(await p.locator("#pictureStatus").textContent(),/6もん ぜんぶ/);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   const kindOf=k=>"日月山川火木水人目口田雨魚鳥馬牛".includes(k)?"picture":"一二三上下本末".includes(k)?"sign":"林森休岩畑男明鳴品信好意".includes(k)?"compound":"phonetic";
   await p.locator("#masterStart8").click();
   const masterSeen=new Set(),kindsSeen={picture:0,sign:0,compound:0,phonetic:0};let missedKanji="";
   for(let i=0;i<8;i++){
    const k=await p.locator("#masterTarget").textContent(),kind=kindOf(k);
    assert.ok(k&&!masterSeen.has(k));masterSeen.add(k);kindsSeen[kind]++;
    assert.equal(await p.locator("#masterProgress").textContent(),(i+1)+" / 8 もん");
    assert.equal(await p.locator("#masterChoices button").count(),4);
    if(i===0){missedKanji=k;await p.locator('[data-master-kind="'+(kind==="picture"?"sign":"picture")+'"]').click();assert.match(await p.locator("#masterStatus").textContent(),/もういちど/);assert.ok(await p.locator("#masterAnswer").isHidden());}
    await p.locator('[data-master-kind="'+kind+'"]').click();assert.ok(await p.locator("#masterAnswer").isVisible());assert.match(await p.locator("#masterSource").getAttribute("href"),/^https:\/\//);
    if(out&&width===390&&i===0)await p.locator("#originMaster").screenshot({path:path.join(out,"master-review-mobile.png")});
    await p.locator("#masterNext").click();
   }
   assert.deepEqual(kindsSeen,{picture:2,sign:2,compound:2,phonetic:2});assert.ok(await p.locator("#masterSummary").isVisible());
   assert.match(await p.locator("#masterSummaryDetail").textContent(),new RegExp(missedKanji));
   await p.locator("#masterRetry").click();assert.equal(await p.locator("#masterProgress").textContent(),"1 / 1 もん");assert.equal(await p.locator("#masterTarget").textContent(),missedKanji);
   await p.locator('[data-master-kind="'+kindOf(missedKanji)+'"]').click();await p.locator("#masterNext").click();assert.ok(await p.locator("#masterRetry").isHidden());
   if(width===1440){
    await p.locator("#masterStartAll").click();const allSeen=new Set();
    for(let i=0;i<50;i++){
     const k=await p.locator("#masterTarget").textContent();assert.ok(k&&!allSeen.has(k));allSeen.add(k);
     await p.locator('[data-master-kind="'+kindOf(k)+'"]').click();await p.locator("#masterNext").click();
    }
    assert.equal(allSeen.size,50);assert.match(await p.locator("#masterSummaryText").textContent(),/50もん/);
   }
   // Grade cards, scoped review and printable material never pull a character from another grade.
   const expectedGrades={1:"日月山川火木水人目口田雨一二三上下本林森休男町校",2:"魚鳥馬牛岩明鳴晴語時",3:"畑品意詩待持洋油",4:"末信好清",5:"銅精情",6:"宙"};
   const counts=[50,24,10,8,4,3,1];
   await p.locator(".master-grade-catalogue summary").click();
   for(let g=1;g<=6;g++){
    await p.locator('[data-master-grade="'+g+'"]').click();
    assert.equal(await p.locator("#masterGradeCatalogue button").count(),counts[g]);
    assert.deepEqual((await p.locator("#masterGradeCatalogue button").allTextContents()).sort(),Array.from(expectedGrades[g]).sort());
    assert.equal(await p.locator("#masterStartAll").textContent(),counts[g]+"もん ぜんぶ");
    assert.equal(await p.locator("#masterStart8").isHidden(),counts[g]<=8);
    assert.ok(await p.locator("#masterBody").isHidden());
    await p.locator("#masterGradeCatalogue button").first().click();
    assert.ok(await p.locator("#masterGradeDetail").isVisible());
   }
   await p.locator("#masterStartAll").click();assert.equal(await p.locator("#masterTarget").textContent(),"宙");
   await p.locator('[data-master-kind="phonetic"]').click();await p.locator("#masterNext").click();
   assert.match(await p.locator("#masterSummaryText").textContent(),/1もん/);
   await p.locator('[data-master-grade="2"]').click();await p.locator("#masterStart8").click();
   const gradeSeen=new Set();for(let i=0;i<8;i++){
    const k=await p.locator("#masterTarget").textContent();assert.ok(expectedGrades[2].includes(k)&&!gradeSeen.has(k));gradeSeen.add(k);
    await p.locator('[data-master-kind="'+kindOf(k)+'"]').click();await p.locator("#masterNext").click();
   }
   assert.equal(gradeSeen.size,8);
   await p.locator('[data-master-grade="4"]').click();
   await p.locator(".origin-master-work-controls summary").click();
   await p.evaluate(()=>{window.__gradePrinted=0;window.print=()=>window.__gradePrinted++;});
   await p.locator("#masterPrint").click();await p.waitForFunction(()=>window.__gradePrinted===1&&document.querySelectorAll(".master-work-page").length===2);
   assert.equal(await p.locator('.master-work-page[data-kind="student"] .master-work-row').count(),4);
   assert.deepEqual((await p.locator('.master-work-page[data-kind="student"] [data-master-work-kanji]').evaluateAll(es=>es.map(e=>e.dataset.masterWorkKanji))).sort(),Array.from(expectedGrades[4]).sort());
   assert.equal(await p.locator('.master-work-page[data-kind="answer"]').getAttribute("data-master-grade"),"4");
   if(out&&width===1440){await p.emulateMedia({media:"print"});await p.pdf({path:path.join(out,"master-grade4-work.pdf"),preferCSSPageSize:true,printBackground:true});await p.emulateMedia({media:"screen"});}
   await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   await p.locator(".origin-master-work-controls summary").click();
   await p.locator('[data-master-grade="0"]').click();
   assert.equal(await p.locator("#masterGradeCatalogue button").count(),50);
   await p.locator(".master-grade-catalogue summary").click();
   // Fixed eight-question print path; key never appears in the student page.
   await p.locator(".origin-master-work-controls summary").click();
   await p.evaluate(()=>{window.__masterPrinted=0;window.print=()=>window.__masterPrinted++;});
   await p.locator("#masterPrint").click();await p.waitForFunction(()=>window.__masterPrinted===1&&document.querySelectorAll(".master-work-page").length===2);
   const ms=p.locator('.master-work-page[data-kind="student"]'),ma=p.locator('.master-work-page[data-kind="answer"]');
   assert.equal(await ms.locator(".master-work-row").count(),8);assert.equal(await ms.locator(".master-work-blank").count(),8);assert.equal(await ms.locator(".master-work-key").count(),0);
   assert.deepEqual(await ma.locator(".master-work-key-label").allTextContents(),["ア 象形","イ 指事","ウ 会意","エ 形声","イ 指事","ア 象形","エ 形声","ウ 会意"]);
   assert.equal(await ma.locator(".master-work-key a").count(),8);
   if(out&&width===1440){await p.emulateMedia({media:"print"});await p.pdf({path:path.join(out,"master-review-work.pdf"),preferCSSPageSize:true,printBackground:true});await p.emulateMedia({media:"screen"});}
   await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   await p.locator("#masterPrintStudent").click();await p.locator("#masterPrint").click();await p.waitForFunction(()=>window.__masterPrinted===2&&document.querySelectorAll(".master-work-page").length===1);
   if(out&&width===1440){await p.emulateMedia({media:"print"});await p.pdf({path:path.join(out,"master-review-student.pdf"),preferCSSPageSize:true,printBackground:true});await p.emulateMedia({media:"screen"});}
   await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   assert.match(await p.locator("#originCollectionCount").textContent(),/10字.*5字/);
   assert.deepEqual(await p.locator("#originChoices button").allTextContents(),["日","月","山","川","火"]);
   assert.ok(await p.locator("#originWorkControls").isVisible());
   await p.locator("#originPack02").click();
   assert.deepEqual(await p.locator("#originChoices button").allTextContents(),["木","水","人","目","口"]);
   assert.ok(await p.locator("#originWorkControls").isHidden());assert.ok(await p.locator("#originWorkPending").isVisible());
   for(const k of ["木","水","人","目","口"]){
    await p.locator('[data-origin-kanji="'+k+'"]').click();
    assert.equal(await p.locator("#originTitle").textContent(),k+"の成り立ち");
    assert.ok(await p.locator("#originAnswer").isHidden());
    await p.locator("#originAncient img").waitFor({state:"visible"});
    assert.deepEqual(await p.locator("#originAncient img").evaluate(e=>[e.naturalWidth,e.naturalHeight]),[600,600]);
    await p.locator("#originReveal").click();
    assert.ok(await p.locator("#originAnswer").isVisible());
    assert.ok(await p.locator("#originSceneImage").isHidden());
    assert.match(await p.locator("#originSceneStatus").textContent(),/準備中/);
    assert.match(await p.locator("#originAssetLink").getAttribute("href"),/^https:\/\/commons\.wikimedia\.org\/w\/index\.php/);
    if(k==="木")assert.match(await p.locator("#originAssetCredit").textContent(),/Yug/);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
   }
   assert.equal(requests.filter(u=>/\/scenes\/(tree|water|person|eye|mouth)\./.test(u)).length,0,"Do not request unavailable scene assets");
   if(out&&width===390)await p.locator("#originPanel").screenshot({path:path.join(out,"collection02-mobile.png")});
   // Independent collection-02 print path uses verified old glyphs and modern stroke models only.
   assert.ok(await p.locator("#originGlyphWorkControls").isVisible());
   await p.waitForFunction(()=>document.getElementById("dataStatus").textContent.includes("1,026 / 1,026字"));
   await p.locator("#originGlyphWorkControls summary").click();
   await p.evaluate(()=>{window.__glyphPrinted=0;window.print=()=>window.__glyphPrinted++;});
   await p.locator("#originGlyphWorkPrint").click();
   await p.waitForFunction(()=>window.__glyphPrinted===1&&document.querySelectorAll(".origin-glyph-work").length===2);
   const student=p.locator(".origin-glyph-work[data-kind=student]"),answer=p.locator(".origin-glyph-work[data-kind=answer]");
   assert.equal(await student.locator(".origin-work-choice svg").count(),5);
   assert.equal(await student.locator(".origin-work-old img").count(),5);
   assert.equal(await student.locator(".origin-work-row .origin-work-letter").count(),5);
   assert.equal(await student.locator(".origin-work-cell").count(),5);
   assert.deepEqual(await answer.locator("h2").allTextContents(),["C　木　｜　木の幹・枝・根","E　水　｜　流れる水と水滴","A　人　｜　横から見た人","D　目　｜　人の目","B　口　｜　開いた口"]);
   assert.equal(await answer.locator(".origin-work-source a").count(),10);
   assert.ok(await student.locator("img").evaluateAll(es=>es.every(e=>e.complete&&e.naturalWidth===600)));
   assert.match(await answer.locator(".origin-work-credit").textContent(),/Yug.*Wargaz/);
   assert.equal(await student.getAttribute("data-origin-tone"),"mono");
   if(out&&width===1440){await p.emulateMedia({media:"print"});await p.pdf({path:path.join(out,"collection02-glyph-work.pdf"),preferCSSPageSize:true,printBackground:true});await p.emulateMedia({media:"screen"});}
   await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   await p.locator("#originGlyphWorkStudent").click();await p.locator("#originGlyphWorkColor").click();await p.locator("#originGlyphWorkPrint").click();
   await p.waitForFunction(()=>window.__glyphPrinted===2&&document.querySelectorAll(".origin-glyph-work").length===1);
   assert.equal(await p.locator(".origin-glyph-work").getAttribute("data-origin-tone"),"color");
   if(out&&width===1440){await p.emulateMedia({media:"print"});await p.pdf({path:path.join(out,"collection02-glyph-student.pdf"),preferCSSPageSize:true,printBackground:true});await p.emulateMedia({media:"screen"});}
   await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   // Quiz uses the same pinned glyphs, not pending scene images. All five questions are playable.
   await p.locator("#originQuizStart").click();
   const byId={tree:"木",water:"水",person:"人",eye:"目",mouth:"口"},seen=new Set();
   for(let i=0;i<5;i++){
    const img=p.locator("#originQuizPicture img");await img.waitFor({state:"visible"});
    const id=(await img.getAttribute("src")).split("/").pop().replace(".png","");
    const k=byId[id];assert.ok(k&&!seen.has(k));seen.add(k);
    assert.equal(await p.locator("#originQuizProgress").textContent(),(i+1)+" / 5 もん");
    const wrong=Object.values(byId).find(x=>x!==k);
    await p.locator('[data-quiz-kanji="'+wrong+'"]').click();assert.match(await p.locator("#originQuizStatus").textContent(),/もういちど/);
    await p.locator('[data-quiz-kanji="'+k+'"]').click();assert.match(await p.locator("#originQuizStatus").textContent(),/せいかい/);
    assert.equal(await p.locator(".origin-quiz-correct").textContent(),k);
    await p.locator("#originQuizNext").click();
   }
   assert.equal(seen.size,5);assert.match(await p.locator("#originQuizStatus").textContent(),/5もん ぜんぶ/);
   await p.locator("#originQuizStart").click();
   await p.locator("#originPack01").click();assert.ok(await p.locator("#originQuizBody").isHidden());assert.ok(await p.locator("#originGlyphWorkControls").isHidden());
   await p.locator("#originQuizStart").click();
   await p.locator("#originQuizPicture img").waitFor({state:"visible"});
   assert.ok((await p.locator("#originQuizPicture img").getAttribute("src")).startsWith("./data/origins/images/"));
   // Mixed practice uses both independently verified collections, five options at a time.
   await p.locator("#originQuizMixed").click();
   const all={sun:"日",moon:"月",mountain:"山",river:"川",fire:"火",...byId},mixedSeen=new Set();
   for(let i=0;i<10;i++){
    const img=p.locator("#originQuizPicture img");await img.waitFor({state:"visible"});
    const src=await img.getAttribute("src"),id=src.split("/").pop().replace(".png",""),k=all[id];
    assert.ok(k&&!mixedSeen.has(k));mixedSeen.add(k);
    assert.equal(src.includes("/collection-02/"),Object.hasOwn(byId,id));
    assert.equal(await p.locator("#originQuizProgress").textContent(),(i+1)+" / 10 もん");
    const options=await p.locator("#originQuizChoices button").allTextContents();
    assert.equal(options.length,5);assert.equal(new Set(options).size,5);assert.ok(options.includes(k));
    await p.locator('[data-quiz-kanji="'+k+'"]').click();assert.match(await p.locator("#originQuizStatus").textContent(),/せいかい/);
    await p.locator("#originQuizNext").click();
   }
   assert.equal(mixedSeen.size,10);assert.match(await p.locator("#originQuizStatus").textContent(),/10もん ぜんぶ/);
   await p.locator("#originQuizMixed").click();await p.locator("#originQuizPicture img").waitFor({state:"visible"});
   await p.locator("#originPack02").click();assert.ok(await p.locator("#originQuizBody").isHidden());
   await p.locator("#originPack01").click();
   await p.locator("#originPack02").click();assert.ok(await p.locator("#originQuizBody").isHidden());
   await p.locator('[data-origin-kanji="口"]').click();
   await p.locator("#originOpenStudy").click();assert.equal(await p.locator("#selectedKanji").textContent(),"口");
   assert.equal(await p.locator("#originPack02").getAttribute("aria-pressed"),"true");
   await p.locator("#query").fill("月");assert.equal(await p.locator("#originPack01").getAttribute("aria-pressed"),"true");
   assert.equal(await p.locator("#originTitle").textContent(),"月の成り立ち");
   assert.ok(await p.locator("#originWorkControls").isVisible());
   await p.locator("#query").fill("木");assert.equal(await p.locator("#originPack02").getAttribute("aria-pressed"),"true");
   assert.equal(await p.locator("#originTitle").textContent(),"木の成り立ち");
   await p.locator("#originPack01").click();await p.locator("#originWorkControls summary").click();
   await p.evaluate(()=>{window.__printed=0;window.print=()=>window.__printed++;});
   await p.locator("#originWorkPrint").click();await p.waitForFunction(()=>window.__printed===1&&document.querySelectorAll(".origin-work-page").length===2);
   assert.deepEqual(await p.locator(".origin-work-page[data-kind=student] [data-origin-work-kanji]").evaluateAll(es=>es.map(e=>e.dataset.originWorkKanji)),["日","月","山","川","火"]);
   await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
   assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0);
   assert.deepEqual(errors,[]);await p.close();
  }
  const noGlyph=await browser.newPage();await noGlyph.route("**/collection-02-scenes-ready.json",r=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({schemaVersion:1,collectionId:"02",ready:false})}));await noGlyph.route("**/collection-02/images/tree.png",r=>r.fulfill({status:404,body:""}));
  await noGlyph.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("木"));
  await noGlyph.waitForFunction(()=>document.getElementById("originPack02").getAttribute("aria-pressed")==="true"&&document.getElementById("originImageStatus").textContent.includes("同梱画像がありません"));
  await noGlyph.locator("#originReveal").click();assert.ok(await noGlyph.locator("#originAnswer").isVisible());assert.ok(await noGlyph.locator("#originWorkControls").isHidden());
  await noGlyph.waitForFunction(()=>document.getElementById("dataStatus").textContent.includes("1,026 / 1,026字"));
  await noGlyph.locator("#originGlyphWorkControls summary").click();
  await noGlyph.evaluate(()=>{window.__glyphPrinted=0;window.print=()=>window.__glyphPrinted++;});
  await noGlyph.locator("#originGlyphWorkPrint").click();
  await noGlyph.waitForFunction(()=>document.getElementById("originGlyphWorkStatus").textContent.includes("印刷できません"));
  assert.equal(await noGlyph.evaluate(()=>window.__glyphPrinted),0);assert.equal(await noGlyph.locator(".origin-glyph-work").count(),0);
  assert.ok(await noGlyph.locator("#originGlyphWorkPrint").isEnabled());
  await noGlyph.locator("#originQuizStart").click();
  // The missing tree question may occur at any position. Skip only that unavailable raster.
  let skipped=0;
  for(let i=0;i<5;i++){
   await noGlyph.waitForFunction(()=>!document.getElementById("originQuizNext").hidden||[...document.querySelectorAll("#originQuizChoices button")].some(b=>!b.disabled));
   const src=await noGlyph.locator("#originQuizPicture img").getAttribute("src");
   const id=src.split("/").pop().replace(".png","");
   if(id==="tree"){skipped++;assert.match(await noGlyph.locator("#originQuizStatus").textContent(),/よめませんでした/);}
   else{const k={water:"水",person:"人",eye:"目",mouth:"口"}[id];await noGlyph.locator('[data-quiz-kanji="'+k+'"]').click();}
   await noGlyph.locator("#originQuizNext").click();
  }
  assert.equal(skipped,1);assert.match(await noGlyph.locator("#originQuizStatus").textContent(),/4もん.*1もん/);
  await noGlyph.close();
  const missing=await browser.newPage();
  await missing.route("**/data/origins/collection-02.json",r=>r.fulfill({status:200,contentType:"application/json",body:"{}"}));
  await missing.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("日"));
  await missing.waitForFunction(()=>document.getElementById("originPack02").textContent.includes("未読込"));
  assert.ok(await missing.locator("#originPack02").isDisabled());assert.ok(await missing.locator("#masterStart8").isDisabled());assert.ok(await missing.locator("#masterStartAll").isDisabled());assert.ok(await missing.locator("#masterPrint").isDisabled());assert.ok(await missing.locator("#originQuizMixed").isHidden());assert.ok(await missing.locator("#originContent").isVisible());
  await missing.locator("#originReveal").click();await missing.locator("#originSceneImage").waitFor({state:"visible"});
  assert.ok(await missing.locator("#originWorkControls").isVisible());await missing.close();
  // A real, imported collection must pass all five image decodes and the illustrated print path.
  const ready=JSON.parse(await fs.readFile(path.join(root,"data/origins/collection-02-scenes-ready.json"),"utf8"));
  if(ready.ready!==false){
   for(const width of [320,390,1024,1440]){
    const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("木"));
    await page.waitForFunction(()=>!document.getElementById("originPack02").disabled&&document.getElementById("originPack02").getAttribute("aria-pressed")==="true");
    assert.match(await page.locator("#originCollectionCount").textContent(),/情景10字/);
    assert.ok(await page.locator("#originWorkControls").isVisible());assert.ok(await page.locator("#originWorkPending").isHidden());
    for(const [k,id] of Object.entries({"木":"tree","水":"water","人":"person","目":"eye","口":"mouth"})){
     await page.locator('[data-origin-kanji="'+k+'"]').click();await page.locator("#originReveal").click();
     const img=page.locator("#originSceneImage");await img.waitFor({state:"visible"});
     assert.equal(await img.getAttribute("src"),"./data/origins/collection-02/scenes/"+id+".webp");
     assert.deepEqual(await img.evaluate(e=>[e.naturalWidth,e.naturalHeight]),[508,508]);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
    }
    await page.waitForFunction(()=>document.getElementById("dataStatus").textContent.includes("1,026 / 1,026字"));
    await page.locator("#originWorkControls summary").click();
    await page.evaluate(()=>{window.__printed=0;window.print=()=>window.__printed++;});
    await page.locator("#originWorkPrint").click();
    await page.waitForFunction(()=>window.__printed===1&&document.querySelectorAll('.origin-work-page[data-origin-collection="02"]').length===2);
    const student=page.locator('.origin-work-page[data-kind="student"]'),answer=page.locator('.origin-work-page[data-kind="answer"]');
    assert.equal(await student.locator(".origin-work-choice img").count(),5);
    assert.deepEqual(await answer.locator("h2").allTextContents(),["C　木　｜　木の幹・枝・根","E　水　｜　流れる水と水滴","A　人　｜　横から見た人","D　目　｜　人の目","B　口　｜　開いた口"]);
    assert.ok(await page.locator(".origin-work-page img").evaluateAll(es=>es.every(e=>e.complete&&e.naturalWidth>0)));
    if(out&&width===1440){await page.emulateMedia({media:"print"});await page.pdf({path:path.join(out,"collection02-scene-work.pdf"),preferCSSPageSize:true,printBackground:true});await page.emulateMedia({media:"screen"});}
    await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    await page.locator("#originWorkStudent").click();await page.locator("#originWorkMono").click();await page.locator("#originWorkPrint").click();
    await page.waitForFunction(()=>window.__printed===2&&document.querySelectorAll('.origin-work-page[data-origin-collection="02"]').length===1);
    assert.equal(await page.locator(".origin-work-page").getAttribute("data-origin-tone"),"mono");
    if(out&&width===1440){await page.emulateMedia({media:"print"});await page.pdf({path:path.join(out,"collection02-scene-student-mono.pdf"),preferCSSPageSize:true,printBackground:true});await page.emulateMedia({media:"screen"});}
    await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
    assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
    assert.deepEqual(errors,[]);await page.close();
   }
   const missingScene=await browser.newPage();
   await missingScene.route("**/collection-02/scenes/tree.webp",r=>r.fulfill({status:404,body:""}));
   await missingScene.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("木"));
   await missingScene.waitForFunction(()=>!document.getElementById("originPack02").disabled&&document.getElementById("originPack02").getAttribute("aria-pressed")==="true");
   await missingScene.locator("#originReveal").click();
   await missingScene.waitForFunction(()=>document.getElementById("originSceneStatus").textContent.includes("未同梱"));
   assert.ok(await missingScene.locator("#originAnswer").isVisible());
   await missingScene.waitForFunction(()=>document.getElementById("dataStatus").textContent.includes("1,026 / 1,026字"));
   await missingScene.locator("#originWorkControls summary").click();
   await missingScene.evaluate(()=>{window.__printed=0;window.print=()=>window.__printed++;});
   await missingScene.locator("#originWorkPrint").click();
   await missingScene.waitForFunction(()=>document.getElementById("originWorkStatus").textContent.includes("印刷できません"));
   assert.equal(await missingScene.evaluate(()=>window.__printed),0);assert.equal(await missingScene.locator(".origin-work-page").count(),0);
   assert.ok(await missingScene.locator("#originWorkPrint").isEnabled());
   await missingScene.locator("#printPractice").click();
   await missingScene.waitForFunction(()=>window.__printed===1&&document.querySelectorAll(".worksheet-page").length===1);
   assert.equal(await missingScene.locator(".origin-work-page").count(),0);
   await missingScene.close();
  }
  const missingPicture=await browser.newPage({viewport:{width:390,height:900}});
  await missingPicture.route("**/collection-06/scenes/field.webp",r=>r.fulfill({status:404,body:""}));
  await missingPicture.goto(origin+"/kanji-library.html?kanji="+encodeURIComponent("田"));
  await missingPicture.locator('[data-picture-example="田"]').click();
  const field=missingPicture.locator('[data-picture-option="田"]');
  await field.locator("img").waitFor({state:"hidden"});assert.equal(await field.textContent(),"田んぼ");assert.ok(await field.isEnabled());
  await field.click();assert.ok(await missingPicture.locator("#pictureAnswer").isVisible());
  await missingPicture.locator("#pictureScene img").waitFor({state:"hidden"});assert.match(await missingPicture.locator("#pictureExplanation").textContent(),/耕作地/);
  await missingPicture.close();
  // Missing or corrupt optional metadata cannot disable the primary scene lesson or the existing collections.
  for(const failure of ["missing","invalid"]){
   const page=await browser.newPage({viewport:{width:390,height:900}}),errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.route("**/data/origins/collection-06.json",route=>route.fulfill({status:failure==="missing"?404:200,contentType:"application/json",body:failure==="missing"?"":"{broken"}));
   await page.goto(origin+"/kanji-library.html");await page.locator('[data-picture-example="田"]').click();await page.locator('[data-picture-option="田"]').click();
   await page.waitForFunction(()=>document.getElementById("pictureHistoricalStatus").textContent.includes("よみこめません"));
   assert.ok(await page.locator("#pictureAnswer").isVisible());assert.equal(await page.locator("#pictureModern").textContent(),"田");assert.equal(await page.locator("#pictureHistorical img").count(),0);
   assert.match(await page.locator("#pictureExplanation").textContent(),/耕作地/);assert.ok(await page.locator("#pictureHistoricalSources").isHidden());
   await page.waitForFunction(()=>!document.getElementById("masterStartAll").disabled);assert.ok(await page.locator("#originPack02").isEnabled());
   assert.deepEqual(errors,[]);await page.close();
  }
  const missingGlyph=await browser.newPage({viewport:{width:390,height:900}});
  await missingGlyph.route("**/collection-06/images/field.png",route=>route.fulfill({status:404,body:""}));
  await missingGlyph.goto(origin+"/kanji-library.html");await missingGlyph.locator('[data-picture-example="田"]').click();await missingGlyph.locator('[data-picture-option="田"]').click();
  await missingGlyph.waitForFunction(()=>document.getElementById("pictureHistoricalStatus").textContent.includes("画像を よみこめません"));
  assert.ok(await missingGlyph.locator("#pictureHistorical img").isHidden());assert.ok(await missingGlyph.locator("#pictureComparePrompt").isHidden());assert.equal(await missingGlyph.locator("#pictureModern").textContent(),"田");
  await missingGlyph.locator('[data-picture-example="雨"]').click();await missingGlyph.locator('[data-picture-option="雨"]').click();await missingGlyph.locator("#pictureHistorical img").waitFor({state:"visible"});
  assert.match(await missingGlyph.locator("#pictureHistorical img").getAttribute("src"),/rain\.png$/);await missingGlyph.close();
  // A late metadata response must not reveal a reset answer, and a late image must not replace the current character.
  const lateCatalogue=await browser.newPage({viewport:{width:390,height:900}});
  let releaseCatalogue;const catalogueGate=new Promise(resolve=>{releaseCatalogue=resolve;});
  await lateCatalogue.route("**/data/origins/collection-06.json",async route=>{await catalogueGate;await route.fulfill({status:200,contentType:"application/json",body:await fs.readFile(path.join(root,"data/origins/collection-06.json"),"utf8")});});
  await lateCatalogue.goto(origin+"/kanji-library.html");await lateCatalogue.locator('[data-picture-example="田"]').click();await lateCatalogue.locator('[data-picture-option="田"]').click();
  assert.match(await lateCatalogue.locator("#pictureHistoricalStatus").textContent(),/よみこんでいます/);await lateCatalogue.locator("#pictureReset").click();
  const catalogueResponse=lateCatalogue.waitForResponse(r=>r.url().endsWith("/data/origins/collection-06.json"));releaseCatalogue();await catalogueResponse;await lateCatalogue.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.ok(await lateCatalogue.locator("#pictureAnswer").isHidden());assert.equal(await lateCatalogue.locator("#pictureHistorical img").count(),0);
  await lateCatalogue.locator('[data-picture-example="鳥"]').click();await lateCatalogue.locator('[data-picture-option="鳥"]').click();await lateCatalogue.locator("#pictureHistorical img").waitFor({state:"visible"});
  assert.match(await lateCatalogue.locator("#pictureHistorical img").getAttribute("src"),/bird\.png$/);await lateCatalogue.close();
  const lateGlyph=await browser.newPage({viewport:{width:390,height:900}});
  let releaseGlyph;const glyphGate=new Promise(resolve=>{releaseGlyph=resolve;});
  await lateGlyph.route("**/collection-06/images/field.png",async route=>{await glyphGate;await route.fulfill({status:200,contentType:"image/png",body:await fs.readFile(path.join(root,"data/origins/collection-06/images/field.png"))});});
  await lateGlyph.goto(origin+"/kanji-library.html");await lateGlyph.locator('[data-picture-example="田"]').click();await lateGlyph.locator('[data-picture-option="田"]').click();
  await lateGlyph.locator("#pictureHistorical img").waitFor({state:"attached"});
  await lateGlyph.evaluate(()=>{window.__staleSixthGlyph=document.querySelector("#pictureHistorical img");});
  await lateGlyph.locator('[data-picture-example="雨"]').click();await lateGlyph.locator('[data-picture-option="雨"]').click();await lateGlyph.locator("#pictureHistorical img").waitFor({state:"visible"});
  releaseGlyph();await lateGlyph.evaluate(async()=>{await window.__staleSixthGlyph.decode().catch(()=>{});window.__staleSixthGlyph.dispatchEvent(new Event("load"));window.__staleSixthGlyph.dispatchEvent(new Event("error"));});
  assert.equal(await lateGlyph.locator("#pictureModern").textContent(),"雨");assert.match(await lateGlyph.locator("#pictureHistorical img").getAttribute("src"),/rain\.png$/);assert.equal(await lateGlyph.locator("#pictureHistoricalStatus").textContent(),"");
  await lateGlyph.locator("#pictureStudy").click();assert.equal(await lateGlyph.locator("#selectedKanji").textContent(),"雨");await lateGlyph.close();
  console.log("Origins collections: 4 widths, six historical comparisons, source credits, missing/corrupt metadata, failed image and late-response isolation, preserved existing lessons and worksheets passed");
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close();});
