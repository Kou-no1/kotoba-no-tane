"use strict";
// Consolidate same-commit QA evidence, never publish or activate commercial offers.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),a=require("node:assert/strict");
const {verify,CANDIDATE_VERSION}=require("./preview-bundle.cjs"),T=require("./build-trial-books.cjs"),N=require("./build-note-kit.cjs"),V=require("./visual-review-console.cjs"),D=require("../kotoba-books-data.js");
const sha=b=>crypto.createHash("sha256").update(b).digest("hex"),read=(dir,f)=>JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"));
const ids=D.map(x=>x.id),missing=["e0","e1","e2"].map(e=>"data/language/story-scenes/music-"+e+".webp");
function metadata(m,report,ready,visual,kit,commit){
 a.match(commit,/^[a-f0-9]{40}$/);for(const x of [m,report,ready,visual,kit])a.equal(x.sourceCommit,commit,"mixed source commits");
 a.equal(m.candidateVersion,CANDIDATE_VERSION);a.equal(m.previewOnly,true);a.equal(report.previewOnly,true);a.equal(report.release,m.release);
 a.equal(ready.release,m.release);a.equal(ready.reviewOnly,true);a.equal(ready.appPublication,"not-approved");a.equal(ready.salesPublication,"not-approved");a.equal(ready.automated.salesDisabled,true);
 a.equal(visual.reviewOnly,true);a.equal(kit.reviewOnly,true);a.equal(kit.publication,"not-approved");
 a.equal(m.entryPages.length,24);a.equal(new Set(m.entryPages).size,24);a.equal(m.content.educationKanji,1026);a.equal(m.content.words,4812);a.equal(m.content.language.learningMap.activities,23);a.equal(m.content.language.recommendedCourses.steps,18);
 a.equal(report.automatedEvidence.packageFiles,m.files.length);a.equal(report.automatedEvidence.localStaticLinks,m.staticLinks);
 a.equal(report.automatedEvidence.forms,97);a.equal(report.automatedEvidence.pdfFiles,340);a.equal(report.automatedEvidence.pdfPages,550);a.equal(report.automatedEvidence.pageTextAndBoundsChecked,true);
 a.equal(ready.automated.sourceInventory,74);a.equal(ready.automated.pdfFiles,340);a.equal(ready.automated.worksheetPdfPages,550);a.equal(ready.automated.fullBookPages,209);a.equal(ready.automated.trialPages,24);a.equal(ready.automated.visualReviewConsolePages,233);
 a.deepEqual(report.missingStoryScenes,missing);a.deepEqual(ready.missingStoryScenes,missing);
 a.equal(visual.pages.length,233);a.equal(new Set(visual.pages.map(p=>p.id)).size,233);
 const wanted=D.flatMap(d=>[...Array.from({length:d.pages},(_,i)=>"full:"+d.id+":"+(i+1)),...Array.from({length:8},(_,i)=>"trial:"+d.id+":"+(i+1))]).sort();
 a.deepEqual(visual.pages.map(p=>p.id).sort(),wanted);
 a.deepEqual(kit.records.map(x=>x.id),ids);
 for(const x of kit.records){const d=D.find(d=>d.id===x.id);a.equal(x.forms,d.forms);a.equal(x.pages,d.pages);a.equal(x.trialPages,8);a.equal(x.approved,false);for(const k of ["priceYen","noteUrl","trialUrl","licenseTerms"])a.equal(x[k],null);a.deepEqual(x.files.map(f=>f.edition),["full","trial"]);}
 return true;
}
function safeFile(dir,f){
 a.equal(typeof f,"string");a.ok(/^[a-zA-Z0-9][a-zA-Z0-9_./-]*$/.test(f)&&!f.split("/").some(x=>x===""||x==="."||x===".."),"invalid artifact path");
 const full=path.resolve(dir,f);a.ok(full.startsWith(path.resolve(dir)+path.sep));a.ok(fs.lstatSync(full).isFile());return full;
}
function checked(dir,f,hash,magic){
 a.match(hash,/^[a-f0-9]{64}$/);const bytes=fs.readFileSync(safeFile(dir,f));a.equal(sha(bytes),hash,f);if(magic)a.ok(bytes.subarray(0,magic.length).equals(magic),f);return bytes;
}
function make(preview,pdfRoot,booksDir,trialDir,readyDir,noteDir,out,commit){
 const m=verify(preview),{report,books}=T.verifyBookSources(preview,pdfRoot,booksDir,commit),trial=read(trialDir,"trial-manifest.json"),ready=read(readyDir,"readiness.json"),visualDir=path.join(readyDir,"visual-review"),visual=read(visualDir,"manifest.json"),kit=read(noteDir,"note-preparation-manifest.json");
 metadata(m,report,ready,visual,kit,commit);N.verifyMetadata(books,trial,ready,commit);
 const pdf=Buffer.from("%PDF-"),png=Buffer.from("89504e470d0a1a0a","hex"),paths=new Set();let pdfPages=0;
 a.equal(report.pdfs.length,340);
 for(const x of report.pdfs){a.ok(!paths.has(x.file));paths.add(x.file);const b=checked(pdfRoot,x.file,x.sha256,pdf);a.equal(b.length,x.bytes);pdfPages+=x.pages;}
 a.equal(pdfPages,550);
 for(const x of visual.pages){
  const [edition,id,n]=x.id.split(":"),page=Number(n),record=(edition==="full"?books.books:trial.samples).find(b=>b.id===id);
  a.equal(x.edition,edition);a.equal(x.book,id);a.equal(x.page,page);
  const image=(edition==="full"?record.renderedPages:record.renders)[page-1];
  checked(edition==="full"?booksDir:trialDir,image,x.sha256,png);
  checked(visualDir,x.image,x.sha256,png);
 }
 const rows=[];
 for(const k of kit.records){
  const d=D.find(d=>d.id===k.id),b=books.books.find(x=>x.id===k.id),t=trial.samples.find(x=>x.id===k.id);
  a.equal(k.title,d.title);a.deepEqual(k.trialSubjects,t.sourceSheets.map(x=>({id:x.id,title:x.title})));
  checked(noteDir,k.id+"/note-draft.md",k.draftSha256);
  for(const f of k.files){
   const record=f.edition==="full"?b:t,dir=f.edition==="full"?booksDir:trialDir;
   a.equal(f.reviewPdf,record.file);a.equal(f.pdfSha256,record.sha256);a.equal(f.pages,record.pages);
   a.equal(checked(dir,record.file,record.sha256,pdf).length,f.pdfBytes);
   a.equal(f.coverSha256,visual.pages.find(p=>p.id===f.edition+":"+k.id+":1").sha256);
   checked(noteDir,k.id+"/"+f.cover,f.coverSha256,png);
   rows.push({book:k.id,edition:f.edition,pages:f.pages,sha256:f.pdfSha256});
  }
 }
 const bookCore=require(path.join(preview,"kotoba-books-core.js")),cfg=require(path.join(preview,"kotoba-book-offers.js"));a.ok(bookCore.validateConfig(cfg));a.equal(cfg.previewOnly,true);
 const gates=[
  {id:"app-device",scope:"app",description:"iOS/Android/Chromebook等の実機・端末音声・キーボード・支援技術"},
  {id:"app-content",scope:"app",description:"学習内容・指導上の妥当性・表示支援の利用者確認"},
  {id:"app-assets",scope:"app",description:"素材の利用条件・出典・帰属表示"},
  {id:"music",scope:"app and books",description:"未登録3場面の制作と校閲、または文字版を明示する判断"},
  {id:"app-approval",scope:"app",description:"作者の公開承認・公開先・切戻し手順"},
  {id:"book-review",scope:"books",description:"233ページの同一版の人手校閲と修正反映"},
  {id:"book-print",scope:"books",description:"物理印刷・文字・余白・図版"},
  {id:"book-rights",scope:"books",description:"商用利用条件・クレジット・購入者の利用範囲"},
  {id:"book-distribution",scope:"books",description:"承認後の配布用PDFの再生成・再検証"},
  {id:"book-approval",scope:"books",description:"作者の販売承認・価格・公開URL"}
 ].map(x=>({...x,status:"review-required",reviewer:null,evidence:null}));
 const evidence={schemaVersion:1,candidateVersion:CANDIDATE_VERSION,sourceCommit:commit,reviewOnly:true,appPublication:"not-approved",salesPublication:"not-approved",automated:{entryPages:m.entryPages.length,packageFiles:m.files.length,localLinks:m.staticLinks,educationKanji:1026,words:4812,activities:23,courseSteps:18,worksheetForms:97,worksheetPdfs:340,worksheetPages:550,bookPages:209,trialPages:24,visualImages:233,noteDrafts:3,reviewCovers:6,sourceInventory:74,allReferencedFilesChecked:true,salesDisabled:true},manualGates:gates,missingStoryScenes:missing,books:rows,manifests:{
  preview:sha(fs.readFileSync(path.join(preview,"preview-manifest.json"))),
  audit:sha(fs.readFileSync(path.join(pdfRoot,"release-audit/release-audit.json"))),
  books:sha(fs.readFileSync(path.join(booksDir,"review-book-manifest.json"))),
  trial:sha(fs.readFileSync(path.join(trialDir,"trial-manifest.json"))),
  readiness:sha(fs.readFileSync(path.join(readyDir,"readiness.json"))),
  visual:sha(fs.readFileSync(path.join(visualDir,"manifest.json"))),
  note:sha(fs.readFileSync(path.join(noteDir,"note-preparation-manifest.json")))
 }};
 if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error("Output must be empty");fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,"rc-evidence.json"),JSON.stringify(evidence,null,2)+"\n");
 fs.writeFileSync(path.join(out,"manual-review-template.json"),JSON.stringify({schemaVersion:1,sourceCommit:commit,evidenceSha256:sha(fs.readFileSync(path.join(out,"rc-evidence.json"))),reviewOnly:true,gates},null,2)+"\n");
 const lines=["# ことばのたね v0.99-rc4 正式版候補","","公開・販売未承認。専用CI内の生成物間の整合を確認した報告で、別ワークフローの完了や人手校閲を代替しません。","","コミット："+commit,"","## 自動検証","",...Object.entries(evidence.automated).map(([k,v])=>"- "+k+"："+v),"","## 残る人手確認","",...gates.map(g=>"- [ ] "+g.description+"（"+g.scope+"）"),"","無料アプリの公開と冊子販売は別々に判断する。音楽会の未登録3画像は現在文字で学習できる。確認記録を公開承認とみなさない。"];
 fs.writeFileSync(path.join(out,"README.md"),lines.join("\n")+"\n");
 console.log("RC evidence PASS: 340 worksheet PDF hashes, 233 visual image pairs, 6 book PDFs, 6 covers, 3 drafts; publication remains blocked.");return evidence;
}
module.exports={metadata,make};
if(require.main===module){const [p,a,b,t,r,n,o,c]=process.argv.slice(2);if(!p||!a||!b||!t||!r||!n||!o||!c)throw Error("Usage: build-rc-evidence.cjs PREVIEW PDF_ROOT BOOKS TRIALS READINESS NOTE OUT COMMIT");make(...[p,a,b,t,r,n,o].map(x=>path.resolve(x)),c);}
