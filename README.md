# Magyar Addon — Nuvio/Stremio kiegészítő

![Magyar Addon logó](logo.svg)

Magyar szinkronos filmeket és sorozatokat kereső addon Nuvióhoz és Stremióhoz,
**saját üzemeltetésre**, valamint Nuvio **bővítményként** (plugin),
szerver nélkül is. A kiegészítő több magyar oldal találatait gyűjti össze
egyetlen forráslistába, amikor egy filmet vagy epizódot megnyitsz.

## Források (17)

Filmezek, JobbMintATV, HDMozi, Videa, Indavideo, Filmvilág2, MédiaKlikk,
OnlineFilmek, MeseFilm, Videakid, CineNuovo, FilmekSorozatok, Sorozatok.net,
Mozikatalógus, Filmi.hu, OnlineFilmekIngyen, Sorozat.cc.

A források párhuzamosan futnak, időkorláttal és hibás forrás esetén
automatikus kihagyással (circuit breaker), így egy oldal leállása nem viszi
el az egész keresést.

## Bővítmény (plugin) változat — szerver nélkül

Ugyanez a 17 forrás Nuvio **bővítményként** is elérhető. Ilyenkor
nem kell saját szerver és nem kell Vercel sem: a keresés a
készülékeden fut, a te otthoni IP-címedről, ezért az IP-szűréses
oldalak is jobban működnek. Csak forrást ad, katalógust nem, és csak
a GitHubról telepített (full) Nuvio változatban működik, áruházasban
nem.

Telepítés Nuvióban: **Beállítások → Tartalom és felfedezés →
Bővítmények → Repository hozzáadása**, majd add meg ezt a címet:

```
https://raw.githubusercontent.com/anzo/Magyar-addon-Nuvio-by-anzo/refs/heads/main/plugin/manifest.json
```

Frissítés után kapcsold be a **„Magyar Addon (összes forrás)”**
providert. A provider beállításaiban forrásonként is ki-be
kapcsolhatod a keresést.

Ha az összesített helyett egy-egy oldalt szeretnél külön
providerként használni, ahhoz külön repository cím tartozik:

```
https://raw.githubusercontent.com/anzo/Magyar-addon-Nuvio-by-anzo/refs/heads/main/plugin/manifest-egyedi.json
```

Ebben mind a 17 forrás külön provider, mindegyik bekapcsolható és
kikapcsolható. A két repositoryt ne add hozzá egyszerre, mert a
találatok duplázódnak: vagy az összesítettet használd, vagy az
egyedieket.

