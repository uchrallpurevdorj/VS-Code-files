// Мөрөөдлийн жим — account + өгөгдлийн давхарга.
// FIREBASE тохиргоотой бол Firebase Auth + Firestore, үгүй бол DEMO (localStorage).
// Бүх хуудас window.DW-ээр л ажиллана: backend солигдоход хуудсын код өөрчлөгдөхгүй.
const C = window.DREAMWAY || {};
const COURSES = C.COURSES || {};
const ADMINS = (C.ADMINS || []).map(e => e.toLowerCase());
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => 'DW' + Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const isAdminEmail = e => !!e && ADMINS.includes(String(e).toLowerCase());

const ERR = {
  'auth/email-already-in-use': 'Энэ имэйлээр бүртгэл аль хэдийн үүссэн байна. Нэвтэрнэ үү.',
  'auth/invalid-email': 'Имэйл хаяг буруу байна.',
  'auth/weak-password': 'Нууц үг хамгийн багадаа 6 тэмдэгт байна.',
  'auth/invalid-credential': 'Имэйл эсвэл нууц үг буруу байна.',
  'auth/wrong-password': 'Имэйл эсвэл нууц үг буруу байна.',
  'auth/user-not-found': 'Имэйл эсвэл нууц үг буруу байна.',
  'auth/too-many-requests': 'Олон удаа оролдлоо. Түр хүлээгээд дахин оролдоно уу.',
  'auth/popup-closed-by-user': 'Google цонх хаагдлаа.',
  'auth/network-request-failed': 'Интернэт холболтоо шалгана уу.',
  'auth/unauthorized-continue-uri': 'Баталгаажуулах холбоосын хаяг зөвшөөрөгдөөгүй байна.',
  'demo/google': 'Google-ээр нэвтрэх нь Firebase холбогдсоны дараа ажиллана.',
};
const friendly = e => ERR[e && e.code] || (e && e.message) || 'Алдаа гарлаа. Дахин оролдоно уу.';

