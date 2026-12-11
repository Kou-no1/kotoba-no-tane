"use strict";
// Educator review inventory: structural checks do not certify semantic suitability.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),C=require("../kanji-contrast-core.js"),V=require("../kanji-contrast-visuals.js"),raw=require("../kanji-contrast-data.js");
const ctx=vm.runInNewContext(fs.readFileSync(path.join(root,"kotoba-core.js"),"utf8")+"\n({builtins,gradeOf})");
const normalize=s=>s.normalize("NFKC").replace(/[\s、。！？!?]/g,"");
function inventory(){
 const groups=C.prepare(raw,ctx.builtins,ctx.gradeOf),visuals=V.validate(groups,ctx.gradeOf),ids=new Set(),prompts=new Set(),rows=[];
 for(const g of groups){
  for(const e of g.entries){
   const visual=V.get(g.id,e.word);
   assert.ok(visual,"missing diagram "+g.id+"/"+e.word);
   for(const [variant,template,reason] of [["initial",e.template,e.reason],["alternate",e.alternateTemplate,e.alternateReason]]){
    const id="B48-CONTEXT-"+g.id+"-"+Array.from(e.word).map(k=>k.codePointAt(0).toString(16)).join("-")+"-"+variant;
    const prompt=template.replace("{}","（　　）"),key=normalize(prompt);
    assert.ok(!ids.has(id),"duplicate id "+id);ids.add(id);
    assert.ok(!prompts.has(key),"duplicate context "+id);prompts.add(key);
    const distractors=g.entries.filter(x=>x.id!==e.id).map(x=>({word:x.word,completed:template.replace("{}",x.word)}));
    const full=template.replace("{}",e.word);
    const fields={id,grade:g.grade,reading:g.reading,group:g.id,variant,word:e.word,prompt,full,meaning:e.cue,reason,choices:g.entries.map(x=>x.word),distractors,guidance:g.guidance,prerequisite:g.prerequisite,diagram:visual.caption};
    const fingerprint=crypto.createHash("sha256").update(JSON.stringify(fields)).digest("hex");
    rows.push({...fields,fingerprint,reviewStatus:"要教員確認",reviewDecision:"",reviewComment:""});
   }
  }
 }
 assert.equal(rows.length,104);assert.equal(visuals.words,52);
 return rows.sort((a,b)=>a.grade-b.grade||a.group.localeCompare(b.group)||a.word.localeCompare(b.word,"ja")||a.variant.localeCompare(b.variant));
}
const csv=v=>'"'+String(v??"").replaceAll('"','""')+'"';
function write(dir){
 const rows=inventory();fs.mkdirSync(dir,{recursive:true});
 const columns=["id","grade","reading","group","variant","word","prompt","full","meaning","reason","choices","distractors","guidance","prerequisite","diagram","fingerprint","reviewStatus","reviewDecision","reviewComment"];
 const value=(r,k)=>k==="distractors"?r[k].map(d=>d.word+"："+d.completed).join(" / "):Array.isArray(r[k])?r[k].join(" / "):r[k];
 fs.writeFileSync(path.join(dir,"contrast-review.csv"),"\uFEFF"+[columns.map(csv).join(","),...rows.map(r=>columns.map(k=>csv(value(r,k))).join(","))].join("\r\n")+"\r\n");
 fs.writeFileSync(path.join(dir,"contrast-review.json"),JSON.stringify({schemaVersion:1,reviewStatus:"要教員確認",contexts:rows.length,rows},null,2)+"\n");
 fs.writeFileSync(path.join(dir,"README.txt"),"教材の教員確認用一覧（児童配布用ではありません）\n104場面。誤答候補を入れた完成文も併記します。reviewDecision は「承認」「要修正」「保留」のいずれか、reviewComment は理由を記入してください。fingerprintが変わった場面は再確認してください。構造検査は教育的な正しさや学習時期を保証しません。児童の情報を入力しないでください。\n");
 console.log("104 contrast review contexts; structural check passed; educator review pending.");
 return rows;
}
if(require.main===module)write(path.resolve(process.argv[2]||"artifacts/contrast-review"));
module.exports={inventory,write};
