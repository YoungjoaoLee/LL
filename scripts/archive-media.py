#!/usr/bin/env python3
"""Archive media referenced by the migrated WordPress HTML into this Pages repo.

Only assets actually fetched and verified are rewritten to local URLs.
If the old site refuses media access, leave the original URL intact and report it.
"""
import hashlib, json, mimetypes, os, re, sys, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets" / "media"
ASSETS.mkdir(parents=True, exist_ok=True)
MANIFEST = ASSETS / "manifest.json"
REPORT = ASSETS / "import-report.json"
saved = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
rx = re.compile(r'https?://[^\s"<>]+/wp-content/uploads/[^\s"<>)]+', re.I)
extensions = {".webp",".jpg",".jpeg",".png",".gif",".avif",".svg",".pdf",".mp4",".webm",".mp3",".wav",".ogg",".m4a"}
fail = {}
blocked_hosts = {}
done = 0
downloaded_bytes = 0
budget = 850 * 1024 * 1024
single_max = 60 * 1024 * 1024
pages = [p for p in ROOT.rglob("*.html") if ".git" not in p.parts]
for page in pages:
    source = page.read_text(encoding="utf-8")
    new = source
    for url in dict.fromkeys(rx.findall(source)):
        url = url.rstrip(".,;")
        parsed = urllib.parse.urlsplit(url)
        if parsed.hostname not in {"inventive-tiger-wolf.wpcomstaging.com", "onlee8.wordpress.com", "onlee.online"}:
            continue
        ext = Path(parsed.path).suffix.lower()
        if ext not in extensions:
            continue
        if parsed.hostname in blocked_hosts:
            fail[url] = 'host unavailable: ' + blocked_hosts[parsed.hostname]
            continue
        path = saved.get(url)
        if path and not (ROOT / path).exists():
            path = None
        if not path:
            filename = urllib.parse.unquote(Path(parsed.path).name)
            filename = re.sub(r"[^a-zA-Z0-9._-]+", "-", filename)[:120]
            sha = hashlib.sha256(url.encode()).hexdigest()[:14]
            path = "assets/media/" + sha + "-" + filename
            target = ROOT / path
            try:
                req = urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0 (compatible; portfolio-migration/1.0)", "Accept":"image/avif,image/webp,image/*,*/*;q=0.8"})
                with urllib.request.urlopen(req, timeout=8) as resp:
                    length = int(resp.headers.get("content-length", "0"))
                    if length > single_max:
                        raise ValueError(f"asset exceeds {single_max} bytes")
                    if downloaded_bytes + length > budget:
                        raise ValueError("archive size budget exceeded")
                    mime = resp.headers.get("content-type","").split(";")[0].lower()
                    if mime.startswith("text/html"):
                        raise ValueError("received HTML, not original media")
                    raw = resp.read(single_max + 1)
                    if len(raw) > single_max:
                        raise ValueError("file too large")
                    if downloaded_bytes + len(raw) > budget:
                        raise ValueError("archive size budget exceeded")
                    if not raw:
                        raise ValueError("empty media file")
                    if ext in {".jpg",".jpeg",".png",".gif",".webp",".avif"} and raw[:20].lstrip().lower().startswith(b"<!doctype"):
                        raise ValueError("HTML returned instead of image")
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(raw)
                    downloaded_bytes += len(raw)
                    done += 1
            except Exception as exc:
                fail[url] = f"{type(exc).__name__}: {exc}"
                if isinstance(exc, (TimeoutError, OSError)) or '403' in str(exc) or '401' in str(exc):
                    blocked_hosts[parsed.hostname] = str(exc)[:180]
                continue
            saved[url] = path
        relative = os.path.relpath(ROOT / path, page.parent).replace(os.sep, "/")
        if not relative.startswith("."):
            relative = "./" + relative
        new = new.replace(url, relative)
    if new != source:
        page.write_text(new, encoding="utf-8")
MANIFEST.write_text(json.dumps(saved, ensure_ascii=False, indent=2, sort_keys=True) + "\n",encoding="utf-8")
REPORT.write_text(json.dumps({"pages":len(pages),"new_files":done,"new_bytes":downloaded_bytes,"archived_urls":len(saved),"failed_urls":fail},ensure_ascii=False,indent=2,sort_keys=True)+"\n",encoding="utf-8")
print(f"Scanned {len(pages)} pages; downloaded {done} files ({downloaded_bytes} bytes), total manifest {len(saved)}; failed {len(fail)} URLs.")
if fail:
    print("Sample failures:", list(fail.items())[:5])
