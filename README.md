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
3. Na datum 2 matcht het systeem aanbod en vraag tot een **evenwichtsprijs**:
   startend bij de hoogste verkopersminimumprijs wordt gecontroleerd of er
   genoeg vraag is; zo niet, dan blijft dat prijsniveau onverkocht en
   herhaalt het proces zich. Bij een evenwichtsprijs worden de certificaten
   eerst gelijk over de kopers verdeeld (naar beneden afgerond), daarna
   gelijkmatig herverdeeld en de rest bij loting toegekend (maximaal één per
   koper, met uitsluiting na loting).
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
- **Register** — overzicht van certificaathouders en het certificaatregister
- **Dashboard** — eigen certificaten, lopende orders en afgehandelde veilingen

## Technologie

- Next.js 15 (App Router, server actions) + TypeScript
- Prisma met SQLite (eenvoudig te vervangen door PostgreSQL)
- Tailwind CSS 4
- Sessies via ondertekende httpOnly-cookie, wachtwoorden gehasht met bcrypt

## Aan de slag

```bash
npm install
npm run db:push
npm run db:seed
npm run dev
```

Bij een bestaande oude database (vóór het veilingproces) of om schoon te
beginnen:

```bash
npm run db:reset
```

Open daarna http://localhost:3000.

## Demo-accounts

| Rol            | E-mailadres           | Wachtwoord | Houdersnummer |
| -------------- | --------------------- | ---------- | ------------- |
| Beheerder      | beheerder@bedrijf.nl  | welkom123  | —             |
| Certificaathouder | jan@voorbeeld.nl   | welkom123  | 1             |
| Certificaathouder | sanne@voorbeeld.nl | welkom123  | 2             |
| Certificaathouder | piet@voorbeeld.nl  | welkom123  | 3             |

## Configuratie

Zet in `.env`:

- `DATABASE_URL` — Prisma-verbinding (standaard SQLite-bestand)
- `SESSION_SECRET` — geheim voor het ondertekenen van sessiecookies
  (verplicht een eigen sterk geheim in productie)

Let op: deze applicatie is een startpunt. Voor productiegebruik horen onder
meer een notariële vastlegging van overdrachten, identiteitscontrole en een
productiedatabase toegevoegd te worden, conform de statuten van de
vennootschap en toepasselijk recht.
