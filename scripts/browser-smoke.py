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
    # Both title lines work, but the adjacent indented whitespace must be inert.
    for title_line in [".v2-title-hit", ".v2-indent"]:
        line=desktop.locator(".v2-opening h1 a "+title_line)
        line.hover()
        assert popup.is_visible(), f"hover must activate on title line: {title_line}"
        box=line.bounding_box()
        blank_x=min(1430,box["x"]+box["width"]+60)
        blank_y=box["y"]+box["height"]/2
        assert blank_x>box["x"]+box["width"], "blank region available"
        desktop.mouse.move(blank_x,blank_y)
        popup.wait_for(state="hidden",timeout=3000)
        assert not desktop.evaluate("([x,y])=>!!document.elementFromPoint(x,y)?.closest('.v2-opening h1 a')",[blank_x,blank_y]), "blank title-side area must not be a link"
    results.append("Opening title hover only on its two text lines")
    cue=desktop.locator(".home-scroll-cue")
    assert cue.is_visible(), "visible scroll cue"
    assert cue.bounding_box()["y"]+cue.bounding_box()["height"]<=900, "cue within first viewport"
    assert cue.bounding_box()["x"]+cue.bounding_box()["width"]>=1440*.93, "scroll cue aligned right"
    assert desktop.locator("#next-work h2").bounding_box()["y"]>=900, "second title must begin below fold"
    cue.click()
    desktop.wait_for_function("document.querySelector('#next-work h2').getBoundingClientRect().top < innerHeight*.5")
    desktop.evaluate("window.scrollTo({top:0,behavior:'instant'})")
    results.append("First viewport isolates opening title; scroll cue navigates to next work")
    # Verify near-title placement across the compact desktop field, rather than
    # only testing the opening title. Capture the full range of alignments.
    for width,height in [(1440,900),(1280,720),(1024,768)]:
        check=browser.new_page(viewport={"width":width,"height":height},device_scale_factor=1)
        check.on("pageerror",lambda e: errors.append(str(e)))
        check.goto(base+"/",wait_until="networkidle")
        check.locator("main.hover-ready").wait_for()
        check.locator("#home-en").click()
        assert check.locator("#next-work h2").bounding_box()["y"]>=height-2, f"next title visible before scroll at {width}"
        cue_box=check.locator(".home-scroll-cue").bounding_box()
        assert cue_box["y"]+cue_box["height"]<=height+2, f"scroll cue outside initial viewport at {width}"
        checks=[]
        for i,selector in enumerate([".v2-opening h1 a",".v2-soom h2 a",".v2-camouflage h2 a",".v2-fetal h2 a",".v2-ecdysis h2 a",".v2-secret h2 a"]):
            current=check.locator(selector)
            current.evaluate("(el)=>el.scrollIntoView({block:'center',behavior:'instant'})")
            check.wait_for_timeout(80)
            check.mouse.move(2,2)
            bounds=current.evaluate("""el=>{const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(walk.nextNode()){const range=document.createRange();range.selectNodeContents(walk.currentNode);const r=Array.from(range.getClientRects()).find(r=>r.width>0);if(r)return {l:r.left,r:r.right,t:r.top,b:r.bottom}}}""")
            for fraction in [.18,.52,.85]:
                x=max(2,min(width-2,bounds["l"]+(bounds["r"]-bounds["l"])*fraction))
                y=(bounds["t"]+bounds["b"])/2
                check.mouse.move(x,y)
                record=check.locator("#on-record")
                record.wait_for(state="visible",timeout=6000)
                data=record.evaluate("""el=>{const r=el.getBoundingClientRect();const d=document.querySelector('.on-record-leader path').getAttribute('d');const v=d.match(/-?\\d+(?:\\.\\d+)?/g).map(Number);return{x:r.x,y:r.y,w:r.width,h:r.height,leader:Math.round(Math.hypot(v[2]-v[0],v[3]-v[1]))}}""")
                assert data["x"]>=0 and data["y"]>=0 and data["x"]+data["w"]<=width+2 and data["y"]+data["h"]<=height+2, f"record outside viewport: {width}, {selector}, {data}"
                if i==0: assert data["x"]>=width*.50-2, f"opening record placed in right title field: {width}, {data}"
                checks.append({"title":selector,"pointer":fraction,**data})
                if width==1440 and fraction==.52:
                    check.screenshot(path=str(art/f"desktop-record-{i}.png"))
        assert check.evaluate("document.documentElement.scrollWidth<=innerWidth+2"), f"home horizontal overflow: {width}"
        (art/f"record-geometry-{width}.json").write_text(json.dumps(checks,indent=2))
        results.append(f"{width} × {height}: all six desktop records remain within the viewport")
        check.close()
    desktop.locator("#home-de").click()
    assert desktop.locator(".home-de").first.is_visible(), "German home label"
    desktop.locator("#home-ko").click()
    assert desktop.locator(".home-ko").first.is_visible(), "Korean home label"
    assert desktop.locator(".v2-opening .v2-title-hit").inner_text()=="절대", "Korean title first line"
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
    assert mobile.locator("#next-work h2").bounding_box()["y"]>=844, "mobile next title below fold"
    cue_box=mobile.locator(".home-scroll-cue").bounding_box()
    assert cue_box["y"]+cue_box["height"]<=844, "mobile cue in first viewport"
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