// ---------------- DEMO backend (localStorage) ----------------
function demoBackend() {
const clampSeats = n => Math.max(0, Math.min(999, Math.round(n)));
  const ls = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('dw_' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('dw_' + k, JSON.stringify(v)); } catch {} },
  };
  const fail = code => { const e = new Error(code); e.code = code; throw e; };
  const sha = async s => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('dw|' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };
  let listeners = [];
  const current = () => { const uid = ls.get('session', null); const u = uid && ls.get('users', {})[uid]; return u ? { uid, email: u.email, name: u.name } : null; };
  const emit = () => listeners.forEach(f => f(current()));

  // demo админ (зөвхөн demo горимд)
  (async () => { const us = ls.get('users', {}); if (!Object.values(us).some(u => u.email === 'admin@demo.mn')) { us.admin = { email: 'admin@demo.mn', pw: await sha('admin123'), name: 'Админ', phone: '', createdAt: Date.now() }; ls.set('users', us); } })();

  return {
    mode: 'demo',
    onAuth(f) { listeners.push(f); setTimeout(() => f(current()), 0); },
    async signUp({ email, password, name, phone }) {
      email = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail('auth/invalid-email');
      if (password.length < 6) fail('auth/weak-password');
      const us = ls.get('users', {});
      if (Object.values(us).some(u => u.email === email)) fail('auth/email-already-in-use');
      const uid = 'u' + Date.now().toString(36);
      us[uid] = { email, pw: await sha(password), name, phone, createdAt: Date.now() };
      ls.set('users', us); ls.set('session', uid); emit();
    },
    async signIn(email, password) {
      email = email.trim().toLowerCase();
      const us = ls.get('users', {}); const h = await sha(password);
      const uid = Object.keys(us).find(k => us[k].email === email && us[k].pw === h);
      if (!uid) fail('auth/invalid-credential');
      ls.set('session', uid); emit();
    },
    async signInGoogle() { fail('demo/google'); },
    async resetPassword() { return true; },
    async signOut() { ls.set('session', null); emit(); },
    async getProfile(uid) { const u = ls.get('users', {})[uid]; return u ? { uid, email: u.email, name: u.name, phone: u.phone, createdAt: u.createdAt } : null; },
    async saveProfile(uid, p) { const us = ls.get('users', {}); Object.assign(us[uid], { name: p.name, phone: p.phone }); ls.set('users', us); },
    async createEnrollment(e) { const all = ls.get('enroll', {}); let id; do id = newCode(); while (all[id]); all[id] = { ...e, id, status: 'unpaid', paidAmt: 0, createdAt: Date.now() }; ls.set('enroll', all); return all[id]; },
    async myEnrollments(uid) { return DW.chain(Object.values(ls.get('enroll', {})).filter(e => e.uid === uid).sort((a, b) => b.createdAt - a.createdAt)); },
    async getEnrollment(id) { return ls.get('enroll', {})[id] || null; },
    async saveTest(uid, r) { const t = ls.get('tests', []); t.push({ uid, ...r, createdAt: Date.now() }); ls.set('tests', t); },
    async myTests(uid) { return ls.get('tests', []).filter(t => t.uid === uid).sort((a, b) => b.createdAt - a.createdAt); },
    async allEnrollments() { return DW.chain(Object.values(ls.get('enroll', {})).sort((a, b) => b.createdAt - a.createdAt)); },
    async allUsers() { const us = ls.get('users', {}); return Object.keys(us).map(uid => ({ uid, email: us[uid].email, name: us[uid].name, phone: us[uid].phone, createdAt: us[uid].createdAt })).sort((a, b) => b.createdAt - a.createdAt); },
    async setPaid(id, paid) { const all = ls.get('enroll', {}); if (!all[id]) return; const had = !!all[id].startAt; const sib = DW.hasSibling(all[id], Object.values(ls.get('enroll', {}))); if (paid && !had && !sib) await DW.seatMove(all[id].course, -1); if (!paid && had && !sib) await DW.seatMove(all[id].course, 1); all[id].status = paid ? 'paid' : 'unpaid'; all[id].paidAmt = paid ? +all[id].price : 0; all[id].startAt = paid ? (all[id].startAt || Date.now()) : null; if (!paid) all[id].extraDays = 0; all[id].paidAt = paid ? Date.now() : null; all[id].paidBy = paid ? 'admin' : null; ls.set('enroll', all); },
    async adminDeleteEnroll(id) { const all = ls.get('enroll', {}); const e = all[id]; if (!e) return; if (e.startAt && !DW.hasSibling(e, Object.values(ls.get('enroll', {})))) await DW.seatMove(e.course, 1); delete all[id]; ls.set('enroll', all); },
    async adminRemoveUser(uid) {
      const all = ls.get('enroll', {});
      for (const id of Object.keys(all)) if (all[id].uid === uid) { if (all[id].startAt) await DW.seatMove(all[id].course, 1); delete all[id]; }
      ls.set('enroll', all);
      for (const k of ['users', 'teachers', 'vstats', 'cmembers', 'access']) { const o = ls.get(k, {}); if (o[uid]) { delete o[uid]; ls.set(k, o); } }
    },
    async adminSaveUser(uid, p) { const us = ls.get('users', {}); if (us[uid]) { Object.assign(us[uid], { name: p.name, phone: p.phone }); ls.set('users', us); } },
    async adminEnroll(u, course, paid, x = {}) { const C = { ...DW.courses[course] }; C.price = x.price || C.price; const all = ls.get('enroll', {}); let id; do id = newCode(); while (all[id]); all[id] = { uid: u.uid, email: u.email, name: u.name, phone: u.phone, course, courseName: C.name, price: C.price, time: 'Админ нэмсэн', level: '—', note: '', ...x, id, status: paid ? 'paid' : 'unpaid', paidAmt: paid ? C.price : 0, startAt: paid ? Date.now() : null, createdAt: Date.now(), paidAt: paid ? Date.now() : null, paidBy: paid ? 'admin' : null }; ls.set('enroll', all); return all[id]; },
    async adminUpdateEnroll(id, patch) { const all = ls.get('enroll', {}); if (all[id]) { Object.assign(all[id], patch); ls.set('enroll', all); } },
    async listTProfiles(all) { return Object.values(ls.get('tprof', {})).filter(t => all || t.published).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.createdAt - b.createdAt); },
    async getTProfile(id) { return ls.get('tprof', {})[id] || null; },
    async saveTProfile(t) { const all = ls.get('tprof', {}); const id = t.id || 't' + Date.now().toString(36); all[id] = { ...all[id], ...t, id, createdAt: (all[id] && all[id].createdAt) || Date.now(), updatedAt: Date.now() }; ls.set('tprof', all); return id; },
    async deleteTProfile(id) { const all = ls.get('tprof', {}); delete all[id]; ls.set('tprof', all); },
    // ---- Үгийн чэллэнж ----
    async listWords() { return Object.values(ls.get('words', {})).sort((a, b) => a.order - b.order); },
    async addWords(arr) { const all = ls.get('words', {}); arr.forEach((w, i) => { const id = 'w' + Date.now().toString(36) + i; all[id] = { ...w, id, order: Date.now() + i }; }); ls.set('words', all); },
    async deleteWord(id) { const all = ls.get('words', {}); delete all[id]; ls.set('words', all); },
    async getVStats(uid) { return ls.get('vstats', {})[uid] || null; },
    async listVStats() { return Object.entries(ls.get('vstats', {})).map(([uid, v]) => ({ ...v, uid })); },
    async saveVStats(uid, d) { const all = ls.get('vstats', {}); all[uid] = d; ls.set('vstats', all); },
    async getVMiss(uid) { return ls.get('vmiss', {})[uid] || null; },
    async listVMiss() { return Object.entries(ls.get('vmiss', {})).map(([uid, v]) => ({ ...v, uid })); },
    async saveVMiss(uid, name, words) { const all = ls.get('vmiss', {}); all[uid] = { name, words, updatedAt: Date.now() }; ls.set('vmiss', all); },
    // ---- Сэтгэгдэл ----
    async listReviews(all) { return Object.values(ls.get('reviews', {})).filter(r => all || r.status === 'approved').sort((a, b) => b.createdAt - a.createdAt); },
    async myReview(uid) { return ls.get('reviews', {})[uid] || null; },
    async saveReview(uid, d) { const all = ls.get('reviews', {}); all[uid] = { ...d, id: uid, uid, status: 'pending', createdAt: Date.now() }; ls.set('reviews', all); },
    async setReviewStatus(id, status) { const all = ls.get('reviews', {}); if (all[id]) { all[id].status = status; ls.set('reviews', all); } },
    async deleteReview(id) { const all = ls.get('reviews', {}); delete all[id]; ls.set('reviews', all); },
    // ---- Анги, хуваарь, ирц ----
    async listClasses() { return Object.values(ls.get('classes', {})).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); },
    async myClasses(uid) { return (await this.listClasses()).filter(c => c.teacherUid === uid || (c.students || []).includes(uid)); },
    async saveClass(id, d) { const all = ls.get('classes', {}); const k = id || 'c' + Date.now().toString(36); all[k] = { ...(all[k] || {}), ...d, id: k, createdAt: (all[k] || {}).createdAt || Date.now() }; ls.set('classes', all); return k; },
    async deleteClass(id) { const all = ls.get('classes', {}); delete all[id]; ls.set('classes', all); const at = ls.get('attend', {}); Object.keys(at).forEach(k => { if (at[k].classId === id) delete at[k]; }); ls.set('attend', at); },
    async classAttendance(classId) { return Object.values(ls.get('attend', {})).filter(a => a.classId === classId); },
    async myAttendance(uid) { return Object.values(ls.get('attend', {})).filter(a => a.uid === uid); },
    async saveAttendance(classId, date, marks) { const at = ls.get('attend', {}); Object.entries(marks).forEach(([uid, status]) => { at[classId + '_' + date + '_' + uid] = { classId, date, uid, status, by: DW.user ? DW.user.uid : '', at: Date.now() }; }); ls.set('attend', at); },
    async addPayment(id, amt) { const all = ls.get('enroll', {}); const e = all[id]; if (!e) return; const first = e.status !== 'paid'; if (!e.startAt && !DW.hasSibling(e, Object.values(ls.get('enroll', {})))) await DW.seatMove(e.course, -1); e.paidAmt = Math.min(+e.price, (e.paidAmt != null ? +e.paidAmt : (e.status === 'paid' ? +e.price : 0)) + Math.round(+amt)); e.status = 'paid'; e.paidAt = Date.now(); e.startAt = e.startAt || Date.now(); e.paidBy = e.paidBy || 'qpay'; ls.set('enroll', all); },
    async cashReq(id, part) { const all = ls.get('enroll', {}); const e = all[id]; if (!e) return { ok: false }; const paid = e.paidAmt != null ? +e.paidAmt : (e.status === 'paid' ? +e.price : 0), bal = Math.max(0, +e.price - paid), half = Math.min(bal, Math.ceil(+e.price / 2 / 1000) * 1000); e.cashPart = part === 'half' ? 'half' : 'full'; e.cashAmt = part === 'half' ? half : bal; e.cashAt = Date.now(); ls.set('enroll', all); return { ok: true, requested: true, amount: e.cashAmt }; },
    async cashDecide(id, ok) { const all = ls.get('enroll', {}); const e = all[id]; if (!e || !e.cashAmt) return; const amt = +e.cashAmt; delete e.cashPart; delete e.cashAmt; delete e.cashAt; ls.set('enroll', all); if (ok) { await DW.addPayment(id, amt); const a2 = ls.get('enroll', {}); if (a2[id]) { a2[id].paidBy = 'cash'; ls.set('enroll', a2); } } },
    async extendDays(id, n) { const all = ls.get('enroll', {}); if (all[id]) { all[id].extraDays = (+all[id].extraDays || 0) + Math.round(+n); ls.set('enroll', all); } },
    watchRaw(what, uid, cb) { const k = what === 'courses' ? 'dw_courses_cfg' : 'dw_enroll'; const f = e => { if (e.key === k) cb(); }; addEventListener('storage', f); return () => removeEventListener('storage', f); },
    async listCourses() { return ls.get('courses_cfg', {}); },
    async deleteCourse(k) { const all = ls.get('courses_cfg', {}); delete all[k]; ls.set('courses_cfg', all); },
    async seatMove(k, d) { const c = DW.courses[k]; if (!c) return; const all = ls.get('courses_cfg', {}); c.seats = clampSeats((+c.seats || 0) + d); all[k] = { ...(all[k] || {}), ...c }; ls.set('courses_cfg', all); },
    async saveCourse(k, d) { const all = ls.get('courses_cfg', {}); all[k] = d; ls.set('courses_cfg', all); },
    async idToken() { return null; },
    async listPosts(all) { const ps = Object.values(ls.get('posts', null) || seedDemo()); return ps.filter(p => all || p.published).sort((a, b) => b.createdAt - a.createdAt); },
    async getPost(id) { const ps = ls.get('posts', null) || seedDemo(); return ps[id] || null; },
    async savePost(p) { const ps = ls.get('posts', null) || seedDemo(); const id = p.id || 'p' + Date.now().toString(36); ps[id] = { ...ps[id], ...p, id, createdAt: (ps[id] && ps[id].createdAt) || Date.now(), updatedAt: Date.now() }; ls.set('posts', ps); return id; },
    async deletePost(id) { const ps = ls.get('posts', null) || seedDemo(); delete ps[id]; ls.set('posts', ps); },
    // Видео хичээл: төлбөр төлөгдсөн бүртгэлээс эрх тооцно
    async myAccess(uid) { return [...new Set(DW.chain(Object.values(ls.get('enroll', {})).filter(e => e.uid === uid)).filter(e => DW.accessActive(e)).map(e => e.course))]; },
    async syncAccess() {},
    async listLessons(all, courses = []) { return Object.values(ls.get('lessons', {})).filter(l => all || (l.published && (courses.includes(l.course) || (l.course === 'all' && courses.length)))); },
    async saveLesson(p) { const ls_ = ls.get('lessons', {}); const id = p.id || 'l' + Date.now().toString(36); ls_[id] = { ...ls_[id], ...p, id, createdAt: (ls_[id] && ls_[id].createdAt) || Date.now(), updatedAt: Date.now() }; ls.set('lessons', ls_); return id; },
    async deleteLesson(id) { const l = ls.get('lessons', {}); delete l[id]; ls.set('lessons', l); },
    async myProgress(uid) { return ls.get('prog_' + uid, []); },
    async setProgress(uid, id, done) { const p = new Set(ls.get('prog_' + uid, [])); done ? p.add(id) : p.delete(id); ls.set('prog_' + uid, [...p]); },
    async listQuestions(all) { const qs = ls.get('questions', null) || seedQ(); return Object.values(qs).filter(q => all || q.published).sort((a, b) => a.createdAt - b.createdAt); },
    async saveQuestion(q) { const qs = ls.get('questions', null) || seedQ(); const id = q.id || 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); qs[id] = { ...qs[id], ...q, id, createdAt: (qs[id] && qs[id].createdAt) || Date.now(), updatedAt: Date.now() }; ls.set('questions', qs); return id; },
    async deleteQuestion(id) { const qs = ls.get('questions', null) || seedQ(); delete qs[id]; ls.set('questions', qs); },
    // ---------------- Community ----------------
    async listTeachers() { const t = ls.get('teachers', {}); return Object.keys(t).map(uid => ({ uid, ...t[uid] })); },
    async setTeacher(uid, on, info = {}) { const t = ls.get('teachers', {}); if (on) t[uid] = { name: info.name || '', email: info.email || '', createdAt: Date.now() }; else delete t[uid]; ls.set('teachers', t); },
    async isTeacher(uid) { return !!ls.get('teachers', {})[uid]; },
    async cPosts() { return Object.values(ls.get('cposts', {})); },
    async cCreate(p) {
      const imgs = ls.get('cimgs', {}), ids = p.imgs.map(d => { const id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); imgs[id] = d; return id; });
      ls.set('cimgs', imgs);
      const ps = ls.get('cposts', {}), id = 'c' + Date.now().toString(36);
      ps[id] = { ...p, imgs: ids, id, createdAt: Date.now() }; ls.set('cposts', ps); return id;
    },
    async cImg(id) { return ls.get('cimgs', {})[id] || ''; },
    async cDelete(post) { const ps = ls.get('cposts', {}); delete ps[post.id]; ls.set('cposts', ps); const im = ls.get('cimgs', {}); (post.imgs || []).forEach(i => delete im[i]); ls.set('cimgs', im); },
    async cPin(id, on) { const ps = ls.get('cposts', {}); if (ps[id]) ps[id].pinned = on; ls.set('cposts', ps); },
    async cMeta(post, uid) {
      const lk = ls.get('clikes', {})[post.id] || [], vt = ls.get('cvotes', {})[post.id] || {}, cm = ls.get('ccom', {})[post.id] || [];
      const votes = (post.poll || []).map((_, i) => Object.values(vt).filter(v => v === i).length);
      return { likes: lk.length, liked: lk.includes(uid), comments: cm.length, votes, myVote: uid in vt ? vt[uid] : null };
    },
    async cLike(pid, uid, on) { const a = ls.get('clikes', {}); const s = new Set(a[pid] || []); on ? s.add(uid) : s.delete(uid); a[pid] = [...s]; ls.set('clikes', a); },
    async cVote(pid, uid, opt) { const a = ls.get('cvotes', {}); a[pid] = a[pid] || {}; if (opt === null) delete a[pid][uid]; else a[pid][uid] = opt; ls.set('cvotes', a); },
    async cComments(pid) { return (ls.get('ccom', {})[pid] || []).slice().sort((a, b) => a.createdAt - b.createdAt); },
    async cComment(pid, c) { const a = ls.get('ccom', {}); (a[pid] = a[pid] || []).push({ ...c, id: 'm' + Date.now().toString(36), createdAt: Date.now() }); ls.set('ccom', a); },
    chatWatchList(uid, cb) { let t = 0; const run = () => DW.chatList(uid).then(cb).catch(() => {}); run(); t = setInterval(run, 1500); return () => clearInterval(t); },
    chatWatchMsgs(cid, cb) { let t = 0; const run = () => DW.chatMsgs(cid).then(cb).catch(() => {}); run(); t = setInterval(run, 1200); return () => clearInterval(t); },
    async cNote(n) { const a = ls.get('cnotes', {}), id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); a[id] = { ...n, id, at: Date.now() }; ls.set('cnotes', a); },
    cNotesWatch(uid, cb) { const run = () => cb(Object.values(ls.get('cnotes', {})).filter(n => n.to === uid).sort((a, b) => b.at - a.at)); run(); const t = setInterval(run, 1500); return () => clearInterval(t); },
    async cNoteDel(id) { const a = ls.get('cnotes', {}); delete a[id]; ls.set('cnotes', a); },
    async cSyncMembers() {},
    async chatUnread(uid) { return (await DW.chatList(uid)).filter(c => c.lastBy !== uid && c.lastAt > ((c.seen || {})[uid] || 0)).length; },
    async cJoin(me) { const m = ls.get('cmembers', {}); m[me.uid] = { name: me.name, role: me.role, at: (m[me.uid] || {}).at || Date.now() }; ls.set('cmembers', m); },
    async cMembers() { const m = ls.get('cmembers', {}); return Object.keys(m).map(uid => ({ uid, ...m[uid] })); },
    async cUserPosts(uid) { return Object.values(ls.get('cposts', {})).filter(p => p.uid === uid).sort((a, b) => b.createdAt - a.createdAt); },
    // ---- Хувийн чат (demo) ----
    chatId(a, b) { return [a, b].sort().join('_'); },
    async chatList(uid) { const c = ls.get('chats', {}); return Object.keys(c).filter(k => c[k].members.includes(uid)).map(k => ({ id: k, ...c[k] })).sort((a, b) => b.lastAt - a.lastAt); },
    async chatMsgs(cid) { return (ls.get('cmsgs', {})[cid] || []).slice(-150); },
    async chatSend(me, other, text) {
      const cid = DW.chatId(me.uid, other.uid), c = ls.get('chats', {}), now = Date.now();
      const cur = c[cid] || { members: [me.uid, other.uid].sort(), names: { [me.uid]: me.name, [other.uid]: other.name }, seen: {} };
      c[cid] = { ...cur, last: text.slice(0, 120), lastAt: now, lastBy: me.uid, seen: { ...cur.seen, [me.uid]: now } }; ls.set('chats', c);
      const m = ls.get('cmsgs', {}); (m[cid] = m[cid] || []).push({ id: 'm' + now.toString(36) + Math.random().toString(36).slice(2, 5), uid: me.uid, text, createdAt: now }); ls.set('cmsgs', m);
    },
    async chatSeen(cid, uid) { const c = ls.get('chats', {}); if (c[cid]) { c[cid].seen = { ...c[cid].seen, [uid]: Date.now() }; ls.set('chats', c); } },
    async cDelComment(pid, cid) { const a = ls.get('ccom', {}); a[pid] = (a[pid] || []).filter(c => c.id !== cid); ls.set('ccom', a); },
  };
  function seedQ() { const qs = {}; (window.DW_QSEED || []).forEach((q, i) => { const id = 'qs' + i; qs[id] = { ...q, id, published: true, createdAt: Date.now() + i, updatedAt: Date.now() }; }); if (Object.keys(qs).length) ls.set('questions', qs); return qs; }
  function seedDemo() { const ps = {}; (window.DW_SEED || []).forEach((p, i) => { const id = 'seed' + i; ps[id] = { ...p, id, published: true, createdAt: Date.now() - i * 864e5, updatedAt: Date.now() }; }); ls.set('posts', ps); return ps; }
}

