"""Execute com Python 3. Gera uma chave nova para cada pacote local."""
import base64,gzip,json,hashlib,secrets,zipfile
from pathlib import Path
root=Path(__file__).resolve().parent.parent
paths=[*sorted((root/'public_html/media').glob('*.webp'))]
paths += [root/'public_html'/n for n in ['.htaccess','index.php']]
paths += [root/'sales-private'/n for n in """.htaccess accounts.php admin.html api.php app.php auth.php checklist.json commonNav.js config.example.php contact23.js core.php events.php filterNews.js findContent.js home.html import.php maintenance.php nav17.js preferences.js privacy.php readingControls.js render.php schema.sql seed.json site.css notices29.js verify29.js verify29.css tools30.js vendor/pdfjs/pdf.min.js vendor/pdfjs/pdf.worker.min.js vendor/pdfjs/LICENSE.txt vendor/pdfjs/LEIA-ME.txt vendor/qrcode/qrcode.js vendor/qrcode/LEIA-ME.txt""".split()]
missing=[p.relative_to(root).as_posix() for p in paths if not p.is_file() or p.is_symlink()]
assert not missing,'Arquivos ausentes (confira os ocultos, como .htaccess): '+', '.join(missing)
assert len(paths)>=39
data={p.relative_to(root).as_posix():base64.b64encode(p.read_bytes()).decode() for p in paths}
payload=gzip.compress(json.dumps(data).encode(),mtime=0)
key=secrets.token_hex(20)
tpl=(root/'installer/assistente.php.in').read_text()
auth=(root/'sales-private/auth.php').read_text()
tpl=tpl.replace('__TOTP__',auth[auth.index('function totp('):auth.index('function loginView(')])
core=(root/'sales-private/core.php').read_text()
tpl=tpl.replace('__SEAL__',core[core.index('function secretKey28('):core.index('function stamp(')])
tpl=tpl.replace('__KEY__',hashlib.sha256(key.encode()).hexdigest()).replace('__DIGEST__',hashlib.sha256(payload).hexdigest())
out=root/'dist'
out.mkdir(exist_ok=True)
with zipfile.ZipFile(out/'Instalador-Sales-V28.zip','w',zipfile.ZIP_DEFLATED) as z:
 z.writestr('instalar.php',tpl.rstrip().encode()+payload)
 z.writestr('CHAVE.txt','Chave de instalação de uso privado. Não envie este arquivo ao servidor ou ao GitHub.\n\n'+key+'\n')
 z.write(root/'INSTALACAO.md','INSTALACAO.md')
