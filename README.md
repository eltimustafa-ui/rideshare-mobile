# RideShare (Java 10)

Projekt lëndor Mobile 2026/2027 për sinkronizimin e kërkesave dhe udhëtimeve. Aplikacioni është në `aplikacioni/`, raporti i javës 10 në `java-10.md`. Kërkesat ruhen realisht në Neon dhe ekrani përditësohet çdo 5 sekonda.

## Si ekzekutohet

```bash
cd aplikacioni
npm install
npm run dev
```

Hape http://localhost:3000. Faqet: `/` (lista), `/udhetimi/1` (detajet),
`/udhetimi/1/kerkesa` (kërkesa), `/udhetimi/99` (nuk gjendet).

## Konfigurimi në Vercel

Për hyrjen me GitHub, shto variablat `GITHUB_ID`, `GITHUB_SECRET`,
`NEXTAUTH_SECRET` dhe `NEXTAUTH_URL` te Project Settings → Environment Variables.
Përdor Production për deploy-in publik. Te GitHub OAuth App, lejo callback-un:

`https://rideshare-mobile-lemon.vercel.app/api/auth/callback/github`

Mos publiko vlerat e sekreteve në repository ose raport.
