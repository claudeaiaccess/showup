import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://vxnugwushtcuyqgxxqis.supabase.co';
const SUPABASE_KEY = 'sb_publishable_jgZ5VbpaUzOpASJ2BmQejw_Wpqb2zCV'; // publishable: safe in the browser
// Sign-in is handled by Clerk; Supabase accepts Clerk's session token (third-party auth).
const Clerk = () => window.Clerk;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  accessToken: async () => (await Clerk()?.session?.getToken()) ?? null,
});
const CLERK_LOOK = {
  variables: { colorPrimary: '#16181D', colorText: '#16181D', colorBackground: '#FFFFFF', fontFamily: 'Inter, system-ui, sans-serif', borderRadius: '12px' },
  elements: { cardBox: { boxShadow: 'none', border: '1px solid #E4E2DC', width: '100%' }, rootBox: { width: '100%' } },
};

const app = document.getElementById('app');
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const HEADS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const localDate = (tz = TZ, d = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const addDays = (day, n) => { const t = new Date(day + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const dow = (day) => (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7; // Monday = 0
const pretty = (day, opts) => new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
const initial = (name) => esc((name || '?').trim().charAt(0).toUpperCase());
const safeTz = (tz) => { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return 'UTC'; } };

const ICON = {
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg>',
  x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  flame: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#F2A65A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1.5 2 2 3 2-1-2-1-4 0-7z"/></svg>',
  alert: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0;margin-top:1px"><circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/></svg>',
  send: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12l16-8-6 16-3-6-7-2z"/></svg>',
  link: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  today: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>',
  cal: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  people: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="9" r="3.5"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="17" cy="8" r="2.5"/><path d="M16 14c3 0 5 1.6 5 4"/></svg>',
  chevron: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
};

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
}

// ---------- habit math ----------
// done: Set of 'YYYY-MM-DD' for one habit. start: first day the habit counts.
function dayState(day, today, start, done, missed = new Set(), weekly = false) {
  if (done.has(day)) return 'done';
  if (missed.has(day)) return 'miss';
  if (day > today) return 'future';
  if (day === today) return 'today';
  if (day < start || weekly) return 'before'; // weekly habits have rest days
  return 'miss';
}
const isWeekly = (h) => h && h.per_week != null;
function weekCount(done, today) {
  const mon = addDays(today, -dow(today));
  let n = 0; for (let d = mon; d <= today; d = addDays(d, 1)) if (done.has(d)) n++;
  return n;
}
function weeksOnTarget(done, today, perWeek, start) {
  let hit = 0, total = 0;
  for (let i = 1; i <= 8; i++) {
    const mon = addDays(today, -dow(today) - 7 * i);
    if (addDays(mon, 6) < start) break;
    total++;
    let n = 0; for (let k = 0; k < 7; k++) if (done.has(addDays(mon, k))) n++;
    if (n >= perWeek) hit++;
  }
  return { hit, total };
}
const freqLabel = (h) => isWeekly(h) ? `${h.per_week}× a week` : 'Daily';
const LOGO = '<svg width="32" height="32" viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="112" fill="#16181D"/><path d="M150 266l70 70 142-160" fill="none" stroke="#3FB58A" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function streakOf(done, today) {
  let d = done.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (done.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
function bestStreak(done) {
  const days = [...done].sort();
  let best = 0, run = 0, prev = null;
  for (const d of days) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}
function monthRate(done, today, start) {
  const first = today.slice(0, 8) + '01';
  let total = 0, hit = 0;
  for (let d = first < start ? start : first; d <= today; d = addDays(d, 1)) {
    if (d === today && !done.has(d)) continue; // today isn't over yet
    total++; if (done.has(d)) hit++;
  }
  return total ? Math.round((hit / total) * 100) : null;
}

// ---------- state ----------
const S = { sheet: null, session: null, me: null, habits: [], checks: new Map(), misses: new Map(), watchers: [], watching: [], nudges: [], friend: null, friendHabit: null, calMonth: null, historyHabit: null };

const doneSet = (habitId) => S.checks.get(habitId) ?? new Set();
const missSet = (habitId) => S.misses.get(habitId) ?? new Set();
function splitChecks(rows) {
  const done = new Map(), missed = new Map();
  for (const c of rows) {
    const m = c.status === 'missed' ? missed : done;
    if (!m.has(c.habit_id)) m.set(c.habit_id, new Set());
    m.get(c.habit_id).add(c.day);
  }
  return { done, missed };
}

async function loadMine() {
  const uid = S.session.user.id;
  if (S.profileFor !== uid) {
    const { error } = await sb.rpc('ensure_profile', { p_name: Clerk().user?.firstName ?? '', p_tz: TZ });
    if (error) throw error;
    S.profileFor = uid;
  }
  const since = addDays(localDate(), -400);
  const [me, habits, checks, watchers, watching, nudges] = await Promise.all([
    sb.from('profiles').select('*').eq('id', uid).single(),
    sb.from('habits').select('*').eq('user_id', uid).eq('archived', false).order('created_at'),
    sb.from('checkins').select('habit_id, day, status').eq('user_id', uid).gte('day', since).limit(5000),
    sb.from('partnerships').select('id, partner_email, partner_id, alerts_enabled, alert_hour, partner:profiles!partnerships_partner_id_fkey(display_name)').eq('owner_id', uid).order('created_at'),
    sb.from('partnerships').select('id, owner_id, owner:profiles!partnerships_owner_id_fkey(display_name, timezone)').eq('partner_id', uid),
    sb.from('nudges').select('id, created_at, from:profiles!nudges_from_id_fkey(display_name)').eq('to_id', uid).eq('seen', false).order('created_at', { ascending: false }),
  ]);
  for (const r of [me, habits, checks, watchers, watching, nudges]) if (r.error) throw r.error;
  S.me = me.data;
  S.habits = habits.data;
  ({ done: S.checks, missed: S.misses } = splitChecks(checks.data));
  S.watchers = watchers.data;
  S.watching = watching.data;
  S.nudges = nudges.data;
  if (S.me.timezone !== TZ) { await sb.from('profiles').update({ timezone: TZ }).eq('id', uid); S.me.timezone = TZ; }
}

async function loadFriend(ownerId) {
  const link = S.watching.find((w) => w.owner_id === ownerId);
  if (!link) return null;
  const tz = safeTz(link.owner?.timezone || 'UTC');
  const since = addDays(localDate(tz), -400);
  const [habits, checks] = await Promise.all([
    sb.from('habits').select('id, name, created_at, per_week').eq('user_id', ownerId).order('created_at'),
    sb.from('checkins').select('habit_id, day, status').eq('user_id', ownerId).gte('day', since).limit(5000),
  ]);
  if (habits.error) throw habits.error;
  if (checks.error) throw checks.error;
  const { done, missed } = splitChecks(checks.data);
  return { id: ownerId, name: link.owner?.display_name || 'Friend', tz, habits: habits.data, checks: done, misses: missed };
}

// ---------- rendering ----------
function nav(active) {
  const tab = (href, key, icon, label) => `<a href="${href}" class="${active === key ? 'on' : ''}" ${active === key ? 'aria-current="page"' : ''}>${icon}${label}</a>`;
  return `<nav class="tabs" aria-label="Main"><div class="in">${tab('#/today', 'today', ICON.today, 'Today')}${tab('#/history', 'history', ICON.cal, 'History')}${tab('#/friends', 'friends', ICON.people, 'Friends')}</div></nav>`;
}

function calendar({ title, label, month, today, start, done, missed, navigable, weekly = false }) {
  const first = month + '-01';
  const lastDay = addDays(addDays(first, 32).slice(0, 8) + '01', -1);
  let cells = '';
  for (let i = 0; i < dow(first); i++) cells += '<div></div>';
  for (let d = first; d <= lastDay; d = addDays(d, 1)) {
    const st = dayState(d, today, start, done, missed, weekly);
    cells += `<div class="day ${st}" aria-label="${pretty(d, { month: 'short', day: 'numeric' })}: ${st === 'miss' ? 'missed' : st}">${Number(d.slice(8))}</div>`;
  }
  const prev = addDays(first, -1).slice(0, 7);
  const next = addDays(lastDay, 1).slice(0, 7);
  return `<section class="cal" aria-label="${esc(title)}">
    <div class="between" style="align-items:center">
      ${navigable ? `<button class="iconbtn" data-act="cal" data-month="${prev}" aria-label="Previous month" style="transform:scaleX(-1)">${ICON.chevron}</button>` : ''}
      <h2 class="grow" style="font-size:16px">${esc(title)}</h2>
      <span class="small muted">${esc(label)}</span>
      ${navigable && next <= today.slice(0, 7) ? `<button class="iconbtn" data-act="cal" data-month="${next}" aria-label="Next month">${ICON.chevron}</button>` : ''}
    </div>
    <div class="calgrid">${HEADS.map((h) => `<div class="hd" aria-hidden="true">${h}</div>`).join('')}${cells}</div>
    <div class="legend"><span><i class="sw" style="background:var(--done)"></i>Done</span><span><i class="sw" style="border:2px solid var(--miss);background:var(--miss-bg)"></i>Missed</span><span><i class="sw" style="border:2px dashed var(--ink)"></i>Today</span></div>
  </section>`;
}

function stats(done, today, start, h) {
  if (isWeekly(h)) {
    const w = weeksOnTarget(done, today, h.per_week, start);
    const month = [...done].filter((d) => d.slice(0, 7) === today.slice(0, 7)).length;
    return `<div class="stats">
    <div class="stat"><b>${weekCount(done, today)}/${h.per_week}</b><span>This week</span></div>
    <div class="stat"><b>${w.total ? `${w.hit}/${w.total}` : '–'}</b><span>Weeks on target</span></div>
    <div class="stat"><b>${month}</b><span>Days this month</span></div>
  </div>`;
  }
  const rate = monthRate(done, today, start);
  return `<div class="stats">
    <div class="stat"><b>${streakOf(done, today)}</b><span>Current streak</span></div>
    <div class="stat"><b>${bestStreak(done)}</b><span>Best streak</span></div>
    <div class="stat"><b>${rate === null ? '–' : rate + '%'}</b><span>This month</span></div>
  </div>`;
}

const habitStart = (h, tz = TZ) => localDate(tz, new Date(h.created_at));

const GOOGLE_ICON = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
// Sign-in screen from the design, driven by Clerk's API (email code or Google).
const AUTH = { step: 'email', email: '', attempt: null, kind: null, error: '', busy: false };
const clerkError = (e) => e?.errors?.[0]?.longMessage || e?.errors?.[0]?.message || e?.message || 'Something went wrong. Try again.';
function unmountClerk() {}
function renderAuth(mode = 'in') {
  const up = mode === 'up';
  const codeStep = AUTH.step === 'code';
  app.innerHTML = `<main class="page noNav auth">
    <a href="#/" class="iconbtn" aria-label="Back to home" style="position:absolute;top:16px;left:12px">${ICON.back}</a>
    <div class="grow"></div>
    <div class="stack" style="gap:10px;align-items:center;text-align:center"><span style="transform:scale(1.75);margin-bottom:14px">${LOGO}</span>
      <h1>${codeStep ? 'Check your email' : up ? 'Create your account' : 'Showup'}</h1>
      <p class="muted" style="margin:0;line-height:1.45">${codeStep ? `We sent a 6-digit code to <strong style="color:var(--ink)">${esc(AUTH.email)}</strong>.` : 'Build streaks with a friend keeping you honest.'}</p></div>
    <div class="grow"></div>
    ${codeStep ? `
    <form id="codeForm" class="stack" style="gap:14px">
      <label class="field">Sign-in code<input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" required placeholder="123456" style="letter-spacing:6px;font-size:20px;text-align:center"></label>
      ${AUTH.error ? `<p class="err" role="alert" style="margin:0">${esc(AUTH.error)}</p>` : ''}
      <button class="btn primary" type="submit" ${AUTH.busy ? 'disabled' : ''}>${AUTH.busy ? 'Checking…' : 'Continue'}</button>
      <button class="btn text" type="button" data-act="authBack" style="align-self:center;color:var(--soft)">Use a different email</button>
    </form>` : `
    <button class="btn google" data-act="google" ${AUTH.busy ? 'disabled' : ''}>${GOOGLE_ICON}Continue with Google</button>
    <div class="row small muted" style="gap:10px" aria-hidden="true"><span style="flex:1;height:1px;background:var(--line)"></span>or<span style="flex:1;height:1px;background:var(--line)"></span></div>
    <form id="emailForm" class="stack" style="gap:14px">
      <label class="field">Email<input name="email" type="email" autocomplete="email" required placeholder="you@example.com" value="${esc(AUTH.email)}"></label>
      ${AUTH.error ? `<p class="err" role="alert" style="margin:0">${esc(AUTH.error)}</p>` : ''}
      <button class="btn primary" type="submit" ${AUTH.busy ? 'disabled' : ''}>${AUTH.busy ? 'Sending…' : 'Email me a sign-in code'}</button>
    </form>`}
    <p class="small muted" style="margin:0;text-align:center">${up ? 'Already have an account? <a href="#/login">Log in</a>' : 'New here? Signing in creates your account.'}</p>
  </main>`;
  const busy = (on) => { AUTH.busy = on; };
  document.getElementById('emailForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    AUTH.email = String(new FormData(e.target).get('email')).trim().toLowerCase();
    AUTH.error = ''; busy(true); renderAuth(mode);
    const c = Clerk().client;
    try {
      const si = await c.signIn.create({ identifier: AUTH.email });
      const factor = si.supportedFirstFactors?.find((f) => f.strategy === 'email_code');
      if (!factor) throw new Error('Email codes are not turned on for this account.');
      await si.prepareFirstFactor({ strategy: 'email_code', emailAddressId: factor.emailAddressId });
      AUTH.attempt = si; AUTH.kind = 'in';
    } catch (err) {
      if (err?.errors?.[0]?.code !== 'form_identifier_not_found') { AUTH.error = clerkError(err); busy(false); return renderAuth(mode); }
      try { // new here: create the account instead
        const su = await c.signUp.create({ emailAddress: AUTH.email });
        await su.prepareEmailAddressVerification({ strategy: 'email_code' });
        AUTH.attempt = su; AUTH.kind = 'up';
      } catch (err2) { AUTH.error = clerkError(err2); busy(false); return renderAuth(mode); }
    }
    AUTH.step = 'code'; busy(false); renderAuth(mode);
    document.querySelector('input[name=code]')?.focus();
  });
  document.getElementById('codeForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = String(new FormData(e.target).get('code')).trim();
    AUTH.error = ''; busy(true); renderAuth(mode);
    try {
      const res = AUTH.kind === 'in'
        ? await AUTH.attempt.attemptFirstFactor({ strategy: 'email_code', code })
        : await AUTH.attempt.attemptEmailAddressVerification({ code });
      if (res.status !== 'complete') throw new Error('That didn\'t finish signing you in. Try again.');
      await Clerk().setActive({ session: res.createdSessionId });
      Object.assign(AUTH, { step: 'email', attempt: null, kind: null, busy: false, error: '' });
      location.hash = '#/today';
    } catch (err) { AUTH.error = clerkError(err); busy(false); renderAuth(mode); }
  });
}
async function googleSignIn() {
  AUTH.busy = true; AUTH.error = '';
  try {
    await Clerk().client.signIn.authenticateWithRedirect({
      strategy: 'oauth_google',
      redirectUrl: location.origin + '/?sso=1',
      redirectUrlComplete: location.origin + '/#/today',
    });
  } catch (err) { AUTH.busy = false; AUTH.error = clerkError(err); render(); }
}

function renderToday() {
  const today = localDate();
  const habits = S.habits;
  const doneCount = habits.filter((h) => doneSet(h.id).has(today)).length;
  const daily = habits.filter((h) => !isWeekly(h));
  const withStreaks = (daily.length ? daily : habits).map((h) => ({ h, s: streakOf(doneSet(h.id), today) }));
  const top = withStreaks.sort((a, b) => b.s - a.s)[0];
  const monday = addDays(today, -dow(today));
  const week = top ? HEADS.map((lab, i) => {
    const d = addDays(monday, i);
    const st = dayState(d, today, habitStart(top.h), doneSet(top.h.id), missSet(top.h.id), isWeekly(top.h));
    const inner = st === 'done' ? `<span style="color:#0E3B2B">${ICON.check}</span>` : st === 'miss' ? `<span style="color:var(--flame)">${ICON.x}</span>` : '';
    return `<div class="d">${lab}<div class="cell ${st === 'before' ? 'future' : st}" aria-label="${pretty(d, { weekday: 'long' })}: ${st === 'miss' ? 'missed' : st}">${inner}</div></div>`;
  }).join('') : '';

  const nudge = S.nudges[0];
  const watchers = S.watchers;
  const watcherName = (w) => w.partner?.display_name || w.partner_email;

  app.innerHTML = `<main class="page">
    ${nudge ? `<div class="banner info" role="status">${ICON.send}<div class="grow"><strong>${esc(nudge.from?.display_name || 'Your partner')} sent you a nudge</strong><span class="small">${S.nudges.length > 1 ? `${S.nudges.length} nudges waiting. ` : ''}Time to show up.</span></div><button class="btn text" data-act="seen">Got it</button></div>` : ''}
    <div class="between">
      <div class="stack" style="gap:4px"><span class="small muted" style="font-weight:500">${pretty(today, { weekday: 'long', month: 'short', day: 'numeric' })}</span><h1>Today</h1></div>
      <div class="row" style="gap:12px">${habits.length ? `<span class="small muted" style="font-weight:600">${doneCount} of ${habits.length} done</span>` : ''}
        <a href="#/settings" class="avatar" aria-label="Settings" style="text-decoration:none;background:var(--ink)">${initial(S.me.display_name)}</a></div>
    </div>
    ${top ? `<section class="dark" aria-label="Streak">
      <div class="between" style="align-items:flex-start">
        <div class="stack" style="gap:2px"><span class="sub">Longest active streak</span>
          <div class="row" style="align-items:baseline;gap:8px"><span class="big">${top.s}</span><span style="font-size:16px;font-weight:500">${top.s === 1 ? 'day' : 'days'} · ${esc(top.h.name)}</span></div></div>
        ${ICON.flame}
      </div>
      <div class="week">${week}</div>
    </section>` : ''}
    <section class="stack" aria-label="Your habits">
      <h2>Your habits</h2>
      ${habits.length ? '' : '<div class="empty">Tap + to add the first habit you want to show up for.</div>'}
      ${habits.map((h) => {
        const done = doneSet(h.id);
        const isDone = done.has(today);
        const isMissed = missSet(h.id).has(today);
        const s = streakOf(done, today);
        const missedY = !done.has(addDays(today, -1)) && habitStart(h) <= addDays(today, -1);
        const sub = isWeekly(h)
          ? (isMissed ? 'Missed today' : `${weekCount(done, today)} of ${h.per_week} this week`)
          : isMissed ? 'Missed today' : s > 0 ? `${s}-day streak` : missedY ? 'Missed yesterday' : 'Start your streak today';
        const label = isDone ? ICON.check + 'Done' : isMissed ? ICON.x + 'Missed' : 'Check in';
        return `<div class="habit"><div class="grow stack" style="gap:3px"><span class="name">${esc(h.name)}</span><span class="small muted">${freqLabel(h)} · ${sub}${h.shared ? '' : ' · private'}</span></div>
          <button class="btn ${isDone ? 'done' : isMissed ? 'missed' : ''}" data-act="sheet" data-id="${h.id}" aria-haspopup="dialog" ${isDone || isMissed ? `aria-label="${isDone ? 'Done' : 'Missed'}. Change check-in"` : ''}>${label}</button></div>`;
      }).join('')}
    </section>
    <div class="watch">
      ${watchers.length ? `<div class="avatar">${initial(watcherName(watchers[0]))}</div>
        <div class="grow stack" style="gap:2px"><span style="font-size:14px;font-weight:600">${esc(watchers.map(watcherName).join(', '))} ${watchers.length > 1 ? 'are' : 'is'} watching</span>
        <span class="small" style="color:#4A4E55;font-size:12px">${watchers.some((w) => w.alerts_enabled) ? `Gets an email at ${hourLabel(watchers.find((w) => w.alerts_enabled).alert_hour)} if you miss a day` : 'Missed-day emails are off'}</span></div>`
      : `<div class="grow stack" style="gap:2px"><span style="font-size:14px;font-weight:600">No one is watching yet</span><span class="small" style="color:#4A4E55;font-size:12px">Add a partner to keep you honest</span></div>`}
      <a href="#/partners" style="font-size:14px;font-weight:600;padding:10px 4px">${watchers.length ? 'Manage' : 'Add'}</a>
    </div>
  </main>
  <button class="fab" data-act="newHabit" aria-label="Add a habit"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
  ${nav('today')}${renderSheet()}`;
  wireSheet();
}

function renderSheet() {
  const sh = S.sheet;
  if (!sh) return '';
  const today = localDate();
  let body = '';
  if (sh.type === 'check') {
    const h = S.habits.find((x) => x.id === sh.id);
    if (!h) return '';
    const isSet = doneSet(h.id).has(today) || missSet(h.id).has(today);
    body = `<div class="stack" style="gap:2px"><h2 id="sheetTitle" class="display" style="font-size:22px;font-weight:700">${esc(h.name)}</h2>
        <span class="small muted">How did today go? · ${pretty(today, { weekday: 'long', month: 'short', day: 'numeric' })}</span></div>
      <div class="choice">
        <button class="pick done" data-act="mark" data-id="${h.id}" data-status="done">${ICON.check}Done</button>
        <button class="pick missed" data-act="mark" data-id="${h.id}" data-status="missed">${ICON.x}Missed</button>
      </div>
      ${isSet ? `<button class="btn text" data-act="mark" data-id="${h.id}" data-status="clear" style="color:var(--soft);align-self:center">Clear today's check-in</button>` : ''}`;
  }
  return `<div class="sheetwrap"><button class="scrim" data-act="closeSheet" aria-label="Close"></button>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle"><div class="grab" aria-hidden="true"></div>${body}</div></div>`;
}

function wireSheet() {}

// ---------- new habit ----------
const NH = { freq: 'daily', perWeek: 5, share: true };
function renderNewHabit() {
  const partner = S.watchers[0];
  const pname = partner ? (partner.partner?.display_name || partner.partner_email) : '';
  const def = S.me.remind_enabled ? S.me.remind_hour : -1;
  const hours = [6, 7, 8, 9, 12, 17, 18, 19, 20, 21, 22];
  if (def >= 0 && !hours.includes(def)) hours.push(def);
  hours.sort((a, b) => a - b);
  app.innerHTML = `<main class="page noNav">
    <div class="topbar"><a class="iconbtn" href="#/today" aria-label="Back">${ICON.back}</a><h1 style="font-size:24px;letter-spacing:0">New habit</h1></div>
    <form id="newHabit" class="stack" style="gap:20px">
      <label class="field">What's the habit?<input name="name" type="text" placeholder="e.g. Meditate 10 min" maxlength="60" required></label>
      <fieldset style="margin:0;padding:0;border:none" class="stack">
        <legend style="font-size:13px;font-weight:600;margin-bottom:8px">How often</legend>
        <div class="chips">
          <button type="button" class="chip ${NH.freq === 'daily' ? 'on' : ''}" data-act="freq" data-v="daily" aria-pressed="${NH.freq === 'daily'}">Every day</button>
          <button type="button" class="chip ${NH.freq === 'weekly' ? 'on' : ''}" data-act="freq" data-v="weekly" aria-pressed="${NH.freq === 'weekly'}">Days a week</button>
        </div>
        ${NH.freq === 'weekly' ? `<div class="card row"><span class="grow" style="font-size:15px">Days per week</span>
          <button type="button" class="btn" data-act="perWeek" data-d="-1" aria-label="Fewer days" style="width:44px;padding:0">−</button>
          <span style="min-width:24px;text-align:center;font-size:18px;font-weight:700" aria-live="polite">${NH.perWeek}</span>
          <button type="button" class="btn" data-act="perWeek" data-d="1" aria-label="More days" style="width:44px;padding:0">+</button></div>` : ''}
      </fieldset>
      <div class="card stack" style="gap:12px">
        <div class="between" style="align-items:center"><label for="remind" style="font-size:15px">Remind me at</label>
          <select id="remind" name="remind"><option value="-1" ${def < 0 ? 'selected' : ''}>No reminder</option>${hours.map((x) => `<option value="${x}" ${x === def ? 'selected' : ''}>${clock(x)}</option>`).join('')}</select></div>
        <div class="row" style="border-top:1px solid var(--panel);padding-top:12px"><div class="grow stack" style="gap:3px"><span style="font-size:15px;font-weight:600">Share with ${esc(pname || 'your partner')}</span><span class="small muted">${pname ? 'They get an email if you miss' : 'Add a partner in Settings'}</span></div>
          <button type="button" class="switch" role="switch" aria-checked="${NH.share}" aria-label="Share with partner" data-act="nhShare"><span></span></button></div>
      </div>
      <button class="btn primary" type="submit">Add habit</button>
    </form>
  </main>`;
  const form = document.getElementById('newHabit');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const name = String(f.get('name')).trim();
    if (!name) return;
    const rh = Number(f.get('remind'));
    form.querySelector('button[type=submit]').disabled = true;
    const { error } = await sb.from('habits').insert({ name, shared: NH.share, per_week: NH.freq === 'weekly' ? NH.perWeek : null, remind_hour: rh >= 0 ? rh : null });
    if (error) { form.querySelector('button[type=submit]').disabled = false; return toast(error.message); }
    Object.assign(NH, { freq: 'daily', perWeek: 5, share: true });
    location.hash = '#/today';
    await refresh();
  };
}
const clock = (h) => h === 0 ? '12:00 AM' : h === 12 ? '12:00 PM' : h < 12 ? `${h}:00 AM` : `${h - 12}:00 PM`;

