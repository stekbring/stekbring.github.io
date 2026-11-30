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
  workerUrl: 'https://olleslista.oekbring.workers.dev', // måste börja med https://

  // Delningslänkar (SMS, QR, PDF):
  //  'app'    = stekbring.github.io/olleslista/#/s/KOD – öppnas direkt, förhandsvisningen visar "Olles lista"
  //  'worker' = workers.dev/l/KOD – ett steg extra, men förhandsvisningen visar listans namn och omslag
  shareVia: 'app',

  // Skärmdumpar av kundvagnar:
  //  'ocr' = gratis textigenkänning i webbläsaren (du rättar det som blir fel)
  //  'ai'  = AI:n i workern läser bilden (sätt AI_PROVIDER och AI_API_KEY i Cloudflare, se README) – textigenkänning som reserv
  cartReader: 'ocr',

  // Vilka inloggningssätt som visas
  login: {
    google: true,
    apple: false,      // kräver Apple Developer-konto (99 USD/år) – se README
    emailPassword: true,
    emailLink: true,
  },
};
