"use strict";
// Development-only audit: checks emitted artifacts, never deploys or changes user data.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict"),{execFileSync}=require("node:child_process");
const {verify}=require("./preview-bundle.cjs");
function catalogue(root){
 const load=f=>require(path.join(root,f)),story=load("kotoba-story-core.js"),reading=load("kotoba-reading-work-core.js"),vocab=load("kotoba-vocabulary-work-core.js"),homo=load("kotoba-homophone-work-core.js");
 const sheets=[],pdfs=[];
 function add(sheet,forms){sheets.push(sheet);for(const [suffix,roles] of forms)pdfs.push({sheet:sheet.id,file:sheet.base+suffix+".pdf",roles});}
 const both=["student","answer"],one=[["-student-color",["student"]],["-answer-color",["answer"]]],color=[["-both-color",both],["-both-mono",both]];
 for(const t of story.catalogue())add({id:"story:"+t.id,collection:"物語・読解・作文",title:t.title,base:"story-works/"+t.id,primary:"story-works/"+t.id+"-read-color.pdf"},[...["-read","-listen"].flatMap(mode=>["-color","-mono"].map(c=>[mode+c,both])),["-student-only",["student"]],["-answer-only",["answer"]]]);
 for(const t of reading.catalogue()){const base="reading-works/"+t.kind+"-"+t.id;add({id:t.kind+":"+t.id,collection:"物語・読解・作文",title:t.title,base,primary:base+"-both-color.pdf"},[...color,...one]);}
 for(const t of vocab.catalogue()){const base="vocabulary-works/"+t.kind+"-"+t.id;add({id:"vocab:"+t.id,collection:"語彙・意味",title:t.title,base,primary:base+"-both-color.pdf"},[...color,...one]);}
 for(const t of homo.catalogue())for(const variant of [0,1]){const base="homophone-works/"+t.id+"-"+variant;add({id:"homophone:"+t.id+":"+variant,collection:"同音異義語",title:t.reading+" の 使い分け（"+(variant?"B":"A")+"）",base,primary:base+"-both-color.pdf"},variant===0?[...color,...one]:color);}
 assert.equal(sheets.length,97);assert.equal(new Set(sheets.map(s=>s.id)).size,97);assert.equal(pdfs.length,340);assert.equal(new Set(pdfs.map(p=>p.file)).size,340);assert.equal(pdfs.reduce((n,p)=>n+p.roles.length,0),550);
 return {sheets,pdfs};
}
const normalize=s=>s.normalize("NFKC").replace(/\s+/gu,"");
function validateText(text,roles,file){
 const pages=text.split("\f").map(normalize).filter(x=>x.length>0);
 assert.equal(pages.length,roles.length,"empty or missing text page: "+file);
 for(let i=0;i<pages.length;i++){const role=roles[i]==="student"?"児童用":"大人・先生用";
  assert.ok(pages[i].length>=40,"too little extractable text: "+file+" p"+(i+1));
  assert.ok(pages[i].includes("ことばのたね"),"missing brand: "+file+" p"+(i+1));assert.ok(pages[i].includes(role),"missing page role: "+file+" p"+(i+1)+" "+role);
 }
 return pages.map(t=>t.length);
}
function validateBoxes(xml,pageCount,file){
 const pages=[...xml.matchAll(/<page\s+width="([\d.]+)"\s+height="([\d.]+)"[^>]*>([\s\S]*?)<\/page>/g)];
 assert.equal(pages.length,pageCount,"missing bounding box page: "+file);
 let words=0;
 for(const [i,m] of pages.entries()){const width=Number(m[1]),height=Number(m[2]);assert.ok(Math.abs(width-595.28)<=2&&Math.abs(height-841.89)<=2,"non-A4 text page: "+file+" p"+(i+1));
  const boxes=[...m[3].matchAll(/<word\s+xMin="(-?[\d.]+)"\s+yMin="(-?[\d.]+)"\s+xMax="(-?[\d.]+)"\s+yMax="(-?[\d.]+)"[^>]*>/g)];
  assert.ok(boxes.length>0,"no word boxes: "+file+" p"+(i+1));
  for(const b of boxes){const [x0,y0,x1,y1]=b.slice(1).map(Number);assert.ok([x0,y0,x1,y1].every(Number.isFinite)&&x1>=x0&&y1>=y0&&x0>=-3&&y0>=-3&&x1<=width+3&&y1<=height+3,"text outside page: "+file+" p"+(i+1));words++;}
 }
 return words;
}
const sha=b=>crypto.createHash("sha256").update(b).digest("hex");
function audit(preview,artifactRoot,out,expectedCommit){
 const manifest=verify(preview);assert.equal(manifest.release,"v0.92-language-play");
 if(expectedCommit)assert.equal(manifest.sourceCommit,expectedCommit);
 const c=manifest.content,l=c.language;
 assert.equal(c.educationKanji,1026);assert.equal(c.words,4812);assert.equal(c.library.masterReviewCharacters,50);assert.equal(c.library.originHistoricalImages,16);
 assert.equal(l.storyComprehension.stories,8);assert.equal(l.extendedReading.stories,6);assert.equal(l.explanationReading.texts,6);assert.equal(l.vocabularyMap.words,22);assert.equal(l.wordRelations.pairs,20);assert.equal(l.homophones.groups,32);assert.equal(l.homophones.contexts,138);assert.equal(l.learningMap.activities,23);assert.equal(l.recommendedCourses.steps,18);
 const cat=catalogue(preview),expected=cat.pdfs.map(p=>p.file).sort();
 const folders=["story-works","reading-works","vocabulary-works","homophone-works"],actual=folders.flatMap(folder=>fs.readdirSync(path.join(artifactRoot,folder),{withFileTypes:true}).filter(x=>x.isFile()&&x.name.endsWith(".pdf")).map(x=>folder+"/"+x.name)).sort();
 assert.deepEqual(actual,expected,"missing, unexpected or duplicated PDF artifacts");
 const pdfs=[];
 for(const p of cat.pdfs){const file=path.join(artifactRoot,p.file),bytes=fs.readFileSync(file);assert.equal(bytes.subarray(0,5).toString(),"%PDF-","invalid PDF header: "+p.file);
  const info=execFileSync("pdfinfo",[file],{encoding:"utf8"});assert.match(info,new RegExp("^Pages:\\s+"+p.roles.length+"\\s*$","m"),p.file);assert.match(info,/^Page size:.*\(A4\)/m,p.file);
  const chars=validateText(execFileSync("pdftotext",["-layout","-enc","UTF-8",file,"-"],{encoding:"utf8",maxBuffer:8*1024*1024}),p.roles,p.file);
  const words=validateBoxes(execFileSync("pdftotext",["-bbox",file,"-"],{encoding:"utf8",maxBuffer:8*1024*1024}),p.roles.length,p.file);
  pdfs.push({...p,pages:p.roles.length,bytes:bytes.length,sha256:sha(bytes),textCharacters:chars,textBoxes:words});
 }
 const missing=[];
 for(const t of require(path.join(preview,"kotoba-story-core.js")).catalogue())for(let i=0;i<3;i++){const name="data/language/story-scenes/"+t.id+"-e"+i+".webp";if(!manifest.files.some(f=>f.path===name))missing.push(name);}
 assert.deepEqual(missing,["data/language/story-scenes/music-e0.webp","data/language/story-scenes/music-e1.webp","data/language/story-scenes/music-e2.webp"]);assert.equal(l.storySceneImages,21);
 const products=["物語・読解・作文","語彙・意味","同音異義語"].map(title=>({title,forms:cat.sheets.filter(s=>s.collection===title).length,pages:cat.sheets.filter(s=>s.collection===title).length*2}));
 assert.deepEqual(products.map(p=>p.forms),[20,13,64]);assert.equal(products.reduce((n,p)=>n+p.pages,0),194);
 const report={schemaVersion:1,release:manifest.release,sourceCommit:manifest.sourceCommit,previewOnly:true,automatedEvidence:{packageFiles:manifest.files.length,localStaticLinks:manifest.staticLinks,forms:cat.sheets.length,pdfFiles:pdfs.length,pdfPages:pdfs.reduce((n,p)=>n+p.pages,0),pageTextAndBoundsChecked:true},products,missingStoryScenes:missing,manualReview:{status:"required",items:["全ページの目視確認（画像・文字・余白・重なり）","実機iOS/Android・端末音声・実プリンター","教育内容・指導方法・素材利用条件の最終確認","公開承認・販売可否の別途確認"],note:"自動検査は目視・教育効果・権利確認・公開許可を代替しない。"},worksheets:cat.sheets,pdfs};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,"release-audit.json"),JSON.stringify(report,null,2)+"\n");
 const quote=x=>'"'+String(x).replaceAll('"','""')+'"';
 const rows=[["ID","教材セット案","題名","児童用＋解答用ページ数","確認用PDF","SHA-256"],...cat.sheets.map(s=>[s.id,s.collection,s.title,2,s.primary,pdfs.find(p=>p.file===s.primary).sha256])];
 fs.writeFileSync(path.join(out,"worksheet-catalogue.csv"),"\uFEFF"+rows.map(r=>r.map(quote).join(",")).join("\r\n")+"\r\n");
 console.log("Release audit PASS: "+report.automatedEvidence.forms+" forms / "+report.automatedEvidence.pdfFiles+" exact PDFs / "+report.automatedEvidence.pdfPages+" A4 pages with text and bounds; manual checks and 3 missing music scenes remain.");
 return report;
}
module.exports={catalogue,validateText,validateBoxes,audit};
if(require.main===module){const [preview,artifacts,out,commit]=process.argv.slice(2);if(!preview||!artifacts||!out)throw Error("Usage: node scripts/release-audit.cjs PREVIEW PDF_ARTIFACT_ROOT OUT [COMMIT]");audit(path.resolve(preview),path.resolve(artifacts),path.resolve(out),commit);}