// ---------------- Firebase backend ----------------
async function firebaseBackend(cfg) {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app); const db = F.getFirestore(app);
  auth.languageCode = 'mn';
  // Баталгаажуулсны дараа сайт руу буцах холбоос
  const verifyLink = () => ({ url: location.origin + base() + 'login/?verified=1' });
  const ms = v => (v && v.toMillis ? v.toMillis() : v || 0);
  const norm = d => { const x = d.data(); return { ...x, id: d.id, createdAt: ms(x.createdAt), paidAt: ms(x.paidAt), startAt: x.startAt ? ms(x.startAt) : null }; };
  const ensureProfile = async (u, extra = {}) => {
    const ref = F.doc(db, 'users', u.uid); const s = await F.getDoc(ref);
    if (!s.exists()) await F.setDoc(ref, { email: u.email, name: extra.name || u.displayName || '', phone: extra.phone || '', createdAt: F.serverTimestamp() });
  };
  return {
    mode: 'firebase',
    onAuth(f) { A.onAuthStateChanged(auth, u => f(u ? { uid: u.uid, email: u.email, name: u.displayName, verified: u.emailVerified } : null)); },
    async signUp({ email, password, name, phone }) {
      const r = await A.createUserWithEmailAndPassword(auth, email.trim(), password);
      await A.updateProfile(r.user, { displayName: name });
      await ensureProfile(r.user, { name, phone });
      try { await A.sendEmailVerification(r.user, verifyLink()); } catch (e) { console.warn('verify mail', e); }
    },
    async sendVerify() { await A.sendEmailVerification(auth.currentUser, verifyLink()); },
    // Хэрэглэгч имэйлээ баталгаажуулсан эсэхийг серверээс дахин шалгана
    async checkVerified() {
      const u = auth.currentUser; if (!u) return false;
      await u.reload(); if (u.emailVerified) await u.getIdToken(true);
      return u.emailVerified;
    },
    async signIn(email, password) { await A.signInWithEmailAndPassword(auth, email.trim(), password); },
    async signInGoogle() { const r = await A.signInWithPopup(auth, new A.GoogleAuthProvider()); await ensureProfile(r.user); },
    async resetPassword(email) { await A.sendPasswordResetEmail(auth, email.trim()); return true; },
    async signOut() { await A.signOut(auth); },
    async getProfile(uid) { const s = await F.getDoc(F.doc(db, 'users', uid)); return s.exists() ? { uid, ...s.data(), createdAt: ms(s.data().createdAt) } : null; },
    async saveProfile(uid, p) { await F.updateDoc(F.doc(db, 'users', uid), { name: p.name, phone: p.phone }); },
    async createEnrollment(e) {
      for (let i = 0; i < 5; i++) {
        const id = newCode();
        try {
          // rules: хэрэглэгч зөвхөн ШИНЭ баримт үүсгэнэ (update хориотой) → код давхцвал
          // setDoc нь update болж татгалзагдана → өөр код
          await F.setDoc(F.doc(db, 'enrollments', id), { ...e, status: 'unpaid', createdAt: F.serverTimestamp() });
          return { ...e, id, status: 'unpaid', createdAt: Date.now() };
        } catch (err) { if (err.code !== 'permission-denied' || i === 4) throw err; }
      }
      throw new Error('Код үүсгэж чадсангүй. Дахин оролдоно уу.');
    },
    async myEnrollments(uid) { const q = await F.getDocs(F.query(F.collection(db, 'enrollments'), F.where('uid', '==', uid))); return DW.chain(q.docs.map(norm).sort((a, b) => b.createdAt - a.createdAt)); },
    async getEnrollment(id) { const s = await F.getDoc(F.doc(db, 'enrollments', id)); return s.exists() ? norm(s) : null; },
    async saveTest(uid, r) { await F.addDoc(F.collection(db, 'users', uid, 'tests'), { ...r, createdAt: F.serverTimestamp() }); },
    async myTests(uid) { const q = await F.getDocs(F.collection(db, 'users', uid, 'tests')); return q.docs.map(norm).sort((a, b) => b.createdAt - a.createdAt); },
    async allEnrollments() { const q = await F.getDocs(F.collection(db, 'enrollments')); return DW.chain(q.docs.map(norm).sort((a, b) => b.createdAt - a.createdAt)); },
    async allUsers() { const q = await F.getDocs(F.collection(db, 'users')); return q.docs.map(d => ({ uid: d.id, ...d.data(), createdAt: ms(d.data().createdAt) })).sort((a, b) => b.createdAt - a.createdAt); },
    async setPaid(id, paid) { const cur0 = (await F.getDoc(F.doc(db, 'enrollments', id))).data(); const sib = DW.hasSibling({ ...cur0, id }, await DW.myEnrollments(cur0.uid)); const seat = sib ? 0 : paid && !cur0.startAt ? -1 : (!paid && cur0.startAt ? 1 : 0); await F.updateDoc(F.doc(db, 'enrollments', id), { status: paid ? 'paid' : 'unpaid', paidAmt: paid ? cur0.price : 0, startAt: paid ? (cur0.startAt || F.serverTimestamp()) : null, extraDays: paid ? (cur0.extraDays || 0) : 0, paidAt: paid ? F.serverTimestamp() : null, paidBy: paid ? 'admin' : null }); if (seat) await DW.seatMove(cur0.course, seat).catch(e => console.warn('seats', e)); },
    async adminSaveUser(uid, p) { await F.updateDoc(F.doc(db, 'users', uid), { name: p.name, phone: p.phone }); },
    async adminDeleteEnroll(id) { const r = F.doc(db, 'enrollments', id); const s = await F.getDoc(r); if (!s.exists()) return; const d = s.data(); if (d.startAt && !DW.hasSibling({ ...d, id }, await DW.myEnrollments(d.uid))) await DW.seatMove(d.course, 1).catch(e => console.warn('seats', e)); await F.deleteDoc(r); },
    // Сурагчийг хасах: бүртгэл, эрх, community гишүүнчлэл, цээжлэлтийн явц, профайл
    async adminRemoveUser(uid) {
      const q = await F.getDocs(F.query(F.collection(db, 'enrollments'), F.where('uid', '==', uid)));
      const back = new Set(q.docs.filter(d => d.data().startAt).map(d => d.data().course));
      for (const c of back) await DW.seatMove(c, 1).catch(e => console.warn('seats', e));
      for (const d of q.docs) await F.deleteDoc(d.ref);
      for (const [c, id] of [['access', uid], ['cmembers', uid], ['vstats', uid], ['teachers', uid], ['users', uid]]) await F.deleteDoc(F.doc(db, c, id)).catch(e => console.warn(c, e));
    },
    async adminEnroll(u, course, paid, x = {}) {
      const C = { ...DW.courses[course] };
      C.price = x.price || C.price;
      for (let i = 0; i < 5; i++) {
        const id = newCode();
        try {
          await F.setDoc(F.doc(db, 'enrollments', id), { uid: u.uid, email: u.email || '', name: u.name || '', phone: u.phone || '', course, courseName: C.name, price: C.price, time: 'Админ нэмсэн', level: '—', note: '', ...x, status: paid ? 'paid' : 'unpaid', paidAmt: paid ? C.price : 0, startAt: paid ? F.serverTimestamp() : null, createdAt: F.serverTimestamp(), paidAt: paid ? F.serverTimestamp() : null, paidBy: paid ? 'admin' : null });
          return id;
        } catch (err) { if (err.code !== 'permission-denied' || i === 4) throw err; }
      }
    },
    async adminUpdateEnroll(id, patch) { await F.updateDoc(F.doc(db, 'enrollments', id), patch); },
    async listTProfiles(all) {
      const col = F.collection(db, 'tprofiles');
      const q = await F.getDocs(all ? col : F.query(col, F.where('published', '==', true)));
      return q.docs.map(d => ({ ...d.data(), id: d.id, createdAt: ms(d.data().createdAt) })).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.createdAt - b.createdAt);
    },
    async getTProfile(id) { const s = await F.getDoc(F.doc(db, 'tprofiles', id)); return s.exists() ? { ...s.data(), id, createdAt: ms(s.data().createdAt) } : null; },
    async saveTProfile(t) {
      const { id, ...data } = t; data.updatedAt = F.serverTimestamp();
      if (id) { await F.updateDoc(F.doc(db, 'tprofiles', id), data); return id; }
      data.createdAt = F.serverTimestamp(); const r = await F.addDoc(F.collection(db, 'tprofiles'), data); return r.id;
    },
    async deleteTProfile(id) { await F.deleteDoc(F.doc(db, 'tprofiles', id)); },
    // ---- Үгийн чэллэнж ----
    async listWords() { return (await F.getDocs(F.collection(db, 'words'))).docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => a.order - b.order); },
    async addWords(arr) {
      for (let i = 0; i < arr.length; i += 400) {
        const b = F.writeBatch(db);
        arr.slice(i, i + 400).forEach((w, j) => b.set(F.doc(F.collection(db, 'words')), { kr: w.kr, mn: w.mn, ex: w.ex || '', order: Date.now() + i + j }));
        await b.commit();
      }
    },
    async deleteWord(id) { await F.deleteDoc(F.doc(db, 'words', id)); },
    async getVStats(uid) { const s = await F.getDoc(F.doc(db, 'vstats', uid)); return s.exists() ? s.data() : null; },
    async listVStats() { return (await F.getDocs(F.collection(db, 'vstats'))).docs.map(d => ({ ...d.data(), uid: d.id })); },
    async saveVStats(uid, d) { await F.setDoc(F.doc(db, 'vstats', uid), { ...d, updatedAt: F.serverTimestamp() }); },
    async getVMiss(uid) { const s = await F.getDoc(F.doc(db, 'vmiss', uid)); return s.exists() ? s.data() : null; },
    async listVMiss() { return (await F.getDocs(F.collection(db, 'vmiss'))).docs.map(d => ({ ...d.data(), uid: d.id })); },
    async saveVMiss(uid, name, words) { await F.setDoc(F.doc(db, 'vmiss', uid), { name: String(name || '').slice(0, 60), words, updatedAt: F.serverTimestamp() }); },
    // ---- Сэтгэгдэл ----
    async listReviews(all) {
      const col = F.collection(db, 'reviews');
      const q = all ? col : F.query(col, F.where('status', '==', 'approved'));
      return (await F.getDocs(q)).docs.map(norm).sort((a, b) => b.createdAt - a.createdAt);
    },
    async myReview(uid) { const s = await F.getDoc(F.doc(db, 'reviews', uid)); return s.exists() ? norm(s) : null; },
    async saveReview(uid, d) { await F.setDoc(F.doc(db, 'reviews', uid), { ...d, uid, status: 'pending', createdAt: F.serverTimestamp() }); },
    async setReviewStatus(id, status) { await F.updateDoc(F.doc(db, 'reviews', id), { status }); },
    async deleteReview(id) { await F.deleteDoc(F.doc(db, 'reviews', id)); },
    // ---- Анги, хуваарь, ирц ----
    async listClasses() { return (await F.getDocs(F.collection(db, 'classes'))).docs.map(norm).sort((a, b) => b.createdAt - a.createdAt); },
    async myClasses(uid) {
      const [a, b] = await Promise.all([
        F.getDocs(F.query(F.collection(db, 'classes'), F.where('teacherUid', '==', uid))),
        F.getDocs(F.query(F.collection(db, 'classes'), F.where('students', 'array-contains', uid)))]);
      const m = {}; [...a.docs, ...b.docs].forEach(d => { m[d.id] = norm(d); });
      return Object.values(m).sort((x, y) => y.createdAt - x.createdAt);
    },
    async saveClass(id, d) {
      if (id) { await F.setDoc(F.doc(db, 'classes', id), { ...d, updatedAt: F.serverTimestamp() }, { merge: true }); return id; }
      return (await F.addDoc(F.collection(db, 'classes'), { ...d, createdAt: F.serverTimestamp(), updatedAt: F.serverTimestamp() })).id;
    },
    async deleteClass(id) { await F.deleteDoc(F.doc(db, 'classes', id)); },
    async classAttendance(classId) { return (await F.getDocs(F.query(F.collection(db, 'attendance'), F.where('classId', '==', classId)))).docs.map(d => d.data()); },
    async myAttendance(uid) { return (await F.getDocs(F.query(F.collection(db, 'attendance'), F.where('uid', '==', uid)))).docs.map(d => d.data()); },
    async saveAttendance(classId, date, marks) {
      const ents = Object.entries(marks);
      for (let i = 0; i < ents.length; i += 400) {
        const b = F.writeBatch(db);
        ents.slice(i, i + 400).forEach(([uid, status]) => b.set(F.doc(db, 'attendance', classId + '_' + date + '_' + uid), { classId, date, uid, status, by: auth.currentUser.uid, at: F.serverTimestamp() }));
        await b.commit();
      }
    },
    async addPayment(id, amt) { const r = F.doc(db, 'enrollments', id); const s = await F.getDoc(r); const e = s.data(); const cur = e.paidAmt != null ? +e.paidAmt : (e.status === 'paid' ? +e.price : 0); await F.updateDoc(r, { status: 'paid', paidAmt: Math.min(+e.price, cur + Math.round(+amt)), paidAt: F.serverTimestamp(), paidBy: 'admin', ...(e.startAt ? {} : { startAt: F.serverTimestamp() }) }); if (!e.startAt && !DW.hasSibling({ ...e, id }, await DW.myEnrollments(e.uid))) await DW.seatMove(e.course, -1).catch(er => console.warn('seats', er)); },
    async cashReq(id, part) { return DW.api({ action: 'cash', id, part }); },
    async cashDecide(id, ok) { return DW.api({ action: ok ? 'cashok' : 'cashno', id }); },
    async extendDays(id, n) { const r = F.doc(db, 'enrollments', id); const e = (await F.getDoc(r)).data(); await F.updateDoc(r, { extraDays: (+e.extraDays || 0) + Math.round(+n) }); },
    watchRaw(what, uid, cb) {
      const col = F.collection(db, what === 'courses' ? 'courses' : 'enrollments');
      let first = true;
      return F.onSnapshot(uid ? F.query(col, F.where('uid', '==', uid)) : col, s => { if (first) { first = false; return; } if (!s.metadata.hasPendingWrites) cb(); }, e => console.warn('watch', e));
    },
    async listCourses() { const o = {}; (await F.getDocs(F.collection(db, 'courses'))).docs.forEach(d => { o[d.id] = d.data(); }); return o; },
    async deleteCourse(k) { await F.deleteDoc(F.doc(db, 'courses', k)); },
    async seatMove(k, d) {
      const c = DW.courses[k]; if (!c) return; const r = F.doc(db, 'courses', k), snap = await F.getDoc(r);
      const n = clampSeats((snap.exists() ? +snap.data().seats || 0 : +c.seats || 0) + d);
      if (snap.exists()) await F.updateDoc(r, { seats: n, updatedAt: F.serverTimestamp() });
      else await F.setDoc(r, { name: c.name, lvl: c.lvl || '', kr: c.kr || '', lines: c.lines || [], times: c.times || [], info: c.info || '', months: DW.courseMonths(c), prices: c.prices || {}, price: +c.price, seats: n, pop: !!c.pop, hidden: !!c.hidden, start: c.start || '', end: c.end || '', updatedAt: F.serverTimestamp() });
      c.seats = n;
    },
    async saveCourse(k, d) { await F.setDoc(F.doc(db, 'courses', k), { ...d, updatedAt: F.serverTimestamp() }); },
    async idToken() { return auth.currentUser ? auth.currentUser.getIdToken() : null; },
    async listPosts(all) {
      const col = F.collection(db, 'posts');
      const q = await F.getDocs(all ? col : F.query(col, F.where('published', '==', true)));
      return q.docs.map(d => ({ ...d.data(), id: d.id, createdAt: ms(d.data().createdAt), updatedAt: ms(d.data().updatedAt) })).sort((a, b) => b.createdAt - a.createdAt);
    },
    async getPost(id) { const s = await F.getDoc(F.doc(db, 'posts', id)); return s.exists() ? { ...s.data(), id, createdAt: ms(s.data().createdAt), updatedAt: ms(s.data().updatedAt) } : null; },
    async savePost(p) {
      const { id, ...data } = p; data.updatedAt = F.serverTimestamp();
      if (id) { await F.updateDoc(F.doc(db, 'posts', id), data); return id; }
      data.createdAt = F.serverTimestamp(); const r = await F.addDoc(F.collection(db, 'posts'), data); return r.id;
    },
    async deletePost(id) { await F.deleteDoc(F.doc(db, 'posts', id)); },
    async myAccess(uid) { const s = await F.getDoc(F.doc(db, 'access', uid)); return s.exists() ? s.data().courses || [] : []; },
    // Админ: төлбөр төлөгдсөн бүртгэлээс access/{uid}.courses-ийг шинэчилнэ
    async syncAccess(enrollments) {
      const want = {};
      enrollments.filter(e => DW.accessActive(e) && e.uid).forEach(e => { (want[e.uid] = want[e.uid] || new Set()).add(e.course); });
      const have = {}; (await F.getDocs(F.collection(db, 'access'))).docs.forEach(d => { have[d.id] = (d.data().courses || []).slice().sort().join(','); });
      const uids = new Set([...Object.keys(want), ...Object.keys(have)]);
      for (const uid of uids) {
        const c = [...(want[uid] || [])].sort();
        if (c.join(',') !== (have[uid] ?? null)) await F.setDoc(F.doc(db, 'access', uid), { courses: c, updatedAt: F.serverTimestamp() });
      }
    },
    async listLessons(all, courses = []) {
      const col = F.collection(db, 'lessons');
      const map = d => ({ ...d.data(), id: d.id, createdAt: ms(d.data().createdAt), updatedAt: ms(d.data().updatedAt) });
      if (all) return (await F.getDocs(col)).docs.map(map);
      if (!courses.length) return [];
      const res = await Promise.all([...courses, 'all'].map(c => F.getDocs(F.query(col, F.where('course', '==', c), F.where('published', '==', true)))));
      return res.flatMap(q => q.docs.map(map));
    },
    async saveLesson(p) {
      const { id, ...data } = p; data.updatedAt = F.serverTimestamp();
      if (id) { await F.updateDoc(F.doc(db, 'lessons', id), data); return id; }
      data.createdAt = F.serverTimestamp(); const r = await F.addDoc(F.collection(db, 'lessons'), data); return r.id;
    },
    async deleteLesson(id) { await F.deleteDoc(F.doc(db, 'lessons', id)); },
    async myProgress(uid) { return (await F.getDocs(F.collection(db, 'users', uid, 'progress'))).docs.map(d => d.id); },
    async setProgress(uid, id, done) { const r = F.doc(db, 'users', uid, 'progress', id); done ? await F.setDoc(r, { at: F.serverTimestamp() }) : await F.deleteDoc(r); },
    async listQuestions(all) {
      const col = F.collection(db, 'questions');
      const q = await F.getDocs(all ? col : F.query(col, F.where('published', '==', true)));
      return q.docs.map(d => ({ ...d.data(), id: d.id, createdAt: ms(d.data().createdAt), updatedAt: ms(d.data().updatedAt) })).sort((a, b) => a.createdAt - b.createdAt);
    },
    async saveQuestion(p) {
      const { id, ...data } = p; data.updatedAt = F.serverTimestamp();
      if (id) { await F.updateDoc(F.doc(db, 'questions', id), data); return id; }
      data.createdAt = F.serverTimestamp(); const r = await F.addDoc(F.collection(db, 'questions'), data); return r.id;
    },
    async deleteQuestion(id) { await F.deleteDoc(F.doc(db, 'questions', id)); },
    // ---------------- Community ----------------
    async listTeachers() { return (await F.getDocs(F.collection(db, 'teachers'))).docs.map(d => ({ uid: d.id, ...d.data() })); },
    async setTeacher(uid, on, info = {}) { const r = F.doc(db, 'teachers', uid); on ? await F.setDoc(r, { name: info.name || '', email: info.email || '', createdAt: F.serverTimestamp() }) : await F.deleteDoc(r); },
    async isTeacher(uid) { try { return (await F.getDoc(F.doc(db, 'teachers', uid))).exists(); } catch { return false; } },
    async cPosts() {
      const q = await F.getDocs(F.query(F.collection(db, 'cposts'), F.orderBy('createdAt', 'desc'), F.limit(60)));
      return q.docs.map(d => ({ ...d.data(), id: d.id, createdAt: ms(d.data().createdAt) || Date.now() }));
    },
    async cCreate(p) {
      const uid = auth.currentUser.uid;
      const ids = await Promise.all(p.imgs.map(async data => (await F.addDoc(F.collection(db, 'cimgs'), { uid, data, createdAt: F.serverTimestamp() })).id));
      const r = await F.addDoc(F.collection(db, 'cposts'), { ...p, uid, imgs: ids, createdAt: F.serverTimestamp() });
      return r.id;
    },
    async cImg(id) { const s = await F.getDoc(F.doc(db, 'cimgs', id)); return s.exists() ? s.data().data : ''; },
    async cDelete(post) {
      await F.deleteDoc(F.doc(db, 'cposts', post.id));
      await Promise.all((post.imgs || []).map(i => F.deleteDoc(F.doc(db, 'cimgs', i)).catch(() => {})));
    },
    async cPin(id, on) { await F.updateDoc(F.doc(db, 'cposts', id), { pinned: on }); },
    async cMeta(post, uid) {
      const base_ = F.doc(db, 'cposts', post.id);
      const [lc, cc, mine, votes] = await Promise.all([
        F.getCountFromServer(F.collection(base_, 'likes')), F.getCountFromServer(F.collection(base_, 'comments')),
        F.getDoc(F.doc(base_, 'likes', uid)), (post.poll || []).length ? F.getDocs(F.collection(base_, 'votes')) : null]);
      const v = (post.poll || []).map(() => 0); let myVote = null;
      if (votes) votes.docs.forEach(d => { const o = d.data().opt; if (v[o] !== undefined) v[o]++; if (d.id === uid) myVote = o; });
      return { likes: lc.data().count, liked: mine.exists(), comments: cc.data().count, votes: v, myVote };
    },
    async cLike(pid, uid, on) { const r = F.doc(db, 'cposts', pid, 'likes', uid); on ? await F.setDoc(r, { at: F.serverTimestamp() }) : await F.deleteDoc(r); },
    async cVote(pid, uid, opt) { const r = F.doc(db, 'cposts', pid, 'votes', uid); await F.deleteDoc(r).catch(() => {}); if (opt !== null) await F.setDoc(r, { opt, at: F.serverTimestamp() }); },
    async cComments(pid) {
      const q = await F.getDocs(F.collection(db, 'cposts', pid, 'comments'));
      return q.docs.map(d => ({ ...d.data(), id: d.id, createdAt: ms(d.data().createdAt) || Date.now() })).sort((a, b) => a.createdAt - b.createdAt);
    },
    async cComment(pid, c) { await F.addDoc(F.collection(db, 'cposts', pid, 'comments'), { ...c, uid: auth.currentUser.uid, createdAt: F.serverTimestamp() }); },
    async cDelComment(pid, cid) { await F.deleteDoc(F.doc(db, 'cposts', pid, 'comments', cid)); },
    chatWatchList(uid, cb, onErr) {
      return F.onSnapshot(F.query(F.collection(db, 'chats'), F.where('members', 'array-contains', uid)), snap => cb(snap.docs.map(d => {
        const x = d.data({ serverTimestamps: 'estimate' }), seen = {}; Object.keys(x.seen || {}).forEach(k => seen[k] = ms(x.seen[k]));
        return { ...x, seen, id: d.id, lastAt: ms(x.lastAt) || Date.now() };
      }).sort((a, b) => b.lastAt - a.lastAt)), e => onErr && onErr(e));
    },
    chatWatchMsgs(cid, cb, onErr) {
      return F.onSnapshot(F.query(F.collection(db, 'chats', cid, 'msgs'), F.orderBy('createdAt', 'desc'), F.limit(150)),
        snap => cb(snap.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return { ...x, id: d.id, createdAt: ms(x.createdAt) || Date.now() }; }).reverse()), e => onErr && onErr(e));
    },
    async cNote(n) { await F.addDoc(F.collection(db, 'cnotes'), { to: n.to, from: auth.currentUser.uid, fromName: String(n.fromName || '').slice(0, 80), pid: n.pid, at: F.serverTimestamp() }); },
    cNotesWatch(uid, cb, onErr) {
      return F.onSnapshot(F.query(F.collection(db, 'cnotes'), F.where('to', '==', uid)), snap => cb(snap.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return { ...x, id: d.id, at: ms(x.at) || Date.now() }; }).sort((a, b) => b.at - a.at)), e => onErr && onErr(e));
    },
    async cNoteDel(id) { await F.deleteDoc(F.doc(db, 'cnotes', id)); },
    async cSyncMembers() {
      const [acc, users, teachers, mem] = await Promise.all([F.getDocs(F.collection(db, 'access')), DW.allUsers(), DW.listTeachers(), F.getDocs(F.collection(db, 'cmembers'))]);
      const have = new Set(mem.docs.map(d => d.id)), isT = new Set(teachers.map(t => t.uid)), U = {}; users.forEach(u => { U[u.uid] = u; });
      const want = new Set([...acc.docs.filter(d => (d.data().courses || []).length).map(d => d.id), ...isT]);
      let n = 0;
      for (const uid of want) {
        if (have.has(uid)) continue; const u = U[uid] || teachers.find(t => t.uid === uid) || {};
        await F.setDoc(F.doc(db, 'cmembers', uid), { name: (u.name || (u.email || '').split('@')[0] || 'Гишүүн').slice(0, 80), role: isT.has(uid) ? 'teacher' : 'student', at: F.serverTimestamp() }); n++;
      }
      return n;
    },
    async chatUnread(uid) { return (await DW.chatList(uid)).filter(c => c.lastBy !== uid && c.lastAt > ((c.seen || {})[uid] || 0)).length; },
    async cJoin(me) {
      const r = F.doc(db, 'cmembers', me.uid), old = await F.getDoc(r);
      if (old.exists() && old.data().name === me.name && old.data().role === me.role) return;
      await F.setDoc(r, { name: me.name, role: me.role, at: old.exists() ? old.data().at : F.serverTimestamp() });
    },
    async cMembers() { return (await F.getDocs(F.collection(db, 'cmembers'))).docs.map(d => ({ ...d.data(), uid: d.id })); },
    async cUserPosts(uid) {
      const q = await F.getDocs(F.query(F.collection(db, 'cposts'), F.where('uid', '==', uid)));
      return q.docs.map(d => ({ ...d.data(), id: d.id, createdAt: ms(d.data().createdAt) || Date.now() })).sort((a, b) => b.createdAt - a.createdAt);
    },
    // ---- Хувийн чат ----
    chatId(a, b) { return [a, b].sort().join('_'); },
    async chatList(uid) {
      const q = await F.getDocs(F.query(F.collection(db, 'chats'), F.where('members', 'array-contains', uid)));
      return q.docs.map(d => { const x = d.data(), seen = {}; Object.keys(x.seen || {}).forEach(k => seen[k] = ms(x.seen[k])); return { ...x, seen, id: d.id, lastAt: ms(x.lastAt) || Date.now() }; }).sort((a, b) => b.lastAt - a.lastAt);
    },
    async chatMsgs(cid) {
      const q = await F.getDocs(F.query(F.collection(db, 'chats', cid, 'msgs'), F.orderBy('createdAt', 'desc'), F.limit(150)));
      return q.docs.map(d => ({ ...d.data(), id: d.id, createdAt: ms(d.data().createdAt) || Date.now() })).reverse();
    },
    async chatSend(me, other, text) {
      const cid = DW.chatId(me.uid, other.uid), ref = F.doc(db, 'chats', cid), snap = await F.getDoc(ref), last = text.slice(0, 120);
      if (snap.exists()) await F.updateDoc(ref, { last, lastAt: F.serverTimestamp(), lastBy: me.uid, ['seen.' + me.uid]: F.serverTimestamp() });
      else await F.setDoc(ref, { members: [me.uid, other.uid].sort(), names: { [me.uid]: me.name, [other.uid]: other.name }, last, lastAt: F.serverTimestamp(), lastBy: me.uid, seen: { [me.uid]: F.serverTimestamp() } });
      await F.addDoc(F.collection(db, 'chats', cid, 'msgs'), { uid: me.uid, text, createdAt: F.serverTimestamp() });
    },
    async chatSeen(cid, uid) { try { await F.updateDoc(F.doc(db, 'chats', cid), { ['seen.' + uid]: F.serverTimestamp() }); } catch (e) { /* чат үүсээгүй */ } },
  };
}

