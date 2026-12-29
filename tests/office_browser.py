"""Browser DOM/ZIP extraction with real OOXML fixture bytes, no network or navigation."""
import io,zipfile,base64,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
def fixture(files):
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
        for k,v in files.items():z.writestr(k,v)
    return base64.b64encode(out.getvalue()).decode()
doc=fixture({'word/document.xml':'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Approved budget ₹80,000</w:t></w:r></w:p><w:tbl><w:tr><w:tc><w:p><w:r><w:t>Delivery 15 March</w:t></w:r></w:p></w:tc></w:tr></w:tbl></w:body></w:document>'})
xls=fixture({'xl/sharedStrings.xml':'<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Revenue</t></si></sst>','xl/worksheets/sheet1.xml':'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1"><v>8000</v></c><c r="C1"><f>B1-3000</f><v>5000</v></c></row></sheetData></worksheet>'})
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox']);page=b.new_page();page.add_script_tag(content=(root/'dist/office.js').read_text())
    def extract(data,name):return page.evaluate('async ([s,n])=>NoxOffice.extract(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,n)',[data,name])
    d=extract(doc,'proposal.docx');assert '₹80,000' in d[0]['text'];assert 'Delivery 15 March' in d[0]['text']
    x=extract(xls,'finance.xlsx');assert 'A1: Revenue' in x[0]['text'];assert 'B1: 8000' in x[0]['text'];assert 'C1: 5000 [formula: B1-3000; cached result]' in x[0]['text']
    print('5 browser DOM / OOXML extraction assertions passed (no navigation)');b.close()
