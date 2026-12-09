window.SU = (() => {
const FB = 'shururlann';
const BASE = document.documentElement.dataset.base || '';
const DEFAULT_PRODUCTS = [
  { id: 'black-gold', price: 380000, cat: 'long', imgs: ['black-gold-front', 'black-gold-back'],
    mn: ['Алтан медальон', 'Хар торгон урт дээл, алтан утсан дугуй хатгамал хээтэй, бордо өнгийн ханцуйн эмжээртэй.'],
    en: ['Golden medallion', 'Long black satin deel with round gold embroidered medallions and burgundy cuff trim.'] },
  { id: 'white-tunic', price: 180000, cat: 'short', imgs: ['white-tunic-1', 'white-tunic-2'],
    mn: ['Цагаан гялтгар', 'Цагаан богино дээл, жижиг гялтгар чимэглэлтэй, ижил даавуун бүстэй. Өмд, юбкатай өмсөхөд тохирно.'],
    en: ['White sparkle', 'Short white deel with fine sparkle details and a matching tie belt. Pairs with trousers or a skirt.'] },
  { id: 'peach-floral', price: 290000, cat: 'long', imgs: ['peach-floral'],
    mn: ['Шаргал эрвээхэй', 'Шаргал бор өнгийн дунд урт дээл, пеон цэцэг, эрвээхэйн хээтэй, хүрэн эмжээр, товчтой.'],
    en: ['Amber butterfly', 'Midi deel in warm amber with peony and butterfly print, brown piping and knot buttons.'] },
  { id: 'lavender-floral', price: 290000, cat: 'long', imgs: ['lavender-floral'],
    mn: ['Ногоон эмжээр', 'Цайвар ягаан суурьтай цэцэгт эрвээхэйн хээтэй дээл, ногоон эмжээр, товчтой.'],
    en: ['Green piping', 'Soft lilac deel with floral and butterfly print, finished with green piping and knot buttons.'] },
  { id: 'mist-butterfly', price: 320000, cat: 'long', imgs: ['mist-butterfly'],
    mn: ['Мананцар эрвээхэй', 'Саарал шаргал урт дээл, хар хилэн ханцуйн нугалаас, хар торгон бүстэй.'],
    en: ['Misty butterfly', 'Long taupe deel with butterfly print, black velvet cuffs and a black satin sash.'] },
  { id: 'family-queen', prices: [350000, 380000, 180000], cat: 'family', imgs: ['hero-family'], sizes: ['Аав', 'Ээж', 'Хүүхэд'], sizesEn: ['Father', 'Mother', 'Child'],
    mn: ['Хатан гэр бүлийн сет', 'Хөх ягаан өнгийн гэр бүлийн сет. Эмэгтэй, охидын дээл дээр хатны зурагтай хээ, эрэгтэй, хүүдээ ижил өнгийн дээл.'],
    en: ['Queen family set', 'Indigo family set. Women and girls wear the queen portrait print, men and boys a matching plain deel.'] }
];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL'];
const PRODUCTS = DEFAULT_PRODUCTS.map(p => ({ ...p }));
const I18N = {
  mn: {
    'nav.collection': 'Цуглуулга', 'nav.family': 'Гэр бүлийн сет', 'nav.about': 'Бидний тухай', 'nav.care': 'Захиалах',
    'bag.btn': 'Сагс', 'hero.label': 'Монголын үндэсний үйлдвэрлэгч', 'hero.title': 'Үндэсний хээ,<br><em>өнөөгийн</em> хэлбэр',
    'hero.lead': 'Уламжлалт дээлийн хэлбэрийг баяр ёслол, өдөр тутамд өмсөхүйц загвараар урлана.', 'hero.cta': 'Цуглуулга үзэх', 'hero.cta2': 'Гэр бүлийн сет',
    'about.label': 'Шүр урлан', 'about.title': 'Дээл бүр өөрийн түүхтэй',
    'about.p1': 'Бид Монгол дээлийн зах, энгэр, товчлуур, ханцуйн хэлбэрийг хадгалж, хээ, өнгө, даавуугаараа өнөөгийн хэрэглэгчид ойртуулдаг.',
    'about.p2': 'Хар торгон дээр алтан хатгамал, эрвээхэй, цэцэгт хээ, гэр бүлээрээ өмсөх сет. Цагаан сар, хурим, зураг авалт, өдөр тутамд тохирно.',
    'about.c1': 'Хатгамал хээ', 'about.c1d': 'Алтан медальон', 'about.c2': 'Эмэгтэй, эрэгтэй, хүүхэд', 'about.c2d': 'Бүх насанд', 'about.c3': 'Гэр бүлийн сет', 'about.c3d': 'Нэг хээтэй хамтдаа',
    'col.label': 'Цуглуулга', 'col.title': 'Шинэ загварууд', 'f.all': 'Бүгд', 'f.long': 'Урт дээл', 'f.short': 'Богино дээл', 'f.family': 'Гэр бүлийн сет',
    'fam.label': 'Гэр бүлийн сет', 'fam.title': 'Нэг хээ, нэг гэр бүл', 'fam.p': 'Аав, ээж, хүүхдүүд нэг өнгө, нэг хээтэй. Гэр бүлийн зураг авалт, баяр ёслолд зориулсан сет.', 'fam.cta': 'Сетийг үзэх',
    'care.label': 'Захиалах', 'care.title': 'Хэрхэн захиалах вэ', 'care.c1': 'Загвараа сонго', 'care.c1d': 'Таалагдсан дээлээ размертай нь сагсандаа нэм.',
    'care.c2': 'Мэдээллээ бөглө', 'care.c2d': 'Нэр, утсаа оруулаад хүргүүлэх эсвэл очиж авахаа сонгоно.', 'care.c3': 'QPay-ээр төл', 'care.c3d': 'Банкны аппаараа QR уншуулж төлөхөд захиалга шууд баталгаажна.',
    'care.c4': 'Хүлээж ав', 'care.c4d': 'УБ дотор 5,000₮-өөр хүргэнэ, эсвэл үйлдвэр дээрээс очиж авна.', 'care.cta': 'Загвар сонгох', 'cur.view': 'Үзэх',
    'ftr.tag': 'Монголын үндэсний үйлдвэрлэгч «Шүр урлан»', 'ftr.shop': 'Дэлгүүр', 'ftr.contact': 'Холбоо барих',
    'm.size': 'Размер', 'm.note': 'Үнэ, хэмжээг захиалгын дараа баталгаажуулна.', 'm.add': 'Сагсанд нэмэх', 'm.ask': 'Messenger-ээр асуух',
    'bag.title': 'Таны сагс', 'bag.checkout': 'Захиалга хийх', 'bag.cont': 'Үргэлжлүүлэн үзэх',
    more: 'Дэлгэрэнгүй', empty: 'Сагс хоосон байна.', remove: 'Хасах', added: 'Сагсанд нэмэгдлээ', pick: 'Эхлээд размер сонгоно уу',
    size: 'Размер', qty: 'Тоо', pcs: 'ш', ask: 'Сайн байна уу! Энэ загварын үнэ, размерыг асууя:',
    cats: { long: 'Урт дээл', short: 'Богино дээл', family: 'Гэр бүлийн сет' },
    'o.s3': 'Төлбөр', 'o.price': 'Барааны үнэ', 'o.ship': 'Хүргэлт', 'o.shipfree': 'Үнэгүй', 'o.shipcountry': 'Унаанд тохирно', 'o.total': 'Нийт төлөх',
    'o.submit': 'Төлбөр рүү үргэлжлүүлэх', 'o.terms': 'Төлбөр орсны дараа захиалга баталгаажиж, бид 1–2 хоногт тантай холбогдож хүргэлтийг тохирно.',
    'o.email': 'Имэйл (заавал биш)', 'o.emailph': 'Баталгаажуулах имэйл очно', 'o.e.email': 'Имэйл хаягаа зөв оруулна уу',
    'o.e.api': 'Илгээж чадсангүй. Дахин оролдох эсвэл Messenger-ээр холбогдоно уу.', 'o.sending': 'Илгээж байна…',
    'p.title': 'Төлбөр төлөх', 'p.amount': 'Төлөх дүн', 'p.full': '100% төлбөр', 'p.shipnote': '+ орон нутгийн хүргэлтийг унаанд тохирно',
    'p.qhead': 'Банкаа сонгоход дүн, гүйлгээний утга бөглөгдөөд апп нээгдэнэ. Та зөвхөн Төлөх дарна.', 'p.qdesk': 'Компьютер дээр банкны апп нээгдэхгүй тул QR кодыг утасныхаа банкны аппаар уншуулна.',
    'p.q1': 'Банкны аппаа нээнэ', 'p.q2': 'QR уншуулах товч дарна', 'p.q3': 'Кодыг уншуулаад Төлөх дарна', 'p.wait': 'Төлбөр хүлээж байна… Төлсний дараа хуудас автоматаар шинэчлэгдэнэ.',
    'p.manual': 'Дансаар шилжүүлэх', 'p.bank': 'Банк', 'p.acc': 'Дансны дугаар', 'p.holder': 'Хүлээн авагч', 'p.memo': 'Гүйлгээний утга — яг ингэж бичнэ үү',
    'p.paid': 'Би төлбөрөө шилжүүлсэн', 'p.finish': 'Төлбөр шилжүүлснээ мэдэгдэх', 'p.copy': 'Хуулах', 'p.copied': 'Хуулагдлаа',
    'p.test': 'ТЕСТ ГОРИМ', 'p.testd': 'Төлбөрийн систем холбогдоогүй байна. Үнэ тест үнэ. Доорх товч төлбөр орсон мэт дуурайна.', 'p.testbtn': 'Тест: төлбөр амжилттай',
    'p.edit': 'Захиалга засах', 'p.help': 'Асуух зүйл байна уу? Messenger',
    'd.paid': 'Төлбөр орлоо — захиалга баталгаажлаа', 'd.paidd': 'Баярлалаа! Бид 1–2 хоногийн дотор тантай холбогдож хүргэлтийг тохирно.',
    'd.check': 'Баярлалаа! Төлбөрийг шалгаж байна', 'd.checkd': 'Таны шилжүүлгийг шалгаад захиалгыг баталгаажуулж, тантай холбогдоно.',
    'd.mail': 'Баталгаажуулах имэйл очлоо.', 'd.msg': 'Messenger-ээр холбогдох', 'd.home': 'Нүүр хуудас руу', 'd.paidl': 'Төлсөн',
    'from': '-с', 'o.back': 'Дэлгүүр рүү буцах', 'o.title': 'Захиалга', 'o.s1': 'Сагс', 'o.s2': 'Мэдээлэл',
    'o.items': 'Сонгосон хувцас', 'o.info': 'Хүлээн авагч', 'o.name': 'Нэр', 'o.phone': 'Утасны дугаар', 'o.phone2': 'Нэмэлт утас (заавал биш)',
    'o.method': 'Хүлээн авах арга', 'o.deliv': 'Хүргүүлэх', 'o.delivd': 'Хаягаар хүргэнэ', 'o.pick': 'Очиж авах', 'o.pickd': 'Үйлдвэр дээрээс',
    'o.district': 'Дүүрэг / аймаг', 'o.choose': 'Сонгох', 'o.addr': 'Дэлгэрэнгүй хаяг', 'o.addrph': 'Хороо, байр, орц, тоот',
    'o.note': 'Нэмэлт хүсэлт (заавал биш)', 'o.noteph': 'Биеийн хэмжээ, өнгө, хугацааны хүсэлт…',
    'o.sum': 'Захиалгын хураангуй', 'o.count': 'Нийт', 
    'o.empty': 'Таны сагс хоосон байна', 'o.emptyd': 'Цуглуулгаас таалагдсан дээлээ сонгоод эргэж ирээрэй.', 'o.shop': 'Цуглуулга үзэх',
    'o.e.name': 'Нэрээ оруулна уу', 'o.e.phone': '8 оронтой утасны дугаар оруулна уу', 'o.e.district': 'Дүүрэг эсвэл аймгаа сонгоно уу', 'o.e.addr': 'Хаягаа оруулна уу', 'o.e.top': 'Улаан тэмдэглэсэн талбаруудыг шалгана уу',
    'o.done': 'Захиалга бэлэн боллоо', 'o.code': 'Захиалгын код', 'o.doned': 'Сүүлийн алхам: доорх товчийг дарж захиалгаа Шүр урлан руу Messenger-ээр илгээнэ үү. Мессеж автоматаар хуулагдана.',
    'o.send': 'Messenger-ээр илгээх', 'o.copy': 'Мессеж хуулах', 'o.copied': 'Хуулагдлаа. Messenger чатад буулгана уу.', 'o.edit': 'Засах', 'o.new': 'Шинэ захиалга',
    'o.sent': 'Илгээсэн үү? Сагсыг хоослох', 'o.msg': 'Сайн байна уу! Шинэ захиалга', 'o.who': 'Хүлээн авагч', 'o.where': 'Хүргэлт', 'o.pickup': 'Очиж авна', 'b.title': 'Авах газар', 'b.addr': 'Хаяг', 'b.hours': 'Цагийн хуваарь', 'b.phone': 'Утас', 'b.map': 'Газрын зураг', 'b.msg': 'Messenger-ээр асуух', 'b.note': 'Төлбөр орсны дараа бэлэн болмогц бид тантай холбогдоно.',
    districts: ['Баянзүрх', 'Баянгол', 'Сүхбаатар', 'Чингэлтэй', 'Хан-Уул', 'Сонгинохайрхан', 'Налайх', 'Багануур', 'Багахангай', 'Орон нутаг (аймаг)']
  },
  en: {
    'nav.collection': 'Collection', 'nav.family': 'Family sets', 'nav.about': 'About', 'nav.care': 'How to order',
    'bag.btn': 'Cart', 'hero.label': 'Mongolian national clothing', 'hero.title': 'Heritage patterns,<br><em>modern</em> form',
    'hero.lead': 'Traditional deel silhouettes, crafted for celebrations and everyday wear.', 'hero.cta': 'View collection', 'hero.cta2': 'Family sets',
    'about.label': 'Shur Urlan', 'about.title': 'Every deel tells a story',
    'about.p1': 'We keep the collar, overlap, knot buttons and sleeves of the Mongolian deel, and bring it closer to today with new prints, colors and fabrics.',
    'about.p2': 'Gold embroidery on black satin, butterflies and florals, matching sets for the whole family. For Tsagaan Sar, weddings, photo shoots and every day.',
    'about.c1': 'Embroidery', 'about.c1d': 'Gold medallions', 'about.c2': 'Women, men, kids', 'about.c2d': 'For all ages', 'about.c3': 'Family sets', 'about.c3d': 'One pattern together',
    'col.label': 'Collection', 'col.title': 'New designs', 'f.all': 'All', 'f.long': 'Long deel', 'f.short': 'Short deel', 'f.family': 'Family sets',
    'fam.label': 'Family set', 'fam.title': 'One pattern, one family', 'fam.p': 'Parents and children in one color and one print. Made for family portraits and celebrations.', 'fam.cta': 'View the set',
    'care.label': 'How to order', 'care.title': 'Ordering is simple', 'care.c1': 'Pick your design', 'care.c1d': 'Add the deel you like, with your size, to your cart.',
    'care.c2': 'Add your details', 'care.c2d': 'Enter your name and phone, then choose delivery or pick-up.', 'care.c3': 'Pay with QPay', 'care.c3d': 'Scan the QR in your bank app; your order is confirmed instantly.',
    'care.c4': 'Receive it', 'care.c4d': 'Delivery in Ulaanbaatar for 5,000₮, or pick up from our workshop.', 'care.cta': 'Choose a design', 'cur.view': 'View',
    'ftr.tag': 'Mongolian national clothing maker “Shur Urlan”', 'ftr.shop': 'Shop', 'ftr.contact': 'Contact',
    'm.size': 'Size', 'm.note': 'Price and size are confirmed after you order.', 'm.add': 'Add to cart', 'm.ask': 'Ask on Messenger',
    'bag.title': 'Your cart', 'bag.checkout': 'Checkout', 'bag.cont': 'Keep browsing',
    more: 'Details', empty: 'Your cart is empty.', remove: 'Remove', added: 'Added to cart', pick: 'Choose a size first',
    size: 'Size', qty: 'Qty', pcs: 'pcs', ask: 'Hello! What is the price and size for this design:',
    cats: { long: 'Long deel', short: 'Short deel', family: 'Family set' },
    'o.s3': 'Payment', 'o.price': 'Items', 'o.ship': 'Delivery', 'o.shipfree': 'Free', 'o.shipcountry': 'Agreed per carrier', 'o.total': 'Total due',
    'o.submit': 'Continue to payment', 'o.terms': 'Your order is confirmed once payment arrives; we contact you within 1–2 days to arrange delivery.',
    'o.email': 'Email (optional)', 'o.emailph': 'We send a confirmation here', 'o.e.email': 'Enter a valid email',
    'o.e.api': 'Could not send. Try again or contact us on Messenger.', 'o.sending': 'Sending…',
    'p.title': 'Payment', 'p.amount': 'Amount due', 'p.full': 'Full payment', 'p.shipnote': '+ countryside delivery agreed per carrier',
    'p.qhead': 'Pick your bank: the amount and reference fill in and the app opens. Just tap Pay.', 'p.qdesk': 'Bank apps do not open on a computer, so scan this QR with your phone banking app.',
    'p.q1': 'Open your bank app', 'p.q2': 'Tap scan QR', 'p.q3': 'Scan and tap Pay', 'p.wait': 'Waiting for payment… this page updates automatically.',
    'p.manual': 'Bank transfer', 'p.bank': 'Bank', 'p.acc': 'Account', 'p.holder': 'Recipient', 'p.memo': 'Transfer reference — write exactly this',
    'p.paid': 'I have transferred the payment', 'p.finish': 'Notify payment sent', 'p.copy': 'Copy', 'p.copied': 'Copied',
    'p.test': 'TEST MODE', 'p.testd': 'Payments are not connected yet and prices are test prices. The button below simulates a successful payment.', 'p.testbtn': 'Test: payment succeeded',
    'p.edit': 'Edit order', 'p.help': 'Questions? Messenger',
    'd.paid': 'Payment received — order confirmed', 'd.paidd': 'Thank you! We will contact you within 1–2 days to arrange delivery.',
    'd.check': 'Thank you! Checking your payment', 'd.checkd': 'We will verify your transfer, confirm the order and contact you.',
    'd.mail': 'A confirmation email is on its way.', 'd.msg': 'Contact on Messenger', 'd.home': 'Back to home', 'd.paidl': 'Paid',
    'from': '+', 'o.back': 'Back to shop', 'o.title': 'Checkout', 'o.s1': 'Cart', 'o.s2': 'Details',
    'o.items': 'Your items', 'o.info': 'Recipient', 'o.name': 'Name', 'o.phone': 'Phone number', 'o.phone2': 'Second phone (optional)',
    'o.method': 'How to receive', 'o.deliv': 'Delivery', 'o.delivd': 'To your address', 'o.pick': 'Pick up', 'o.pickd': 'From our workshop',
    'o.district': 'District / province', 'o.choose': 'Choose', 'o.addr': 'Full address', 'o.addrph': 'Khoroo, building, entrance, apartment',
    'o.note': 'Notes (optional)', 'o.noteph': 'Measurements, color, timing…',
    'o.sum': 'Order summary', 'o.count': 'Total', 
    'o.empty': 'Your cart is empty', 'o.emptyd': 'Pick a deel you love from the collection and come back.', 'o.shop': 'View collection',
    'o.e.name': 'Enter your name', 'o.e.phone': 'Enter an 8-digit phone number', 'o.e.district': 'Choose a district or province', 'o.e.addr': 'Enter your address', 'o.e.top': 'Check the fields marked in red',
    'o.done': 'Your order is ready', 'o.code': 'Order code', 'o.doned': 'Last step: tap the button below to send your order to Shur Urlan on Messenger. The message is copied for you.',
    'o.send': 'Send on Messenger', 'o.copy': 'Copy message', 'o.copied': 'Copied. Paste it in the Messenger chat.', 'o.edit': 'Edit', 'o.new': 'New order',
    'o.sent': 'Sent it? Clear cart', 'o.msg': 'Hello! New order', 'o.who': 'Recipient', 'o.where': 'Delivery', 'o.pickup': 'Pick up', 'b.title': 'Pick-up location', 'b.addr': 'Address', 'b.hours': 'Hours', 'b.phone': 'Phone', 'b.map': 'Open map', 'b.msg': 'Ask on Messenger', 'b.note': 'Once paid, we will contact you when your order is ready.',
    districts: ['Bayanzurkh', 'Bayangol', 'Sukhbaatar', 'Chingeltei', 'Khan-Uul', 'Songinokhairkhan', 'Nalaikh', 'Baganuur', 'Bagakhangai', 'Countryside (aimag)']
  }
};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('su_' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('su_' + k, JSON.stringify(v)); } catch (e) {} } };
const S = { lang: store.get('lang', 'mn') };
const t = k => I18N[S.lang][k] ?? k;
const img = n => /^(https?:|data:|blob:)/.test(n) ? n : `${BASE}assets/${n}.jpg`;
const prod = id => PRODUCTS.find(p => p.id === id);
const sizesOf = p => S.lang === 'en' && p.sizesEn ? p.sizesEn : (p.sizes || SIZES);
const CFG = window.SU_CONFIG || {};

