"use strict";
// Build an explicit static candidate; no upload, deployment, network, or repository writes.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const CANDIDATE_VERSION="v0.99-rc5";
const STROKE_SHA="8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6";
const staticFiles=[
 "README.md","favicon.svg","guide.css","guide.html","index.html",
 "kanji-home.html","kanji-home.css","kanji-home.js",
 "kotoba-play.html","kotoba-play.css","kotoba-play.js","kotoba-play-data.js","kotoba-play-core.js",
 "kotoba-play-guide.html","kotoba-play-guide.css","kotoba-play-guide.js",
 "kotoba-sound-chain.html","kotoba-sound-chain-core.js","kotoba-sound-chain.js","docs/sound-chain-v068.md",
 "kotoba-sort.html","kotoba-sort.css","kotoba-sort-core.js","kotoba-sort.js","docs/classification-v069.md",
 "kotoba-story.html","kotoba-story.css","kotoba-story-data.js","kotoba-story-core.js","kotoba-story.js","docs/story-v070.md",
 "kotoba-story-scenes-ready.js","data/language/story-scenes-lock.json","docs/story-scenes-v071.md",
 "kotoba-story-scene-index.js","data/language/story-scenes-02-lock.json","docs/story-scenes-v072.md",
 "data/language/story-scenes-03-lock.json","docs/story-scenes-v073.md",
 "data/language/story-scenes-04-lock.json","data/language/story-scenes-05-lock.json","kotoba-story-work.html","kotoba-story-work.css","kotoba-story-work.js","docs/story-scenes-v074.md","docs/story-work-v075.md","docs/story-music-image-brief.md",
 "kotoba-reading.html","kotoba-reading.css","kotoba-reading-data.js","kotoba-reading-core.js","kotoba-reading.js","docs/reading-v076.md",
 "kotoba-explain.html","kotoba-explain.css","kotoba-explain-data.js","kotoba-explain-core.js","kotoba-explain.js","docs/explain-v077.md",
 "kotoba-reading-work.html","kotoba-reading-work.css","kotoba-reading-work-core.js","kotoba-reading-work.js","docs/reading-work-v078.md",
 "kotoba-map.html","kotoba-map.css","kotoba-map-data.js","kotoba-map-core.js","kotoba-map.js","docs/vocabulary-map-v079.md",
 "kotoba-relations.html","kotoba-relations.css","kotoba-relations-data.js","kotoba-relations-core.js","kotoba-relations.js","docs/relations-v080.md",
 "kotoba-homophones.html","kotoba-homophones.css","kotoba-homophones-data.js","kotoba-homophones-core.js","kotoba-homophones.js","docs/homophones-v081.md",
 "kotoba-learning.html","kotoba-learning.css","kotoba-learning-data.js","kotoba-learning-core.js","kotoba-learning.js","docs/learning-map-v082.md","kotoba-navigation.css","kotoba-display-support.css","kotoba-display-support.js","docs/navigation-v083.md",
 "kotoba-courses.html","kotoba-courses.css","kotoba-courses-data.js","kotoba-courses-core.js","kotoba-courses.js","kotoba-course-return.js","docs/courses-v084.md",
 "kotoba-vocabulary-work.html","kotoba-vocabulary-work.css","kotoba-vocabulary-work-core.js","kotoba-vocabulary-work.js","docs/vocabulary-work-v085.md",
 "kotoba-homophone-work.html","kotoba-homophone-work.css","kotoba-homophone-work-core.js","kotoba-homophone-work.js","docs/homophone-work-v086.md","docs/release-review-v087.md","docs/note-product-plan-v087.md","docs/review-books-v088.md","docs/review-books-v089.md","docs/trial-and-note-v090.md","docs/note-reading-v090.md","docs/note-vocabulary-v090.md","docs/note-homophones-v090.md","docs/book-guide-v091.md","docs/release-readiness-v092.md",
 "kotoba-books.html","kotoba-books.css","kotoba-books-data.js","kotoba-book-offers.js","kotoba-books-core.js","kotoba-books.js",
 "data/language/NOTICE.md","data/language/sound-cards.png","data/language/sound-cards-lock.json",
 "docs/development-design-v067.md","docs/language-sources-v067.md","docs/language-image-prompt-v067.md","docs/muse-register-b48-r07-v067.md",
 "kanji-study.html","kanji-study.css","kanji-study.js","kanji-study-core.js",
 "kanji-contrast.html","kanji-contrast.css","kanji-contrast.js","kanji-contrast-core.js","kanji-contrast-data.js","kanji-contrast-visuals.js",
 "kotoba-core.js","test-engine.js","test-pdf.js","test-studio.css","test-studio.js","test.html","data/kanjivg/NOTICE.md",
 "kanji-library.html",
 "kanji-library.css",
 "kanji-library.js",
 "kanji-library-origin-work.js",
 "kanji-library-core.js",
 "kanji-study-components.js",
 "kanji-study-writing.js",
 "kanji-study-direction.js",
 "kanji-study-endings.js",
 "kanji-study-origins.js",
 "data/joyo/NOTICE.md",
 "data/joyo/readings.json",
 "data/kanjivg/components.json",
 "data/origins/NOTICE.md",
 "data/origins/assets-lock.json",
 "data/origins/catalogue.json",
 "data/origins/collection-02.json",
 "data/origins/collection-02-assets-lock.json",
 "data/origins/collection-02-scenes-lock.json",
 "data/origins/collection-02-scenes-ready.json",
 "data/origins/collection-06-scenes-lock.json",
 "data/origins/collection-06.json",
 "data/origins/collection-06-assets-lock.json",
 "data/origins/collection-06/image-report.json",
 "data/origins/collection-06/images/field.png",
 "data/origins/collection-06/images/rain.png",
 "data/origins/collection-06/images/fish.png",
 "data/origins/collection-06/images/bird.png",
 "data/origins/collection-06/images/horse.png",
 "data/origins/collection-06/images/cow.png",
 "data/origins/collection-06/originals/field.svg",
 "data/origins/collection-06/originals/rain.svg",
 "data/origins/collection-06/originals/fish.svg",
 "data/origins/collection-06/originals/bird.svg",
 "data/origins/collection-06/originals/horse.svg",
 "data/origins/collection-06/originals/cow.svg",
 "data/origins/collection-06/scenes/field.webp",
 "data/origins/collection-06/scenes/rain.webp",
 "data/origins/collection-06/scenes/fish.webp",
 "data/origins/collection-06/scenes/bird.webp",
 "data/origins/collection-06/scenes/horse.webp",
 "data/origins/collection-06/scenes/cow.webp",
 "data/origins/collection-02/image-report.json",
 "data/origins/collection-02/images/tree.png",
 "data/origins/collection-02/images/water.png",
 "data/origins/collection-02/images/person.png",
 "data/origins/collection-02/images/eye.png",
 "data/origins/collection-02/images/mouth.png",
 "data/origins/collection-02/originals/tree.svg",
 "data/origins/collection-02/originals/water.svg",
 "data/origins/collection-02/originals/person.svg",
 "data/origins/collection-02/originals/eye.svg",
 "data/origins/collection-02/originals/mouth.svg",
 "data/origins/image-report.json",
 "data/origins/scenes-lock.json",
 "data/origins/images/sun.png",
 "data/origins/originals/sun.svg",
 "data/origins/scenes/sun.webp",
 "data/origins/images/moon.png",
 "data/origins/originals/moon.svg",
 "data/origins/scenes/moon.webp",
 "data/origins/images/mountain.png",
 "data/origins/originals/mountain.svg",
 "data/origins/scenes/mountain.webp",
 "data/origins/images/river.png",
 "data/origins/originals/river.svg",
 "data/origins/scenes/river.webp",
 "data/origins/images/fire.png",
 "data/origins/originals/fire.svg",
 "data/origins/scenes/fire.webp"
];
const generated=["data/kanjivg/strokes.json","START.txt"];
const entryPages=["kanji-home.html","kanji-study.html","kanji-contrast.html","index.html","test.html","guide.html","kanji-library.html","kotoba-play.html","kotoba-play-guide.html","kotoba-sound-chain.html","kotoba-sort.html","kotoba-story.html","kotoba-story-work.html","kotoba-reading.html","kotoba-explain.html","kotoba-reading-work.html","kotoba-map.html","kotoba-relations.html","kotoba-homophones.html","kotoba-learning.html","kotoba-courses.html","kotoba-vocabulary-work.html","kotoba-homophone-work.html","kotoba-books.html"];
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
function secondSceneFiles(dir){
 const read=p=>fs.readFileSync(path.join(dir,p)),base="data/origins/";
 const lockBytes=read(base+"collection-02-scenes-lock.json");
 assert.equal(sha(lockBytes),"b4e69997976c051c1519902511abcb90f2ed3702a50305cabc6d09e700c047e2","second scene lock mismatch");
 const marker=JSON.parse(read(base+"collection-02-scenes-ready.json")),lock=JSON.parse(lockBytes);
 const ids=["tree","water","person","eye","mouth"],files=ids.map(id=>base+"collection-02/scenes/"+id+".webp");
 assert.deepEqual(lock.entries.map(r=>r.id),ids);
 if(marker.ready===false){assert.deepEqual(marker,{schemaVersion:1,collectionId:"02",ready:false});assert.ok(files.every(p=>!fs.existsSync(path.join(dir,p))),"staged collection has uncommitted images");return [];}
 assert.deepEqual(marker,{schemaVersion:1,collectionId:"02",lockSha256:"b4e69997976c051c1519902511abcb90f2ed3702a50305cabc6d09e700c047e2",ids});
 for(const [i,r] of lock.entries.entries()){
  const b=read(files[i]);assert.equal(sha(b),r.sha256);assert.equal(b.length,r.bytes);assert.equal(b.subarray(0,4).toString(),"RIFF");assert.equal(b.subarray(8,16).toString(),"WEBPVP8 ");assert.equal(b.readUInt16LE(26)&0x3fff,508);assert.equal(b.readUInt16LE(28)&0x3fff,508);
 }
 return files;
}
function verifySixthScenes(dir,models){
 const read=p=>fs.readFileSync(path.join(dir,p)),base="data/origins/";
 const bytes=read(base+"collection-06-scenes-lock.json");
 const gitSha=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
 assert.equal(gitSha(bytes),"5cf82f5d629780aff18d348adbc495de7281ac6f","sixth scene lock mismatch");
 const lock=JSON.parse(bytes);assert.equal(lock.schemaVersion,1);assert.equal(lock.collectionId,"06");
 assert.deepEqual(lock.entries.map(r=>[r.kanji,r.id]),models.map(r=>[r.kanji,r.sceneId]));
 assert.equal(lock.entries.length,6);
 for(const r of lock.entries){const b=read(base+"collection-06/scenes/"+r.id+".webp");assert.equal(r.file,r.id+".webp");assert.equal(sha(b),r.sha256);assert.equal(gitSha(b),r.gitBlobSha1);assert.equal(b.length,r.bytes);assert.equal(b.subarray(0,4).toString(),"RIFF");assert.equal(b.subarray(8,16).toString(),"WEBPVP8 ");assert.equal(b.readUInt16LE(26)&0x3fff,508);assert.equal(b.readUInt16LE(28)&0x3fff,508);assert.equal(r.width,508);assert.equal(r.height,508);}
 return lock.entries.length;
}
function verifySixthHistorical(dir,catalogue){
 const get=file=>fs.readFileSync(path.join(dir,file)),base="data/origins/",assets=base+"collection-06/";
 const lockBytes=get(base+"collection-06-assets-lock.json");
 assert.equal(sha(lockBytes),"24526bbdc3ab4e4fc8744dc7bd6940028a400966bfe9bb5a3306a90eeda710e0","sixth historical lock digest mismatch");
 const lock=JSON.parse(lockBytes);
 assert.equal(lock.schemaVersion,1);assert.equal(lock.collectionId,"06");
 assert.equal(sha(get(base+"collection-06.json")),lock.catalogueSha256,"sixth historical catalogue digest mismatch");
 const reportBytes=get(assets+"image-report.json");
 assert.equal(sha(reportBytes),lock.reportSha256,"sixth historical report digest mismatch");
 const report=JSON.parse(reportBytes),expected=catalogue.entries.map(r=>[r.kanji,r.id]);
 assert.deepEqual(lock.entries.map(r=>[r.kanji,r.id]),expected,"sixth historical lock set mismatch");
 assert.deepEqual(report.map(r=>[r.kanji,r.id]),expected,"sixth historical report set mismatch");
 assert.equal(expected.length,6);
 for(const [i,r] of lock.entries.entries()){
  const e=catalogue.entries[i],m=report[i],raw=get(assets+"originals/"+r.id+".svg"),png=get(assets+"images/"+r.id+".png");
  assert.equal(m.sourceFile,e.asset.file);assert.equal(m.sourcePage,e.asset.page);
  assert.equal(m.sourceRevision,r.revision);assert.equal(r.revision,e.asset.revision);
  assert.equal(m.sourceUploader,e.asset.author);assert.equal(m.databaseRef,e.databaseRef);
  assert.equal(m.license,e.asset.license);assert.equal(m.resolvedUrl,e.asset.url);
  assert.equal(m.sourceSHA1,r.sourceSHA1);assert.equal(r.sourceSHA1,e.asset.sha1);
  assert.equal(m.sourceSHA256,r.sourceSHA256);assert.equal(m.sourceBytes,r.sourceBytes);
  assert.equal(m.rasterSHA256,r.rasterSHA256);assert.equal(m.rasterBytes,r.rasterBytes);
  assert.equal(crypto.createHash("sha1").update(raw).digest("hex"),r.sourceSHA1,"sixth historical source SHA-1 mismatch: "+r.id);
  assert.equal(sha(raw),r.sourceSHA256,"sixth historical source SHA-256 mismatch: "+r.id);
  assert.equal(raw.length,r.sourceBytes,"sixth historical source size mismatch: "+r.id);
  assert.equal(sha(png),r.rasterSHA256,"sixth historical PNG digest mismatch: "+r.id);
  assert.equal(png.length,r.rasterBytes,"sixth historical PNG size mismatch: "+r.id);
  assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  assert.equal(png.subarray(12,16).toString(),"IHDR");
  assert.equal(png.readUInt32BE(16),600);assert.equal(png.readUInt32BE(20),600);
  assert.equal(r.width,600);assert.equal(r.height,600);assert.equal(m.rasterWidth,600);assert.equal(m.rasterHeight,600);
 }
 return expected.length;
}
const walk=(dir,prefix="")=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
 const rel=prefix+e.name,absolute=path.join(dir,e.name);
 if(e.isSymbolicLink())throw Error("unexpected symbolic link: "+rel);
 if(e.isDirectory())return walk(absolute,rel+"/");
 if(!e.isFile())throw Error("unexpected file type: "+rel);
 return [rel];
});
function storySceneFiles(dir){
 const read=p=>fs.readFileSync(path.join(dir,p));
 const ready=read("kotoba-story-scenes-ready.js").toString("utf8");
 assert.equal(ready,'"use strict";\nwindow.KotobaStoryScenesReady=true;\n',"invalid first story scene marker");
 const collections=[
  {file:"data/language/story-scenes-lock.json",digest:"e2ab1296f47cfe2540c046bb164e03a3b103e504841f76fa598e17e804286072",id:"story-scenes-01",stories:["park","salad"]},
  {file:"data/language/story-scenes-02-lock.json",digest:"3fa51fd38261c178924e06ceda11ae7f83e54036bdded6ffe396e9c8bb14aaa2",id:"story-scenes-02",stories:["rainy","letter"]},
  {file:"data/language/story-scenes-03-lock.json",digest:"b7c795e09e3cde8ce33f88ece8bbad1d3190ffd96b389dad342ea87c948817e9",id:"story-scenes-03",stories:["train","moon"]},
  {file:"data/language/story-scenes-04-lock.json",digest:"33645ebd3f3718a5e28d455478d76c5d067f0949df0c54380eedc4926d96c251",id:"story-scenes-04",stories:["fish"]},
  {file:"data/language/story-scenes-05-lock.json",digest:"a3e001d142fa2884d599875c6f2cb4ddf15fb6cca5ccca7cf2a6408b47b1be59",id:"story-scenes-05",stories:["music"]}
 ];
 const all=[];
 for(const c of collections){
  const lockBytes=read(c.file);assert.equal(sha(lockBytes),c.digest,"story scene lock changed: "+c.id);
  const lock=JSON.parse(lockBytes);assert.equal(lock.schemaVersion,1);assert.equal(lock.collectionId,c.id);
  const expected=c.stories.flatMap(s=>[0,1,2].map(i=>s+"-e"+i));
  assert.deepEqual(lock.entries.map(e=>e.storyId+"-"+e.eventId),expected);
  const files=expected.map(k=>"data/language/story-scenes/"+k+".webp");
  lock.entries.forEach((r,i)=>{
   assert.equal(r.file,files[i]);const bytes=read(r.file);
   assert.equal(sha(bytes),r.sha256,"story scene SHA-256: "+r.file);
   assert.equal(bytes.length,r.bytes);assert.equal(crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex"),r.gitBlobSha1);
   assert.equal(bytes.subarray(0,4).toString(),"RIFF");assert.equal(bytes.subarray(8,16).toString(),"WEBPVP8 ");
   assert.equal(bytes.readUInt16LE(26)&0x3fff,508);assert.equal(bytes.readUInt16LE(28)&0x3fff,508);assert.equal(r.width,508);assert.equal(r.height,508);
  });
  all.push(...files);
 }
 const marker='"use strict";\nwindow.KotobaStoryIllustratedIds=Object.freeze(["park","salad","rainy","letter","train","moon","fish","music"]);\n';
 assert.equal(read("kotoba-story-scene-index.js").toString("utf8"),marker,"invalid illustrated-story index");
 assert.equal(new Set(all).size,all.length,"duplicate story image");
 const folder=path.join(dir,"data/language/story-scenes");
 assert.deepEqual(fs.readdirSync(folder).sort(),all.map(p=>path.basename(p)).sort(),"incomplete or extra story scene assets");
 return all;
}
function counts(dir){
 const strokes=fs.readFileSync(path.join(dir,"data/kanjivg/strokes.json"));
 assert.equal(sha(strokes),STROKE_SHA,"unexpected stroke dataset");
 const ctx=vm.runInNewContext(fs.readFileSync(path.join(dir,"kotoba-core.js"),"utf8")+"\n({gradeMap,gradeOf,builtins})");
 const data=JSON.parse(strokes);
 require(path.join(dir,"kanji-study-core.js")).validate(data,ctx.gradeMap);
 assert.equal(data.complete,true);assert.equal(ctx.gradeMap.size,1026);assert.equal(Object.keys(data.characters).length,1026);
 const core=require(path.join(dir,"kanji-contrast-core.js")),groups=core.prepare(require(path.join(dir,"kanji-contrast-data.js")),ctx.builtins,ctx.gradeOf);
 const visual=require(path.join(dir,"kanji-contrast-visuals.js")).validate(groups,ctx.gradeOf);
 const result={educationKanji:ctx.gradeMap.size,strokeCharacters:Object.keys(data.characters).length,
  words:ctx.builtins.length,sentences:ctx.builtins.filter(w=>w.sentence).length,
  contrastGroups:groups.length,contrastWords:groups.flatMap(g=>g.entries).length,
  contrastContexts:groups.flatMap(g=>g.entries).reduce((n,e)=>n+1+Number(!!e.alternateTemplate),0),
  visualWords:visual.words,courses:[1,2,3,4,5,6].reduce((n,g)=>n+core.courses(groups,g).length,0)};
 assert.deepEqual(result,{educationKanji:1026,strokeCharacters:1026,words:4812,sentences:4807,contrastGroups:24,contrastWords:52,contrastContexts:104,visualWords:52,courses:10});
 const get=file=>fs.readFileSync(path.join(dir,file));
 const json=file=>JSON.parse(get(file));
 const lib=require(path.join(dir,"kanji-library-core.js"));
 assert.equal(sha(get("data/joyo/readings.json")),"b4cc0002381939ca0e8624e8261cdbdb2846219e6d947224a1abcf011e986e0d");
 assert.equal(sha(get("data/kanjivg/components.json")),"042ef086a3e9596f74c5cd6a48020610801d7c89f4d956bdae1e3b1677a50920");
 lib.validate(data,ctx.gradeMap);lib.validateReadings(json("data/joyo/readings.json"),ctx.gradeMap);
 require(path.join(dir,"kanji-study-components.js")).validate(json("data/kanjivg/components.json"),data);
 const originCore=require(path.join(dir,"kanji-study-origins.js"));
 const origins=originCore.validate(json("data/origins/catalogue.json"),ctx.gradeMap);
 const second=originCore.validateSecond(json("data/origins/collection-02.json"),ctx.gradeMap);
 const sixth=originCore.validateSixth(json("data/origins/collection-06.json"),ctx.gradeMap);
 const sixthHistorical=verifySixthHistorical(dir,sixth);
 const signCount=originCore.signExamples(ctx.gradeMap).length,compoundCount=originCore.compoundExamples(ctx.gradeMap).length,phoneticCount=originCore.phoneticExamples(ctx.gradeMap).length,masterCount=originCore.masterExamples(origins,second,ctx.gradeMap).length;
 assert.equal(new Set([...origins.entries,...second.entries].map(r=>r.kanji)).size,10);
 const lock02=json("data/origins/collection-02-assets-lock.json"),base02="data/origins/collection-02/";
 const report02=json(base02+"image-report.json");
 assert.equal(lock02.schemaVersion,1);assert.equal(lock02.collectionId,"02");
 assert.equal(sha(get(base02+"image-report.json")),lock02.reportSha256);
 assert.equal(lock02.entries.length,5);assert.equal(report02.length,5);
 for(const [i,r] of lock02.entries.entries()){
  const e=second.entries[i],m=report02[i],raw=get(base02+"originals/"+r.id+".svg"),png=get(base02+"images/"+r.id+".png");
  assert.equal(r.kanji,e.kanji);assert.equal(r.id,e.id);assert.equal(m.kanji,e.kanji);
  assert.equal(m.sourceRevision,r.revision);assert.equal(m.sourceUploader,e.asset.author);
  assert.equal(m.sourcePage,e.asset.page);assert.equal(m.license,e.asset.license);
  assert.equal(m.sourceSHA1,r.sourceSHA1);assert.equal(m.sourceSHA256,r.sourceSHA256);assert.equal(m.rasterSHA256,r.rasterSHA256);
  assert.equal(crypto.createHash("sha1").update(raw).digest("hex"),r.sourceSHA1);
  assert.equal(sha(raw),r.sourceSHA256);assert.equal(sha(png),r.rasterSHA256);
  assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  assert.equal(png.readUInt32BE(16),600);assert.equal(png.readUInt32BE(20),600);
 }
 const extraScenes=secondSceneFiles(dir).length,sixthScenes=verifySixthScenes(dir,originCore.pictureExamples(ctx.gradeMap));
 const lock=json("data/origins/assets-lock.json"),scenes=json("data/origins/scenes-lock.json");
 assert.equal(sha(get("data/origins/catalogue.json")),lock.catalogueSha256);
 assert.equal(sha(get("data/origins/image-report.json")),lock.reportSha256);
 assert.equal(lock.entries.length,5);assert.equal(scenes.entries.length,5);
 for(const r of lock.entries){
  assert.equal(sha(get("data/origins/images/"+r.id+".png")),r.rasterSHA256);
  assert.equal(sha(get("data/origins/originals/"+r.id+".svg")),r.sourceSHA256);
 }
 for(const r of scenes.entries){const b=get("data/origins/scenes/"+r.file);assert.equal(sha(b),r.sha256);assert.equal(b.length,r.bytes);}
 result.library={readings:1026,components:1026,comparisonGroups:lib.comparisonCatalogue(ctx.gradeMap).length,originCharacters:origins.entries.length,sceneImages:scenes.entries.length+extraScenes+sixthScenes,originExplanations:origins.entries.length+second.entries.length+sixth.entries.length,originHistoricalImages:origins.entries.length+second.entries.length+sixthHistorical,originReviewCharacters:second.entries.length,signModels:signCount,compoundModels:compoundCount,phoneticModels:phoneticCount,pictureModels:originCore.pictureExamples(ctx.gradeMap).length,masterReviewCharacters:masterCount};
 assert.deepEqual(result.library,{readings:1026,components:1026,comparisonGroups:24,originCharacters:5,sceneImages:11+extraScenes,originExplanations:16,originHistoricalImages:16,originReviewCharacters:5,signModels:7,compoundModels:12,phoneticModels:15,pictureModels:6,masterReviewCharacters:50});
 const language=require(path.join(dir,"kotoba-play-core.js")),languageData=require(path.join(dir,"kotoba-play-data.js"));
 const languageCounts=language.validateData(),atlas=get("data/language/sound-cards.png"),atlasLock=json("data/language/sound-cards-lock.json");
 assert.equal(atlasLock.sha256,"23f6e37fe21934b767eb3e9b02aa494a938c04ace9e5b00ebb960ba02255bcb7");
 assert.equal(sha(atlas),atlasLock.sha256,"language atlas digest mismatch");assert.equal(atlas.length,atlasLock.bytes);
 assert.equal(atlas.subarray(0,8).toString("hex"),"89504e470d0a1a0a");assert.equal(atlas.readUInt32BE(16),1536);assert.equal(atlas.readUInt32BE(20),1024);
 assert.deepEqual(atlasLock.panels,["stamp","cabbage","cucumber","train","cake","trumpet"]);
 for(const item of languageData.items){const p=path.resolve(dir,item.image.src);assert.ok(p.startsWith(path.resolve(dir)+path.sep));assert.ok(fs.existsSync(p),"missing language image "+item.id);}
 const sound=require(path.join(dir,"kotoba-sound-chain-core.js")),sort=require(path.join(dir,"kotoba-sort-core.js")),story=require(path.join(dir,"kotoba-story-core.js"));
 result.language={...languageCounts,illustrations:22,printedCards:12,worksheetPages:4,storageKey:language.STORAGE_KEY,additionalSoundModes:2,soundPairs:sound.pairs.length,classificationBoards:sort.validateData().boards,classificationStages:sort.validateData().stages,storyComprehension:story.validateData(),storySceneImages:storySceneFiles(dir).length,illustratedStories:storySceneFiles(dir).length/3,storyWorksheetStories:story.validateData().stories,storyWorksheetPagesPerStory:2,extendedReading:require(path.join(dir,"kotoba-reading-core.js")).validate(),explanationReading:require(path.join(dir,"kotoba-explain-core.js")).validate(),readingWorksheets:require(path.join(dir,"kotoba-reading-work-core.js")).validate(),vocabularyMap:require(path.join(dir,"kotoba-map-core.js")).validate(),wordRelations:require(path.join(dir,"kotoba-relations-core.js")).validate(),homophones:require(path.join(dir,"kotoba-homophones-core.js")).validate(),learningMap:require(path.join(dir,"kotoba-learning-core.js")).validate(),recommendedCourses:require(path.join(dir,"kotoba-courses-core.js")).validate(),vocabularyWorksheets:require(path.join(dir,"kotoba-vocabulary-work-core.js")).validate(),homophoneWorksheets:require(path.join(dir,"kotoba-homophone-work-core.js")).validate(),bookGuide:require(path.join(dir,"kotoba-books-core.js")).validateData()};
 assert.ok(require(path.join(dir,"kotoba-books-core.js")).validateConfig(require(path.join(dir,"kotoba-book-offers.js"))));
 assert.equal(require(path.join(dir,"kotoba-book-offers.js")).previewOnly,true,"preview must not enable sales");
 return result;
}
function checkLinks(dir){
 const known=new Set([...staticFiles,...secondSceneFiles(dir),...storySceneFiles(dir),...generated]);
 let n=0;
 for(const file of entryPages){
  const html=fs.readFileSync(path.join(dir,file),"utf8");
  for(const m of html.matchAll(/<(?:a|link|script|img|source)\b[^>]*>/gi)){
   for(const attr of m[0].matchAll(/\b(href|src)\s*=\s*(["'])(.*?)\2/gi)){
    const value=attr[3];if(!value||value.startsWith("#"))continue;
    if(/^https?:\/\//i.test(value)){assert.match(m[0],/^<a\b/i,"external resource: "+file+" "+value);continue;}
    if(/^[a-z]+:|^\/\//i.test(value))throw Error("unexpected URL: "+file+" "+value);
    const rel=path.posix.normalize(path.posix.join(path.posix.dirname(file),value.split(/[?#]/)[0]));
    assert.ok(known.has(rel)&&fs.statSync(path.join(dir,rel)).isFile(),"broken link: "+file+" "+value);
    n++;
   }
  }
 }
 assert.ok(n>=25,"unexpectedly few static links");
 return n;
}
function verify(dir){
 const manifest=JSON.parse(fs.readFileSync(path.join(dir,"preview-manifest.json"),"utf8"));
 assert.equal(manifest.schemaVersion,1);assert.equal(manifest.release,"v0.92-language-play");assert.equal(manifest.previewOnly,true);assert.equal(manifest.candidateVersion,CANDIDATE_VERSION);
 assert.match(manifest.sourceCommit,/^[0-9a-f]{40}$/);
 assert.deepEqual(manifest.entryPages,entryPages);
 const expected=[...staticFiles,...secondSceneFiles(dir),...storySceneFiles(dir),...generated].sort();
 assert.deepEqual(walk(dir).sort(),[...expected,"preview-manifest.json"].sort(),"unexpected or missing preview files");
 assert.deepEqual(manifest.files.map(f=>f.path),expected);
 for(const f of manifest.files){const bytes=fs.readFileSync(path.join(dir,f.path));assert.equal(bytes.length,f.bytes,"byte length "+f.path);assert.equal(sha(bytes),f.sha256,"SHA-256 "+f.path);}
 assert.deepEqual(manifest.content,counts(dir));assert.equal(manifest.staticLinks,checkLinks(dir));
 console.log("Verified preview bundle: "+expected.length+" hashed files; "+manifest.staticLinks+" local links; all "+manifest.content.strokeCharacters+" stroke records");
 return manifest;
}
function build(strokesPath,dir,revision){
 assert.match(revision,/^[0-9a-f]{40}$/,"source commit is required");
 assert.equal(sha(fs.readFileSync(strokesPath)),STROKE_SHA,"refuse partial or changed stroke data");
 assert.equal(sha(fs.readFileSync(path.join(root,"data/kanjivg/strokes.json"))),STROKE_SHA,"refuse a repository with partial bundled stroke data");
 if(fs.existsSync(dir)&&fs.readdirSync(dir).length)throw Error("destination must be new or empty");
 fs.mkdirSync(dir,{recursive:true});
 for(const file of [...staticFiles,...secondSceneFiles(root),...storySceneFiles(root)]){
  const dest=path.join(dir,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,file),dest);
 }
 fs.copyFileSync(strokesPath,path.join(dir,"data/kanjivg/strokes.json"));
 fs.writeFileSync(path.join(dir,"START.txt"),"ことばのたね v0.99-rc5 正式版候補・開発確認版\n\nはじめに kanji-home.html を開き、ようじ／小1〜6／じゆうから選べます。\n6領域の総合学習マップは kotoba-learning.html（23教材入口、保存なし）。各追加教材から関連領域へ戻れます。\nおすすめ学習コースは kotoba-courses.html（6コース18ステップ、進行の自動記録なし）。\nことばあそびだけなら kotoba-play.html、親子用の4ページ教材は kotoba-play-guide.html。\n追加活動は kotoba-sound-chain.html、kotoba-sort.html、kotoba-story.html（保存なし）。\n発展読解は kotoba-reading.html（6話、答えと根拠の文、保存なし）。\n説明文・要点・短い作文は kotoba-explain.html（6題、保存なし）。\nことばのつながりマップは kotoba-map.html（8テーマ、22語、保存なし）。\n類義語・対義語は kotoba-relations.html（20組40問、保存なし）。\n語彙・意味の紙教材は kotoba-vocabulary-work.html（13題70問、A4・児童用と解答用）。\n同じ読み・違う意味は kotoba-homophones.html（32組、138例文、意味と表記、保存なし）。\n同音異義語の紙教材は kotoba-homophone-work.html（64種類、A4・児童用と解答用）。\n発展物語・説明文の紙教材は kotoba-reading-work.html（12題、本文・根拠・記述、児童用と解答用各A4・1ページ）。\n場面イラストの同梱数は preview-manifest.json の content.language.storySceneImages を参照。8話24枚の場面イラストを順序問題と完了後の振り返りで使用します。画像が読み込めない場合も文字で学習できます。\n物語の紙教材は kotoba-story-work.html。全8話の児童用1枚と大人向け解答1枚（A4、カラー／白黒、本文表示・聞き取りの切替、児童用のみ／解答のみ／両方の選択）。\n22枚の絵、5つの基礎活動、音のつながり・基準変更・8話の物語理解の追加活動、字幕・手がかり・端末音声、大人の読み上げ、任意の端末内保存とJSONバックアップに対応。\nことばあそびはJavaScript有効のブラウザーでファイルからも使えます。漢字図鑑の全機能にはローカルサーバーを利用してください。\n\nZIPを解凍し、このフォルダで python -m http.server 8000 --bind 127.0.0.1 を実行。\nhttp://127.0.0.1:8000/kanji-home.html を開いてください。\n従来の index.html / test.html の入口もあります。\n\n教育漢字1,026字、成り立ち50例、古字形16点は既存の検証済み資料を保持。\n辞書の外部APIは明示的な操作時のみ利用します。通常の内蔵教材には外部通信を必要としません。音声は端末内日本語音声の有無によって大人の読み上げへ切り替えます。\n親子用ワークはA4たて・倍率100％・ブラウザーのヘッダーとフッターなしで印刷。白黒切替ができます。\n\n設計と対応範囲: docs/development-design-v067.md\n素材・音の根拠: data/language/NOTICE.md\n筆順の出典・利用条件: data/kanjivg/NOTICE.md\n字源の出典・利用条件: data/origins/NOTICE.md\n公開前の確認状況: docs/release-review-v087.md\nnote教材の構成案: docs/note-product-plan-v087.md\n校閲用冊子の生成仕様: docs/review-books-v089.md\n無料体験版・note紹介文: docs/trial-and-note-v090.md\n冊子紹介: kotoba-books.html（販売未承認、既存個別プリントは無料）。\n公開前確認と素材台帳: docs/release-readiness-v092.md\n本番公開・販売は未実施の開発確認版です。\n");
 const manifest={schemaVersion:1,release:"v0.92-language-play",candidateVersion:CANDIDATE_VERSION,previewOnly:true,sourceCommit:revision,entryPages,content:counts(dir),staticLinks:checkLinks(dir),files:[...staticFiles,...secondSceneFiles(dir),...storySceneFiles(dir),...generated].sort().map(file=>{const b=fs.readFileSync(path.join(dir,file));return {path:file,bytes:b.length,sha256:sha(b)};})};
 fs.writeFileSync(path.join(dir,"preview-manifest.json"),JSON.stringify(manifest,null,2)+"\n");
 return verify(dir);
}
if(require.main===module){
 const [command,...args]=process.argv.slice(2);
 if(command==="build"&&args.length===3)build(path.resolve(args[0]),path.resolve(args[1]),args[2]);
 else if(command==="verify"&&args.length===1)verify(path.resolve(args[0]));
 else throw Error("Usage: preview-bundle.cjs build STROKES_JSON OUTPUT_DIR COMMIT | verify OUTPUT_DIR");
}
module.exports={build,verify,STROKE_SHA,CANDIDATE_VERSION};
