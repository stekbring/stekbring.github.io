// Olles lista – skickar e-post åt workern när priset sjunker på något du bevakar.
// Körs i ditt eget Google-konto, så mejlen kommer från din Gmail (max 100 mottagare per dag).
//
// 1. script.google.com → Nytt projekt → ta bort allt och klistra in den här filen → Spara.
// 2. Projektinställningar (kugghjulet) → Skriptegenskaper → Lägg till: SECRET = ett långt lösenord du hittar på.
// 3. Distribuera → Ny distribution → typ Webbapp. Kör som: Jag. Vem har åtkomst: Alla.
//    Godkänn behörigheterna och kopiera webbappens URL (slutar på /exec).
// 4. I workern (Settings → Variables and Secrets): MAIL_SCRIPT_URL = URL:en, MAIL_SCRIPT_SECRET = samma lösenord (som Secret).

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || d.secret !== secret) return out({ error: 'Fel lösenord – kolla SECRET i skriptet och MAIL_SCRIPT_SECRET i workern' });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.to || '')) return out({ error: 'Ogiltig e-postadress' });
    MailApp.sendEmail({ to: d.to, subject: String(d.subject || 'Olles lista').slice(0, 200), htmlBody: String(d.html || ''), body: String(d.text || ''), name: 'Olles lista' });
    return out({ ok: true, left: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return out({ error: String((err && err.message) || err) });
  }
}

function doGet() {
  return out({ ok: true, info: 'Olles lista – e-postskriptet är igång' });
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
