"use strict";
// Read-only educational content audit. Run from any working directory.
// Usage: node scripts/content-audit.cjs [--out DIR] [--strict] [--self-test]
// No source data, learner records, or app files are modified.
const fs=require("node:fs"), path=require("node:path"), vm=require("node:vm");

function audit({E,words,grades,gradeOf}) {
 const issues=[], seenIds=new Set(), seenPairs=new Set(), byGrade=[], coverage=[];
 const add=(level,code,fields={})=>issues.push({level,code,...fields});
 const identity=w=>({id:w.id??"",word:w.w??"",reading:w.r??""});
 for(const raw of words){
  const w=E.normalizeWord(raw);
  if(!w){add("error","INVALID_WORD",identity(raw));continue;}
  const key=JSON.stringify([w.w,w.r]);
  if(seenPairs.has(key))add("error","DUPLICATE_WORD_READING",identity(raw));
  seenPairs.add(key);
  if(!raw.id||raw.id!==w.id)add("error","INVALID_ID",identity(raw));
  if(raw.id&&seenIds.has(raw.id))add("error","DUPLICATE_ID",identity(raw));
  if(raw.id)seenIds.add(raw.id);
  if(!w.m)add("review","MISSING_MEANING",identity(raw));
  if(raw.sentence&&!w.sentence)add("error","INVALID_SENTENCE",identity(raw));
  if(!raw.sentence)add("review","NO_SENTENCE",identity(raw));
  if(w.sentence){
   const context=w.sentence.template.replace("{}", "");
   if(gradeOf(context)>Math.max(1,gradeOf(w.w)))add("review","CONTEXT_HIGHER_GRADE",{...identity(raw),wordGrade:gradeOf(w.w),contextGrade:gradeOf(context),template:w.sentence.template});
   const repeated=[...new Set(Array.from(w.w).filter(k=>/\p{Script=Han}/u.test(k)&&k!=="々"&&context.includes(k)))];
   if(repeated.length)add("review","CONTEXT_REPEATED_KANJI",{...identity(raw),wordGrade:gradeOf(w.w),contextGrade:gradeOf(context),template:w.sentence.template,repeated:repeated.join("")});
  }
 }
 const formats=["read","write","target","sentence"];
 for(let g=1;g<=grades.length;g++){
  const targets=Array.from(grades[g-1]);
  const rows=new Map(targets.map(k=>[k,{grade:g,kanji:k}]));
  const stats={grade:g,kanji:targets.length,formats:{}};
  for(const format of formats){
   const cfg={grades:[g],scope:"exact",knownOnly:true,subject:"all",length:"any",format,count:50};
   const cov=E.coverage(cfg,words,targets);
   for(const item of cov){
    rows.get(item.kanji)[format]=item.count;
    if(item.count===0)add("error","NO_CANDIDATE",{grade:g,format,kanji:item.kanji});
    else if(item.count===1)add("review","SINGLE_CANDIDATE",{grade:g,format,kanji:item.kanji});
   }
   const modes=format==="target"||format==="sentence"?["manual","random"]:["manual"];
   const counts={covered:cov.filter(x=>x.count>0).length,single:cov.filter(x=>x.count===1).length,zero:cov.filter(x=>x.count===0).length};
   for(const mode of modes){
    const qs=E.candidates({...cfg,kanjiMode:mode},words,targets);
    counts[mode+"Candidates"]=qs.length;
    const groups=new Map();
    for(const q of qs){
     const context=q.context??"";
     if(format!=="read"&&format!=="sentence"&&!context.replace(/[○\s\p{P}\p{S}]/gu,"")){
      add("review","EMPTY_MASKED_CLUE",{grade:g,format,mode,...identity(q.word),prompt:q.prompt,answer:q.answer,context});
     }
     if(format!=="read"){
      const visible=format==="sentence"?q.prompt:context;
      const leaked=[...new Set(Array.from(q.answer).filter(k=>/\p{Script=Han}/u.test(k)&&k!=="々"&&visible.includes(k)))];
      if(leaked.length)add("error","ANSWER_LEAK",{grade:g,format,mode,...identity(q.word),prompt:q.prompt,answer:q.answer,context,leaked:leaked.join("")});
     }
     const signature=JSON.stringify([q.prompt,context,q.cells??0,q.runs??null]);
     if(!groups.has(signature))groups.set(signature,new Map());
     const answers=groups.get(signature);
     if(!answers.has(q.answer))answers.set(q.answer,[]);
     answers.get(q.answer).push(q.word.id);
    }
    for(const [signature,answers] of groups)if(answers.size>1){
     const [prompt,context,cells]=JSON.parse(signature);
     add("review","AMBIGUOUS_VISIBLE_QUESTION",{grade:g,format,mode,prompt,context,cells,answers:[...answers.keys()].sort(),wordIds:[...answers.values()].flat().sort()});
    }
   }
   stats.formats[format]=counts;
  }
  coverage.push(...rows.values());
  byGrade.push(stats);
 }
 const counts={error:issues.filter(x=>x.level==="error").length,review:issues.filter(x=>x.level==="review").length};
 const byCode={};for(const item of issues)byCode[item.code]=(byCode[item.code]??0)+1;
 return {schemaVersion:2,scope:"教育漢字・内蔵語彙のみ（外部辞書・保存済み教材は対象外）",wordCount:words.length,sentenceCount:words.filter(w=>!!w.sentence).length,kanjiCount:coverage.length,counts,byCode,byGrade,coverage,issues};
}

