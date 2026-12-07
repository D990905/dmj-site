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
card_classes={'product-card','sku-card','best-for','brand-card','item-card','reco-card','cross-sell-card'}
for p in root.rglob('*.html'):
    rel=p.relative_to(root).as_posix()
    if rel.startswith(('admin/','riding-dashboard/','riding-dashboard-v2/')):
        continue
    source=p.read_text(errors='strict')
    if not re.search(r'takoon|타쿤|tkn-',source,re.I):
        continue
    doc=html.document_fromstring(source,parser=html.HTMLParser(encoding='utf-8'))
    modified=False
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
assert not (root/'takoon.html').exists()
assert not (root/'takoon-2027-boards.html').exists()
assert not list((root/'products/takoon').glob('*.html'))
assert any(p['brand']=='levitaz' for p in commerce['products'])
for name in ('index.html','catalog.html','genre/board.html','genre/foil.html','inquiry.html'):
    d=html.parse(str(root/name))
    assert not any(blocked(v) for v in d.xpath('//@href')),name
print(f'Takoon pause staged; {len(commerce["products"])} non-Takoon retail items retained')
