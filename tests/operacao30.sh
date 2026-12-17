#!/usr/bin/env bash
# Backup do banco, teste de restauração e retenção (V30.2), com falhas provocadas. Somente em instância de teste.
# Uso: INSTANCIA=/caminho/da/pasta-privada-de-teste bash tests/operacao30.sh
# Exige em config.php: backup_dir, backup_key_file e restore_test_db (banco vazio só para o teste). Restaura o config.php ao final.
set -u
DIR="${INSTANCIA:?Defina INSTANCIA com a pasta privada da instância de teste}"
cd "$DIR" || exit 2
CFG="$DIR/config.php"; BAK="$(mktemp)"; cp "$CFG" "$BAK"; OK=0; BAD=0
trap 'cp "$BAK" "$CFG"; rm -f "$BAK"' EXIT
ok(){ if [ "$2" = "0" ]; then OK=$((OK+1)); echo "OK     $1"; else BAD=$((BAD+1)); echo "FALHOU $1"; fi; }
run(){ php maintenance.php "$@" 2>&1; }
cfgget(){ php -r "\$c=require '$CFG'; echo \$c['$1']??'';"; }
BDIR="$(cfgget backup_dir)"; KEY="$(cfgget backup_key_file)"; TDB="$(cfgget restore_test_db)"
MAIN="$(php -r "\$c=require '$CFG'; preg_match('/dbname=([^;]*)/',\$c['dsn'],\$m); echo \$m[1];")"
DBU="$(cfgget user)"; DBP="$(cfgget password)"
sql(){ MYSQL_PWD="$DBP" mysql --default-character-set=utf8mb4 -u"$DBU" "$@"; }
[ -n "$BDIR" ] && [ -n "$KEY" ] && [ -n "$TDB" ] || { echo "Configure backup_dir, backup_key_file e restore_test_db."; exit 2; }
out="$(run dbbackup)"; echo "$out" | grep -q "gravado e verificado"; ok "dbbackup grava e verifica o arquivo cifrado" $?
F="$(ls -1t "$BDIR"/sales-db-*.dbenc | head -1)"
[ "$(stat -c %a "$F")" = "600" ]; ok "arquivo do backup só é legível pelo dono (600)" $?
! grep -q "INSERT INTO" "$F"; ok "o arquivo não contém SQL legível (cifrado)" $?
out="$(run dbtest)"; echo "$out" | grep -q "Teste de restauração aprovado"; ok "dbtest restaura em banco separado e confere as contagens" $?
n="$(sql "$TDB" -N -e "SHOW TABLES" | wc -l)"; [ "$n" = "0" ]; ok "o banco de teste volta a ficar vazio" $?
sql "$MAIN" -N -e "SELECT COUNT(*) FROM sa_activity WHERE action='Restauração testada'" | grep -qv '^0$'; ok "o teste fica registrado em Atividades (aparece em Saúde)" $?
# chave errada
printf 'chave-errada-com-mais-de-trinta-e-dois-caracteres-xyz' > "$BDIR/../chave-errada.txt"; chmod 600 "$BDIR/../chave-errada.txt"
sed -i "s#'backup_key_file' => '[^']*'#'backup_key_file' => '$BDIR/../chave-errada.txt'#" "$CFG"
out="$(run dbtest "$F")"; echo "$out" | grep -q "Chave incorreta"; ok "chave errada: restauração recusada e nada gravado" $?
cp "$BAK" "$CFG"; rm -f "$BDIR/../chave-errada.txt"
# arquivo truncado e adulterado
cp "$F" "$BDIR/sales-db-99990101-000000-aaaaaaaa.dbenc"; head -c $(( $(stat -c %s "$F") - 40 )) "$F" > "$BDIR/sales-db-99990101-000000-aaaaaaaa.dbenc"
out="$(run dbtest "$BDIR/sales-db-99990101-000000-aaaaaaaa.dbenc")"; echo "$out" | grep -qiE "truncado|incompleto|corrompido|divergente"; ok "arquivo truncado é recusado" $?
cp "$F" "$BDIR/sales-db-99990101-000000-aaaaaaaa.dbenc"; python3 - "$BDIR/sales-db-99990101-000000-aaaaaaaa.dbenc" <<'P'
import sys
p=sys.argv[1];b=bytearray(open(p,'rb').read());b[200]^=1;open(p,'wb').write(b)
P
out="$(run dbtest "$BDIR/sales-db-99990101-000000-aaaaaaaa.dbenc")"; echo "$out" | grep -qiE "adulterado|incorreta|corrompido|divergente"; ok "arquivo adulterado é recusado" $?
rm -f "$BDIR"/sales-db-99990101-000000-aaaaaaaa.dbenc
# banco de teste igual ao do site
sed -i "s#'restore_test_db' => '[^']*'#'restore_test_db' => '$MAIN'#" "$CFG"
out="$(run dbtest)"; echo "$out" | grep -q "não pode ser o banco do site"; ok "restore_test_db igual ao banco do site é recusado" $?
sql "$MAIN" -N -e "SELECT COUNT(*) FROM sa_users" | grep -qv '^0$'; ok "o banco do site continua intacto depois da recusa" $?
cp "$BAK" "$CFG"
# banco de teste com tabela estranha não é apagado
sql "$TDB" -e "CREATE TABLE minha_tabela(x INT)"
out="$(run dbtest)"; echo "$out" | grep -q "não são do Sales"; ok "banco de teste com tabela estranha é recusado" $?
sql "$TDB" -N -e "SHOW TABLES LIKE 'minha_tabela'" | grep -q minha_tabela; ok "a tabela estranha não foi apagada" $?
sql "$TDB" -e "DROP TABLE minha_tabela"
# dbrestore em banco com tabelas sa_
sql "$TDB" -e "CREATE TABLE sa_x(x INT)"
out="$(run dbrestore "$F" "$TDB")"; echo "$out" | grep -q "precisa estar vazio"; ok "dbrestore em banco com tabelas sa_ é recusado" $?
sql "$TDB" -e "DROP TABLE sa_x"
# chave dentro da pasta pública
PUB="$(cfgget public_dir)"; cp "$KEY" "$PUB/chave-teste.txt"
sed -i "s#'backup_key_file' => '[^']*'#'backup_key_file' => '$PUB/chave-teste.txt'#" "$CFG"
out="$(run dbbackup)"; echo "$out" | grep -q "fora da pasta pública"; ok "chave dentro da pasta pública é recusada" $?
rm -f "$PUB/chave-teste.txt"; cp "$BAK" "$CFG"
# retenção
out="$(run review)"; echo "$out" | grep -q "Pedidos elegíveis para exclusão"; ok "review informa quantos pedidos passariam do prazo" $?
out="$(run cleanup)"; echo "$out" | grep -q "Pedidos excluídos" && n=1 || n=0; [ "$(cfgget purge_enabled)" = "1" ] && true || { [ $n = 0 ]; ok "com purge_enabled desligado, cleanup não exclui pedidos" $?; }
# retenção com exclusão real: pedidos fictícios, prazo definido no painel (sa_settings) e purge_enabled ligado só neste teste
NOW="$(date +%s)"; ST="2026-01-01T00:00:00Z"
sql "$MAIN" -e "DELETE FROM sa_inbox WHERE id LIKE 'ret30%'; INSERT INTO sa_inbox(id,kind,name,phone,subject,stamp,status,closed_at) VALUES ('ret30old0000000000000000000000a1','Orientação previdenciária','Teste retenção antigo','13900000001','Manhã','$ST','Concluído',$((NOW-40*86400))),('ret30new0000000000000000000000a2','Orientação previdenciária','Teste retenção recente','13900000002','Manhã','$ST','Concluído',$((NOW-5*86400))),('ret30open000000000000000000000a3','Orientação previdenciária','Teste retenção aberto','13900000003','Manhã','$ST','Novo',NULL); REPLACE INTO sa_settings VALUES('retention_days','30','$ST')"
out="$(run review)"; echo "$out" | grep -q "elegíveis para exclusão: 1$"; ok "prazo do painel (30 dias): só 1 pedido concluído passou do prazo" $?
sed -i "s#'purge_enabled' => false#'purge_enabled' => true#" "$CFG"
out="$(run cleanup)"; echo "$out" | grep -q "Pedidos excluídos: 1$"; ok "com purge_enabled ligado, cleanup exclui só o pedido vencido" $?
[ "$(sql "$MAIN" -N -e "SELECT COUNT(*) FROM sa_inbox WHERE id LIKE 'ret30%'")" = "2" ]; ok "o pedido recente e o aberto continuam" $?
cp "$BAK" "$CFG"
sql "$MAIN" -e "DELETE FROM sa_inbox WHERE id LIKE 'ret30%'; DELETE FROM sa_settings WHERE k='retention_days'"
# retenção de cópias: mantém só keep_backups (mínimo 2)
for i in 1 2 3; do run dbbackup >/dev/null; done
c="$(ls -1 "$BDIR"/sales-db-*.dbenc | wc -l)"; k="$(cfgget keep_backups)"; [ "$c" -le "$k" ]; ok "rodízio de cópias respeita keep_backups ($c de no máximo $k)" $?
echo "ok=$OK falhas=$BAD"; [ "$BAD" = 0 ]
