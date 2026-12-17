#!/usr/bin/env python3
"""Read-only validation of local file routes and remaining remote media."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse
import json

root = Path(__file__).resolve().parents[1]
files = list(root.rglob("*.html"))
class Links(HTMLParser):
    def __init__(self):
        super().__init__();self.links=[];self.media=[]
    def handle_starttag(self, tag, attrs):
        at=dict(attrs)
        if tag in {"a","link","script"} and (at.get("href") or at.get("src")):
            self.links.append(at.get("href") or at.get("src"))
        if tag in {"img","video","source","audio"} and at.get("src"):
            self.media.append(at["src"])
missing=set(); remote_media=set()
for html in files:
    parser=Links()
    parser.feed(html.read_text(encoding="utf-8"))
    for dest in parser.links:
        if not dest or dest.startswith(("#","mailto:","tel:","javascript:","data:")):
            continue
        parsed=urlparse(dest)
        if parsed.scheme or parsed.netloc:
            continue
        path=parsed.path
        if not path:
            continue
        # The site is served at /LL/ during project preview and at / with a custom domain.
        if path.startswith("/LL/"):
            path=path[4:]
        target=(root/path.lstrip("/")) if path.startswith("/") else (html.parent/path)
        if target.is_dir() or path.endswith("/"):
            target=target/"index.html"
        if not target.exists():
            missing.add(f"{html.relative_to(root)} -> {dest}")
    for media in parser.media:
        if "wpcomstaging.com/" in media or "wordpress.com/wp-content/uploads/" in media:
            remote_media.add(media)
        elif not urlparse(media).scheme and not media.startswith(("data:","//")):
            target=(root/media.lstrip("/")) if media.startswith("/") else html.parent/media
            if not target.exists():
                missing.add(f"{html.relative_to(root)} media -> {media}")
print("HTML pages:",len(files))
print("Unresolved internal references:",len(missing))
for a in sorted(missing)[:40]:print("  -",a)
print("Images still on source WordPress:",len(remote_media))
for a in sorted(remote_media)[:10]:print("  -",a)