// ---------- settings ----------
function renderSettings() {
  const p = S.watchers[0];
  const pname = p ? (p.partner?.display_name || p.partner_email) : '';
  const seen = S.habits.filter((h) => h.shared).length;
  app.innerHTML = `<main class="page noNav">
    <div class="topbar"><a class="iconbtn" href="#/today" aria-label="Back">${ICON.back}</a><h1 style="font-size:24px;letter-spacing:0">Settings</h1></div>
    <form id="profile" class="list-item" style="gap:12px">
      <div class="avatar" style="background:var(--ink)">${initial(S.me.display_name)}</div>
      ${S.editName
        ? `<label class="sr" for="dname">Your name</label><input id="dname" name="name" type="text" value="${esc(S.me.display_name)}" maxlength="40" required style="height:44px"><button class="btn" type="submit">Save</button>`
        : `<div class="grow stack" style="gap:2px"><span style="font-weight:600">${esc(S.me.display_name)}</span><span class="small muted">${esc(S.me.email)}</span></div><button type="button" class="btn text" data-act="editName">Edit</button>`}
    </form>
    <section class="stack"><h2>Accountability partner</h2>
      ${p ? `<div class="list-item"><div class="avatar">${initial(pname)}</div><div class="grow stack" style="gap:2px"><span style="font-weight:600">${esc(pname)}${S.watchers.length > 1 ? ` +${S.watchers.length - 1}` : ''}</span><span class="small muted">Sees ${seen} habit${seen === 1 ? '' : 's'} · ${p.alerts_enabled ? `emailed at ${hourLabel(p.alert_hour)}` : 'emails off'}</span></div><a href="#/partners" style="font-weight:600;padding:10px 4px">Manage</a></div>`
        : `<a class="btn ghost" href="#/partners" style="text-decoration:none">Add a partner</a>`}
    </section>
    <section class="stack"><h2>Reminders</h2>
      <div class="card stack" style="gap:12px">
        <div class="row"><div class="grow stack" style="gap:3px"><span style="font-size:15px;font-weight:600">Remind me to check in</span><span class="small muted">Emails you if a habit isn't checked yet</span></div>
          <button class="switch" role="switch" aria-checked="${S.me.remind_enabled}" aria-label="Remind me to check in" data-act="remindToggle"><span></span></button></div>
        <div class="between" style="align-items:center;border-top:1px solid var(--panel);padding-top:12px"><label for="deftime" style="font-size:14px;color:var(--soft)">Default time</label>
          <select id="deftime" data-act="defTime">${[6, 7, 8, 9, 12, 17, 18, 19, 20, 21, 22].map((x) => `<option value="${x}" ${x === S.me.remind_hour ? 'selected' : ''}>${clock(x)}</option>`).join('')}</select></div>
      </div>
      <span class="small muted">The default time is used for new habits. Each habit keeps its own reminder time.</span>
    </section>
    <section class="stack"><h2>Account</h2>
      <div class="card stack" style="gap:4px;padding:6px 16px">
        <a class="btn text" href="#/" style="justify-content:flex-start;color:var(--ink);text-decoration:none">Showup home page</a>
        <button class="btn text" data-act="signout" style="justify-content:flex-start;color:var(--ink);border-top:1px solid var(--panel);border-radius:0">Sign out</button>
        <button class="btn text" data-act="deleteAccount" style="justify-content:flex-start;color:#A3261B;border-top:1px solid var(--panel);border-radius:0">Delete account</button>
      </div>
    </section>
  </main>`;
  const form = document.getElementById('profile');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const name = String(new FormData(form).get('name') || '').trim();
    if (!name) return;
    const { error } = await sb.from('profiles').update({ display_name: name }).eq('id', S.session.user.id);
    if (error) return toast(error.message);
    S.editName = false; await refresh();
  };
  document.getElementById('dname')?.focus();
}

