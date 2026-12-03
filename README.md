# RideShare (Java 12)

Projekt lëndor Mobile 2026/2027 për kërkesat e udhëtimit dhe njoftimet personale. Aplikacioni është në `aplikacioni/`; raportet janë në `java-10.md`, `java-11.md` dhe `java-12.md`. Kërkesat dhe njoftimet ruhen në Neon, ndërsa ekranet rifreskohen çdo 5 sekonda.

## Si ekzekutohet

```bash
cd aplikacioni
npm install
npm run dev
```

Hape http://localhost:3000. Faqet: `/` (lista), `/udhetimi/1` (detajet),
`/udhetimi/1/kerkesa` (kërkesa), `/njoftimet` (historia personale),
`/njoftimet/1` (detaji i njoftimit) dhe `/udhetimi/99` (nuk gjendet).

Për konfigurimin fillestar dhe tabelat e javëve 10–11, ekzekuto
`aplikacioni/schema.sql` në Neon. Java 12 nuk kërkon migrim të ri.

## Konfigurimi në Vercel

Për hyrjen me GitHub, shto variablat `GITHUB_ID`, `GITHUB_SECRET`,
`NEXTAUTH_SECRET` dhe `NEXTAUTH_URL` te Project Settings → Environment Variables.
Përdor Production për deploy-in publik. Te GitHub OAuth App, lejo callback-un:

`https://rideshare-mobile-lemon.vercel.app/api/auth/callback/github`

Mos publiko vlerat e sekreteve në repository ose raport.
