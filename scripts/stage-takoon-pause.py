"""Temporary Takoon storefront pause. Operates on the Pages staging copy only."""
from pathlib import Path
import json
import re
import subprocess
import sys
from urllib.parse import unquote
from lxml import html, etree

root = Path(sys.argv[1]).resolve()
assert root.name == '_site' and (root / 'catalog.html').is_file()
brand = re.compile(r'takoon|타쿤', re.I)
sku = re.compile(r'^(?:takoon(?:[-_]|$)|tkn[-_])', re.I)
route = re.compile(r'(?:^|/)(?:products/takoon(?:/|\.html)|takoon(?:-2027-boards)?\.html)(?:$|[/?#]|(?<=/))', re.I)
def blocked(url):
    url = unquote(url or '')
    return bool(route.search(url) or re.search(r'(?:[?&](?:brand|product|sku|note|id)=)(?:takoon\b|tkn[-_]|타쿤)', url, re.I))
def read(name):
    return json.loads((root / 'data' / name).read_text())
def write(name, value):
    (root / 'data' / name).write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n')
commerce = read('commerce.json')
commerce['brands'].pop('takoon',None)
commerce['products'] = [p for p in commerce['products'] if not brand.search(p.get('brand',''))]
write('commerce.json',commerce)
products = read('products.json')
hidden_ids=set()
for category in ('wings','foils','boards','accessories'):
    for key,p in list(products[category].items()):
        if sku.search(key) or brand.search(p.get('brand','')) or blocked(p.get('page_url','')):
            hidden_ids.add(key)
            del products[category][key]
write('products.json', products)
(root/'data/products.js').write_text('window.DMJ_PRODUCTS_INLINE = '+json.dumps(products,ensure_ascii=False)+';\n')
phase = read('products_phase11.json')
phase['skus'] = [p for p in phase['skus'] if not brand.search(p.get('brand',''))]
write('products_phase11.json',phase)
matrix=read('equipment_matrix.json')
def redact(x):
    if isinstance(x,dict):
        return {k:redact(v) for k,v in x.items()}
    if isinstance(x,list):
        return [redact(v) for v in x if not (isinstance(v,str) and (sku.search(v) or v in hidden_ids))]
    if isinstance(x,str):
        if sku.search(x) or x in hidden_ids:
            return None
        if brand.search(x) or re.search(r'\btkn-', x, re.I):
            return ''
    return x
matrix['entries'] = [redact(e) for e in matrix['entries']]
write('equipment_matrix.json', matrix)
subprocess.run(['node', str(root/'data/build_matrix_inline.js')], check=True)
for name in ('takoon-full-spec.json','takoon-source-copy.json'):
    (root/'data'/name).unlink(missing_ok=True)
for path in [root/'takoon.html',root/'takoon-2027-boards.html',root/'products/takoon.html',*(root/'products/takoon').rglob('*')]:
    if path.is_file():
        path.unlink()
for name in ('sitemap.xml',):
    path=root/name
    doc=etree.parse(str(path))
    for loc in doc.xpath('//*[local-name()="loc"]'):
        if blocked(loc.text):
            loc.getparent().getparent().remove(loc.getparent())
    doc.write(str(path), encoding='UTF-8',xml_declaration=True)
def remove(node):
    if node.getparent() is not None:
        node.drop_tree()