// ---------- landing ----------
const LD = { freq: 'weekly', perWeek: 5, share: true, added: false, sees: { workout: true, read: true, walk: false }, sent: false, check: { workout: 'done', read: 'pending', walk: 'pending' } };
const LTRIO = [['workout', 'Workout'], ['read', 'Read 20 min'], ['walk', '10k steps']];
const NOTCH = '<div class="lnotch" aria-hidden="true"></div>';
const CHECK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L19 7"/></svg>';
const X_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const AV_J = '<span class="lav">J</span>';

function demoAdd() {
  const s = LD;
  const freqs = [['daily', 'Every day'], ['weekly', 'Days a week']].map(([k, n]) =>
    `<button class="lchip ${s.freq === k ? 'on' : ''}" aria-pressed="${s.freq === k}" data-ld="freq" data-v="${k}">${n}</button>`).join('');
  return `${NOTCH}
    <div class="row" style="gap:6px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span class="ltitle" style="font-size:20px">New habit</span></div>
    <label for="demoHabit" class="llabel">What's the habit?</label>
    <input id="demoHabit" class="linput" type="text" placeholder="e.g. Meditate 10 min">
    <span class="llabel">How often</span>
    <div class="row" style="gap:6px;flex-wrap:wrap">${freqs}</div>
    ${s.freq === 'weekly' ? `<div class="lbox row" style="gap:4px;padding:4px 4px 4px 10px"><span class="grow" style="font-size:13px">Days per week</span>
      <button class="lstep" aria-label="Fewer days" data-ld="less">−</button><span class="lnum2">${s.perWeek}</span><button class="lstep" aria-label="More days" data-ld="more">+</button></div>` : ''}
    <div class="lbox row" style="gap:10px;padding:10px 12px"><div class="grow stack" style="gap:2px;min-width:0"><span style="font-size:13px;font-weight:600">Share with Jordan</span><span style="font-size:12px;color:#5B5F66">They get an email if you miss</span></div>
      <button class="lswitch ${s.share ? 'on' : ''}" role="switch" aria-checked="${s.share}" aria-label="Share with Jordan" data-ld="share"><span></span></button></div>
    <div class="grow"></div>
    ${s.added ? `<div role="status" class="lstatus"><span class="grow"><strong>Habit added</strong> to Today</span><button class="lundo" data-ld="unadd">Undo</button></div>`
      : `<button class="lgo" data-ld="add">Add habit</button>`}`;
}
function demoInvite() {
  const s = LD;
  const list = LTRIO.map(([k, n]) => `<label class="lcheck"><input type="checkbox" ${s.sees[k] ? 'checked' : ''} data-ld="see" data-v="${k}">${n}</label>`).join('');
  return `${NOTCH}<span class="ltitle">Add a partner</span>
    <label for="demoEmail" class="llabel">Friend's email</label>
    <input id="demoEmail" class="linput" type="email" value="jordan@example.com">
    <span class="llabel">Habits they can see</span>${list}
    <div class="grow"></div>
    ${s.sent ? `<div role="status" class="lstatus">${AV_J}<span class="grow"><strong>Jordan</strong> is watching</span><button class="lundo" data-ld="unsend">Undo</button></div>`
      : `<button class="lgo" data-ld="send">Send invite</button>`}`;
}
function demoCheck() {
  const s = LD;
  const rows = LTRIO.map(([k, n]) => {
    const v = s.check[k];
    const btn = v === 'done' ? `<button class="lcb done" data-ld="tap" data-v="${k}">${CHECK_SVG}Done</button>`
      : v === 'missed' ? `<button class="lcb missed" data-ld="tap" data-v="${k}">${X_SVG}Missed</button>`
      : `<button class="lcb" data-ld="tap" data-v="${k}">Check in</button>`;
    return `<div class="lbox row" style="gap:8px;padding:8px 8px 8px 12px"><span class="grow" style="font-size:14px;font-weight:600">${n}</span>${btn}</div>`;
  }).join('');
  const done = LTRIO.filter(([k]) => s.check[k] === 'done').length;
  const missed = LTRIO.some(([k]) => s.check[k] === 'missed');
  return `${NOTCH}<div class="between" style="align-items:baseline;gap:8px"><span class="ltitle">Today</span><span style="font-size:12px;font-weight:600;color:#5B5F66">${done} of 3 done</span></div>
    ${rows}<span style="font-size:12px;color:#5B5F66">Tap a button again to mark it missed.</span>
    <div class="grow"></div>
    ${missed ? `<div role="status" class="lstatus" style="padding:10px 12px">${AV_J}<span>Jordan gets an email at 9 AM tomorrow.</span></div>` : ''}`;
}
const DEMOS = { add: demoAdd, invite: demoInvite, check: demoCheck };
function paintDemo(id) { const el = document.getElementById('ld-' + id); if (el) el.innerHTML = DEMOS[id](); }

