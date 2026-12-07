"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.join(__dirname,".."),src=name=>fs.readFileSync(path.join(root,name),"utf8");
for(const file of ["kotoba-core.js","test-engine.js","test-studio.js"])new vm.Script(src(file),{filename:file});
const practice=src("index.html");
for(const m of practice.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
const {E,words,grades,gradeOf}=vm.runInNewContext(src("kotoba-core.js")+"\n"+src("test-engine.js")+"\n({E:TestEngine,words:builtins,grades:GRADES,gradeOf})");
let checks=0;
const test=(name,fn)=>{fn();checks++;console.log("PASS",name);};
test("教育漢字1026字・重複なし",()=>{assert.equal([...grades.join("")].length,1026);assert.equal(new Set([...grades.join("")]).size,1026);});
test("語彙ID重複なし",()=>assert.equal(new Set(words.map(w=>w.id)).size,words.length));
for(let g=1;g<=6;g++)for(const count of [10,50])for(const format of ["read","write","mix","target"]){
 test(g+"年 "+count+"問 "+format,()=>{for(let run=0;run<5;run++){const q=E.generate({grades:[g],count,format,scope:"known",readCount:Math.floor(count/2)},words);assert.equal(E.check(q).complete,true);assert.equal(new Set(q.questions.map(x=>x.word.w)).size,count);assert.ok(q.questions.every(x=>gradeOf(x.word.w)<=g));for(const x of q.questions){assert.equal(x.answer,x.type==="read"?x.word.r:x.type==="write"?x.word.w:[...x.word.w].filter(k=>x.covered.includes(k)).join(""));}}});
}
test("1〜100問の配点は100点",()=>{for(let i=1;i<=100;i++)assert.equal(E.points(i).reduce((a,b)=>a+b,0),100);});
test("候補不足時は水増ししない",()=>{const q=E.generate({grades:[1],count:50,kanjiMode:"manual",kanji:["雨"],format:"write"},words);assert.equal(E.check(q).complete,false);assert.ok(q.missing.length>0);});
test("読み・書きの比率",()=>{const q=E.generate({grades:[3],count:10,format:"mix",readCount:3},words);assert.equal(q.questions.filter(x=>x?.type==="read").length,3);assert.equal(q.questions.filter(x=>x?.type==="write").length,7);});
test("固定問題維持",()=>{const q=E.generate({grades:[3],count:10,format:"write"},words);q.questions[0].locked=true;const next=E.generate(q.config,words,{targets:q.targets,fixed:q.questions});assert.equal(next.questions[0].word.id,q.questions[0].word.id);assert.equal(E.replace(q,words,0),null);});
test("1問入れ替えは重複なし",()=>{const q=E.generate({grades:[3],count:10,format:"write"},words);const replacement=E.replace(q,words,1);assert.ok(replacement);assert.ok(!q.questions.some(x=>x.word.w===replacement.word.w));});
test("意味未登録の書き問題を除外",()=>assert.equal(E.candidates({grades:[1],format:"write"},[{w:"雨水",r:"あまみず",m:""}],["雨"]).length,0));
test("指定漢字の穴埋め",()=>{const q=E.generate({grades:[3],count:1,kanjiMode:"manual",kanji:["海"],format:"target"},[{w:"海岸",r:"かいがん",m:"海と陸が接する場所"}]);assert.equal(q.questions[0].prompt,"□岸（かいがん）");assert.equal(q.questions[0].answer,"海");});
test("文字数指定ランダム",()=>{const q=E.generate({grades:[3],count:10,kanjiMode:"quantity",kanjiCount:5},words);assert.equal(q.targets.length,5);assert.equal(new Set(q.targets).size,5);});
test("手動熟語IDで制限",()=>{const w=words.find(x=>x.w==="海岸");const q=E.generate({grades:[6],count:1,wordMode:"manual",wordIds:[w.id]},words);assert.equal(q.questions[0].word.id,w.id);});
test("学年のみ・文字数・教科絞り込み",()=>{const cfg={grades:[4],scope:"exact",length:"2",subject:"理科"};const target=E.targetRange(cfg);assert.equal(target.length,[...grades[3]].length);assert.ok(E.filterWords(cfg,words,target).every(w=>[...w.w].length===2&&w.subject==="理科"&&[...w.w].some(k=>target.includes(k))));});
test("ランダム指定漢字は1種類だけ穴埋め",()=>{const q=E.generate({grades:[3],format:"target",count:10},words);assert.ok(q.questions.every(x=>x.covered.length===1));});
test("異なる読みがある場合は文脈を出す",()=>{const rows=[{w:"一日",r:"いちにち",m:"二十四時間"},{w:"一日",r:"ついたち",m:"月の初めの日"}];const q=E.generate({grades:[1],format:"read",count:1},rows);assert.ok(q.questions[0].context);});
console.log(checks+" checks passed");