// ---------------- Public API ----------------
// YouTube холбоосоос видеоны ID-г гаргана (watch, youtu.be, shorts, embed, live)
const ytId = u => { const m = String(u || '').trim().match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/) || String(u || '').trim().match(/^([\w-]{11})$/); return m ? m[1] : ''; };
const sortLessons = l => l.slice().sort((a, b) => (+a.order || 0) - (+b.order || 0) || a.createdAt - b.createdAt);
// Зургийг JPEG болгон шахна (Firestore баримтын хязгаарт багтаана)
function imgData(file, maxPx = 1280, maxLen = 600000) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      let mx = maxPx, q = .78, out = '';
      for (let i = 0; i < 7; i++) {
        const k = Math.min(1, mx / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        out = c.toDataURL('image/jpeg', q);
        if (out.length < maxLen) break;
        mx = Math.round(mx * .8); q = Math.max(.5, q - .06);
      }
      URL.revokeObjectURL(url); res(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Зургийг уншиж чадсангүй.')); };
    img.src = url;
  });
}
const DW = { imgData, courses: COURSES, ytId, sortLessons, isAdminEmail, friendly, user: undefined, mode: 'demo' };
let backend;
DW.ready = (async () => {
  try { backend = C.FIREBASE ? await firebaseBackend(C.FIREBASE) : demoBackend(); }
  catch (e) { console.error('Firebase load failed, using demo', e); backend = demoBackend(); }
  DW.mode = backend.mode;
  Object.keys(backend).forEach(k => { if (typeof backend[k] === 'function' && k !== 'onAuth') DW[k] = (...a) => backend[k](...a); });
  // Админ засварласан сургалтын мэдээллийг (үнэ, хуваарь, суудал…) default дээр давхарлана
  try {
    const o = await Promise.race([backend.listCourses(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3500))]);
    Object.entries(o).forEach(([k, v]) => { COURSES[k] = Object.assign(COURSES[k] || {}, v); });
  } catch (e) { console.warn('courses', e.message || e); }
  await new Promise(res => { let first = true; backend.onAuth(u => { DW.user = u && { ...u, verified: u.verified !== false }; DW.isAdmin = !!u && isAdminEmail(u.email); paintNav(); document.dispatchEvent(new CustomEvent('dw:auth', { detail: u })); if (first) { first = false; res(); } }); });
  return DW;
})();

