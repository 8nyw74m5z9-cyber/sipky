# Šipky – návod

## Spuštění na iPhonu
iPhone pustí kameru jen stránce na **https**. Aplikace je čistě statická (HTML + JS), stačí ji nahrát
na libovolný https hosting (GitHub Pages, Netlify, Cloudflare Pages). Pak v Safari:
Sdílet → **Přidat na plochu**. Data (hry, statistiky, kalibrace) zůstávají jen v telefonu.

## Postup u terče
1. Telefon na stativ vedle terče (ideálně 1–1,5 m, mírně pod úrovní středu), terč ať vyplní co nejvíc záběru.
2. **Kamera a kalibrace** → vytáhnout šipky → **Najít terč automaticky** (poprvé se spustí samo).
   Žlutá síť musí sedět na dráty a číslo 20 u dvacítky; když je jinde, otočit tlačítky ↺/↻.
   Když automatika terč nenajde: přetáhnout 5 bodů ručně (průsečíky vnějšího drátu double s dráty 20|1, 6|10, 3|19, 11|14
   a střed bullu), při tažení se ukáže lupa, a **Uložit kalibraci.**
   Telefon dál od terče: kamera snímá v nejvyšším rozlišení a autokalibrace si terč přiblíží sama; pro ruční
   doladění bodů je v kalibraci **Zoom náhledu**. Ve stavu nad tlačítky je vidět, jaká kamera a rozlišení běží.
3. Terč musí být prázdný → případně „Terč je prázdný“.
4. Nová hra → hráči → Začít. Šipky se zapisují samy, po vytažení šipek se přepne hráč.
5. Chyba? Klepnout na hod (políčko 1–3) a opravit klepnutím na terč nebo klávesnicí (⌨). „Zpět“ vrací poslední krok.

## Dva telefony
Hlavní telefon: Druhý telefon → Vytvořit kód. Druhý telefon: zadat kód → zkalibrovat → posílá zásahy.
Postavit z **opačné strany** terče (velký úhel = přesnost). Potřeba internet (PeerJS pro spojení).

## Vývoj
- `test.html` – test přesnosti detekce na simulovaném terči (1–2 kamery).
- V kalibraci jde přepnout Zdroj → Simulace a hrát bez telefonu (tlačítka Hod / Vytáhnout).
- Výsledky simulace (2. 12. 2026): 1 kamera 88–95 % hodů správně (medián chyby 2–3 mm), 2 kamery 98 % (medián 1 mm).
  Reálný terč bude horší (stíny, světlo, automatická expozice) – ladit na skutečných záběrech.

## Profily a cíle
Domů → **Profily a cíle** → napsat jméno → **Založit**. V profilu (ozubené kolečko) jde změnit barvu, přejmenovat
a přidat cíl: vybrat druh (průměr, zavírání, doubly, 180 …) a hodnotu. Pokrok se počítá sám z odehraných her,
splnění aplikace ohlásí po hře. Jméno profilu = jméno hráče ve hře.

## Hráči a statistiky
Nová hra → **Přidat z profilů** (statistiky se sbírají dlouhodobě) nebo **Přidat hosta**; z hosta jde založit profil tlačítkem „+ profil“.
Statistiky → vybrat hráče a **Období** (týden, měsíc, rok, vše). Dole rekordy, vývoj po měsících a **Bilance se soupeři** –
ťuknutím na soupeře srovnání, v čem je kdo lepší.

## Sdílení s kamarádem
- Po dohrané hře **Sdílet** – pošle obrázek výsledku; komu, vybereš v nabídce sdílení (WhatsApp, Zprávy, AirDrop…).
- **Statistiky → Sdílet statistiky** (nebo ikona vpravo nahoře) – obrázek přehledu a rekordů za zvolené období.
- **Statistiky → Poslat data** – pošle soubor s tvými hrami. Kamarád ho uloží (Uložit do Souborů), v Šipkách otevře **Statistiky → Načíst data od kamaráda** a vybere ho. Uvidí tvoje statistiky a vaše společné bilance; když pošleš data znovu, přidají se jen nové hry.

## Kamarádi (přímé spojení)
- **Kamarádi → Ukázat kód** na jednom telefonu, na druhém opsat do „Mám kód“ a **Spárovat**. Stačí jednou.
- Pak se při každém otevření aplikace odehrané hry vymění samy; po dohrané hře se nová hra pošle hned, pokud má kamarád aplikaci otevřenou.
- Tři telefony: spáruj každý s každým. Každý má svoje profily a statistiky, cizí hry vidí ve Statistikách.
- Ve Statistikách pak vidíš i kamarády a vzájemné bilance.

