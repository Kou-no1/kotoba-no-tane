"use strict";
// Called within a real Chromium page, with the pinned full dataset served by QA.
async function auditPage(){
 const $=id=>document.getElementById(id),data=await(await fetch('./data/kanjivg/strokes.json',{cache:'no-cache'})).json();
 const result={characters:0,strokes:0,steps:0,playbackSteps:0,grades:[],outOfView:[],failures:[]};
 const check=(v,msg)=>{if(!v)throw Error(msg);},paths=()=>[...$('diagram').querySelectorAll('path')];
 const position=(r,n)=>{
  const a=paths();
  check(a.length===r.strokeCount+n,'path count at '+n);
  check(a.slice(r.strokeCount).every((p,i)=>p.getAttribute('d')===r.strokes[i].d),'stroke order at '+n);
  check($('prev').disabled===(n===0)&&$('next').disabled===(n===r.strokeCount),'button state at '+n);
  check($('stepText').textContent.includes(n+' / '+r.strokeCount+'画'),'step text at '+n);
 };
 check(data.complete&&Object.keys(data.characters).length===1026,'full dataset not loaded');
 check($('dataStatus').textContent.includes('1,026 / 1,026字'),'full status');
 check($('dataOptions').hidden,'import controls still visible');
 for(let g=1;g<=6;g++){
  document.querySelector('[data-grade="'+g+'"]').click();
  const seen=new Set();
  for(let page=0;;page++){
   for(const b of [...$('kanjiList').querySelectorAll('button[data-kanji]')]){
    const k=b.dataset.kanji,r=data.characters[k];
    try{
     check(!seen.has(k),'duplicate catalogue entry');seen.add(k);
     check(r&&r.grade===g&&b.dataset.ready==='true','missing/wrong grade');b.click();
     check($('selectedKanji').textContent===k,'wrong selected kanji');
     check(!$('strokePanel').hidden&&$('strokeUnavailable').hidden,'diagram unavailable');
     check($('strokeCount').textContent===r.strokeCount+'画','incorrect stroke count');position(r,0);
     const base=paths();
     for(let i=0;i<base.length;i++){
      const p=base[i],len=p.getTotalLength(),box=p.getBBox();
      check(p.getAttribute('d')===r.strokes[i].d&&Number.isFinite(len)&&len>0,'unrenderable path '+(i+1));
      if(box.x<0||box.y<0||box.x+box.width>109||box.y+box.height>109)result.outOfView.push({kanji:k,stroke:i+1});
     }
     for(let n=1;n<=r.strokeCount;n++){$('next').click();position(r,n);result.steps++;}
     $('prev').click();position(r,r.strokeCount-1);
     $('reset').click();position(r,0);
     $('all').click();position(r,r.strokeCount);
     $('reset').click();position(r,0);
     // Exercise the actual interval callback without waiting 650ms for every stroke.
     const set=window.setInterval,clear=window.clearInterval;let tick=null;
     try{
      window.setInterval=(cb,delay)=>{check(delay>0,'bad playback delay');tick=cb;return 987654;};
      window.clearInterval=id=>{if(id===987654)tick=null;else clear.call(window,id);};
      $('play').click();check(typeof tick==='function','playback did not start');
      for(let n=1;n<=r.strokeCount;n++){check(typeof tick==='function','playback stopped early');tick();position(r,n);result.playbackSteps++;}
      check(tick===null&&$('play').textContent==='自動再生','playback did not stop');
     }finally{if(tick)$('play').click();window.setInterval=set;window.clearInterval=clear;}
     check($('sourceLink').href.endsWith('/'+r.sourceFile),'wrong source link');
     check(!$('practiceOptions').hidden,'print unavailable');
     check(KanjiStudyCore.radicalKeys(r).length>0,'no radical classification');
     check(!!$('wordList').querySelector('.word-card'),'no grade-level words');
     $('allWords').click();check(!!$('wordList').querySelector('.word-card'),'no vocabulary');
     result.characters++;result.strokes+=r.strokeCount;
    }catch(e){result.failures.push({kanji:k,grade:g,error:e.message});}
   }
   if($('pageNext').disabled)break;
   $('pageNext').click();check(page<10,'pagination loop');
  }
  result.grades.push(seen.size);
 }
 check(result.grades.join()==='80,160,200,202,193,191','grade counts mismatch');
 check(localStorage.length===0&&sessionStorage.length===0,'unexpected browser storage');
 return result;
}
module.exports=auditPage;