// Сургалтын мэдээлэл НЭГ эх сурвалжтай: сургалтын карт (үнэ, хугацаа, цаг)
const isTime = t => /\d{1,2}:\d{2}/.test(t);
DW.courseMonths = c => { if (+c.months) return +c.months; const w = String((c.lines || [])[0] || '').match(/(\d+)\s*долоо/); return w ? Math.max(1, Math.min(12, Math.round(w[1] / 4))) : 1; };
// Хугацаа бүрийн үнэ (сургалт бүрд админ бичнэ). Бичээгүй бол картын нэг үнэ
DW.courseTiers = c => { const L = Object.entries(c.prices || {}).map(([k, v]) => ({ m: +k.slice(1), price: +v })).filter(t => t.m > 0 && t.price > 0).sort((a, b) => a.m - b.m); return L.length ? L : [{ m: DW.courseMonths(c), price: +c.price }]; };
DW.courseTimes = c => (c.times && c.times.length ? c.times : (c.lines || []).filter(isTime));
DW.courseLines = c => (c.lines || []).filter(t => !isTime(t));
DW.paidAmt = e => e.paidAmt != null ? +e.paidAmt : (e.status === 'paid' ? +e.price : 0);
// Эрхийн хугацаа: төлсөн хэсэг × (хугацаа × 30 хоног) + админы нэмсэн хоног. Хуучин бүртгэл (хугацаагүй) хязгааргүй.
DW.accessUntil = e => { if (!e.startAt || !e.months || !(+e.price > 0)) return null; const f = Math.min(1, DW.paidAmt(e) / +e.price); return Math.max(+e.startAt, e.from || 0) + (Math.round(f * e.months * 30) + (+e.extraDays || 0)) * 86400000; };
DW.accessActive = e => { if (e.status !== 'paid') return false; const u = DW.accessUntil(e); return u == null || u > Date.now(); };
DW.daysLeft = e => { const u = DW.accessUntil(e); return u == null ? null : Math.ceil((u - Date.now()) / 86400000); };
DW.balance = e => Math.max(0, (+e.price || 0) - DW.paidAmt(e));
// Сунгалт: нэг сурагчийн нэг сургалтын дараагийн бүртгэл өмнөхийн хугацаа дуусахаас үргэлжилнэ (from)
DW.chain = list => {
  const last = {};
  list.filter(e => e.status === 'paid' && e.startAt && e.months).sort((a, b) => a.startAt - b.startAt || a.createdAt - b.createdAt).forEach(e => {
    const k = e.uid + '|' + e.course, p = last[k];
    if (p) { const u = DW.accessUntil(p); if (u > e.startAt) e.from = u; p.next = true; }
    last[k] = e;
  });
  return list;
};
// Идэвхтэй өөр төлбөртэй бүртгэлтэй юу (сунгалт суудал дахин эзлэхгүй)
DW.hasSibling = (e, list) => DW.chain(list).some(x => x.id !== e.id && x.uid === e.uid && x.course === e.course && x.startAt && DW.accessActive(x));

