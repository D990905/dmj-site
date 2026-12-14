(() => {
'use strict';
const start=Date.parse('2026-12-14T00:00:00+09:00'), end=Date.parse('2026-12-21T00:00:00+09:00');
const weekly=now=>now>=start&&now<end;
function eligible(i, now=Date.now()){
 const p=Number(i?.price_krw), r=Number(i?.original_price_krw);
 return weekly(now)&&i?.category==='used'&&i.sale_status==='available'&&Number(i.available)>0&&
 (!i.promo_start||Date.parse(i.promo_start)<=now)&&(!i.promo_end||Date.parse(i.promo_end)>now)&&
 Number.isSafeInteger(p)&&Number.isSafeInteger(r)&&p>0&&r>p&&p*5<=r*2;
}
window.DMJWeeklyDeal={start,end,weekly,eligible};
})();