"""Capture the standalone Watch run. Requires Python Playwright, FFmpeg and Node."""
import argparse
from base64 import b64decode
from pathlib import Path
from subprocess import Popen, run, PIPE
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--chromium")
parser.add_argument("--output", type=Path, default=root / "dist/Whiteout.mp4")
args = parser.parse_args()
args.output.parent.mkdir(exist_ok=True, parents=True)
ffmpeg = ["ffmpeg", "-nostdin", "-loglevel", "error", "-y"]
with TemporaryDirectory() as folder:
    movie = Path(folder) / "watch.mp4"
    audio = Path(folder) / "mix.pcm"
    with audio.open("wb") as f:
        run(["node", "test/whiteout-mix.mjs"], stdout=f, cwd=root, check=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=args.chromium, args=["--disable-gpu", "--mute-audio"]
        )
        page = browser.new_page(viewport={"width": 1350, "height": 760}, offline=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        # Drive the normal frame callback at exactly 60 Hz, even on a slow host.
        page.add_init_script("""
            let frame;
            window.requestAnimationFrame = f => {frame = f; return 1};
            window.capture = i => {
              frame(Math.ceil(1e6 * i / 60) / 1000);
              return document.querySelector('canvas').toDataURL('image/jpeg',.94).split(',')[1];
            };
        """)
        page.goto((root / "dist/Whiteout.html").as_uri())
        page.wait_for_selector("#watch:enabled", timeout=10000)
        page.evaluate("document.querySelector('#watch').click()")
        cmd = ffmpeg + [
            "-f", "image2pipe", "-framerate", "60", "-vcodec", "mjpeg", "-threads", "1",
            "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p",
            "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
            "-crf", "17", "-preset", "veryfast", "-threads", "5", "-g", "120", movie,
        ]
        with Popen(cmd, stdin=PIPE) as encode:
            for i in range(2700):
                encode.stdin.write(b64decode(page.evaluate("i=>capture(i)", i)))
                if i % 300 == 0:
                    print(i // 60, "seconds rendered", flush=True)
        assert not encode.returncode and not errors, (encode.returncode, errors)
        assert page.locator("#modal.over").is_visible()
        browser.close()
    # The live AudioContext uses a compressor. Limit the mix for AAC playback.
    run(ffmpeg + [
        "-i", movie, "-f", "f32le", "-ar", "24000", "-ac", "2", "-i", audio,
        "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
        "-af", "aresample=48000,volume=1.55,alimiter=limit=0.79:level=false:latency=true,afade=t=out:st=44:d=1",
        "-movflags", "+faststart", "-t", "45", args.output,
    ], check=True)
print(args.output)
