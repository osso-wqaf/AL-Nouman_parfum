import zipfile, xml.etree.ElementTree as ET, json, re

z = zipfile.ZipFile(r'c:\Users\ossowq\Desktop\نشرة اسعار  قابلة للتعديل.xlsx')
ns = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}

ss_xml = z.read('xl/sharedStrings.xml')
ss_root = ET.fromstring(ss_xml)
strings = []
for si in ss_root.findall('s:si', ns):
    text = ''
    for t in si.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t'):
        if t.text:
            text += t.text
    strings.append(text)

sheet_xml = z.read('xl/worksheets/sheet1.xml')
sheet_root = ET.fromstring(sheet_xml)
rows = sheet_root.findall('.//s:row', ns)

def col_letter(ref):
    return re.match(r'[A-Z]+', ref).group()

products = []
for row in rows[3:]:
    data = {}
    for c in row.findall('s:c', ns):
        ref = c.get('r')
        col = col_letter(ref)
        t = c.get('t')
        v = c.find('s:v', ns)
        val = v.text if v is not None else ''
        if t == 's':
            val = strings[int(val)] if val else ''
        data[col] = val
    
    name = data.get('A', '').strip()
    price = data.get('B', '').strip()
    if name and price:
        try:
            p = float(price)
            products.append({'name': name, 'price': round(p * 1000, 1)})
        except:
            pass

with open(r'd:\al-noman perfume\data.json', 'w', encoding='utf-8') as f:
    json.dump(products, f, ensure_ascii=False, indent=2)

print(f'Saved {len(products)} products')
prices = [p['price'] for p in products]
print(f'Price range: {min(prices)} - {max(prices)}')
print(f'Sample: {products[:3]}')
