#!/bin/sh
# Startskript des Containers:
#  1. /data vorbereiten und dem Benutzer "node" geben. Coolify hängt das
#     Volume je nach Einstellung mit Root-Rechten ein; ohne diesen Schritt
#     könnte die Anwendung dort keine Datenbank anlegen.
#  2. Ausstehende Datenbank-Migrationen einspielen.
#  3. Den Server als Benutzer "node" starten, auf allen Netzwerkadressen.
# Jeder Schritt schreibt eine Zeile ins Protokoll (Coolify: Logs der Anwendung).
set -e

# Docker setzt HOSTNAME auf die Container-ID. Next.js würde dann nur auf
# dieser Adresse lauschen, und Healthcheck sowie Proxy erreichen ihn nicht.
export HOSTNAME=0.0.0.0
export PORT="${PORT:-3000}"
# Keine Nutzungsstatistik von Prisma; spart beim Start auch Netzwerkzugriffe.
export CHECKPOINT_DISABLE=1

als_node=""
if [ "$(id -u)" = "0" ]; then
  mkdir -p /data/uploads /data/mails
  chown -R node:node /data
  if command -v setpriv >/dev/null 2>&1; then
    # HOME mitwechseln, sonst versuchen Programme nach /root zu schreiben.
    als_node="setpriv --reuid=node --regid=node --init-groups env HOME=/home/node"
  else
    echo "[Start] Hinweis: setpriv fehlt, die Anwendung läuft als root."
  fi
fi

if ! $als_node sh -c 'touch /data/.schreibtest && rm -f /data/.schreibtest' 2>/dev/null; then
  echo "[Start] FEHLER: In /data kann nicht geschrieben werden. In Coolify unter 'Persistent Storage' ein Volume auf /data einhängen." >&2
  exit 1
fi

echo "[Start] Datenbank: ${DATABASE_URL}"
echo "[Start] Spiele Migrationen ein ..."
cd /migrate
if ! $als_node ./node_modules/.bin/prisma migrate deploy; then
  echo "[Start] FEHLER: Die Datenbank-Migration ist fehlgeschlagen (Meldung siehe oben)." >&2
  exit 1
fi

echo "[Start] Starte Server auf Port ${PORT} ..."
cd /app
exec $als_node node server.js
