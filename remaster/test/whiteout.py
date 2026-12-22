"""Network-off smoke tests for both Whiteout builds in Chromium."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=sys.argv[1] if len(sys.argv) > 1 else None,
        args=["--mute-audio", "--disable-gpu"],
    )
    # Use real input and frame callbacks on a touch viewport.
    phone = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, offline=True)
    phone.on("pageerror", lambda e: errors.append(str(e)))
    phone.goto((root / "whiteout.html").as_uri())
    expect(phone.locator("#turn")).to_be_visible()
    phone.set_viewport_size({"width": 844, "height": 390})
    expect(phone.locator("#turn")).to_be_hidden()
    phone.locator("#watch").tap()
    expect(phone.locator("#take")).to_be_visible()
    for key in ["ArrowLeft", "ArrowRight", "Space", "KeyE", "ShiftLeft"]:
        button = phone.locator('[data-key="' + key + '"]')
        bounds = button.bounding_box()
        assert bounds["height"] >= 44
        assert 0 <= bounds["x"] <= 844 - bounds["width"]
        assert bounds["y"] + bounds["height"] <= 390
        button.tap()
    expect(phone.locator("#take")).to_be_hidden()
    phone.locator("#pause").tap()
    phone.locator("#return").tap()
    expect(phone.locator("#start")).to_be_visible()
    phone.close()
    print("Offline checkout, touch controls, portrait prompt and landscape menu OK")

    # Drive at most five updates per callback for faster playback. Observe the
    # public drawing commands without gaining access to the game's state.
    p = browser.new_page(viewport={"width": 1280, "height": 720}, offline=True)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.add_init_script("""
        let frame, time=0;
        window.requestAnimationFrame = f => {frame=f;return 1};
        window.advance = ticks => {
          frame(Math.ceil(time*1e6/60)/1000);
          while(ticks>0) {
            const step=Math.min(5,ticks);
            time+=step;ticks-=step;frame(Math.ceil(time*1e6/60)/1000);
          }
        };
        const draw=CanvasRenderingContext2D.prototype.fillText;
        window.texts=new Set();
        CanvasRenderingContext2D.prototype.fillText=function(s,...args){
          texts.add(s);return draw.call(this,s,...args)
        };
    """)
    p.goto((root / "dist/Whiteout.html").as_uri())
    p.wait_for_selector("#start:enabled")
    def click(name):
        p.locator("#" + name).evaluate("b=>b.click()")
    click("start")
    for key in ["ArrowRight", "Space", "Shift", "e"]:
        p.keyboard.down(key)
    p.evaluate("advance(30)")
    assert p.evaluate("texts.has('06 / 10') && texts.has('22s') && texts.has('62%')")
    p.keyboard.press("p")
    expect(p.locator("#resume")).to_be_visible()
    for key in ["ArrowRight", "Space", "Shift", "e"]:
        p.keyboard.up(key)
    p.evaluate("texts.clear();advance(300)")
    assert p.evaluate("texts.size===0")
    p.keyboard.press("Escape")
    p.keyboard.press("m")
    expect(p.locator("#mute")).to_have_attribute("aria-label", "Enable sound")
    click("mute")
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    click("again")
    click("take")
    expect(p.locator("#take")).to_be_hidden()
    p.evaluate("texts.clear();advance(900)")
    assert p.evaluate("texts.has('HULL DESTROYED')")
    click("again")
    p.evaluate("texts.clear();advance(2700)")
    assert p.evaluate("texts.has('PASS SECURED') && texts.has('CORE DESTROYED')")
    expect(p.locator("#modal.over")).to_be_visible()
    click("restart")
    p.evaluate("texts.clear();advance(6)")
    assert p.evaluate("texts.has('LIVE')&&texts.has('10 / 10')&&texts.has('READY')")
    assert not errors, errors
    browser.close()
    print("Standalone keyboard, sound switch, pause, blur, takeover, defeat, victory and restart OK")
