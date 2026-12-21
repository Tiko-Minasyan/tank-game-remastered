"""Measure original files with ImageMagick, ffprobe and ffmpeg. No files modified."""
from pathlib import Path
import json, re, subprocess as sp
root=Path(__file__).resolve().parents[2]
def run(*cmd):
    return sp.check_output(cmd,text=True,stderr=sp.STDOUT)
rows=[]
for p in sorted((root/'img').iterdir()):
    w,h=map(int,run('identify','-format','%w %h',p).split())
    rows.append(dict(file=p.name,bytes=p.stat().st_size,width=w,height=h))
for p in sorted((root/'sounds').iterdir()):
    info=json.loads(run('ffprobe','-v','error','-show_entries','format=duration:format_tags:stream=codec_name,sample_rate,channels','-of','json',p))
    levels=run('ffmpeg','-hide_banner','-nostats','-i',p,'-af','volumedetect','-f','null','-')
    rows.append(dict(file=p.name,bytes=p.stat().st_size,**info['format'],audio=info['streams'][0],**dict(re.findall(r'(mean_volume|max_volume): ([-.0-9]+) dB',levels))))
print(json.dumps(rows,indent=2))
