"use strict";
(()=>{const C=window.KotobaLearning,$=id=>document.getElementById(id);
 if(!C){$("selectionStatus").textContent="学習マップを 読みこめませんでした。";return;}
 const node=(tag,t,cls)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;if(cls)e.className=cls;return e;};
 const all=C.domains(),labels={picture:"絵・音",text:"文字",paper:"紙",all:"すべて"};
 const p=new URLSearchParams(location.search);let area=all.some(d=>d.id===p.get("area"))?p.get("area"):"all",style=["picture","text","paper"].includes(p.get("style"))?p.get("style"):"all",query=C.cleanQuery(p.get("q"));
 $("mapQuery").value=query;
 function syncUrl(){try{const url=new URL(location.href);for(const [k,v] of [["area",area==="all"?"":area],["style",style==="all"?"":style],["q",C.cleanQuery(query)]]){if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);}if(url.href!==location.href)history.replaceState(history.state,"",url.href);}catch(_){/* Filtering also works without URL updates. */}}
 function setQuery(value,focus=false){query=C.cleanQuery(value);$("mapQuery").value=query;render();if(focus)$("mapQuery").focus();}
 function card(a,current){const link=node("a",undefined,"activity-card");link.href=a.href;link.dataset.activity=a.id;link.dataset.formats=a.styles.join(" ");
  const visual=node("div",undefined,"activity-visual"),sample=node("span",a.sample);visual.setAttribute("aria-hidden","true");visual.append(sample);
  if(a.image){const img=document.createElement("img");img.alt="";img.loading="lazy";img.width=160;img.height=160;img.onerror=()=>img.remove();img.src=a.image;visual.append(img);}
  const copy=node("div",undefined,"activity-copy");copy.append(node("strong",a.title),node("span",a.desc,"desc"),node("span",a.styles.map(s=>labels[s]).join("・"),"format-note"));
  const related=C.areasFor(a.id).filter(d=>d.id!==current);if(related.length)copy.append(node("span","ほかの 領域："+related.map(d=>d.label).join("・"),"shared-note"));copy.append(node("span","教材を ひらく →","open-label"));link.append(visual,copy);return link;
 }
 function render(){const view=C.select(area,style,query),count=view.activities.length;$("clearFormat").hidden=style==="all";$("clearArea").hidden=area==="all";$("emptyTitle").textContent=view.query?"この ことばに 合う 教材が ないよ":"この 学び方の 教材は まだ ないよ";syncUrl();const courseParams=new URLSearchParams();if(area!=="all")courseParams.set("goal",area);if(style!=="all")courseParams.set("style",style);$("coursesEntry").href="./kotoba-courses.html"+(courseParams.size?"?"+courseParams.toString():"");$("clearQuery").disabled=!view.query;$("clearSearchEmpty").hidden=!view.query;for(const b of document.querySelectorAll("[data-query]"))b.setAttribute("aria-pressed",String(view.query===b.dataset.query));
  for(const b of document.querySelectorAll("button[data-area]")){b.setAttribute("aria-pressed",String(b.dataset.area===area));if(b.dataset.area!=="all"){const c=view.counts.find(x=>x.id===b.dataset.area);b.querySelector("small").textContent=c.count+"教材";}}
  for(const b of document.querySelectorAll("button[data-style]"))b.setAttribute("aria-pressed",String(b.dataset.style===style));
  $("selectionStatus").textContent=(area==="all"?"すべての 領域":all.find(d=>d.id===area).label)+" × "+labels[style]+(view.query?" × 「"+view.query+"」":"")+"： "+count+"教材";
  $("results").dataset.area=area;$("results").dataset.style=style;$("resultsTitle").textContent=area==="all"?"③ 教材を えらぼう":"③ "+all.find(d=>d.id===area).label+" 教材を えらぼう";
  $("resultCount").textContent=count+"教材（同じ 教材が 複数の 領域に 出ることが あります）";$("activityGroups").replaceChildren();$("empty").hidden=count!==0;$("showResults").textContent=count?count+"教材を みる ↓":"えらんだ 結果を みる ↓";
  for(const d of view.domains.filter(d=>d.activities.length)){const group=node("section",undefined,"domain-group");group.dataset.domain=d.id;const h=node("h3",undefined,"domain-title");h.id="domain-"+d.id;h.append(node("span",d.mark,"mini-mark"),node("span",d.label+"（"+d.activities.length+"教材）"));group.setAttribute("aria-labelledby",h.id);const grid=node("div",undefined,"activity-grid");for(const a of d.activities)grid.append(card(a,d.id));group.append(h,node("p",d.description,"domain-caption"),grid);$("activityGroups").append(group);}
 }
 for(const d of all){const b=node("button",undefined,"area-button");b.type="button";b.dataset.area=d.id;const copy=node("span",undefined,"area-copy");copy.append(node("strong",d.label),node("small",""));const mark=node("span",d.mark,"area-mark");mark.setAttribute("aria-hidden","true");b.append(mark,copy);b.onclick=()=>{area=d.id;render();};$("areaButtons").append(b);}
 $("allAreas").onclick=()=>{area="all";render();};for(const b of document.querySelectorAll("button[data-style]"))b.onclick=()=>{style=b.dataset.style;render();};
 $("reset").onclick=()=>{area="all";style="all";query="";$("mapQuery").value="";render();$("allAreas").focus({preventScroll:true});$("choose").scrollIntoView({block:"start",behavior:"auto"});};
 $("mapQuery").addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.isComposing&&e.keyCode!==229){e.preventDefault();$("showResults").click();}});
 $("mapQuery").addEventListener("input",e=>{if(e.isComposing)return;query=C.cleanQuery(e.target.value);render();});$("mapQuery").addEventListener("compositionend",e=>{query=C.cleanQuery(e.target.value);render();});$("clearQuery").onclick=()=>setQuery("",true);$("clearSearchEmpty").onclick=()=>setQuery("",true);for(const b of document.querySelectorAll("[data-query]"))b.onclick=()=>setQuery(b.dataset.query);
 $("clearArea").onclick=()=>{area="all";render();$("allAreas").focus();};
 $("clearFormat").onclick=()=>{style="all";render();$("formatButtons").querySelector('[data-style="all"]').focus();};$("showResults").onclick=()=>{$("resultsTitle").focus({preventScroll:true});$("results").scrollIntoView({block:"start",behavior:"auto"});};render();
})();
