"""Brief Foundry input checks on the offline build. No pilot or game hooks.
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


def open_game(browser, drill, seed=5, wide=True, mode="Normal"):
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
    p.goto(path.as_uri() + f"?seed={seed}" + ("" if wide else "&field=compact"))
    p.wait_for_function("!document.querySelector('#start').disabled", polling=50)
    p.evaluate("document.fonts.ready")
    assert p.locator("#mode").input_value() == "Normal"
    label = p.locator("#build").text_content()
    assert "FOUNDRY" in label and ("COMPACT" in label) != wide
    p.locator("#mode").evaluate("""(e, mode) => {
        e.value = mode; e.dispatchEvent(new Event('change'));
    }""", mode)

    def click(selector, i=0):
        p.locator(selector).nth(i).evaluate("b => b.click()")

    if drill:
        click("#practice")
        if drill in ("station", "foundry"):
            click("." + drill + "-drill")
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
    for drill, wide, empty, refill in [(None, True, 91, 97),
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
            advance(page, 390, "pressure-wide" if wide else "pressure")
            advance(page, 399, "travel-wide" if wide else "travel")
        page.close()

    page = open_game(browser, "station", seed=3)
    page.keyboard.down("ArrowRight")
    advance(page, 37)
    page.keyboard.up("ArrowRight")
    advance(page, 138)
    page.keyboard.down("Space")
    advance(page, 139)
    page.keyboard.up("Space")
    advance(page, 154, "plated")
    advance(page, 166, "stripped")
    assert int(page.locator("#score").text_content().split()[0]) == 3
    page.close()

    for drill, tick, name in [(2, 145, "pulses"), (2, 236, "escort"),
                              (3, 305, "inheritance")]:
        page = open_game(browser, drill)
        advance(page, tick, name)
        page.close()
    # Idle seed 5. No combat ticks or new hits during destruction.
    for mode, breach, death in [("Classic", 275, 535), ("Normal", 297, 633)]:
        page = open_game(browser, None, mode=mode)
        advance(page, breach + 4, "breach-" + mode)
        assert page.locator("#hull b").text_content() == "150"
        advance(page, death)
        assert page.locator("#skip").is_visible()
        frozen = lambda: [page.locator("#" + i).text_content()
                          for i in ["stage", "ammo", "score", "hull"]]
        before = frozen()
        page.keyboard.down("Space")
        advance(page, death + 38, "death-" + mode)
        page.keyboard.up("Space")
        assert before == frozen()
        if mode == "Classic":
            page.keyboard.press("Enter")
            advance(page, death + 39)
            assert page.locator("#title").text_content() == "Run over"
        else:
            advance(page, death + 107)
            assert not page.locator("dialog").is_visible()
            advance(page, death + 108)
            assert page.locator("#title").text_content() == "Hull destroyed"
            assert page.locator("#actions button").first.text_content().startswith("Retry level")
            page.locator("#actions button").first.evaluate("b=>b.click()")
            assert page.locator("#hull b").text_content() == "200"
            assert page.locator("#ammo b").text_content() == "10 / 10"
            assert not page.locator("#skip").is_visible()
        assert page.locator("dt", has_text="Deaths").evaluate("e=>e.nextElementSibling.textContent") == "1"
        page.close()
    page = open_game(browser, "station", mode="Easy")
    advance(page, 225)
    page.close()
    page = open_game(browser, "foundry")
    assert page.locator("#name").text_content() == "Foundry"
    assert page.locator("#shield b").text_content() == "60 / 60"
    page.keyboard.down("Space")
    advance(page, 19)
    page.keyboard.up("Space")
    advance(page, 31)
    assert page.locator("#ammo b").text_content() == "8 / 10"
    advance(page, 320, "foundry")
    page.close()
    page = open_game(browser, 3)
    advance(page, 145, "pulses-iii")
    advance(page, 470, "scan")
    page.close()
    browser.close()
    assert not errors, errors
    print("Foundry offline checks passed, including both fields, armor, breaches, death, skip and retry")
