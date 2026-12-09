// Шүр урлан — админ самбарын өгөгдлийн давхарга.
// SU_CONFIG.FIREBASE байвал Firebase Auth + Firestore, үгүй бол ДЕМО (localStorage).
// Захиалга, зураг байршуулалт → Apps Script (SU_CONFIG.API_URL).
window.SUA = (() => {
const C = window.SU_CONFIG || {};
const SU = window.SU;
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const OWNERS = (C.OWNERS || []).map(e => e.toLowerCase());
const low = e => String(e || '').trim().toLowerCase();

const ERR = {
  'auth/invalid-email': 'Имэйл хаяг буруу байна.',
  'auth/invalid-credential': 'Имэйл эсвэл нууц үг буруу байна.',
  'auth/wrong-password': 'Имэйл эсвэл нууц үг буруу байна.',
  'auth/user-not-found': 'Имэйл эсвэл нууц үг буруу байна.',
  'auth/too-many-requests': 'Олон удаа оролдлоо. Түр хүлээгээд дахин оролдоно уу.',
  'auth/network-request-failed': 'Интернэт холболтоо шалгана уу.',
  'auth/email-already-in-use': 'Энэ имэйлээр акаунт аль хэдийн байна. Зөвхөн эрх нэмэгдлээ — тэр хүн өөрийн нууц үгээр нэвтэрнэ.',
  'auth/weak-password': 'Нууц үг хамгийн багадаа 6 тэмдэгт байна.',
  'permission-denied': 'Танд энэ үйлдлийг хийх эрх алга.',
  'no-access': 'Энэ акаунтад админ самбарын эрх алга. Эзэнтэй холбогдоно уу.',
};
const friendly = e => ERR[e && e.code] || ERR[e && e.message] || (e && e.message) || 'Алдаа гарлаа. Дахин оролдоно уу.';
const fail = code => { const e = new Error(code); e.code = code; throw e; };

// ---------- туслах ----------
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', ө: 'u', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ү: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const slug = s => String(s || '').toLowerCase().split('').map(c => TR[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'product';

// Зургийг браузер дээр 1600px JPEG болгож шахна (≈150–350KB)
function compress(file, max = 1600, q = .84) {
  return new Promise((res, rej) => {
    const im = new Image(), url = URL.createObjectURL(file);
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
    };
    im.onerror = () => rej(new Error('Зургийг уншиж чадсангүй'));
    im.src = url;
  });
}

// Суурь (одоогийн сайтын) бүтээгдэхүүнийг Firestore-ийн бүтэц рүү
function toDoc(p, i) {
  const sizes = p.sizes || SU.SIZES;
  return { nameMn: p.mn[0], nameEn: p.en[0], descMn: p.mn[1], descEn: p.en[1], cat: p.cat, imgs: p.imgs.slice(),
    sizes: sizes.slice(), sizesEn: sizes.map((s, k) => (p.sizesEn && p.sizesEn[k]) || ''), prices: sizes.map((s, k) => SU.priceOf(p, k)),
    order: i, visible: true };
}
const defaults = () => Object.fromEntries(SU.DEFAULT_PRODUCTS.map((p, i) => [p.id, toDoc(p, i)]));
// Одоогийн I18N-ээс засах боломжтой текстүүдийн анхны утга (hero.title → *налуу*, мөр)
function defaultTexts() {
  const un = v => String(v).replace(/<br\s*\/?>/g, '\n').replace(/<em>(.*?)<\/em>/g, '*$1*');
  const o = { mn: {}, en: {} };
  ['mn', 'en'].forEach(l => SU.TEXT_KEYS.forEach(k => { o[l][k] = un(SU.I18N[l][k] || ''); }));
  return o;
}
const defaultSettings = () => ({ shipUB: C.SHIP_UB ?? 5000, branch: { name: '', address: '', hours: '', phone: '', map: '', ...(C.BRANCH || {}) },
  bank: { name: '', account: '', holder: '', ...(C.BANK || {}) }, texts: defaultTexts() });

// Apps Script рүү (захиалга, зураг)
async function api(body) {
  if (!C.API_URL) fail('API_URL тохируулаагүй байна');
  const r = await fetch(C.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!j.ok) fail(j.error || 'Сервер алдаа');
  return j;
}

// ---------------- DEMO ----------------
function demoBackend() {
  const ls = { get(k, d) { try { return JSON.parse(localStorage.getItem('sua_' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('sua_' + k, JSON.stringify(v)); } catch {} } };
  if (!ls.get('staff')) ls.set('staff', { 'owner@demo.mn': { name: 'Эзэн (демо)', role: 'owner', pw: 'demo1234', createdAt: Date.now() }, 'staff@demo.mn': { name: 'Ажилтан (демо)', role: 'staff', pw: 'demo1234', createdAt: Date.now() } });
  if (!ls.get('products')) ls.set('products', defaults());
  if (!ls.get('orders')) ls.set('orders', demoOrders());
  let subs = [];
  const me = () => { const e = ls.get('session', null), s = e && ls.get('staff', {})[e]; return s ? { email: e, name: s.name, role: s.role } : null; };
  const emit = () => subs.forEach(f => f(me()));
  const guardOwner = () => { if (me()?.role !== 'owner') fail('permission-denied'); };
  return {
    mode: 'demo',
    onAuth(f) { subs.push(f); setTimeout(() => f(me()), 0); },
    async signIn(email, pw) { const s = ls.get('staff', {})[low(email)]; if (!s || s.pw !== pw) fail('auth/invalid-credential'); ls.set('session', low(email)); emit(); },
    async signOut() { ls.set('session', null); emit(); },
    async resetPassword() { return true; },
    async listProducts() { return Object.entries(ls.get('products', {})).map(([id, d]) => ({ id, ...d })).sort((a, b) => a.order - b.order); },
    async saveProduct(id, d) { const ps = ls.get('products', {}); ps[id] = { ...d, updatedBy: me().email }; ls.set('products', ps); },
    async deleteProduct(id) { guardOwner(); const ps = ls.get('products', {}); delete ps[id]; ls.set('products', ps); },
    async seedProducts() { ls.set('products', defaults()); },
    async getSettings() { return { ...defaultSettings(), ...ls.get('settings', {}) }; },
    async saveSettings(s) { guardOwner(); ls.set('settings', s); },
    async listStaff() { return Object.entries(ls.get('staff', {})).map(([email, s]) => ({ email, name: s.name, role: s.role, createdAt: s.createdAt })); },
    async addStaff({ email, name, role, password }) {
      guardOwner(); email = low(email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail('auth/invalid-email');
      if (password.length < 6) fail('auth/weak-password');
      const st = ls.get('staff', {}); st[email] = { name, role, pw: password, createdAt: Date.now() }; ls.set('staff', st);
    },
    async updateStaff(email, p) { guardOwner(); const st = ls.get('staff', {}); Object.assign(st[email], p); ls.set('staff', st); },
    async removeStaff(email) { guardOwner(); if (email === me().email) fail('Өөрийгөө хасах боломжгүй'); const st = ls.get('staff', {}); delete st[email]; ls.set('staff', st); },
    async upload(file) { return compress(file, 1200, .8); },
    async orders() { return ls.get('orders', []); },
    async setStage(code, stage) { const os = ls.get('orders', []); const o = os.find(x => x.code === code); o.stage = stage; ls.set('orders', os); },
    async markPaid(code) { const os = ls.get('orders', []); const o = os.find(x => x.code === code); o.status = 'Төлөгдсөн ✓ (данс)'; ls.set('orders', os); },
  };
}
function demoOrders() {
  const d = n => new Date(Date.now() - n * 36e5).toISOString();
  return [
    { code: 'SU7KQ2', date: d(2), status: 'Төлөгдсөн ✓ (QPay)', stage: 'Шинэ', name: 'Сарангэрэл', phone: '99112233', phone2: '', email: 'saraa@gmail.com', items: 'Алтан медальон (M) × 1', qty: 1, sub: 380000, ship: 5000, total: 385000, method: 'Хүргүүлэх', district: 'Баянзүрх', address: '26-р хороо, 52-р байр, 3 орц, 45 тоот', note: '' },
    { code: 'SUM4PX', date: d(9), status: 'Төлөгдсөн ✓ (QPay)', stage: 'Бэлдэж байна', name: 'Бат-Эрдэнэ', phone: '88004455', phone2: '', email: '', items: 'Хатан гэр бүлийн сет (Аав) × 1, Хатан гэр бүлийн сет (Ээж) × 1, Хатан гэр бүлийн сет (Хүүхэд) × 2', qty: 4, sub: 1090000, ship: 0, total: 1090000, method: 'Очиж авах', district: '', address: '', note: 'Цагаан сараас өмнө авмаар байна' },
    { code: 'SUZ9TB', date: d(26), status: 'Төлсөн гэж мэдэгдсэн — шалгах', stage: 'Шинэ', name: 'Номин', phone: '95556677', phone2: '', email: '', items: 'Цагаан гялтгар (S) × 1', qty: 1, sub: 180000, ship: 'Унаанд тохирно', total: 180000, method: 'Хүргүүлэх', district: 'Орон нутаг', address: 'Дархан, 11-р баг', note: '' },
    { code: 'SUH3WD', date: d(50), status: 'Төлөгдсөн ✓ (QPay)', stage: 'Хүргэсэн', name: 'Анужин', phone: '91234567', phone2: '', email: 'anu@gmail.com', items: 'Мананцар эрвээхэй (L) × 1', qty: 1, sub: 320000, ship: 5000, total: 325000, method: 'Хүргүүлэх', district: 'Хан-Уул', address: '15-р хороо, Зайсан', note: '' },
    { code: 'SUQ8RN', date: d(75), status: 'Төлөгдөөгүй', stage: 'Шинэ', name: 'Тэмүүлэн', phone: '80112233', phone2: '', email: '', items: 'Шаргал эрвээхэй (M) × 1', qty: 1, sub: 290000, ship: 5000, total: 295000, method: 'Хүргүүлэх', district: 'Сүхбаатар', address: '1-р хороо', note: '' },
  ];
}

// ---------------- Firebase ----------------
async function firebaseBackend(cfg) {
  const [{ initializeApp, deleteApp }, A, F] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
  const app = initializeApp(cfg), auth = A.getAuth(app), db = F.getFirestore(app);
  auth.languageCode = 'mn';
  let role = null;
  const meOf = async u => {
    if (!u) return null;
    const email = low(u.email);
    if (OWNERS.includes(email)) role = { role: 'owner', name: u.displayName || 'Эзэн' };
    else { const s = await F.getDoc(F.doc(db, 'staff', email)).catch(() => null); role = s && s.exists() ? s.data() : null; }
    return role ? { email, name: role.name || email, role: role.role } : { email, denied: true };
  };
  const by = () => low(auth.currentUser && auth.currentUser.email);
  const token = () => auth.currentUser.getIdToken();
  return {
    mode: 'firebase',
    onAuth(f) { A.onAuthStateChanged(auth, async u => f(await meOf(u))); },
    async signIn(email, pw) { await A.signInWithEmailAndPassword(auth, email.trim(), pw); },
    async signOut() { await A.signOut(auth); },
    async resetPassword(email) { await A.sendPasswordResetEmail(auth, email.trim(), { url: location.href.split('?')[0] }); return true; },
    async listProducts() { const q = await F.getDocs(F.collection(db, 'products')); return q.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.order - b.order); },
    async saveProduct(id, d) { const { updatedAt, ...x } = d; await F.setDoc(F.doc(db, 'products', id), { ...x, updatedAt: F.serverTimestamp(), updatedBy: by() }); },
    async deleteProduct(id) { await F.deleteDoc(F.doc(db, 'products', id)); },
    async seedProducts() { const b = F.writeBatch(db); Object.entries(defaults()).forEach(([id, d]) => b.set(F.doc(db, 'products', id), { ...d, updatedAt: F.serverTimestamp(), updatedBy: by() })); await b.commit(); },
    async getSettings() { const s = await F.getDoc(F.doc(db, 'settings', 'site')); const d = defaultSettings(); if (!s.exists()) return d; const x = s.data();
      return { ...d, ...x, branch: { ...d.branch, ...x.branch }, bank: { ...d.bank, ...x.bank }, texts: { mn: { ...d.texts.mn, ...(x.texts || {}).mn }, en: { ...d.texts.en, ...(x.texts || {}).en } } }; },
    async saveSettings(s) { await F.setDoc(F.doc(db, 'settings', 'site'), { shipUB: +s.shipUB, branch: s.branch, bank: s.bank, texts: s.texts, updatedAt: F.serverTimestamp(), updatedBy: by() }); },
    async listStaff() {
      const q = await F.getDocs(F.collection(db, 'staff'));
      const list = q.docs.map(d => ({ email: d.id, ...d.data(), createdAt: d.data().createdAt?.toMillis?.() || 0 }));
      OWNERS.forEach(e => { if (!list.some(s => s.email === e)) list.unshift({ email: e, name: 'Үндсэн эзэн', role: 'owner', fixed: true }); });
      return list;
    },
    // Ажилтны акаунтыг тусдаа (secondary) app-аар үүсгэнэ → эзэн системээс гарахгүй
    async addStaff({ email, name, role, password }) {
      email = low(email);
      const sec = initializeApp(cfg, 'sec' + Date.now()), sa = A.getAuth(sec);
      let existed = false;
      try { await A.createUserWithEmailAndPassword(sa, email, password); await A.signOut(sa); }
      catch (e) { if (e.code === 'auth/email-already-in-use') existed = true; else throw e; }
      finally { deleteApp(sec).catch(() => {}); }
      await F.setDoc(F.doc(db, 'staff', email), { name, role, createdAt: F.serverTimestamp(), createdBy: by() });
      return { existed };
    },
    async updateStaff(email, p) { await F.updateDoc(F.doc(db, 'staff', email), p); },
    async removeStaff(email) { if (email === by()) fail('Өөрийгөө хасах боломжгүй'); await F.deleteDoc(F.doc(db, 'staff', email)); },
    async upload(file) { const data = await compress(file); const j = await api({ action: 'upload', token: await token(), name: file.name, data: data.split(',')[1] }); return j.url; },
    async orders() { return (await api({ action: 'orders', token: await token() })).orders; },
    async setStage(code, stage) { await api({ action: 'stage', token: await token(), code, stage }); },
    async markPaid(code) { await api({ action: 'adminPaid', token: await token(), code }); },
  };
}

let backend = null;
async function init() {
  if (backend) return backend;
  try { backend = C.FIREBASE && C.FIREBASE.projectId ? await firebaseBackend(C.FIREBASE) : demoBackend(); }
  catch (e) { console.error('firebase', e); backend = demoBackend(); }
  return backend;
}
return { init, friendly, slug, toDoc };
})();
