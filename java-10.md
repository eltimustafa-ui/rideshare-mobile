# RideShare — Java 10

## Çfarë ndërtova
Shtova sinkronizimin real të kërkesave përmes Next.js dhe Neon. Kërkesa e udhëtarit ruhen në tabelën `kerkesa_vendesh` dhe lexohen nga API-ja `/api/udhetimet/[id]/gjendja`. Ekrani i detajeve përdor polling çdo 5 sekonda, bllokon kërkesat e njëkohshme dhe ruan pamjen e fundit kur leximi dështon. Pranimi bëhet nga serveri vetëm nëse përdoruesi është pronari i udhëtimit dhe ka vende të lira; një pranimi i përsëritshëm nuk ul vendet përsëri, sepse kërkesa pranohet vetëm në gjendjen `nepritje` dhe çdo pranim ndryshon vendet një herë.

Ndryshimi kryesor ndaj Java 9 është se preferenca lokale nuk është më burimi i gjendjes: kërkesa, statusi dhe vendet ruhen në PostgreSQL/Neon dhe çdo sesion i vërteton identitetin me NextAuth.

## Përgatitja e provës
ID-ja e udhëtimit fiktiv për prototip: `2`, nisja Ferizaj, destinacioni AAB, ora 08:15 dhe 2 vende fillestare. Dy rolet përdorin llogari të ndryshme GitHub dhe sesione të ndryshme NextAuth: një dritare normale dhe një dritare private. Asnjë fjalëkalim ose ID reale nuk është përfshirë në report.

Migrimi u aplikua realisht në databazën Neon dhe shtoi tabelën `kerkesa_vendesh`; skema është në `aplikacioni/schema.sql`.

## Provat që bëra
### Prova 1: Rasti 1 · Kërkesa mbërrin te shoferi
- Hapat: Kodimi përfshin POST kërkese nga udhëtari, GET për gjendjen, unike `(udhetimi_id, udhetari_id)` dhe polling të dy roleve.
- Çfarë prisja: Kërkesa të shfaqet te shoferi si `Në pritje`, pa Refresh, dhe të mbeten 2 vende.
- Çfarë pa realisht shoferi dhe udhëtari, pa Refresh: Testi interaktiv me dy llogari nuk u krye ende në këtë seancë; për këtë arsye nuk raportohet si i kaluar.
- Ku e verifikova ruajtjen: Migrimi u aplikua në Neon; ruta POST/GET dhe skema janë vendosur, por konfirmimi vizual i rrjedhës me dy sesione mbetet për test manual.

### Prova 2: Rasti 2 · Pranimi përditëson të dy ekranet
- Hapat dhe vendet para/pas: POST-i i pranimit ndryshon statusin në `pranuar` dhe ul vendet nga 2 në 1 vetëm nëse pronari dhe vendi janë të vlefshëm.
- Përsëritja e pranimit dhe prova me 0 vende: Logjika server-side kontrollon `status='nepritje'` dhe `vende>0`; një kërkesë e pranuar më parë nuk lejohet të pranohet sërish, dhe `vende` nuk bie më poshtë 0.
- Çfarë pashë realisht te të dy përdoruesit: Nuk u bë test vizual me dy sesione; rezultati duhet verifikuar manualisht pasi të regjistrohen dy llogari dhe të caktohet pronari i ID 2.

### Prova 3: Rasti 3 · Ndërprerja dhe rilidhja
- ID-ja e udhëtimit të ri të provës, cila dritare ishte offline dhe si e provova: Procesi është implementuar për ekranin e udhëtarit; testi me DevTools Offline nuk u krye ende në këtë seancë. ID-ja e dytë duhet zgjedhur manualisht nga Neon.
- Pamja e fundit gjatë ndërprerjes: Kodi ruan gjendjen e fundit dhe shfaq paralajmërimin `Po rilidhemi · të dhënat mund të jenë të vjetra`, duke bllokuar veprimet me rrjet.
- Çfarë ndryshoi pas rilidhjes: Pas leximi të parë të suksesshëm hiqet paralajmërimi dhe gjendja server-side përdoret menjëherë nga polling-u.

## Ku gjendet puna
- `aplikacioni/src/app/api/udhetimet/[id]/gjendja/route.ts` — leximi, dërgimi i kërkesës dhe pranimi në server
- `aplikacioni/src/components/GjendjaUdhetimi.tsx` — polling çdo 5 sekonda, gjendja offline dhe veprimet e klientit
- `aplikacioni/src/app/udhetimi/[id]/page.tsx` — ekrani i udhëtimit që përdor komponentin live
- `aplikacioni/schema.sql` — tabela `kerkesa_vendesh`, indekset dhe kufizimet
- Migrimi u aplikua në Neon; aplikacioni u ndërtua me `npm.cmd run build` me Next.js 16.4.6 dhe lint-i `npm.cmd run lint` kaloi pa gabime.

## Prova me kolegun
Nuk u krye protokolli me kolegun/sesione reale në këtë seancë. Para veprimit parashikimi ishte: POST-i i udhëtarit krijon një rresht të vetëm; shoferi pronar e sheh në `nepritje`; pranimi ndryshon të dyja tabelat dhe polling-u i dy sesioneve e shfaq `pranuar` me 1 vend. Kjo duhet verifikuar me dy llogari dhe demo udhëtim në browser.

## Çfarë mbetet për përmirësim
Duhet përfunduar prova vizuale me dy llogari GitHub, prova DevTools Offline/No throttling dhe caktimi i një pronari real për një udhëtim në Neon. Next.js u përditësua nga 16.4.2 në 16.4.6 për të hequr paralajmërimin e sigurisë; build-i dhe lint-i kalojnë.

## Ndihma nga AI (Artificial Intelligence – inteligjencë artificiale)
AI ndihmoi në implementimin e API-ve, komponentit pollues, migrimit dhe reportit. E dhëna reale e Neon u aplikua, ndërsa rrjedhat me dy role dhe offline duhen konfirmuar manualisht nga përdoruesi; nuk u raportua si sukses pa testim.

## Pas dorëzimit të parë — përditëso më vonë
Ky seksion mbetet për Issue-n, commit-in e kontrolluar dhe komentet e GitHub Actions pasi të dorëzohet.
