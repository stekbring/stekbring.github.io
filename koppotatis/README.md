# Olles Potatis – koppotatis

Potatis på prenumeration från Åseda. Sajten ligger på `stekbring.github.io/koppotatis/` och adminsidan separat på `stekbring.github.io/potatisadmin/`
(den använder koden och inställningarna här i `koppotatis/js/`).

| Sida | Vad den gör |
|---|---|
| `index.html` | Startsida: snabb priskalkylator (postnummer → frakt, mängd → pris), lådbytet, karta med fraktringar |
| `prenumerera.html` | Välj kg (minst 2,5), små/stora/ingen preferens, adress, var lådan står, påminnelse, betalsätt, konto |
| `kalkylator.html` | Potatiskalkylator: vuxna, tonåringar, barn, gånger per vecka, portionsstorlek, extra till chips/pommes |
| `recept.html` | Receptboken – spara recept till din egen receptbok |
| `recensioner.html` | Recensioner av prenumerationen. Kräver konto och minst en levererad och betald leverans |
| `konto.html` | Potatiskontot: ändra kg, hoppa över en månad, pausa, säg upp, statistik, egen receptbok |
| `../potatisadmin/` | **Egen mapp:** prenumeranter, utkörning med karta och bästa rutt (1–3 rundor), Google Maps-länkar, mejlpåminnelse, inställningar |

## Demoläge (nu)

Så länge `firebase: null` i `js/config.js` körs allt i **demoläge**: konton och prenumerationer sparas bara i webbläsaren.
Alla som är inloggade får öppna adminsidan. Under **Admin → Inställningar** finns knappen *Skapa 18 testkunder* för att testa rutter och samfrakt.

## Koppla på Firebase (gratisplanen räcker)

1. Gå till <https://console.firebase.google.com> → **Lägg till projekt** → döp det till t.ex. `koppotatis` (Google Analytics behövs inte).
2. **Build → Authentication → Kom igång → E-post/lösenord → Aktivera.**
3. **Authentication → Inställningar → Auktoriserade domäner** → lägg till `stekbring.github.io`.
4. **Build → Firestore Database → Skapa databas** → välj `eur3 (europe-west)` → starta i *produktionsläge*.
5. **Authentication → Users → Lägg till användare**: skapa ditt adminkonto med din e-post och ett starkt lösenord.
   Gör det innan reglerna publiceras, så att ingen annan hinner skapa ett konto med adressen.
   Tryck sedan på de tre prickarna vid kontot → **Återställ lösenord**, och välj lösenord via länken i mejlet. Då blir adressen bekräftad, vilket adminsidan kräver.
6. Öppna `firestore.rules`, byt `din@epost.se` mot samma adress, klistra in allt under **Firestore → Regler** (ersätt det som står där) och tryck **Publicera**.
7. **Projektinställningar (kugghjulet) → Allmänt → Dina appar → `</>` (webb)** → registrera appen → kopiera `firebaseConfig`.
8. I `js/config.js`: byt `firebase: null,` mot `firebase: { apiKey: '…', … },` (bara innehållet mellan klamrarna, inte `const firebaseConfig =`)
   och skriv samma e-post i `adminEmails`. Publicera det här sist, för då slutar demoläget gälla för alla.
9. Logga in på `/potatisadmin/`, öppna **Inställningar** och tryck **Spara inställningar** en gång, så hamnar priserna i databasen.

Fler admins: lägg till adressen både i `js/config.js` och i `firestore.rules`.

## Betalning

Första versionen är förberedd: kunden väljer **kort (standard), Swish automatiskt, autogiro eller faktura** och godkänner månadsbeloppet.
Swish automatiskt kräver avtalet *Swish Återkommande betalningar* hos er bank och en anslutning till Swish API (behöver en liten server/Cloud Function).

Själva dragningen sköts utanför sajten tills vidare – på adminsidan syns vem som ska betala vad (exportera CSV).
Riktig autogiro kräver ett avtal med banken/Bankgirot eller en tjänst som Billecta; kortdragningar kan kopplas via t.ex. Stripe
(kräver Firebase Blaze-planen och en Cloud Function).

### Kvitton och fakturor

Varje levererad order har ett **kvitto** (betald) eller en **faktura** (obetald) på `kvitto.html`. Kunden öppnar det från
leveranshistoriken på kontot, admin från orderkortet i Orderregistret. Det kan skrivas ut eller sparas som PDF (A4).
Säljaruppgifter, betalvillkor och Swish/konto fylls i under `seller` och `invoice` i `js/config.js`.
Kvittot räknas fram ur leveransen i kundens prenumeration, så samma regler gäller: bara kunden själv och admin kan läsa det.

## Påminnelser (mejl och SMS)

Kunden väljer mejl, SMS eller båda. På **Admin → Utkörning & rutt** finns *SMS-påminnelse* för varje runda: den öppnar
mobilens SMS-app med alla nummer och en färdig text, så du ser utkastet innan du skickar. *Kopiera SMS-nummer* finns som reserv.
Automatiska SMS kan kopplas på senare via t.ex. 46elks och en Cloudflare Worker.