function renderLanding() {
  const cta = S.session ? '#/today' : '#/signup';
  const week = HEADS.map((_, i) => i < 6
    ? `<div class="lday done">${CHECK_SVG.replace('currentColor', '#0E3B2B')}</div>` : '<div class="lday open"></div>').join('');
  const step = (n, title, text, id) => `<div class="stack lstep-col"><span class="lnum">${n}</span><h3>${title}</h3><p>${text}</p>
      <div class="lframe"><div class="lscreen" id="ld-${id}" data-demo="${id}"></div></div></div>`;
  app.innerHTML = `<div class="landing"><div class="lmain">
  <header class="lwrap lhead"><div class="row" style="gap:8px;flex-shrink:0">${LOGO}<span class="display" style="font-size:20px;font-weight:700;white-space:nowrap">Showup</span></div>
    <nav class="row" style="gap:4px;flex-shrink:0">${S.session ? '<a href="#/today" class="lbtn">Open app</a>' : '<a href="#/login" class="lnk">Log in</a><a href="#/signup" class="lbtn">Get started</a>'}</nav></header>
  <section class="lwrap lhero">
    <div class="lcopy">
      <h1 class="lh1">Show up.<br>Someone's watching.</h1>
      <p class="lsub">Track your daily habits and share them with one friend. Check in each day. Miss one, and they'll get an email.</p>
      <div class="row" style="gap:12px;flex-wrap:wrap"><a href="${cta}" class="lbtn big">${S.session ? 'Open app' : 'Start tracking'}</a><a href="#how" class="lbtn ghost big">How it works</a></div>
    </div>
    <div class="lphone" aria-hidden="true">
      <div class="lstreak"><span style="font-size:12px;color:#B9BCC2">Longest active streak</span>
        <div class="row" style="align-items:baseline;gap:8px"><span class="display" style="font-size:44px;font-weight:700;line-height:1">12</span><span style="font-size:14px">days · Workout</span></div>
        <div class="lweek">${week}</div></div>
      <div class="lrow"><span class="grow" style="font-weight:600">Workout</span><span class="lpill done">Done</span></div>
      <div class="lrow"><span class="grow" style="font-weight:600">Read 20 min</span><span class="lpill">Check in</span></div>
      <div class="lwatch">${AV_J}<span><strong>Jordan</strong> is watching</span></div>
    </div>
  </section>
  <section id="how" class="lband"><div class="lwrap" style="padding-top:72px;padding-bottom:72px;display:flex;flex-direction:column;gap:36px">
    <div class="stack" style="gap:8px"><h2 class="lh2">How it works</h2><p style="margin:0;font-size:16px;color:#B9BCC2">Tap the phones to try it.</p></div>
    <div class="lsteps">
      ${step(1, 'Add your habits', 'Workouts, reading, steps — whatever you want to do every day.', 'add')}
      ${step(2, 'Invite one friend', 'They see your check-ins and streaks. You choose which habits they can see.', 'invite')}
      ${step(3, 'Check in every day', 'Tap Done or Missed. Skip a day and your friend gets an email the next morning.', 'check')}
    </div></div></section>
  <section class="lwrap" style="padding-top:72px;display:flex;flex-direction:column;align-items:center;text-align:center">
    <h2 class="lh2 lend">It's easier with someone in your corner.</h2></section>
  <div class="lfloat"><a href="${cta}">${S.session ? 'Open app' : 'Start tracking'}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></div>
  <div style="height:52px"></div>
  </div>
  <footer class="lwrap lfoot"><span>Showup</span><span>Keep each other honest.</span></footer>
  </div>`;
  Object.keys(DEMOS).forEach(paintDemo);
  app.querySelector('a[href="#how"]').addEventListener('click', (e) => { e.preventDefault(); document.getElementById('how').scrollIntoView({ behavior: 'smooth' }); });
  const act = (e) => {
    const t = e.target.closest('[data-ld]'); if (!t) return;
    const demo = t.closest('[data-demo]').dataset.demo, k = t.dataset.v, s = LD;
    switch (t.dataset.ld) {
      case 'freq': s.freq = k; break;
      case 'less': s.perWeek = Math.max(1, s.perWeek - 1); break;
      case 'more': s.perWeek = Math.min(6, s.perWeek + 1); break;
      case 'share': s.share = !s.share; break;
      case 'add': s.added = true; break;
      case 'unadd': s.added = false; break;
      case 'see': s.sees[k] = t.checked; return; // checkbox keeps its own state
      case 'send': s.sent = true; break;
      case 'unsend': s.sent = false; break;
      case 'tap': s.check[k] = { pending: 'done', done: 'missed', missed: 'pending' }[s.check[k]]; break;
      default: return;
    }
    const typed = document.getElementById('demoHabit')?.value;
    paintDemo(demo);
    if (typed && document.getElementById('demoHabit')) document.getElementById('demoHabit').value = typed;
  };
  app.querySelector('#how').addEventListener('click', act);
  app.querySelector('#how').addEventListener('change', act);
}

