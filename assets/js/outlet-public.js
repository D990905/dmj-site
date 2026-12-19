(async function(){'use strict';const O=DMJOutlet,$=id=>document.getElementById(id);let items=[],urls={},kind='all',busy=false,lastCatalog='';const id=new URLSearchParams(location.search).get('id');
 const windsurfIds=new Set(["21af2fe5-581d-4b4f-8d06-3c7ede7d1962","f8d229d1-a844-48f3-8231-936bb7f34444","a7dd5fec-2cce-40e0-a2f5-33d1f2b6e760"]);
 const pinnedPriority=new Map([["7a5a596d-c939-459a-baf1-c04131cfb42b",-2],["019486d7-f321-4fd5-902a-613d340793e1",-1]]);
 function displayPriority(item){
  const title=(item.title||'').trim();
  if(pinnedPriority.has(item.id))return pinnedPriority.get(item.id);
  if(windsurfIds.has(item.id)||/윈드서핑|\bwindsurf(?:ing)?\b/i.test(title))return 4;
  if(/^M1(?:-?X)?(?:\s|$)/i.test(title))return 0;
  if(/^M1-?[RL](?:\s|$)/i.test(title))return 1;
  if(/\bSONIC\b/i.test(title))return 3;
  return 2;
 }
 function isAccessory(item){
  if(['accessory','accessories'].includes(item.gear_type)||['accessory','accessories'].includes(item.product_type)||item.category==='accessory')return true;
  return /액세서리|악세서리|하네스|하니스|허리\s*벨트|윙\s*벨트|웨이스트\s*벨트|리시|리쉬|보드\s*백|장비\s*가방|풋\s*스트랩|헬멧|임팩트\s*(?:베스트|조끼)|손\s*펌프|충전식\s*펌프|에어\s*펌프|\b(?:accessor(?:y|ies)|harness|leash|(?:waist|wing)\s*belt|(?:board|gear)\s*bag|foot\s*straps?|helmet|impact\s*vest|hand\s*pump)\b/i.test(item.title||'');
 }
 function matchesKind(item,filter){return filter==='all'||(filter==='accessory'?isAccessory(item):O.uses(item).includes(filter));}
 function render(){if($('outlet-detail')){const item=items.find(i=>i.id===id);if(!item){$('outlet-status').textContent='현재 공개 중인 상품이 없습니다. 전체 목록에서 다른 장비를 확인해 주세요.';$('outlet-detail').replaceChildren();return}document.title=item.title+' | DMJ 아울렛';$('outlet-status').textContent='';$('outlet-detail').replaceChildren(O.detail(item,urls));return}
 const query=$('outlet-search').value.trim().toLowerCase(),sort=$('outlet-sort').value;
 const list=items.filter(i=>matchesKind(i,kind)&&($('show-sold').checked||i.sale_status!=='sold')&&[i.title,i.brand,i.model_year,i.size].join(' ').toLowerCase().includes(query));
 if(sort==='display')list.sort((a,b)=>displayPriority(a)-displayPriority(b));else if(sort==='discount')list.sort((a,b)=>(O.numericDiscount(b)??-1)-(O.numericDiscount(a)??-1));else if(sort==='low'||sort==='high')list.sort((a,b)=>(a.price_krw-b.price_krw)*(sort==='low'?1:-1));$('outlet-grid').replaceChildren(...list.map(i=>O.card(i,urls)));$('outlet-status').textContent=list.length+'개 상품';$('outlet-empty').hidden=!!list.length;$('outlet-empty').querySelector('h2').textContent=items.length?'조건에 맞는 상품이 없습니다.':'등록된 상품을 준비 중입니다.';
 }
 async function load(){if(busy)return;busy=true;try{const r=await O.listings();items=r.items;const visible=$('outlet-detail')?items.filter(i=>i.id===id):items;Object.assign(urls,await O.signed(r.client,$('outlet-detail')?visible.flatMap(i=>i.media):O.cardMedia(visible)));const snapshot=JSON.stringify(items);if(snapshot!==lastCatalog){lastCatalog=snapshot;render();document.querySelectorAll('.outlet-card-photo img').forEach((im,n)=>{if(n<3){im.loading='eager';im.fetchPriority=n===0?'high':'auto'}})}}catch(e){$('outlet-status').textContent=e.message}finally{busy=false}}
 document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{kind=b.dataset.kind;document.querySelectorAll('[data-kind]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()});for(const key of ['outlet-search','outlet-sort','show-sold'])$(key)?.addEventListener('input',render);await load();setInterval(()=>{if(!document.hidden&&!document.querySelector('dialog[open]'))load()},60000);
})();
