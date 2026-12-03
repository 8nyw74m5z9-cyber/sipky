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
