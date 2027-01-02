#!/usr/bin/env bash
# Backup do banco de producao em formato custom do pg_dump.
# Uso: DATABASE_URL="postgresql://..." bash scripts/backup.sh [pasta]
# Use a connection string direta do Neon, sem o host com -pooler,
# e um pg_dump de versao igual ou maior que a do servidor.
set -euo pipefail

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL ausente. Exporte a connection string direta antes de rodar." >&2
  exit 1
fi

PASTA="${1:-backups}"
mkdir -p "$PASTA"
ARQUIVO="$PASTA/crcj-$(date +%Y%m%d-%H%M%S).dump"

umask 077
pg_dump --format=custom --no-owner --no-privileges --file="$ARQUIVO" "$DATABASE_URL"
echo "Backup gravado em $ARQUIVO"
ls -lh "$ARQUIVO"