A magyar címeket a bővítmény a Nuvio által átadott TMDB kulccsal
keresi; ha az nem érhető el, Wikidata alapján is megtalálja őket.
Saját TMDB API kulcsot is megadhatsz a provider beállításaiban
(https://www.themoviedb.org/settings/api); a kulcs csak a
készülékeden tárolódik.

Fejlesztőknek: a provider csomagok a `plugin/providers/` mappában
vannak, forrásuk a `plugin/src/` alatt, a közös forrásmodulokkal
együtt. Újraépítés: `node plugin/build.mjs` (esbuild kell hozzá).
Teszt szimulált futtatóban (időzítők nélkül, a TV-s QuickJS
környezetet utánozva):
`node plugin/test/run.cjs plugin/providers/magyar-addon-osszes.js 438631 movie`.

Hibakereséshez külön diagnosztikai provider is van, amely a
készüléken mutatja meg, meddig jut el a kód (betöltés, időzítők,
fetch, TMDB kulcs, metaadat-források elérése). Repository cím:

```
https://raw.githubusercontent.com/anzo/Magyar-addon-Nuvio-by-anzo/refs/heads/main/plugin/manifest-diagnosztika.json
```

## Telepítés (kiegészítő, saját üzemeltetés)

### Dockerrel (ajánlott)

```bash
cp .env.example .env   # töltsd ki a TMDB_API_KEY értékét
docker compose up -d
```

### Node.js-szel közvetlenül

Node 18 vagy újabb kell. Külső függőség nincs.

```bash
TMDB_API_KEY=... node server.js
```

### Vercelre (felhős, serverless)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fanzo%2FMagyar-addon-Nuvio-by-anzo&env=TMDB_API_KEY&envDescription=TMDB%20API%20kulcs%20a%20magyar%20c%C3%ADmekhez)

1. Nyomd meg a fenti **Deploy** gombot, vagy a Vercel felületén
   importáld ezt a GitHub-repót (Add New → Project → Import).
2. A környezeti változók között add meg a `TMDB_API_KEY` értékét
   (TMDB API kulcs: https://www.themoviedb.org/settings/api).
3. Deploy után a manifest cím:
   `https://<projekt-neve>.vercel.app/manifest.json`
   A beállítási oldal: `https://<projekt-neve>.vercel.app/configure`

Korlátok Vercelen: több forrásoldal adatközponti IP-címet blokkol,
ezért felhőből kevesebb forrás működhet, mint otthonról; a
serverless függvény időkorlátja miatt a lassú források kieshetnek.
A megbízhatóbb változat az otthoni üzemeltetés.

### systemd szolgáltatásként

Példa unit fájl: `deploy/magyar-addon.service`. Másold a kódot
`/opt/magyar-addon` alá, a `.env` fájlt ugyanoda, majd:

```bash
sudo cp deploy/magyar-addon.service /etc/systemd/system/
sudo systemctl enable --now magyar-addon
```

## Használat

Vedd fel az addont a Nuvióban/Stremióban ezzel a címmel:

```
http://<a-géped-címe>:7010/manifest.json
```

Otthoni hálózaton ez a gép helyi IP-címe. Állapot és forrásonkénti
statisztika: `http://<a-géped-címe>:7010/api/health`.

A találatok leírása plusz infót is tartalmaz, ha az adat ismert:
[HU] jelölés, forrás, minőség, hangsáv (Magyar szinkron / Magyar
felirat, ha a cím vagy a forrás alapján biztos; egyébként
„Szinkron/felirat nem ismert”), hossz percben, évszám, teljes
film/epizód jelölés, bizonytalan találatnál figyelmeztetés.

### Katalógusok

Az addon négy katalógussort ad a Nuvio/Stremio kezdőképernyőjére:

- **Magyar szinkronos újdonságok – filmek**
- **Magyar szinkronos újdonságok – sorozatok**
- **Magyar szinkronos film toplista**
- **Magyar szinkronos sorozat toplista**

Az újdonságsorok kezdőknek készültek: az elmúlt három év népszerű
TMDB-címei közül csak azok kerülnek be, amelyekhez a saját források
közül legalább egy tényleges találatot ad (sorozatnál az első évad
első részére ellenőrizve), így kattintás után nem üres találat fogad.
Az ellenőrzés eredménye 12 óráig cache-elt, a szerver induláskor
háttérben előmelegíti, lejáratkor a régi lista azonnal kimegy,
miközben háttérben frissül. Felhős (Vercel) üzemben az első kérés
lassabb lehet, mert ott nincs előmelegítés, és adatközponti IP-ről
kevesebb forrás ad találatot.

A toplisták a TMDB népszerűségi listájából készülnek magyar címekkel
és plakátokkal (TMDB kulcs kell hozzá); a címekre kattintva az addon
forrásai keresnek magyar szinkronos találatot. A katalógusokban
keresni is lehet. A sorok a beállítási oldalon egyenként
kikapcsolhatók.

### Beállítási oldal

A `http://<a-géped-címe>:7010/configure` oldalon katalógusonként és
forrásonként ki-be kapcsolhatod a sorokat és a keresést, beállíthatod a találatok sorrendjét (forrás
vagy minőség szerint) és a forrásonkénti maximum találatszámot. A
beállítás a manifest címébe kódolódik. A „Cím másolása” gombbal
másold ki az egyéni manifest címet, majd Nuvióban a Beállítások →
Addons menüben add hozzá címmel, a régi változatot pedig töröld.
A „Telepítés Stremióban” gomb csak Stremióban működik. Külön fiók
nem kell hozzá.

## Beállítások (környezeti változók)

| Változó | Alapérték | Leírás |
|---|---|---|
| `PORT` | `7010` | A szolgáltatás portja |
| `TMDB_API_KEY` | — | TMDB API kulcs a magyar címekhez (opcionális, de ajánlott) |
| `HOST_URL` | `http://127.0.0.1:PORT` | Az addon saját címe, ha eltér |

TMDB kulcs nélkül a metaadat a Cinemetáról jön, angol címmel, ami
kevesebb találatot adhat.

## Korlátok, tudnivalók

- **Otthoni üzemeltetésre készült.** Több forrásoldal IP-cím alapján szűr,
  ezért adatközpontból (pl. felhős tárhelyről) kevesebb forrás működhet,
  mint otthoni kapcsolatról.
- A forrásoldalak szerkezete időnként változik; ilyenkor az adott forrás
  találatai elmaradhatnak, amíg a modulját nem frissítik.
- Az addon nem tárol és nem szolgáltat videót: a találatok a forrásoldalak
  saját lejátszóira mutatnak.

## Eredet

A teljes kód saját fejlesztés: a szerver, a vezérlés, a cache- és
hibakezelés, valamint mind a 17 forrásmodul a forrásoldalak nyilvános
szerkezete alapján készült.

## Változások

### Bővítmény 1.0.7

- Javítás arra, hogy TV-n csak Videa találatok jelentek meg több
  ismert filmnél is. Ok: az 1.0.5 szűk kerete 2 találatnál már
  6 másodperc után leállította a keresést, és lassú TV-n a
  metaadat-feloldás plusz az első forrás (Videa) önmagában
  túllépte ezt, így a többi forrás el sem indult. Most a leállás
  a különböző források számától függ: legalább több forrást meg
  kell próbálni, a teljes keret 28 másodperc. A keresés TV-n
  ezért tovább tarthat, cserébe több forrás találata jelenik meg.
- Frissítéshez a Bővítményeknél frissítsd a repositoryt; ha a
  verzió nem vált 1.0.7-re, töröld és add hozzá újra ugyanazt a
  címet, majd kapcsold be a providert.

### Bővítmény 1.0.6

- A TV-s hiba valódi oka: a Nuvio TV-s QuickJS futtatója nem ad
  `setTimeout`/`clearTimeout` függvényeket, mobilon/PC-n viszont
  vannak. A közös forrásmodulok és a metaadat-feloldás minden kérés
  előtt időzítőt indítanak, ezért TV-n az első ilyen hívás hibát
  dobott, és a keresés még az első hálózati kérés előtt üres
  eredménnyel tért vissza — ezért nem segített az 1.0.5 időkeret-
  szűkítése sem. A bővítmény most pótolja a hiányzó időzítőket;
  a keresési keretet továbbra is a források között ellenőrzi.
- Új diagnosztikai provider külön repository címen
  (`plugin/manifest-diagnosztika.json`), amely a készüléken
  mutatja meg, meddig jut el a kód.
- A tesztfuttató most időzítők nélkül szimulálja a TV-s
  környezetet, hogy ez a hibaosztály ne térhessen vissza.
- Frissítéshez a Bővítményeknél frissítsd a repositoryt; ha a
  verzió nem vált 1.0.6-ra, töröld és add hozzá újra ugyanazt a
  címet, majd kapcsold be a providert.

### Bővítmény 1.0.5

- TV-s javítás: mobilon/PC-n működött, Android TV-n nem adott
  forrást. A keresési keret 20 másodpercről 13-ra csökkent,
  forrásonként legfeljebb 6 másodperc, a metaadat-kérések
  3 másodpercesek. Első körben csak a 7 legmegbízhatóbb forrás
  fut; ha azok adtak találatot, a bővítmény nem vár a többi
  10-re, így lassú TV-n is belefér a Nuvio időkorlátjába.
- Frissítéshez a Bővítményeknél frissítsd a repositoryt; ha a
  verzió nem vált 1.0.5-re, töröld és add hozzá újra ugyanazt a
  címet, majd kapcsold be a providert.

### Bővítmény 1.0.4

- Javítás azoknak, akiknél a bővítmény nem adott forrást, a teszt
  „Nincs találat” vagy `about:error` hibát mutatott. Okok: a
  magyar cím feloldása nem használta a Nuvio futtatója által
  átadott TMDB kulcsot, ezért a lassabb Wikidata-út futott; a
  17 forrás a QuickJS szinkron fetch-e miatt valójában egymás
  után futott, és lassú készüléken túlléphette a Nuvio
  időkorlátját; a Sorozatok.net indexe betöltéskor is letöltődött;
  a futtató `URLSearchParams` változata másoláskor hibás
  kérés-testet adott, és a sütik (`getSetCookie`) nem jutottak el
  a munkamenetet igénylő forrásokhoz.
- A források most megbízhatósági sorrendben futnak (sorozatnál a
  Sorozatok.net elöl), elég találatnál vagy 20 másodperc után
  részleges eredménnyel tér vissza a bővítmény, ahelyett hogy a
  leglassabb forrásra várna.
- Frissítéshez a Bővítményeknél frissítsd a repositoryt; ha a
  verzió nem vált 1.0.4-re, töröld és add hozzá újra ugyanazt a
  címet, majd kapcsold be a providert.

### 0.5.1 / Bővítmény 1.0.3

- Saját logó (`logo.svg`, a szerver PNG-ként is kiszolgálja): piros-fehér-zöld lejátszásjel sötét
  háttéren, HU jelöléssel. A kiegészítő manifestje `logo` és
  `background` mezőben hivatkozza (a szerver `/logo.png` címen
  szolgálja ki, a beállítási oldalon is megjelenik), a bővítmény
  összesített providere és mindkét repository manifestje szintén
  ezt a logót kapta. Frissítéshez a kiegészítőt a Nuvióban
  frissítsd (ha nem jelenik meg, vedd fel újra ugyanazzal a
  címmel), a bővítménynél frissítsd a repositoryt.

### 0.5.0

- Két új, ellenőrzött katalógussor kezdőknek: „Magyar szinkronos
  újdonságok – filmek” és „– sorozatok”. Csak olyan cím kerül be,
  amelyhez legalább egy forrás tényleges találatot ad. Az eredmény
  12 óráig cache-elt, induláskor előmelegítve.
- A katalógussorok a beállítási oldalon egyenként kapcsolhatók; a
  meglévő két toplista megmaradt.

### Bővítmény 1.0.2

- A találatok részletei (forrás, minőség, szinkron/felirat, hossz,
  teljes film/epizód, figyelmeztetés bizonytalannál) most a
  találatkártyán megjelenő mezőkben is szerepelnek. Korábban csak a
  `title` mezőben voltak, amit a mobil felület nem mutat, ezért csak a
  forrásnév és pl. „HLS” látszott. Frissítéshez a Bővítményeknél
  frissítsd a repositoryt.

### Bővítmény 1.0.1

- Javítás: a forrásonkénti providerek a manifestben `enabled: false`
  értékkel szerepeltek, amit a Nuvio „a repó által letiltva”
  jelölésként kezel: a kapcsolójuk szürke volt, nem lehetett
  bekapcsolni őket. A fő repository cím most csak az összesített
  providert tartalmazza, az egyedi források külön címen
  (`plugin/manifest-egyedi.json`) érhetők el, mind bekapcsolhatóan.

### Bővítmény 1.0.0

- Nuvio bővítmény (plugin) változat ugyanazzal a 17 forrással:
  szerver és Vercel nélkül, a készüléken futva. Repository cím a
  fenti „Bővítmény (plugin) változat” szakaszban. A kiegészítő
  változat változatlanul működik tovább.

### 0.4.0

- Négy új forrás saját implementációval: Mozikatalógus, Filmi.hu,
  OnlineFilmekIngyen, Sorozat.cc (összesen 17 forrás). A beállítási
  oldalon ezek is kapcsolhatók.
- VOE lejátszó feloldása (kódolt forrás-JSON dekódolása, JS
  átirányítás követése).
- Videa `f=` alakú beágyazások feloldása.

## Licenc

MIT — lásd a `LICENSE` fájlt.