function hourLabel(h) { return h === 0 ? 'midnight' : h === 12 ? 'noon' : h < 12 ? `${h} AM` : `${h - 12} PM`; }

function renderHistory() {
  const today = localDate();
  if (!S.habits.length) {
    app.innerHTML = `<main class="page"><h1>History</h1><div class="empty">Add a habit on the Today tab to see your history here.</div></main>${nav('history')}`;
    return;
  }
  const h = S.habits.find((x) => x.id === S.historyHabit) || S.habits[0];
  S.historyHabit = h.id;
  const month = S.calMonth || today.slice(0, 7);
  const done = doneSet(h.id);
  app.innerHTML = `<main class="page">
    <h1>History</h1>
    <div class="chips" role="group" aria-label="Habit">${S.habits.map((x) => `<button class="chip ${x.id === h.id ? 'on' : ''}" data-act="histHabit" data-id="${x.id}" aria-pressed="${x.id === h.id}">${esc(x.name)}</button>`).join('')}</div>
    ${calendar({ title: pretty(month + '-01', { month: 'long', year: 'numeric' }), label: h.name, month, today, start: habitStart(h), done, missed: missSet(h.id), navigable: true, weekly: isWeekly(h) })}
    ${stats(done, today, habitStart(h), h)}
    <div class="card stack" style="gap:12px">
      <label class="check" style="border:none;padding:0;min-height:44px"><input type="checkbox" data-act="share" data-id="${h.id}" ${h.shared ? 'checked' : ''}>Partners can see this habit</label>
      <button class="btn ghost" data-act="archive" data-id="${h.id}" style="height:44px">Remove habit</button>
    </div>
  </main>${nav('history')}`;
}

