"use strict";
// Internal trial editions. Publication and sales approval are intentionally not automated.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto"),assert=require("node:assert/strict"),{execFileSync}=require("node:child_process");
const A=require("./release-audit.cjs"),B=require("./build-review-books.cjs"),products=require("./review-book-data.cjs"),samples=require("./trial-data.cjs");
const sha=p=>crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const normalize=s=>s.normalize("NFKC").replace(/\s+/gu,"");
function texts(file){return execFileSync("pdftotext",["-layout","-enc","UTF-8",file,"-"],{encoding:"utf8",maxBuffer:12*1024*1024}).split("\f").map(normalize).filter(Boolean);}
// The reviewed trial answer pages have an unused bottom strip. Test the actual raster,
// not CSS alone: the old root background leaked into this strip in printed PDFs.
function whiteMargin(bytes){
 const header=bytes.subarray(0,128).toString("ascii").match(/^P6\s+(\d+)\s+(\d+)\s+255(?:\r\n|\n|\r| )/);
 if(!header)throw Error("Invalid PPM raster");const w=Number(header[1]),h=Number(header[2]),start=Buffer.byteLength(header[0]);assert.ok(w>0&&h>0&&bytes.length===start+w*h*3);
 let white=0,count=0;for(const y of [.92,.93,.94,.95])for(const x of [.2,.35,.5,.65,.8]){const i=start+(Math.floor(y*h)*w+Math.floor(x*w))*3;count++;if(Math.min(bytes[i],bytes[i+1],bytes[i+2])>=250)white++;}
 return white===count;
}
function plans(sheets){
 const all=new Set(),plans=samples.map(sample=>{
  const base=products.find(p=>p.id===sample.id);assert.ok(base,sample.id);
  assert.equal(sample.ids.length,2);const selected=sample.ids.map(id=>{assert.ok(!all.has(id),"duplicate sample "+id);all.add(id);const s=sheets.find(s=>s.id===id);assert.ok(s,id);assert.equal(s.collection,base.collection);return s;});
  const product={...base,title:base.title+"｜体験版",count:2,lead:sample.intro,notes:[...base.notes,"こちらは本編"+base.count+"種類から選んだ2種類の抜粋です。開発校閲用のため、配布・販売の承認前です。"]};
  const p=B.plan(selected,product);assert.equal(p.totalPages,8);assert.equal(p.studentStart,4);assert.equal(p.answerStart,7);
  return {sample,product,plan:p,fullCount:base.count};
 });
 assert.equal(all.size,6);return plans;
}
function verifyBookSources(preview,source,bookDir,commit){
 const auditFile=path.join(source,"release-audit/release-audit.json"),report=JSON.parse(fs.readFileSync(auditFile,"utf8")),entries=B.validateAudit(preview,report,commit);
 const books=JSON.parse(fs.readFileSync(path.join(bookDir,"review-book-manifest.json"),"utf8"));
 assert.equal(books.sourceCommit,report.sourceCommit);assert.equal(books.reviewOnly,true);assert.equal(books.sourceAuditSha256,sha(auditFile));assert.equal(books.books.length,3);
 for(const p of products){
  const book=books.books.find(b=>b.id===p.id),plan=B.plan(report.worksheets,p);
  assert.ok(book);assert.equal(book.file,p.id+"-review-only.pdf");assert.equal(book.pages,plan.totalPages);assert.equal(book.exactSourceTextChecked,true);
  assert.equal(book.sha256,sha(path.join(bookDir,book.file)));
  assert.deepEqual(book.sourceSheets,plan.items.map(s=>({id:s.id,studentPage:s.studentPage,answerPage:s.answerPage,sha256:entries.get(s.primary).sha256})));
 }
 return {report,entries,books};
}
async function build(preview,source,bookDir,out,commit){
 const {report,entries,books}=verifyBookSources(preview,source,bookDir,commit);
 const items=plans(report.worksheets);
 if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error("Output must be empty");fs.mkdirSync(out,{recursive:true});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"kotoba-trial-")),browser=await require("playwright").chromium.launch(),results=[];
 try{const page=await browser.newPage();for(const {sample,product,plan:p,fullCount} of items){
  const dir=path.join(tmp,product.id);fs.mkdirSync(dir);const front=await B.renderFronts(page,product,p,dir),student=[],answer=[],orig=[];
  const book=books.books.find(b=>b.id===product.id),bookPath=path.join(bookDir,book.file),bookText=texts(bookPath);
  for(const [i,s] of p.items.entries()){
   const sourcePath=path.join(source,s.primary),e=entries.get(s.primary),r=book.sourceSheets.find(x=>x.id===s.id);
   assert.ok(r,s.id);assert.equal(sha(sourcePath),e.sha256);const text=texts(sourcePath);assert.equal(text.length,2);assert.equal(bookText[r.studentPage-1],text[0]);assert.equal(bookText[r.answerPage-1],text[1]);orig.push(text);
   const prefix=path.join(dir,"source-"+i+"-%d.pdf");execFileSync("pdfseparate",[sourcePath,prefix]);student.push(prefix.replace("%d","1"));answer.push(prefix.replace("%d","2"));
  }
  const file=path.join(out,product.id+"-trial-review-only.pdf");execFileSync("pdfunite",[...front.slice(0,p.frontPages),...student,front.at(-1),...answer,file]);
  const info=execFileSync("pdfinfo",[file],{encoding:"utf8"});assert.match(info,/^Pages:\s+8\s*$/m);assert.match(info,/^Page size:.*\(A4\)/m);
  const text=texts(file);assert.equal(text.length,8);assert.ok(text[0].includes("体験版")&&text[0].includes("販売未承認"));assert.ok(text[5].includes("解答・指導編"));
  for(const [i,s] of p.items.entries()){assert.equal(text[s.studentPage-1],orig[i][0],s.id);assert.equal(text[s.answerPage-1],orig[i][1],s.id);}
  A.validateBoxes(execFileSync("pdftotext",["-bbox",file,"-"],{encoding:"utf8"}),8,file);
  for(const n of [7,8]){const ppm=execFileSync("pdftoppm",["-f",String(n),"-l",String(n),"-r","40","-singlefile",file],{maxBuffer:4*1024*1024});assert.ok(whiteMargin(ppm),product.id+" answer page "+n+" blank paper must be white");}
  const dirOut=path.join(out,product.id+"-renders");fs.mkdirSync(dirOut);execFileSync("pdftoppm",["-r","120","-png",file,path.join(dirOut,"page")]);const renders=fs.readdirSync(dirOut).filter(f=>/^page-\d+\.png$/.test(f)).sort();assert.equal(renders.length,8);
  results.push({id:product.id,title:product.title,reviewOnly:true,fullCount,forms:2,pages:8,file:path.basename(file),sha256:sha(file),sourceBookSha256:book.sha256,sourceSheets:p.items.map(s=>({id:s.id,title:s.title,studentPage:s.studentPage,answerPage:s.answerPage,sha256:entries.get(s.primary).sha256})),renders:renders.map(f=>product.id+"-renders/"+f)});
  console.log("Trial sample PASS: "+product.id+" / 2 forms / 8 A4 pages; exact source text and hashes");
 }await page.close();
 const escape=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const gallery='<!doctype html><html lang="ja"><meta charset="utf-8"><title>ことばのたね 体験版校閲</title><style>body{font:16px system-ui,sans-serif;margin:24px;background:#f2f5f6;color:#25394b}section{margin:20px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}figure{margin:0;background:white;border:1px solid #b8c5ca;padding:8px}img{width:100%;height:auto}</style><h1>無料体験版（公開前の校閲用）</h1><p>3冊の体験版。未承認の配布ファイルです。画像を選ぶと拡大できます。</p>'+results.map(r=>'<section><h2>'+escape(r.title)+'</h2><a href="'+r.file+'">PDF（8ページ）</a><div class="grid">'+r.renders.map((f,i)=>'<figure><a href="'+f+'"><img loading="lazy" src="'+f+'" alt="ページ '+(i+1)+'"></a><figcaption>p.'+(i+1)+'</figcaption></figure>').join("")+'</div></section>').join("")+'</html>';
 fs.writeFileSync(path.join(out,"trial-index.html"),gallery);
 fs.writeFileSync(path.join(out,"trial-manifest.json"),JSON.stringify({sourceCommit:report.sourceCommit,reviewOnly:true,forms:6,pages:24,manualReview:"required; no publication or sale approval",samples:results},null,2)+"\n");
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true});}
 return results;
}
module.exports={plans,verifyBookSources,build,whiteMargin};
if(require.main===module){const [p,s,b,o,c]=process.argv.slice(2);if(!p||!s||!b||!o)throw Error("Usage: build-trial-books.cjs PREVIEW PDF_ROOT REVIEW_BOOKS OUT [COMMIT]");build(path.resolve(p),path.resolve(s),path.resolve(b),path.resolve(o),c).catch(e=>{console.error(e);process.exitCode=1;});}
