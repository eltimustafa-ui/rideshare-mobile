# RideShare — Java 12 · Validimi dhe siguria mobile

## Çfarë ndërtova

Forcova pranimin ekzistues në `POST /api/udhetimet/[id]/gjendja`. Serveri validon hyrjen dhe ID-në dhjetore pozitive të kërkesës, merr përdoruesin vetëm nga sesioni NextAuth dhe kontrollon pronarin e udhëtimit nga databaza. Udhëtari ose një shofer tjetër merr përgjigje `403`; mungesa e udhëtimit kthen `404`, ndërsa kërkesa e pavlefshme kthen `400`.

Pranimi dhe ulja e vendeve mbeten në një komandë transaksionale të Neon. Ajo bllokon rreshtin e kërkesës dhe të udhëtimit, pranon vetëm kërkesë `nepritje` kur pronari është i saktë dhe ka ende vende, dhe ul vendin vetëm pasi të ketë kaluar kushti. Statusi, vendi dhe njoftimi ruhen në të njëjtën transaksion; nëse kushti dështon, asnjëri nuk ndryshon. ID-ja e saktë e kërkesës dërgohet nga komponenti dhe serveri e kufizon edhe me ID-në e udhëtimit.

Kontrolli i butonit në ekran nuk përdoret si autorizim. Rruga e serverit e verifikon pronarin përsëri brenda komandës që bën shkrimet, përveç kontrollit paraprak që jep përgjigjen e qartë `403`.

## Përgatitja

Projekti përdor udhëtimet `1`, `2`, `3` të konfigurimit fiktiv në `aplikacioni/schema.sql`. Udhëtimi `2` është konfiguruar për demo, por nuk e përdora si provë sepse kjo seancë nuk u lidh me dy llogari testimi dhe nuk verifikoi gjendjen e databazës. Nuk shtova ID reale, kredenciale apo të dhëna personale në raport.

Java 12 nuk shton migrim të ri. Rrjedha përdor tabelat `udhetimet`, `kerkesa_vendesh` dhe `njoftimet` e skemës ekzistuese.

## Provat

### Rasti 1 · Pranimi i vlefshëm

- Implementimi pret një kërkesë ekzistuese në `nepritje`, pronarin e saktë dhe të paktën një vend.
- Rrjedha e shkruar ul vendet një herë dhe shënon kërkesën si `pranuar`; përsëritja nuk kalon kushtin `status = 'nepritje'`.
- Nuk u krye provë live në Neon me dy sesione. ID-ja, përgjigjja HTTP dhe vlerat para/pas duhen shënuar pas testimit manual.

### Rasti 2 · Serveri refuzon veprimin e palejuar

- Implementimi kontrollon sesionin para veprimit dhe pronarin nga rreshti i udhëtimit.
- Pa sesion pritet `401`; për udhëtar ose shofer jo-pronar pritet `403`; për ID kërkese me format të gabuar pritet `400`.
- Nuk u dërguan thirrje live nga sesione të ndryshme. Verifikimi që statusi/vendet nuk ndryshojnë mbetet provë manuale.

### Rasti 3 · Vendi i fundit, vetëm një fitues

- Komanda SQL bllokon rreshtat përkatës dhe kontrollon `vende > 0` në të njëjtën rrjedhë ku ndryshon statusin.
- Dy transaksione për kërkesa të ndryshme të të njëjtit udhëtim nuk mund ta përdorin të njëjtin vend; transaksioni i dytë duhet të rilexojë kushtin pas pritjes dhe të refuzohet kur vendet janë zero.
- Nuk u nisën dy kërkesa paralele në këtë seancë. Kërkohet provë live me një vend dhe dy kërkesa nga udhëtarë të ndryshëm, pastaj kontroll i statusit të ruajtur.

## Ku gjendet puna

- `aplikacioni/src/app/api/udhetimet/[id]/gjendja/route.ts` — validimi, sesioni, kontrolli i pronarit dhe pranimi atomik me kusht për statusin/vendet.
- `aplikacioni/src/components/GjendjaUdhetimi.tsx` — dërgon ID-në e kërkesës së zgjedhur dhe bllokon klikimin gjatë pritjes.
- `aplikacioni/schema.sql` — kufiri `CHECK (vende >= 0)` dhe tabelat e kërkesave/njoftimeve.

## Prova me kolegun

Nuk u krye ende. Për provën reale, kolegu duhet të përdorë një kërkesë tjetër dhe sesion udhëtari të veçantë. Parashikimi është që vetëm një nga dy kërkesat paralele të pranohet për vendin e fundit; rezultati duhet kontrolluar në server dhe në databazë, jo vetëm në pamje.

## Kufizimi dhe përmirësimi

Nuk u provuan në këtë seancë llogaritë e ndara, garat e vërteta me dy thirrje njëkohësisht, apo gjendja përfundimtare në Neon. Këto janë provat e mbetura. Build-i dhe lint-i verifikojnë kodin, por nuk provojnë autorizimin ose konkurrencën në databazë.

## Ndihma nga AI (Artificial Intelligence – inteligjencë artificiale)

AI ndihmoi me analizën, forcimin e kontrollit të pronarit dhe raportin. `npm.cmd run lint` dhe `npm.cmd run build` kaluan. Provat live me llogari të ndara dhe gara reale në Neon nuk u kryen; duhet t'i bëjë përdoruesi.

## Pas dorëzimit të parë

Pas dorëzimit shto linkun e Issue-t, commit-in e kontrolluar dhe çfarë u përmirësua nga feedback-u. Kontrolli automatik i strukturës nuk provon sigurinë ose garën e shkrimeve.
