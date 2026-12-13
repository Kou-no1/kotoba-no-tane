"use strict";
(()=>{const C=window.KotobaBooks,$=id=>document.getElementById(id);if(!C){$("bookError").hidden=false;return;}
 const el=(tag,t,cls)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;if(cls)e.className=cls;return e;};
 function link(text,url,cls){const a=el("a",text,cls);a.href=url;return a;}
 function external(text,url,kind){const a=link(text,url,"external-offer");a.dataset.offer=kind;a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";a.target="_blank";return a;}
 for(const b of C.catalogue()){
  const card=el("article",undefined,"book-card");card.dataset.book=b.id;
  const summary=el("div",undefined,"book-summary"),cover=el("div",undefined,"book-cover"),copy=el("div");cover.setAttribute("aria-hidden","true");cover.append(el("small","まなびたね"),el("span","WORK "+b.number,"book-number"),el("strong",b.title),el("small","A4　冊子イメージ"));
  const h=el("h3",b.title,"book-title");h.id="book-"+b.id;card.setAttribute("aria-labelledby",h.id);copy.append(h,el("p",b.lead,"book-lead"),el("p",b.description),el("p",b.forms+"種類・本編"+b.pages+"ページ","book-count"));summary.append(cover,copy);card.append(summary);
  const examples=el("div",undefined,"examples");examples.setAttribute("aria-label","教材の例");for(const x of b.example)examples.append(el("span",x));card.append(examples,el("p",b.note,"book-note"));
  const free=el("section",undefined,"book-links");free.append(el("h3","今すぐ無料で試す"));const list=el("div",undefined,"free-links");for(const a of [b.learning,...b.works])list.append(link(a.label+" →",a.href,"book-link"));free.append(list,el("p","個別のプリントを開いて印刷できます。冊子PDFのダウンロードとは別です。","book-note"));card.append(free);
  const offers=C.resolve(b.id),section=el("section",undefined,"offer-section"),grid=el("div",undefined,"offer-grid"),trial=el("div",undefined,"offer-cell"),purchase=el("div",undefined,"offer-cell");
  trial.append(el("h3","無料体験版PDF（"+b.trialPages+"ページ）"));if(offers.trial)trial.append(external("体験版PDFを開く",offers.trial.url,"trial"));else trial.append(el("p","公開準備中","offer-state"));
  purchase.append(el("h3","本編冊子・note"));if(offers.purchase){purchase.append(el("p",offers.purchase.priceYen.toLocaleString("ja-JP")+"円","offer-state"),external("noteの販売ページへ",offers.purchase.url,"purchase"));}else purchase.append(el("p","販売準備中・価格未定","offer-state"));grid.append(trial,purchase);section.append(grid);card.append(section);$("books").append(card);
 }
 const p=new URLSearchParams(location.search),id=p.get("book");if(C.catalogue().some(b=>b.id===id)){const target=$("book-"+id);target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"start",behavior:"auto"});}
})();
