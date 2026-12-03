# Certificatenhandel

Webapplicatie voor het verhandelen van certificaten van aandelen in een besloten
vennootschap (BV). Aandeelhouders bieden certificaten te koop aan, andere
aandeelhouders doen boden, en de beheerder keurt elke overdracht goed voordat
het certificaat wordt overgeschreven in het register.

## Functionaliteit

- **Accounts en login** — registratie, inloggen en rollen (aandeelhouder en beheerder)
- **Certificaatregister** — overzicht van alle certificaten, eigenaren en aantallen
- **Koop en verkoop** — certificaten te koop aanbieden, boden uitbrengen, accepteren
- **Goedkeuringsflow** — na het accepteren van een bod gaat de overdracht ter
  goedkeuring naar de beheerder, die het certificaat uiteindelijk overschrijft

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

Open daarna http://localhost:3000.

## Demo-accounts

| Rol         | E-mailadres             | Wachtwoord |
| ----------- | ----------------------- | ---------- |
| Beheerder   | beheerder@bedrijf.nl    | welkom123  |
| Aandeelhouder | jan@voorbeeld.nl      | welkom123  |
| Aandeelhouder | sanne@voorbeeld.nl    | welkom123  |

## Configuratie

Zet in `.env`:

- `DATABASE_URL` — Prisma-verbinding (standaard SQLite-bestand)
- `SESSION_SECRET` — geheim voor het ondertekenen van sessiecookies
  (verplicht een eigen sterk geheim in productie)

## Proces

1. De beheerder geeft certificaten uit aan aandeelhouders (Beheer → Certificaat uitgeven).
2. Een aandeelhouder zet een certificaat te koop met een vraagprijs (Dashboard).
3. Andere aandeelhouders doen een bod (Markt); het bod moet hoger zijn dan het
   huidige hoogste bod.
4. De verkoper accepteert een bod; overige open boden vervallen automatisch.
5. De overdracht gaat ter goedkeuring naar de beheerder. Bij goedkeuring wordt
   de nieuwe eigenaar in het register vastgelegd; bij afwijzing gaat de
   aanbieding weer open.

Let op: deze applicatie is een startpunt. Voor productiegebruik horen
onder meer een notariële vastlegging van overdrachten, identiteitscontrole en
een productiedatabase toegevoegd te worden, conform de statuten van de
vennootschap en toepasselijk recht.
