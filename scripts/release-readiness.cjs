"use strict";
// Inventory and pre-release evidence only; this script cannot authorize publishing.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const {verify}=require("./preview-bundle.cjs"),B=require("./build-review-books.cjs"),T=require("./build-trial-books.cjs");
const sha=p=>crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const read=(dir,f)=>JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"));
const marker="review-required";
function inventory(dir,manifest){
 const rows=[],byPath=new Map(manifest.files.map(f=>[f.path,f]));
 function add(file,category,creator,source,terms,notice,lock,scope){
  const f=byPath.get(file);assert.ok(f,"unlisted asset "+file);assert.equal(sha(path.join(dir,file)),f.sha256,"asset changed "+file);
  assert.ok(byPath.has(notice),"missing notice "+notice);if(lock)assert.ok(byPath.has(lock),"missing source record "+lock);
  rows.push({file,category,creator,source,recordedTerms:terms,notice,sourceRecord:lock,scope,sha256:f.sha256,approval:marker});
 }
 const org="data/origins/",lang="data/language/",generated="GPT Images（既存制作記録）",generatedTerms="創作学習用イラスト。生成記録・商用利用条件・第三者権利の最終確認が必要。";
 for(const [cat,base,lock] of [["catalogue.json","","scenes-lock.json"],["collection-02.json","collection-02/","collection-02-scenes-lock.json"],["collection-06.json","collection-06/","collection-06-scenes-lock.json"]]){
  const catFile=org+cat,catData=read(dir,catFile),lockFile=org+lock,l=read(dir,lockFile);
  for(const e of catData.entries){
   const a=e.asset;assert.ok(a.author&&a.page&&a.license);
   for(const [folder,ext] of [["originals/",".svg"],["images/",".png"]])add(org+base+folder+e.id+ext,"historical-glyph",a.author,a.page,a.license,org+"NOTICE.md",catFile,"漢字図鑑・古字形教材（国語ワーク冊子とは別）");
  }
  for(const e of l.entries){const file=org+base+"scenes/"+e.file;assert.equal(byPath.get(file)?.sha256,e.sha256,file);add(file,"generated-vocabulary",generated,lockFile,generatedTerms,org+"NOTICE.md",lockFile,"アプリの語彙・創作場面の素材。語彙/物語教材で使用しうる。");}
 }
 const atlas=lang+"sound-cards-lock.json",a=read(dir,atlas);assert.equal(byPath.get(lang+a.file)?.sha256,a.sha256);
 add(lang+a.file,"generated-vocabulary-atlas",generated,atlas,generatedTerms,lang+"NOTICE.md",atlas,"アプリ・語彙/物語教材で使用しうる。");
 for(const name of ["story-scenes-lock.json","story-scenes-02-lock.json","story-scenes-03-lock.json","story-scenes-04-lock.json","story-scenes-05-lock.json"]){
  const lock=lang+name;for(const e of read(dir,lock).entries){assert.equal(byPath.get(e.file)?.sha256,e.sha256);add(e.file,"generated-story",generated,lock,generatedTerms,lang+"NOTICE.md",lock,"物語・読解教材の創作場面");}
 }
 add("favicon.svg","application-icon","ことばのたね（リポジトリ内の素材）","favicon.svg","作者による由来・使用範囲の確認が必要。","README.md",null,"アプリ");
 for(const file of ["data/kanjivg/strokes.json","data/kanjivg/components.json"])add(file,"derived-kanjivg","Ulrich Apel and contributors","https://github.com/KanjiVG/kanjivg/tree/r20250816/kanji","CC BY-SA 3.0（同梱NOTICEに記録）","data/kanjivg/NOTICE.md",null,"漢字・筆順図鑑。派生データの帰属・同ライセンス条件を保持。");
 add("data/joyo/readings.json","derived-readings","文化庁の常用漢字表の音訓索引","https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/kijun/naikaku/kanji/joyokanjisakuin/index.html","同梱NOTICEに出典・加工内容・文科省ウェブサイト利用規約を記録。現行条件の最終確認が必要。","data/joyo/NOTICE.md",null,"漢字図鑑");
 const expected=manifest.files.filter(f=>/\.(?:png|webp|svg|jpe?g|gif|avif)$/i.test(f.path)||["data/kanjivg/strokes.json","data/kanjivg/components.json","data/joyo/readings.json"].includes(f.path)).map(f=>f.path).sort();
 assert.deepEqual(rows.map(r=>r.file).sort(),expected,"asset not represented by inventory");
 const counts=Object.fromEntries([...new Set(rows.map(r=>r.category))].map(c=>[c,rows.filter(r=>r.category===c).length]));
 assert.deepEqual(counts,{"historical-glyph":32,"generated-vocabulary":16,"generated-vocabulary-atlas":1,"generated-story":24,"application-icon":1,"derived-kanjivg":2,"derived-readings":1});
 assert.equal(rows.length,77);return {counts,rows};
}
function readiness(preview,artifactRoot,bookDir,trialDir,out,commit){
 const manifest=verify(preview);assert.equal(manifest.release,"v0.92-language-play");if(commit)assert.equal(manifest.sourceCommit,commit);
 const rights=inventory(preview,manifest),{report,books}=T.verifyBookSources(preview,artifactRoot,bookDir,commit);
 const trial=read(trialDir,"trial-manifest.json");assert.equal(trial.sourceCommit,manifest.sourceCommit);assert.equal(trial.reviewOnly,true);assert.equal(trial.forms,6);assert.equal(trial.pages,24);assert.equal(trial.samples.length,3);
 const pages=[];
 for(const b of books.books){assert.equal(b.renderedPages.length,b.pages);for(const [i,f] of b.renderedPages.entries()){assert.ok(fs.statSync(path.join(bookDir,f)).size>0);pages.push({edition:"full",book:b.id,page:i+1,image:f,status:"unreviewed"});}}
 for(const t of trial.samples){assert.equal(sha(path.join(trialDir,t.file)),t.sha256);assert.equal(t.renders.length,8);assert.equal(t.sourceBookSha256,books.books.find(b=>b.id===t.id).sha256);for(const [i,f] of t.renders.entries()){assert.ok(fs.statSync(path.join(trialDir,f)).size>0);pages.push({edition:"trial",book:t.id,page:i+1,image:f,status:"unreviewed"});}}
 assert.equal(pages.length,233);
 const visualReview=require("./visual-review-console.cjs").generate(out,bookDir,trialDir,manifest.sourceCommit,pages);
 const c=require(path.join(preview,"kotoba-book-offers.js"));assert.equal(c.previewOnly,true);assert.ok(Object.values(c.offers).every(x=>x.trial===null&&x.purchase===null));
 const evidence={schemaVersion:1,release:manifest.release,sourceCommit:manifest.sourceCommit,reviewOnly:true,appPublication:"not-approved",salesPublication:"not-approved",automated:{sourceInventory:rights.rows.length,pdfFiles:report.automatedEvidence.pdfFiles,worksheetPdfPages:report.automatedEvidence.pdfPages,fullBookPages:209,trialPages:24,renderedReviewPages:pages.length,visualReviewConsolePages:visualReview.pages.length,visualReviewConsole:"visual-review/index.html",salesDisabled:true},manualGates:[
  {id:"app-review",scope:"app",status:marker,check:"児童向け表現・学習導線の確認、端末実機・音声・物理印刷"},
  {id:"app-assets",scope:"app",status:marker,check:"出典とライセンス表記、生成画像と第三者権利の最終確認"},
  {id:"music",scope:"app and reading book",status:marker,check:"音楽会の3場面と本文・印刷教材の一致を校閲する"},
  {id:"visual",scope:"books and trials",status:marker,check:"同一版の全233ページを目視。旧版の確認を引き継いで合格扱いにしない"},
  {id:"sale-rights",scope:"books and trials",status:marker,check:"販売用に使用する画像・文章・フォント等の範囲と利用条件、必要なクレジット"},
  {id:"author-approval",scope:"app and sale independently",status:marker,check:"作者の明示承認、公開URL・価格・購入者利用条件の確定"}
 ],missingStoryScenes:report.missingStoryScenes,assetCounts:rights.counts};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,"readiness.json"),JSON.stringify(evidence,null,2)+"\n");
 const csv=(name,rows)=>{const q=x=>'"'+String(x??"").replaceAll('"','""')+'"';fs.writeFileSync(path.join(out,name),"\uFEFF"+rows.map(r=>r.map(q).join(",")).join("\r\n")+"\r\n");};
 csv("asset-rights-inventory.csv",[["ファイル","区分","作者・生成元","出典","記録された条件（承認ではない）","NOTICE","台帳","利用範囲","SHA-256","確認状態"],...rights.rows.map(r=>[r.file,r.category,r.creator,r.source,r.recordedTerms,r.notice,r.sourceRecord,r.scope,r.sha256,r.approval])]);
 csv("visual-review-checklist.csv",[["版","冊子","通しページ","確認用画像（各成果物内）","状態","確認者","備考"],...pages.map(r=>[r.edition,r.book,r.page,r.image,r.status,"",""])]);
 console.log("Release readiness evidence PASS: "+rights.rows.length+" assets, "+pages.length+" visual review rows; publication and sales remain disabled.");
 return evidence;
}
module.exports={inventory,readiness};
if(require.main===module){const [p,a,b,t,o,c]=process.argv.slice(2);if(!p||!a||!b||!t||!o)throw Error("Usage: release-readiness.cjs PREVIEW PDF_ROOT BOOKS TRIALS OUT [COMMIT]");readiness(...[p,a,b,t,o].map(x=>path.resolve(x)),c);}