Där finns också *Mejla påminnelse*. Den öppnar ett färdigt mejlutkast (BCC till alla
på rundan som vill ha påminnelse) i ditt mejlprogram, så du ser det innan du skickar.
Vill ni automatisera senare: Firebase-tillägget *Trigger Email* (kräver Blaze).

## Recensioner

* **Prenumerationen** (`recensioner.html`): kunden kan recensera när minst en leverans är markerad som *Levererad* och *Betald* på adminsidan.
  Recensionen visar förnamn, antal månader sedan första leveransen, 0–5 stjärnor och en valfri kommentar.
* **Recept**: alla med ett konto kan betygsätta ett recept. Receptboken kan sorteras på betyg, antal recensioner eller båda.
* Olämpliga recensioner tas bort under **Admin → Recensioner**.
* Reglerna i `firestore.rules` ser till att ingen kan recensera prenumerationen utan betald leverans.

## Samfrakt

* En kund skapar en **samfraktskod** på sitt potatiskonto och skickar koden eller länken till en granne.
  Grannen anger koden när prenumerationen startas, eller på sitt eget konto.
* Gruppen betalar den lägsta frakten bland de aktiva medlemmarna och delar den lika: 2 = halva var, 3 = en tredjedel var, och så vidare. Bor en i 0–2 mil (29 kr) och en i 2–5 mil (59 kr) betalar båda 15 kr. Pausade räknas inte.
* En ny granne måste bo inom radien från någon som redan är med. Radie och om den mäts på väg eller fågelvägen ställs in under **Admin → Inställningar → Samfrakt**.
* Den som säger upp sig lämnar gruppen. Resten fortsätter dela även om kedjan bryts.
* **Admin → Samfrakt** visar grupperna. Där kan du lägga till och ta bort kunder, skapa och lösa upp grupper, och kontrollera att alla bor inom radien.
* **Förslag**: när du öppnar adminsidan letar den efter kunder som bor inom radien från varandra och skapar ett förslag (går att stänga av under Inställningar). Du kan också para ihop kunder själv under **Admin → Samfrakt**.
  Båda svarar ja eller nej på sitt potatiskonto. Gruppen bildas när båda sagt ja. Först då ser de varandras förnamn och gata.
* Avståndet kontrolleras i kundens webbläsare. Reglerna gör att en kund bara kan ändra sig själv i en grupp, men inte kontrollera avståndet. Därför finns knappen *Kontrollera avstånd* i admin.

## Lager och gräns för nya kunder
Adminfliken **Lager**: lager i kg per sort, behov per månad från aktiva prenumerationer och hur länge lagret räcker till nästa skörd.
- **Registrera**: skörd/inleverans, köpt, svinn eller inventering (sätter lagret till det du räknat). Allt hamnar under Senaste händelser.
- **Leveranser** drar från lagret automatiskt. Valda sorter dras exakt, blandade sorter tas från det som blir över. Ångra i utkörningsläget lägger tillbaka.
- **Begränsning**: Efter lager (nytt eller mer går bara om lagret räcker till skörd, minus säkerhetsmarginalen), Egen gräns (max kg/mån, max antal kunder, max per sort) eller Ingen gräns.
- Gränsen kontrolleras när någon tecknar, ökar eller startar igen efter paus. Mindre mängd går alltid. Den som inte får plats kan ställa sig i **kölistan**, som syns i fliken Lager.
- Firestore: `stock/main` (lagret, alla får läsa), `stock/log`, `demand/{uid}` (kg och sorter per kund, utan namn) och `waitlist/{id}`. Kontrollen görs i kundens webbläsare, så den stoppar vanliga kunder men är ingen spärr i databasen. Publicera om `firestore.rules` när Firebase kopplas.

## Mejl

Sajten kan inte skicka mejl själv. Under **Admin → Samfrakt → Mejl att skicka** visas färdiga mejl (förslag om samfrakt och "Nu delar ni frakten") som du läser igenom.

* **Utan koppling**: tryck *Öppna utkast* så öppnas mejlet i din mejlapp.
* **Med koppling**: alla skickas från ditt Gmail med knappen *Skicka alla*. Följ stegen i `mejl/apps-script.gs` (Google Apps Script, gratis, ca 100 mejl per dag). Klistra sedan in adressen och mejlnyckeln under **Admin → Inställningar → Mejl**.

Helt automatiska mejl, utan att du öppnar adminsidan, kräver en server som körs av sig själv, till exempel Firebase Cloud Functions (kräver betalplanen Blaze, i praktiken gratis för så här små mängder).

## Ändra saker

* **Priser, fraktringar, lådor/pant, gram per potatis:** Admin → Inställningar.
* **Recept:** `js/recipes.js` – kopiera ett block och fyll i.
* **Kontaktuppgifter:** `contact` i `js/config.js`.
* **Utkörningsdatum:** Admin → Utkörning & rutt → *Nästa utkörning*. Kunderna ser datumet och kan hoppa över den månaden.

## Tjänster som används (gratis, ingen nyckel)

* Kartor: OpenStreetMap + Leaflet
* Adress → position: Nominatim (OpenStreetMap)
* Bästa rutt: OSRM (`router.project-osrm.org`). Om den inte svarar räknas rutten ut lokalt fågelvägen.
