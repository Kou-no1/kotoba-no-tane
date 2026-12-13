"use strict";
const a=require("node:assert/strict"),D=require("../kotoba-books-data.js"),T=require("../scripts/trial-data.cjs"),K=require("../scripts/build-note-kit.cjs");
const commit="a".repeat(40),sha="b".repeat(64),base={sourceCommit:commit,reviewOnly:true};
function fixtures(){
 const full={...base,books:D.map(d=>{
  const trial=T.find(t=>t.id===d.id),sourceSheets=trial.ids.map(id=>({id,sha256:sha}));
  while(sourceSheets.length<d.forms)sourceSheets.push({id:d.id+":"+sourceSheets.length,sha256:sha});
  return {id:d.id,title:d.title,reviewOnly:true,pages:d.pages,exactSourceTextChecked:true,sourceSheets,sha256:sha,file:d.id+"-review-only.pdf",renderedPages:Array(d.pages).fill("page")};
 })};
 const trial={...base,forms:6,pages:24,samples:D.map(d=>({id:d.id,title:d.title+"｜体験版",reviewOnly:true,fullCount:d.forms,forms:2,pages:8,sourceBookSha256:sha,file:d.id+"-trial-review-only.pdf",sourceSheets:T.find(t=>t.id===d.id).ids.map(id=>({id,title:"体験教材 "+id,sha256:sha})),renders:Array(8).fill("page")}))};
 const ready={...base,appPublication:"not-approved",salesPublication:"not-approved",automated:{salesDisabled:true,visualReviewConsolePages:233}};
 return {full,trial,ready};
}
const valid=fixtures();a.equal(K.verifyMetadata(valid.full,valid.trial,valid.ready,commit),true);
for(const change of [v=>v.trial.sourceCommit="c".repeat(40),v=>v.full.books[0].pages=99,v=>v.trial.samples[0].sourceBookSha256="c".repeat(64),v=>v.trial.samples[0].sourceSheets[0].sha256="c".repeat(64),v=>v.trial.samples[0].sourceSheets.reverse(),v=>v.ready.salesPublication="approved",v=>v.ready.automated.salesDisabled=false,v=>v.full.books[0].file="public.pdf"]){const v=fixtures();change(v);a.throws(()=>K.verifyMetadata(v.full,v.trial,v.ready,commit));}
for(const d of D){const s=K.draft(d,valid.trial.samples.find(t=>t.id===d.id));a.ok(s.includes(d.forms+"種類／本編"+d.pages+"ページ"));a.ok(s.includes("8ページ・2種類"));a.ok(s.includes("購入なしでも利用"));a.ok(!s.includes("https://"));a.ok(!s.includes("円"));a.ok(!s.includes("今すぐ購入"));}
console.log("Note kit PASS: exact metadata, inconsistent commits and hashes rejected, three non-live drafts");
