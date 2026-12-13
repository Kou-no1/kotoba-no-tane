"use strict";
// Internal note publication planning only. No network, publication, or offer activation.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const D=require("../kotoba-books-data.js"),P=require("./review-book-data.cjs"),T=require("./trial-data.cjs"),C=require("../kotoba-books-core.js");
const sha=bytes=>crypto.createHash("sha256").update(bytes).digest("hex"),read=(dir,file)=>JSON.parse(fs.readFileSync(path.join(dir,file),"utf8"));
const ids=D.map(b=>b.id);
const text={
 reading:{audience:"短いお話の内容を確かめるところから、文章を根拠に答える練習、要点をまとめる練習に進みたいご家庭・先生。",practice:"まずは3文の物語を1題。答えが分かる文を一緒に探し、慣れたら発展物語・説明文へ。最後は自分の言葉で伝えます。"},
 vocabulary:{audience:"言葉の名前は知っていても、仲間分けの理由や使い方を説明するのが難しいと感じるご家庭・先生。",practice:"絵や言葉を見比べ、何が同じか、何が違うかを話します。反対語は比べる観点をそろえ、近い意味の語は場面ごとに確かめます。"},
 homophones:{audience:"同じひらがな表記の言葉を文の意味から使い分ける練習をしたいご家庭・先生。",practice:"最初は例文Aを読み、意味を考えてから表記を選びます。少し時間をおき、例文Bで別の場面にも使えるか確かめます。"}
};
function verifyMetadata(full,trial,ready,commit){
 assert.match(commit,/^[a-f0-9]{40}$/);
 for(const m of [full,trial,ready]){assert.equal(m.sourceCommit,commit);assert.equal(m.reviewOnly,true);}
 assert.equal(ready.appPublication,"not-approved");assert.equal(ready.salesPublication,"not-approved");
 assert.equal(ready.automated.salesDisabled,true);assert.equal(ready.automated.visualReviewConsolePages,233);
 assert.deepEqual(full.books.map(x=>x.id),ids);assert.deepEqual(trial.samples.map(x=>x.id),ids);
 assert.equal(trial.forms,6);assert.equal(trial.pages,24);
 for(const d of D){
  const b=full.books.find(x=>x.id===d.id),t=trial.samples.find(x=>x.id===d.id),s=T.find(x=>x.id===d.id);
  assert.equal(b.reviewOnly,true);assert.equal(t.reviewOnly,true);assert.equal(b.title,d.title);assert.equal(b.pages,d.pages);assert.equal(b.sourceSheets.length,d.forms);assert.equal(b.exactSourceTextChecked,true);
  assert.equal(t.title,d.title+"｜体験版");assert.equal(t.fullCount,d.forms);assert.equal(t.forms,2);assert.equal(t.pages,8);assert.equal(t.sourceBookSha256,b.sha256);
  assert.equal(b.file,d.id+"-review-only.pdf");assert.equal(t.file,d.id+"-trial-review-only.pdf");
  assert.deepEqual(t.sourceSheets.map(x=>x.id),s.ids);
  assert.equal(b.renderedPages.length,b.pages);assert.equal(t.renders.length,t.pages);
  for(const row of t.sourceSheets){const original=b.sourceSheets.find(x=>x.id===row.id);assert.ok(original,row.id);assert.equal(row.sha256,original.sha256);}
 }
 return true;
}
function verifyFile(dir,filename,hash,magic){
 assert.match(hash,/^[a-f0-9]{64}$/);const bytes=fs.readFileSync(path.join(dir,filename));assert.ok(bytes.subarray(0,magic.length).equals(magic),filename);assert.equal(sha(bytes),hash,filename);return bytes;
}
function draft(d,t){
 const s=T.find(x=>x.id===d.id),p=P.find(x=>x.id===d.id),x=text[d.id];
 const lines=["# "+d.title,"",s.sellingPoint,"","## こんな学習に","",x.audience,"","## 収録内容","",d.description,"","A4・"+d.forms+"種類／本編"+d.pages+"ページ。指導ガイド、目次、児童用、解答・指導編を収録。","","## 使い方","",x.practice,"",p.coaching,"","## 無料で確かめられる内容","", "体験版の構成：8ページ・2種類。"+s.intro,"",...t.sourceSheets.map(x=>"- "+x.title),"","個別のアプリ教材・プリントは、冊子の購入なしでも利用できます。冊子はまとめて印刷し、順番に学習しやすくするための教材です。","","## ご利用にあたって","",d.note,"","学習効果や学年相当の到達を保証するものではありません。お子さんのペースに合わせて使ってください。",""];
 return lines.join("\n");
}
function build(preview,booksDir,trialDir,readyDir,out,commit){
 const full=read(booksDir,"review-book-manifest.json"),trial=read(trialDir,"trial-manifest.json"),ready=read(readyDir,"readiness.json"),visual=read(path.join(readyDir,"visual-review"),"manifest.json");
 verifyMetadata(full,trial,ready,commit);
 assert.equal(visual.sourceCommit,commit);assert.equal(visual.reviewOnly,true);assert.equal(visual.pages.length,233);
 const config=require(path.join(preview,"kotoba-book-offers.js"));assert.ok(C.validateConfig(config));assert.equal(config.previewOnly,true);assert.ok(ids.every(id=>C.resolve(id,config).trial===null&&C.resolve(id,config).purchase===null));
 if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error("Output must be empty");fs.mkdirSync(out,{recursive:true});
 const records=[];
 for(const d of D){
  const b=full.books.find(x=>x.id===d.id),t=trial.samples.find(x=>x.id===d.id),folder=path.join(out,d.id);fs.mkdirSync(folder);
  const editions=[{edition:"full",item:b,dir:booksDir,renders:b.renderedPages},{edition:"trial",item:t,dir:trialDir,renders:t.renders}];
  const files=[];
  for(const {edition,item,dir,renders} of editions){
   const pdf=verifyFile(dir,item.file,item.sha256,Buffer.from("%PDF-"));
   const first=visual.pages.find(x=>x.id===edition+":"+d.id+":1");assert.ok(first);assert.match(renders[0],new RegExp("^"+d.id+"-renders/page-0*1\\.png$"));
   const img=verifyFile(dir,renders[0],first.sha256,Buffer.from("89504e470d0a1a0a","hex"));
   const cover=edition+"-cover-review-only.png";fs.writeFileSync(path.join(folder,cover),img);
   files.push({edition,reviewPdf:item.file,pdfSha256:item.sha256,pdfBytes:pdf.length,pages:item.pages,cover,coverSha256:sha(img)});
  }
  const body=draft(d,t);fs.writeFileSync(path.join(folder,"note-draft.md"),body);
  records.push({id:d.id,title:d.title,forms:d.forms,pages:d.pages,trialPages:d.trialPages,trialSubjects:t.sourceSheets.map(x=>({id:x.id,title:x.title})),files,draftSha256:sha(Buffer.from(body)),freeRoutes:[d.learning,...d.works].map(x=>x.href),priceYen:null,noteUrl:null,trialUrl:null,licenseTerms:null,approved:false});
 }
 const kit={schemaVersion:1,sourceCommit:commit,reviewOnly:true,publication:"not-approved",records,manualChecks:["同一コミットの校閲記録・修正結果","全ページの本文・図版・組版と物理印刷","商用利用条件・クレジット・購入者の利用範囲","音楽会の不足3画像を補うか文字版を明示して承認","価格・note公開URL・体験版公開URLを作者が決定","承認後に配布用PDFを別工程で生成し再検証","無料アプリの利用を制限しない"]};
 fs.writeFileSync(path.join(out,"note-preparation-manifest.json"),JSON.stringify(kit,null,2)+"\n");
 const intro=["# ことばのたね｜3冊の商品化準備（内部確認用）","","公開・販売未承認。ここには公開可能なPDFを含めません。原稿は内容案であり、そのまま投稿するための確定文ではありません。","","本編は209ページ・97種類、体験版は3冊24ページ・6種類。","","## 各商品の確認ファイル","",...records.flatMap(r=>["- "+r.title+"："+r.forms+"種類、本編"+r.pages+"ページ、体験版8ページ。"+r.id+"/note-draft.md と表紙見本。"]),"","## 手順","","1. 同じCIの本編・体験版の確認用PDFとSHA-256を照合する。","2. 全233ページの校閲記録と素材権利を確認する。","3. 商品の価格・利用範囲・正式URLを決める。","4. 作者承認後に配布用PDFを別途生成・再検証し、確定URLと価格を案内へ反映する。","","この成果物は設定・公開URL・販売状態を変更しません。"];
 fs.writeFileSync(path.join(out,"README.md"),intro.join("\n")+"\n");
 console.log("Note preparation PASS: 3 drafts, 6 PDF hashes verified, 6 review-only covers, no live offers.");
 return kit;
}
module.exports={verifyMetadata,draft,build};
if(require.main===module){const [p,b,t,r,o,c]=process.argv.slice(2);if(!p||!b||!t||!r||!o||!c)throw Error("Usage: build-note-kit.cjs PREVIEW BOOKS TRIALS READINESS OUT COMMIT");build(...[p,b,t,r,o].map(x=>path.resolve(x)),c);}
