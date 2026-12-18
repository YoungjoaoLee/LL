#!/usr/bin/env python3
"""Explicitly declare the On Lee favicon on every published page."""
from pathlib import Path
root=Path(__file__).resolve().parents[1]
count=0
for page in root.rglob('*.html'):
    if '.git' in page.parts:
        continue
    text=page.read_text(encoding='utf-8')
    href=('../' if page.parent != root else '') + 'favicon.svg'
    icon=f'<link rel="icon" type="image/svg+xml" href="{href}?v=onlee-20261218">'
    touch=f'<meta name="theme-color" content="#ffffff">'
    if 'rel="icon"' in text:
        continue
    if '</head>' not in text:
        continue
    text=text.replace('</head>',icon+touch+'</head>',1)
    page.write_text(text,encoding='utf-8')
    count+=1
print(f'Added explicit On Lee icon to {count} HTML files.')
