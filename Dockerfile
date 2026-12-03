# syntax=docker/dockerfile:1
# Image für Coolify: baut die Next.js-Anwendung als "standalone" und spielt
# beim Start ausstehende Datenbank-Migrationen ein.

FROM node:26-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# --- Abhängigkeiten ---------------------------------------------------------
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# --- Build ------------------------------------------------------------------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# "npm run build" erzeugt zuerst den Prisma-Client, dann die Anwendung.
# Die Datenbankdatei wird dafür nicht gebraucht.
RUN npm run build

# --- Prisma-CLI für Migrationen ---------------------------------------------
# Das standalone-Ergebnis enthält die CLI nicht. Sie wird hier getrennt
# installiert, in genau der Version aus der package.json.
FROM base AS migrate-tools
WORKDIR /migrate
COPY package.json ./app-package.json
RUN npm init -y > /dev/null \
 && npm install --no-audit --no-fund \
      "prisma@$(node -p "require('./app-package.json').devDependencies.prisma")" \
      "dotenv@$(node -p "require('./app-package.json').devDependencies.dotenv")" \
 && rm app-package.json \
 # Lädt die Schema-Engine schon beim Build, nicht erst beim Containerstart.
 && ./node_modules/.bin/prisma --version

# --- Laufzeit ---------------------------------------------------------------
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Alles, was bleiben muss, liegt auf dem persistenten Volume /data.
ENV DATABASE_URL=file:/data/kundenakte.db
ENV UPLOAD_DIR=/data/uploads
ENV MAIL_ABLAGE=/data/mails

# Die Schema-Engine von Prisma braucht OpenSSL.
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl \
 && rm -rf /var/lib/apt/lists/*

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

COPY --from=migrate-tools --chown=node:node /migrate /migrate
COPY --chown=node:node prisma /migrate/prisma
COPY --chown=node:node prisma7.config.ts /migrate/prisma7.config.ts

# Ablage für die SQLite-Datenbank und hochgeladene Dokumente. In Coolify als
# persistentes Volume auf /data einhängen, sonst gehen die Daten bei jedem
# Deployment verloren.
RUN mkdir -p /data/uploads /data/mails && chown -R node:node /data

# Startskript: richtet die Rechte auf /data ein, spielt Migrationen ein und
# startet den Server als Benutzer "node". Der Container startet deshalb als
# root; die Anwendung selbst läuft nicht als root. Zeilenenden vorsichtshalber
# auf Unix umstellen, falls das Repository unter Windows ausgecheckt wurde.
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh && chmod 755 /usr/local/bin/docker-entrypoint.sh

EXPOSE 3000

# Großzügige Startzeit: Beim ersten Start legt die Migration die Datenbank an.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Schlägt die Migration fehl, startet der Container nicht und Coolify behält die alte Version.
CMD ["/usr/local/bin/docker-entrypoint.sh"]
