/* Golden Saigon demo — menu data (prices from goldensaigon.com/menu) + cart store (localStorage). Demo only: no payments. */
(function () {
  const U = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w || 600}&q=70`;
  const IMG = {
    pho: '1766050586763-723571af4dde', pho2: '1631709497146-a239ef373cf1', phoga: '1582878826629-29b7ad1cdc43',
    hue: '1597345637412-9fd611e758f3', soup: '1590420882553-4f9150b71f92', bun: '1763703544688-2ac7839b0659',
    rolls: '1560162071-da4c4a91077a', rolls2: '1772004839635-77804fbc7729', eggroll: '1787273670681-b1886c2807a3',
    wonton: '1638502521795-89107ac5e246', dump: '1768046308289-469b32eeec5c', grill: '1597311280719-b6bb2ca37f62',
    curry: '1761314037238-e4da5023e844', crab: '1569904400880-17901e6acc0c', fish: '1586198618297-c1b33f900523',
    shell: '1562158079-e4b9ed06b62d', rice: '1652615390016-53073cfc36ce', table: '1672858502748-fb7dc81ef830',
    coffee: '1760769214612-aff51cd270bd', boba: '1774979300628-12e379acea7b', spread: '1710508876894-59022309c1d9',
  };
  // f: g = gluten-free, h = spicy, v = vegan/vegetarian
  const SIZE = { name: 'Size', req: true, opts: [['Small', 0], ['Medium', 1], ['Large', 2]] };
  const PHO = [SIZE, { name: 'Broth', req: true, opts: [['Beef bone broth', 0], ['Vegan broth', 0]] }];
  const MEAT3 = { name: 'Protein', req: true, opts: [['Grilled pork', 0], ['Grilled beef', 0], ['Grilled chicken', 0]] };
  const MEAT4 = { name: 'Protein', req: true, opts: [['Chicken', 0], ['Beef', 0], ['Pork', 0], ['Vegetarian', 0]] };
  const HEAT = { name: 'Heat', req: true, opts: [['Mild', 0], ['Medium', 0], ['Mama Le hot', 0]], def: [1] };

  const MENU = [
    { cat: 'Mama Le’s Curry', vn: 'Clay pot curry · with jasmine rice', items: [
      { id: 'c1', no: '01', name: 'Chicken Curry', en: 'Cà ri gà', d: 'Southern-style clay pot curry with fresh vegetables. The dish regulars drive across town for.', p: 19.95, img: IMG.curry, tag: 'Signature', f: 'gh', mods: [{ name: 'Protein', req: true, opts: [['Chicken', 0], ['Beef', 0], ['Pork', 0]] }, HEAT] },
      { id: 'c2', no: '02', name: 'Shrimp Curry', en: 'Cà ri tôm', d: 'Mama Le’s curry with shrimp and fresh vegetables.', p: 20.95, img: IMG.curry, f: 'gh', mods: [HEAT] },
      { id: 'c3', no: '03', name: 'Vegan Curry', en: 'Cà ri chay', d: 'Daily vegetables and tofu in the same clay pot curry.', p: 18.95, img: IMG.curry, tag: 'Vegan', f: 'ghv', mods: [HEAT] },
      { id: 'c4', no: '04', name: 'Curry Seafood', en: 'Cà ri đồ biển', d: 'Shrimp, calamari, mussels and white fish in curry.', p: 23.95, img: IMG.curry, f: 'h', mods: [HEAT] },
      { id: 'c5', no: '05', name: 'Tender Lamb & Vegetables', en: 'Coconut curry or lemongrass', d: 'Chef’s special lamb with fresh vegetables.', p: 25.95, img: IMG.grill, f: 'gh', mods: [{ name: 'Sauce', req: true, opts: [['Coconut curry', 0], ['Lemongrass', 0]] }] },
      { id: 'c6', no: '06', name: 'Alaskan Salmon & Veggies', en: 'In coconut curry', d: 'Alaskan salmon and vegetables simmered in coconut curry.', p: 25.95, img: IMG.fish, f: 'gh' },
    ]},
    { cat: 'Roll Your Own', vn: 'Cuốn · appetizers', items: [
      { id: 'r1', no: '07', name: 'Family Style Rolls', en: 'Serves 2–3', d: 'Pick three grilled items. Comes with rice paper, noodles, lettuce, herbs, pickled carrot, cucumber and house sauces.', p: 34.95, img: IMG.rolls2, tag: 'For the table', f: 'g', mods: [{ name: 'Choose 3', multi: true, opts: [['Beef', 0], ['Chicken', 0], ['Pork', 0], ['Tofu', 0], ['Shrimp', 0]], def: [0, 1, 4] }] },
      { id: 'r2', no: '08', name: 'Appetizer Platter', en: 'Wrap-it-yourself', d: 'Soft shell crab, beef-wrapped shrimp, egg rolls and fried shrimp over noodles with fresh veg for wrapping.', p: 26.95, img: IMG.spread, tag: 'Popular' },
      { id: 'r3', no: '09', name: 'Crispy Egg Rolls', en: 'Chả giò · 6 pcs', d: 'Wrapped in lettuce. Pork, or vegetarian with sweet potato and taro.', p: 10.95, img: IMG.eggroll, f: 'g', mods: [{ name: 'Filling', req: true, opts: [['Pork', 0], ['Sweet potato & taro', 0]] }] },
      { id: 'r4', no: '10', name: 'Fresh Spring Rolls', en: 'Gỏi cuốn · 4 pcs', d: 'Soft rice paper rolls. Vegetarian available.', p: 6.95, img: IMG.rolls, f: 'g' },
      { id: 'r5', no: '11', name: 'Jumbo Fried Shrimp', en: 'In lettuce wraps', d: 'Crispy jumbo shrimp to wrap in lettuce and herbs.', p: 16.95, img: IMG.eggroll },
      { id: 'r6', no: '12', name: 'Shrimp Wrapped in Beef', en: 'Grilled', d: 'Grilled shrimp wrapped with thin-sliced beef.', p: 15.95, img: IMG.grill, f: 'g' },
      { id: 'r7', no: '13', name: 'Crab & Cream Cheese Wontons', en: '5 pcs', d: 'Golden and crunchy.', p: 8.75, img: IMG.wonton },
      { id: 'r8', no: '14', name: 'Chicken Dumplings', en: '6 pcs', d: 'Steamed or fried.', p: 8.75, img: IMG.dump, mods: [{ name: 'Style', req: true, opts: [['Steamed', 0], ['Fried', 0]] }] },
      { id: 'r9', no: '15', name: 'Grilled Mussels', en: '1 dozen', d: 'Butter and scallions.', p: 21.95, img: IMG.shell, f: 'g' },
      { id: 'r10', no: '16', name: 'Fried Soft Shell Crab', en: '2 crabs', d: 'Crisp, whole soft shell crab.', p: 19.95, img: IMG.crab },
    ]},
    { cat: 'Phở', vn: 'Rice noodle soup · beef bone broth', items: [
      { id: 'p1', no: '17', name: 'Phở Đặc Biệt', en: 'House special', d: 'Steak, brisket, meatball and tripe.', p: 15.95, img: IMG.pho, tag: 'GF', f: 'g', mods: PHO },
      { id: 'p2', no: '18', name: 'Phở Tái', en: 'Rare steak', d: 'Thin-sliced rare lean steak.', p: 15.95, img: IMG.pho2, f: 'g', mods: PHO },
      { id: 'p3', no: '19', name: 'Phở Nạm', en: 'Brisket', d: 'Tender brisket.', p: 15.95, img: IMG.pho, f: 'g', mods: PHO },
      { id: 'p4', no: '20', name: 'Phở Bò Viên', en: 'Beef meatball', d: 'Beef meatballs.', p: 15.95, img: IMG.soup, f: 'g', mods: PHO },
      { id: 'p5', no: '21', name: 'Phở Gà', en: 'Chicken', d: 'Chicken phở.', p: 15.95, img: IMG.phoga, f: 'g', mods: PHO },
      { id: 'p6', no: '22', name: 'Phở Chay', en: 'Vegetarian', d: 'Tofu and vegetables. Ask for vegan broth.', p: 15.95, img: IMG.phoga, f: 'gv', mods: PHO },
    ]},
    { cat: 'Noodle Soups', vn: 'Bún bò Huế · hủ tiếu', items: [
      { id: 's1', no: '23', name: 'Bún Bò Huế', en: 'Central-style beef', d: 'Beef brisket in a bold, spicy lemongrass broth.', p: 16.95, img: IMG.hue, f: 'gh', mods: [SIZE] },
      { id: 's2', no: '24', name: 'Mì Đồ Biển', en: 'Seafood egg noodle soup', d: 'Southern Vietnam–style, with a kick.', p: 16.95, img: IMG.soup, f: 'h', mods: [SIZE] },
      { id: 's3', no: '25', name: 'Hủ Tiếu Đồ Biển', en: 'Seafood rice noodle soup', d: 'Seafood, fresh vegetables and rice noodles.', p: 16.95, img: IMG.soup, f: 'gh', mods: [SIZE] },
      { id: 's4', no: '26', name: 'Lẩu Đồ Biển', en: 'Seafood hot pot', d: 'Calamari, mussels, shrimp, white fish and seasonal vegetables in lemongrass broth. Rice to share.', p: 25.95, img: IMG.hue, tag: 'Share', f: 'h', mods: [{ name: 'Size', req: true, opts: [['Small', 0], ['Medium', 8], ['Large', 21]] }] },
    ]},
    { cat: 'Rice, Bún & Gỏi', vn: 'Cơm · vermicelli · salads', items: [
      { id: 'b1', no: '27', name: 'Cơm Thịt Nướng', en: 'Grilled meat rice plate', d: 'Steamed jasmine rice with your choice of grilled meat.', p: 17.95, img: IMG.rice, f: 'g', mods: [MEAT3] },
      { id: 'b2', no: '28', name: 'Cơm Đặc Biệt', en: 'Combination rice plate', d: 'All the grilled meats, or grilled shrimp.', p: 18.95, img: IMG.rice, f: 'g' },
      { id: 'b3', no: '29', name: 'Bún Thịt Nướng', en: 'Grilled vermicelli bowl', d: 'Lettuce, cucumber, sprouts, an egg roll and house sauce.', p: 17.95, img: IMG.bun, f: 'g', mods: [MEAT4] },
      { id: 'b4', no: '30', name: 'Bún Tôm / Đặc Biệt', en: 'Shrimp or combination bowl', d: 'Grilled shrimp, or a little of everything.', p: 18.95, img: IMG.bun, f: 'g' },
      { id: 'b5', no: '31', name: 'Fried Rice', en: 'Cơm chiên', d: 'Vegetarian, chicken, beef or pork.', p: 17.95, img: IMG.rice, mods: [MEAT4] },
      { id: 'b6', no: '32', name: 'Gỏi Gà', en: 'Grilled chicken salad', d: 'Herbs, cabbage, cucumber and house sauce.', p: 18.95, img: IMG.bun, f: 'gh' },
      { id: 'b7', no: '33', name: 'Gỏi Tôm Thịt', en: 'Shrimp & pork salad', d: 'Shrimp, grilled pork, herbs and cabbage.', p: 19.95, img: IMG.bun, f: 'gh' },
    ]},
    { cat: 'House Specials', vn: 'Wok · clay pot', items: [
      { id: 'w1', no: '34', name: 'Lemongrass Butter Chicken', en: 'Signature', d: 'Chicken sautéed in lemongrass butter.', p: 18.95, img: IMG.grill, tag: 'Signature', f: 'gh' },
      { id: 'w2', no: '35', name: 'Lemongrass Butter Shrimp', en: 'Signature', d: 'Shrimp and vegetables in lemongrass butter.', p: 20.95, img: IMG.grill, f: 'g' },
      { id: 'w3', no: '36', name: 'Shaken Beef Hot Salad', en: 'Bò lúc lắc', d: 'Seared cubed beef over a hot salad.', p: 19.95, img: IMG.grill, tag: 'Signature' },
      { id: 'w4', no: '37', name: 'Lemon Beef Entrée Salad', en: 'Bò tái chanh', d: 'Lime-cured beef with herbs.', p: 19.95, img: IMG.bun },
      { id: 'w5', no: '38', name: 'Cá Kho Tộ', en: 'Clay pot blackened salmon', d: 'Caramelized, peppery and deeply savory.', p: 25.95, img: IMG.fish, f: 'gh' },
      { id: 'w6', no: '39', name: 'Garlic Basil Mussels', en: 'Clay pot', d: 'New Zealand mussels in garlic basil.', p: 23.95, img: IMG.shell, f: 'h' },
      { id: 'w7', no: '40', name: 'Claypot Beef in Tomato', en: 'Bò sốt cà', d: 'Beef braised in tomato sauce.', p: 19.95, img: IMG.grill },
      { id: 'w8', no: '41', name: 'Mongolian Beef', en: 'Wok', d: 'Spicy and saucy.', p: 18.95, img: IMG.grill, f: 'h' },
      { id: 'w9', no: '42', name: 'Chow Fun', en: 'Wide rice noodles', d: 'Grilled chicken, pork or beef.', p: 18.95, img: IMG.bun, f: 'g', mods: [MEAT3] },
      { id: 'w10', no: '43', name: 'Crispy Tofu in Sesame', en: 'Vegan', d: 'Crispy tofu in sesame sauce.', p: 18.95, img: IMG.rice, f: 'hv' },
    ]},
    { cat: 'Drinks', vn: 'Đồ uống', items: [
      { id: 'd1', no: '44', name: 'House Ginger Ale', en: 'Made in-house', d: 'Fresh ginger, sparkling and sharp. Regulars always order one.', p: 5.5, tag: 'House-made', img: IMG.boba },
      { id: 'd2', no: '45', name: 'Cà Phê Sữa Đá', en: 'Vietnamese iced coffee', d: 'Strong drip coffee with condensed milk.', p: 6, img: IMG.coffee },
      { id: 'd3', no: '46', name: 'Thai Iced Tea', en: 'Trà Thái', d: 'Creamy and sweet.', p: 5.5, img: IMG.boba },
      { id: 'd4', no: '47', name: 'Jasmine Tea', en: 'Hot or cold', d: 'Fragrant jasmine tea.', p: 2.95 },
    ]},
  ];

  const ALL = {};
  MENU.forEach(c => c.items.forEach(i => (ALL[i.id] = i)));

  const KEY = 'gsg-cart-v1';
  let mem = [];
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return mem; } };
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
