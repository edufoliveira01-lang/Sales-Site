#!/usr/bin/env bash
# Envia sales-private/ para a pasta privada da HOMOLOGAÇÃO por FTPS (lftp).
# Nunca grava senha em disco nem na linha de comando. Não apaga arquivos no servidor.
# Variáveis: FTP_HOST FTP_USER FTP_PASSWORD (obrigatórias)
#            FTP_TLS=1 (padrão; 0 só em teste local) FTP_PORT=21 FTP_VERIFY_CERT=yes
set -euo pipefail
: "${FTP_HOST:?Defina FTP_HOST}" "${FTP_USER:?Defina FTP_USER}" "${FTP_PASSWORD:?Defina FTP_PASSWORD}"
TLS="${FTP_TLS:-1}"; PORT="${FTP_PORT:-21}"; VERIFY="${FTP_VERIFY_CERT:-yes}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAGE="$(mktemp -d)"; FLAG_ON=0
SETTINGS="set net:max-retries 2; set net:timeout 20; set cmd:fail-exit yes; set ftp:passive-mode on"
if [ "$TLS" = "1" ]; then SETTINGS="$SETTINGS; set ftp:ssl-force true; set ftp:ssl-protect-data true; set ssl:verify-certificate $VERIFY"; else SETTINGS="$SETTINGS; set ftp:ssl-allow no"; fi
case "$FTP_PASSWORD$FTP_USER" in *\'*|*\"*|*\\*|*$'\n'*) echo "ERRO: usuário/senha FTP não podem ter aspas, barra invertida ou quebra de linha."; exit 2;; esac
# A senha vai por entrada padrão (não aparece na lista de processos nem em arquivo).
run() { lftp -f /dev/stdin <<LFTP
$SETTINGS; open -p $PORT -u '$FTP_USER','$FTP_PASSWORD' '$FTP_HOST'; $1
LFTP
}
remote_flag_off() { if [ "$FLAG_ON" = "1" ]; then run "rm -f MANUTENCAO" >/dev/null 2>&1 && FLAG_ON=0; fi; }

trap 'rm -rf "$STAGE" "$STAGE.flag"; remote_flag_off || true' EXIT

echo "1/6 Conferindo o destino"
LIST="$(run "cls -1")"
for need in config.php app.php core.php; do
  echo "$LIST" | grep -qx "$need" || { echo "ERRO: $need não está no destino. Esta não parece a pasta privada da instalação. Nada foi enviado."; exit 2; }
done
echo "$LIST" | grep -qx "index.php" && { echo "ERRO: index.php no destino indica pasta PÚBLICA. Nada foi enviado."; exit 2; }
echo "$LIST" | grep -qx "public_html" && { echo "ERRO: destino é a raiz da conta. Use uma conta FTP limitada à pasta privada."; exit 2; }

echo "2/6 Preparando o pacote"
cp -R "$ROOT/sales-private/." "$STAGE/"
rm -f "$STAGE/config.php" "$STAGE/.htaccess" "$STAGE/migracao.sales" "$STAGE"/*.sales "$STAGE/MANUTENCAO"; rm -rf "$STAGE/sessoes"
SHA="${GITHUB_SHA:-$(git -C "$ROOT" rev-parse HEAD 2>/dev/null || echo local)}"
printf 'commit=%s\nenviado=%s\n' "$SHA" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$STAGE/VERSAO.txt"
COUNT="$(find "$STAGE" -type f | wc -l)"; echo "   $COUNT arquivos"

echo "3/6 Ligando a página de manutenção (expira sozinha em 10 minutos)"
date +%s > "$STAGE.flag"; run "put -O . \"$STAGE.flag\" -o MANUTENCAO"; FLAG_ON=1; rm -f "$STAGE.flag"

echo "4/6 Enviando"
run "mirror -R --no-perms --no-umask --parallel=2 --exclude-glob MANUTENCAO \"$STAGE\" ."

echo "5/6 Conferindo o que foi enviado"
DIFF="$(run "mirror -R --dry-run --ignore-time --no-perms --exclude-glob MANUTENCAO \"$STAGE\" ." | grep -v -E '^\s*$' || true)"
if [ -n "$DIFF" ]; then echo "ERRO: diferenças após o envio:"; echo "$DIFF"; exit 3; fi
REMOTE_SHA="$(run "cat VERSAO.txt" | sed -n 's/^commit=//p')"
[ "$REMOTE_SHA" = "$SHA" ] || { echo "ERRO: VERSAO.txt do servidor não confere."; exit 3; }

echo "6/6 Desligando a manutenção"
remote_flag_off; [ "$FLAG_ON" = "0" ] || { echo "ERRO: não consegui remover MANUTENCAO. Remova pelo Gerenciador de Arquivos."; exit 4; }
echo "OK: homologação atualizada para ${SHA:0:7}"
