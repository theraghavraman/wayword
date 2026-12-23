"""Takes the needed languages out of the MASSIVE 1.1 phrase set.  python3 -I massive.py <source dir> <work dir>"""
import os, sys, tarfile
src, work = sys.argv[1:3]
os.makedirs(f'{work}/massive', exist_ok=True)
want = {f'1.1/data/{l}.jsonl' for l in ('en-US', 'ur-PK', 'hi-IN', 'fa-IR', 'ar-SA', 'el-GR')}
with tarfile.open(f'{src}/massive.tar.gz') as t:
    for m in t:
        if m.isfile() and m.name in want:
            data = t.extractfile(m).read()
            with open(f'{work}/massive/{os.path.basename(m.name)}', 'wb') as f: f.write(data)
            want.discard(m.name); print(m.name, len(data))
            if not want: break
sys.exit(f'missing {want}' if want else 0)