// Өгөгдөл өөрчлөгдмөгц хуудсыг дахин ачаалалгүй шинэчилнэ. what: 'courses' | 'enroll' (uid өгвөл зөвхөн түүний)
DW.watch = (what, cb, uid) => {
  let t = 0;
  return DW.watchRaw(what, uid, () => { clearTimeout(t); t = setTimeout(async () => {
    try {
      if (what === 'courses') Object.entries(await DW.listCourses()).forEach(([k, v]) => { DW.courses[k] = Object.assign(DW.courses[k] || {}, v); });
      await cb();
    } catch (e) { console.warn('watch', e); }
  }, 400); });
};

// Нэвтрээгүй бол login руу (буцаж ирэх хаягтай)
DW.requireUser = async () => {
  await DW.ready;
  const next = encodeURIComponent(location.pathname + location.search);
  if (!DW.user) { location.replace(base() + 'login/?next=' + next); return new Promise(() => {}); }
  if (!DW.user.verified) { location.replace(base() + 'login/?verify=1&next=' + next); return new Promise(() => {}); }
  return DW.user;
};

// ---------------- QPay (Apps Script) ----------------
DW.payEnabled = !!C.API_URL;
DW.api = async body => {
  const r = await fetch(C.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...body, idToken: await DW.idToken() }) });
  const j = await r.json(); if (!j.ok) throw new Error(j.error || 'API error'); return j;
};


