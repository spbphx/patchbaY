from pathlib import Path
r=Path(__file__).parent; w=r/'web'
engine=(w/'engine.js').read_text('utf-8').replace('/*ROOMS*/',(w/'ir.js').read_text('utf-8')+(w/'rooms.js').read_text('utf-8'))
t=(w/'template.html').read_text('utf-8')
(r/'patchbay.html').write_bytes(t.replace('/*TABLES*/',(w/'tables.js').read_text('utf-8')).replace('/*ENGINE*/',engine).replace('/*UI*/',(w/'ui.js').read_text('utf-8')).replace('/*TIPS*/',(w/'tips.js').read_text('utf-8')).replace('/*VERSION*/',(r/'VERSION').read_text().strip()).encode('utf-8'))