function renderFriends() {
  const today = localDate();
  app.innerHTML = `<main class="page">
    <h1>Friends</h1>
    <section class="stack" aria-label="People you watch">
      <h2>You're watching</h2>
      ${S.watching.length ? S.watching.map((w) => `<a class="list-item" href="#/friend/${w.owner_id}"><div class="avatar orange">${initial(w.owner?.display_name)}</div><div class="grow" style="font-weight:600">${esc(w.owner?.display_name || 'Friend')}</div>${ICON.chevron}</a>`).join('')
        : '<div class="empty">When a friend adds you as their partner using this email address, they show up here.</div>'}
    </section>
    <section class="stack" aria-label="People watching you">
      <h2>Watching you</h2>
      ${S.watchers.length ? S.watchers.map((w) => `<div class="list-item"><div class="avatar">${initial(w.partner?.display_name || w.partner_email)}</div><div class="grow stack" style="gap:2px"><span style="font-weight:600">${esc(w.partner?.display_name || w.partner_email)}</span><span class="small muted">${w.partner_id ? 'Connected' : 'Invite sent · waiting for them to sign up'}</span></div></div>`).join('') : ''}
      <a class="btn ghost" href="#/partners" style="text-decoration:none">Add a partner</a>
    </section>
  </main>${nav('friends')}`;
}

