# Certificatenhandel

Webapplicatie voor het verhandelen van certificaten van de besloten
vennootschap via door de beheerder georganiseerde veilingen.

## Begrippen

- **Certificaat** — de enige verhandelbare eenheid. Elk certificaat heeft een
  uniek **certificaatnummer**.
- **Certificaathouder** — de (rechts)persoon die certificaten in bezit heeft.
  Elke houder heeft een uniek **certificaathoudersnummer**, toegekend door de
  beheerder, met een naam (verplicht) en een e-mailadres (optioneel). Met een
  e-mailadres kan de houder inloggen.

## Het veilingproces

De beheerder organiseert elke verkoop als een veiling met vier opeenvolgende
data en een minimumprijs en maximumprijs per certificaat:

1. **Datum 1** — start van de veiling.
2. **Datum 2** — uiterste datum waarop verkopers verkooporders (met eigen
   minimumprijs of een bestensorder) en kopers kooporders (met maximumprijs
   of een bestensorder) kunnen inleggen. Verkopers kunnen in totaal niet meer
   aanbieden dan ze bezitten; alle prijzen liggen tussen de veilingminimum- en
   -maximumprijs.
3. Na datum 2 matcht het systeem aanbod en vraag volgens de **veilingregels**
   (zichtbaar op de pagina Veilingregels):
   - alleen bestensorders aan beide zijden → transactieprijs = minimumprijs +
     vraag/(vraag+aanbod) × (maximumprijs − minimumprijs), afgerond op centen;
   - alleen bestens verkooporders → de hoogste koopmaximumprijs waarbij al het
     aanbod verkocht kan worden;
   - alleen bestens kooporders → de laagste verkopersminimumprijs waarbij de
     volledige vraag gevuld kan worden;
   - in alle andere gevallen → startend bij de hoogste verkopersminimumprijs
     wordt gecontroleerd of er genoeg vraag is; zo niet, dan blijft dat
     prijsniveau onverkocht en herhaalt het proces zich; lukt het nergens, dan
     wordt de veiling gesloten zonder transacties.
   Bij de toewijzing tellen alleen orders mee die aan de prijsvoorwaarden
   voldoen (bestensorders altijd). Bij meer vraag dan aanbod worden de
   certificaten eerst gelijk over de kopers verdeeld (naar beneden afgerond),
   daarna gelijkmatig herverdeeld en de rest bij loting toegekend (maximaal
   één per koper, met uitsluiting na loting). Bij meer aanbod dan vraag
   geldt hetzelfde mechanisme voor de verkopers.
4. **Datum 3** — door de beheerder ingevuld nadat hij de transactielijst
   (verkopers en kopers met aantallen) heeft ontvangen.
5. **Datum 4** — door de beheerder ingevuld zodra alle kopers hebben betaald.
   Bij bevestiging worden de transacties verwerkt: verkopers worden geacht
   eerst hun laagste certificaatnummers te verkopen; kopers met het laagste
   certificaathoudersnummer krijgen de laagste certificaatnummers toegewezen.

## Pagina's

- **Beheer → Certificaathouders** — houdersnummers toekennen en beheren
- **Beheer → Certificaten** — certificaten uitgeven per nummer of reeks en
  eigenaren per nummer of reeks vastleggen
- **Veilingen** — overzicht; beheerder organiseert en doorloopt hier het
  volledige veilingproces (start, matching, datum 3, datum 4)
- **Veilingen → Ingelegde orders** — alleen beheerder: alle orders per
  lopende veiling (houder, koop/verkoop, aantal, prijs of bestensorder)
- **Register** — alleen beheerder: overzicht van certificaathouders en het
  certificaatregister
- **Veilingregels** — de volledige veilingregels, zichtbaar voor alle
  gebruikers
- **Dashboard** — eigen certificaten (reeksen van opvolgende nummers worden
  samengevat, bijv. "1400 - 1499, 1833"), lopende orders en afgehandelde
  veilingen

## Technologie

- Next.js 15 (App Router, server actions) + TypeScript
- Prisma met PostgreSQL (gehost bij bijv. Neon of Supabase; geschikt voor
  Vercel)
