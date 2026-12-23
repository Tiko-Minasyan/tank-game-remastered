"""Capture the unmodified portable game at 30 fps using the Easy seed 2 keyboard trace.
Usage after build: python test/record-level-i.py output.mp4 [chromium-path] [--coils]
Append --coils for a short Level II highlight reel from the same campaign.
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
coils = "--coils" in sys.argv
trace = json.loads(check_output(["node", "test/trace.mjs", "--coils" if coils else "--pass"], cwd=root))
end = trace["ticks"]
marks = trace["marks"]
segments = [(0, end)]
if coils:
    # Cuts preserve chronological order. Simulate the omitted frames normally.
    segments = [(marks.get("sniper", marks["station"]+600)-124, 186),
                (marks["coils"]-489, 660), (marks["install"]-198, 558)]
    sounds, music, offset = [], [], 0
    for start, count in segments:
        _, gain, track = next(k for k in reversed(trace["music"]) if k[0] <= start)
        music.append([offset, gain, track])
        music.extend([t-start+offset, g, k] for t,g,k in trace["music"] if start < t < start+count)
        sounds.extend([t-start+offset, *cue] for t,*cue in trace["sounds"] if start <= t < start+count)
        offset += count
    trace.update(ticks=offset, sounds=sounds, music=music)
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
        const score=ctx.createGain();
        score.connect(bus);score.gain.value=.16;
        let source;
        for(const [t,g,key] of music){
          score.gain.setTargetAtTime(g,t/60,.18);
          if(source?.buffer===clips[key])continue;
          source?.stop(t/60);
          source=ctx.createBufferSource();source.buffer=clips[key];
          source.connect(score);source.loop=true;source.start(t/60,(t/60)%clips[key].duration);
        }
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
            now=Math.min(goal,now+5,keys[edge]?.[0]??goal);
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
        for tick in (start+i for start,n in segments for i in range(0,n,2)):
            page.evaluate("t=>advance(t)",tick)
            if tick%600==0:
                print(tick,page.locator("#name").text_content(),flush=True)
            data=session.send("Page.captureScreenshot",{
                "format":"jpeg","quality":92,"fromSurface":True,"optimizeForSpeed":True})
            proc.stdin.write(base64.b64decode(data["data"]))
    assert proc.returncode==0
    page.evaluate("t=>advance(t)",end)
    assert str(trace["score"]) in page.locator("#score").text_content()
    assert page.locator("#rig").get_attribute("data-level")==("3" if coils else "2")
    assert not errors,errors


with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    video=Path(tmp)/"capture.mp4"
    raw=Path(tmp)/"audio.raw"
    options={"executable_path":sys.argv[2]} if len(sys.argv)>2 and sys.argv[2]!="--coils" else {}
    b=pw.chromium.launch(**options,args=["--mute-audio","--disable-gpu"])
    page=b.new_page(viewport={"width":1280,"height":720},offline=True)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.add_init_script("window.requestAnimationFrame=f=>{window.draw=f;return 1}")
    page.goto((root/"dist/Tank-Game-Remastered.html").as_uri()+"?seed="+str(trace["seed"]))
    page.wait_for_selector("#start:enabled")
    page.locator("#mode").select_option(trace["mode"])
    page.evaluate("document.fonts.ready")
    render_audio(page,raw)
    capture(page,video)
    b.close()
    fade=trace["ticks"]/60-1
    run(["ffmpeg","-v","error","-i",str(video),"-f","s16le","-ar","48000","-ac","2","-i",str(raw),
         "-c:v","copy","-c:a","aac","-b:a","192k","-af",f"afade=t=out:st={fade}:d=1",
         "-movflags","+faststart","-shortest",str(destination)],check=True)
