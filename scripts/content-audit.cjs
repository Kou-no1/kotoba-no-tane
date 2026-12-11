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

// Same-reading groups are review candidates, not automatically distinct meanings or wrong answers.
const contrastNotes={
  "まじる": "交じるは集団に加わる場面、混じるは物が入り交じる場面を代表例とする。意味が重なる文脈では片方だけを不正解としない。",
  "みまもる": "見守ると見まもるは同じ語の表記差。学年配当に合わせて扱う。",
  "せいさく": "製作と制作には重なる用法がある。機械・部品と芸術・映像の代表的な文脈を対比するが、一般に片方だけを誤りと断定しない。政策とは意味が異なる。",
  "じてん": "辞典・字典・事典には収録範囲が重なる場合がある。言葉の意味、文字の情報、事物の説明という代表用途を比較する。",
  "しりょう": "資料は広い意味で、史料は歴史研究に用いる資料。文脈によって両方が成り立つ。飼料とは区別。",
  "はかる": "測る・計る・量るは代表的な測定対象で対比。用法の重なりを認める。",
  "きょうそう": "競走は走る競争の一種。競争が不正解になるとは限らない。",
  "きょうどう": "共同・協同には重なる用法がある。固定的に正誤を決めない。",
  "め": "目・眼は意味が重なる。芽とは異なる。表記の違いと語義の違いを分ける。",
  "まち": "町・街は文脈により両方使用される。",
  "きてん": "起点と基点は用途の重なる場合がある。開始点と基準点の代表例を比較。",
  "かしだし": "貸出と貸し出しは送り仮名の表記差に注意。",
  "こうてい": "校庭と校ていは交ぜ書きの表記差。工程とは異なる。",
  "こうしゃ": "校舎と校しゃは交ぜ書きの表記差。",
  "ともだち": "友達と友だちは表記差。",
  "いりぐち": "入口と入り口は送り仮名の表記差。",
  "しゃどう": "車道と車どうは交ぜ書きの表記差。",
  "ひとり": "一人と独りは文脈によって重なる。",
  "おうさま": "王様と王さまは表記差。",
  "きんいろ": "金色と金いろは交ぜ書きの表記差。",
  "かいもの": "買い物と買いものは表記差。",
  "かかり": "係と係りは表記・用法差に注意。",
  "みぎがわ": "右側と右がわは交ぜ書きの表記差。",
  "ひだりがわ": "左側と左がわは交ぜ書きの表記差。",
  "ゆうやけ": "夕焼けと夕やけは交ぜ書きの表記差。",
  "くら": "蔵と倉には重なる用法がある。",
  "ながい": "長いと永いには時間に関する重なる用法がある。",
  "つくる": "作ると造るは使い分けの目安があるが重なる文脈もある。",
  "おさめる": "納める、収める、治めるは代表的な意味を対比する。文脈によって重なる場合に注意。",
  "うつす": "移す、映す、写すは移動、投影、書き写しという代表例で対比。"
};
const readingKey=s=>String(s??"").normalize("NFC").replace(/[\u30a1-\u30f6]/g,k=>String.fromCharCode(k.charCodeAt(0)-0x60));
function homophoneInventory({words,gradeOf}){
 const byReading=new Map();
 for(const w of words){
  const reading=readingKey(w.r);
  if(!reading||!w.w)continue;
  if(!byReading.has(reading))byReading.set(reading,new Map());
  byReading.get(reading).set(w.w,w);
 }
 const rows=[];let groupCount=0;
 for(const [reading,byWord] of [...byReading].sort(([a],[b])=>a.localeCompare(b,"ja"))){
  const group=[...byWord.values()];if(group.length<2)continue;
  groupCount++;
  for(const w of group){
   const peers=group.filter(x=>x.w!==w.w);
   const clue=x=>{const hidden=new Set(Array.from(x.w).filter(k=>/\p{Script=Han}/u.test(k)&&k!=="々"));return Array.from(x.m??"").map(k=>hidden.has(k)?"○":k).join("");};
   // Identical clues and full-sentence templates are a screening signal across grades,
   // not evidence that both can actually be generated in the same configured test.
   const sameClue=peers.filter(x=>clue(w)&&clue(x)===clue(w)&&Array.from(x.w).length===Array.from(w.w).length).map(x=>x.w);
   const sameTemplate=peers.filter(x=>w.sentence?.template&&x.sentence?.template===w.sentence.template).map(x=>x.w);
   rows.push({reading,groupSize:group.length,id:w.id,word:w.w,grade:gradeOf(w.w),meaning:w.m??"",maskedClue:clue(w),template:w.sentence?.template??"",others:peers.map(x=>x.w).join(" / "),sameClue:sameClue.join(" / "),sameTemplate:sameTemplate.join(" / "),guidance:contrastNotes[reading]??"語義・表記差・文脈の自然さを個別確認",status:"校閲候補"});
  }
 }
 return {groupCount,wordCount:rows.length,identicalClueRows:rows.filter(r=>r.sameClue).length,identicalTemplateRows:rows.filter(r=>r.sameTemplate).length,rows};
}

