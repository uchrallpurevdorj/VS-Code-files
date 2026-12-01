/* Saigon Bistro demo — menu data + cart store (localStorage). Demo only: no payments. */
(function () {
  const U = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w || 600}&q=70`;
  const IMG = {
    pho: '1766050586763-723571af4dde', pho2: '1631709497146-a239ef373cf1', phoga: '1582878826629-29b7ad1cdc43',
    hue: '1597345637412-9fd611e758f3', soup: '1590420882553-4f9150b71f92', bun: '1763703544688-2ac7839b0659',
    rolls: '1560162071-da4c4a91077a', rolls2: '1772004839635-77804fbc7729', eggroll: '1787273670681-b1886c2807a3',
    wonton: '1638502521795-89107ac5e246', dump: '1768046308289-469b32eeec5c', calamari: '1763467940825-d067fb3baf22',
    grill: '1597311280719-b6bb2ca37f62', curry: '1761314037238-e4da5023e844', crab: '1569904400880-17901e6acc0c',
    crab2: '1609834272245-8ca8337f81f7', fish: '1586198618297-c1b33f900523', shell: '1562158079-e4b9ed06b62d',
    rice: '1652615390016-53073cfc36ce', table: '1672858502748-fb7dc81ef830', coffee: '1760769214612-aff51cd270bd',
    boba: '1774979300628-12e379acea7b', spread: '1710508876894-59022309c1d9',
  };
  // Free choices only: we don't know the restaurant's add-on prices.
  const HERBS = { name: 'Phở plate', multi: true, opts: [['Basil', 0], ['Bean sprouts', 0], ['Jalapeño', 0], ['Lime', 0]], def: [0, 1, 2, 3] };
  const TOGO = { name: 'For takeout', multi: true, opts: [['Broth packed separately', 0], ['Steak packed raw (cook in hot broth)', 0]] };
  const PHO = [HERBS, TOGO];
  const PROT = { name: 'Protein', req: true, opts: [['Beef', 0], ['Chicken', 0], ['Shrimp', 0], ['Seafood', 0], ['Tofu', 0]] };
  const STYLE = { name: 'Noodles', req: true, opts: [['Crispy pan-fried', 0], ['Soft stir-fried', 0]] };
  const EGG = { name: 'Extras', multi: true, opts: [['Mint (on request)', 0], ['Extra fish sauce', 0]] };

  const MENU = [
    { cat: 'Phở', vn: 'Beef noodle soup', items: [
      { id: '18', no: '18', name: 'Phở Đặc Biệt', en: 'Combination phở', d: 'Rare steak, brisket, flank, tendon and tripe in slow-cooked beef broth. The regulars’ weekly bowl.', p: 15.99, img: IMG.pho, tag: 'Most ordered', mods: PHO },
      { id: '20', no: '20', name: 'Phở Tái', en: 'Rare steak', d: 'Thin rare steak that cooks right in the hot broth.', p: 15.99, img: IMG.pho2, mods: PHO },
      { id: '23', no: '23', name: 'Phở Tái, Chín', en: 'Rare steak & brisket', d: 'Rare steak and tender brisket.', p: 15.99, img: IMG.pho, mods: PHO },
      { id: '19', no: '19', name: 'Phở Bò Viên', en: 'Beef meatball', d: 'Bouncy beef meatballs in beef broth.', p: 15.99, img: IMG.soup, mods: PHO },
      { id: '26', no: '26', name: 'Phở Gà', en: 'Shredded chicken breast', d: 'Shredded chicken breast in clear broth.', p: 15.99, img: IMG.phoga, mods: PHO },
      { id: '27', no: '27', name: 'Phở Chay', en: 'Tofu & vegetables', d: 'Tofu and vegetables — a regular favorite.', p: 15.99, img: IMG.phoga, tag: 'Veg', mods: PHO },
      { id: '107', no: '107', name: 'Phở Đồ Biển', en: 'Seafood phở', d: 'Shrimp, squid and imitation crab in beef broth.', p: 16.99, img: IMG.soup, mods: PHO },
    ]},
    { cat: 'Specialty Soups', vn: 'Bún bò Huế · hủ tiếu · bánh canh', items: [
      { id: '30', no: '30', name: 'Bún Bò Huế', en: 'Spicy lemongrass noodle soup', d: 'Spicy lemongrass broth with beef shank and pork paste. Pork blood and hock optional.', p: 21.5, img: IMG.hue, tag: 'Spicy', mods: [{ name: 'Add-ins', multi: true, opts: [['Pork blood', 0], ['Pork hock', 0]] }] },
      { id: '35', no: '35', name: 'Hủ Tiếu Đặc Biệt', en: 'Special clear noodle soup', d: 'BBQ pork, ground pork, crab, squid, shrimp and shrimp pastry. Soup or dry.', p: 21.5, img: IMG.soup, mods: [{ name: 'Style', req: true, opts: [['Soup', 0], ['Dry (broth on side)', 0]] }] },
      { id: '28', no: '28', name: 'Bánh Canh Tôm Cua', en: 'Crab & shrimp tapioca noodle soup', d: 'Thick tapioca noodles, shrimp, fried shrimp paste, real and imitation crab.', p: 21.5, img: IMG.hue },
    ]},
    { cat: 'Bún', vn: 'Vermicelli bowls', items: [
      { id: '36a', no: '36a', name: 'Bún Đặc Biệt', en: 'Combination noodle bowl', d: 'Chicken, pork, shrimp and egg rolls over vermicelli with pickles, sprouts, lettuce and peanuts. #2 most liked.', p: 20.75, img: IMG.bun, tag: 'Best seller', mods: [EGG] },
      { id: '36b', no: '36b', name: 'Bún Bò Chả Giò', en: 'Grilled beef & egg roll', d: '“The beef is delicious and there is a lot of it.”', p: 20.25, img: IMG.bun, mods: [EGG] },
      { id: '37', no: '37', name: 'Bún Bò Xào Sả Ớt', en: 'Lemongrass beef', d: 'Stir-fried lemongrass-chili beef over vermicelli.', p: 20.25, img: IMG.grill, mods: [EGG] },
      { id: '38', no: '38', name: 'Bún Đậu Hủ Xào Sả Ớt', en: 'Lemongrass tofu', d: 'Stir-fried lemongrass tofu over vermicelli.', p: 20.25, img: IMG.bun, tag: 'Veg', mods: [EGG] },
    ]},
    { cat: 'Cơm', vn: 'Rice plates & fried rice', items: [
      { id: '53', no: '53', name: 'Cơm Đặc Biệt', en: 'Combination rice plate', d: 'Egg rolls, grilled chicken, grilled pork chop, grilled pork and grilled shrimp. The #1 best seller.', p: 21.85, img: IMG.rice, tag: '#1 Best seller' },
      { id: '52', no: '52', name: 'Cơm Gà Rô Ti', en: 'Rotisserie Cornish hen', d: 'A whole rotisserie Cornish hen over rice.', p: 21.85, img: IMG.grill },
      { id: '54', no: '54', name: 'Cơm Sườn Nướng', en: 'Grilled pork chops', d: 'Lemongrass-marinated pork chops, pickles and rice.', p: 19.75, img: IMG.grill },
      { id: '59', no: '59', name: 'Cơm Chiên Thập Cẩm', en: 'Combination fried rice', d: 'BBQ pork, chicken and shrimp with egg, peas, carrot and onion.', p: 20.75, img: IMG.rice },
    ]},
    { cat: 'Chef’s Specials', vn: 'Món đặc biệt', items: [
      { id: '64', no: '64', name: 'Bò Lúc Lắc', en: 'Shaking beef', d: 'Wok-seared medium-rare beef cubes with a side salad.', p: 25.5, img: IMG.grill, tag: 'Chef pick' },
      { id: '74', no: '74', name: 'Cà Ri', en: 'Vietnamese coconut curry', d: 'Coconut curry with carrots and kabocha squash. “Hands down the best I’ve had.”', p: 24.25, img: IMG.curry, mods: [PROT, { name: 'Served with', req: true, opts: [['Steamed rice', 0], ['Baguette', 0], ['Vermicelli', 0]] }] },
      { id: '68', no: '68', name: 'Cá Kho Tộ', en: 'Clay-pot catfish', d: 'Catfish braised in a sweet and savory caramel sauce. Bone-in or boneless.', p: 24.25, img: IMG.fish, mods: [{ name: 'Cut', req: true, opts: [['Boneless', 0], ['Bone-in', 0]] }] },
      { id: '73', no: '73', name: 'Vietnamese Pad Thai', en: 'Seafood stir-fry', d: 'Rice noodles stir-fried with seafood.', p: 22.99, img: IMG.rice },
      { id: '44', no: '44', name: 'Hủ Tiếu Áp Chảo', en: 'Chow fun', d: 'Thick rice noodles, crispy or soft, with your choice of protein.', p: 21.5, img: IMG.rice, mods: [PROT, STYLE] },
    ]},
    { cat: 'From the Sea', vn: 'Hải sản', items: [
      { id: '78', no: '78', name: 'Tôm Rang Muối', en: 'Salt & pepper shrimp', d: 'Fried shrimp tossed in garlic butter.', p: 24.99, img: IMG.shell },
      { id: '79', no: '79', name: 'Mực Rang Muối', en: 'Salt & pepper squid', d: 'Fried squid in garlic butter.', p: 23.99, img: IMG.calamari },
      { id: '6', no: '6', name: 'Cua Lột Chiên', en: 'Soft shell crab (2)', d: 'Fried soft shell crab with vegetables and rice noodles.', p: 22.99, img: IMG.crab2 },
      { id: '8', no: '8', name: 'Ốc Hương Nướng Bơ Tỏi', en: 'Grilled escargot', d: 'Grilled escargot in garlic butter.', p: 27.75, img: IMG.shell },
      { id: '10', no: '10', name: 'Chem Chép Nướng', en: 'Grilled mussels (10)', d: 'Grilled mussels with shallot butter sauce.', p: 21.99, img: IMG.shell },
      { id: '66', no: '66', name: 'Cá Chiên Xù', en: 'Whole fried tilapia', d: 'Whole crispy tilapia with mango-papaya salad. For the table.', p: 41.5, img: IMG.fish, tag: 'Share' },
    ]},
    { cat: 'Rice Paper & Starters', vn: 'Bánh tráng cuốn · khai vị', items: [
      { id: '91', no: '91', name: 'Saigon Bistro Đặc Biệt', en: 'Roll-your-own feast', d: 'Grilled chicken, pork, egg rolls, fried soft-shell crab and shrimp paste with rice paper, herbs and fish sauce. Feeds a group.', p: 53.99, img: IMG.rolls2, tag: 'For the table' },
      { id: '1', no: '1', name: 'Gỏi Cuốn', en: 'Spring rolls (2)', d: 'Pork, shrimp, rice noodles and lettuce in soft rice paper. Peanut sauce.', p: 9.25, img: IMG.rolls },
      { id: '3a', no: '3a', name: 'Chả Giò', en: 'Pork egg rolls (6)', d: 'Crispy pork egg rolls with lettuce and herbs. Guests say they’re the best in the area.', p: 15.5, img: IMG.eggroll, tag: 'Must try' },
      { id: '4', no: '4', name: 'Wonton Chiên', en: 'Crab cheese wontons (6)', d: 'Fried crab and cream cheese wontons.', p: 10.5, img: IMG.wonton },
      { id: '11', no: '11', name: 'Chicken Dumplings', en: 'Fried · 6 pieces', d: 'Golden fried chicken dumplings.', p: 10.5, img: IMG.dump },
    ]},
    { cat: 'Drinks & Dessert', vn: 'Đồ uống · tráng miệng', items: [
      { id: 'd1', no: '—', name: 'Thai Tea w/ Coffee Jelly', en: 'House drink', d: 'Creamy Thai tea over coffee jelly.', p: 6.5, img: IMG.boba },
      { id: 'd2', no: '—', name: 'Passion Fruit Lemonade Spritzer', en: 'House drink', d: 'Bright, tart and bubbly.', p: 6.5 },
      { id: 'd3', no: '—', name: 'Cà Phê Sữa Đá', en: 'Vietnamese iced coffee', d: 'Strong drip coffee, condensed milk, ice.', p: 6, img: IMG.coffee },
      { id: 'x1', no: '—', name: 'Chè Thái', en: 'Tropical fruit coconut dessert', d: 'Tropical fruit in sweet coconut milk.', p: 8.5 },
      { id: 'x2', no: '—', name: 'Flan', en: 'House-made caramel custard', d: 'Vietnamese egg custard with caramel.', p: 10.5 },
    ]},
  ];

  const ALL = {};
  MENU.forEach(c => c.items.forEach(i => (ALL[i.id] = i)));

  const KEY = 'sgb-cart-v1';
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
