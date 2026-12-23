// ─────────────────────────────────────────────────────────────
//  Olles Potatis – inställningar
//  Så länge "firebase" är null körs sajten i DEMOLÄGE: allt sparas
//  bara i webbläsaren och man kan testa allt utan riktiga konton.
//  Se README.md för hur du kopplar på Firebase.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  appName: 'Olles Potatis',

  // Klistra in från Firebase-konsolen:
  // Projektinställningar → Allmänt → Dina appar → Webbapp → Config
  // Exempel:
  // firebase: {
  //   apiKey: '...',
  //   authDomain: 'koppotatis.firebaseapp.com',
  //   projectId: 'koppotatis',
  //   storageBucket: 'koppotatis.firebasestorage.app',
  //   messagingSenderId: '...',
  //   appId: '...',
  // },
    firebase: {
    apiKey: "AIzaSyC1t1vIgSr1HtcpS-TBjBh9FPT91bNWkB4",
    authDomain: "koppotatis.firebaseapp.com",
    projectId: "koppotatis",
    storageBucket: "koppotatis.firebasestorage.app",
    messagingSenderId: "1059780962980",
    appId: "1:1059780962980:web:88ca4fef7d7f52db52d431",
    measurementId: "G-P7V0LRWYGK"
  },

  // E-postadresser som får öppna adminsidan.
  // Samma adresser måste stå i firestore.rules (funktionen isAdmin).
  adminEmails: ['oekbring@gmail.com', 'ocahlgren@gmail.com'],

  contact: {
    email: '[E-POST]',
    phone: '[TELEFON]',
    address: 'Åseda',
  },

  // Säljaren på kvitton och fakturor (e-post och telefon tas från contact ovan).
  // Tomt fält visas inte. Org.nr fylls i om det blir ett företag.
  seller: {
    name: 'Olles Potatis',
    person: 'Olle Ekbring',
    street: '[GATUADRESS]',
    postal: '[POSTNR] Åseda',
    orgNr: '',
  },

  // Fakturor: betalvillkor och vart betalningen ska. Tomt fält visas inte.
  invoice: {
    days: 14,                 // dagar till förfallodatum, räknat från leveransdagen
    swish: '[SWISHNUMMER]',
    bankgiro: '',
    account: '[BANK, CLEARINGNR OCH KONTONR]',
  },

  // Startvärden. När sajten väl körs ändras allt detta på adminsidan
  // (fliken Inställningar) och sparas i databasen.
  defaults: {
    // Gården: där rutten börjar och slutar.
    origin: { name: 'Åseda', lat: 57.1686, lng: 15.3429 },
    // Leveransmitten: fraktzonerna och avståndet för frakten räknas härifrån. Dras på kartan i admin.
    center: { name: 'Nottebäck', lat: 57.0992, lng: 15.1813 },
    pricePerKg: 20,          // kr per kg potatis
    minKg: 2.5,              // minsta mängd per månad
    maxKg: 60,               // högsta mängd man kan välja på sidan
    maxKm: 40,               // längsta avstånd vi kör (4 mil)
    // Hur avståndet räknas: 'bil' = körsträcka på väg (OSRM), 'fagel' = fågelvägen.
    // Svarar inte ruttjänsten används fågelvägen som reserv. Ändras på adminsidan.
    distanceMode: 'bil',
    // Fraktringar från leveransmitten. toKm = ringens yttre kant.
    rings: [
      { toKm: 15, price: 29 },
      { toKm: 25, price: 59 },
      { toKm: 40, price: 99 },
    ],
    // Samfrakt: grannar som går ihop delar på frakten (2 = halva var, 3 = en tredjedel …).
    // En ny granne måste bo inom radiusKm från någon som redan är med i gruppen.
    // mode: 'bil' = körsträcka på väg, 'fagel' = fågelvägen. Ändras på adminsidan.
    coShip: { on: true, radiusKm: 3, mode: 'bil', autoInvite: true },
    // Google Apps Script som skickar mejl från Olles Gmail (se README, Mejl). Tomt = mejlutkast.
    mailEndpoint: '',
    // Lådor. Engångskostnad första gången – sen byts tom mot full.
    boxes: [
      { id: 'liten', name: 'Liten låda', maxKg: 5, price: 99 },
      { id: 'mellan', name: 'Mellanlåda', maxKg: 12, price: 149 },
      { id: 'stor', name: 'Stor låda', maxKg: 25, price: 199 },
    ],
    // Ungefärlig vikt per potatis i gram, för "cirka antal potatisar".
    gramsPerPotato: { sma: 70, ingen: 130, stora: 230 },
    deliveryInfo: 'Leverans en gång i månaden. Påminnelse via mejl eller SMS dagen innan.',
    nextDelivery: '',        // datum för nästa utkörning (ÅÅÅÅ-MM-DD), sätts i admin
  },
};
