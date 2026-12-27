"""Real-time keyboard, emulated touch and viewport checks on the committed page."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
errors = []
with sync_playwright() as pw:
    options = {"executable_path": sys.argv[1]} if len(sys.argv) > 1 else {}
    browser = pw.chromium.launch(**options, args=["--mute-audio"])
    for touch in (True, False):
        page = browser.new_page(
            viewport={"width": 390 if touch else 1440, "height": 844 if touch else 900},
            has_touch=touch, offline=True,
        )
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto((root.parent / "index.html").as_uri() + "?seed=302#review")
        page.wait_for_selector("#start:enabled")
        assert page.url.endswith("/remaster/index.html?seed=302#review")
        page.evaluate("document.fonts.ready")
        page.locator("#brief").click()
        page.keyboard.press("Escape")
        expect(page.locator("dialog")).to_be_hidden()
        page.locator("#mode").select_option("Classic")
        expect(page.locator("#retry")).to_have_value("global")
        page.locator("#retry").select_option("limited-3")
        page.locator("#sound").click()
        page.reload()
        page.wait_for_selector("#start:enabled")
        expect(page.locator("#mode")).to_have_value("Classic")
        expect(page.locator("#mode option:checked")).to_have_text("Nightmare")
        expect(page.locator("#retry")).to_have_value("limited-3")
        expect(page.locator("#sound")).to_have_attribute("aria-label", "Enable sound")
        page.locator("#mode").select_option("Hard")
        expect(page.locator("#retry")).to_have_value("limited")
        page.locator("#mode").select_option("Classic")
        page.locator("#retry").select_option("level")
        page.locator("#sound").click()
        page.locator("#practice").click()
        page.locator(".pick").nth(3).click()
        if touch:
            page.set_viewport_size({"width": 844, "height": 390})
            page.locator("button[data-key=KeyE]").tap()
            page.locator("button[data-key=Space]").tap()
        else:
            page.keyboard.press("Space")
            page.keyboard.press("e")
        expect(page.locator("#heavy b")).to_contain_text("s")
        expect(page.locator("#ammo b")).to_have_text("9 / 10")
        if touch:
            page.locator("#pause").tap()
        else:
            page.keyboard.press("p")
        expect(page.locator("#title")).to_have_text("Paused")
        expect(page.locator("dialog")).to_contain_text("Nightmare")
        # Stay paused for longer than the HUD timer's display precision.
        state = page.locator("#stage").text_content()
        page.wait_for_timeout(1100)
        assert page.locator("#stage").text_content() == state
        page.get_by_text("Resume").click()
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        expect(page.locator("#title")).to_have_text("Paused")
        expect(page.locator("dialog")).to_contain_text("Nightmare")
        page.get_by_text("Restart practice").click()
        expect(page.locator("#heavy b")).to_have_text("Ready")
        page.keyboard.press("Escape")
        page.get_by_text("Main menu").click()
        if touch:
            page.locator("#practice").tap()
            page.locator(".station-drill").tap()
            expect(page.locator("#name")).to_have_text("Power Station")
            session = page.context.new_cdp_session(page)

            def gesture(action, *keys):
                points = []
                for i, key in enumerate(keys):
                    r = page.locator(f"button[data-key={key}]").bounding_box()
                    points.append({"x": r["x"] + r["width"]/2,
                                   "y": r["y"] + r["height"]/2, "id": i})
                session.send("Input.dispatchTouchEvent", {"type": action, "touchPoints": points})

            gesture("touchStart", "ArrowLeft", "Space")
            expect(page.locator("#ammo b")).not_to_have_text("10 / 10")
            gesture("touchMove", "BoostRight", "Space")
            expect(page.locator("#fuel b")).not_to_have_text("100%")
            expect(page.locator("#buttons .down")).to_have_count(2)
            gesture("touchEnd")
            expect(page.locator("#buttons .down")).to_have_count(0)
            page.locator("#pause").tap()
            page.get_by_text("Restart practice").tap()
            expect(page.locator("#name")).to_have_text("Power Station")
            page.locator("#pause").tap()
            page.get_by_text("Main menu").tap()
        page.locator("#start").click()
        for x, y in [(390, 844), (844, 390), (1280, 720), (1366, 768), (1920, 1080), (3840, 2160)]:
            page.set_viewport_size({"width": x, "height": y})
            page.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
            r = page.locator("#rig").bounding_box()
            assert r["width"] > 0 and r["height"] > 0
            assert r["x"] >= -1 and r["x"] + r["width"] <= x + 1, (x, y, r)
            assert r["y"] >= -1 and r["y"] + r["height"] <= y + 1, (x, y, r)
        page.evaluate("localStorage.setItem('tank-settings-v1', '{bad json')")
        page.reload()
        page.wait_for_selector("#start:enabled")
        expect(page.locator("#mode")).to_have_value("Normal")
        expect(page.locator("#retry")).to_have_value("level")
        expect(page.locator("#sound")).to_have_attribute("aria-label", "Mute sound")
        page.close()
    assert not errors, errors
    print("Menus, settings, pause, blur, restart, touch, keyboard and viewport fit passed")
    browser.close()