// ---------- Каталог: Firestore (админ самбараас засна) → localStorage cache → суурь өгөгдөл ----------
// Админы засах боломжтой сайтын текстүүд. hero.title дээр *үг* = налуу алт, мөр шилжих = <br>.
const TEXT_KEYS = ['hero.label', 'hero.title', 'hero.lead', 'about.title', 'about.p1', 'about.p2', 'fam.title', 'fam.p'];
const fsVal = v => v == null ? null : 'stringValue' in v ? v.stringValue : 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? +v.doubleValue
  : 'booleanValue' in v ? v.booleanValue : 'arrayValue' in v ? (v.arrayValue.values || []).map(fsVal)
  : 'mapValue' in v ? fsObj(v.mapValue.fields || {}) : 'timestampValue' in v ? v.timestampValue : null;
const fsObj = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, fsVal(v)]));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Firestore баримт → сайтын бүтээгдэхүүн (price / prices, sizes)
function fromDoc(id, d) {
  const sizes = d.sizes && d.sizes.length ? d.sizes : SIZES, prices = (d.prices || []).map(Number);
  const p = { id, cat: d.cat || 'long', imgs: d.imgs && d.imgs.length ? d.imgs : ['logo-full'], order: +d.order || 0, visible: d.visible !== false,
    mn: [d.nameMn || '', d.descMn || ''], en: [d.nameEn || d.nameMn || '', d.descEn || d.descMn || ''] };
  if (prices.length && prices.every(x => x === prices[0])) p.price = prices[0]; else p.prices = prices;
  if (!same(sizes, SIZES)) { p.sizes = sizes; if (d.sizesEn && d.sizesEn.some(Boolean)) p.sizesEn = sizes.map((x, i) => d.sizesEn[i] || x); }
  return p;
}
const textHtml = (k, v) => k === 'hero.title' ? esc(v).replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\n/g, '<br>') : v;
function applyCatalog(c) {
  if (!c) return false;
  let changed = false;
  if (Array.isArray(c.products) && c.products.length) {
    const list = c.products.filter(p => p.visible !== false).sort((a, b) => a.order - b.order);
    if (!same(list, PRODUCTS)) { PRODUCTS.splice(0, PRODUCTS.length, ...list); changed = true; }
  }
  const st = c.settings || {};
  if (st.shipUB != null) CFG.SHIP_UB = +st.shipUB;
  if (st.branch) CFG.BRANCH = { ...(CFG.BRANCH || {}), ...st.branch };
  if (st.bank && st.bank.account) CFG.BANK = st.bank;
  ['mn', 'en'].forEach(l => TEXT_KEYS.forEach(k => { const v = st.texts && st.texts[l] && st.texts[l][k]; if (v && I18N[l][k] !== textHtml(k, v)) { I18N[l][k] = textHtml(k, v); changed = true; } }));
  return changed;
}
async function loadCatalog() {
  const F = CFG.FIREBASE; if (!F || !F.projectId) return false;
  const base = `https://firestore.googleapis.com/v1/projects/${F.projectId}/databases/(default)/documents/`, key = '?key=' + F.apiKey;
  try {
    const [pr, st] = await Promise.all([fetch(base + 'products' + key + '&pageSize=300').then(r => r.json()), fetch(base + 'settings/site' + key).then(r => r.ok ? r.json() : {})]);
    const c = { products: (pr.documents || []).map(d => fromDoc(d.name.split('/').pop(), fsObj(d.fields || {}))), settings: st.fields ? fsObj(st.fields) : {} };
    store.set('catalog', c);
    return applyCatalog(c);
  } catch (e) { console.warn('catalog', e); return false; }
}
const priceOf = (p, k) => p.prices ? p.prices[k] ?? p.prices[0] : p.price;
const fromPrice = p => p.prices ? Math.min(...p.prices) : p.price;
const money = n => Math.round(+n).toLocaleString('en-US') + '₮';
const COUNTRY = 9; // districts[] доторх "Орон нутаг"-ын индекс
const shipOf = (method, district) => method !== 'deliv' ? 0 : String(district) === String(COUNTRY) ? null : (CFG.SHIP_UB ?? 5000);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

