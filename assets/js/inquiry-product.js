(function () {
  "use strict";
  const form = document.getElementById("inquiry-form");
  if (!form) return;
  const params = new URLSearchParams(location.search),
    e = form.elements;
  let verification, expiryTimer;
  const summary = document.getElementById("selected-product"),
    questions = document.getElementById("recommendation-fields");
  function display(item) {
    window.DMJInquiryProduct = item;
    if (![...e.product.options].some((o) => o.value === item.id))
      e.product.add(new Option(item.name, item.id));
    e.product.value = item.id;
    e.size.value = item.option;
    e.experience.selectedIndex = -1;
    e.setup.value = "";
    summary.hidden = false;
    questions.hidden = true;
    renderSummary(item);
    if(item.catalogProduct){const reference=DMJCommerce.inquiryReference(item.catalogProduct,item.option);e.note.maxLength=Math.max(1,600-reference.length-1);}
    form.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function renderSummary(item) {
    document.getElementById("selected-product-text").textContent = [
      item.name,
      item.option,
      item.price ? "₩" + Number(item.price).toLocaleString("ko-KR") : null,
      item.freeShipping ? "이번 주 중고 핫딜 · 배송비 무료" : null,
      item.promotion ? item.promotion.title+" · "+item.promotion.deadlineLabel+" · "+item.promotion.allocationLabel+" · "+item.promotion.deliveryLabel+" · "+item.promotion.confirmationLabel : null,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  async function lookupOutlet(id) {
    await DMJAuth._ensureClient();
    const r = await DMJAuth._supabase().rpc("outlet_catalog");
    if (r.error) throw Error();
    return r.data?.find(i=>i.id===id);
  }
  function shipping(row) {
    const item=window.DMJInquiryProduct, deal=window.DMJWeeklyDeal;
    if(!item?.outlet)return false;
    clearTimeout(expiryTimer);
    item.freeShipping=deal?.eligible(row)===true;
    if(item.freeShipping){
      const until=Math.min(deal.end,row.promo_end?Date.parse(row.promo_end):Infinity);
      expiryTimer=setTimeout(()=>shipping(null),Math.max(0,until-Date.now()));
    }
    renderSummary(item);
    form.dispatchEvent(new Event("input",{bubbles:true}));
    return item.freeShipping;
  }
  window.DMJRecheckWeeklyShipping = async () => {
    const item=window.DMJInquiryProduct, deal=window.DMJWeeklyDeal;
    if(!item?.outlet)return false;
    if(!deal?.weekly(Date.now()))return shipping(null);
    if(!verification)verification=(async()=>{
      let timeout;
      try{
        const row=await Promise.race([lookupOutlet(item.id),new Promise(resolve=>{timeout=setTimeout(resolve,4500);})]);
        return shipping(row);
      }catch(_){return shipping(null);}
      finally{clearTimeout(timeout);verification=null;}
    })();
    return verification;
  };
  window.addEventListener("focus",window.DMJRecheckWeeklyShipping);
  window.addEventListener("pageshow",e=>{if(e.persisted)window.DMJRecheckWeeklyShipping();});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)window.DMJRecheckWeeklyShipping();});
  const legacy = params.get("note") || "",
    legacyId = legacy.match(/상품번호\s+([0-9a-f-]{36})$/i),
    outlet =
      params.get("outlet") ||
      legacyId?.[1] ||
      (/^[0-9a-f-]{36}$/i.test(window.DMJInquiryDraftProduct?.product || "")
        ? window.DMJInquiryDraftProduct.product
        : null),
    product = params.get("product") || window.DMJInquiryDraftProduct?.product,
    size = (
      params.get("size") ||
      window.DMJInquiryDraftProduct?.size ||
      ""
    ).slice(0, 80);
  window.DMJInquiryProductPending = !!outlet || !!(product && size);
  (async () => {
    try {
      if (outlet && /^[0-9a-f-]{36}$/i.test(outlet)) {
        const safe = new URL(location.href);
        safe.search = "";
        safe.hash = "";
        safe.searchParams.set("outlet", outlet);
        history.replaceState(null, "", safe);
        if (legacyId) e.note.value = "";
        const item=await lookupOutlet(outlet);
        if (!item || (item.sale_status && item.sale_status!=="available")) throw Error();
        display({
          id: item.id,
          name: item.title,
          option: item.size || "",
          price: item.price_krw,
          outlet: true,
          freeShipping: window.DMJWeeklyDeal?.eligible(item) === true,
        });
        shipping(item);
      } else if (product && size) {
        const elementOffer = product === "takoon-element-hd";
        const r = await fetch(elementOffer ? "data/element-hd-offer.json" : "data/commerce.json", { cache: "no-cache" });
        if (!r.ok) throw Error();
        const data = await r.json();
        const item = elementOffer
          ? (data.id === product && !data.publicHidden ? data : null)
          : data.products?.find((p) => p.id === product && !p.publicHidden);
        if(item?.id === 'wip-wing-wind-pro-harness' && size === 'S-M'){
          const offer=await window.DMJWindProOffer;
          if(offer)item.promotion={...offer,endsAt:'9999-12-31T00:00:00Z'};
        }
        const variant = item?.retailVariants?.find((v) => v.option === size);
        if (variant || item?.options?.includes(size))
          display({
            id: item.id,
            name: item.name,
            option: size,
            price: DMJCommerce.selectedRetailPrice([item], item.id, size),
            promotion: DMJCommerce.activePromotion(item),
            catalogProduct: item,
          });
      }
    } catch {
      document.getElementById("inquiry-save-status").textContent =
        "선택한 상품을 확인하지 못했습니다. 제품을 다시 선택하거나 카카오채널에서 알려 주세요.";
    } finally {
      window.DMJInquiryProductPending = false;
    }
  })();
})();
