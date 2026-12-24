"""After npm run build. Optional dependencies: Python Playwright and Chromium."""
import json
from pathlib import Path
from subprocess import check_output
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
run = json.loads(check_output(["node", "test/trace.mjs"], cwd=root))
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(**({"executable_path":sys.argv[1]} if len(sys.argv)>1 else {}),args=["--mute-audio"])
    page = browser.new_page(viewport={"width":1280,"height":720},offline=True)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""
        let render, index=0, frame=0, origin=0, base=0, ms=0;
        window.requestAnimationFrame=f=>{render=f;return 1};
        window.replayTo=goal=>{
          const events=window.recording;
          while(frame<goal) {
            while(index<events.length&&events[index][0]===frame){
              const [tick,code,on]=events[index++];
              window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));
            }
            const until=Math.min(events[index]?.[0]??goal,goal,frame+5);
            if(until<=frame)throw Error('stalled at '+frame);
            frame=until;
            // Run at most five ticks per draw, stopping for every input change.
            ms=base+Math.ceil((frame-origin)*1000000/60)/1000;
            render(ms);
          }
          return document.querySelector('#score').textContent;
        };
        window.anchor=()=>{origin=frame;base=ms;render(ms)};
    """)
    page.goto((root/"dist/Tank-Game-Remastered.html").as_uri()+"?seed="+str(run["seed"]))
    page.wait_for_selector("#start:enabled")
    page.locator("#mode").select_option(run["mode"])
    page.evaluate("document.fonts.ready")
    page.evaluate("events=>{window.recording=events}",run["events"])
    page.evaluate("document.querySelector('#sound').click();document.querySelector('#start').click();anchor()")
    assert run["marks"]["station"]-run["marks"]["departure"]==300
    def supplies():
        return page.evaluate("""() => ['score','ammo','fuel','hull'].map(
            id=>document.getElementById(id).textContent.trim()
        )""")
    for key,frame in run["marks"].items():
        score = page.evaluate("n=>replayTo(n)",frame)
        print(key, frame, score, flush=True)
        if len(sys.argv)>2:
            dest=Path(sys.argv[2])
            dest.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=dest/(key+".jpg"),quality=90)
        if key=="departure":
            assert page.locator("#skip").is_visible()
            assert page.locator("#rig").get_attribute("data-level")=="1"
            before=supplies()
        if key=="station":
            after=supplies()
            assert before[0]==after[0] and before[3]==after[3]
            assert "10 / 10" in after[1] and "100%" in after[2]
            assert page.locator("#rig").get_attribute("data-level")=="2"
            assert not page.locator("#skip").is_visible()
        if key=="clear":
            assert str(run["clearScore"]) in score
            assert page.locator("#title").text_content()=="Campaign clear"
            page.evaluate("document.querySelector('#actions button').click();anchor()")
    page.evaluate("n=>replayTo(n)",run["marks"]["result"]+108)
    assert page.locator("#title").text_content()==run["result"]
    assert str(run["score"]) in score
    # Repeat the same approach. Skip the departure with the documented key.
    page.reload()
    page.wait_for_selector("#start:enabled")
    page.locator("#mode").select_option(run["mode"])
    page.evaluate("events=>{window.recording=events}",run["events"])
    page.evaluate("document.querySelector('#sound').click();document.querySelector('#start').click();anchor()")
    tick=run["marks"]["departure"]
    page.evaluate("n=>replayTo(n)",tick)
    assert before==supplies()
    page.keyboard.press("Enter")
    page.evaluate("n=>replayTo(n)",tick+1)
    assert after==supplies()
    assert page.locator("#rig").get_attribute("data-level")=="2"
    assert not errors, errors
    print("Offline playback matched the simulation in Chromium",browser.version)
    browser.close()
