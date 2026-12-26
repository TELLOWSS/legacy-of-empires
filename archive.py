from pathlib import Path
import re, zipfile, hashlib
app=Path("제국의혈통_RC2.html")
def assets(f):
    return [hashlib.sha256(x.encode()).hexdigest() for x in re.findall(r'data:image/[^;]+;base64,[a-zA-Z0-9+/=]+',f.read_text('utf8'))]
a=assets(next(Path('rc1').glob('*.html')))
b=assets(app)
assert len(a)==60 and len(b)==63 and a==re.findall('[a-f0-9]{64}',Path('rc1/ASSET_MANIFEST.md').read_text()) and set(a).issubset(b)
for i in range(1,7):
    log=Path(f'qa{i}.log')
    assert log.stat().st_mtime>=app.stat().st_mtime
    txt=log.read_text('utf8')
    assert 'pageerror' not in txt and txt.strip().endswith('PASS')
files=[app,Path('royal.css'),Path('build.py'),Path('archive.py')]
for g in ('rc1/*','art/*','*.md','*.js','qa*.log','qa*.cjs','after/*','before/*'):
    files.extend(x for x in Path('.').glob(g) if x.is_file())
manifest=Path("SHA256.txt")
manifest.write_text('\n'.join(hashlib.sha256(x.read_bytes()).hexdigest()+'  '+x.as_posix() for x in files)+'\n',encoding='utf8')
dest=Path('제국의혈통_RC2_소스와검증.zip')
with zipfile.ZipFile(dest,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=3) as z:
 for f in [*files,manifest]:z.write(f)
with zipfile.ZipFile(dest) as z:
 assert z.testzip() is None and z.read(app.name)==app.read_bytes()
 print(len(z.namelist()),dest.stat().st_size,app.stat().st_size)
