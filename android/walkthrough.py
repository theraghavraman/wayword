"""Installs the APK on the running emulator and uses it like a new learner would, saving screenshots.

Usage: walkthrough.py new.apk [screenshots folder] [older.apk]
With an older APK it also checks that updating keeps the learner's progress.
"""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET

PKG = 'com.theraghavraman.wayword'
ADB = os.path.join(os.environ.get('ANDROID_HOME') or os.path.expanduser('~/Library/Android/sdk'), 'platform-tools', 'adb')
SCREENS = sys.argv[2] if len(sys.argv) > 2 else 'screens'
os.makedirs(SCREENS, exist_ok=True)


def adb(*args, check=True, timeout=90):
    r = subprocess.run([ADB, '-e', *args], capture_output=True, timeout=timeout)
    if check and r.returncode:
        raise RuntimeError(f"adb {' '.join(args)}: {r.stderr.decode(errors='replace')}")
    return r.stdout


def shell(cmd, **kw):
    return adb('shell', cmd, **kw).decode(errors='replace')


def nodes():
    shell('uiautomator dump /sdcard/ui.xml', check=False)
    try:
        root = ET.fromstring(adb('exec-out', 'cat', '/sdcard/ui.xml', check=False))
    except ET.ParseError:
        return []
    out = []
    for n in root.iter('node'):
        label = f"{n.get('text') or ''} {n.get('content-desc') or ''}".strip()
        box = [int(x) for x in re.findall(r'-?\d+', n.get('bounds', ''))]
        if label and len(box) == 4:
            out.append((label, box))
    return out


def find(text, seconds=40):
    end = time.time() + seconds
    seen = []
    while time.time() < end:
        seen = nodes()
        visible = [(l, b) for l, b in seen if b[2] > b[0] and b[3] > b[1]]
        # An exact label wins, so "Me" is the tab and not "Names and friends".
        for match in (lambda l: l.strip().lower() == text.lower(), lambda l: text.lower() in l.lower()):
            for label, box in visible:
                if match(label):
                    return box
        for label, box in seen:  # a slow emulator may show "System UI isn't responding"
            if label.strip() == 'Wait':
                shell(f'input tap {(box[0] + box[2]) // 2} {(box[1] + box[3]) // 2}')
        time.sleep(0.7)
    shot('failure')
    raise SystemExit(f'Never saw "{text}". On screen: {[s[0] for s in seen][:40]}')


def tap(text):
    x0, y0, x1, y1 = find(text)
    shell(f'input tap {(x0 + x1) // 2} {(y0 + y1) // 2}')
    print('tapped', text, flush=True)


def shot(name):
    with open(f'{SCREENS}/{name}.png', 'wb') as f:
        f.write(adb('exec-out', 'screencap', '-p'))


def launch():
    shell(f'am start -W -n {PKG}/.MainActivity')


def fresh(apk):
    adb('uninstall', PKG, check=False)  # start like a new learner
    adb('install', apk, timeout=180)
    launch()
    find('Get on board')


def first_lesson(language):
    tap('Get on board')
    tap(language)
    tap('A steady ride')
    tap('I am new to it')
    tap('On the platform')
    find('What does this mean')


def leave_lesson():
    shell('input keyevent BACK')
    tap('Leave')
    find('In progress')


def errors():
    log = adb('logcat', '-d', timeout=60).decode(errors='replace')
    bad = [l for l in log.splitlines() if ('Uncaught' in l and 'CONSOLE' in l) or (PKG in l and ('FATAL' in l or 'ANR in' in l or 'has died' in l and 'crash' in l))]
    bad += re.findall(rf'FATAL EXCEPTION.*\n.*{re.escape(PKG)}.*', log)
    if bad:
        raise SystemExit('Errors in the log:\n' + '\n'.join(bad[:20]))


adb('wait-for-device', timeout=600)
end = time.time() + 420
while shell('getprop sys.boot_completed', check=False).strip() != '1':
    if time.time() > end:
        raise SystemExit('The emulator did not finish booting')
    time.sleep(3)
print('emulator is up', flush=True)
for k in ('window_animation_scale', 'transition_animation_scale', 'animator_duration_scale'):
    shell(f'settings put global {k} 0')
print(re.findall(r'Current WebView package.*', shell('dumpsys webviewupdate')))
adb('logcat', '-c', check=False)

if len(sys.argv) > 3:
    fresh(sys.argv[3])
    first_lesson('Spanish')
    leave_lesson()
    adb('install', '-r', sys.argv[1], timeout=180)
    launch()
    find('In progress')
    errors()
    print('progress survived the update', flush=True)

fresh(sys.argv[1])
shot('1-welcome')
tap('Get on board')
tap('Spanish')
tap('A steady ride')
tap('I am new to it')
find('First hellos')
shot('2-line')
tap('On the platform')
find('What does this mean')
shot('3-lesson')
tap('hello')
tap('Check')
find('Continue')
shot('4-answer')
tap('Continue')
find('What does this mean')

shell('input keyevent BACK')
tap('Keep going')
find('What does this mean')
shell('input keyevent BACK')
find('Get off here')
shot('5-back')
tap('Leave')
find('In progress')

shell(f'am force-stop {PKG}')
launch()
find('In progress')
print('progress survived a restart', flush=True)

shell('cmd uimode night yes')
time.sleep(4)
find('In progress')
shot('6-dark')
tap('Me')
find('Traveller')
shot('7-me')
shell('input keyevent BACK')
find('First hellos')

shell('cmd uimode night no')
time.sleep(4)
now = 'Spanish'
for language in ('Farsi', 'Arabic', 'Urdu', 'Hebrew', 'Mandarin', 'Russian', 'Greek', 'Latin', 'English'):
    tap(f'Change language, now {now}')
    tap(language)
    find(f'Change language, now {language}')
    tap('On the platform')
    find('What does this mean')
    shot(f'8-{language.lower()}')
    tap('what you say when you meet someone' if language == 'English' else 'hello')
    tap('Check')
    tap('Continue')
    find('What does this mean')
    leave_lesson()
    now = language
shell('input keyevent BACK')
time.sleep(2)
top = shell('dumpsys activity activities | grep -E "topResumedActivity|ResumedActivity" | head -1')
if PKG in top:
    raise SystemExit('Back on the first screen should leave the app')

errors()
print('walkthrough passed')
