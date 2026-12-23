"""Brief Normal input checks on the offline build. No pilot or game hooks.
After npm run build, run python test/pressure.py [chromium] [capture directory].
"""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
dest = Path(sys.argv[2]) if len(sys.argv) > 2 else None
if dest:
    dest.mkdir(parents=True, exist_ok=True)
errors = []


def open_game(browser, drill, seed=5, wide=False):
    p = browser.new_page(viewport={"width": 1120, "height": 620}, offline=True)
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.add_init_script("""
        let n = 0, draw;
        window.requestAnimationFrame = f => { draw = f; return 1 };
        window.advance = goal => {
          if (n === 0) draw(0);
          while (n < goal) {
            n = Math.min(n + 3, goal);
            draw(Math.ceil(n * 1e6 / 60) / 1000);
          }
        };
    """)
    path = root / "dist/Tank-Game-Remastered.html"
    p.goto(path.as_uri() + f"?seed={seed}" + ("&field=wide" if wide else ""))
    p.wait_for_function("!document.querySelector('#start').disabled", polling=50)
    p.evaluate("document.fonts.ready")
    assert p.locator("#mode").input_value() == "Normal"
    assert ("WIDE" in p.locator("#build").text_content()) == wide

    def click(selector, i=0):
        p.locator(selector).nth(i).evaluate("b => b.click()")

    if drill:
        click("#practice")
        if drill == "station":
            click(".station-drill")
        else:
            click(".pick", drill - 1)
    else:
        click("#start")
    assert p.locator("canvas").evaluate("c=>[c.width,c.height]") == (
        [1512, 672] if wide else [1350, 600]
    )
    return p


def advance(p, tick, frame=None):
    p.evaluate("tick=>advance(tick)", tick)
    if frame and dest:
        p.screenshot(path=dest / (frame + ".jpg"), quality=92)
    assert not errors, errors


with sync_playwright() as pw:
    options = {"executable_path": sys.argv[1]} if len(sys.argv) > 1 else {}
    browser = pw.chromium.launch(**options, args=["--mute-audio"])
    for drill, wide, empty, refill in [(None, False, 91, 97),
                                      ("station", False, 100, 109),
                                      ("station", True, 100, 109)]:
        page = open_game(browser, drill, wide=wide)
        ammo = page.locator("#ammo b")
        page.keyboard.down("Space")
        advance(page, 1)
        assert ammo.text_content() == "9 / 10"
        advance(page, empty)
        assert ammo.text_content() == "0 / 10"
        page.keyboard.up("Space")
        advance(page, refill)
        assert ammo.text_content() == "1 / 10"
        if drill:
            advance(page, 318, "pressure-wide" if wide else "pressure")
            advance(page, 327, "travel-wide" if wide else "travel")
        page.close()

    page = open_game(browser, "station", seed=3)
    page.keyboard.down("ArrowRight")
    advance(page, 33)
    page.keyboard.up("ArrowRight")
    advance(page, 64)
    page.keyboard.down("Space")
    advance(page, 65)
    page.keyboard.up("Space")
    advance(page, 80, "plated")
    advance(page, 88, "stripped")
    assert int(page.locator("#score").text_content().split()[0]) == 3
    page.close()

    for drill, tick, name in [(2, 145, "pulses"), (2, 236, "escort"),
                              (3, 305, "inheritance")]:
        page = open_game(browser, drill)
        advance(page, tick, name)
        page.close()
    browser.close()
    assert not errors, errors
    print("Normal portable checks passed on both fields, including HUD depletion, refill and an armor hit")
