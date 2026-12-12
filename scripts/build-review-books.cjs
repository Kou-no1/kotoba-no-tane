"use strict";
// Internal editorial review books only. Requires the same commit's successful release audit.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto"),assert=require("node:assert/strict"),{execFileSync}=require("node:child_process");
const products=require("./review-book-data.cjs"),A=require("./release-audit.cjs");
const digest=p=>crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const safeText=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
function plan(sheets,product){
 const items=sheets.filter(s=>s.collection===product.collection);assert.equal(items.length,product.count);assert.equal(new Set(items.map(s=>s.id)).size,items.length);
 const tocCount=Math.ceil(items.length/20),front=2+tocCount,divider=front+items.length+1;
 return {id:product.id,title:product.title,frontPages:front,divider,studentStart:front+1,answerStart:divider+1,totalPages:front+2*items.length+1,items:items.map((s,i)=>({...s,studentPage:front+1+i,answerPage:divider+1+i}))};
}
function validateAudit(preview,report,expectedCommit){
 const manifest=JSON.parse(fs.readFileSync(path.join(preview,"preview-manifest.json"),"utf8")),cat=A.catalogue(preview);
 assert.equal(report.release,"v0.88-language-play");assert.equal(report.previewOnly,true);assert.equal(report.sourceCommit,manifest.sourceCommit);if(expectedCommit)assert.equal(report.sourceCommit,expectedCommit);
 assert.equal(report.automatedEvidence.pageTextAndBoundsChecked,true);assert.deepEqual(report.worksheets,cat.sheets);assert.equal(report.pdfs.length,cat.pdfs.length);
 const entries=new Map(report.pdfs.map(p=>[p.file,p]));assert.equal(entries.size,cat.pdfs.length);
 for(const p of cat.pdfs){const r=entries.get(p.file);assert.ok(r,p.file);assert.deepEqual(r.roles,p.roles);assert.equal(r.sheet,p.sheet);assert.equal(r.pages,p.roles.length);assert.match(r.sha256,/^[0-9a-f]{64}$/);}
 return entries;
}
function frontHtml(product,p){
 const esc=safeText,head=(title,kicker)=>'<p class="kicker">'+esc(kicker)+'</p><h1>'+esc(title)+'</h1>',note='<p class="review">開発校閲用・販売未承認 ｜ ことばのたね</p>',page=(inner)=>'<section class="sheet">'+inner+note+'</section>';
 const cover=page('<div class="cover">'+head(product.title,"MANABITANE / KOTOBA WORKBOOK")+'<div class="band">'+esc(product.subtitle)+'</div><p class="count">'+product.count+'種類・児童用と解答用</p><p class="lead">'+esc(product.lead)+'</p><div class="stamp">v0.88　校閲用サンプル冊子</div><p>家庭・学校での学習支援を想定した内部確認版。配布・販売の許可を意味しません。</p></div>');
 const guide=page(head("使い方・指導ガイド",product.title)+'<p>'+esc(product.lead)+'</p>'+product.guide.map(([title,desc])=>'<h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p>').join("")+'<h2>印刷と取り扱い</h2><p>児童用だけを印刷する場合は目次の児童用ページ範囲を指定します。A4・倍率100％・両面印刷は任意。自由回答は採点しません。</p>'+product.notes.map(s=>'<p class="note">'+esc(s)+'</p>').join(""));
 const toc=[];for(let i=0;i<p.items.length;i+=20){const rows=p.items.slice(i,i+20).map((s,j)=>'<tr><td>'+String(i+j+1).padStart(2,"0")+'</td><td>'+esc(s.title)+'</td><td>'+s.studentPage+'</td><td>'+s.answerPage+'</td></tr>').join("");toc.push(page(head("目次 "+(i/20+1)+" / "+(p.frontPages-2),product.title)+'<p>児童用：'+p.studentStart+'〜'+(p.divider-1)+'ページ　解答用：'+p.answerStart+'〜'+p.totalPages+'ページ</p><table><thead><tr><th>No.</th><th>教材</th><th>児童用</th><th>解答用</th></tr></thead><tbody>'+rows+'</tbody></table><p class="note">ページ番号はPDFビューアーの通し番号です。</p>'));}
 const divider=page('<div class="cover">'+head("解答・指導編",product.title)+'<p class="lead">児童用とは別に、必要な解答ページだけ印刷できます。</p><p>記号と本文の手がかりを照合し、自由な感想・例文・理由は一つの正答に決めないでください。</p><p class="count">解答 '+p.items.length+'ページ</p></div>');
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>@page{size:A4 portrait;margin:16mm}*{box-sizing:border-box}body{margin:0;font-family:"Noto Sans CJK JP","Noto Sans JP",sans-serif;color:#23374a;font-size:11.5pt;line-height:1.5}.sheet{height:264mm;position:relative;padding:0 0 15mm;break-after:page;overflow:visible}.sheet:last-child{break-after:auto}h1{font-size:25pt;line-height:1.35;margin:3mm 0 5mm;color:'+product.accent+'}h2{font-size:14pt;margin:4mm 0 1.5mm;color:'+product.accent+'}p{margin:2mm 0}.kicker{font-size:10pt;letter-spacing:.05em;font-weight:700;color:#566977;border-bottom:2px solid '+product.accent+';padding-bottom:3mm}.cover{padding-top:35mm}.band{padding:5mm 4mm;background:'+product.accent+';color:white;font-size:16pt;font-weight:700;print-color-adjust:exact}.count{font-size:16pt;font-weight:700;margin-top:9mm}.lead{font-size:15pt;line-height:1.8;margin:5mm 0}.stamp{border:1.5px solid '+product.accent+';padding:4mm;margin:14mm 0 3mm;color:'+product.accent+';font-weight:700}.review{position:absolute;bottom:0;left:0;right:0;border-top:1px solid #a4b7bf;padding-top:2mm;font-size:9pt;color:#526878}.note{font-size:10pt;color:#43596a}table{width:100%;border-collapse:collapse;table-layout:fixed;margin:4mm 0}th,td{border-bottom:1px solid #b9c8ce;padding:2mm 1.5mm;text-align:left;font-size:10.5pt;line-height:1.3;overflow-wrap:anywhere}th{background:#e9f0f3;color:#23374a;font-weight:700}th:nth-child(1),td:nth-child(1){width:12mm}th:nth-child(n+3),td:nth-child(n+3){width:20mm;text-align:right}</style></head><body>'+cover+guide+toc.join("")+divider+'</body></html>';
}
function pageCount(file,expected){const info=execFileSync("pdfinfo",[file],{encoding:"utf8"});assert.match(info,new RegExp("^Pages:\\s+"+expected+"\\s*$","m"),file);assert.match(info,/^Page size:.*\(A4\)/m,file);}
async function build(preview,source,out,commit){
 const auditFile=path.join(source,"release-audit/release-audit.json"),report=JSON.parse(fs.readFileSync(auditFile,"utf8")),entries=validateAudit(preview,report,commit);
 if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error("Output must be new or empty");fs.mkdirSync(out,{recursive:true});
 const work=fs.mkdtempSync(path.join(os.tmpdir(),"kotoba-book-")),browser=await require("playwright").chromium.launch(),results=[];
 try{
  const page=await browser.newPage();
  for(const product of products){const p=plan(report.worksheets,product),dir=path.join(work,product.id);fs.mkdirSync(dir);const student=[],answer=[];
   for(const [i,s] of p.items.entries()){const sourcePath=path.join(source,s.primary),entry=entries.get(s.primary);assert.equal(entry.pages,2);assert.equal(digest(sourcePath),entry.sha256,"source PDF changed: "+s.primary);const prefix=path.join(dir,"source-"+String(i).padStart(2,"0")+"-%d.pdf");execFileSync("pdfseparate",[sourcePath,prefix]);student.push(prefix.replace("%d","1"));answer.push(prefix.replace("%d","2"));}
   const front=path.join(dir,"front.pdf"),html=frontHtml(product,p);await page.setContent(html);await page.evaluate(()=>document.fonts.ready);await page.pdf({path:front,preferCSSPageSize:true,printBackground:true});pageCount(front,p.frontPages+1);
   execFileSync("pdfseparate",[front,path.join(dir,"front-%d.pdf")]);const prefix=Array.from({length:p.frontPages},(_,i)=>path.join(dir,"front-"+(i+1)+".pdf")),divider=path.join(dir,"front-"+(p.frontPages+1)+".pdf");
   const file=path.join(out,product.id+"-review-only.pdf");execFileSync("pdfunite",[...prefix,...student,divider,...answer,file]);pageCount(file,p.totalPages);
   const text=execFileSync("pdftotext",["-layout","-enc","UTF-8",file,"-"],{encoding:"utf8",maxBuffer:12*1024*1024}).split("\f").map(s=>s.normalize("NFKC").replace(/\s+/gu,""));assert.ok(text[0].includes("販売未承認"));assert.ok(text[p.divider-1].includes("解答・指導編"));
   for(const item of p.items){assert.ok(text[item.studentPage-1]?.includes("児童用"),item.id+" student order");assert.ok(text[item.answerPage-1]?.includes("大人・先生用"),item.id+" answer order");}
   // Render the cover, guide, TOC and both section boundaries for human review.
   for(const n of [...Array.from({length:p.frontPages},(_,i)=>i+1),p.studentStart,p.divider,p.answerStart,p.totalPages])execFileSync("pdftoppm",["-f",String(n),"-l",String(n),"-r","100","-png","-singlefile",file,path.join(out,product.id+"-page-"+n)]);
   const result={id:product.id,title:product.title,reviewOnly:true,pages:p.totalPages,studentPages:[p.studentStart,p.divider-1],answerPages:[p.answerStart,p.totalPages],file:path.basename(file),sha256:digest(file),sourceSheets:p.items.map(s=>({id:s.id,studentPage:s.studentPage,answerPage:s.answerPage,sha256:entries.get(s.primary).sha256}))};
   results.push(result);console.log("Review book PASS: "+product.id+" / "+p.totalPages+" pages, source hashes, student/answer order and review renders");
  }
  await page.close();fs.writeFileSync(path.join(out,"review-book-manifest.json"),JSON.stringify({sourceCommit:report.sourceCommit,reviewOnly:true,sourceAuditSha256:digest(auditFile),books:results,manualReview:"required; not approved for publication or sale"},null,2)+"\n");
 }finally{await browser.close();fs.rmSync(work,{recursive:true,force:true});}
 return results;
}
module.exports={plan,frontHtml,validateAudit,build};
if(require.main===module){const [p,s,o,c]=process.argv.slice(2);if(!p||!s||!o)throw Error("Usage: build-review-books.cjs PREVIEW PDF_ROOT OUT [COMMIT]");build(path.resolve(p),path.resolve(s),path.resolve(o),c).catch(e=>{console.error(e);process.exitCode=1;});}