applyCatalog(store.get('catalog', null));

const cart = {
  items: store.get('bag', []).filter(b => prod(b.id)).map(b => ({ id: b.id, k: b.k, q: b.q || 1 })),
  save() { store.set('bag', this.items); $$('.bagcount').forEach(e => e.textContent = this.count()); },
  count() { return this.items.reduce((a, b) => a + b.q, 0); },
  subtotal() { return this.items.reduce((a, b) => a + priceOf(prod(b.id), b.k) * b.q, 0); },
  add(id, k) { const f = this.items.find(b => b.id === id && b.k === k); f ? f.q++ : this.items.push({ id, k, q: 1 }); this.save(); },
  setQ(i, q) { if (q < 1) this.items.splice(i, 1); else this.items[i].q = Math.min(q, 20); this.save(); },
  setK(i, k) { const it = this.items[i]; const dup = this.items.findIndex((b, j) => j !== i && b.id === it.id && b.k === k);
    if (dup > -1) { this.items[dup].q += it.q; this.items.splice(i, 1); } else it.k = k; this.save(); },
  clear() { this.items = []; this.save(); }
};

function toast(m) { const el = $('#toast'); if (!el) return; el.textContent = m; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2400); }
const hooks = [];
function applyLang() {
  document.documentElement.lang = S.lang;
  $$('[data-i18n]').forEach(e => e.textContent = t(e.dataset.i18n));
  $$('[data-i18n-html]').forEach(e => e.innerHTML = t(e.dataset.i18nHtml));
  $$('[data-i18n-ph]').forEach(e => e.placeholder = t(e.dataset.i18nPh));
  const lb = $('#langBtn'); if (lb) lb.textContent = S.lang === 'mn' ? 'EN' : 'MN';
  hooks.forEach(f => f());
}
function initChrome() {
  const root = document.documentElement;
  root.dataset.theme = store.get('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  $('#themeBtn')?.addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', root.dataset.theme); });
  $('#langBtn')?.addEventListener('click', () => { S.lang = S.lang === 'mn' ? 'en' : 'mn'; store.set('lang', S.lang); applyLang(); });
  const nav = $('#nav'), burger = $('#burger');
  if (nav && burger) {
    burger.addEventListener('click', () => { nav.classList.toggle('on'); burger.classList.toggle('on'); });
    $$('#nav a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('on'); burger.classList.remove('on'); }));
  }
  if (!document.body.classList.contains('opage')) addEventListener('scroll', () => $('#hdr')?.classList.toggle('solid', scrollY > 40), { passive: true });
  cart.save();
  // Firestore-оос шинэ каталог ирвэл дахин зурна
  loadCatalog().then(ch => { if (ch) { cart.items = cart.items.filter(b => prod(b.id)); cart.save(); applyLang(); } });
}
return { DEFAULT_PRODUCTS, TEXT_KEYS, I18N, fromDoc, fsObj, applyCatalog, mnDistricts: I18N.mn.districts, FB, CFG, priceOf, fromPrice, money, shipOf, COUNTRY, PRODUCTS, SIZES, S, t, img, prod, sizesOf, esc, cart, toast, applyLang, initChrome, hooks, store, $, $$ };
})();
