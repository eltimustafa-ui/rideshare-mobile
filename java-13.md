# RideShare — Java 13 · Matja dhe përmirësimi

## Pika e nisjes

- Faqja dhe skenari fiktiv: `http://127.0.0.1:3000/udhetimi/1` · Prishtinë → AAB.
- Pajisja ose emulimi, gjerësia, shfletuesi dhe versioni: profili Mobile i Lighthouse; HeadlessChrome 158.0.0.0 në Windows.
- Mënyra e nisjes, profili i rrjetit dhe gjendja e cache-it: `npm run build` dhe `npm run start`; i njëjti konfigurim Mobile me simulimin e parazgjedhur të Lighthouse për të gjashtë auditimet.
- Commit-i para ndryshimit: `c80498d` (`Complete Java 12 secure ride acceptance`).
- Problemi që pashë: dokumenti i detajeve përgjigjej ngadalë; Lighthouse raportoi rreth 692 ms kohë përgjigjeje të serverit në auditimin fillestar. Faqja merrte udhëtimin nga Neon dhe sesionin në mënyrë sekuenciale, megjithëse kërkesat janë të pavarura.

## Matjet

Metrika kryesore është Largest Contentful Paint (LCP), në milisekonda. U përdorën tri auditime para dhe tri pas, me të njëjtin URL, profil Mobile dhe mënyrë nisjeje.

| Versioni | Commit | Metrika / njësia | Matja 1 | Matja 2 | Matja 3 | Mediana |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Para | `c80498d` | LCP / ms | 681 | 682 | 676 | 681 ms |
| Pas | `14eb191` | LCP / ms | 685 | 676 | 678 | 678 ms |

CLS ishte `0` në të gjashtë auditimet. Mediana e kohës së përgjigjes së dokumentit ishte 692 ms para dhe 671 ms pas. LCP-ja ndryshoi vetëm 3 ms (rreth 0,4%); kjo është më e vogël se luhatja mes matjeve, ndaj nuk e paraqes si përmirësim të provuar. Koha e përgjigjes së serverit gjithashtu ndryshoi dukshëm nga një auditim te tjetri.

## Ndryshimi

- Në `aplikacioni/src/app/udhetimi/[id]/page.tsx`, leximi i udhëtimit nga Neon dhe leximi i sesionit nisin tani paralelisht. Kjo heq pritjen sekuenciale pa ndryshuar kontrollin e sesionit, trajtimin e gabimit të databazës ose kontrollet e autorizimit në API. Ndryshimi është në commit-in `14eb191`.
- Ndërtimi dhe lint-i kaluan pas ndryshimit.
- Matjet nuk tregojnë ulje domethënëse të LCP-së. Vëzhgimi kryesor mbetet përgjigjja e ngadaltë e dokumentit; një pjesë e madhe e kohës mund të jetë pritja e Neon dhe ky ndryshim nuk e eliminon atë.
- Përmbledhja e gjashtë matjeve në këtë tabelë është raporti i rezultateve. Nuk bashkëngjita pamje ekrani apo skedarët JSON të Lighthouse.

## Rasti 1 · Lista dhe detajet

- Lista u hap dhe u kontrolluan udhëtimet fiktive; detajet e udhëtimit `1` u hapën me sukses.
- Projekti aktual nuk ka filtër kërkimi në listë, prandaj ky hap nuk u provua.

## Rasti 2 · Qëndrueshmëria e pamjes

- Në profilin Mobile, CLS ishte `0` në të gjitha matjet para dhe pas.
- Nuk u vërejt lëvizje e përmbajtjes ose e butonit gjatë ngarkimit në faqen e detajeve. Nuk u ruajt pamje ekrani.

## Rasti 3 · Rezervimi dhe saktësia

- Faqja e detajeve u hap me të dhënat fiktive të udhëtimit `1`; numri fillestar i vendeve i shfaqur ishte `2`.
- Pranimi i kërkesës, përsëritja e veprimit dhe kontrolli me llogari tjetër nuk u provuan. Mjedisi i testimit ishte pa sesion, ndaj faqja shfaqi hyrjen me GitHub. Nuk u ndryshuan të dhënat në Neon.
- Këto prova duhen kryer me dy llogari testuese para dorëzimit.

## Dorëzimi

- Lidhja e Issue-t: për t'u shtuar pasi të krijohet dorëzimi.
- Korrigjime pas kontrollit të GitHub-it: në pritje.