function renderFriend() {
  const f = S.friend;
  if (!f) { app.innerHTML = `<main class="page"><div class="empty">You're not connected to this person.</div><a href="#/friends">Back</a></main>${nav('friends')}`; return; }
  const today = localDate(f.tz);
  const yesterday = addDays(today, -1);
  const missedToday = f.habits.filter((h) => f.misses.get(h.id)?.has(today));
  const missedY = f.habits.filter((h) => !isWeekly(h) && habitStart(h, f.tz) <= yesterday && !(f.checks.get(h.id)?.has(yesterday)));
  const h = f.habits.find((x) => x.id === S.friendHabit) || f.habits[0];
  const month = S.calMonth || today.slice(0, 7);
  let banner = '';
  if (missedToday.length) {
    banner = `<div class="banner" role="status">${ICON.alert}<div><strong>Missed ${esc(missedToday.length === 1 ? missedToday[0].name : missedToday.length + ' habits')} today</strong><span class="small">${esc(f.name)} marked ${missedToday.length === 1 ? 'it' : 'them'} as missed</span></div></div>`;
  } else if (missedY.length) {
    const names = missedY.map((m) => m.name);
    const first = f.checks.get(missedY[0].id) ?? new Set();
    let streak = 0; for (let d = addDays(yesterday, -1); first.has(d); d = addDays(d, -1)) streak++;
    banner = `<div class="banner" role="status">${ICON.alert}<div><strong>Missed ${esc(names.length === 1 ? names[0] : names.length + ' habits')} yesterday</strong><span class="small">${pretty(yesterday, { weekday: 'long', month: 'short', day: 'numeric' })}${names.length === 1 && streak > 0 ? ` · ${streak}-day streak reset` : names.length > 1 ? ' · ' + esc(names.join(', ')) : ''}</span></div></div>`;
  }
  app.innerHTML = `<main class="page" style="gap:16px">
    <div class="topbar"><a class="iconbtn" href="#/friends" aria-label="Back">${ICON.back}</a><div class="avatar orange">${initial(f.name)}</div>
      <div class="stack" style="gap:2px"><h1 style="font-size:22px;letter-spacing:0">${esc(f.name)}</h1><span class="small muted" style="font-size:12px">You're their accountability partner</span></div></div>
    ${banner}
    ${h ? `<div class="chips" role="group" aria-label="Habit">${f.habits.map((x) => `<button class="chip ${x.id === h.id ? 'on' : ''}" data-act="friendHabit" data-id="${x.id}" aria-pressed="${x.id === h.id}">${esc(x.name)}</button>`).join('')}</div>
    ${calendar({ title: pretty(month + '-01', { month: 'long', year: 'numeric' }), label: h.name, month, today, start: habitStart(h, f.tz), done: f.checks.get(h.id) ?? new Set(), missed: f.misses.get(h.id), navigable: true, weekly: isWeekly(h) })}
    ${stats(f.checks.get(h.id) ?? new Set(), today, habitStart(h, f.tz), h)}` : `<div class="empty">${esc(f.name)} hasn't shared any habits with you yet.</div>`}
    <button class="btn primary" data-act="nudge" data-id="${f.id}">${ICON.send}Send ${esc(f.name)} a nudge</button>
  </main>${nav('friends')}`;
}

function renderPartners() {
  const w = S.watchers[0];
  const hour = w?.alert_hour ?? 9;
  const alertsOn = w ? w.alerts_enabled : true;
  const link = location.origin + location.pathname;
  app.innerHTML = `<main class="page noNav">
    <div class="topbar"><a class="iconbtn" href="#/today" aria-label="Back">${ICON.back}</a><h1 style="font-size:24px;letter-spacing:0">${S.watchers.length ? 'Your partners' : 'Add a partner'}</h1></div>
    <p style="margin:0;font-size:15px;line-height:1.45;color:var(--soft)">They'll see your check-ins and streaks, and get an email when you miss a day. They can't change anything.</p>
    ${S.watchers.map((p) => `<div class="list-item"><div class="avatar">${initial(p.partner?.display_name || p.partner_email)}</div><div class="grow stack" style="gap:2px"><span style="font-weight:600">${esc(p.partner?.display_name || p.partner_email)}</span><span class="small muted">${p.partner_id ? 'Connected' : 'Waiting for them to sign up'}</span></div><button class="btn text" data-act="removePartner" data-id="${p.id}" style="color:#A3261B">Remove</button></div>`).join('')}
    <form id="invite" class="stack" style="gap:14px">
      <label class="field">${S.watchers.length ? 'Add another friend' : "Friend's email"}<input name="email" type="email" autocomplete="off" required placeholder="friend@example.com"></label>
      <button class="btn primary" type="submit">Add partner</button>
    </form>
    <fieldset style="margin:0;padding:0;border:none" class="stack">
      <legend style="font-size:13px;font-weight:600;margin-bottom:8px">Habits they can see</legend>
      ${S.habits.length ? S.habits.map((h) => `<label class="check"><input type="checkbox" data-act="share" data-id="${h.id}" ${h.shared ? 'checked' : ''}>${esc(h.name)}</label>`).join('') : '<div class="small muted">Add habits on the Today tab first.</div>'}
    </fieldset>
    <div class="card stack" style="gap:12px">
      <div class="row"><div class="grow stack" style="gap:3px"><span style="font-size:15px;font-weight:600">Email them when I miss</span><span class="small muted">One email per missed day</span></div>
        <button class="switch" role="switch" aria-checked="${alertsOn}" aria-label="Email them when I miss" data-act="alerts"><span></span></button></div>
      <div class="between" style="align-items:center;border-top:1px solid var(--panel);padding-top:12px">
        <label for="hour" style="font-size:14px;color:var(--soft)">Send alerts at</label>
        <select id="hour" data-act="hour">${[0, 6, 7, 8, 9, 10, 12, 18, 21].map((x) => `<option value="${x}" ${x === hour ? 'selected' : ''}>${x === 0 ? 'Midnight' : hourLabel(x) + ' next day'}</option>`).join('')}</select>
      </div>
    </div>
    <div class="card stack" style="gap:8px">
      <span style="font-size:14px;font-weight:600">Then send them this link</span>
      <span class="small muted" style="line-height:1.45">They sign up with the email you entered above and you're connected automatically.</span>
      <button class="btn ghost" data-act="copy" data-link="${esc(link)}">${ICON.link}Copy invite link</button>
    </div>
  </main>`;
  document.getElementById('invite').onsubmit = async (e) => {
    e.preventDefault();
    const email = String(new FormData(e.target).get('email')).trim().toLowerCase();
    const on = app.querySelector('[data-act=alerts]').getAttribute('aria-checked') === 'true';
    const at = Number(app.querySelector('#hour').value);
    const { error } = await sb.from('partnerships').insert({ partner_email: email, alerts_enabled: on, alert_hour: at });
    if (error) return toast(error.code === '23505' ? 'Already added' : error.message);
    toast('Partner added. Now send them the link.');
    await refresh();
  };
}

// ---------- routing ----------
function route() {
  const h = location.hash;
  if (!h || h === '#/' || h === '#') return { page: '' };
  const [, page, id] = h.split('/');
  return { page: page || '', id };
}
let lastRoute = '';
async function render() {
  const r = route();
  if (!(r.page === 'login' || r.page === 'signup') || S.session) unmountClerk();
  if (r.page === '') return renderLanding(); // the home page stays the landing page, signed in or not
  if (!S.session) {
    if (r.page === 'signup') return renderAuth('up');
    if (r.page !== 'login') history.replaceState(null, '', '#/login'); // app pages need an account
    return renderAuth('in');
  }
  if (r.page === 'login' || r.page === 'signup') { history.replaceState(null, '', '#/today'); return render(); }
  if (!S.me) return;
  const key = r.page + '/' + (r.id || '');
  if (key !== lastRoute) { S.calMonth = null; lastRoute = key; }
  if (r.page === 'history') return renderHistory();
  if (r.page === 'friends') return renderFriends();
  if (r.page === 'partners') return renderPartners();
  if (r.page === 'settings') return renderSettings();
  if (r.page === 'new') return renderNewHabit();
  if (r.page === 'friend') {
    if (!S.friend || S.friend.id !== r.id) { S.friendHabit = null; S.friend = await loadFriend(r.id).catch((e) => { toast(e.message); return null; }); }
    return renderFriend();
  }
  return renderToday();
}
async function refresh() {
  try { await loadMine(); } catch (e) {
    if (!S.me) { // never leave a signed-in person on a blank loading screen
      app.innerHTML = `<main class="page noNav" style="justify-content:center;text-align:center">
        <h1 style="font-size:26px">We couldn't load your account</h1>
        <p class="muted" style="margin:0;line-height:1.5">You're signed in, but your habits didn't load. Try again in a moment.</p>
        <button class="btn primary" data-act="retry">Try again</button>
        <button class="btn text" data-act="signout" style="align-self:center">Sign out</button></main>`;
      return;
    }
    toast(e.message || 'Something went wrong');
  }
  if (route().page === 'friend' && S.friend) S.friend = await loadFriend(S.friend.id).catch(() => S.friend);
  await render();
}

// ---------- actions ----------
app.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.tagName === 'SELECT' || el.type === 'checkbox') return;
  const act = el.dataset.act, id = el.dataset.id;
  if (act === 'google') return googleSignIn();
  if (act === 'retry') { app.innerHTML = '<div class="loading">Loading…</div>'; return refresh(); }
  if (act === 'authBack') { Object.assign(AUTH, { step: 'email', attempt: null, error: '' }); return render(); }
  if (act === 'sheet') { S.sheet = { type: 'check', id }; return render(); }
  if (act === 'newHabit') { location.hash = '#/new'; return; }
  if (act === 'freq') { NH.freq = el.dataset.v; return keepName(renderNewHabit); }
  if (act === 'perWeek') { NH.perWeek = Math.min(6, Math.max(1, NH.perWeek + Number(el.dataset.d))); return keepName(renderNewHabit); }
  if (act === 'nhShare') { NH.share = !NH.share; el.setAttribute('aria-checked', String(NH.share)); return; }
  if (act === 'editName') { S.editName = true; return renderSettings(); }
  if (act === 'remindToggle') {
    const on = !S.me.remind_enabled; el.setAttribute('aria-checked', String(on));
    await sb.from('profiles').update({ remind_enabled: on }).eq('id', S.session.user.id); return refresh();
  }
  if (act === 'deleteAccount') {
    if (!confirm('Delete your account? Your habits, history and partners will be erased. This can\'t be undone.')) return;
    el.disabled = true;
    const { error } = await sb.functions.invoke('delete-account', { body: {} });
    if (error) { el.disabled = false; return toast('Could not delete the account. Try again.'); }
    await Clerk().user?.delete().catch(() => {});
    await Clerk().signOut(); location.hash = '#/'; return;
  }
  if (act === 'closeSheet') { S.sheet = null; return render(); }
  if (act === 'mark') {
    app.querySelectorAll('[data-act=mark]').forEach((b) => { b.disabled = true; });
    const today = localDate();
    const status = el.dataset.status;
    const res = status === 'clear'
      ? await sb.from('checkins').delete().eq('habit_id', id).eq('day', today)
      : await sb.from('checkins').upsert({ habit_id: id, day: today, status }, { onConflict: 'habit_id,day' });
    S.sheet = null;
    if (res.error) { toast(res.error.message); return refresh(); }
    await refresh();
    if (status === 'missed') {
      const habit = S.habits.find((x) => x.id === id);
      const { data, error } = await sb.functions.invoke('report-miss', { body: { habit_id: id } });
      if (error) toast('Saved, but the email to your partner failed. It will go out tomorrow morning instead.');
      else if (data?.sent?.length) toast(`${data.sent.join(' and ')} ${data.sent.length > 1 ? 'were' : 'was'} emailed that you missed ${habit?.name ?? 'it'}`);
      else toast('Marked as missed');
    }
    return;
  }
  if (act === 'cal') { S.calMonth = el.dataset.month; return render(); }
  if (act === 'histHabit') { S.historyHabit = id; return render(); }
  if (act === 'friendHabit') { S.friendHabit = id; return render(); }
  if (act === 'seen') { await sb.from('nudges').update({ seen: true }).eq('to_id', S.session.user.id).eq('seen', false); return refresh(); }
  if (act === 'nudge') {
    el.disabled = true;
    const { error } = await sb.from('nudges').insert({ to_id: id });
    toast(error ? error.message : `Nudge sent. ${S.friend?.name || 'They'}'ll see it next time they open Showup.`);
    el.disabled = false; return;
  }
  if (act === 'archive') {
    if (!confirm('Remove this habit? Its history will be hidden.')) return;
    await sb.from('habits').update({ archived: true }).eq('id', id); S.historyHabit = null; return refresh();
  }
  if (act === 'removePartner') {
    if (!confirm('Remove this partner? They will no longer see your habits.')) return;
    await sb.from('partnerships').delete().eq('id', id); return refresh();
  }
  if (act === 'alerts') {
    const on = el.getAttribute('aria-checked') !== 'true';
    el.setAttribute('aria-checked', String(on));
    if (S.watchers.length) { await sb.from('partnerships').update({ alerts_enabled: on }).eq('owner_id', S.session.user.id); return refresh(); }
    return;
  }
  if (act === 'copy') {
    try { await navigator.clipboard.writeText(el.dataset.link); toast('Link copied'); }
    catch { prompt('Copy this link:', el.dataset.link); }
    return;
  }
  if (act === 'signout') { await Clerk().signOut(); location.hash = '#/'; return; }
});