function inventory({words,gradeOf},report) {
 const issues=new Map();
 for(const issue of report.issues){
  const ids=issue.id?[issue.id]:issue.wordIds??[];
  for(const id of ids){if(!issues.has(id))issues.set(id,new Set());issues.get(id).add(issue.code);}
 }
 return words.map(w=>{
  const grade=gradeOf(w.w),codes=[...(issues.get(w.id)??[])].sort();
  return {id:w.id,word:w.w,reading:w.r,meaning:w.m,subject:w.subject,grade,parts:w.sentence?.mode==="whole"?"語全体（分割なし）":w.sentence?.parts.join(" / ")??"",template:w.sentence?.template??"",contextGrade:w.sentence?gradeOf(w.sentence.template.replace("{}","")):"",reviewCodes:codes.join(" / "),status:!w.sentence?"文章形式なし・読み分割要検討":"内容校閲対象"};
 });
}

function csvCell(value) {
 let s=String(value??"");
 // Avoid spreadsheet formula interpretation; the apostrophe is only added to text values.
 if(typeof value==="string"&&/^[\t\r\n ]*[=+\-@]/u.test(s))s="'"+s;
 return '"'+s.replace(/"/g,'""')+'"';
}

function selfTest(assert) {
 const grades=["海岸"],words=[{id:"a",w:"海",r:"うみ",m:"海"},{id:"b",w:"岸",r:"きし",m:"岸"},{id:"c",w:"海",r:"かい",m:"海"},{id:"d",w:"海",r:"うみ",m:"海",sentence:{template:"{}をみる。"}}];
 const E={
  normalizeWord:w=>({...w,sentence:undefined}),
  coverage:(_cfg,_words,targets)=>targets.map((k,i)=>({kanji:k,count:i?0:1})),
  candidates:(cfg)=>cfg.format==="read"?[
   {word:words[0],prompt:"海",context:"同じ",answer:"うみ",cells:0},
   {word:words[2],prompt:"海",context:"同じ",answer:"かい",cells:0}
  ]:cfg.format==="write"?[{word:words[0],prompt:"うみ",context:"○",answer:"海",cells:1}]:[]
 };
 const report=audit({E,words,grades,gradeOf:()=>1});
 assert.equal(report.kanjiCount,2);
 assert.equal(report.wordCount,4);
 assert.equal(report.byCode.DUPLICATE_WORD_READING,1);
 assert.equal(report.byCode.INVALID_SENTENCE,1);
 assert.equal(report.byCode.NO_CANDIDATE,4);
 assert.equal(report.byCode.SINGLE_CANDIDATE,4);
 assert.equal(report.byCode.AMBIGUOUS_VISIBLE_QUESTION,1);
 assert.equal(report.byCode.EMPTY_MASKED_CLUE,1);
 assert.equal(csvCell('a"b'),'"a""b"');
 assert.equal(csvCell("=1+1"),`"'=1+1"`);
 const repeatedWord={id:"x",w:"海岸",r:"かいがん",m:"海の近く",sentence:{parts:["かい","がん"],template:"海の近くの{}を歩く。"}};
 const repeatedReport=audit({E:{normalizeWord:w=>w,coverage:()=>[],candidates:()=>[]},words:[repeatedWord],grades:[],gradeOf:()=>3});
 assert.equal(repeatedReport.byCode.CONTEXT_REPEATED_KANJI,1);
 assert.equal(repeatedReport.issues[0].repeated,"海");
 assert.equal(inventory({words:[repeatedWord],gradeOf:()=>3},repeatedReport)[0].reviewCodes,"CONTEXT_REPEATED_KANJI");
}

if(require.main===module){
 const args=process.argv.slice(2);
 if(args.includes("--self-test")){
  selfTest(require("node:assert/strict"));
  console.log("Content audit self-test passed");
 }else{
  const index=args.indexOf("--out");
  if(index>=0&&(!args[index+1]||args[index+1].startsWith("--")))throw new Error("--out requires a directory");
  const root=path.resolve(__dirname,"..");
  const source=name=>fs.readFileSync(path.join(root,name),"utf8");
  const input=vm.runInNewContext(source("kotoba-core.js")+"\n"+source("test-engine.js")+"\n({E:TestEngine,words:builtins,grades:GRADES,gradeOf})",{}, {timeout:10000});
  const report=audit(input);
  console.log(JSON.stringify({wordCount:report.wordCount,sentenceCount:report.sentenceCount,kanjiCount:report.kanjiCount,counts:report.counts,byCode:report.byCode,byGrade:report.byGrade},null,2));
  if(index>=0){
   const out=path.resolve(args[index+1]);
   fs.mkdirSync(out,{recursive:true});
   fs.writeFileSync(path.join(out,"content-audit.json"),JSON.stringify(report,null,2)+"\n");
   const columns=["grade","kanji","read","write","target","sentence"];
   fs.writeFileSync(path.join(out,"kanji-coverage.csv"),"\uFEFF"+[columns.map(csvCell).join(","),...report.coverage.map(row=>columns.map(c=>csvCell(row[c])).join(","))].join("\r\n")+"\r\n");
   const reviewColumns=["level","code","grade","format","mode","kanji","id","word","reading","prompt","context","answer","answers","template","wordGrade","contextGrade","wordIds","leaked","repeated"];
   fs.writeFileSync(path.join(out,"content-review.csv"),"\uFEFF"+[reviewColumns.map(csvCell).join(","),...report.issues.map(row=>reviewColumns.map(c=>csvCell(Array.isArray(row[c])?row[c].join(" / "):row[c])).join(","))].join("\r\n")+"\r\n");
   const inventoryColumns=["id","word","reading","meaning","subject","grade","parts","template","contextGrade","reviewCodes","status"];
   fs.writeFileSync(path.join(out,"content-inventory.csv"),"\uFEFF"+[inventoryColumns.map(csvCell).join(","),...inventory(input,report).map(row=>inventoryColumns.map(c=>csvCell(row[c])).join(","))].join("\r\n")+"\r\n");
  }
  if(args.includes("--strict")&&report.counts.error)process.exitCode=1;
 }
}
module.exports={audit,inventory,csvCell,selfTest};
