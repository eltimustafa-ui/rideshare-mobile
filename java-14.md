# RideShare — Java 14 · Testimi dhe publikimi përfundimtar

## Çfarë ndërtova

Pranimi i kërkesës ishte implementuar në Javën 12 me kontroll të pronarit dhe
ulje atomike të vendeve. Për Javën 14 e ndava trajtuesin `POST` në
`aplikacioni/src/lib/gjendja-post.ts`, që të mund të provohet pa hyrë në
NextAuth ose Neon. Shtova tri teste të automatizuara që mbulojnë pranimin,
konfliktin kur transaksioni nuk e pranon kërkesën dhe refuzimin e shoferit
tjetër. Shtova komandën `npm test` dhe dokumentova instalimin, testimin dhe
ndërtimin në [README](./README.md).

## Prova 1 — Testet dhe ndërtimi

- Skedari: `aplikacioni/tests/gjendja-post.test.mjs`.
- Komandat: `npm test`, `npm run lint`, `npm run build` nga dosja `aplikacioni/`.
- Versioni bazë para ndryshimeve: `709039805c988dca7a9d30b7c700b513a3517aa1`.
- Testet dhe build-i u ekzekutuan mbi working tree pas ndryshimeve; nuk u krijua
  commit i ri, prandaj nuk ka SHA të veçantë të commit-it të dorëzueshëm.

| Rasti | Gjendja dhe veprimi | Pritshmëria | Rezultati i provës | Niveli i provës |
| --- | --- | --- | --- | --- |
| 1 · Pranimi i vlefshëm | Shoferi pronar pranon K2; transaksioni i simuluar kthen ID-të e kërkesës dhe njoftimit. | `200`, statusi `pranuar`. | Testi kaloi; handler-i ktheu `200` dhe statusin e pranuar. | Test njësie me SQL të simuluar; jo rilexim real nga Neon. |
| 2 · Vendi i fundit është zënë | Transaksioni i simuluar nuk kthen rresht të pranueshëm. | `409`; kërkesa nuk raportohet e pranuar. | Testi kaloi; handler-i ktheu `409`. U kontrollua që SQL kërkon vende `> 0` dhe status `nepritje`. | Test njësie; gjendja reale e vendeve nuk u ndryshua. |
| 3 · Shoferi tjetër nuk ka leje | Beni tenton të pranojë kërkesë në udhëtimin e Dritonit. | `403`; transaksioni nuk nis. | Testi kaloi; handler-i ktheu `403` pa nisur transaksion. | Test njësie me sesion dhe pronar të simuluar. |

Provova edhe variantin e përkohshëm me `SET vende = u.vende` në vend të
zvogëlimit. Testi i rastit 1 dështoi te kontrolli i query-t që pret
`u.vende - 1`. E riktheva query-n e saktë dhe përsërita testet; të tria kaluan.
Lint-i dhe `next build` kaluan. Ndërtimi shfaqi paralajmërimin ekzistues se
Next.js nuk e përdor lockfile-in jashtë repository-t. Nuk kam ekzekutim CI të
lidhur me këto ndryshime. Nuk u ndryshua asgjë në databazë.

## Prova 2 — Demonstrimi publik

- URL-ja Vercel: `https://rideshare-mobile-lemon.vercel.app/` (URL e shënuar në README; nuk u verifikua në këtë punë).
- Commit-i i publikuar, pajisja/shfletuesi dhe rezultatet pas rifreskimit:
  nuk u verifikuan. Ndryshimet lokale nuk janë publikuar dhe nuk u krye provë me
  dy sesione GitHub.
- Për provën reale duhen dy llogari testuese, një udhëtim fiktiv me një vend,
  pranimi nga llogaria e shoferit dhe rileximi i statusit/vendeve në të dy
  sesionet pas rifreskimit.

## Prova 3 — Udhëzimet në README

- Rruga e aplikacionit: `aplikacioni/`.
- Instalimi: `npm ci`; nisja lokale: `npm run dev`.
- Testet: `npm test`; kontrolli i kodit: `npm run lint`; ndërtimi: `npm run build`.
- Variablat e nevojshme për konfigurim janë `GITHUB_ID`, `GITHUB_SECRET`,
  `NEXTAUTH_SECRET`, `NEXTAUTH_URL` dhe `DATABASE_URL`. Vlerat private nuk
  përfshihen në raport.

## Kufizimet dhe hapi i ardhshëm

Testet automatike provojnë përgjigjet e handler-it me përgjigje SQL të
simuluara; ato nuk ekzekutojnë query-n në PostgreSQL, nuk provojnë garën e dy
pranimeve dhe nuk vërtetojnë ruajtjen pas rifreskimit. Hapi tjetër është prova
manuale në Vercel me dy sesione të ndara dhe një databazë të veçuar, pastaj
shënimi i SHA-së së publikuar dhe i rezultateve.

## Përdorimi i AI

AI ndihmoi me ndarjen e handler-it, testet, README-n dhe këtë raport.
Verifikova vetë kodin ekzistues, testet, lint-in dhe build-in. Nuk u provuan
llogari reale, Neon apo deployment-i publik.
