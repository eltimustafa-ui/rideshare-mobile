# RideShare

Aplikacioni për kërkesat e udhëtimit dhe njoftimet personale. Kërkesat dhe
pranimet ruhen në Neon; gjendja rifreskohet çdo 5 sekonda.

## Nisja lokale

Nga dosja `aplikacioni/`:

```bash
npm ci
npm run dev
```

Hape http://localhost:3000. Faqet kryesore: `/` (lista), `/udhetimi/1`
(detajet), `/udhetimi/1/kerkesa` (kërkesa), `/njoftimet` dhe
`/njoftimet/1`.

Për konfigurimin fillestar, ekzekuto `schema.sql` në Neon SQL Editor. Për
hyrjen me GitHub dhe databazën, konfiguro variablat `GITHUB_ID`,
`GITHUB_SECRET`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` dhe `DATABASE_URL` në
`.env.local`. Mos publiko vlerat e tyre.

## Testimi dhe ndërtimi

Nga kjo dosje, ekzekuto:

```bash
npm test
npm run lint
npm run build
```

Testet e pranimit përdorin përgjigje të simuluara të databazës. Ato nuk
ndryshojnë Neon dhe nuk zëvendësojnë provën me dy sesione reale.

## Publikimi në Vercel

Vendos `aplikacioni/` si Root Directory të projektit Vercel dhe shto variablat
private në mjedisin Production. Te GitHub OAuth App lejo callback-un:

`https://rideshare-mobile-lemon.vercel.app/api/auth/callback/github`
