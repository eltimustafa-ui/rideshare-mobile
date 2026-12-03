# RideShare — Java 11: Njoftimet dhe angazhimi

## Çfarë shtova ndaj javës 10

Kur shoferi pranon kërkesën e udhëtarit, serveri e ruan përgjigjen bashkë me një njoftim personal në Neon. Njoftimi ka ID të qëndrueshme, ID-në e kërkesës, marrësin, llojin e përgjigjes, kohën e krijimit dhe kohën e leximit. Një kufizim unik parandalon njoftimin e dytë për të njëjtën kërkesë.

Lista personale tregon historinë dhe numrin e palexuar, rifreskohet çdo pesë sekonda dhe shfaq një alarm të vetëm për ID-të e reja gjatë sesionit. Hapja e njoftimit kontrollon marrësin në server, shfaq kërkesën dhe udhëtimin e saktë, pastaj e shënon si të lexuar vetëm pas konfirmimit nga serveri. Nëse ruajtja dështon, njoftimi mbetet i palexuar dhe ofrohet riprovim. Nuk shtova njoftime të sistemit/Web Push, sepse janë zgjerim opsional.

## Përgatitja dhe migrimi

Nuk u krye ende provë me dy llogari ose me DevTools Offline, prandaj nuk ka ID kërkese apo njoftimi të vëzhguar për t'u raportuar. Për testim përdoren vetëm të dhëna fiktive dhe dy sesione të ndara. Skema e re është në `aplikacioni/schema.sql`; ekzekutimi i saj në Neon nuk u krye nga kjo seancë dhe duhet bërë para testimit.

## Provat

### Prova 1: Përgjigjja bëhet njoftim

- Implementimi: pranimi identifikon kërkesën e saktë, verifikon pronarin dhe vendet e lira, ul vendet, ndryshon statusin dhe krijon njoftimin në transaksionin Neon.
- Rezultati i pritur: udhëtari sheh një njoftim të palexuar të lidhur me kërkesën e vet; rifreskimi nuk krijon rekord tjetër.
- Vëzhgimi real: nuk u provua ende me dy sesione dhe databazën Neon.

### Prova 2: Hapja dhe shënimi si i lexuar

- Implementimi: faqja hap ID-në e njoftimit dhe serveri filtron sipas marrësit të sesionit; shënimi si i lexuar është idempotent dhe nuk ndryshon statusin e kërkesës apo vendet.
- Rezultati i pritur: numri i palexuar ulet vetëm pas përgjigjes së serverit, ndërsa njoftimi mbetet në histori pas Refresh.
- Vëzhgimi real: nuk u provua ende në browser; dështimi i ruajtjes dhe riprovimi mbeten për test manual.

### Prova 3: Rilidhja pa njoftime të dyfishta

- Hapat e planifikuar: përdor një kërkesë tjetër fiktive në pritje, vendos vetëm sesionin e udhëtarit offline në DevTools, prano kërkesën nga shoferi, rikthe rrjetin dhe prit polling-un.
- Rezultati i pritur: shfaqet një njoftim i vetëm pas rilidhjes; dy lexime të tjera nuk krijojnë rekorde ose alarme shtesë.
- Vëzhgimi real: prova offline nuk u krye në këtë seancë.

## Ku gjendet puna

- `aplikacioni/src/app/api/udhetimet/[id]/gjendja/route.ts` — kërkesa e saktë pranohet bashkë me krijimin atomik të njoftimit.
- `aplikacioni/src/app/api/njoftimet/route.ts` — historia dhe numri i palexuar për sesionin aktual.
- `aplikacioni/src/app/api/njoftimet/[id]/route.ts` — leximi i njoftimit dhe shënimi i autorizuar si i lexuar.
- `aplikacioni/src/components/NjoftimetLink.tsx` — badge dhe alarmet pa dublikime gjatë sesionit.
- `aplikacioni/src/components/ListaNjoftimeve.tsx` dhe `aplikacioni/src/components/DetajiNjoftimit.tsx` — historia dhe hapja e kërkesës së lidhur.
- `aplikacioni/schema.sql` — tabela, indekset dhe kufizimet e njoftimeve.

## Kufizimet dhe verifikimi

Neoni duhet migruar para përdorimit. Lista shfaq deri në 100 njoftimet më të fundit; numri i palexuar llogaritet për të gjitha njoftimet e marrësit. Testet me dy llogari, autorizimi ndërmjet përdoruesve dhe skenari offline nuk u kryen ende; raporti nuk i paraqet si të kaluara.

## Ndihma nga AI (Artificial Intelligence — inteligjencë artificiale)

AI ndihmoi me implementimin dhe dokumentimin. `npm.cmd run lint` dhe `npm.cmd run build` kaluan; lint-i u pastrua nga paralajmërimet. Provat reale me llogari dhe Neon duhet t'i kryejë përdoruesi.

## Pas dorëzimit të parë — përditëso më vonë

Pas dorëzimit, shto linkun e Issue-t, commit-in e kontrolluar dhe korrigjimet që kërkohen nga feedback-u. GREEN teknik nuk provon funksionimin e rrjedhës me dy sesione.
