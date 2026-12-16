(() => {
'use strict';
const root=document.currentScript.dataset.root||'';
const effective=fetch(root+'data/wip-wind-pro-offer.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(o=>o?.enabled===true&&o.id==='wip-wing-wind-pro-harness'&&o.option==='S-M'&&o.priceKRW>0&&o.limit>0?o:null).catch(()=>null);
window.DMJWindProOffer=effective;
const won=n=>'₩'+n.toLocaleString('ko-KR');
effective.then(o=>{
 if(!o)return;
 document.querySelectorAll('[data-wind-promo-regular]').forEach(n=>n.textContent=won(o.regularPriceKRW));
 document.querySelectorAll('[data-wind-promo-price]').forEach(n=>n.textContent=won(o.priceKRW));
 document.querySelectorAll('[data-wind-promo-limit]').forEach(n=>n.textContent=o.allocationLabel+' · '+o.deliveryLabel);
 document.querySelectorAll('[data-wind-promo-active]').forEach(n=>n.hidden=false);
 const detail=document.querySelector('#detail-option option[value="S-M"]');
 if(document.querySelector('[data-wind-product-detail]')&&detail){
  detail.dataset.priceKrw=String(o.priceKRW);
  document.getElementById('detail-option').dispatchEvent(new Event('change'));
  document.querySelector('[data-wind-option-price]').textContent=won(o.priceKRW)+' · '+o.deliveryLabel;
 }
});
})();
