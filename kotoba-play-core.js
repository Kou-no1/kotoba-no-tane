"use strict";
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory(require("./kotoba-play-data.js"));else root.KotobaPlayCore=factory(root.KotobaPlayData);})(typeof globalThis!=="undefined"?globalThis:this,function(Data){
 if(!Data||Data.schemaVersion!==1)throw Error("ことばの教材を読み込めませんでした。");
 const STORAGE_KEY="kotoba-play-v1",MAX_RECORDS=100,MAX_BACKUP_BYTES=200*1024;
 const byId=new Map(Data.items.map(item=>[item.id,item])),byMode=new Map(Data.modes.map(mode=>[mode.id,mode]));
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const plain=o=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
 const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 const clone=o=>JSON.parse(JSON.stringify(o));
 const freeze=o=>{if(o&&typeof o==="object"){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
 const stable=o=>Array.isArray(o)?"["+o.map(stable).join(",")+"]":o&&typeof o==="object"?"{"+Object.keys(o).sort().map(k=>JSON.stringify(k)+":"+stable(o[k])).join(",")+"}":JSON.stringify(o);
 function exactKeys(o,keys,optional=[]){if(!plain(o)||Object.keys(o).some(k=>!keys.includes(k)&&!optional.includes(k))||keys.some(k=>!has(o,k)))throw Error("保存データの項目を確認できません。");}
 function getItem(id){return typeof id==="string"?byId.get(id)||null:null;}
 function rng(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
 function shuffled(values,random){const out=values.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
 function splitMorae(value){
  if(typeof value!=="string")throw Error("読みは仮名で指定してください。");
  const reading=value.normalize("NFKC");
  if(!reading||Array.from(reading).length>32||!/^[ぁ-ゖァ-ヺー]+$/u.test(reading))throw Error("読みは32文字以内の仮名で指定してください。");
  const small=/^[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]$/u,invalidHead=/^[っんーッン]$/u,tokens=[];
  for(const char of reading){
   if(small.test(char)){
    if(!tokens.length||invalidHead.test(tokens[tokens.length-1])||Array.from(tokens[tokens.length-1]).length>1)throw Error("小さい仮名のつながりを確認してください。");
    tokens[tokens.length-1]+=char;
   }else{
    if(char==="ー"&&!tokens.length)throw Error("長音の前に仮名が必要です。");
    tokens.push(char);
   }
  }
  return tokens;
 }
 function makeActivity(mode,seed,options={level:1}){
  if(!byMode.has(mode)||!integer(seed,0,0xffffffff)||!plain(options)||Object.keys(options).some(k=>k!=="level")||has(options,"level")&&!integer(options.level,1,2))throw Error("活動の条件を確認してください。");
  const definition=byMode.get(mode),level=mode==="listen"?(options.level||1):1,random=rng(seed),allIds=Data.items.map(i=>i.id);
  const a={schemaVersion:1,id:"play-"+mode+"-"+seed+"-"+level,mode,seed,level,question:"",speech:"",choiceIds:[],answer:null,prompts:[],primaryId:definition.primaryId,secondaryIds:definition.secondaryIds.slice()};
  if(mode==="listen"){
   // The existing water illustration is itself a stream. Never oppose it to
   // the river illustration in an automatically judged listening activity.
   const choicePool=shuffled(allIds,random);a.choiceIds=[];
   for(const id of choicePool){if((id==="water"&&a.choiceIds.includes("river"))||(id==="river"&&a.choiceIds.includes("water")))continue;a.choiceIds.push(id);if(a.choiceIds.length===3)break;}
   a.slots=["ひだり","まんなか","みぎ"];
   const targets=shuffled(a.choiceIds,random).slice(0,level),positions=shuffled([0,1,2],random);
   a.answer=targets.map((itemId,i)=>({itemId,slot:positions[i]}));
   a.question=level===1?"きいて、えを おいてね。":"きいた じゅんばんに、ふたつの えを おいてね。";
   a.speech=a.answer.map((step,i)=>(i?"つぎに、":"")+getItem(step.itemId).name+"の えを、"+a.slots[step.slot]+"に おいてね。").join(" ");
   a.prompts=["えを えらんでから、おく ばしょを おそう。","ひだり・みぎは、がめんを みている あなたから みた ばしょだよ。"];
  }else if(mode==="sounds"){
   a.targetId=allIds[Math.floor(random()*allIds.length)];a.choiceIds=[a.targetId];const item=getItem(a.targetId);
   a.tokens=item.morae.slice();a.answer=a.tokens.length;a.question="ことばを いって、おとの かずを かぞえよう。";
   a.speech=item.reading+"。ゆっくり いって、てを たたくと、いくつに なるかな。";
   a.prompts=["なまえを、ふつうに いってから ためそう。","ちいさい『ゃ・ゅ・ょ』は、まえの もじと ひとまとまり。『っ・ん・ー』にも ひとつぶんの おとが あるよ。"];
  }else if(mode==="describe"){
   a.targetId=allIds[Math.floor(random()*allIds.length)];a.choiceIds=[a.targetId];const item=getItem(a.targetId);
   a.question="なまえを いわずに、どんな ものか つたえよう。";a.speech=a.question;
   a.prompts=[...item.clues,"かたち・つかいかた・いる ばしょの どれかを はなしてみよう。","あいてに つたわったら、べつの とくちょうも はなしてみよう。"];
  }else if(mode==="group"){
   const rule=Data.rules[Math.floor(random()*Data.rules.length)],positive=shuffled(rule.positiveIds,random).slice(0,Math.min(3,rule.positiveIds.length));
   a.ruleId=rule.id;a.choiceIds=shuffled([...positive,...shuffled(rule.negativeIds,random).slice(0,6-positive.length)],random);
   a.answer=a.choiceIds.filter(id=>rule.positiveIds.includes(id));a.question=rule.question;a.speech=rule.question;a.explanation=rule.explanation;
   a.prompts=["いまの めじるしは『"+rule.title+"』だよ。",rule.alternative];
  }else{
   a.choiceIds=shuffled(allIds.filter(id=>id!=="fire"),random).slice(0,3);a.question="えを ならべて、おはなしを つくろう。";a.speech="すきな じゅんばんに えを ならべよう。だれが、どうしたのかな。";
   a.prompts=["はじめに、だれが・なにが でてくる？","つぎに、どうした？ どうして？","さいごは、どう なった？","じゅんばんを かえても、べつの おはなしが つくれるね。"];
  }
  return freeze(a);
 }
 function isValidActivity(activity){try{if(!plain(activity))return false;const expected=makeActivity(activity.mode,activity.seed,{level:activity.level});return stable(expected)===stable(activity);}catch(_){return false;}}
 function checkAnswer(activity,answer){
  if(!isValidActivity(activity))throw Error("活動が変更されています。新しい活動からやり直してください。");
  const expected=clone(activity.answer);let correct=false,selected=null;
  if(activity.mode==="describe"||activity.mode==="story"){
   if(activity.mode==="story"&&Array.isArray(answer)&&answer.length===3&&new Set(answer).size===3&&answer.every(id=>activity.choiceIds.includes(id)))selected=answer.slice();
   return {correct:null,expected:null,selected,feedback:activity.mode==="story"?"おはなしを きかせて くれて ありがとう。べつの じゅんばんでも ためせるね。":"みつけた とくちょうを、いっしょに ふりかえろう。"};
  }
  if(activity.mode==="sounds"){
   selected=integer(answer,1,32)?answer:null;correct=selected===expected;
  }else if(activity.mode==="group"){
   const valid=Array.isArray(answer)&&answer.length<=activity.choiceIds.length&&new Set(answer).size===answer.length&&answer.every(id=>activity.choiceIds.includes(id));
   selected=valid?answer.slice():[];correct=valid&&selected.length===expected.length&&expected.every(id=>selected.includes(id));
  }else{
   const valid=Array.isArray(answer)&&answer.length===expected.length&&answer.every(s=>plain(s)&&Object.keys(s).length===2&&has(s,"itemId")&&has(s,"slot")&&activity.choiceIds.includes(s.itemId)&&integer(s.slot,0,2));
   selected=valid?answer.map(s=>({itemId:s.itemId,slot:s.slot})):[];
   correct=valid&&expected.every((s,i)=>s.itemId===selected[i].itemId&&s.slot===selected[i].slot);
  }
  const feedback=correct?(activity.mode==="group"?activity.explanation:"できたね。どんな ふうに かんがえたかな。"):(activity.mode==="listen"?"もういちど きいて、え・ばしょ・じゅんばんを たしかめよう。":activity.mode==="group"?"いまの めじるしに あうか、えを ひとつずつ たしかめよう。":"ことばを ゆっくり いって、もういちど たしかめよう。");
  return {correct,expected,selected,feedback};
 }
 function createProgress(){return {schemaVersion:1,appId:"kotoba-play",saveEnabled:false,homeSelection:null,lastActivity:null,records:[]};}
 function validateResume(value){
  exactKeys(value,["mode","seed","level"]);
  if(!byMode.has(value.mode)||!integer(value.seed,0,0xffffffff)||!integer(value.level,1,value.mode==="listen"?2:1))throw Error("続きの活動を確認できません。");
  return {mode:value.mode,seed:value.seed,level:value.level};
 }
 function validateRecord(record){
  exactKeys(record,["id","mode","seed","level","result","attempts","help","completedAt"]);
  const resume=validateResume({mode:record.mode,seed:record.seed,level:record.level});
  if(record.id!=="play-"+resume.mode+"-"+resume.seed+"-"+resume.level||!["correct","retry","shared"].includes(record.result)||!integer(record.attempts,0,100))throw Error("活動の記録を確認できません。");
  const free=resume.mode==="describe"||resume.mode==="story";
  if(free&&record.result!=="shared"||!free&&(record.result==="shared"||record.attempts===0))throw Error("活動と結果が一致しません。");
  exactKeys(record.help,["hint","caption","replay","adultRead"]);
  if(Object.values(record.help).some(v=>typeof v!=="boolean"))throw Error("手助けの記録を確認できません。");
  if(typeof record.completedAt!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(record.completedAt)||!Number.isFinite(Date.parse(record.completedAt))||new Date(record.completedAt).toISOString()!==record.completedAt)throw Error("記録の日付を確認できません。");
  return {id:record.id,...resume,result:record.result,attempts:record.attempts,help:{hint:record.help.hint,caption:record.help.caption,replay:record.help.replay,adultRead:record.help.adultRead},completedAt:record.completedAt};
 }
 function validateProgress(value){
  exactKeys(value,["schemaVersion","appId","saveEnabled","lastActivity","records"],["homeSelection"]);
  if(value.schemaVersion!==1||value.appId!=="kotoba-play"||typeof value.saveEnabled!=="boolean"||!Array.isArray(value.records)||value.records.length>MAX_RECORDS)throw Error("対応していない保存データです。");
  let homeSelection=null;
  if(value.homeSelection!=null){exactKeys(value.homeSelection,["stage","grade"]);if(!["preschool","school","free"].includes(value.homeSelection.stage)||!integer(value.homeSelection.grade,1,6))throw Error("学び方の選択を確認できません。");homeSelection={stage:value.homeSelection.stage,grade:value.homeSelection.grade};}
  return {schemaVersion:1,appId:"kotoba-play",saveEnabled:value.saveEnabled,homeSelection,lastActivity:value.lastActivity===null?null:validateResume(value.lastActivity),records:value.records.map(validateRecord)};
 }
 function byteLength(text){let n=0;for(const c of text){const p=c.codePointAt(0);n+=p<=0x7f?1:p<=0x7ff?2:p<=0xffff?3:4;}return n;}
 function importProgress(text){if(typeof text!=="string"||byteLength(text)>MAX_BACKUP_BYTES)throw Error("バックアップは200KB以内のJSONを選んでください。");let parsed;try{parsed=JSON.parse(text);}catch(_){throw Error("JSONを読み取れません。保存中の記録は変更していません。");}return validateProgress(parsed);}
 function exportProgress(state){const out=JSON.stringify(validateProgress(state),null,2);if(byteLength(out)>MAX_BACKUP_BYTES)throw Error("バックアップの容量が大きすぎます。");return out;}
 function readProgress(storage){
  try{if(!storage||typeof storage.getItem!=="function")throw Error("unavailable");const text=storage.getItem(STORAGE_KEY);return {state:text===null?createProgress():importProgress(text),warning:""};}
  catch(_){return {state:createProgress(),warning:"端末の記録を読み込めませんでした。保存済みの内容は変更していません。このまま保存せずに遊べます。"};}
 }
 function writeProgress(storage,state){
  try{const normalized=validateProgress(state);if(!normalized.saveEnabled)return {ok:false,warning:"端末への保存はオフです。"};if(!storage||typeof storage.setItem!=="function")throw Error("unavailable");storage.setItem(STORAGE_KEY,exportProgress(normalized));return {ok:true,warning:""};}
  catch(_){return {ok:false,warning:"端末に保存できませんでした。遊びは続けられます。必要ならバックアップを保存してください。"};}
 }
 function setSavePreference(storage,state,enabled){
  let next=null;
  try{
   if(typeof enabled!=="boolean")throw Error("invalid preference");
   next=validateProgress(state);next.saveEnabled=enabled;
   if(!storage||typeof storage.getItem!=="function"||typeof storage.setItem!=="function")throw Error("unavailable");
   const previous=storage.getItem(STORAGE_KEY);if(previous!==null)importProgress(previous);
   storage.setItem(STORAGE_KEY,exportProgress(next));return {ok:true,warning:"",state:next};
  }catch(_){return {ok:false,warning:"保存の設定を端末に残せませんでした。この画面では選んだ設定で続けます。保存済みの内容は変更していません。",state:next||createProgress()};}
 }
 function clearProgress(storage){try{if(!storage||typeof storage.removeItem!=="function")throw Error("unavailable");storage.removeItem(STORAGE_KEY);return {ok:true,warning:""};}catch(_){return {ok:false,warning:"端末の記録を消せませんでした。ほかの記録は変更していません。"};}}
 function isIndependentRecord(record){try{const r=validateRecord(record);return r.result==="correct"&&r.attempts===1&&!Object.values(r.help).some(Boolean);}catch(_){return false;}}
 function validateData(){
  if(Data.items.length!==22||byId.size!==22||Data.modes.length!==5||byMode.size!==5)throw Error("教材の件数が一致しません。");
  const seen=new Set();for(const item of Data.items){if(!/^[a-z][a-z-]*$/.test(item.id)||seen.has(item.id)||stable(splitMorae(item.reading))!==stable(item.morae))throw Error("読みと拍の区切りが一致しません: "+item.id);seen.add(item.id);if(!item.image.src.startsWith("./data/")||item.image.src.includes(".." )||!integer(item.image.col,0,item.image.cols-1)||!integer(item.image.row,0,item.image.rows-1))throw Error("画像の参照が正しくありません。");}
  for(const rule of Data.rules){const ids=[...rule.positiveIds,...rule.negativeIds];if(new Set(ids).size!==ids.length||ids.some(id=>!byId.has(id))||rule.negativeIds.length<5||!rule.positiveIds.length||rule.positiveIds.some(id=>!getItem(id).tags.includes(rule.tag))||rule.negativeIds.some(id=>getItem(id).tags.includes(rule.tag)))throw Error("分類基準と候補が一致しません: "+rule.id);}
  return {items:Data.items.length,modes:Data.modes.length,rules:Data.rules.length};
 }
 return Object.freeze({STORAGE_KEY,MAX_RECORDS,MAX_BACKUP_BYTES,getItem,splitMorae,makeActivity,isValidActivity,checkAnswer,createProgress,validateProgress,readProgress,writeProgress,clearProgress,setSavePreference,exportProgress,importProgress,isIndependentRecord,validateData});
});
