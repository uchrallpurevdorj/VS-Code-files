/* Phở Real Saigon demo — menu data + cart store (localStorage). Demo only: no payments. */
(function () {
  const U = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w || 600}&q=70`;
  const IMG = {
    pho: '1631709497146-a239ef373cf1', pho2: '1582878826629-29b7ad1cdc43', pho3: '1701480253822-1842236c9a97',
    bun: '1763703544688-2ac7839b0659', rolls: '1560162071-da4c4a91077a', rolls2: '1772004839635-77804fbc7729',
    curry: '1761314037238-e4da5023e844', dump: '1555126634-323283e090fa', soup: '1590420882553-4f9150b71f92',
  };
  const SIZE = { name: 'Size', req: true, opts: [['Regular', 0], ['Large', 2]] };
  const PROTEIN = { name: 'Protein', req: true, opts: [['Chicken', 0], ['Beef', 1], ['Tofu', 0], ['Shrimp', 2]] };
  const SPICE = { name: 'Spice level', req: true, opts: [['Mild', 0], ['Medium', 0], ['Hot', 0], ['Saigon hot 🔥', 0]] };
  const EXTRA = { name: 'Add-ons', multi: true, opts: [['Extra noodles', 2], ['Extra meat', 3.5], ['Side of broth', 2.5], ['Fried egg', 1.5]] };

  const MENU = [
    { cat: 'Phở', items: [
      { id: 'p1', no: 'P1', name: 'Phở Đặc Biệt', en: 'House special beef phở', d: 'Rare steak, brisket, meatballs and tendon in slow-simmered beef broth.', p: 15.95, img: IMG.pho, tag: 'Most loved', mods: [SIZE, EXTRA] },
      { id: 'p2', no: 'P2', name: 'Phở Tái', en: 'Rare steak phở', d: 'Thin-sliced rare steak that cooks right in the hot broth.', p: 14.5, img: IMG.pho2, mods: [SIZE, EXTRA] },
      { id: 'p3', no: 'P3', name: 'Phở Gà', en: 'Chicken phở', d: 'Clear, gentle chicken broth with tender pulled chicken.', p: 13.95, img: IMG.pho3, mods: [SIZE, EXTRA] },
      { id: 'p4', no: 'P4', name: 'Phở Chay', en: 'Vegetable & tofu phở', d: 'Vegetable broth, fried tofu and seasonal greens.', p: 13.5, img: IMG.soup, tag: 'Vegetarian', mods: [SIZE, EXTRA] },
    ]},
    { cat: 'Bún', items: [
      { id: 'b1', no: '1B', name: 'Special Noodle Bowl', en: 'Bún đặc biệt', d: 'Vermicelli, grilled pork, egg roll, fresh herbs and nước chấm. The regulars’ favorite.', p: 15.5, img: IMG.bun, tag: 'Signature', mods: [EXTRA] },
      { id: 'b2', no: '2B', name: 'Bún Thịt Nướng', en: 'Grilled pork vermicelli', d: 'Lemongrass pork over cool noodles, pickles and peanuts.', p: 14.5, img: IMG.bun, mods: [EXTRA] },
      { id: 'b3', no: '3B', name: 'Bún Gà Nướng', en: 'Grilled chicken vermicelli', d: 'Charred lemongrass chicken, herbs, cucumber, nước chấm.', p: 14.5, mods: [EXTRA] },
    ]},
    { cat: 'Appetizers', items: [
      { id: 'a1', no: '16A', name: 'Saigon Appetizers for Two', en: 'Tứ quý cuốn bánh tráng', d: 'Roll-your-own platter: chicken, beef, pork, shrimp, shrimp paste, vegetables, rice noodles, peanuts.', p: 29.95, img: IMG.rolls2, tag: 'Share' },
      { id: 'a2', no: 'A2', name: 'Fresh Spring Rolls', en: 'Gỏi cuốn (2)', d: 'Shrimp, pork, herbs and vermicelli in rice paper. Peanut sauce.', p: 6.95, img: IMG.rolls },
      { id: 'a3', no: 'A3', name: 'Crispy Egg Rolls', en: 'Chả giò (3)', d: 'Golden pork & vegetable rolls with nước chấm.', p: 6.5 },
      { id: 'a4', no: 'A4', name: 'Chicken Dumplings', en: 'Há cảo gà', d: 'One of the most re-ordered items on the menu.', p: 6.95, img: IMG.dump },
    ]},
    { cat: 'Curry & Thai', items: [
      { id: 'c1', no: 'C1', name: 'Chicken Curry', en: 'Cà ri gà', d: 'Coconut curry with potato and carrot. Rice or baguette.', p: 15.5, img: IMG.curry, mods: [{ name: 'Served with', req: true, opts: [['Jasmine rice', 0], ['Baguette', 0], ['Rice noodles', 0]] }, SPICE] },
      { id: 'c2', no: 'C2', name: 'Kung Pao Tofu', en: 'Wok-tossed', d: 'Crispy tofu, peppers, peanuts, chili. A guest favorite.', p: 14.5, mods: [SPICE] },
      { id: 'c3', no: 'C3', name: 'Pad Thai', en: 'Rice noodles', d: 'Tamarind, egg, sprouts, peanuts, lime.', p: 14.95, mods: [PROTEIN, SPICE] },
    ]},
    { cat: 'Drinks', items: [
      { id: 'd1', no: 'D1', name: 'Cà Phê Sữa Đá', en: 'Vietnamese iced coffee', d: 'Strong drip coffee with condensed milk.', p: 5.5 },
      { id: 'd2', no: 'D2', name: 'Thai Iced Tea', en: 'Trà Thái', d: 'Sweet, creamy, orange-gold.', p: 5 },
      { id: 'd3', no: 'D3', name: 'Boba Milk Tea', en: 'Trà sữa', d: 'Taro, jasmine or brown sugar.', p: 6, mods: [{ name: 'Flavor', req: true, opts: [['Taro', 0], ['Jasmine', 0], ['Brown sugar', 0.5]] }] },
    ]},
  ];

  const ALL = {};
  MENU.forEach(c => c.items.forEach(i => (ALL[i.id] = i)));

  const KEY = 'prs-cart-v1';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return mem; } };
  let mem = [];
  const write = c => { mem = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} document.dispatchEvent(new CustomEvent('cart')); };

  const Cart = {
    items: () => read(),
    add(line) { const c = read(); const same = c.find(l => l.id === line.id && l.key === line.key); if (same) same.qty += line.qty; else c.push(line); write(c); },
    setQty(i, q) { const c = read(); if (!c[i]) return; if (q <= 0) c.splice(i, 1); else c[i].qty = q; write(c); },
    clear() { write([]); },
    count: () => read().reduce((s, l) => s + l.qty, 0),
    subtotal: () => read().reduce((s, l) => s + l.unit * l.qty, 0),
  };

  const money = n => '$' + n.toFixed(2);
  window.PRS = { MENU, ALL, Cart, money, U, TAX: 0.0881 };
})();
