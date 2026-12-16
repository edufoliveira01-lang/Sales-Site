"""Confere o pacote local sem abrir servidor ou modificar um banco."""
import base64, gzip, hashlib, json, re, zipfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
with zipfile.ZipFile(root/'dist/Instalador-Sales-V28.zip') as z:
    assert z.testzip() is None
    assert sorted(z.namelist())==['CHAVE.txt','INSTALACAO.md','instalar.php']
    key=z.read('CHAVE.txt').split()[-1]
    php,payload=z.read('instalar.php').split(b'__halt_compiler();',1)
    assert len(key)==40 and key not in php and hashlib.sha256(key).hexdigest().encode() in php
    assert hashlib.sha256(payload).hexdigest().encode() in php
    assert not re.search(b'__(KEY|DIGEST|TOTP|SEAL)__',php)
    files=json.loads(gzip.decompress(payload))
    assert set(files)=={p.relative_to(root).as_posix() for folder in ['public_html','sales-private'] for p in (root/folder).rglob('*') if p.is_file() and not p.name.startswith('atualizar-') and p.name!='config.php'}
    for name,b64 in files.items():
        assert name!='sales-private/config.php' and (root/name).read_bytes()==base64.b64decode(b64)
    assert (root/'INSTALACAO.md').read_bytes()==z.read('INSTALACAO.md')
    print('OK - chave, integridade, guia e',len(files),'arquivos de instalação')