## Trénink s koučem
- Domů → **Trénink s koučem**. Telefon postav bokem k sobě, na stranu házející ruky, 2–3 m daleko ve výšce hrudníku, aby byla vidět celá postava i ruka nad hlavou.
- **Spustit kouče** – poprvé se stáhne rozpoznání postavy (pár MB), pak to jede i bez čekání.
- Po každém hodu uvidíš hodnocení (dobře / ujde / oprav). Když se chyba opakuje, kouč řekne nahlas, co změnit.
- **Ukončit trénink** uloží souhrn (od 3 hodů); dole jsou minulé tréninky a jak se forma mění.
- Telefon nemůže zároveň snímat terč – skóre zapisuj ručně, nebo terč snímá druhý telefon.

## Přezdívka a nástupní hudba
- Profily a cíle → profil → **Přezdívka** a **Nahrát hudbu (mp3)** (z aplikace Soubory). Nastav, od které vteřiny začít a jak dlouho hrát (15–60 s). **Vyzkoušet nástup** pustí ukázku.
- Při startu hry každý nastoupí: obrazovka s přezdívkou a zajímavostmi, hraje hudba a hlasatel hráče představí. **Přeskočit** / **Přeskočit vše**. Vypnout: Nastavení → Nástupy hráčů.

## Hlas
- Nastavení → Hlas: výběr hlasu, rychlost, výška, Vyzkoušet hlas.
- Lepší český hlas na iPhonu: Nastavení → Zpřístupnění → Předčítaný obsah → Hlasy → Čeština → stáhnout **Zuzana (vylepšený / prémiový)**, pak ho vybrat v Šipkách.

## Barvy a logo
- Profily a cíle → profil → **Barevné schéma** a **Logo** (symbol, nebo Nahrát vlastní logo). Ve hře se podle toho obarví panel hráče na tahu.

## Volač, komentátor a vlastní zvuky
- Nastavení → **Volač**: Česky, nebo Anglicky (jako v TV). **Hlášky komentátora** zapnout/vypnout.
- **Vlastní zvuky**: ke 180, 140+, 100+, zavření 100+, legu, zápasu a „přes“ nahraj krátké mp3 – přehraje se místo hlasu, pak volač dořekne zbytek.
- Hlasy ke stažení (iPhone): Nastavení → Zpřístupnění → Předčítaný obsah → Hlasy → Čeština (Zuzana vylepšená) / Angličtina → Spojené království (Daniel, Arthur).

## Hra proti počítači
Nová hra → Hra proti počítači → vyber sílu (40 začátečník … 100 profík = průměr na 3 šipky). Počítač hází sám, ty normálně (kamerou nebo klepnutím). Výhra nad počítačem 80+ dává odznak.

## Turnaj a liga
Domů → Turnaj a liga: vyber hráče (i počítače), formát Liga (každý s každým) nebo Pavouk, hru. Rozlosovat → Hrát. Výsledek se zapíše sám, po zápase tlačítko Turnaj vrátí na tabulku. Možnosti hry (501, legy) se berou z Nové hry.

## Denní výzva a odznaky
Na domovské obrazovce je denní výzva pro prvního hráče z profilů (každý den jiná). Odznaky jsou ve Statistikách hráče, nový odznak se ohlásí po hře.

## Zápas na dálku
Oba musí být spárovaní v Kamarádech a mít aplikaci otevřenou. Kamarádi → u kamaráda „Vyzvat na zápas“ (hraje se hra nastavená v Nové hře). Kamarád potvrdí, každý hází na svůj terč, když hází soupeř, tvoje zadávání je zamčené. Hru uloží vyzývající, druhému přijde přes výměnu her.

## Osobní zavírací cesty
Jakmile máš ve statistikách aspoň 6 pokusů na dva různé doubly, nápověda zavření volí cesty na tvoje úspěšnější doubly (u nápovědy „podle tvých doublů“).

## Momenty (video)
Když kamera počítá hru, při 180, zavření za 100+ a vítězné šipce se uloží krátké video. Domů → Momenty: přehrát, sdílet, smazat. Vypnout v Nastavení.

## Hlasové ovládání
Nastavení → Hlasové ovládání. Ve hře povely: „další“, „zpět“, „mimo“, „treble dvacet“, „double šestnáct“, „dvacet pět“, „bull“ (i číslo samotné = single). Ikona mikrofonu nahoře ve hře ho pozastaví.

## Kouč s dopadem šipky
Hlavní telefon (počítá skóre): Druhý telefon → Vytvořit kód. Telefon s koučem: Trénink s koučem → Propojit s terčem → kód. Kouč pak u každého hodu ukáže dopad a po 3 trefách a 3 netrefách porovná, čím se techniku liší („Co dělá rozdíl“).

## Vypadlá a odražená šipka
Vypadne-li šipka do 3 s po zásahu, kamera ji přepíše na 0. Odrazí-li se (kamera vidí jen let, v terči nic), zapíše Mimo. Když se splete, Zpět. Vypínač: Nastavení → Poznat odraženou šipku.

