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
    firebase: {
    apiKey: 'AIzaSyDNSv5NkUrXDFkH-Gynp5C_oiYkDs77xnc',
    authDomain: 'wishlist-5558c.firebaseapp.com',
    projectId: 'wishlist-5558c',
    storageBucket: 'wishlist-5558c.firebasestorage.app',
    messagingSenderId: '208851412844',
    appId: '1:208851412844:web:59de2950b620744b0d7549',
  },

  // Adressen till din Cloudflare Worker (utan / på slutet).
  // Behövs för: hämta produktinfo från länkar, korta delningslänkar med bild i SMS,
  // länkkontroll och GoWish-import.
  workerUrl: 'olleslista.oekbring.workers.dev', // t.ex. 'https://olles-lista.stekbring.workers.dev'

  // Vilka inloggningssätt som visas
  login: {
    google: true,
    apple: false,      // kräver Apple Developer-konto (99 USD/år) – se README
    emailPassword: true,
    emailLink: true,
  },
};