# Change recommendations only in the deployed copy. Keep the approved source
# guides and product records intact so ending the pause restores their wording.
guide_edits = {
    "women/index.html": [
        [
            "PPC M2 4.0/4.5, Takoon V4 4.0이 light wind에서도 제어 가능한 forgiveness를 제공합니다.",
            "예를 들어 PPC M2 4.0/4.5 등에서 체중과 바람에 맞는 크기를 고르세요."
        ],
        [
            "작은 사이즈 (Takoon Cruise 4'8\" / Glide Midlength 5'2\")",
            "체중과 라이딩 단계에 맞는 짧고 다루기 쉬운 보드"
        ],
        [
            "Levitaz · PPC · Takoon · WIP — 네 가지 브랜드 라인업에서",
            "Levitaz · PPC · WIP 장비 중"
        ],
        [
            " + Takoon Cruise 4'8\" + ",
            " + 체중에 맞는 입문 보드 + "
        ],
        [
            " 또는 Takoon V4 4.0/4.5 추가",
            ""
        ],
        [
            "Glide Midlength 5'2\"로 보드 down-size.",
            "기본 라이딩이 안정되면 더 작은 보드를 검토하세요."
        ],
        [
            "wave 보드 (Takoon Prosurf) 또는 downwind 보드 (Ultra Glide) 전문 분야 추가.",
            "웨이브나 다운윈드 등 원하는 종목에 맞춰 전용 보드를 검토하세요."
        ]
    ],
    "junior/index.html": [
        [
            "<p class=\"faq-item__a\">아닙니다. wing 2.5-3.5m² · 짧은 mast (Levitaz 76cm) · 작은 board (Takoon Cruise 4'8\") 라인업이 있어 <strong>25-55kg 체중 범위</strong>까지 cover합니다. 정확한 사이즈는 1:1 컨설팅에서 자녀 체중·신장 기준으로 산출</p>",
            "<p class=\"faq-item__a\">그렇지 않습니다. 체중과 키에 맞춰 작은 윙, 짧은 마스트, 안정적인 보드를 고르는 게 중요합니다. 정확한 사이즈는 자녀의 체중·신장과 강습 환경을 기준으로 상담해 주세요.</p>"
        ],
        [
            " (PPC M2 small / Takoon V4 small)",
            ""
        ],
        [
            "Board Takoon Cruise 4'8\"",
            "체중과 숙련도에 맞는 입문 보드"
        ]
    ],
    "family/index.html": [
        [
            "Takoon Glide 5'6\"",
            "체중과 숙련도에 맞는 프리라이드 보드"
        ],
        [
            "Takoon Cruise 5'2\"",
            "안정적인 입문 보드"
        ],
        [
            "Takoon V4 3.5 / 4.0",
            "체중과 풍속에 맞는 소형 윙"
        ],
        [
            "Takoon Cruise 5'0\"",
            "체중에 맞는 입문 보드"
        ],
        [
            "Takoon Glide Midlength 5'6\"",
            "안정적인 미드렝스 보드"
        ],
        [
            "Takoon Glide 5'4\"",
            "숙련도에 맞는 프리라이드 보드"
        ],
        [
            "Takoon V4 3.0 / 3.5",
            "체중과 풍속에 맞는 소형 윙"
        ],
        [
            "Takoon Cruise 4'8\"",
            "체중에 맞는 입문 보드"
        ]
    ],
    "genre/board.html": [
        [
            "단무지 윙포일 보드 라인업 — Takoon Cruise·Slide·Glide·Ultra Glide·Prosurf + Levitaz Boom FS 63/83/95. 9 SKU 입문~선수 sinker 한 페이지.",
            "단무지 윙포일 보드 안내 — 현재 공개 중인 Levitaz BOOM Free Series와 보드 선택 가이드"
        ],
        [
            "단무지 보드 라인업 — Takoon 6 보드 + Levitaz Boom FS 3 sinker",
            "단무지 윙포일 보드 안내"
        ],
        [
            "<p class=\"section-head__lead\">Cruise (입문 5'6~6'0 · 75-125L) → Slide (parawing·일반 wing cross) → Glide Midlength (Wing/DW/SUP hybrid) → Glide (중급-상급 freeride 표준). 한 보드로 학습 곡선 절반</p>",
            "<p class=\"section-head__lead\">입문용은 안정성과 부피, 다목적 보드는 주로 타는 환경과 운반 편의성을 기준으로 비교하세요.</p>"
        ]
    ]
}
card_classes={'product-card','sku-card','best-for','brand-card','item-card','reco-card','cross-sell-card'}
for p in root.rglob('*.html'):
    rel=p.relative_to(root).as_posix()
    if rel.startswith(('admin/','riding-dashboard/','riding-dashboard-v2/')):
        continue
    source=p.read_text(errors='strict')
    if rel != '404.html' and not re.search(r'takoon|타쿤|tkn-',source,re.I):
        continue
    if rel=='404.html':
        source=source.replace('네 가지 브랜드 둘러보기','장비 둘러보기')
    for before, after in guide_edits.get(rel, []):
        assert before in source, (rel, before)
        source = source.replace(before, after)
    doc=html.document_fromstring(source,parser=html.HTMLParser(encoding='utf-8'))
    modified=rel in guide_edits
    if rel in ('women/index.html','junior/index.html'):
        cards=doc.xpath('//article[contains(concat(" ",normalize-space(@class)," ")," gear-card ")]')
        paused=[card for card in cards if brand.search(card.text_content())]
        assert len(paused)==2, rel
        for card in paused:
            remove(card)
    if rel=='catalog.html':
        for section in doc.xpath('//*[@data-catalog-brand="takoon"]'):
            remove(section)
            modified=True
    if rel=='404.html':
        from urllib.parse import urlsplit
        for el in doc.xpath('//*[@href or @src]'):
            for attr in ('href','src'):
                value=el.get(attr,'')
                if value and not value.startswith(('/', '#', '?')) and not urlsplit(value).scheme:
                    el.set(attr,'/'+value)
                    modified=True
    for el in list(doc.xpath('//*[@href or @data-brand or @data-brand-filter or @data-product or @data-product-id or @value]')):
        if el.getroottree().getroot() is not doc:
            continue
        tags=[el, *el.iterancestors()]
        href=el.get('href','')
        is_hit=blocked(href) or any(sku.search(el.get(a,'')) for a in ('data-brand','data-brand-filter','data-product','data-product-id','value'))
        if not is_hit and el.tag in ('a','option','button'):
            label=el.text_content().strip()
            is_hit=bool(brand.fullmatch(label) or (el.tag=='option' and brand.search(label)))
        if not is_hit:
            continue
        owner=next((a for a in tags if set(a.get('class','').split()) & card_classes or a.tag=='article' or a.get('id')=='flare-v2-preview'),None)
        if owner is None:
            owner=next((a for a in tags if a.tag=='li' and len(a.xpath('.//a'))==1),el)
        remove(owner)
        modified=True
    for el in list(doc.xpath('//main//h2 | //main//h3 | //main//p')):
        value=el.text_content().strip()
        if not brand.search(value):
            continue
        # Avoid rewording instruction and history; strip text that showcases a named brand from shop landing and curation pages.
        if rel in ('index.html','index.new.html','catalog.html') or rel.startswith(('genre/','style/')):
            if el.tag=='p' and 'cons-hero__lead' in el.get('class',''):
                el.clear(keep_tail=True)
                el.set('class','cons-hero__lead')
                el.text='현재 공개 중인 윙포일 장비를 확인하세요.'
            else:
                remove(el)
            modified=True
    if modified:
        p.write_bytes(html.tostring(doc,encoding='UTF-8',method='html',doctype='<!DOCTYPE html>'))
