"use strict";
const a=require("node:assert/strict"),D=require("../kotoba-books-data.js"),{metadata}=require("../scripts/build-rc-evidence.cjs"),{CANDIDATE_VERSION}=require("../scripts/preview-bundle.cjs");
const commit="a".repeat(40),base={sourceCommit:commit},missing=["e0","e1","e2"].map(e=>"data/language/story-scenes/music-"+e+".webp");
function fixtures(){
 const m={...base,candidateVersion:CANDIDATE_VERSION,previewOnly:true,release:"v0.92-language-play",entryPages:Array.from({length:24},(_,i)=>"page"+i),files:[{}],staticLinks:50,content:{educationKanji:1026,words:4812,language:{learningMap:{activities:23},recommendedCourses:{steps:18}}}};
 const report={...base,release:m.release,previewOnly:true,automatedEvidence:{packageFiles:1,localStaticLinks:50,forms:97,pdfFiles:340,pdfPages:550,pageTextAndBoundsChecked:true},missingStoryScenes:missing.slice()};
 const ready={...base,release:m.release,reviewOnly:true,appPublication:"not-approved",salesPublication:"not-approved",automated:{salesDisabled:true,sourceInventory:74,pdfFiles:340,worksheetPdfPages:550,fullBookPages:209,trialPages:24,visualReviewConsolePages:233},missingStoryScenes:missing.slice()};
 const visual={...base,reviewOnly:true,pages:D.flatMap(d=>[...Array.from({length:d.pages},(_,i)=>({id:"full:"+d.id+":"+(i+1)})),...Array.from({length:8},(_,i)=>({id:"trial:"+d.id+":"+(i+1)}))])};
 const kit={...base,reviewOnly:true,publication:"not-approved",records:D.map(d=>({id:d.id,forms:d.forms,pages:d.pages,trialPages:8,approved:false,priceYen:null,noteUrl:null,trialUrl:null,licenseTerms:null,files:[{edition:"full"},{edition:"trial"}]}))};
 return {m,report,ready,visual,kit};
}
const check=x=>metadata(x.m,x.report,x.ready,x.visual,x.kit,commit);a.equal(check(fixtures()),true);
for(const change of [
 x=>x.m.candidateVersion="v1.00",x=>x.m.entryPages[0]=x.m.entryPages[1],x=>x.report.sourceCommit="b".repeat(40),x=>x.report.automatedEvidence.pdfPages=549,
 x=>x.ready.salesPublication="approved",x=>x.ready.appPublication="approved",x=>x.ready.automated.salesDisabled=false,x=>x.ready.missingStoryScenes.pop(),
 x=>x.visual.pages[0].id=x.visual.pages[1].id,x=>x.visual.pages[0].id="trial:reading:99",x=>x.kit.records[0].priceYen=500,x=>x.kit.records[0].approved=true,x=>x.kit.records.reverse()
]){const x=fixtures();change(x);a.throws(()=>check(x));}
console.log("RC metadata PASS: 13 rejected inconsistent or prematurely approved candidates.");
