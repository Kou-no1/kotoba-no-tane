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
 assert.equal(report.release,"v0.90-language-play");assert.equal(report.previewOnly,true);assert.equal(report.sourceCommit,manifest.sourceCommit);if(expectedCommit)assert.equal(report.sourceCommit,expectedCommit);
 assert.equal(report.automatedEvidence.pageTextAndBoundsChecked,true);assert.deepEqual(report.worksheets,cat.sheets);assert.equal(report.pdfs.length,cat.pdfs.length);
 const entries=new Map(report.pdfs.map(p=>[p.file,p]));assert.equal(entries.size,cat.pdfs.length);
 for(const p of cat.pdfs){const r=entries.get(p.file);assert.ok(r,p.file);assert.deepEqual(r.roles,p.roles);assert.equal(r.sheet,p.sheet);assert.equal(r.pages,p.roles.length);assert.match(r.sha256,/^[0-9a-f]{64}$/);}
 return entries;
}
function frontHtml(product,p){
 const esc=safeText,head=(title,kicker)=>'<p class="kicker">'+esc(kicker)+'</p><h1>'+esc(title)+'</h1>',note='<p class="review">開発校閲用・販売未承認 ｜ ことばのたね</p>',page=(inner)=>'<section class="sheet"><div class="sheet-content">'+inner+'</div>'+note+'</section>';
 const cover=page('<div class="cover"><div class="series"><span>まなびたね / ことばのたね</span><strong>WORKBOOK '+esc(product.number)+'</strong></div>'+head(product.title,"MANABITANE / KOTOBA WORKBOOK")+'<div class="band">'+esc(product.subtitle)+'</div><div class="cover-example"><p>'+esc(product.exampleTitle)+'</p><div class="example-words">'+product.example.map(x=>'<span>'+esc(x)+'</span>').join("")+'</div></div><div class="cover-stats"><div><strong>'+product.count+'</strong><span>教材の種類</span></div><div><strong>'+p.totalPages+'</strong><span>冊子ページ数</span></div><div><strong>A4</strong><span>児童用・解答用</span></div></div><p class="lead">'+esc(product.lead)+'</p><div class="stamp">v0.90　開発校閲用・販売未承認</div><p class="note">家庭・学校での学習支援を想定した内部確認版。配布・販売の許可を意味しません。</p></div>');
 const guide=page(head("使い方・指導ガイド",product.title)+'<p>'+esc(product.lead)+'</p><div class="guide-steps">'+product.guide.map(([title,desc])=>'<section class="guide-step"><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p></section>').join("")+'</div><div class="guide-tip"><h2>声かけの ヒント</h2><p>'+esc(product.coaching)+'</p></div><h2>印刷と取り扱い</h2><p>児童用だけを印刷する場合は目次の児童用ページ範囲を指定します。A4・倍率100％。自由回答は採点しません。</p>'+product.notes.map(s=>'<p class="note">'+esc(s)+'</p>').join(""));
 const toc=[];for(let i=0;i<p.items.length;i+=20){const rows=p.items.slice(i,i+20).map((s,j)=>'<tr><td>'+String(i+j+1).padStart(2,"0")+'</td><td>'+esc(s.title)+'</td><td>'+s.studentPage+'</td><td>'+s.answerPage+'</td></tr>').join("");toc.push(page(head("目次 "+(i/20+1)+" / "+(p.frontPages-2),product.title)+'<p>児童用：'+p.studentStart+'〜'+(p.divider-1)+'ページ　解答用：'+p.answerStart+'〜'+p.totalPages+'ページ</p><table><thead><tr><th>No.</th><th>教材</th><th>児童用</th><th>解答用</th></tr></thead><tbody>'+rows+'</tbody></table><p class="note">ページ番号はPDFビューアーの通し番号です。</p>'));}
 const divider=page('<div class="cover">'+head("解答・指導編",product.title)+'<p class="lead">児童用とは別に、必要な解答ページだけ印刷できます。</p><p>記号と本文の手がかりを照合し、自由な感想・例文・理由は一つの正答に決めないでください。</p><p class="count">解答 '+p.items.length+'ページ</p></div>');
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>@page{size:A4 portrait;margin:16mm}*{box-sizing:border-box}body{margin:0;font-family:"Noto Sans CJK JP","Noto Sans JP",sans-serif;color:#23374a;font-size:11.5pt;line-height:1.5}.sheet{height:258mm;display:flex;flex-direction:column;overflow:visible}.sheet-content{flex:0 0 auto;min-width:0}.review{flex:0 0 auto}.sheet:last-child{break-after:auto}h1{font-size:25pt;line-height:1.35;margin:3mm 0 5mm;color:'+product.accent+'}h2{font-size:14pt;margin:4mm 0 1.5mm;color:'+product.accent+'}p{margin:2mm 0}.kicker{font-size:10pt;letter-spacing:.05em;font-weight:700;color:#566977;border-bottom:2px solid '+product.accent+';padding-bottom:3mm}.cover{padding-top:4mm}.series{display:flex;justify-content:space-between;align-items:center;gap:4mm;border-bottom:1px solid #b6c7ce;padding:2mm 0 4mm;margin-bottom:8mm;font-size:10pt;font-weight:700;color:#43596a}.series strong{font-size:12pt;color:'+product.accent+'}.cover h1{font-size:30pt;line-height:1.22;margin:4mm 0 6mm}.cover-example{background:#f4f7f8;border:1px solid #bac9ce;border-radius:3mm;padding:4mm;margin:8mm 0 5mm}.cover-example p{font-size:11pt;font-weight:700;color:#43596a}.example-words{display:flex;gap:3mm}.example-words span{flex:1;min-width:0;border:1px solid #aabfc6;border-radius:2mm;background:white;padding:4mm 2mm;text-align:center;font-size:16pt;font-weight:700;overflow-wrap:anywhere;color:'+product.accent+'}.cover-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3mm;margin:6mm 0}.cover-stats div{border-top:2px solid '+product.accent+';padding:3mm 0;min-width:0}.cover-stats strong{display:block;font-size:21pt;line-height:1.25;color:'+product.accent+'}.cover-stats span{font-size:10pt}.guide-step{border-left:2px solid '+product.accent+';padding:1mm 3mm;margin:2mm 0}.guide-step h2{margin:0 0 1mm}.guide-step p{margin:0;font-size:11pt}.guide-tip{background:#eef3f4;border-radius:2mm;padding:2mm 3mm;margin:3mm 0}.guide-tip h2{margin:0 0 1mm;font-size:12pt}.guide-tip p{margin:0;font-size:11pt}.band{padding:5mm 4mm;background:'+product.accent+';color:white;font-size:16pt;font-weight:700;print-color-adjust:exact}.count{font-size:16pt;font-weight:700;margin-top:9mm}.lead{font-size:13pt;line-height:1.65;margin:4mm 0}.stamp{border:1.5px solid '+product.accent+';padding:3mm;margin:7mm 0 2mm;color:'+product.accent+';font-weight:700}.review{margin: auto 0 0;border-top:1px solid #a4b7bf;padding-top:2mm;font-size:9pt;color:#526878}.note{font-size:10pt;color:#43596a}table{width:100%;border-collapse:collapse;table-layout:fixed;margin:4mm 0}th,td{border-bottom:1px solid #b9c8ce;padding:1.55mm 1.5mm;text-align:left;font-size:10.5pt;line-height:1.3;overflow-wrap:anywhere}th{background:#e9f0f3;color:#23374a;font-weight:700}th:nth-child(1),td:nth-child(1){width:12mm}th:nth-child(n+3),td:nth-child(n+3){width:20mm;text-align:right}</style></head><body>'+cover+guide+toc.join("")+divider+'</body></html>';
}
function pageCount(file,expected){const info=execFileSync("pdfinfo",[file],{encoding:"utf8"});assert.match(info,new RegExp("^Pages:\\s+"+expected+"\\s*$","m"),file+" expected "+expected+" pages; "+(info.match(/^Pages:.*$/m)||[])[0]);assert.match(info,/^Page size:.*\(A4\)/m,file);}
const compactText=s=>s.normalize("NFKC").replace(/\s+/gu,"");
function textPages(file){return execFileSync("pdftotext",["-layout","-enc","UTF-8",file,"-"],{encoding:"utf8",maxBuffer:12*1024*1024}).split("\f").map(compactText).filter(Boolean);}
async function renderFronts(page,product,p,dir){
 await page.setViewportSize({width:672,height:1000});await page.emulateMedia({media:"print"});
 await page.setContent(frontHtml(product,p));await page.evaluate(()=>document.fonts.ready);
 const parts=await page.evaluate(()=>({head:document.head.innerHTML,sections:[...document.querySelectorAll(".sheet")].map(e=>e.outerHTML)}));
 assert.equal(parts.sections.length,p.frontPages+1);const files=[];
 for(const [i,section] of parts.sections.entries()){
  // A single logical sheet per print call avoids cumulative rounding and page fragmentation.
  await page.setContent('<!doctype html><html lang="ja"><head>'+parts.head+'</head><body>'+section+'</body></html>');await page.evaluate(()=>document.fonts.ready);
  const layout=await page.evaluate(()=>{const s=document.querySelector(".sheet"),c=s.querySelector(".sheet-content"),f=s.querySelector(".review"),sr=s.getBoundingClientRect(),cr=c.getBoundingClientRect(),fr=f.getBoundingClientRect();return {overflowX:Math.max(s.scrollWidth-s.clientWidth,c.scrollWidth-c.clientWidth),overflowY:s.scrollHeight-s.clientHeight,footerGap:fr.top-cr.bottom,footerBottom:fr.bottom-sr.bottom};});
  assert.ok(layout.overflowX<=1&&layout.overflowY<=1&&layout.footerGap>=4&&layout.footerBottom<=1,product.id+" front page "+(i+1)+" does not fit: "+JSON.stringify(layout));
  const file=path.join(dir,"front-"+(i+1)+".pdf");await page.pdf({path:file,preferCSSPageSize:true,printBackground:true});pageCount(file,1);
  const text=textPages(file);assert.equal(text.length,1);assert.ok(text[0].includes("販売未承認"),file+" review marker");A.validateBoxes(execFileSync("pdftotext",["-bbox",file,"-"],{encoding:"utf8"}),1,file);
  files.push(file);
 }
 return files;
}
async function checkFronts(root,out){
 const cat=A.catalogue(root),browser=await require("playwright").chromium.launch();fs.mkdirSync(out,{recursive:true});
 try{const page=await browser.newPage();let n=0;for(const product of products){const dir=path.join(out,product.id);fs.mkdirSync(dir,{recursive:true});const p=plan(cat.sheets,product);const fronts=await renderFronts(page,product,p,dir);for(const file of fronts){execFileSync("pdftoppm",["-r","100","-png","-singlefile",file,file.replace(/\.pdf$/,"")]);n++;}}assert.equal(n,15);console.log("Review front pages PASS: "+n+" single-page A4 fronts, footer clearance, text bounds and renders");}
 finally{await browser.close();}
}
async function build(preview,source,out,commit){
 const auditFile=path.join(source,"release-audit/release-audit.json"),report=JSON.parse(fs.readFileSync(auditFile,"utf8")),entries=validateAudit(preview,report,commit);
 if(fs.existsSync(out)&&fs.readdirSync(out).length)throw Error("Output must be new or empty");fs.mkdirSync(out,{recursive:true});
 const work=fs.mkdtempSync(path.join(os.tmpdir(),"kotoba-book-")),browser=await require("playwright").chromium.launch(),results=[];
 try{
  const page=await browser.newPage();
  for(const product of products){const p=plan(report.worksheets,product),dir=path.join(work,product.id);fs.mkdirSync(dir);const student=[],answer=[],sourceTexts=[];
   for(const [i,s] of p.items.entries()){const sourcePath=path.join(source,s.primary),entry=entries.get(s.primary);assert.equal(entry.pages,2);assert.equal(digest(sourcePath),entry.sha256,"source PDF changed: "+s.primary);const original=textPages(sourcePath);assert.equal(original.length,2,s.primary);sourceTexts.push(original);const prefix=path.join(dir,"source-"+String(i).padStart(2,"0")+"-%d.pdf");execFileSync("pdfseparate",[sourcePath,prefix]);student.push(prefix.replace("%d","1"));answer.push(prefix.replace("%d","2"));}
   const fronts=await renderFronts(page,product,p,dir),prefix=fronts.slice(0,p.frontPages),divider=fronts.at(-1);
   const file=path.join(out,product.id+"-review-only.pdf");execFileSync("pdfunite",[...prefix,...student,divider,...answer,file]);pageCount(file,p.totalPages);
   const text=textPages(file);assert.equal(text.length,p.totalPages);assert.ok(text[0].includes("販売未承認"));assert.ok(text[p.divider-1].includes("解答・指導編"));
   for(const [i,item] of p.items.entries()){assert.ok(text[item.studentPage-1].includes("児童用"),item.id+" student order");assert.ok(text[item.answerPage-1].includes("大人・先生用"),item.id+" answer order");assert.equal(text[item.studentPage-1],sourceTexts[i][0],item.id+" student content changed");assert.equal(text[item.answerPage-1],sourceTexts[i][1],item.id+" answer content changed");}
   A.validateBoxes(execFileSync("pdftotext",["-bbox",file,"-"],{encoding:"utf8",maxBuffer:32*1024*1024}),p.totalPages,file);
   // All pages are rendered for visual review, not just selected examples.
   const renderDir=path.join(out,product.id+"-renders");fs.mkdirSync(renderDir);execFileSync("pdftoppm",["-r","90","-png",file,path.join(renderDir,"page")]);
   const renders=fs.readdirSync(renderDir).filter(x=>/^page-\d+\.png$/.test(x)).sort((a,b)=>Number(a.match(/\d+/)[0])-Number(b.match(/\d+/)[0]));assert.equal(renders.length,p.totalPages);for(let i=0;i<renders.length;i++)assert.equal(Number(renders[i].match(/\d+/)[0]),i+1);
   const result={id:product.id,title:product.title,reviewOnly:true,pages:p.totalPages,exactSourceTextChecked:true,renderedPages:renders.map(x=>product.id+"-renders/"+x),studentPages:[p.studentStart,p.divider-1],answerPages:[p.answerStart,p.totalPages],file:path.basename(file),sha256:digest(file),sourceSheets:p.items.map(s=>({id:s.id,studentPage:s.studentPage,answerPage:s.answerPage,sha256:entries.get(s.primary).sha256}))};
   results.push(result);console.log("Review book PASS: "+product.id+" / "+p.totalPages+" pages, source hashes, exact page text and all-page renders");
  }
  await page.close();const gallery='<!doctype html><html lang="ja"><meta charset="utf-8"><title>ことばのたね｜校閲用全ページ</title><style>body{font:16px system-ui,sans-serif;margin:24px;color:#23374a;background:#f1f5f6}h1{font-size:24px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}figure{margin:0;background:white;padding:8px;border:1px solid #c0ccd3}img{width:100%;height:auto}figcaption{font-size:13px}</style><h1>全ページ目視確認・販売未承認</h1><p>各画像を選ぶと拡大できます。確認済みを意味する画面ではありません。</p>'+results.map(b=>'<section><h2>'+safeText(b.title)+'</h2><p><a href="'+b.file+'">PDFを開く</a>　'+b.pages+'ページ</p><div class="grid">'+b.renderedPages.map((f,i)=>'<figure><a href="'+f+'"><img loading="lazy" src="'+f+'" alt="'+safeText(b.title)+' '+(i+1)+'ページ"></a><figcaption>p.'+(i+1)+'</figcaption></figure>').join("")+'</div></section>').join("")+'</html>';fs.writeFileSync(path.join(out,"review-index.html"),gallery);fs.writeFileSync(path.join(out,"review-book-manifest.json"),JSON.stringify({sourceCommit:report.sourceCommit,reviewOnly:true,sourceAuditSha256:digest(auditFile),books:results,manualReview:"required; not approved for publication or sale"},null,2)+"\n");
 }finally{await browser.close();fs.rmSync(work,{recursive:true,force:true});}
 return results;
}
module.exports={plan,frontHtml,validateAudit,build,renderFronts,checkFronts};
if(require.main===module){const [p,s,o,c]=process.argv.slice(2);if(!p||!s||!o)throw Error("Usage: build-review-books.cjs PREVIEW PDF_ROOT OUT [COMMIT] or --front-check PREVIEW OUT");const job=p==="--front-check"?checkFronts(path.resolve(s),path.resolve(o)):build(path.resolve(p),path.resolve(s),path.resolve(o),c);job.catch(e=>{console.error(e);process.exitCode=1;});}
