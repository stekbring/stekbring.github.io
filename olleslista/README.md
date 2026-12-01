# Olles lista

En egen önskelista utan reklam: lägg in saker via länk (färg och storlek läses av), skärmdump eller för hand, dela en kort länk med bild i SMS, låt andra reservera utan att du ser vad, följ andras listor och profiler, Secret Santa och mycket mer. Fungerar som app på iPhone och Android.

Appen fungerar direkt i **demoläge** (allt sparas bara i webbläsaren). För riktig användning kopplar du på Firebase (inloggning + databas, gratis) och en Cloudflare Worker (läsa produktlänkar + snygga delningslänkar, gratis).

Det tar ungefär 20 minuter. Gör stegen i ordning.

---

## 1. Lägg upp appen på GitHub Pages

Appen ligger på **https://stekbring.github.io/olleslista/** och startar i demoläge tills du gjort steg 2 och 3.
Vill du lägga upp den själv någon gång: dra in *innehållet* i mappen (alltså `index.html`, `css`, `js`, `icons` osv.) i repot och se till att GitHub Pages är påslaget under **Settings → Pages**.

## 2. Firebase – inloggning och databas

1. Gå till **console.firebase.google.com** → *Skapa projekt* → döp det till `olles-lista` (Google Analytics behövs inte).
2. **Authentication** → *Kom igång* → fliken **Sign-in method** och slå på:
   - **Google**
   - **E-post/lösenord** – slå även på *E-postlänk (inloggning utan lösenord)* i samma ruta
   - **Anonym** (behövs för att vänner ska kunna reservera med bara sitt namn)
3. **Authentication → Settings → Authorized domains** → *Add domain* → `stekbring.github.io`
4. **Firestore Database** → *Skapa databas* → plats **eur3 (europe-west)** → *produktionsläge*.
5. Firestore → fliken **Regler** → ersätt allt med innehållet i `firebase/firestore.rules` → **Publicera**.
6. Kugghjulet → **Projektinställningar** → *Dina appar* → webbikonen `</>` → döp appen till *Olles lista* (Firebase Hosting behövs inte) → du får en `firebaseConfig`.
7. Öppna `js/config.js` och klistra in värdena vid `firebase:` (se exemplet i filen). Ladda upp den nya `config.js` till GitHub.

`apiKey` i Firebase är inte hemlig – det är reglerna i steg 5 som skyddar datan. Begränsa inte nyckeln till bara github.io, för då kan Workern inte läsa listorna.

**Apple-inloggning** kräver ett Apple Developer-konto (99 USD/år). Har du det: slå på Apple i Firebase, följ deras guide för *Services ID* och sätt `apple: true` i `js/config.js`.

## 3. Cloudflare Worker – produktlänkar och delningslänkar med bild

1. Skapa ett gratis konto på **dash.cloudflare.com**.
2. **Workers & Pages** → *Create* → *Create Worker* → döp den till `olles-lista` → *Deploy*.
3. *Edit code* → ta bort allt och klistra in hela `worker/worker.js`.
4. Fyll i överst i filen:
   ```js
   FIREBASE_PROJECT_ID: 'olles-lista',        // projectId från config.js
   FIREBASE_API_KEY: 'AIza…',                 // apiKey från config.js
   APP_URL: 'https://stekbring.github.io/olleslista/',
   ```
   → **Deploy**.
5. Workern får en adress som `https://olles-lista.DITTNAMN.workers.dev`. Skriv in den i `js/config.js` som `workerUrl` och ladda upp filen igen.
6. Testa: öppna `https://olles-lista.DITTNAMN.workers.dev/api/fetch?url=` följt av en produktlänk. Du ska få tillbaka namn, pris och varianter.

Gratisnivån räcker gott (100 000 anrop per dag).

### Prisbevakning för inköpslistor (worker-version 6)

Workern kollar varje timme de fem bevakade varor som väntat längst, och skickar en notis när priset sjunker. Med upp till 15 bevakade varor kollas alltså var och en ungefär var tredje timme. Allt ryms i Cloudflares gratisnivå: körningen räknas som ett anrop i timmen, och KV-lagringen används för ett par hundra skrivningar per dag av 1 000 gratis.

1. **Storage & Databases → KV** → *Create* → döp den till `olleslista-pris`.
2. Workern → **Settings → Bindings** → *Add* → *KV namespace*. Variabelnamn: `PRICE_KV`, välj `olleslista-pris`.
3. Workern → **Settings → Trigger Events** → *Add* → *Cron Triggers* → `17 * * * *` (varje timme).
4. Klistra in den nya `worker/worker.js` → **Deploy**. `/api/version` ska nu svara `"v":6` och `"watch":true`.

Notiskanaler (välj en eller flera under **Inställningar → Prisbevakning** i appen):

- **Appnotiser:** inget att ställa in i Cloudflare. På Android fungerar det direkt i Chrome. På iPhone måste sidan först läggas till på hemskärmen från Safari, och slås på inifrån hemskärmsappen.
- **Pushover:** skapa en app på pushover.net (*Your Applications → Create*) och kopiera dess API-token. Den kan antingen skrivas in i appen, eller läggas in som Secret `PUSHOVER_TOKEN` i workern. Din *User key* står på startsidan på pushover.net. Pushover kostar en engångssumma efter 30 dagars provperiod.
- **E-post:** skickas från din egen Gmail via ett Google Apps Script. Följ stegen överst i `worker/mail-script.gs`, och lägg sedan in `MAIL_SCRIPT_URL` (webbappens adress) och `MAIL_SCRIPT_SECRET` (samma lösenord som i skriptet, som *Secret*) i workern. Gmail tillåter 100 mottagare per dag.