// Combined known-grade ranges can expose collisions that a single exact grade does not.
function combinedGradeCollisions({E,words,grades}){
 const collisions=[];
 for(let grade=1;grade<=grades.length;grade++){
  const targets=Array.from(grades.slice(0,grade).join(""));
  for(const format of ["read","write","target","sentence"]){
   for(const mode of (format==="target"||format==="sentence"?["manual","random"]:["manual"])){
    const groups=new Map();
    const cfg={grades:[grade],scope:"known",knownOnly:true,subject:"all",length:"any",format,kanjiMode:mode,count:50};
    for(const q of E.candidates(cfg,words,targets)){
     const key=JSON.stringify([q.prompt,q.context??"",q.cells??0,q.runs??null]);
     if(!groups.has(key))groups.set(key,new Map());
     const answers=groups.get(key);
     if(!answers.has(q.answer))answers.set(q.answer,new Set());
     answers.get(q.answer).add(q.word.id);
    }
    for(const [signature,answers] of groups)if(answers.size>1){
     const [prompt,context,cells,runs]=JSON.parse(signature);
     collisions.push({grade,format,mode,prompt,context,cells,runs,answers:[...answers.keys()].sort(),wordIds:[...new Set([...answers.values()].flatMap(ids=>[...ids]))].sort()});
    }
   }
  }
 }
 return collisions;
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
 const h=homophoneInventory({gradeOf:()=>2,words:[{id:"one",w:"公園",r:"こうえん",m:"人が集まる場所",sentence:{template:"{}に行く。"}},{id:"two",w:"講演",r:"コウエン",m:"人が集まる場所",sentence:{template:"{}に行く。"}},{id:"three",w:"雨",r:"あめ",m:"空からふる水"}]});
 assert.equal(h.groupCount,1);
 assert.equal(h.wordCount,2);
 assert.equal(h.identicalClueRows,2);
 assert.equal(h.identicalTemplateRows,2);
 assert.equal(h.rows[0].reading,"こうえん");
 assert.equal(h.rows[0].others,"講演");
 assert.equal(h.rows[0].status,"校閲候補");
 const collisions=combinedGradeCollisions({grades:["交","混"],words:[],E:{candidates:(cfg,_words,targets)=>cfg.format==="sentence"&&targets.includes("混")?[{word:{id:"a"},prompt:"マジる。",context:"",cells:1,runs:[{text:"マジ",focus:true},{text:"る。",focus:false}],answer:"交"},{word:{id:"b"},prompt:"マジる。",context:"",cells:1,runs:[{text:"マジ",focus:true},{text:"る。",focus:false}],answer:"混"}]:[]}});
 assert.equal(collisions.length,2);
 assert.equal(collisions[0].grade,2);
 assert.deepEqual(collisions[0].answers,["交","混"].sort());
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
  const contrast=homophoneInventory(input),{rows:contrastRows,...contrastSummary}=contrast;
  console.log("Same-reading review:",JSON.stringify(contrastSummary));
  const combinedCollisions=combinedGradeCollisions(input);
  console.log("Combined known-grade visible collisions:",combinedCollisions.length);
  console.log(JSON.stringify({wordCount:report.wordCount,sentenceCount:report.sentenceCount,kanjiCount:report.kanjiCount,counts:report.counts,byCode:report.byCode,byGrade:report.byGrade},null,2));
  if(index>=0){
   const out=path.resolve(args[index+1]);
   fs.mkdirSync(out,{recursive:true});
   fs.writeFileSync(path.join(out,"content-audit.json"),JSON.stringify(report,null,2)+"\n");
   const columns=["grade","kanji","read","write","target","sentence"];
   fs.writeFileSync(path.join(out,"kanji-coverage.csv"),"\uFEFF"+[columns.map(csvCell).join(","),...report.coverage.map(row=>columns.map(c=>csvCell(row[c])).join(","))].join("\r\n")+"\r\n");
   const reviewColumns=["level","code","grade","format","mode","kanji","id","word","reading","prompt","context","answer","answers","template","wordGrade","contextGrade","wordIds","leaked","repeated"];
   fs.writeFileSync(path.join(out,"content-review.csv"),"\uFEFF"+[reviewColumns.map(csvCell).join(","),...report.issues.map(row=>reviewColumns.map(c=>csvCell(Array.isArray(row[c])?row[c].join(" / "):row[c])).join(","))].join("\r\n")+"\r\n");
   const contrastColumns=["reading","groupSize","id","word","grade","meaning","maskedClue","template","others","sameClue","sameTemplate","guidance","status"];
   fs.writeFileSync(path.join(out,"same-reading-review.csv"),"\uFEFF"+[contrastColumns.map(csvCell).join(","),...contrastRows.map(row=>contrastColumns.map(c=>csvCell(row[c])).join(","))].join("\r\n")+"\r\n");
   fs.writeFileSync(path.join(out,"same-reading-summary.json"),JSON.stringify(contrastSummary,null,2)+"\n");
   fs.writeFileSync(path.join(out,"combined-grade-collisions.json"),JSON.stringify({count:combinedCollisions.length,collisions:combinedCollisions},null,2)+"\n");
   const inventoryColumns=["id","word","reading","meaning","subject","grade","parts","template","contextGrade","reviewCodes","status"];
   fs.writeFileSync(path.join(out,"content-inventory.csv"),"\uFEFF"+[inventoryColumns.map(csvCell).join(","),...inventory(input,report).map(row=>inventoryColumns.map(c=>csvCell(row[c])).join(","))].join("\r\n")+"\r\n");
  }
  if(args.includes("--strict")&&report.counts.error)process.exitCode=1;
 }
}
module.exports={audit,inventory,homophoneInventory,combinedGradeCollisions,csvCell,selfTest};