## Nahraný volač
Nastavení → Volač nahraným hlasem: skóre, „you require …“ a „Game shot“ říká kvalitní britský hlas z nahrávek (jméno a komentář dál systémový hlas). Funguje pro X01, když jsou čísla anglicky nebo je volač anglický. Nové nahrávky: `python tools/gen_voice.py en-GB-ThomasNeural` (po smazání složky voice/en).

## Kam mířit
Statistiky hráče → Kam mířit (od 40 šipek na T20 v X01): průměr na T20, kam ti šipky padají a jestli by ses s tvým rozptylem měl víc vyplatit jiný cíl.

## Tréninkový plán
Domů → Tréninkový plán: na každý den jedna hra podle tvých slabin, tlačítko Začít ji rovnou spustí. Odehraná hra den odškrtne.

## Sety a bull o začátek
X01 → Na sety (2–4; legy = legy na set) a Kdo začíná → Bull o začátek: každý hodí jednu šipku na bull, nejblíž začíná.

## Zpomalený hod
Trénink s koučem → po hodu „Přehrát poslední hod zpomaleně“: 4× zpomaleně s kostrou, červený kroužek ukáže, kde je chyba.

## Záloha dat
Nastavení → Záloha dat → Zálohovat: vznikne jeden soubor, ulož ho do Souborů / iCloudu. Obnova: Obnovit ze zálohy → vybrat soubor (současná data se nahradí). Na domovské obrazovce se připomene, když záloha chybí nebo je starší než měsíc.

## Jméno pro vyvolávače
Profily → hráč → Jméno pro vyvolávače: nahraj mikrofonem (max 4 s) nebo souborem. Vyvolávač pak říká „Robert… you require 40“.

## Kam mířit na doubly
Statistiky → Kam mířit na doubly (od 25 šipek mířených na double s kamerou nebo klepnutím do terče): kam ti šipky na doubly padají a o kolik mm mířit dovnitř.

## Kontrola kalibrace
Když se telefon pohne nebo se výrazně změní světlo, ve hře se objeví upozornění s tlačítkem na kalibraci. Po nové kalibraci zmizí.

## Rozehrání před zápasem
Úvodní obrazovka → Rozehrání a zápas: každý hráč hodí 3 šipky na T20 (3×), D16, D20 a bull, počítají se zásahy. Pak tlačítko Začít zápas spustí hru nastavenou v Nové hře.

## Handicap
Nová hra → X01, víc hráčů: čip H u hráče přepíná 0 / 100 / 150 / 200 / 250 – o tolik méně má na začátku.

## Velký displej (TV / tablet)
Na tabletu nebo v prohlížeči televize otevři aplikaci → Spojení → Velký displej a zadej kód z telefonu. Ukazuje skóre zápasu přes celou obrazovku.

## Moje šipky
Profil → Moje šipky: přidej sady (např. 22 g, 24 g), vyber aktivní. Statistiky → Podle šipek ukáže, se kterou házíš líp.

## Záznam zápasu
Po hře tlačítko Záznam, nebo ve statistikách klepni na hru v seznamu posledních: zápas šipka po šipce (Předchozí / Další).

## Ladění kamery
Nastavení → Ladění kamery (zapnuto): když opravíš špatně spočítanou šipku, uloží se snímek. Po pár hrách dej Exportovat a soubor pošli – podle něj se doladí rozpoznávání.

## Sezóna
Úvodní obrazovka → Sezóna: kdo vede tento měsíc (hráč měsíce), minulý měsíc, rok nebo celkem; vzájemná bilance a rekordy. Počítají se zápasy aspoň dvou lidí.

## Stín – ty z minulého měsíce
Nová hra → „+ Stín Jméno (průměr)“: soupeř hraje tvým průměrem z minulého měsíce. Když ho porazíš, zlepšuješ se.

## Rozbor po hře
Na konci hry se ukáže a vyvolávač řekne, co dnes nešlo (např. Double 16) a co zkusit místo toho. Vypnout: Nastavení → Rozbor po hře hlasem.

## Catch 40
Zavíráš čísla 61 až 100, na každé 6 šipek. Zavřeno 2 šipkami = 3 body, 3 šipkami = 2 body, 4–6 šipkami = 1 bod.

## Piškvorky na terči
Mřížka 3×3 čísel, uprostřed bull. Zásahem čísla obsadíš pole (jedno za kolo). Kdo má první tři v řadě, vyhrál. Varianta „Tři zásahy“: double = 2, triple = 3.

## Kontrola kamery před hrou
Před zápasem (nejvýš jednou za 3 hodiny) nebo z úvodní obrazovky → Kontrola kamery. Zkontroluje, že se kamera nepohnula, pak hoď 3 šipky a u každé potvrď Správně nebo Špatně (špatnou oprav klepnutím do terče, kam opravdu dopadla). Nakonec šipky vytáhni. Když se kamera plete, nabídne kalibraci. Vypnout: Nastavení → Kontrola kamery před zápasem.
