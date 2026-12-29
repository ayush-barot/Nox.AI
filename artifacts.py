"""Optional offline Office exports. Model output is data, never executable code."""
import base64, io, math, re


def build(kind, spec):
    def check(ok, message):
        if not ok: raise ValueError(message)
    def text(v, limit=3000):
        check(isinstance(v,str) and len(v)<=limit and not re.search(r'[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffe\uffff]',v), 'Invalid or oversized text')
        return v
    def items(v, n):
        check(isinstance(v,list) and 0<len(v)<=n,'Invalid or oversized list')
        return v
    check(isinstance(spec,dict),'Expected a JSON object')
    title=text(spec.get('title'),120).strip();check(title,'Title required')
    theme=spec.get('theme','navy');check(theme in ('navy','forest','minimal'),'Invalid theme')
    palette={'navy':('18344C','197C92','F1F6FA'),'forest':('173E35','30876C','EFF8F2'),'minimal':('262626','666666','F5F5F5')}
    dark,accent,light=palette[theme]
    stream=io.BytesIO()
    if kind=='docx':
        from docx import Document
        from docx.shared import Inches, Pt, RGBColor
        d=Document();sec=d.sections[0];sec.top_margin=Inches(.8);sec.bottom_margin=Inches(.8);sec.left_margin=Inches(.9);sec.right_margin=Inches(.9)
        for name,size,color in [('Normal',11,'303030'),('Title',30,dark),('Heading 1',18,accent)]:
            st=d.styles[name];st.font.name='Calibri';st.font.size=Pt(size);st.font.color.rgb=RGBColor.from_string(color)
        d.styles['Normal'].paragraph_format.space_after=Pt(8)
        d.add_heading(title,0)
        for s in items(spec.get('sections'),30):
            check(isinstance(s,dict),'Invalid section');d.add_heading(text(s.get('heading'),120),1)
            for p in items(s.get('paragraphs'),30): d.add_paragraph(text(p))
        d.save(stream);mime='application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    elif kind=='pptx':
        from pptx import Presentation
        from pptx.util import Inches, Pt
        from pptx.dml.color import RGBColor
        r=Presentation();r.slide_width=Inches(13.333);r.slide_height=Inches(7.5)
        first=r.slides.add_slide(r.slide_layouts[0]);first.shapes.title.text=title;first.placeholders[1].text='Created in Nox • editable presentation'
        for s in items(spec.get('slides'),20):
            check(isinstance(s,dict),'Invalid slide');sl=r.slides.add_slide(r.slide_layouts[1]);sl.shapes.title.text=text(s.get('heading'),100);tf=sl.placeholders[1].text_frame;tf.clear()
            for i,b in enumerate(items(s.get('bullets'),6)):
                p=tf.paragraphs[0] if i==0 else tf.add_paragraph();p.text=text(b,160);p.font.size=Pt(23)
            sl.background.fill.solid();sl.background.fill.fore_color.rgb=RGBColor.from_string(light)
            sl.shapes.title.text_frame.paragraphs[0].font.color.rgb=RGBColor.from_string(dark)
            from pptx.enum.shapes import MSO_SHAPE
            band=sl.shapes.add_shape(MSO_SHAPE.RECTANGLE,0,0,r.slide_width,Inches(.10));band.fill.solid();band.fill.fore_color.rgb=RGBColor.from_string(accent);band.line.fill.background()
        r.save(stream);mime='application/vnd.openxmlformats-officedocument.presentationml.presentation'
    elif kind=='xlsx':
        from openpyxl import Workbook
        from openpyxl.styles import Font, PatternFill
        from openpyxl.utils import get_column_letter
        w=Workbook();s=w.active;s.title='Data';headers=items(spec.get('headers'),30);headers=[text(h,120) for h in headers];s.append(headers)
        for r,row in enumerate(items(spec.get('rows'),5000),2):
            check(isinstance(row,list) and len(row)==len(headers),'Row width mismatch')
            for i,v in enumerate(row,1):
                check(v is None or isinstance(v,str) or type(v) in (int,float) and math.isfinite(v) and abs(v)<=1e15,'Invalid cell')
                cell=s.cell(r,i,text(v,1000) if isinstance(v,str) else v)
                if isinstance(v,str): cell.data_type='s'
        for c in s[1]:c.data_type='s';c.font=Font(bold=True,color='FFFFFF');c.fill=PatternFill('solid',fgColor=dark)
        for i,h in enumerate(headers,1):s.column_dimensions[get_column_letter(i)].width=min(40,max(14,len(h)+3))
        s.freeze_panes='A2';s.auto_filter.ref=s.dimensions
        if 'dashboard' in spec:
            from openpyxl.chart import BarChart, Reference
            cfg=spec['dashboard'];check(isinstance(cfg,dict),'Invalid dashboard');category=cfg.get('category');value=cfg.get('value')
            check(type(category) is int and type(value) is int and 1<=category<=len(headers) and 1<=value<=len(headers) and category!=value,'Dashboard columns are 1-based and must differ')
            check(all(type(s.cell(r,value).value) in (int,float) for r in range(2,s.max_row+1)),'Dashboard requires numeric values in every row')
            dash=w.create_sheet('Dashboard');dash.append(['Metric',headers[value-1]]);col=get_column_letter(value);end=s.max_row
            for label,fn in [('Total','SUM'),('Average','AVERAGE'),('Minimum','MIN'),('Maximum','MAX'),('Count','COUNT')]:dash.append([label,f'={fn}(Data!{col}2:{col}{end})'])
            for c in dash[1]:c.font=Font(bold=True,color='FFFFFF');c.fill=PatternFill('solid',fgColor=dark)
            dash.column_dimensions['A'].width=22;dash.column_dimensions['B'].width=25;dash.freeze_panes='A2'
            chart=BarChart();chart.title=headers[value-1]+' by '+headers[category-1];chart.add_data(Reference(s,min_col=value,min_row=1,max_row=min(end,31)),titles_from_data=True);chart.set_categories(Reference(s,min_col=category,min_row=2,max_row=min(end,31)));chart.height=10;chart.width=19;dash.add_chart(chart,'D2')
            dash['A8']='Chart: first 30 data rows; metrics: all rows.'
        w.save(stream);mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    else: raise ValueError('Choose docx, pptx or xlsx')
    name=re.sub(r'[^a-zA-Z0-9_-]+','-',title).strip('-')[:70] or 'Nox-export'
    return {'filename':name+'.'+kind,'mime':mime,'data':base64.b64encode(stream.getvalue()).decode('ascii')}
