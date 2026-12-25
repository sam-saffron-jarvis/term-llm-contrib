"""Offline interaction regression test. No account, live server or credentials."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGE = '''<!doctype html><meta name="viewport" content="width=device-width">
<link rel="stylesheet" href="/style.css">
<style>body{margin:10px} .composer-box{position:relative;border:1px solid gray}</style>
<div id="root"><div id="transcript" style="height:380px;overflow:auto"><div style="height:2000px"></div></div>
<div class="composer"><div class="composer-box"><textarea id="promptInput"></textarea>
<div class="composer-actions"><button id="sendBtn">Send</button></div></div></div></div>
<div id="mount"></div>
<script type="module">
import {activate} from '/main.js';
let id = 'a';
const modern = !location.search;
const ui = {root, mount, onSessionChanged(fn){window.select = fn; fn(id); return () => {} }};
if (modern) ui.onActivityChanged = fn => {
  window.select = (sessionId, phase='idle') => fn({sessionId, phase});
  select(id);
  return () => {};
};
// This fixture schedules no other animation frames during the typing checks.
const raf = window.requestAnimationFrame.bind(window);
window.framesRequested = 0;
window.requestAnimationFrame = cb => { window.framesRequested++; return raf(cb); };
window.cleanup = activate(ui);
window.dog = document.querySelector('.romeo-pet');
window.writes = 0;
new MutationObserver(rows => writes += rows.length).observe(mount, {subtree:true,attributes:true});
window.hide = value => {
  Object.defineProperty(document,'hidden',{configurable:true, value});
  document.dispatchEvent(new Event('visibilitychange'));
};
</script>'''


def fixture(route):
    name = route.request.url.split('/')[-1]
    if name.endswith(('.js', '.css')) and (ROOT / name).is_file():
        return route.fulfill(path=ROOT / name)
    route.fulfill(content_type='text/html', body=PAGE)


def exercise(browser, mobile):
    page = browser.new_page(viewport={'width': 390 if mobile else 960, 'height': 760},
                            is_mobile=mobile, has_touch=mobile)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/*', fixture)
    page.clock.install(time='2026-01-01T12:00:00Z')
    page.clock.pause_at('2026-01-01T12:00:02Z')
    # Old switches must not shrink Romeo or suppress any behaviour.
    page.add_init_script("""Math.random = () => 0.01;
        localStorage.setItem('term-llm.romeo.v1', JSON.stringify({compact:true, sound:false, ritual:false, surprises:false}));""")
    page.goto('http://fixture.test/')
    tick = page.clock.run_for
    ev = page.evaluate
    tick(200)
    assert not errors, errors
    pet = page.locator('.romeo-pet')
    assert pet.is_visible()
    assert page.locator('.romeo-options, .romeo-panel, .romeo-layer input').count() == 0
    assert pet.bounding_box()['width'] == (84 if mobile else 108)
    assert ev('mount.getAnimations({subtree:true}).length') == 0
    ev('framesRequested = 0')
    tick(650)
    assert ev('framesRequested') == 0
    page.clock.fast_forward(4450)
    tick(250)
    assert ev('dog.dataset.state') == 'bedtime'
    page.clock.fast_forward(12650)
    tick(400)
    assert ev('dog.dataset.state') == 'sleep'
    ev('writes = 0')
    tick(1000)
    ev("for (let i=0; i<30; i++) transcript.dispatchEvent(new Event('scroll'))")
    assert ev('writes') == 0
    page.clock.fast_forward(93000)
    tick(350)
    assert ev('dog.dataset.dream') == 'ball'
    page.clock.fast_forward(6000)
    tick(250)
    assert ev('dog.dataset.state') == 'sleep'
    page.clock.fast_forward(115000)
    tick(350)
    assert ev('dog.dataset.act') == 'watch'
    assert page.locator('.romeo-visitor').is_visible()
    tick(2450)
    assert ev('dog.dataset.act') == 'stalk'
    assert ev("dog.querySelector('.romeo-head').style.transform") == ''
    field = page.locator('#promptInput')
    field.fill('unchanged draft')
    tick(320)
    assert ev('dog.dataset.state') == 'sit'
    box = pet.bounding_box()
    hit = page.touchscreen.tap if mobile else page.mouse.click
    hit(box['x'] + box['width'] / 2, box['y'] + 12)
    tick(150)
    assert ev('dog.dataset.state') == 'scritch'
    # The actual belly and nose must match the touch zones in the rolled-over pose.
    def pet_at(x, y):
        hit(box['x'] + box['width'] * x / 120, box['y'] + box['height'] * y / 85)
        tick(400)
    pet_at(60, 62)
    assert ev('dog.dataset.state') == 'belly'
    pet_at(50, 64)
    assert ev('dog.dataset.mood') == 'delighted'
    pet_at(86, 62)
    assert ev('dog.dataset.mood') == 'nose'
    assert ev('document.activeElement.id') == 'promptInput', ev('document.activeElement.outerHTML')
    rail = page.locator('.romeo-rail').bounding_box()
    for _ in range(2):
        hit(rail['x'] + rail['width'] - 30, rail['y'] + 15)
        tick(100)
    assert ev('dog.dataset.act') == 'watch', ev('dog.dataset.act')
    tick(200)
    assert ev('dog.dataset.act') == 'bow'
    assert page.locator('.romeo-ball').is_visible()
    assert ev('document.activeElement.id') == 'promptInput'
    tick(700)
    assert ev('dog.dataset.act') == 'chase'
    # Sample actual rendered ball centres through pickup, reversal and release.
    # Each frame has one ball, either on the rail or parented to the muzzle.
    ev("""() => {
      window.samples = [];
      function sample() {
        if (!dog.dataset.act) return;
        const visible = ['.romeo-held', '.romeo-ball'].map(s => document.querySelector(s).getBoundingClientRect()).filter(b => b.width > 0);
        samples.push([dog.dataset.act, ...visible.map(b => [b.x+b.width/2, b.y+b.height/2])]);
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    }""")
    tick(14500)
    frames = ev('samples')
    assert {'pick', 'turn', 'carry', 'drop'}.issubset({f[0] for f in frames})
    assert all(len(f) == 2 for f in frames)
    for (a, (x, y)), (b, (u, v)) in zip(frames, frames[1:]):
        assert abs(u-x) < box['width']*.09 and abs(v-y) < box['width']*.09, (a,b,x,y,u,v)
    fetch = page.get_by_role('button', name='Play fetch with Romeo')
    fetch.press('Enter')
    tick(600)
    assert page.locator('.romeo-ball').is_visible()
    assert ev('document.activeElement.className') == 'romeo-rail'
    field.focus()
    ev("select('b')")
    tick(120)
    assert not page.locator('.romeo-ball').is_visible()
    for phase, act in [('working', 'alert'), ('waiting', 'paw'), ('compacting', ''),
                       ('completed', 'paper'), ('working', 'alert'), ('failed', 'sad'), ('offline', 'lost')]:
        ev(f"select('b', '{phase}')")
        tick(120)
        assert ev('dog.dataset.act') == act, (act, ev('dog.dataset.act'))
        if phase == 'compacting':
            assert ev('dog.dataset.state') == 'walk'
    # Keep editing through the old typing-wander window, even during a reply.
    ev("select('b', 'working')")
    tick(1100)
    assert ev('dog.dataset.state') == 'walk'
    field.press('x')
    tick(100)
    assert ev('dog.dataset.state') == 'sit'
    assert ev('mount.getAnimations({subtree:true}).length') == 0
    ev('writes = framesRequested = 0')
    for i in range(12):
        field.press('y')
        if i == 4:
            ev("promptInput.style.height='84px'; select('b', 'compacting')")
        if i == 8:
            ev("select('b', 'working')")
        tick(500)
    assert ev('[writes, framesRequested, mount.getAnimations({subtree:true}).length]') == [0, 0, 0]
    assert ev('document.activeElement.id') == 'promptInput'
    assert field.input_value() == 'unchanged draftx' + 'y' * 12
    tick(1400)
    assert ev('dog.dataset.state') == 'sit'
    tick(400)
    assert ev('dog.dataset.state') == 'walk'
    field.fill('unchanged draft')
    tick(100)
    ev("select('b', 'completed')")
    tick(2450)
    assert not ev('dog.dataset.act')  # No stale paper delivery.
    # Coming back before the first timer tick must not suppress the next edit.
    field.press('z')
    tick(100)
    ev('hide(true)')
    page.clock.fast_forward(3500)
    ev('hide(false)')
    tick(50)
    field.fill('unchanged draft')
    tick(80)
    assert ev('mount.dataset.editing') == 'true'
    ev("select('b'); hide(true)")
    page.clock.fast_forward(30000)
    ev('hide(false)')
    tick(150)
    assert ev('dog.dataset.act') != 'jump'
    ev('hide(true)')
    page.clock.fast_forward(3600000)
    ev('hide(false)')
    tick(150)
    assert ev('dog.dataset.act') == 'jump'
    tick(900)
    assert ev('dog.dataset.act') == 'happy'
    assert field.input_value() == 'unchanged draft'
    page.reload()
    tick(200)
    page.emulate_media(reduced_motion='reduce')
    page.locator('.romeo-rail').wait_for(state='hidden', timeout=2000)
    ev("select('a', 'working')")
    tick(1500)
    assert ev('dog.style.transform') == 'translateX(24px)'
    assert ev('dog.getAnimations({subtree:true}).length') == 0
    ev('cleanup()')
    assert page.locator('.romeo-layer').count() == 0
    assert ev('mount.childElementCount') == 0
    page.emulate_media(reduced_motion='no-preference')
    page.goto('http://fixture.test/?legacy')
    tick(300)
    ev("sendBtn.className = 'loading'")
    tick(1000)
    assert ev('dog.dataset.state') == 'walk'
    # Follow multiple patrol bouts with a random roll that used to trigger sprints.
    ev('''() => {
      window.patrol = [];
      const sample = () => {
        patrol.push([dog.dataset.state, dog.dataset.rig, dog.getBoundingClientRect().left, performance.now()]);
        if (patrol.length < 600) requestAnimationFrame(sample);
      };
      sample();
    }''')
    tick(9500)
    patrol = ev('patrol')
    assert {row[0] for row in patrol} >= {'walk', 'sniff'}
    assert all(not row[1] for row in patrol)
    for a, b in zip(patrol, patrol[10:]):
        assert abs(b[2]-a[2]) <= box['width'] * .2 * (b[3]-a[3]+40) / 1000
    # Older hosts infer busy from the send button. A new edit should park
    # even an explicit fetch and leave neither a live rig nor a stranded ball.
    fetch.press('Space')
    tick(600)
    assert ev('dog.dataset.act') == 'chase'
    field.fill('legacy draft')
    tick(100)
    assert ev('dog.dataset.state') == 'sit'
    assert not ev('dog.dataset.rig') and not page.locator('.romeo-ball').is_visible()
    ev('writes = framesRequested = 0')
    for _ in range(6):
        field.press('x')
        tick(500)
    assert ev('[writes, framesRequested, mount.getAnimations({subtree:true}).length]') == [0, 0, 0]
    tick(1800)
    assert ev('dog.dataset.state') == 'walk' and not ev('dog.dataset.act')
    ev("sendBtn.className = ''")
    tick(300)
    assert ev('dog.dataset.state') == 'sit' and not ev('dog.dataset.act')
    ev("document.querySelector('.composer-box').replaceWith(document.createElement('div')); document.querySelector('.composer div').className='composer-box'")
    tick(500)
    assert ev('dog.isConnected')
    assert not errors, errors
    page.close()
    print('Passed:', 'touch' if mobile else 'desktop')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        try:
            for phone in [False, True]:
                exercise(browser, phone)
        finally:
            browser.close()
