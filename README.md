# RideShare (Java 14)

Projekt lëndor Mobile 2026/2027 për kërkesat e udhëtimit dhe njoftimet personale. Aplikacioni është në `aplikacioni/`; raportet janë në `java-10.md` deri te `java-14.md`. Kërkesat dhe njoftimet ruhen në Neon, ndërsa ekranet rifreskohen çdo 5 sekonda.

## Si ekzekutohet

```bash
cd aplikacioni
npm ci
npm run dev
```

Hape http://localhost:3000. Faqet: `/` (lista), `/udhetimi/1` (detajet),
`/udhetimi/1/kerkesa` (kërkesa), `/njoftimet` (historia personale),
`/njoftimet/1` (detaji i njoftimit) dhe `/udhetimi/99` (nuk gjendet).

Për konfigurimin fillestar dhe tabelat e javëve 10–11, ekzekuto
`aplikacioni/schema.sql` në Neon. Java 14 përdor skemën ekzistuese dhe nuk
kërkon migrim të ri.

## Testimi dhe ndërtimi

Nga dosja `aplikacioni/`, ekzekuto `npm test`, `npm run lint` dhe
`npm run build`. Testet e pranimit përdorin përgjigje të simuluara të
databazës; ato nuk bëjnë shkrime në Neon dhe nuk zëvendësojnë provën me dy
sesione reale.

## Konfigurimi në Vercel

Për hyrjen me GitHub dhe databazën, shto variablat `GITHUB_ID`,
`GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` dhe `DATABASE_URL` te
Project Settings → Environment Variables.
Përdor Production për deploy-in publik. Te GitHub OAuth App, lejo callback-un:

`https://rideshare-mobile-lemon.vercel.app/api/auth/callback/github`

Mos publiko vlerat e sekreteve në repository ose raport.