// ---------------- Хуваарь: хичээлийн өдрүүд ----------------
DW.DAYS = ['Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба', 'Ням'];
DW.ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
DW.today = () => DW.ymd(new Date());
const parseYmd = t => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d); };
// Ангийн хичээл болох өдрүүд (эхлэх өдрөөс `to` хүртэл, days: 1=Даваа … 7=Ням)
DW.lessonDates = (c, to, max = 400) => {
  const out = []; if (!c.start || !(c.days || []).length) return out;
  const end = parseYmd(to || DW.today()), stop = c.end && c.end < (to || DW.today()) ? parseYmd(c.end) : end;
  for (let d = parseYmd(c.start); d <= stop && out.length < max; d.setDate(d.getDate() + 1)) { const wd = d.getDay() || 7; if (c.days.includes(wd)) out.push(DW.ymd(d)); }
  return out;
};
DW.nextLesson = c => {
  if (!c.start || !(c.days || []).length || c.status === 'done') return null;
  const d = new Date(); const t0 = DW.today(); const st = parseYmd(c.start); if (st > d) d.setTime(st.getTime());
  for (let i = 0; i < 400; i++) { const wd = d.getDay() || 7; const k = DW.ymd(d); if (c.days.includes(wd) && (!c.end || k <= c.end) && k >= t0) return k; d.setDate(d.getDate() + 1); }
  return null;
};
// ---------------- Үгийн чэллэнж: өдрийн үгс, оноо, цол ----------------
DW.dayNo = (t = DW.today()) => { const [y, m, d] = t.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
DW.dailyWords = (bank, t) => { const n = bank.length, k = Math.min(10, n); const o = []; for (let i = 0; i < k; i++) o.push(bank[(DW.dayNo(t) * 10 + i) % n]); return o; };
DW.weekKey = (t = DW.today()) => { const d = parseYmd(t); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return DW.ymd(d); };
DW.TITLES = [[0, 'Эхлэгч', '🌱'], [30, 'Нэвтрүүлэгч', '📘'], [100, 'Үгийн анчин', '🏹'], [250, 'Мэргэн', '🦉'], [500, 'Мастер', '🎖️'], [1000, 'Аварга', '👑']];
DW.titleOf = w => { let i = 0; DW.TITLES.forEach((t, k) => { if (w >= t[0]) i = k; }); return { i, t: DW.TITLES[i], next: DW.TITLES[i + 1] || null }; };
// Тэмдэг (badge): статистикаас шууд тооцоолно, тусдаа өгөгдөл хадгалахгүй
DW.BADGES = [
  { ic: '🚀', n: 'Эхний алхам', d: 'Эхний чэллэнжээ дуусгах', f: s => s.days >= 1 },
  { ic: '🔥', n: '3 өдөр дараалсан', d: '3 өдөр дараалан цээжлэх', f: s => s.streak >= 3 },
  { ic: '⚡', n: '7 өдөр дараалсан', d: '7 өдөр дараалан цээжлэх', f: s => s.streak >= 7 },
  { ic: '📚', n: '10 өдөр', d: 'Нийт 10 өдөр цээжлэх', f: s => s.days >= 10 },
  { ic: '🏅', n: '100 оноо', d: '100 оноо цуглуулах', f: s => s.points >= 100 },
  { ic: '💎', n: '500 оноо', d: '500 оноо цуглуулах', f: s => s.points >= 500 }
];
DW.badgesOf = s => DW.BADGES.map(b => ({ ic: b.ic, n: b.n, d: b.d, got: !!s && !!b.f(s) }));
DW.curStreak = s => { if (!s) return 0; const y = new Date(); y.setDate(y.getDate() - 1); return (s.lastDay === DW.today() || s.lastDay === DW.ymd(y)) ? s.streak : 0; };
DW.badgeRow = s => `<div class="bdg">${DW.badgesOf(s).map(b => `<span class="bdg__i ${b.got ? 'got' : ''}" title="${DW.esc(b.n + ' — ' + b.d)}"><i>${b.ic}</i><small>${DW.esc(b.n)}</small></span>`).join('')}</div>`;
// Өдрийн чэллэнж дуусахад статистикийг шинэчилнэ. Нэг өдөрт зөвхөн нэг удаа оноо өгнө.
DW.vocabFinish = async (uid, name, correct, total) => {
  const today = DW.today(), y = parseYmd(today); y.setDate(y.getDate() - 1);
  const st = (await DW.getVStats(uid)) || { points: 0, words: 0, streak: 0, days: 0, lastDay: '', wk: '', wkPts: 0, mo: '', moPts: 0 };
  if (st.lastDay === today) return { done: true, st };
  const streak = st.lastDay === DW.ymd(y) ? st.streak + 1 : 1;
  const pts = correct * 10 + (correct === total && total > 0 ? 20 : 0) + Math.min(streak, 7) * 5;
  const wk = DW.weekKey(today), mo = today.slice(0, 7);
  const n = { name: String(name || 'Сурагч').slice(0, 60), points: st.points + pts, words: st.words + correct, streak, days: st.days + 1, lastDay: today, wk, wkPts: (st.wk === wk ? st.wkPts : 0) + pts, mo, moPts: (st.mo === mo ? st.moPts : 0) + pts };
  await DW.saveVStats(uid, n); return { done: false, pts, st: n, streakBonus: Math.min(streak, 7) * 5 };
};
DW.ATT = { p: 'Ирсэн', l: 'Хоцорсон', e: 'Чөлөөтэй', a: 'Тасалсан' };
// Ирцийн хувь: ирсэн + хоцорсон + чөлөөтэй (хүндэтгэх шалтгаантай)-г ирцэд тооцохгүй, ирсэн/хоцорсон л тооцно
DW.attPct = recs => { const n = recs.length; if (!n) return null; return Math.round(recs.filter(r => r.status === 'p' || r.status === 'l').length / n * 100); };

// ---------------- helpers ----------------
function base() { const m = location.pathname.match(/^(.*?\/dreamway\/)/); return m ? m[1] : '/'; }
DW.base = base;
DW.money = n => '₮' + Math.round(+n || 0).toLocaleString('en-US');
DW.date = t => { if (!t) return '—'; const d = new Date(t); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); };
DW.esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
DW.initials = u => (u && (u.name || u.email || '?')).trim().charAt(0).toUpperCase();

// Community-ийн эрх: 'admin' | 'teacher' | 'student' (төлбөр төлсөн) | null
DW.myRole = async () => {
  await DW.ready; const u = DW.user; if (!u || !u.verified) return null;
  if (await DW.isTeacher(u.uid)) return 'teacher';
  if (DW.isAdmin) return 'admin';
  try { return (await DW.myAccess(u.uid)).length ? 'student' : null; } catch { return null; }
};
DW.ROLES = { admin: 'Админ', teacher: 'Багш', student: 'Сурагч' };
DW.CCATS = { news: '📢 Мэдэгдэл', q: '❓ Асуулт', practice: '✍️ Дасгал', free: '💬 Чөлөөт' };
DW.ago = t => { const s = Math.max(0, (Date.now() - t) / 1000); if (s < 60) return 'дөнгөж сая'; if (s < 3600) return Math.floor(s / 60) + ' мин'; if (s < 86400) return Math.floor(s / 3600) + ' цаг'; if (s < 604800) return Math.floor(s / 86400) + ' өдөр'; return DW.date(t); };

