p='web/template.html';s=open(p).read()
if 'data-tab="prev"' in s: raise SystemExit('schon drin')
btn='<button data-tab="test"><i data-lucide="award"></i>Marken-Test</button>'
assert btn in s
s=s.replace(btn,btn+'<button data-tab="prev"><i data-lucide="layout-template"></i>Vorschau</button>',1)
s=s.replace('</head>',open('tools/prev.css').read()+'</head>',1)
s=s.replace('<div id="testview"','<div id="prevview"></div><div id="testview"',1)
s=s.replace('</body>',open('tools/prev.js').read()+'</body>',1)
open(p,'w').write(s)
print('ok')
