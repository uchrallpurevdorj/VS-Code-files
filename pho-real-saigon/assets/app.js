/* Phở Real Saigon demo — menu data + cart store (localStorage). Demo only: no payments. */
(function () {
  const U = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w || 600}&q=70`;
  const IMG = {
    pho: '1766050586763-723571af4dde', pho2: '1631709497146-a239ef373cf1', pho3: '1701480253822-1842236c9a97',
    phoga: '1582878826629-29b7ad1cdc43', hue: '1597345637412-9fd611e758f3', soup: '1590420882553-4f9150b71f92',
    bun: '1763703544688-2ac7839b0659', rolls: '1560162071-da4c4a91077a', rolls2: '1772004839635-77804fbc7729',
    platter: '1780842815020-72b09350ffe7', eggroll: '1787273670681-b1886c2807a3', rocket: '1786174045051-673a64444d72',
    dump: '1768046308289-469b32eeec5c', wonton: '1638502521795-89107ac5e246', bao: '1496116218417-1a781b1c416c',
    calamari: '1763467940825-d067fb3baf22', grill: '1597311280719-b6bb2ca37f62', curry: '1761314037238-e4da5023e844',
    padthai: '1758979690131-11e2aa0b142b', coffee: '1760769214612-aff51cd270bd', boba: '1774979300628-12e379acea7b',
  };
  // Free choices only: we don't know the restaurant's add-on prices.
  const PHO = [
    { name: 'Garnish plate', multi: true, opts: [['Thai basil', 0], ['Bean sprouts', 0], ['Jalapeño', 0], ['Lime', 0]], def: [0, 1, 2, 3] },
    { name: 'For takeout', multi: true, opts: [['Broth packed separately', 0], ['Extra sauce (hoisin & sriracha)', 0]] },
  ];
  const MEAT = { name: 'Grilled meat', req: true, opts: [['Pork', 0], ['Beef', 0], ['Chicken', 0]] };
  const MEAT_T = { name: 'Filling', req: true, opts: [['Grilled beef', 0], ['Chicken', 0], ['Pork', 0], ['Tofu', 0]] };
  const SPICE = { name: 'Spice level', req: true, opts: [['Mild', 0], ['Medium', 0], ['Hot', 0], ['Saigon hot 🔥', 0]] };

  const MENU = [
    { cat: 'Phở', vn: 'Beef & chicken noodle soup', items: [
      { id: '1p', no: '1P', name: 'Phở Tái', en: 'Rare steak', d: 'Thin rare steak that cooks right in the hot, slow-simmered beef broth.', p: 13.95, img: IMG.pho, tag: 'Classic', mods: PHO },
      { id: '2p', no: '2P', name: 'Phở Tái, Chín', en: 'Rare steak & brisket', d: 'Rare steak and tender brisket in beef broth.', p: 13.95, img: IMG.pho2, mods: PHO },
      { id: '3p', no: '3P', name: 'Phở Tái, Gân', en: 'Rare steak & tendon', d: 'Rare steak and soft, silky tendon.', p: 13.95, img: IMG.pho3, mods: PHO },
      { id: '8p', no: '8P', name: 'Phở Đặc Biệt', en: 'House special combination', d: 'Rare steak, brisket, tendon, tripe and meatball — the full bowl.', p: 13.95, img: IMG.pho, tag: 'House special', mods: PHO },
      { id: '10p', no: '10P', name: 'Phở Chín, Gân', en: 'Brisket & tendon', d: 'Well-done brisket and tendon in beef broth.', p: 13.95, img: IMG.pho2, mods: PHO },
      { id: '11p', no: '11P', name: 'Phở Chín, Sách', en: 'Brisket & tripe', d: 'Brisket and tripe for the traditionalists.', p: 13.95, img: IMG.pho3, mods: PHO },
      { id: '12p', no: '12P', name: 'Phở Gà', en: 'White meat chicken · chicken broth', d: 'Clear chicken broth with tender white meat chicken.', p: 13.95, img: IMG.phoga, mods: PHO },
      { id: '13p', no: '13P', name: 'Phở Bò Viên', en: 'Beef meatball', d: 'Bouncy beef meatballs in beef broth.', p: 13.95, img: IMG.soup, mods: PHO },
      { id: '14p', no: '14P', name: 'Phở Tôm', en: 'Shrimp · spicy chicken broth', d: 'Shrimp in a spicy chicken broth.', p: 13.95, img: IMG.phoga, mods: PHO },
      { id: '17p', no: '17P', name: 'Bún Bò Huế', en: 'Spicy lemongrass beef soup', d: 'Spicy lemongrass broth with brisket and thick round vermicelli.', p: 14.5, img: IMG.hue, tag: 'Spicy', mods: PHO },
      { id: '20p', no: '20P', name: 'Phở Bò Cay', en: 'Spicy grilled beef', d: 'Grilled beef with a chili kick in beef broth.', p: 13.95, img: IMG.pho2, mods: PHO },
    ]},
    { cat: 'Bún', vn: 'Vermicelli bowls', items: [
      { id: '1b', no: '1B', name: 'Bún Đặc Biệt', en: 'Special combination vermicelli', d: 'Vermicelli with grilled meats, egg roll, fresh herbs, pickles, peanuts and nước chấm. The bowl regulars name first.', p: 17.5, img: IMG.bun, tag: 'Signature' },
    ]},
    { cat: 'Appetizers', vn: 'Khai vị', items: [
      { id: '1a', no: '1A', name: 'Saigon Tứ Quý', en: 'Saigon appetizer · serves 2', d: 'Grilled shrimp, beef, pork, chicken and egg rolls with lettuce, cucumber, herbs, rice noodles and rice paper — roll your own at the table.', p: 34.95, img: IMG.rolls2, tag: 'For two' },
      { id: '2a', no: '2A', name: 'Saigon Combination', en: 'Sampler platter', d: 'A generous mix of house appetizers to share.', p: 34.94, img: IMG.platter },
      { id: '3a', no: '3A', name: 'Gỏi Cuốn', en: 'Spring rolls (2)', d: 'Rice paper wrapped around steamed shrimp, pork, lettuce and rice noodles. Peanut sauce.', p: 6.95, img: IMG.rolls },
      { id: '4a', no: '4A', name: 'Gỏi Cuốn Thịt Nướng', en: 'Spring rolls with grilled meat (2)', d: 'Fresh rolls with your choice of grilled pork, beef or chicken.', p: 7.5, img: IMG.rolls2, mods: [MEAT] },
      { id: '5a', no: '—', name: 'Gỏi Cuốn Tôm Nướng', en: 'Spring rolls with grilled shrimp (2)', d: 'Fresh rolls with grilled shrimp, herbs and vermicelli.', p: 7.95, img: IMG.rolls },
      { id: '6a', no: '—', name: 'Chả Giò', en: 'Crispy egg rolls', d: 'Golden, crackly egg rolls with special sauce.', p: 9.95, img: IMG.eggroll },
      { id: '7a', no: '—', name: 'Chả Giò Chay', en: 'Vegetarian egg rolls (3)', d: 'Crispy rolls filled with vegetables and tofu.', p: 9.95, img: IMG.eggroll, tag: 'Veg' },
      { id: '8a', no: '—', name: 'Bánh Bao', en: 'Steamed buns (2)', d: 'Soft steamed buns with your choice of filling.', p: 7.95, img: IMG.bao, mods: [MEAT_T] },
      { id: '10a', no: '10A', name: 'Chicken Dumplings', en: '6 pieces', d: 'Steamed or deep fried. Served with house sauce.', p: 6.95, img: IMG.dump, mods: [{ name: 'Style', req: true, opts: [['Steamed', 0], ['Deep fried', 0]] }] },
      { id: '11a', no: '11A', name: 'Crab Cheese Wontons', en: 'Hoành thánh chiên · 6 pieces', d: 'Crab meat and cream cheese blended with onions. Sweet & sour sauce.', p: 7.95, img: IMG.wonton },
      { id: '12a', no: '12A', name: 'Trio', en: 'Egg rolls · dumplings · wontons', d: 'Two egg rolls, two chicken dumplings and two cheese wontons. Sweet & sour sauce.', p: 8.5, img: IMG.eggroll, tag: 'Sampler' },
      { id: '13a', no: '13A', name: 'Spicy Beef', en: 'Bò cay', d: 'Seared beef with chili and aromatics.', p: 7.95, img: IMG.grill },
      { id: '14a', no: '14A', name: 'Tôm Hỏa Tiễn', en: 'Fried rocket shrimp · 6 pieces', d: 'Egg roll wrappers stuffed with shrimp and cream cheese, fried crisp.', p: 10.5, img: IMG.rocket },
      { id: '15a', no: '15A', name: 'Mực Rang Muối', en: 'Calamari', d: 'Tender calamari coated with seasoned butter. Served with chili sauce.', p: 15.5, img: IMG.calamari },
      { id: 'ed', no: '—', name: 'Edamame', en: 'Lightly salted', d: 'Steamed soybeans, sea salt.', p: 6 },
    ]},
    { cat: 'Mains', vn: 'Curry · wok · Thai', items: [
      { id: 'm1', no: '—', name: 'Cà Ri Gà', en: 'Chicken curry', d: 'Coconut curry with potato and carrot. A guest favorite.', p: 15.5, img: IMG.curry, mods: [{ name: 'Served with', req: true, opts: [['Jasmine rice', 0], ['Rice noodles', 0]] }, SPICE] },
      { id: 'm2', no: '—', name: 'Kung Pao Tofu', en: 'Wok-tossed', d: 'Crispy tofu, peppers, peanuts and chili.', p: 14.5, mods: [SPICE] },
      { id: 'm3', no: '—', name: 'Pad Thai', en: 'Rice noodles', d: 'Tamarind, egg, sprouts, peanuts and lime.', p: 14.95, img: IMG.padthai, mods: [{ name: 'Protein', req: true, opts: [['Chicken', 0], ['Tofu', 0], ['Shrimp', 0]] }, SPICE] },
    ]},
    { cat: 'Drinks', vn: 'Coffee · tea · smoothies', items: [
      { id: 'd1', no: '—', name: 'Cà Phê Sữa Đá', en: 'Vietnamese iced coffee', d: 'Strong drip coffee over condensed milk and ice.', p: 5.5, img: IMG.coffee },
      { id: 'd2', no: '—', name: 'Thai Iced Tea', en: 'Trà Thái', d: 'Sweet, creamy, orange-gold.', p: 5 },
      { id: 'd3', no: '—', name: 'Boba Milk Tea', en: 'Trà sữa trân châu', d: 'Chewy tapioca pearls in milk tea.', p: 6, img: IMG.boba, mods: [{ name: 'Flavor', req: true, opts: [['Taro', 0], ['Jasmine', 0], ['Brown sugar', 0]] }] },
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
