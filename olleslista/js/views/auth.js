// Inloggning: Google, Apple, e-post/användarnamn + lösenord, e-postlänk. I demoläget: välj demo-användare.
import * as api from '../api.js';
import { $, $$, esc, icon, google, apple, openSheet, toast, errorToast, promptBox } from '../ui.js';

export function waitForUser(ms = 8000) {
  return new Promise((resolve) => {
    if (api.user) return resolve(api.user);
    const off = api.on('user', (u) => { if (u) { off(); resolve(u); } });
    setTimeout(() => { off(); resolve(api.user); }, ms);
  });
}

export function requireLogin(reason) {
  if (api.isReal()) return Promise.resolve(true);
  return loginSheet({ reason });
}

export function loginSheet({ reason = '', startTab = 'in' } = {}) {
  return new Promise((resolve) => {
    let ok = false;
    const a = api.getAuth();
    const L = api.cfg.login || {};
    const demo = api.isDemo();
    const html = demo ? demoHtml(reason) : `
      ${reason ? `<p class="muted" style="margin-top:0">${esc(reason)}</p>` : ''}
      <div class="login-opts">
        ${L.google ? `<button class="btn" data-g>${google} Fortsätt med Google</button>` : ''}
        ${L.apple ? `<button class="btn primary" data-a>${apple} Fortsätt med Apple</button>` : ''}
      </div>
      ${L.google || L.apple ? '<div class="or">eller</div>' : ''}
      ${L.emailPassword ? `
      <div class="seg" role="tablist" style="margin-bottom:12px">
        <button type="button" data-tab="in" aria-pressed="${startTab === 'in'}">Logga in</button>
        <button type="button" data-tab="up" aria-pressed="${startTab === 'up'}">Skapa konto</button>
      </div>
      <form class="stack" data-form="in" ${startTab === 'up' ? 'hidden' : ''}>
        <label class="field"><span>E-post eller användarnamn</span><input class="input" name="id" autocomplete="username" required></label>
        <label class="field"><span>Lösenord</span><input class="input" name="pw" type="password" autocomplete="current-password" required></label>
        <button class="btn primary block">Logga in</button>
        <button type="button" class="btn link small" data-forgot>Glömt lösenordet?</button>
      </form>
      <form class="stack" data-form="up" ${startTab === 'in' ? 'hidden' : ''}>
        <label class="field"><span>Namn</span><input class="input" name="name" autocomplete="name" required></label>
        <label class="field"><span>Användarnamn (valfritt – kan användas vid inloggning)</span><input class="input" name="username" autocomplete="off" placeholder="t.ex. olle"></label>
        <label class="field"><span>E-post</span><input class="input" name="email" type="email" autocomplete="email" required></label>
        <label class="field"><span>Lösenord (minst 6 tecken)</span><input class="input" name="pw" type="password" autocomplete="new-password" minlength="6" required></label>
        <button class="btn primary block">Skapa konto</button>
      </form>` : ''}
      ${L.emailLink ? `
      <div class="or">eller utan lösenord</div>
      <form class="stack" data-form="link">
        <div class="input-group"><input name="email" type="email" placeholder="Din e-post" required aria-label="E-post för inloggningslänk"><button class="btn sm primary">Skicka länk</button></div>
        <p class="tiny muted" style="margin:0">Du får ett mejl med en länk som loggar in dig. På iPhone öppnas länken i Safari, inte i hemskärmsappen – där är Google eller lösenord smidigast.</p>
      </form>` : ''}`;

    openSheet({
      title: 'Logga in',
      html,
      onMount(el, close) {
        const done = async () => { ok = true; await waitForUser(); close(); };
        const run = (fn) => async (e) => {
          e?.preventDefault?.();
          const btn = e?.submitter || e?.currentTarget; if (btn) btn.disabled = true;
          try { await fn(e); } catch (err) { errorToast(err); } finally { if (btn) btn.disabled = false; }
        };
        if (demo) {
          $$('[data-demo]', el).forEach((b) => (b.onclick = run(async () => {
            const name = b.dataset.demo; ok = true;
            const u = a.listUsers().find((x) => x.displayName === name && !x.isAnonymous);
            if (u) a.switchTo(u.uid); else a.newDemoUser(name);
            await done();
          })));
          $('[data-newdemo]', el)?.addEventListener('click', run(async () => {
            const name = await promptBox({ title: 'Ny demo-användare', label: 'Namn', ok: 'Skapa' });
            if (!name) return; ok = true; a.newDemoUser(name); await done();
          }));
          return;
        }
        const prov = (fn) => run(async () => { ok = true; try { await fn(); } catch (err) { ok = false; throw err; } await done(); });
        $('[data-g]', el)?.addEventListener('click', prov(() => a.google()));
        $('[data-a]', el)?.addEventListener('click', prov(() => a.apple()));
        $$('[data-tab]', el).forEach((t) => (t.onclick = () => {
          $$('[data-tab]', el).forEach((x) => x.setAttribute('aria-pressed', x === t));
          $('[data-form="in"]', el).hidden = t.dataset.tab !== 'in';
          $('[data-form="up"]', el).hidden = t.dataset.tab !== 'up';
        }));
        $('[data-form="in"]', el)?.addEventListener('submit', run(async (e) => {
          const f = new FormData(e.target);
          let id = f.get('id').trim();
          if (!id.includes('@')) { const em = await api.emailForUsername(id); if (!em) throw new Error('Hittade inget konto med det användarnamnet.'); id = em; }
          ok = true;
          try { await a.emailPassword(id, f.get('pw')); } catch (err) { ok = false; throw err; }
          await done();
        }));
        $('[data-form="up"]', el)?.addEventListener('submit', run(async (e) => {
          const f = new FormData(e.target);
          const username = api.normUsername(f.get('username'));
          if (username) {
            if (!/^[a-z0-9._-]{3,20}$/.test(username)) throw new Error('Användarnamnet får ha 3–20 tecken: a–z, 0–9, punkt, bindestreck eller understreck.');
            if (await api.emailForUsername(username)) throw new Error('Användarnamnet är upptaget.');
          }
          await a.signUp(f.get('email').trim(), f.get('pw'), f.get('name').trim());
          ok = true;
          await waitForUser();
          await api.updateMe({ name: f.get('name').trim() });
          if (username) await api.setUsername(username).catch(errorToast);
          ok = true; close();
          toast('Välkommen till Olles lista!');
        }));
        $('[data-forgot]', el)?.addEventListener('click', run(async () => {
          const email = await promptBox({ title: 'Återställ lösenord', label: 'Din e-post', type: 'email', ok: 'Skicka' });
          if (!email) return;
          await a.resetPassword(email); toast('Kolla din mejl för en återställningslänk.');
        }));
        $('[data-form="link"]', el)?.addEventListener('submit', run(async (e) => {
          const email = new FormData(e.target).get('email').trim();
          await a.sendEmailLink(email);
          toast('Länken är skickad till ' + email);
          close();
        }));
      },
      onClose() { resolve(ok); },
    });
  });
}

function demoHtml(reason) {
  const users = api.getAuth().listUsers().filter((u) => !u.isAnonymous);
  return `${reason ? `<p class="muted" style="margin-top:0">${esc(reason)}</p>` : ''}
    <p class="muted" style="margin-top:0">Demoläge – välj vem du vill vara. Logga in som någon annan för att se hur listan ser ut för dina vänner (och testa att reservera).</p>
    <div class="login-opts">
      ${users.map((u) => `<button class="btn" data-demo="${esc(u.displayName)}">${icon('user')} ${esc(u.displayName)}</button>`).join('')}
      <button class="btn ghost" data-newdemo>${icon('plus')} Ny demo-användare</button>
    </div>`;
}

export async function handleEmailLinkReturn() {
  try {
    const a = api.getAuth();
    const done = await a.completeEmailLink(() => promptBox({ title: 'Bekräfta e-post', label: 'Vilken e-post skickade du länken till?', type: 'email' }));
    if (done) toast('Du är inloggad!');
  } catch (e) { errorToast(e); }
}
