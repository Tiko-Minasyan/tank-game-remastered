"""Capture the unmodified portable game at 30 fps using the Normal keyboard trace.
Usage after build: python test/record-level-i.py output.mp4 [chromium-path]
Requires Playwright, ffmpeg with libx264 and Chromium.
"""
import base64
import json
from pathlib import Path
from subprocess import check_output, run, Popen, PIPE
import sys
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
destination = Path(sys.argv[1]).resolve()
trace = json.loads(check_output(["node", "test/trace.mjs", "--pass"], cwd=root))
print(trace["marks"], trace["ticks"], trace["score"], flush=True)
errors = []


def render_audio(page, raw):
    # Reconstruct every recorded sound on its simulation tick, using the same
    # browser decoder and audio graph as live play without wall-clock jitter.
    page.evaluate("""async ({ticks,music,sounds})=>{
        const ctx=new OfflineAudioContext(2,800*ticks,48000);
        const samples=JSON.parse(document.querySelector('#samples').textContent), clips={};
        await Promise.all(Object.entries(samples).map(async ([key,data])=>{
          const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
          clips[key]=await ctx.decodeAudioData(bytes.buffer);
        }));
        const bus=ctx.createDynamicsCompressor();
        bus.threshold.value=-10;bus.ratio.value=7;bus.connect(ctx.destination);
        const score=ctx.createGain(), ice=ctx.createBufferSource();
        ice.buffer=clips.ice;ice.connect(score).connect(bus);ice.loop=true;
        score.gain.value=.16;
        for(const [t,g] of music)score.gain.setTargetAtTime(g,t/60,.18);
        ice.start();
        for(const [t,id,level,pitch,pan] of sounds){
          const s=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();
          s.buffer=clips[id];s.playbackRate.value=pitch;
          g.gain.value=level;p.pan.value=pan;
          s.connect(g).connect(p).connect(bus);
          s.start(t/60);
        }
        const buffer=await ctx.startRendering();
        const l=buffer.getChannelData(0), r=buffer.getChannelData(1);
        window.chunk=(start,n)=>{
          const pcm=new Int16Array(Math.min(n,l.length-start)*2);
          for(let i=0;i<pcm.length/2;i++){
            pcm[i*2]=Math.round(l[start+i]*32767);
            pcm[i*2+1]=Math.round(r[start+i]*32767);
          }
          let s='', bytes=new Uint8Array(pcm.buffer);
          for(let a=0;a<bytes.length;a+=16384)
            s+=String.fromCharCode(...bytes.subarray(a,a+16384));
          return btoa(s)
        };
    }""", {k: trace[k] for k in ("ticks","music","sounds")})
    with raw.open("wb") as stream:
        for pos in range(0,trace["ticks"]*800,96000):
            stream.write(base64.b64decode(page.evaluate("i=>chunk(i,96000)",pos)))
    assert raw.stat().st_size == trace["ticks"]*3200


def capture(page, video):
    page.evaluate("""keys=>{
        let now=0,edge=0;
        document.querySelector('#start').click();
        window.draw(0);
        window.advance=goal=>{
          while(now<goal){
            while(edge<keys.length&&keys[edge][0]===now){
              const [,code,on]=keys[edge++];
              window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}));
            }
            now=Math.min(goal,keys[edge]?.[0]??goal);
            window.draw(Math.ceil(1e6*now/60)/1000);
          }
        }
    }""",trace["events"])
    session=page.context.new_cdp_session(page)
    command=["ffmpeg","-v","error","-threads","1","-f","image2pipe","-framerate","30",
             "-vcodec","mjpeg","-i","-","-vf","scale=in_range=full:out_range=tv:out_color_matrix=bt709",
             "-color_primaries","bt709","-color_trc","bt709","-colorspace","bt709",
             "-pix_fmt","yuv420p","-c:v","libx264","-crf","18","-preset","veryfast",
             "-threads","5","-g","60",str(video)]
    with Popen(command,stdin=PIPE) as proc:
        for tick in range(0,trace["ticks"],2):
            page.evaluate("t=>advance(t)",tick)
            if tick%600==0:
                print(tick,page.locator("#name").text_content(),flush=True)
            data=session.send("Page.captureScreenshot",{
                "format":"jpeg","quality":92,"fromSurface":True,"optimizeForSpeed":True})
            proc.stdin.write(base64.b64decode(data["data"]))
    assert proc.returncode==0
    page.evaluate("t=>advance(t)",trace["ticks"])
    assert str(trace["score"]) in page.locator("#score").text_content()
    assert page.locator("#rig").get_attribute("data-level")=="2"
    assert not errors,errors


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    video=Path(tmp)/"capture.mp4"
    raw=Path(tmp)/"audio.raw"
    options={"executable_path":sys.argv[2]} if len(sys.argv)>2 else {}
    b=pw.chromium.launch(**options,args=["--mute-audio","--disable-gpu"])
    page=b.new_page(viewport={"width":1280,"height":720},offline=True)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script("window.requestAnimationFrame=f=>{window.draw=f;return 1}")
    page.goto((root/"dist/Tank-Game-Remastered.html").as_uri()+"?seed="+str(trace["seed"]))
    page.wait_for_selector("#start:enabled")
    page.evaluate("document.fonts.ready")
    render_audio(page,raw)
    capture(page,video)
    b.close()
    fade=trace["ticks"]/60-1
    run(["ffmpeg","-v","error","-i",str(video),"-f","s16le","-ar","48000","-ac","2","-i",str(raw),
         "-c:v","copy","-c:a","aac","-b:a","192k","-af",f"afade=t=out:st={fade}:d=1",
         "-movflags","+faststart","-shortest",str(destination)],check=True)