for rel in ('women/index.html','junior/index.html','family/index.html'):
    guide=html.parse(str(root/rel))
    for el in guide.xpath('//article[contains(@class,"gear-card")] | //p | //li'):
        assert not re.search(r'\b(?:Takoon|Cruise|Glide Midlength|Ultra Glide|Prosurf)\b|타쿤',el.text_content(),re.I), (rel,el.text_content().strip())
    assert any('PPC' in a.text_content() for a in guide.xpath('//a')), rel
catalog=html.parse(str(root/'catalog.html'))
assert not catalog.xpath('//*[@data-catalog-brand="takoon"]')
recovery=html.parse(str(root/'404.html'))
for recovery_url in ('/','/catalog.html','/inquiry.html'):
    assert recovery_url in recovery.xpath('//@href'), recovery_url
assert not (root/'takoon.html').exists()
assert not (root/'takoon-2027-boards.html').exists()
assert not list((root/'products/takoon').glob('*.html'))
assert any(p['brand']=='levitaz' for p in commerce['products'])
for name in ('index.html','catalog.html','genre/board.html','genre/foil.html','inquiry.html'):
    d=html.parse(str(root/name))
    assert not any(blocked(v) for v in d.xpath('//@href')),name
print(f'Takoon pause staged; {len(commerce["products"])} non-Takoon retail items retained')