**Kortare länk senare:** lägg en egen domän på Cloudflare och koppla den till Workern under *Settings → Domains & Routes*. Byt sedan `workerUrl` i `js/config.js`. Då blir länkarna t.ex. `lista.dindoman.se/l/K7PQ2MX`.

## 4. Appen på telefonen

- **iPhone:** öppna appen i Safari → Dela → *Lägg till på hemskärmen*.
- **Android:** Chrome → ⋮ → *Installera app*. Då kan du dela produktlänkar från andra appar direkt till Olles lista.
- I appen under **Profil → Appen på hemskärmen och genvägar** finns en guide för en iPhone-genväg så att du kan spara saker direkt från Safari, och en bokmärkesknapp för datorn.

---

## Bra att veta

- **Länkläsning:** fungerar bra hos butiker som lägger ut produktdata på sidan (många svenska butiker, alla Shopify-butiker). Om butiken blockerar Workern provar appen Microlink (gratis, ca 25 sidor per dag). Fungerar inget av det sparas länken och du fyller i resten.
- **+ Önska-knappen** (datorn) och **iPhone-genvägen** läser namn, bild och pris direkt på sidan i din egen webbläsare, så de fungerar även hos butiker som blockerar länkläsning. Instruktioner finns i appen under Profil → Appen på hemskärmen och genvägar.
- **Klistra in bilder:** kopiera en bild på en webbsida och tryck *Klistra in* (eller Ctrl+V / ⌘V) i rutan för ny önskning, eller dra in bilden. Bilden sparas som en egen kopia.
- **GoWish-import:** GoWish stoppar anrop från servrar, så en länk till en hel lista kan inte läsas. Gör så här i stället: kopiera hela listsidan på gowish.com (Ctrl+A, Ctrl+C) och klistra in den i appen, eller klicka på bokmärket **+ Önska** på listan (iPhone: genvägen). En länk till en enskild önskning på GoWish fungerar som en vanlig produktlänk (kräver worker-version 3).
- **Amazon-önskelistor:** klistra in listans länk (Dela → Kopiera länk) i rutan för ny önskning. Välj sedan **Separata önskningar** (varje produkt med sin Amazon-länk) eller **En samlad önskning** (en önskning med kollage och totalpris som leder till hela listan). Kräver worker-version 4. Går det inte: kopiera hela listsidan (Ctrl+A, Ctrl+C) och klistra in den.
- **Kundvagnar och egna paket:** under *Importera → Kundvagn (CSV eller skärmdump)* kan du lägga in en CSV-fil (t.ex. Electrokits export från kassan) eller en skärmdump av en kundvagn. Under *Flera länkar* klistrar du in egna länkar. Välj sedan **Separata önskningar** eller **En samlad önskning** (kollage, totalpris och varje vara med egen länk). En Electrokit-samling får knappen *Lägg allt i kundvagnen*: beställningen kopieras och Electrokits snabbbeställning öppnas, där du klistrar in den.
- **Skärmdumpar** läses gratis med textigenkänning i webbläsaren, och du rättar det som blir fel. Vill du låta en AI läsa dem: lägg in variablerna `AI_PROVIDER` (`anthropic` eller `openai`) och `AI_API_KEY` (som *Secret*) under workerns *Settings → Variables and Secrets*, eventuellt `AI_MODEL`, och sätt `cartReader: 'ai'` i `js/config.js`. Kräver worker-version 5.
- **`workerUrl` i `js/config.js`** måste börja med `https://`.
- **Färg och storlek:** läses från länken (t.ex. `?variant=`, `?color=`, eller sidor där varje färg har en egen adress). Om sidan inte visar vilken variant du valt får du välja i en lista med de varianter som finns.
- **Notiser:** följare får notiser i appen (siffran på Följer-ikonen och en ruta när appen är öppen). Pushnotiser till en låst telefon kräver en extra server och ingår inte än.
- **E-postlänk på iPhone:** länken öppnas i Safari, som har en annan inloggning än hemskärmsappen. Använd Google eller lösenord i hemskärmsappen.
- **Bilder** (omslag, skärmdumpar, profilbilder) komprimeras och sparas direkt i Firestore, så du behöver inte Firebase Storage (som kräver betalplanen).
- **Användarnamn:** för att kunna logga in med användarnamn sparas kopplingen användarnamn → e-post i databasen. Den som känner till ditt användarnamn kan alltså i teorin se din e-post.
- **Secret Santa:** dragningen görs i appen hos den som skapade gruppen. Appen visar aldrig vem som drog vem, men den personen skulle tekniskt kunna gräva fram det i databasen.
- **Överraskningsläget** skyddas av databasreglerna, inte bara av appen: ägaren kan inte läsa reservationerna på sin egen lista (utom listor gjorda åt någon annan, eller efter avslöjandedatumet).

## Filerna

```
index.html, manifest.webmanifest, sw.js   appens skal (PWA)
css/app.css                               utseendet (Galleri-stilen, ljust/mörkt)
js/config.js                              ← dina inställningar
js/app.js                                 start, meny, router
js/api.js                                 all logik mot databasen
js/views/                                 skärmarna
js/share.js                               dela: QR, bild, PDF, utskrift
js/adapters/                              demoläge och Firebase
js/vendor/                                Firebase, QR, PDF och dra-och-släpp (inbakade)
worker/worker.js                          Cloudflare Worker
firebase/firestore.rules                  säkerhetsregler
icons/, img/                              ikoner och delningsbild
```

När du ändrar något laddar du bara upp filen igen – appen hämtar den nya versionen nästa gång den öppnas.
