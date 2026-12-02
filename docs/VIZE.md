# Šipky – aplikace pro iPhone (vize a přání)

Aplikace kamerou telefonu snímá sisalový terč, sama rozpozná zásah šipky a počítá skóre.
Jen pro autora (Robert), ne do App Store.

## Rozhodnutí (2. 12. 2026)
| Téma | Rozhodnutí |
|---|---|
| Platforma | Webová aplikace (PWA) v Safari na iPhonu, ikona na ploše. Bez Macu a App Store. Případně později nativní. |
| Kamera | Telefon na stativu **vedle terče**, případně **mírně pod terčem**. |
| Více kamer | Přání: snímat obraz **ze dvou telefonů najednou** (2. telefon = kamera, posílá zásahy hlavnímu). |
| Hry | 301, 501, kriket, Around the Clock, **doublové kolečko** a další (hry „klidně víc“). |
| Statistiky | Pokročilé statistiky (průměry, double, checkouty, historie…). |
| Obrazovka hry | Musí tam být **terč**, **jména hráčů**, **kdo právě hází**, **scorekarta**. |
| Grafika | Doladí se později. |
| Oprava | Ruční oprava hodu klepnutím na terč (návrh Clauda, plyne z přesnosti 1 kamery). |
| Vzhled (2. 12.) | **Nesmí vypadat jako „AI slop“.** Styl **Apple Liquid Glass**: průsvitné skleněné panely, pod menu musí být **opravdu vidět terč**. |
| Sklo jako kapka (2. 12.) | Dlaždice **průhlednější**, obraz terče pod ní **lehce zkroucený jako pod kapkou vody** (okraje lámou, střed zvětšuje). Výsledný vzor (2. 12.): **tlačítko kamery na zamčené obrazovce iOS** – čistý ostrý střed, lom jen v úzkém okraji, světlá hrana nahoře vlevo a dole vpravo. Řeší `js/lens.js` (Safari neumí zkreslení backdrop-filterem). |
| Terč plastičtější (2. 12.) | Víc 3D: dráty s měkkým i kontaktním stínem a odleskem, čelo zapuštěné pod prstenec s čísly, ražená čísla, silnější zkosení obruče a stín terče na pozadí. |
| Šipka u hráče (2. 12.) | Ve skorekartě ukazuje malá šipka hráče na řadě a při střídání **přeskočí** k dalšímu. |
| Až 8 hráčů (2. 12.) | Hráčů může být až 8. Od 5 hráčů se terč zmenší a skorekarta zhustí, aby se vše vešlo na displej. |
| Písmo PDC (2. 12.) | Robert chtěl písmo jako na turnajích PDC. Oficiální písmo nikde zveřejněné není (TV grafika používá vlastní písma vysílatelů). Styl = úzké tučné bezpatkové; nejblíž Barlow Semi Condensed (návrh 5). |
| Písmo Sky (2. 12.) | Robert poslal screenshot grafiky Sky Sports z finále MS 2024. Písmo je Sky Text (vlastní písmo Sky, nedá se volně použít). Ve hře je nejpodobnější volné písmo **Hind** (Google Fonts), bez zúženého prokládání jako v TV. |
| Skorekarta jako v TV – zamítnuto (2. 12.) | Zkoušel jsem skorekartu ve stylu Sky (bílá jména, vlajky, jazýček vpravo). Robertovi se nelíbila („vložená tabulka není hezká“), vráceno na předchozí skleněnou skorekartu. Písmo Hind zůstává. |
| Skorekarta 3 hráči (2. 12.) | Terč je vždy velký (nezmenšuje se podle počtu hráčů). Skorekarta ukazuje **3 hráče**, ten kdo hází je vždy **nahoře**. Po hodu jde na konec a ostatní se **plynule posunou nahoru** (v kriketu stejně ve sloupcích zleva). |
| Další hráč po vytažení (2. 12.) | Po třetí šipce hra **čeká, až kamera pozná vytažení všech šipek**, teprve pak posune na dalšího hráče. Během čekání svítí „Vytáhni šipky“, když v terči něco zůstane, „V terči ještě něco zůstalo“. Ruční tlačítko Další funguje dál. |
| Zaoblená dlaždice (2. 12.) | Šedé zvýraznění hráče na řadě v kriketu má zaoblené rohy jako ostatní dlaždice. |
| Parchís (2. 12.) | Šipkové Člověče, nezlob se podle Roberta: počítá se **od 0 nahoru** k cíli 301 nebo 501. Kdo se dostane na **stejné skóre jako soupeř, vyhodí ho na 0** (hned po šipce). Doplnil jsem: konec „přesně“ (přehoz = přes, skóre se vrátí na začátek tahu) nebo „double out“, nápověda koho jde vyhodit („Vyhoď: Jirka +25“) a kolik zbývá do cíle, hlasové oznámení vyhození, ve statistikách nejvíc vyhození. |
| Kriket – dvě varianty (2. 12.) | **Stálá čísla** 15–20 a bull: hráč číslo zavře (3 zásahy), pak na něm sbírá body, dokud ho nezavřou všichni. **Konec, až jsou všechna čísla zavřená** (všemi), vyhrává víc bodů. **Měnící se čísla**: šest náhodných čísel + bull, nezasažená se po každém kole vymění. Ponechány i volby Cut-throat / Bez bodů a klasický konec „kdo první zavře vše“. |
| Double in / out (2. 12.) | U her, kde to dává smysl: X01 (in i out), Parchís (in i out), Kriket a Sčítání (double in), 121 a Náhodná zavření (double/single out). U Around the Clock, Doublového kolečka, Bob's 27, Shanghai, Halve-It a Killeru nemá smysl (cíle jsou dané). |
| Délka kol (2. 12.) | Přepínač „Délka (kol)“ u her kromě X01: Kriket (bez limitu/15/20/25), Around the Clock a Doublové kolečko, Parchís, Killer (bez limitu/10/15/20), 121 a Náhodná zavření (10/20/30), Shanghai a Sčítání jako dřív. Bob's 27 a Halve-It mají délku danou pravidly. Po limitu vyhrává nejlepší skóre. |
| Nové hry (2. 12.) | Podle doporučení přidány **Killer** (vlastní číslo, double = zabiják, doubly soupeřů berou životy), **121** (9 šipek na zavření, úspěch +1, neúspěch −1) a **Náhodná zavření** (náhodný zbytek v rozsahu, 3 šipky). **Cut-throat kriket** je volba „Body“ u Kriketu. |
| Doublové kolečko (2. 12.) | Volba **pořadí**: 1 → 20, po terči dokola (20, 1, 18, 4 …) nebo náhodně – výchozí je po terči dokola (přání 2. 12.). Volba **šipek na double**: dokud netrefím / 3 / 6 / 9; po vyčerpání se jde na další double. S limitem hra končí, až dohrají všichni, vyhrává víc zásahů a ve statistikách se sleduje úspěšnost v %. |
| Automatická kalibrace (2. 12.) | Přání: aplikace sama pozná obvod terče. Tlačítko **Najít terč automaticky** (poprvé se spustí samo): najde červeno-zelené prstence, dráty mezi výsečemi a dopočítá body; 20 = červená výseč nejblíž nahoře, takže telefon má stát zhruba rovně (do ~15°), jinak síť otočit tlačítky ↺/↻. Ruční tažení bodů zůstává na doladění. Na simulaci 39/40 záběrů s chybou pod 1 px (různé úhly, šipky v terči, šero, barevné věci kolem); na skutečné kameře zatím neověřeno. |
| Sklo nabídky (2. 12.) | Výtka: terč se do dlaždice „vtiskl“ a posouval se s ní, písmo nečitelné. Oprava: obraz terče pod sklem se počítá v konečné velikosti dlaždice a nehýbe se s obsahem, dlaždice se jen prolne (nezvětšuje). Písmo bílé s **černým obrysem** (přání), tlačítka mají tmavší podklad. Dál „málo výrazné“ → tlačítka nabídky jsou tmavé matné sklo (terč pod nimi rozmazaný), tučnější písmo s 2px černým obrysem. |
| Zoom kamery (2.–3. 12.) | Přání: zoom, aby šlo stát dál od terče. Na iPhonu zoom nefungoval – Safari webu optický zoom ani volbu objektivu spolehlivě nedává (iOS si objektivy přepíná sám). Řešení 3. 12.: kamera snímá v **nejvyšším rozlišení** (až 4K), detekce si terč vyřízne, **autokalibrace ve dvou kolech** (celý obraz, pak výřez kolem terče v plném rozlišení – na 3 m chyba ~0,8 px místo ~3 px), **Zoom náhledu** 1–5× kolem bullu v kalibraci pro přesné tahání bodů, ve stavu je vidět název kamery a rozlišení. Posuvník „Zoom kamery“ se ukáže jen tam, kde ho prohlížeč opravdu nabízí. Na Robertově iPhonu (3. 12.) se posuvník Zoom kamery ukazuje a seznam nabízí i „Zadní fotoaparát s teleobjektivem“, trojný a duální fotoaparát; zoom se teď zkouší oběma zápisy a aplikace hlásí, jestli ho kamera opravdu přijala. |
| Rozložení kalibrace (3. 12.) | Přání: obraz kamery napevno v horní polovině displeje, nastavení se roluje pod ním. Hotovo: hlavička a obraz (46 % výšky) stojí, obraz se vejde celý na výšku i na šířku, ovládání jede pod ním. Obraz na výšku byl úzký → teď vyplní celé okno, přečnívající část se ořízne a výřez se drží kolem bullu. |
| Profily a cíle (3. 12.) | Přání: profily hráčů a cíl, čeho chce hráč dosáhnout. Hotovo: Domů → **Profily a cíle** – profil (jméno, barva), cíle s ukazatelem pokroku: průměr na 3 šipky (posledních 10 her X01), úspěšnost zavírání %, úspěšnost na doubly %, nejvyšší zavření, leg na nejvýš N šipek, počet 180 a náhozů 100+ (od založení cíle), kriket MPR, her za týden. Hodnota z nabídky nebo vlastní. Po dohrané hře se splněný cíl ohlásí (hláška, zvuk, hlas) a zůstane označený s datem. Přejmenování profilu přejmenuje hráče i ve statistikách; smazání profilu statistiky nechá. Profily se nabízejí při výběru hráčů s barevnou tečkou. |
| Hráči do hry: profil nebo host (3. 12.) | Přání: při hře vybrat z profilů, nebo prostě přidat hráče. Hotovo: v Nové hře „Přidat z profilů“ (barevné tečky), „Přidat hosta“ (Host 1, 2 …, jméno jde přepsat), „Dříve hráli“; u hosta tlačítko „+ profil“ založí profil z jeho jména. |
| Dlouhodobé statistiky (3. 12.) | Přání: statistiky profilu i po měsících, jak se daří a co jsem naházel. Hotovo: přepínač období Týden / Měsíc / Rok / Vše, přehled (hry, výhry %, šipky, průměr, prvních 9, zavírání %, doubly %, nejvyšší zavření/nához, nejlepší leg, bodů naházeno, 100+/140+/180, kriket MPR), **Vývoj po měsících** (12 měsíců: průměr X01 a počet her). Historie se drží až 3000 her (u starších než posledních 300 se zahodí jen body pro mapu zásahů). |
| Rekordy (3. 12.) | Přání: rekordy – nejvyšší nához, zavření, průměr a další. Hotovo (za celou dobu, s datem): nejlepší průměr v zápase, nejlepších 9, nejvyšší nához, nejvyšší zavření, nejkratší leg, nejvíc 180 v zápase, nejlepší kriket MPR, nejvíc výher v řadě. |
| Bilance a srovnání (3. 12.) | Přání: bilance s ostatními profily (kolikrát jsem ho porazil a on mě) a v čem je kdo lepší. Hotovo: „Bilance se soupeři“ (výhry : prohry, počet společných her, za zvolené období), ťuknutím srovnání vedle sebe – 11 ukazatelů se zvýrazněním lepšího a souhrn „X je lepší v N věcech“. |
| Zabezpečení (3. 12.) | Data (profily, statistiky, kalibrace) jsou jen v telefonu, na GitHub ani jinam se neposílají – na GitHubu je jen kód. Kód pro propojení druhého telefonu prodloužen na **8 náhodných číslic** (crypto, zobrazení „1234 5678“), aby se nedal uhodnout. |
| Sdílení s kamarádem (3. 12.) | Přání: sdílet výsledky rovnou z aplikace a vybrat si komu. Hotovo (nabídka sdílení iPhonu – WhatsApp, Zprávy, AirDrop…): **Sdílet** po dohrané hře = obrázek výsledku (průměry, legy, zavření); ve Statistikách **Sdílet statistiky** = obrázek přehledu a rekordů (ikona i nahoře); **Poslat data** = soubor s hrami hráče, kamarád ho načte přes „Načíst data od kamaráda“ a uvidí tvé statistiky i společné bilance (stejné hry se nezdvojí). Nic se nenahrává na server. |
| Kamarádi – přímé spojení (3. 12.) | Přání: sdílení rovnou v aplikaci (primární), přímé spojení telefonů, i pro tři telefony (ségra), každý vlastní účet. Hotovo: **Kamarádi** – spárování jednou 8místným kódem, pak se při každém otevření aplikace hry vymění samy (WebRTC/PeerJS, přímo telefon–telefon, nic se neukládá na server); po dohrané hře se nová hra hned pošle připojeným; smazaná hra (Zpět po konci) se smaže i u kamarádů. Spojit se může jen spárovaný telefon: při spárování si telefony šifrovaně předají společné tajemství (256 bit), každé další spojení se jím musí prokázat (HMAC výzva–odpověď), jinak je odmítnuto – ani provozovatel zprostředkovacího serveru PeerJS se nemůže vydávat za kamaráda. Omezení: oba musí mít aplikaci otevřenou zároveň. |
| Kouč přes selfie kameru (3. 12.) | Přání: kouč, který mě sleduje (selfie kamera) a říká, co změnit a jak lépe házet. Zatím jen zapsáno. Proveditelné: rozpoznání postavy v prohlížeči (MediaPipe Pose) – stabilita postoje, loket (kmitá do strany?), výška a opakovatelnost odhodu, dotažení ruky, hlava/oko v ose, tempo; srovnání s tvými nejlepšími hody (z kamery na terč víme, kam šipka dopadla). Pozor: iPhone neumí zároveň zadní i přední kameru → kouč potřebuje druhý telefon (stojí bokem k hráči), nebo se skóre zadává ručně. |
| Terč (2. 12.) | Trochu **3D** a ať vypadá jako **skutečný sisalový terč** (struktura vláken, kovové dráty, stín). |
| Písmo (2. 12.) | Původní písmo „nic moc“ → SF Pro / SF Rounded na iPhonu (záložní Inter), čísla zaoblená tabulková. Žádná emoji, vlastní čárové ikony. |

## Implementováno (v1)
- Kalibrace kamery (5 bodů na terči), automatický odhad polohy kamery z kalibrace.
- Detekce šipky rozdílem snímků, určení hrotu, rozpoznání vytažení šipek.
- Spojení dvou kamer (průsečík směrů šipky z obou pohledů).
- Hry: X01 (301/501/701, double/master out, double in, legy), Kriket (klasik / cut-throat / bez bodů),
  Around the Clock (single/double/triple, přeskakování násobky), Doublové kolečko, Bob's 27, Shanghai,
  Halve-It, Sčítání (trénink skóre).
- Statistiky: 3šipkový průměr, první 9, 100+/140+/180, nejvyšší checkout, úspěšnost checkoutu,
  úspěšnost na jednotlivé double, MPR v kriketu, heatmapa zásahů, vývoj průměru, historie her.
- Hlasové hlášení skóre česky, zvuk při zásahu, simulovaná kamera pro testování.

## Nápady bez verdiktu (Claude)
- Killer, Cricket tactics, 121 checkout trénink, Catch 40.
- Export statistik.
