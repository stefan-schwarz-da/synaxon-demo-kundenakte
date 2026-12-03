/*
  Warnings:

  - The required column `newsletterToken` was added to the `Ansprechpartner` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- CreateTable
CREATE TABLE "twoFactor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "secret" TEXT NOT NULL,
    "backupCodes" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "verified" BOOLEAN DEFAULT true,
    "failedVerificationCount" INTEGER DEFAULT 0,
    "lockedUntil" DATETIME,
    CONSTRAINT "twoFactor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Einladung" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "gueltigBis" DATETIME NOT NULL,
    "verwendetAm" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Einladung_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Vertrag" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kundeId" TEXT NOT NULL,
    "vertragsart" TEXT NOT NULL,
    "titel" TEXT NOT NULL,
    "vertragsnummer" TEXT,
    "leistung" TEXT,
    "beginn" DATETIME NOT NULL,
    "mindestlaufzeitMonate" INTEGER NOT NULL DEFAULT 12,
    "verlaengerungMonate" INTEGER NOT NULL DEFAULT 12,
    "kuendigungsfristWert" INTEGER NOT NULL DEFAULT 3,
    "kuendigungsfristEinheit" TEXT NOT NULL DEFAULT 'MONATE',
    "status" TEXT NOT NULL DEFAULT 'AKTIV',
    "gekuendigtZum" DATETIME,
    "notizen" TEXT,
    "imPortalSichtbar" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Vertrag_kundeId_fkey" FOREIGN KEY ("kundeId") REFERENCES "Kunde" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Dokument" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kundeId" TEXT NOT NULL,
    "vertragId" TEXT,
    "titel" TEXT NOT NULL,
    "dateiname" TEXT NOT NULL,
    "mimeTyp" TEXT NOT NULL,
    "groesse" INTEGER NOT NULL,
    "speicherName" TEXT NOT NULL,
    "imPortalSichtbar" BOOLEAN NOT NULL DEFAULT false,
    "hochgeladenVon" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Dokument_kundeId_fkey" FOREIGN KEY ("kundeId") REFERENCES "Kunde" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Dokument_vertragId_fkey" FOREIGN KEY ("vertragId") REFERENCES "Vertrag" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Lizenzkonto" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "lieferant" TEXT NOT NULL,
    "externeId" TEXT NOT NULL,
    "externerName" TEXT,
    "kundeId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Lizenzkonto_kundeId_fkey" FOREIGN KEY ("kundeId") REFERENCES "Kunde" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Lizenzimport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "lieferant" TEXT NOT NULL,
    "abrechnungsmonat" TEXT NOT NULL,
    "dateiname" TEXT NOT NULL,
    "pruefsumme" TEXT NOT NULL,
    "zeilenAnzahl" INTEGER NOT NULL,
    "spaltenZuordnung" TEXT NOT NULL,
    "hochgeladenVon" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "LizenzimportZeile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "importId" TEXT NOT NULL,
    "zeilennummer" INTEGER NOT NULL,
    "rohdaten" TEXT NOT NULL,
    CONSTRAINT "LizenzimportZeile_importId_fkey" FOREIGN KEY ("importId") REFERENCES "Lizenzimport" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Lizenzposition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "importId" TEXT NOT NULL,
    "kontoId" TEXT NOT NULL,
    "artikel" TEXT NOT NULL,
    "bezeichnung" TEXT NOT NULL,
    "menge" REAL NOT NULL,
    "einkaufspreis" REAL,
    "quellZeilen" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "Lizenzposition_importId_fkey" FOREIGN KEY ("importId") REFERENCES "Lizenzimport" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Lizenzposition_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "Lizenzkonto" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Lizenzaenderung" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "importId" TEXT NOT NULL,
    "kontoId" TEXT NOT NULL,
    "artikel" TEXT NOT NULL,
    "bezeichnung" TEXT NOT NULL,
    "art" TEXT NOT NULL,
    "mengeAlt" REAL NOT NULL,
    "mengeNeu" REAL NOT NULL,
    "differenz" REAL NOT NULL,
    "preisAlt" REAL,
    "preisNeu" REAL,
    "abgerechnetAm" DATETIME,
    "abgerechnetVon" TEXT,
    CONSTRAINT "Lizenzaenderung_importId_fkey" FOREIGN KEY ("importId") REFERENCES "Lizenzimport" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Lizenzaenderung_kontoId_fkey" FOREIGN KEY ("kontoId") REFERENCES "Lizenzkonto" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Kampagne" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "betreff" TEXT NOT NULL,
    "preheader" TEXT,
    "inhalt" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ENTWURF',
    "erstelltVon" TEXT NOT NULL,
    "versandGestartetAm" DATETIME,
    "versendetAm" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "KampagnenEmpfaenger" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kampagneId" TEXT NOT NULL,
    "ansprechpartnerId" TEXT,
    "email" TEXT NOT NULL,
    "vorname" TEXT,
    "status" TEXT NOT NULL DEFAULT 'WARTET',
    "fehler" TEXT,
    "versuche" INTEGER NOT NULL DEFAULT 0,
    "gesendetAm" DATETIME,
    CONSTRAINT "KampagnenEmpfaenger_kampagneId_fkey" FOREIGN KEY ("kampagneId") REFERENCES "Kampagne" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "KampagnenEmpfaenger_ansprechpartnerId_fkey" FOREIGN KEY ("ansprechpartnerId") REFERENCES "Ansprechpartner" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Einstellung" (
    "schluessel" TEXT NOT NULL PRIMARY KEY,
    "wert" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Protokoll" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "zeit" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "benutzerId" TEXT,
    "benutzer" TEXT NOT NULL,
    "aktion" TEXT NOT NULL,
    "details" TEXT
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Ansprechpartner" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kundeId" TEXT NOT NULL,
    "vorname" TEXT,
    "nachname" TEXT NOT NULL,
    "funktion" TEXT,
    "email" TEXT,
    "telefon" TEXT,
    "mobil" TEXT,
    "hauptkontakt" BOOLEAN NOT NULL DEFAULT false,
    "newsletterStatus" TEXT NOT NULL DEFAULT 'KEINE_EINWILLIGUNG',
    "newsletterStatusAm" DATETIME,
    "newsletterToken" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Ansprechpartner_kundeId_fkey" FOREIGN KEY ("kundeId") REFERENCES "Kunde" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
-- Von Hand ergänzt: Bestehende Ansprechpartner bekommen einen zufälligen Newsletter-Token.
INSERT INTO "new_Ansprechpartner" ("createdAt", "email", "funktion", "hauptkontakt", "id", "kundeId", "mobil", "nachname", "newsletterStatus", "newsletterStatusAm", "newsletterToken", "telefon", "updatedAt", "vorname") SELECT "createdAt", "email", "funktion", "hauptkontakt", "id", "kundeId", "mobil", "nachname", "newsletterStatus", "newsletterStatusAm", lower(hex(randomblob(16))), "telefon", "updatedAt", "vorname" FROM "Ansprechpartner";
DROP TABLE "Ansprechpartner";
ALTER TABLE "new_Ansprechpartner" RENAME TO "Ansprechpartner";
CREATE UNIQUE INDEX "Ansprechpartner_newsletterToken_key" ON "Ansprechpartner"("newsletterToken");
CREATE INDEX "Ansprechpartner_kundeId_idx" ON "Ansprechpartner"("kundeId");
CREATE INDEX "Ansprechpartner_newsletterStatus_idx" ON "Ansprechpartner"("newsletterStatus");
CREATE TABLE "new_user" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "twoFactorEnabled" BOOLEAN DEFAULT false,
    "rolle" TEXT NOT NULL DEFAULT 'KUNDE',
    "kundeId" TEXT,
    "ansprechpartnerId" TEXT,
    CONSTRAINT "user_kundeId_fkey" FOREIGN KEY ("kundeId") REFERENCES "Kunde" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "user_ansprechpartnerId_fkey" FOREIGN KEY ("ansprechpartnerId") REFERENCES "Ansprechpartner" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_user" ("createdAt", "email", "emailVerified", "id", "image", "kundeId", "name", "rolle", "updatedAt") SELECT "createdAt", "email", "emailVerified", "id", "image", "kundeId", "name", "rolle", "updatedAt" FROM "user";
DROP TABLE "user";
ALTER TABLE "new_user" RENAME TO "user";
CREATE UNIQUE INDEX "user_email_key" ON "user"("email");
CREATE UNIQUE INDEX "user_ansprechpartnerId_key" ON "user"("ansprechpartnerId");
CREATE INDEX "user_kundeId_idx" ON "user"("kundeId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "twoFactor_secret_idx" ON "twoFactor"("secret");

-- CreateIndex
CREATE INDEX "twoFactor_userId_idx" ON "twoFactor"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Einladung_tokenHash_key" ON "Einladung"("tokenHash");

-- CreateIndex
CREATE INDEX "Einladung_userId_idx" ON "Einladung"("userId");

-- CreateIndex
CREATE INDEX "Vertrag_kundeId_idx" ON "Vertrag"("kundeId");

-- CreateIndex
CREATE INDEX "Vertrag_status_idx" ON "Vertrag"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Dokument_speicherName_key" ON "Dokument"("speicherName");

-- CreateIndex
CREATE INDEX "Dokument_kundeId_idx" ON "Dokument"("kundeId");

-- CreateIndex
CREATE INDEX "Dokument_vertragId_idx" ON "Dokument"("vertragId");

-- CreateIndex
CREATE INDEX "Lizenzkonto_kundeId_idx" ON "Lizenzkonto"("kundeId");

-- CreateIndex
CREATE UNIQUE INDEX "Lizenzkonto_lieferant_externeId_key" ON "Lizenzkonto"("lieferant", "externeId");

-- CreateIndex
CREATE UNIQUE INDEX "Lizenzimport_pruefsumme_key" ON "Lizenzimport"("pruefsumme");

-- CreateIndex
CREATE INDEX "Lizenzimport_lieferant_abrechnungsmonat_idx" ON "Lizenzimport"("lieferant", "abrechnungsmonat");

-- CreateIndex
CREATE INDEX "LizenzimportZeile_importId_idx" ON "LizenzimportZeile"("importId");

-- CreateIndex
CREATE INDEX "Lizenzposition_kontoId_idx" ON "Lizenzposition"("kontoId");

-- CreateIndex
CREATE UNIQUE INDEX "Lizenzposition_importId_kontoId_artikel_key" ON "Lizenzposition"("importId", "kontoId", "artikel");

-- CreateIndex
CREATE INDEX "Lizenzaenderung_importId_idx" ON "Lizenzaenderung"("importId");

-- CreateIndex
CREATE INDEX "Lizenzaenderung_kontoId_idx" ON "Lizenzaenderung"("kontoId");

-- CreateIndex
CREATE INDEX "KampagnenEmpfaenger_status_idx" ON "KampagnenEmpfaenger"("status");

-- CreateIndex
CREATE UNIQUE INDEX "KampagnenEmpfaenger_kampagneId_email_key" ON "KampagnenEmpfaenger"("kampagneId", "email");

-- CreateIndex
CREATE INDEX "Protokoll_zeit_idx" ON "Protokoll"("zeit");