DW.SECTIONS = { reading: 'Уншлага', listening: 'Сонсгол' };
DW.CATS = { lesson: 'Хичээл', exam: 'Шалгалтын жишээ', pdf: 'PDF материал', news: 'Мэдээ' };
// Google Drive холбоосыг embed хэлбэрт
DW.embedUrl = u => { if (!u) return ''; const y = /youtu/.test(u) ? ytId(u) : ''; if (y) return `https://www.youtube-nocookie.com/embed/${y}?rel=0&modestbranding=1&playsinline=1`; const m = String(u).match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/); return m ? `https://drive.google.com/file/d/${m[1]}/preview` : u; };
// Энгийн markup: ## гарчиг, - жагсаалт, | хүснэгт |, **тод**
// Цээжлэлтийн алдсан үгс: буруу хариулбал n+1, зөв хариулбал жагсаалтаас хасна (дахин сурсан)
DW.vocabMiss = async (uid, name, results) => {
  const cur = (await DW.getVMiss(uid).catch(() => null)) || { words: {} }, W = { ...(cur.words || {}) };
  results.forEach(r => { if (r.good) delete W[r.w.id]; else W[r.w.id] = { kr: String(r.w.kr).slice(0, 60), mn: String(r.w.mn).slice(0, 100), n: ((W[r.w.id] && W[r.w.id].n) || 0) + 1, at: DW.today() }; });
  const keys = Object.keys(W); if (keys.length > 200) keys.sort((a, b) => (W[a].at < W[b].at ? -1 : 1)).slice(0, keys.length - 200).forEach(k => delete W[k]);
  await DW.saveVMiss(uid, name, W);
};
DW.render = txt => {
  const inl = t => DW.esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const out = []; let list = null, table = null, para = [];
  const flush = () => { if (para.length) out.push('<p>' + para.map(inl).join('<br>') + '</p>'); para = []; if (list) out.push('<ul>' + list.join('') + '</ul>'); list = null; if (table) out.push('<div class="tblw"><table>' + table.map((r, i) => '<tr>' + r.map(c => i ? `<td>${inl(c)}</td>` : `<th>${inl(c)}</th>`).join('') + '</tr>').join('') + '</table></div>'); table = null; };
  String(txt || '').split('\n').forEach(raw => {
    const l = raw.trimEnd();
    if (!l.trim()) return flush();
    // Тусдаа мөрөнд бичсэн холбоосыг шууд оруулна: YouTube → видео, Drive видео/PDF → iframe, зураг → зураг
    const solo = l.trim().match(/^(https?:\/\/\S+)$/);
    if (solo) {
      const u = solo[1], id = /youtu/.test(u) ? ytId(u) : '', dr = /drive\.google\.com\/(?:file\/d\/|open\?id=)/.test(u);
      const media = id ? `<div class="video emb"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1" title="YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`
        : dr ? `<div class="video emb"><iframe src="${DW.esc(DW.embedUrl(u))}" title="Drive" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe></div>`
        : /\.(png|jpe?g|webp|gif)(\?\S*)?$/i.test(u) ? `<img class="emb-img" src="${DW.esc(u)}" alt="" loading="lazy">` : '';
      if (media) { flush(); out.push(media); return; }
    }
    if (/^##\s/.test(l)) { flush(); out.push('<h3>' + inl(l.replace(/^##\s+/, '')) + '</h3>'); return; }
    if (/^[-•]\s/.test(l)) { if (para.length || table) flush(); (list = list || []).push('<li>' + inl(l.replace(/^[-•]\s+/, '')) + '</li>'); return; }
    if (/^\|.*\|$/.test(l)) { if (para.length || list) flush(); if (/^\|[\s:-]+\|/.test(l) && /^[|\s:-]+$/.test(l)) return; (table = table || []).push(l.slice(1, -1).split('|').map(c => c.trim())); return; }
    if (list || table) flush(); para.push(l);
  });
  flush(); return out.join('');
};

// Nav: [data-auth] холбоосыг нэвтэрсэн эсэхээр солино
// Нэвтрэлт сэргээгдэхээс өмнө толгой хэсэгт «Нэвтрэх» түр гялсхаад байхгүйн тулд
// auth бэлэн болтол товчийг нуух (4 сек-д бэлэн болохгүй бол ямар ч тохиолдолд харуулна).
setTimeout(() => document.documentElement.classList.add('auth-ready'), 4000);
// «Мессеж» холбоос + уншаагүй тоо (бүх хуудсанд, шууд шинэчлэгдэнэ). Community-ийн гишүүн биш бол нуугдана
let MSG_UN = null, MSG_UID = null;
function msgNav() {
  document.querySelectorAll('.nav__links, .menu').forEach(n => {
    let m = n.querySelector('[data-msg]');
    if (DW.user && !m && !/\/messages\/?$/.test(location.pathname + '')) { /* үргэлж харуулна */ }
    if (DW.user && !m) { m = document.createElement('a'); m.dataset.msg = ''; m.href = base() + 'messages/'; m.className = 'nav__m hidden'; m.innerHTML = 'Мессеж<i class="nvb hidden"></i>'; const c = n.querySelector('[data-com]'); c ? c.after(m) : n.append(m); }
    if (!DW.user && m) m.remove();
  });
  if (!DW.user) { if (MSG_UN) MSG_UN(); MSG_UN = null; MSG_UID = null; return; }
  if (MSG_UID === DW.user.uid) return;
  if (MSG_UN) MSG_UN(); MSG_UID = DW.user.uid; const uid = DW.user.uid;
  const paint = L => {
    const n = L.filter(c => c.lastBy !== uid && c.lastAt > ((c.seen || {})[uid] || 0)).length;
    document.querySelectorAll('[data-msg]').forEach(a => { a.classList.remove('hidden'); const b = a.querySelector('.nvb'); b.textContent = n; b.classList.toggle('hidden', !n); });
    document.dispatchEvent(new CustomEvent('dw:unread', { detail: n }));
  };
  try {
    DW.cNotesWatch(uid, L => document.querySelectorAll('[data-com]').forEach(a => { let b = a.querySelector('.nvb'); if (!b) { b = document.createElement('i'); b.className = 'nvb hidden'; a.append(b); } b.textContent = L.length; b.classList.toggle('hidden', !L.length); }), () => {});
  } catch (e) { /* гишүүн биш */ }
  try { MSG_UN = DW.chatWatchList(uid, paint, () => { document.querySelectorAll('[data-msg]').forEach(a => a.classList.add('hidden')); }); } catch (e) { /* гишүүн биш */ }
}
function paintNav() {
  document.documentElement.classList.add('auth-ready');
  setTimeout(msgNav, 0);
  // Нэвтэрсэн үед дээд цэсний «Бүртгүүлэх» (сургалтад бүртгүүлэх) товчийг тохируулна: админд нууна
  document.querySelectorAll('.nav__cta .btn--accent[href$="enroll/"], .menu .btn--accent[href$="enroll/"]').forEach(a => {
    a.classList.toggle('hidden', !!DW.isAdmin);
    a.textContent = DW.user ? 'Сургалт сонгох' : 'Бүртгүүлэх';
  });
  // Нэвтэрсэн хэрэглэгчид дээд цэсэнд «Community» холбоос
  document.querySelectorAll('.nav__links, .menu').forEach(n => {
    let c = n.querySelector('[data-com]');
    if (DW.user && !c) { c = document.createElement('a'); c.dataset.com = ''; c.href = base() + 'community/'; c.textContent = 'Community'; const m = n.querySelector('[href$="materials/"]'); m ? m.after(c) : n.append(c); }
    if (!DW.user && c) c.remove();
  });
  // «Гарах» — бүх хуудсанд (дээд цэс + утасны цэс), админ ч өөр данс руу сэлгэх боломжтой
  document.querySelectorAll('.nav__cta, .menu').forEach(n => {
    let o = n.querySelector('[data-out]');
    if (DW.user && !o) {
      o = document.createElement('a'); o.dataset.out = ''; o.href = '#'; o.textContent = 'Гарах'; o.className = n.classList.contains('menu') ? '' : 'nav__out';
      o.onclick = async ev => { ev.preventDefault(); if (!confirm('Системээс гарах уу?')) return; await DW.signOut(); location.replace(base()); };
      const a = n.querySelector('[data-auth]'); a ? a.after(o) : n.append(o);
    }
    if (!DW.user && o) o.remove();
  });
  document.querySelectorAll('[data-auth]').forEach(a => {
    const u = DW.user;
    if (u) { a.href = base() + (DW.isAdmin ? 'admin/' : 'account/'); a.innerHTML = a.dataset.auth === 'menu' ? (DW.isAdmin ? 'Админ' : 'Миний хуудас') : `<span class="av">${DW.esc(DW.initials(u))}</span><span>${DW.isAdmin ? 'Админ' : 'Миний хуудас'}</span>`; a.classList.add('is-in'); }
    else { a.href = base() + 'login/'; a.innerHTML = a.dataset.auth === 'menu' ? 'Нэвтрэх' : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg><span>Нэвтрэх</span>'; a.classList.remove('is-in'); }
  });
}

window.DW = DW;
export default DW;