- Tailwind CSS 4
- Sessies via ondertekende httpOnly-cookie, wachtwoorden gehasht met bcrypt

## Aan de slag

Maak eerst een PostgreSQL-database aan (bijv. gratis bij
[Neon](https://neon.tech)) en kopieer `.env.example` naar `.env` met daarin
het verbindingsadres:

```bash
cp .env.example .env   # vul DATABASE_URL en SESSION_SECRET in
npm install
npm run db:push
npm run db:seed        # demo-data; voor productie: zie "Livegang op Vercel"
npm run dev
```

Om schoon te beginnen (leegt de database en laadt de demo-data):

```bash
npm run db:reset
```

Open daarna http://localhost:3000.

## Demo-accounts (alleen na `db:seed`)

| Rol            | E-mailadres           | Wachtwoord | Houdersnummer |
| -------------- | --------------------- | ---------- | ------------- |
| Beheerder      | beheerder@bedrijf.nl  | welkom123  | —             |
| Certificaathouder | jan@voorbeeld.nl   | welkom123  | 1             |
| Certificaathouder | sanne@voorbeeld.nl | welkom123  | 2             |
| Certificaathouder | piet@voorbeeld.nl  | welkom123  | 3             |

**Gebruik deze accounts nooit in productie.** Op productie maak je uitsluitend
een beheerder aan met `db:seed:prod` (zie hieronder); houders en hun
wachtwoorden legt de beheerder daarna zelf vast via Beheer → Certificaathouders.

## Livegang op Vercel

1. **Merge de code naar `main`** en zorg dat je bent ingelogd bij
   [Vercel](https://vercel.com) met het GitHub-account van StepbrookNL.
2. **Database aanmaken**: maak bij [Neon](https://neon.tech) een project aan en
   kopieer de verbindingsstring (`postgresql://...?sslmode=require`). Gebruik
   de *pooled connection string* voor de applicatie.
3. **Databasestructuur en beheerder aanmaken** (eenmalig, vanaf je eigen
   computer met de repository):
   ```bash
   DATABASE_URL="postgresql://..." npx prisma db push
   DATABASE_URL="postgresql://..." \
     ADMIN_EMAIL="beheerder@stepbrook.nl" \
     ADMIN_PASSWORD="<sterk wachtwoord, min. 12 tekens>" \
     npm run db:seed:prod
   ```
   Dit maakt uitsluitend de beheerder aan — geen demodata.
4. **Project importeren in Vercel**: Add New → Project → importeer
   `StepbrookNL/Stepbrook_handelsplatform`. Vercel herkent Next.js
   automatisch; er is geen extra buildconfiguratie nodig.
5. **Omgevingsvariabelen** instellen bij Settings → Environment Variables
   (voor Production, Preview en Development):
   - `DATABASE_URL` — de Neon-verbindingsstring
   - `SESSION_SECRET` — een sterk geheim, genereer met `openssl rand -hex 32`
   Deploy daarna opnieuw (Deployments → Redeploy).
6. **Domein koppelen**: Settings → Domains → voeg `stepbrook.nl` en
   `www.stepbrook.nl` toe. Vercel toont dan de DNS-records die je bij je
   domeinbeheerder moet invoeren, doorgaans:
   - `A`-record: `@` → `76.76.21.21`
   - `CNAME`-record: `www` → `cname.vercel-dns.com`
   (Neem exact de waarden over die Vercel aangeeft.) HTTPS wordt automatisch
   verzorgd zodra de DNS is doorgezet (meestal binnen enkele minuten tot
   uren).
7. **Controleer na livegang**: log in als beheerder, leg de echte
   certificaathouders en certificaten vast via Beheer, en maak vóór elke
   veiling een backup van de database (bij Neon via console of
   `pg_dump`).

## Configuratie

Zet in `.env` (zie `.env.example`):

- `DATABASE_URL` — PostgreSQL-verbindingsstring
- `SESSION_SECRET` — geheim voor het ondertekenen van sessiecookies
  (verplicht een eigen sterk geheim in productie)

Let op: deze applicatie is een startpunt. Voor productiegebruik horen onder
meer een notariële vastlegging van overdrachten en identiteitscontrole, conform
de statuten van de vennootschap en toepasselijk recht.