app.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.dataset.act === 'share') {
    const { error } = await sb.from('habits').update({ shared: el.checked }).eq('id', el.dataset.id);
    if (error) toast(error.message);
    return refresh();
  }
  if (el.dataset.act === 'defTime') { await sb.from('profiles').update({ remind_hour: Number(el.value) }).eq('id', S.session.user.id); return refresh(); }
  if (el.dataset.act === 'hour') {
    if (S.watchers.length) { await sb.from('partnerships').update({ alert_hour: Number(el.value) }).eq('owner_id', S.session.user.id); return refresh(); }
  }
});

function keepName(fn) {
  const v = app.querySelector('input[name=name]')?.value ?? '';
  const sel = app.querySelector('#remind')?.value;
  fn();
  const inp = app.querySelector('input[name=name]'); if (inp) inp.value = v;
  if (sel != null && app.querySelector('#remind')) app.querySelector('#remind').value = sel;
}
window.addEventListener('hashchange', () => { S.sheet = null; S.editName = false; if (location.hash !== '#how') render(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.sheet) { S.sheet = null; render(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.session) refresh(); });

// ---------- start ----------
function setUser(user) {
  const had = S.session?.user.id;
  S.session = user ? { user: { id: user.id } } : null;
  if (!user) { S.me = null; S.friend = null; S.profileFor = null; return render(); }
  if (had !== user.id) refresh();
}
(async () => {
  try {
    await Clerk().load({ ui: { ClerkUI: window.__internal_ClerkUICtor }, appearance: CLERK_LOOK });
    if (new URLSearchParams(location.search).has('sso')) { // back from Google
      app.innerHTML = '<div class="loading">Signing you in…</div>';
      await Clerk().handleRedirectCallback({ signInFallbackRedirectUrl: '/#/today', signUpFallbackRedirectUrl: '/#/today' },
        (to) => { history.replaceState(null, '', to); });
      history.replaceState(null, '', '/' + (location.hash || '#/today'));
    }
  } catch (e) {
    history.replaceState(null, '', '/#/login');
    app.innerHTML = '<div class="loading">Couldn\'t finish signing in. Refresh and try again.</div>';
    return;
  }
  Clerk().addListener(({ user }) => { if ((user?.id ?? null) !== (S.session?.user.id ?? null)) setUser(user); });
  setUser(Clerk().user);
})();
