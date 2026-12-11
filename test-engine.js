"use strict";
// Pure test generator; shared data is loaded first.
function createTestEngine({gradeMap,gradeOf,isKanji,wordId}){
 const unique=a=>[...new Set(a)];
 const chars=w=>Array.from(w);
 const shuffle=(a,rng=Math.random)=>{const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
 const bounded=(n,min,max,fallback)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Math.trunc(Number(n)))):fallback;
 const enumOf=(v,opts,def)=>opts.includes(v)?v:def;
 const cleanText=(v,n)=>typeof v==="string"?chars(v.trim()).slice(0,n).join(""):"";
 function normalize(c={}){
  const grades=unique((Array.isArray(c.grades)?c.grades:[3]).map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=6)).sort((a,b)=>a-b);
  const count=bounded(c.count,1,100,10);
  return {count,grades:grades.length?grades:[3],scope:enumOf(c.scope,["exact","known"],"known"),kanjiMode:enumOf(c.kanjiMode,["manual","random","quantity"],"random"),kanjiCount:bounded(c.kanjiCount,1,100,10),kanji:unique((Array.isArray(c.kanji)?c.kanji:[]).filter(k=>gradeMap.has(k))),wordMode:enumOf(c.wordMode,["auto","manual"],"auto"),wordIds:unique((Array.isArray(c.wordIds)?c.wordIds:[]).filter(x=>typeof x==="string").slice(0,2000)),length:enumOf(c.length,["any","1","2","3","4+"],"any"),subject:enumOf(c.subject,["all","国語","理科","社会","算数","生活","その他"],"all"),knownOnly:c.knownOnly!==false,format:enumOf(c.format,["read","write","mix","target","sentence"],"write"),readCount:bounded(c.readCount,0,count,Math.floor(count/2))};
 }
 const toHira=s=>s.replace(/[\u30a1-\u30f6]/g,k=>String.fromCharCode(k.charCodeAt(0)-0x60));
 const toKata=s=>s.replace(/[\u3041-\u3096]/g,k=>String.fromCharCode(k.charCodeAt(0)+0x60));
 function normalizeSentence(raw,surface,reading){
  if(!raw||!Array.isArray(raw.parts)||typeof raw.template!=="string"||!chars(surface).every(k=>isKanji(k)||/^[\p{Script=Hiragana}\p{Script=Katakana}ー]$/u.test(k)))return null;
  const template=cleanText(raw.template,100);
  if(template.split("{}").length!==2||template.replace("{}","").includes("{")||template.replace("{}","").includes("}")||!/。$/.test(template))return null;
  // An explicitly registered whole-word reading cannot be split into per-character readings.
  if(raw.mode==="whole"){
   if(raw.parts.length!==0||chars(surface).length<2||!chars(surface).every(isKanji))return null;
   return {mode:"whole",parts:[],template};
  }
  if(raw.mode!==undefined)return null;
  const parts=raw.parts.map(x=>cleanText(x,15));
  if(parts.length!==chars(surface).length||parts.some(x=>!/^[\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u.test(x))||toHira(parts.join(""))!==toHira(reading))return null;
  if(chars(surface).some((k,i)=>!isKanji(k)&&toHira(k)!==toHira(parts[i])))return null;
  if(template.split("{}").length!==2||template.replace("{}","").includes("{")||template.replace("{}","").includes("}")||!/。$/.test(template))return null;
  return {parts:parts.map(toHira),template};
 }
 function normalizeWord(w){
  if(!w||typeof w!=="object")return null;
  const surface=cleanText(w.w,12),reading=cleanText(w.r,40),meaning=cleanText(w.m,100);
  if(!surface||!chars(surface).some(isKanji)||!/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々ー]+$/u.test(surface)||!reading||!/^[\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u.test(reading))return null;
  const sentence=normalizeSentence(w.sentence,surface,reading);
  return {w:surface,r:reading,m:meaning,subject:cleanText(w.subject,12)||"その他",source:cleanText(w.source,12)||"自作",id:wordId(surface,reading),...(sentence?{sentence}:{})};
 }
 function targetRange(c){
  const cfg=normalize(c),max=Math.max(...cfg.grades);
  return [...gradeMap].filter(([k,g])=>cfg.scope==="known"?g<=max:cfg.grades.includes(g)).map(([k])=>k);
 }
 function filterWords(c,words,targets){
  const cfg=normalize(c),keys=new Set(targets??targetRange(cfg)),allowed=new Set(cfg.wordIds),max=Math.max(...cfg.grades);
  const map=new Map();
  for(const raw of words){const w=normalizeWord(raw);if(!w)continue;const n=chars(w.w).length;
   if(!chars(w.w).some(k=>keys.has(k))||cfg.knownOnly&&gradeOf(w.w)>max||cfg.subject!=="all"&&cfg.subject!==w.subject||cfg.length!=="any"&&(cfg.length==="4+"?n<4:n!==Number(cfg.length))||cfg.wordMode==="manual"&&!allowed.has(w.id))continue;
   map.set(w.id,w);
  }
  return [...map.values()];
 }
 function typeList(c){const cfg=normalize(c);return cfg.format==="mix"?[...Array(cfg.readCount).fill("read"),...Array(cfg.count-cfg.readCount).fill("write")]:Array(cfg.count).fill(cfg.format);}
 // Keep a meaningful clue without printing any character of the requested answer.
 function writingClue(meaning,answer){
  const hidden=new Set(chars(answer).filter(isKanji));
  return chars(meaning).map(k=>hidden.has(k)?"○":k).join("");
 }
  // Only explicitly registered readings are used. Never infer kanji-by-kanji readings.
 function sentenceQuestion(w,targets,chooseOne=false,maxGrade=7){
  if(!w.sentence)return null;
  const {template,parts}=w.sentence,[before,after]=template.split("{}");
  if(gradeOf(before+after)>maxGrade)return null;
  const context=before+after,characters=chars(w.w);
  if(w.sentence.mode==="whole"){
   // No implicit widening: all characters must belong to the selected test range.
   const selected=unique(characters);
   if(selected.some(k=>!targets.has(k)||context.includes(k)))return null;
   const runs=[{text:before,focus:false},{text:toKata(w.r),focus:true},{text:after,focus:false}].filter(x=>x.text);
   return {type:"sentence",word:w,prompt:runs.map(x=>x.text).join(""),context:"",answer:w.w,covered:selected,cells:characters.length,locked:false,runs};
  }
  let selected=unique(characters.filter(k=>targets.has(k)));
  if(chooseOne)selected=selected.filter(k=>!context.includes(k)).slice(0,1);
  if(!selected.length||selected.some(k=>context.includes(k)))return null;
  const selectedSet=new Set(selected),runs=[];
  const add=(value,focus)=>{if(!value)return;const last=runs.at(-1);if(last&&last.focus===focus)last.text+=value;else runs.push({text:value,focus});};
  add(before,false);
  characters.forEach((k,i)=>add(selectedSet.has(k)?toKata(parts[i]):k,selectedSet.has(k)));
  add(after,false);
  const answer=characters.filter(k=>selectedSet.has(k)).join("");
  return {type:"sentence",word:w,prompt:runs.map(x=>x.text).join(""),context:"",answer,covered:selected,cells:chars(answer).length,locked:false,runs};
 }
 function makeQuestion(w,type,targets,ambiguous=false,chooseOne=false,maxGrade=7){
  const set=targets instanceof Set?targets:new Set(targets),covered=unique(chars(w.w).filter(k=>set.has(k)));
  if(!covered.length)return null;
  if(type==="sentence")return sentenceQuestion(w,set,chooseOne,maxGrade);
  if(type==="read")return {type,word:w,prompt:w.w,context:ambiguous||chars(w.w).length===1?w.m:"",answer:w.r,covered,cells:0,locked:false};
  // The meaning is required for a writing question; a homophone without context is not a valid automatic question.
  if(!w.m)return null;
  if(type==="target"){
   const tested=chooseOne?covered.slice(0,1):covered, testedSet=new Set(tested);
   const mask=chars(w.w).map(k=>testedSet.has(k)?"□":k).join("");
   const answer=chars(w.w).filter(k=>testedSet.has(k)).join("");
   return {type,word:w,prompt:mask+"（"+w.r+"）",context:writingClue(w.m,answer),answer,covered:tested,cells:chars(answer).length,locked:false};
  }
  return {type,word:w,prompt:w.r,context:writingClue(w.m,w.w),answer:w.w,covered,cells:chars(w.w).length,locked:false};
 }
 function candidates(c,words,targets){
  const eligible=filterWords(c,words,targets),variants=new Map();
  for(const raw of words){const w=normalizeWord(raw);if(!w)continue;if(!variants.has(w.w))variants.set(w.w,new Set());variants.get(w.w).add(w.r);}
  const cfg=normalize(c),types=unique(typeList(cfg)),out=[],set=new Set(targets??targetRange(cfg));
  for(const w of eligible)for(const t of types){const ambiguous=(variants.get(w.w)?.size||0)>1;if(t==="read"&&(ambiguous||chars(w.w).length===1)&&!w.m)continue;const q=makeQuestion(w,t,set,ambiguous,cfg.kanjiMode==="random",cfg.knownOnly?Math.max(...cfg.grades):7);if(q)out.push(q);}
  return out;
 }
 function selectTargets(c,words,rng=Math.random){
  const cfg=normalize(c),range=targetRange(cfg),rangeSet=new Set(range);
  if(cfg.kanjiMode==="manual")return cfg.kanji.filter(k=>rangeSet.has(k));
  if(cfg.kanjiMode==="random")return range;
  const eligible=candidates(cfg,words,range);
  const usable=unique(eligible.flatMap(q=>q.covered));
  return shuffle(usable,rng).slice(0,cfg.kanjiCount);
 }
 function generate(c,words,{targets=null,fixed=[],rng=Math.random}={}){
  const cfg=normalize(c),range=targetRange(cfg);
  let target=targets?unique(targets.filter(k=>range.includes(k))):selectTargets(cfg,words,rng);
  if(!targets&&cfg.kanjiMode==="quantity"&&target.length===cfg.kanjiCount){
   const rangeOptions=candidates(cfg,words,range),usable=unique(rangeOptions.flatMap(q=>q.covered));
   const required=typeList(cfg),needRead=required.filter(t=>t==="read").length,needWrite=required.length-needRead;
   const rating=sample=>{const set=new Set(sample),options=rangeOptions.filter(q=>q.covered.some(k=>set.has(k))),all=unique(options.map(q=>q.word.w)).length,read=unique(options.filter(q=>q.type==="read").map(q=>q.word.w)).length,write=unique(options.filter(q=>q.type!=="read").map(q=>q.word.w)).length;return Math.min(all,cfg.count)+Math.min(read,needRead)+Math.min(write,needWrite);};
   let best=rating(target);
   for(let i=0;i<24&&best<cfg.count*2;i++){const trial=shuffle(usable,rng).slice(0,cfg.kanjiCount),score=rating(trial);if(score>best){target=trial;best=score;}}
  }
  const types=typeList(cfg),options=candidates(cfg,words,target);
  const out=Array(cfg.count).fill(null),used=new Set(),covered=new Set(),missing=[];
  for(let i=0;i<out.length;i++){
   const q=fixed[i];if(!q?.locked||q.type!==types[i]||used.has(q.word?.w))continue;
   const same=q.teacherEdited===true?restoreQuestion(cfg,q,target):options.find(x=>x.type===q.type&&x.word.id===q.word.id&&x.answer===q.answer&&x.prompt===q.prompt);
   if(same){out[i]={...same,locked:true};used.add(q.word.w);q.covered.forEach(k=>covered.add(k));}
  }
  // Reserve the less flexible writing slots before reading slots.
  const order=out.map((_,i)=>i).sort((a,b)=>Number(types[a]==="read")-Number(types[b]==="read"));
  for(const i of order){
   if(out[i])continue;
   const choices=shuffle(options.filter(q=>q.type===types[i]&&!used.has(q.word.w)),rng);
   if(!choices.length){missing.push(i+1);continue;}
   const balance=cfg.kanjiMode!=="random";
   if(balance)choices.sort((a,b)=>b.covered.filter(k=>!covered.has(k)).length-a.covered.filter(k=>!covered.has(k)).length);
   const q=choices[0];out[i]=q;used.add(q.word.w);q.covered.forEach(k=>covered.add(k));
  }
  return {config:cfg,targets:target,questions:out,missing,uncovered:cfg.kanjiMode==="random"?[]:target.filter(k=>!covered.has(k)),available:unique(options.map(q=>q.word.w)).length,targetShortage:cfg.kanjiMode==="quantity"?Math.max(0,cfg.kanjiCount-target.length):0};
 }
 function replace(quiz,words,index,rng=Math.random){
  const q=quiz.questions[index];if(!q||q.locked)return null;
  const used=new Set(quiz.questions.filter(Boolean).map(x=>x.word.w));
  const covered=new Set(quiz.questions.filter((x,i)=>x&&i!==index).flatMap(x=>x.covered));
  const choices=shuffle(candidates(quiz.config,words,quiz.targets).filter(x=>x.type===q.type&&!used.has(x.word.w)),rng);
  if(quiz.config.kanjiMode!=="random")choices.sort((a,b)=>b.covered.filter(k=>!covered.has(k)).length-a.covered.filter(k=>!covered.has(k)).length);
  return choices[0]||null;
 }
 // Count distinct surface forms, not duplicate readings or reading/writing question types.
 function coverage(c,words,targets){
  const keys=unique(targets??targetRange(c)),by=new Map(keys.map(k=>[k,new Set()]));
  // Use all selected characters for the coverage report, even for one-character random blanks.
  const cfg=normalize(c),qs=candidates({...cfg,kanjiMode:"manual"},words,keys);
  for(const q of qs)for(const k of q.covered)by.get(k)?.add(q.word.w);
  return keys.map(k=>({kanji:k,count:by.get(k).size}));
 }
 // Older saved tests could contain a one-character reading with no explanation.
 // Keep the original answer when importing, but flag it for review and never use it for new automatic generation.
 function restoreQuestion(config,old,targets){
  if(!old||!old.word)return null;
  const w=normalizeWord(old.word);if(!w)return null;
  if(old.teacherEdited===true){
   const edited=teacherQuestion(config,old.type,old.word,targets,old.focusKanji).question;
   if(!edited||edited.answer!==old.answer||edited.prompt!==old.prompt)return null;
   return {...edited,locked:old.locked===true};
  }
  let q=candidates(config,[w],targets).find(x=>x.type===old.type);
  if(!q&&old.type==="read"&&chars(w.w).length===1&&!w.m&&typeList(config).includes("read")&&filterWords(config,[w],targets).length===1){
   q=makeQuestion(w,"read",targets);if(q)q.legacyUnclear=true;
  }
  if(!q||old.answer!==q.answer||old.prompt!==q.prompt)return null;
  if(q.type==="read"&&old.context===w.m)q.context=w.m;
  q.locked=old.locked===true;return q;
 }
 // A teacher-defined unit stores only its ordered kanji and their grade range, not the test.
 function unitConfig(c){
  const cfg=normalize(c),range=new Set(targetRange(cfg));
  if(cfg.kanjiMode!=="manual"||!cfg.kanji.length||cfg.kanji.some(k=>!range.has(k)))return null;
  return {grades:cfg.grades.slice(),scope:cfg.scope,kanjiMode:"manual",kanji:cfg.kanji.slice()};
 }
 function applyUnit(current,unit,append=false){
  const target=unitConfig(unit);if(!target)return null;
  const cfg=normalize(current);
  const kanji=unique([...(append&&cfg.kanjiMode==="manual"?cfg.kanji:[]),...target.kanji]);
  const grades=append?unique([...target.grades,...cfg.grades,...kanji.map(k=>gradeMap.get(k))]).sort((a,b)=>a-b):target.grades;
  return normalize({...cfg,grades,scope:append?"exact":target.scope,kanjiMode:"manual",kanji,wordMode:"auto",wordIds:[]});
 }
 // Teacher edits are structured: never accept a separate, potentially inconsistent answer.
 function teacherQuestion(config,type,raw,targets,focus){
  const cfg=normalize(config);
  if(!typeList(cfg).includes(type))return {error:"この枠の出題形式と一致しません。"};
  if(!raw||typeof raw.w!=="string"||typeof raw.r!=="string"||chars(raw.w.trim()).length>12||chars(raw.r.trim()).length>40||chars(String(raw.m??"")).length>100)return {error:"表記12文字・読み40文字・意味100文字以内で入力してください。"};
  const word=normalizeWord({...raw,source:"自作"});
  if(!word)return {error:"漢字を含む表記と、かなの読みを入力してください。"};
  if(raw.sentence&&!word.sentence)return {error:"漢字ごとの読み（または一括）と例文の{}を確認してください。"};
  if(!filterWords(cfg,[word],targets).length)return {error:"現在の学年・対象漢字・熟語の条件に合いません。"};
  const allowed=unique(chars(word.w).filter(k=>targets.includes(k)));
  if(!allowed.length)return {error:"出題対象の漢字を含む語にしてください。"};
  const partial=type==="target"||type==="sentence";
  const focusKanji=partial?unique(Array.isArray(focus)?focus:allowed):allowed;
  if(!focusKanji.length||focusKanji.some(k=>!allowed.includes(k)))return {error:"出題する漢字を1字以上選んでください。"};
  if(type==="sentence"&&!word.sentence)return {error:"漢字ごとの読み（/区切り）または一括と、例文（{}を1か所）を入力してください。"};
  if(type==="sentence"&&word.sentence.mode==="whole"&&chars(word.w).some(k=>!focusKanji.includes(k)))return {error:"語全体の出題には、すべての漢字を出題範囲に含めてください。"};
  if((type==="write"||type==="target"||type==="read"&&chars(word.w).length===1)&&!word.m)return {error:"意味・文脈を入力してください。"};
  const q=makeQuestion(word,type,new Set(focusKanji),type==="read"&&!!word.m,false,cfg.knownOnly?Math.max(...cfg.grades):7);
  if(!q)return {error:"文章内に正答漢字または未習漢字がないか、読みの分割が正しいか確認してください。"};
  return {question:{...q,teacherEdited:true,focusKanji:focusKanji.slice(),locked:true}};
 }
 function editQuestion(quiz,index,raw,focus){
  if(!quiz||!Number.isInteger(index)||index<0||index>=quiz.config.count||!Array.isArray(quiz.targets))return {error:"編集する問題がありません。"};
  const type=typeList(quiz.config)[index],word=normalizeWord(raw);
  if(!word)return {error:"漢字を含む表記と、かなの読みを入力してください。"};
  if(quiz.questions.some((q,i)=>i!==index&&q?.word.w===word.w))return {error:"同じ表記の問題がすでにあります。"};
  const cfg=normalize(quiz.config);
  // Manual word selection explicitly incorporates the edited word.
  if(cfg.wordMode==="manual")cfg.wordIds=unique([...cfg.wordIds,word.id]);
  const result=teacherQuestion(cfg,type,raw,quiz.targets,focus);
  if(!result.question)return result;
  return {...result,config:cfg};
 }
 function emptyQuiz(c,words,rng=Math.random){
  const config=normalize(c),targets=selectTargets(config,words,rng);
  return {config,targets,questions:Array(config.count).fill(null),available:0,missing:Array.from({length:config.count},(_,i)=>i+1),uncovered:config.kanjiMode==="random"?[]:targets.slice(),targetShortage:config.kanjiMode==="quantity"?Math.max(0,config.kanjiCount-targets.length):0,variant:"A"};
 }
 function questionEntry(quiz,index){
  const q=quiz?.questions?.[index];if(!q)return null;
  const config=normalize({...quiz.config,count:1,format:q.type,readCount:q.type==="read"?1:0,wordMode:"manual",wordIds:[q.word.id]});
  const copy=restoreQuestion(config,q,quiz.targets);
  if(!copy)return null;
  return {config,targets:quiz.targets.slice(),questions:[{...copy,locked:true}],available:1,missing:[],uncovered:[],targetShortage:0,variant:"A"};
 }
 // Manual moves respect the contiguous read/write sections in mixed tests.
 function moveQuestion(quiz,from,to){
  if(!quiz||!Array.isArray(quiz.questions)||![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<quiz.questions.length))return {error:"移動先の問題番号を確認してください。"};
  if(from===to)return {error:"同じ位置です。"};
  if(!quiz.questions[from])return {error:"未入力の問題は移動できません。"};
  const types=typeList(quiz.config);
  if(types[from]!==types[to])return {error:"読みと書きの区分をまたいで移動できません。"};
  const questions=quiz.questions.slice(),[q]=questions.splice(from,1);questions.splice(to,0,q);
  return {questions};
 }
 // Each glyph has an independent cell; vertical line breaks are explicit, not font-dependent.
 function verticalLines(runs,maxChars){
  const n=Math.max(1,Math.min(200,Math.floor(Number(maxChars)||1))),glyphs=[];
  for(const run of Array.isArray(runs)?runs:[])for(const ch of chars(String(run.text??"")))glyphs.push({ch,focus:run.focus===true});
  const lines=[];
  for(let i=0;i<glyphs.length;i+=n){
   let end=Math.min(glyphs.length,i+n);
   // Avoid placing punctuation at a new column's head where possible.
   if(end<glyphs.length&&end-i>1&&"、。）」』】〉》".includes(glyphs[end].ch))end--;
   lines.push(glyphs.slice(i,end));i=end-n;
  }
  return lines;
 }
 function points(n){
  if(!Number.isInteger(n)||n<1||n>100)return [];
  return Array.from({length:n},(_,i)=>Math.floor(100/n)+(i<100%n?1:0));
 }
 function check(quiz){
  if(!quiz)return {complete:false,missing:0,uncovered:[],duplicates:0};
  const qs=quiz.questions.filter(Boolean),seen=new Set(qs.map(q=>q.word.w)),covered=new Set(qs.flatMap(q=>q.covered));
  const missing=quiz.config.count-qs.length,duplicates=qs.length-seen.size;
  return {complete:missing===0&&duplicates===0,missing,duplicates,uncovered:quiz.config.kanjiMode==="random"?[]:quiz.targets.filter(k=>!covered.has(k))};
 }

 function reviewKey(q){return q?JSON.stringify([q.type,q.word.id,q.prompt,q.answer]):"";}
 function reviewQuestions(quiz,keys){
  const wanted=new Set(Array.isArray(keys)?keys:[]);
  return (quiz?.questions||[]).filter(q=>q&&wanted.has(reviewKey(q)));
 }
 function reviewSubset(quiz,keys){
  const selected=reviewQuestions(quiz,keys);
  if(!selected.length)return null;
  const original=normalize(quiz.config),targets=original.kanjiMode==="random"?quiz.targets.slice():unique(selected.flatMap(q=>q.covered));
  const format=original.format==="mix"?(selected.every(q=>q.type==="read")?"read":selected.every(q=>q.type==="write")?"write":"mix"):original.format;
  const config=normalize({...original,count:selected.length,format,readCount:selected.filter(q=>q.type==="read").length,kanjiMode:original.kanjiMode==="random"?"random":"manual",kanji:original.kanjiMode==="random"?original.kanji:targets,wordMode:"manual",wordIds:selected.map(q=>q.word.id)});
  return {config,targets,questions:selected.map(q=>({...q,word:{...q.word},covered:q.covered.slice(),locked:false})),available:selected.length,targetShortage:0,missing:[],uncovered:[],variant:"A"};
 }

 // Build a new test from selected questions, covering each selected kanji in its
 // original question type. Never silently widen the range or reuse an old surface.
 function reviewRelated(quiz,keys,words,rng=Math.random){
  const selected=reviewQuestions(quiz,keys);
  if(!selected.length)return {error:"復習する問題を選んでください。"};
  const original=normalize(quiz.config),range=new Set(targetRange(original));
  const requirements=[],seen=new Set();
  for(const q of selected)for(const k of q.covered){
   const key=JSON.stringify([q.type,k]);
   if(range.has(k)&&!seen.has(key)){seen.add(key);requirements.push({type:q.type,kanji:k});}
  }
  if(!requirements.length)return {error:"復習する漢字がありません。"};
  if(requirements.length>100)return {error:"類題が100問を超えます。復習する問題を減らしてください。",required:requirements.length};
  // Mixed tests keep reading slots first, just like the existing generator.
  requirements.sort((a,b)=>Number(b.type==="read")-Number(a.type==="read"));
  const targets=unique(requirements.map(x=>x.kanji)),types=unique(requirements.map(x=>x.type));
  const config=normalize({...original,format:types.length===1?types[0]:"mix",count:requirements.length,readCount:requirements.filter(x=>x.type==="read").length,kanjiMode:"manual",kanji:targets,wordMode:"auto",wordIds:[]});
  const previous=new Set(quiz.questions.filter(Boolean).map(q=>q.word.w));
  const options=shuffle(candidates(config,words,targets).filter(q=>!previous.has(q.word.w)&&q.word.source!=="辞書候補"),rng);
  const pools=requirements.map(r=>options.filter(q=>q.type===r.type&&q.covered.includes(r.kanji)));
  // Maximum bipartite matching: one distinct new surface per target/type.
  // A flexible slot can yield its word to a more constrained slot.
  const owners=new Map(),assigned=Array(requirements.length).fill(null);
  function assign(i,visited){
   for(const q of pools[i]){
    const surface=q.word.w;
    if(visited.has(surface))continue;
    visited.add(surface);
    const old=owners.get(surface);
    if(old===undefined||assign(old,visited)){
     owners.set(surface,i);assigned[i]=q;return true;
    }
   }
   return false;
  }
  const order=requirements.map((_,i)=>i).sort((a,b)=>pools[a].length-pools[b].length);
  for(const i of order)assign(i,new Set());
  const missing=requirements.filter((_,i)=>!assigned[i]);
  if(missing.length)return {error:"別の熟語だけでは "+missing.length+" 問不足しています。",required:requirements.length,missing};
  const result={config,targets,questions:assigned,available:unique(options.map(q=>q.word.w)).length,targetShortage:0,missing:[],uncovered:[],variant:"A"};
  return {quiz:result,required:requirements.length};
 }

 // Paper direction and writing direction are independent. Never reduce requested answer-cell size.
 function printColumnOptions(layout,paperWidth,n){
  const vertical=layout.direction==="vertical",compact=layout.density==="compact"&&!layout.support,available=Math.max(20,paperWidth-18),cell=Number(layout.cell)||13;
  const maximum=Math.max(1,Math.min(n,Math.floor((available+1)/(vertical?(compact?cell+2:cell+10):(compact?78:130)))));
  const conventional=Math.max(1,Math.min(maximum,Math.floor(available/(vertical?cell+(compact?8:15):(compact?91:140)))));
  const balanced=Math.max(1,Math.min(maximum,Math.ceil(n/Math.ceil(n/maximum))));
  const options=compact?unique([balanced,maximum,Math.max(1,maximum-1),conventional,Math.max(1,Math.floor(conventional/2)),1]):unique([conventional,maximum,Math.max(1,conventional-1),Math.max(1,Math.floor(conventional/2)),1]);
  return options.filter(c=>c>0&&c<=n);
 }
 return {normalize,normalizeWord,targetRange,filterWords,typeList,candidates,selectTargets,generate,replace,points,check,shuffle,reviewKey,reviewQuestions,reviewSubset,reviewRelated,printColumnOptions,coverage,writingClue,restoreQuestion,normalizeSentence,unitConfig,applyUnit,teacherQuestion,editQuestion,emptyQuiz,questionEntry,moveQuestion,verticalLines};
}
const TestEngine=createTestEngine({gradeMap,gradeOf,isKanji,wordId});
