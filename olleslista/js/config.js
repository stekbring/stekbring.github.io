// ─────────────────────────────────────────────────────────────
//  Olles lista – inställningar
//  Fyll i det här efter guiden i README.md.
//  Så länge "firebase" är null körs appen i DEMOLÄGE: allt sparas
//  bara i webbläsaren och man kan testa allt utan konto.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  appName: 'Olles lista',

  // Klistra in från Firebase-konsolen:
  // Projektinställningar → Allmänt → Dina appar → Webbapp → "SDK setup and configuration" → Config
  firebase: null,
  /* Exempel:
  firebase: {
    apiKey: 'AIza...',
    authDomain: 'olles-lista.firebaseapp.com',
    projectId: 'olles-lista',
    storageBucket: 'olles-lista.appspot.com',
    messagingSenderId: '1234567890',
    appId: '1:1234567890:web:abc123',
  },
  */

  // Adressen till din Cloudflare Worker (utan / på slutet).
  // Behövs för: hämta produktinfo från länkar, korta delningslänkar med bild i SMS,
  // länkkontroll och GoWish-import.
  workerUrl: '', // t.ex. 'https://olles-lista.stekbring.workers.dev'

  // Vilka inloggningssätt som visas
  login: {
    google: true,
    apple: false,      // kräver Apple Developer-konto (99 USD/år) – se README
    emailPassword: true,
    emailLink: true,
  },
};
