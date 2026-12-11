# Olles Potatis – koppotatis

Potatis på prenumeration från Åseda. Sajten ligger på `stekbring.github.io/koppotatis/` och adminsidan separat på `stekbring.github.io/potatisadmin/`
(den använder koden och inställningarna här i `koppotatis/js/`).

| Sida | Vad den gör |
|---|---|
| `index.html` | Startsida: snabb priskalkylator (postnummer → frakt, mängd → pris), lådbytet, karta med fraktringar |
| `prenumerera.html` | Välj kg (minst 2,5), små/stora/ingen preferens, adress, var lådan står, påminnelse, betalsätt, konto |
| `kalkylator.html` | Potatiskalkylator: vuxna, tonåringar, barn, gånger per vecka, portionsstorlek, extra till chips/pommes |
| `recept.html` | Receptboken – spara recept till din egen receptbok |
| `konto.html` | Potatiskontot: ändra kg, hoppa över en månad, pausa, säg upp, statistik, egen receptbok |
| `../potatisadmin/` | **Egen mapp:** prenumeranter, utkörning med karta och bästa rutt (1–3 rundor), Google Maps-länkar, mejlpåminnelse, inställningar |

## Demoläge (nu)

Så länge `firebase: null` i `js/config.js` körs allt i **demoläge**: konton och prenumerationer sparas bara i webbläsaren.
Alla som är inloggade får öppna adminsidan. Under **Admin → Inställningar** finns knappen *Skapa 16 testkunder* för att testa rutter.

## Koppla på Firebase (gratisplanen räcker)

1. Gå till <https://console.firebase.google.com> → **Lägg till projekt** → döp det till t.ex. `koppotatis` (Google Analytics behövs inte).
2. **Build → Authentication → Kom igång → E-post/lösenord → Aktivera.**
3. **Authentication → Inställningar → Auktoriserade domäner** → lägg till `stekbring.github.io`.
4. **Build → Firestore Database → Skapa databas** → välj `eur3 (europe-west)` → starta i *produktionsläge*.
5. **Projektinställningar (kugghjulet) → Allmänt → Dina appar → `</>` (webb)** → registrera appen → kopiera `firebaseConfig`.
6. Klistra in den i `js/config.js` (`firebase: { ... }`) och skriv din e-post i `adminEmails`.
7. Gå till sajten och **skapa ditt adminkonto** under *Mitt potatiskonto* med samma e-post.
8. Öppna `firestore.rules`, byt `din@epost.se` mot din adress, klistra in allt under **Firestore → Regler** och tryck **Publicera**.
9. Gå till **Admin → Inställningar** och tryck **Spara inställningar** en gång, så hamnar priserna i databasen.

Fler admins: lägg till adressen både i `js/config.js` och i `firestore.rules`.

## Betalning

Första versionen är förberedd: kunden väljer **autogiro, kort eller faktura** och godkänner månadsbeloppet.
Själva dragningen sköts utanför sajten tills vidare – på adminsidan syns vem som ska betala vad (exportera CSV).
Riktig autogiro kräver ett avtal med banken/Bankgirot eller en tjänst som Billecta; kortdragningar kan kopplas via t.ex. Stripe
(kräver Firebase Blaze-planen och en Cloud Function).

## Mejlpåminnelser

På **Admin → Utkörning & rutt** finns *Mejla påminnelse* för varje runda. Den öppnar ett färdigt mejlutkast (BCC till alla
på rundan som vill ha påminnelse) i ditt mejlprogram, så du ser det innan du skickar.
Vill ni automatisera senare: Firebase-tillägget *Trigger Email* (kräver Blaze).

## Ändra saker

* **Priser, fraktringar, lådor/pant, gram per potatis:** Admin → Inställningar.
* **Recept:** `js/recipes.js` – kopiera ett block och fyll i.
* **Kontaktuppgifter:** `contact` i `js/config.js`.
* **Utkörningsdatum:** Admin → Utkörning & rutt → *Nästa utkörning*. Kunderna ser datumet och kan hoppa över den månaden.

## Tjänster som används (gratis, ingen nyckel)

* Kartor: OpenStreetMap + Leaflet
* Adress → position: Nominatim (OpenStreetMap)
* Bästa rutt: OSRM (`router.project-osrm.org`). Om den inte svarar räknas rutten ut lokalt fågelvägen.
