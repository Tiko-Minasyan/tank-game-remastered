"""Playwright reproduction. Start from repository root. Supply the original jQuery file."""
from pathlib import Path
import hashlib, json, sys
from playwright.sync_api import sync_playwright
root = Path(__file__).resolve().parents[2]
out = root/'research/results'
screens = root/'research/screens'
jquery = Path(sys.argv[1])
assert hashlib.sha256(jquery.read_bytes()).hexdigest() == '160a426ff2894252cd7cebbdd6d6b7da8fcd319c65b70468f10b6690c45d02ef'
record = json.loads((out/'replay.json').read_text())
clock = """
let now=0,frame=0,idx=0,raf,id=0,seed=1;
const jobs=new Map();
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
window.requestAnimationFrame=fn=>{raf=fn};
function schedule(fn,ms,repeat){jobs.set(++id,{fn,due:now+ms*60,repeat});return id}
window.setInterval=(fn,ms)=>schedule(fn,ms,ms);
window.setTimeout=(fn,ms)=>schedule(fn,ms,0);
window.clearTimeout=window.clearInterval=k=>jobs.delete(k);
HTMLMediaElement.prototype.play=function(){return Promise.resolve()};
window.advance=n=>{
 while(frame<n){
   while(idx<events.length&&events[idx][0]===frame){
     const [,keyCode,pressed]=events[idx++];
     document.dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{keyCode,bubbles:true}));
   }
   const end=++frame*1000;
   for(;;){
     let next=null,index;
     for(const [k,t] of jobs)if(t.due<=end&&(!next||t.due<next.due)){next=t;index=k}
     if(!next)break;
     now=next.due;
     if(next.repeat)next.due+=next.repeat*60;else jobs.delete(index);
     next.fn();
   }
   now=end;raf();
 }
 return {frame,idx,life,armor,level,score,bossLife,bossAlive,bossComing,bossPower,gameLost,time,ammo:bulletCount+1,fuel,foes:enemies.length,wave:waveEnemies.length}
};
"""
errors=[]
report={}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=sys.argv[2] if len(sys.argv)>2 else '/usr/bin/chromium',args=['--mute-audio'])
    report['chromium']=browser.version
    def load(virtual=False,offline=False):
        page=browser.new_page(viewport={'width':1400,'height':680})
        page.on("pageerror",lambda err: errors.append(str(err)))
        page.route('https://ajax.googleapis.com/**',lambda route: route.abort() if offline else route.fulfill(path=jquery,content_type='application/javascript'))
        # Attach the deterministic clock after jQuery has initialized.
        page.goto((root/'original'/'index.html').as_uri())
        page.wait_for_function('Array.from(document.querySelectorAll("canvas")).length===1',polling=50)
        if not offline:
            page.evaluate('Promise.all([playerImg,backgroundImg,enemy1Img,boss1Img,boss2Img,boss3Img,boss4Img,explosionImg].map(i=>i.decode()))')
        if virtual: page.add_script_tag(content=clock)
        return page
    p=load(offline=True)
    p.keyboard.press('Enter')
    report['cdnBlocked']=[errors.copy(),p.evaluate('gameStarted')]
    p.close()
    errors.clear()
    p=load()
    p.keyboard.press('Enter')
    p.keyboard.down('ArrowRight')
    p.keyboard.down('Space')
    p.wait_for_timeout(420)
    p.keyboard.up('Space')
    p.keyboard.up('ArrowRight')
    report['live']=p.evaluate('({started:gameStarted,ammo:bulletCount+1,x:player.x,musicReady:music.readyState})')
    p.wait_for_function('gameLost',timeout=35000)
    report['live']['lostAt']=p.evaluate('time')
    with p.expect_navigation(): p.keyboard.press('Enter')
    report['live']['firstEnterAfterDeath']=p.evaluate('gameStarted')
    p.keyboard.press('Enter')
    report['live']['secondEnterAfterDeath']=p.evaluate('gameStarted')
    report['widths']={}
    for width,height in [(390,844),(1280,720),(1366,768),(1920,1080)]:
        p.set_viewport_size(dict(width=width,height=height))
        report['widths'][width]=p.evaluate('({canvasRight:canvas.getBoundingClientRect().right,scrollWidth:document.body.scrollWidth})')
    p.close()
    p=load(True)
    p.evaluate('a=>window.events=a',record['events'])
    p.keyboard.press('Enter')
    report['replay']={}
    def shot(name):
        # Native page capture, no canvas modifications. Save as JPEG for GitHub previews.
        p.screenshot(path=str(screens/(name+'.jpg')),clip={'x':9,'y':9,'width':1350,'height':600},quality=94,type='jpeg')
    for n,name in [(875,'warning'),(930,'formation'),(3922,'pursuit'),(9030,'crossfire'),(12520,'tracking'),(13300,'charge'),(13420,'discharge'),(round(record['seconds']*60),'level-three')]:
        report['replay'][name]=p.evaluate('advance('+str(n)+')')
        shot(name)
    last=report['replay']['level-three']
    print(last,flush=True)
    assert last['level']==3 and last['score']==record['score'] and not last['gameLost']
    p.close()
    for level,ticks in [(3,505),(4,140)]:
        p=load(True)
        p.evaluate('window.events=[]')
        p.keyboard.press('Enter')
        p.evaluate('level='+str(level)+';bossComing=true;window.bossAlarmInterval=-1;bossAlarmCount=3;bossAlarm()')
        p.evaluate('for(let k=1;k<='+str(ticks)+';k++){life=200;advance(k)}')
        shot('fixture-'+str(level))
        p.close()
    report['errors']=errors
    browser.close()
(out/'browser.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
