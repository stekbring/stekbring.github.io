/**
 * Olles Potatis – skickar mejl från ditt Gmail.
 * Adminsidan skickar hit en lista med mejl, och skriptet skickar dem.
 *
 * Så här kopplar du in det (ca 5 minuter):
 * 1. Gå till https://script.google.com, logga in med Gmail-kontot mejlen ska komma från.
 * 2. Nytt projekt. Klistra in hela den här filen i Code.gs och spara.
 * 3. Projektinställningar (kugghjulet) → Skriptegenskaper → Lägg till:
 *      Egenskap: KEY   Värde: ett långt hemligt lösenord som du hittar på
 * 4. Distribuera → Ny distribution → Typ: Webbapp
 *      Kör som: Jag   Vem har åtkomst: Alla
 *    Godkänn behörigheterna (skicka mejl som du).
 * 5. Kopiera webbappens adress (slutar på /exec).
 * 6. Adminsidan → Inställningar → Mejl: klistra in adressen och samma hemliga lösenord. Spara.
 *
 * Gmail tillåter ca 100 mejl per dag med ett vanligt konto.
 */
function doPost(e) {
  var out = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };
  try {
    var d = JSON.parse(e.postData.contents);
    var key = PropertiesService.getScriptProperties().getProperty('KEY');
    if (!key || d.key !== key) return out({ ok: false, error: 'Fel mejlnyckel' });
    var mails = (d.mails || []).slice(0, 50);
    var sent = 0;
    mails.forEach(function (m) {
      if (!m.to || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m.to)) return;
      MailApp.sendEmail({ to: m.to, subject: String(m.subject || '').slice(0, 200), body: String(m.body || ''), name: 'Olles Potatis' });
      sent++;
    });
    return out({ ok: true, sent: sent, left: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  }
}
