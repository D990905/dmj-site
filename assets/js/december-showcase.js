(() => {
'use strict';
const hot = document.querySelector('#dmj-weekly-deals'), boom = document.querySelector('#dmj-hybrid-feature');
if (!hot || !boom || typeof hot.showModal !== 'function') return;
const wind=document.getElementById('dmj-wind-pro-feature');
const O = window.DMJOutlet, {start,weekly,eligible} = window.DMJWeeklyDeal;
const monthEnd = Date.parse('2027-01-01T00:00:00+09:00');
const shown = 'dmj-december-home-20261214-shown', dismissed = 'dmj-december-home-20261214-dismissed';
const get = (area, key) => { try { return window[area].getItem(key); } catch (_) { return null; } };
const put = (area, key, value) => { try { window[area].setItem(key,value); } catch (_) {} };
const notes = {
 '86aa99a6-e1fd-4050-abc2-4a5b88478ddf':'무상 AS 불가',
 '43c9cb9a-795a-4146-82d4-749ebe8822b4':'뒤쪽 붐 부착 프로토타입',
 '407f94b6-b768-42b4-b693-47631ad604a4':'뒤쪽 붐 부착 프로토타입'
};
const text = (tag, cls, str) => { const e=document.createElement(tag); if(cls)e.className=cls; if(str)e.textContent=str; return e; };
const link = (str,href,cls) => { const a=text('a',cls,str); a.href=href; return a; };
let opener=null, busy=false, goingNext=false, checking=false, timer, poll, activeKey='';
const keyFor=items=>JSON.stringify(items.map(i=>[i.id,i.title,i.price_krw,i.original_price_krw,i.media]));
function endDeals(){if(hot.open){hot.querySelector('[data-hot-items]').replaceChildren();next();}}
function watchDeals(items){
 activeKey=keyFor(items);
 const expiry=Math.min(window.DMJWeeklyDeal.end,...items.map(i=>i.promo_end?Date.parse(i.promo_end):Infinity));
 clearTimeout(timer);
 timer=setTimeout(refreshDeals,Math.max(0,expiry-Date.now()));
 if(!poll)poll=setInterval(refreshDeals,30000);
}
async function refreshDeals(){
 if(!hot.open)return;
 if(!weekly(Date.now())){endDeals();return;}
 if(checking||document.hidden)return;
 checking=true;
 try{
  const r=await Promise.race([O.listings(),after(7000,null)]);
  if(!hot.open)return;
  const items=r?.items.filter(i=>eligible(i,Date.now())).sort((a,b)=>O.numericDiscount(b)-O.numericDiscount(a))||[];
  if(!items.length){endDeals();return;}
  if(activeKey!==keyFor(items)){
   const urls=await Promise.race([O.signed(r.client,O.cardMedia(items)).catch(()=>({})),after(2200,{})]);
   if(!hot.open)return;
   const current=items.filter(i=>eligible(i,Date.now()));
   if(!current.length){endDeals();return;}
   render(current,urls); watchDeals(current);
  }else watchDeals(items);
 }catch(_){endDeals();}
 finally{checking=false;}
}
window.addEventListener('focus',refreshDeals);
window.addEventListener('pageshow',e=>{if(e.persisted)refreshDeals();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDeals();});
function display(d){
 if (document.querySelector('dialog[open]')) return false;
 d.showModal(); document.documentElement.classList.add('dmj-campaign-open');
 d.querySelector('h2')?.focus();
 return true;
}
function render(items, urls){
 const box=hot.querySelector('[data-hot-items]');
 box.replaceChildren();
 items.forEach(i=>{
  const a=text('article','dmj-deal-card'), key=encodeURIComponent(i.id), detail='outlet-product.html?id='+key;
  const first=(i.media||[]).find(m=>m.type==='image'), src=first && O.safeURL(urls[first.path] || first.url || '');
  if(src){const image=link('',detail,'dmj-deal-image'),img=text('img');img.src=src;img.alt=i.title;img.loading='lazy';image.append(img);a.append(image);}
  const body=text('div','dmj-deal-body'), title=text('h3');
  title.append(link(i.title,detail,'dmj-deal-title')); body.append(text('span','dmj-deal-tag',Math.round(O.numericDiscount(i)*1000)/10+'% 할인'),title);
  const amount=text('p','dmj-deal-price'); amount.append(text('del','',O.money(Number(i.original_price_krw))),text('strong','',O.money(Number(i.price_krw)))); body.append(amount);
  if(notes[i.id])body.append(text('p','dmj-deal-note',notes[i.id]));
  body.append(link('무료배송 구매 문의 ↗','inquiry.html?outlet='+key,'dmj-deal-cta'));
  a.append(body);box.append(a);
 });
}
const after = (ms, fallback) => new Promise(resolve=>setTimeout(()=>resolve(fallback),ms));
async function begin(force,origin,skipWind=false){
 if(busy||document.querySelector('dialog[open]'))return;
 const now=Date.now();
 if(!force&&(now<start||get('sessionStorage',shown)||Number(get('localStorage',dismissed))>now))return;
 opener=origin||document.activeElement; busy=true;
 try{
  if(!skipWind&&wind&&await Promise.race([window.DMJWindProOffer||Promise.resolve(null),after(2500,null)])){
   if(display(wind))put('sessionStorage',shown,'1'); return;
  }
  if(now>=monthEnd&&!force)return;
  let deals=[];
  if(weekly(now)&&O){
   try{
    const r=await Promise.race([O.listings(),after(7000,null)]);
    if(r){
     deals=r.items.filter(i=>eligible(i,Date.now())).sort((a,b)=>O.numericDiscount(b)-O.numericDiscount(a));
     if(deals.length){
      const urls=await Promise.race([O.signed(r.client,O.cardMedia(deals)).catch(()=>({})),after(2200,{})]);
      deals=deals.filter(i=>eligible(i,Date.now()));
      if(deals.length)render(deals,urls);
     }
    }
   }catch(_){}
  }
  if(display(deals.length?hot:boom)){put('sessionStorage',shown,'1');if(deals.length)watchDeals(deals);}
 }finally{busy=false;}
}
function next(){goingNext=true;hot.close();}
function closeAll(d){goingNext=false;d.close();}
for(const d of [hot,boom]){
 d.querySelector('[data-campaign-close]').addEventListener('click',()=>d===hot?next():closeAll(d));
 d.querySelector('[data-campaign-dismiss]').addEventListener('click',()=>{put('localStorage',dismissed,String(Date.now()+86400000)); closeAll(d);});
 d.addEventListener('cancel',()=>{goingNext=false;});
 d.addEventListener('close',()=>{
  if(d===hot){clearTimeout(timer);clearInterval(poll);poll=null;}
  if(d===hot&&goingNext){goingNext=false;if(display(boom))return;}
  document.documentElement.classList.remove('dmj-campaign-open'); if(opener?.isConnected)opener.focus();
 });
}
hot.querySelector('[data-campaign-next]').addEventListener('click',next);
document.querySelectorAll('[data-dmj-campaign-open]').forEach(el=>el.addEventListener('click',()=>begin(true,el)));
if(wind){
 let showNext=false;
 wind.querySelector('[data-campaign-close]').addEventListener('click',()=>wind.close());
 wind.querySelector('[data-campaign-next]').addEventListener('click',()=>{showNext=true;wind.close();});
 wind.querySelector('[data-campaign-dismiss]').addEventListener('click',()=>{put('localStorage',dismissed,String(Date.now()+86400000));wind.close();});
 wind.addEventListener('close',()=>{
  document.documentElement.classList.remove('dmj-campaign-open');
  if(showNext){showNext=false;if(Date.now()<monthEnd){begin(true,opener,true);return;}}
  if(opener?.isConnected)opener.focus();
 });
}
begin(false);
})();