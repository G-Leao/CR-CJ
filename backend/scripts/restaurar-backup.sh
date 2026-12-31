#!/usr/bin/env bash
# Restauracao de um backup gerado por scripts/backup.sh.
# Uso: DATABASE_URL="postgresql://..." CONFIRMO_RESTAURAR=sim \
#        bash scripts/restaurar-backup.sh backups/crcj-AAAAMMDD-HHMMSS.dump
# Restaure primeiro num banco de teste vazio e confira os dados.
# So restaure por cima do banco de producao com a equipe fora do sistema.
set -euo pipefail

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL ausente. Exporte a connection string direta antes de rodar." >&2
  exit 1
fi

if [ "${CONFIRMO_RESTAURAR:-}" != "sim" ]; then
  echo "Restauracao nao confirmada. Rode de novo com CONFIRMO_RESTAURAR=sim." >&2
  exit 1
fi

ARQUIVO="${1:-}"
if [ -z "$ARQUIVO" ] || [ ! -f "$ARQUIVO" ]; then
  echo "Informe o arquivo .dump existente como primeiro argumento." >&2
  exit 1
fi

pg_restore --no-owner --no-privileges --single-transaction \
  --dbname="$DATABASE_URL" "$ARQUIVO"
echo "Restauracao concluida a partir de $ARQUIVO"
