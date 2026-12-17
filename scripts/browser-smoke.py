#!/usr/bin/env python3
"""Browser checks for the free GitHub Pages reconstruction."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright

base="http://127.0.0.1:8765"
art=Path("browser-artifacts")
art.mkdir(exist_ok=True)
results=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    desktop=browser.new_page(viewport={"width":1440,"height":900},device_scale_factor=1)
    errors=[]
    desktop.on("pageerror",lambda e: errors.append(str(e)))
    response=desktop.goto(base+"/",wait_until="networkidle")
    assert response.status==200, "homepage response"
    title=desktop.locator(".v2-opening h1 a")
    assert title.count()==1, "opening title exists"
    title.hover(position={"x":30,"y":30})
    popup=desktop.locator("#on-record")
    popup.wait_for(state="visible",timeout=6000)
    assert desktop.locator("#on-record canvas").count()==1, "halftone canvas"
    assert desktop.locator(".on-record-leader path").get_attribute("d").startswith("M "), "leader line geometry"
    desktop.screenshot(path=str(art/"desktop-hover.png"),full_page=False)
    results.append("Desktop hover popup, halftone and SVG cursor line")
    desktop.locator("#home-de").click()
    assert desktop.locator(".home-de").first.is_visible(), "German home label"
    desktop.locator("#home-ko").click()
    assert desktop.locator(".home-ko").first.is_visible(), "Korean home label"
    desktop.locator("#home-en").click()
    results.append("EN / DE / KR language labels")
    for route in ["/works/","/about/","/about-2/","/contact/","/absolute-dating/","/secret/"]:
        resp=desktop.goto(base+route,wait_until="domcontentloaded")
        assert resp.status==200, f"page missing: {route}"
        assert desktop.locator("main").count()>=1, f"no main: {route}"
        results.append(route + " HTTP 200")
    desktop.goto(base+"/works/",wait_until="networkidle")
    desktop.screenshot(path=str(art/"desktop-index.png"),full_page=False)
    assert desktop.locator("figure.catalogue table").count()>=4, "archive tables"
    mobile=browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    mobile.goto(base+"/",wait_until="networkidle")
    mobile.screenshot(path=str(art/"mobile-home.png"),full_page=False)
    assert mobile.locator(".on-record-toggle").first.is_visible(), "mobile touch work record"
    mobile.locator(".on-record-toggle").first.click()
    assert mobile.locator("#on-record").is_visible(), "mobile touch popup"
    mobile.screenshot(path=str(art/"mobile-popup.png"),full_page=False)
    results.append("Mobile touch popup")
    assert not errors, "uncaught page errors: "+str(errors)
    results.append("No uncaught homepage JavaScript errors")
    browser.close()
print(json.dumps({"passed":results,"count":len(results)},indent=2))
