/* J’s Noodles Star Thai demo — menu data + cart store (localStorage). Demo only: no payments. */
(function () {
  const U = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w || 600}&q=70`;
  const IMG = {
    padthai: '1758979690131-11e2aa0b142b', drunken: '1741243413081-999c4b1a80ab', seeew: '1645696329525-8ec3bee460a9',
    curry: '1761314037238-e4da5023e844', curry2: '1455619452474-d2be8b1e70cd', soup: '1618449840665-9ed506d73a34',
    tomyum: '1548943487-a2e4e43b4853', noodlesoup: '1590420882553-4f9150b71f92', pineapple: '1680674774705-90b4904b3a7f',
    rice: '1652615390016-53073cfc36ce', mango: '1705234384751-84081009588e', mango2: '1561087701-13705d0139ca',
    rolls: '1560162071-da4c4a91077a', eggroll: '1787273670681-b1886c2807a3', dump: '1768046308289-469b32eeec5c',
    satay: '1597311280719-b6bb2ca37f62', salad: '1582801205465-c0d029e85a1c', table: '1675150277436-9c7348972c11',
    stir: '1632660373393-c83bf5413d16', fish: '1720949579179-b4d04403f548', coffee: '1760769214612-aff51cd270bd',
  };
  // Free choices only: we don't know the restaurant's add-on prices.
  const PROT = { name: 'Protein', req: true, opts: [['Chicken', 0], ['Pork', 0], ['Beef', 0], ['Tofu & veggies', 0], ['Shrimp', 0]] };
  const SPICE = { name: 'Spice level', req: true, opts: [['Mild', 0], ['Medium', 0], ['Hot', 0], ['Thai hot 🔥', 0]] };
  const RICE = { name: 'Rice', req: true, opts: [['Jasmine rice', 0], ['Sticky rice', 0], ['No rice', 0]] };
  const M = [PROT, SPICE];

  const MENU = [
    { cat: 'Noodles', vn: 'Gŭay tĭao · wok-fried', items: [
      { id: 'n1', no: '1', name: 'Pad Thai Noodles', en: 'ผัดไทย', d: 'Thin rice noodles, egg, bean sprouts, green onion and crushed peanuts. Regulars say the noodles are so fine they eat like angel hair.', p: 14.95, img: IMG.padthai, tag: 'Most ordered', mods: M },
      { id: 'n0', no: '0', name: 'Country Pad Thai', en: 'House style', d: 'The house twist on pad thai — less sweet, more smoky wok. A cult favorite on Federal.', p: 14.95, img: IMG.stir, tag: 'House favorite', mods: M },
      { id: 'n3', no: '3', name: 'Drunken Noodles', en: 'Pad Kee Mao · ผัดขี้เมา', d: 'Fresh wide rice noodles, chili, garlic, bell pepper and holy basil. The dish regulars name first.', p: 14.95, img: IMG.drunken, tag: 'Spicy', mods: M },
      { id: 'n4', no: '4', name: 'Pad See Ew', en: 'ผัดซีอิ๊ว', d: 'Fresh wide rice noodles stir-fried with broccoli and egg in black soy sauce.', p: 14.95, img: IMG.seeew, mods: M },
      { id: 'n5', no: '5', name: 'Prik Pow Noodles', en: 'Chili paste noodles', d: 'Wide rice noodles with roasted chili paste, broccoli, carrot, onion, bell pepper and cashews.', p: 14.95, img: IMG.drunken, mods: M },
      { id: 'n7', no: '7', name: 'Bangkok Noodles', en: 'Yellow curry noodles', d: 'Rice noodles stir-fried with mixed vegetables and egg in yellow curry sauce.', p: 14.95, img: IMG.stir, mods: M },
      { id: 'n2', no: '2', name: 'Pad Thai Woon Sen', en: 'Bean thread noodles', d: 'Glass noodles done pad-thai style with egg, sprouts and peanuts.', p: 14.95, img: IMG.padthai, mods: M },
      { id: 'n39', no: '39', name: 'Curry Noodles', en: 'Your choice of curry', d: 'Choice of curry ladled over steamed rice noodles.', p: 16.95, img: IMG.curry, mods: [{ name: 'Curry', req: true, opts: [['Panang', 0], ['Green', 0], ['Red', 0], ['Yellow', 0]] }, PROT, SPICE] },
    ]},
    { cat: 'Soups', vn: 'Tom yum · tom kha · noodle bowls', items: [
      { id: 's2', no: 'S2', name: 'Tom Kha', en: 'Coconut lemon soup · ต้มข่า', d: 'Coconut milk, galangal, lemongrass, lime leaf and mushroom. Guests call it the best in Denver.', p: 7.95, img: IMG.soup, tag: 'Must try', mods: M },
      { id: 's1', no: 'S1', name: 'Tom Yum', en: 'Spicy lemon soup · ต้มยำ', d: 'Hot and sour lemongrass broth with lime, chili and mushroom.', p: 7.95, img: IMG.tomyum, tag: 'Spicy', mods: M },
      { id: 's21', no: '21', name: 'Sliced Beef Noodle Soup', en: 'Gŭay tĭao néua', d: 'Rice noodles, tender sliced beef, bean sprouts and herbs in a deep beef broth.', p: 14.95, img: IMG.noodlesoup, mods: [SPICE] },
      { id: 's27', no: '27', name: 'Seafood Noodle Soup', en: 'Shrimp, squid, fish', d: 'A generous seafood bowl in clear broth with rice noodles.', p: 18.95, img: IMG.tomyum, mods: [SPICE] },
    ]},
    { cat: 'Curries', vn: 'Gaeng · served with jasmine rice', items: [
      { id: 'c32', no: '32', name: 'Panang Curry', en: 'พะแนง', d: 'Rich, nutty red curry with coconut milk, bell pepper and lime leaf.', p: 14.95, img: IMG.curry, tag: 'Fan favorite', mods: [PROT, SPICE, RICE] },
      { id: 'c34', no: '34', name: 'Green Curry', en: 'แกงเขียวหวาน', d: 'Green chili curry with bamboo shoot, eggplant and Thai basil.', p: 14.95, img: IMG.curry2, mods: [PROT, SPICE, RICE] },
      { id: 'c37', no: '37', name: 'Pineapple Curry', en: 'Red curry · pineapple', d: 'Sweet-hot red curry with pineapple and tomato. Reviewers rave about this one.', p: 14.95, img: IMG.curry, mods: [PROT, SPICE, RICE] },
      { id: 'c35', no: '35', name: 'Massaman Curry', en: 'มัสมั่น', d: 'Mild, warm-spiced curry with potato, onion and peanuts.', p: 14.95, img: IMG.curry2, mods: [PROT, SPICE, RICE] },
      { id: 'c36', no: '36', name: 'Jungle Curry', en: 'Gang Parh · no coconut', d: 'A fierce, brothy curry with no coconut milk. Hot!', p: 14.95, img: IMG.curry2, tag: 'Hot!', mods: [PROT, SPICE, RICE] },
    ]},
    { cat: 'Rice & Wok', vn: 'Kao pad · stir-fry', items: [
      { id: 'r31', no: '31', name: 'Pineapple Fried Rice', en: 'ข้าวผัดสับปะรด', d: 'Fried rice with pineapple, cashews, raisins, egg and a touch of curry powder.', p: 14.95, img: IMG.pineapple, tag: 'Signature', mods: M },
      { id: 'r29', no: '29', name: 'Thai Fried Rice', en: 'Kau Pad', d: 'Jasmine rice wok-fried with egg, onion, tomato and green onion.', p: 14.95, img: IMG.rice, mods: M },
      { id: 'r30', no: '30', name: 'Spicy Fried Rice', en: 'Kau Pad Gra Pow', d: 'Fried rice with chili, garlic and holy basil.', p: 14.95, img: IMG.rice, tag: 'Spicy', mods: M },
      { id: 'w10', no: '10', name: 'Pad Prik Pow', en: 'Fried chili paste', d: 'Stir-fried with roasted chili paste, vegetables and cashew nuts. With rice.', p: 14.95, img: IMG.stir, mods: M },
      { id: 'w17', no: '17', name: 'Sweet & Sour', en: 'Pad preow wan', d: 'Pineapple, tomato, cucumber, onion and bell pepper in sweet & sour sauce. With rice.', p: 14.95, img: IMG.stir, mods: M },
      { id: 'w20', no: '20', name: 'Sautéed Seafood', en: 'Shrimp, squid, mussel', d: 'Mixed seafood wok-tossed with chili, garlic and basil. With rice.', p: 19.95, img: IMG.stir, mods: [SPICE] },
      { id: 'w40', no: '40', name: 'Three Flavor Fish', en: 'Pla sam rot', d: 'Crispy fish topped with a sweet, sour and spicy chili sauce. With rice.', p: 19.95, img: IMG.fish, mods: [SPICE] },
    ]},
    { cat: 'Salads & Starters', vn: 'Yum · larb · small plates', items: [
      { id: 'a6', no: 'S6', name: 'Larb', en: 'ลาบ', d: 'Minced meat tossed with lime, chili, toasted rice, mint and cilantro.', p: 14.95, img: IMG.salad, mods: M },
      { id: 'a5', no: 'S5', name: 'Beef Salad', en: 'Yum néua', d: 'Grilled beef with onion, tomato, cucumber and mint in spicy lime dressing.', p: 14.95, img: IMG.salad, mods: [SPICE] },
      { id: 'a1', no: 'S1', name: 'Papaya Salad', en: 'Som tum · ส้มตำ', d: 'Shredded green papaya pounded with garlic, chili, lime and tomato.', p: 9.95, img: IMG.salad, mods: [SPICE] },
      { id: 'a10', no: '—', name: 'Thai Egg Rolls', en: '4 pieces', d: 'Crispy rolls with sweet chili sauce.', p: 7.95, img: IMG.eggroll },
      { id: 'a11', no: '—', name: 'Pan Seared Dumplings', en: '6 pieces', d: 'Golden-bottomed dumplings with house dipping sauce.', p: 8.95, img: IMG.dump },
      { id: 'a12', no: '—', name: 'Chicken Satay', en: 'With peanut sauce', d: 'Grilled skewers, peanut sauce and cucumber relish.', p: 9.95, img: IMG.satay },
      { id: 'a13', no: '—', name: 'Fresh Spring Rolls', en: '2 pieces', d: 'Rice paper, shrimp, lettuce, herbs and vermicelli.', p: 7.95, img: IMG.rolls },
    ]},
    { cat: 'Dessert & Drinks', vn: 'Kanom · cha yen', items: [
      { id: 'x1', no: '—', name: 'Mango Sticky Rice', en: 'Kau Neaw Ma Muong', d: 'Sweet sticky rice, ripe mango and warm coconut cream.', p: 6.95, img: IMG.mango, tag: 'Must try' },
      { id: 'x2', no: '—', name: 'Thai Custard & Sticky Rice', en: 'Sang kaya', d: 'House custard over sticky rice doused in sweet coconut milk. The dessert that converts people.', p: 6.95, img: IMG.mango2 },
      { id: 'x3', no: '—', name: 'Sweet Sticky Rice', en: 'No mango', d: 'Coconut sticky rice on its own.', p: 3.0 },
      { id: 'x4', no: '—', name: 'Thai Iced Tea', en: 'Cha yen · ชาเย็น', d: 'Sweet, creamy, orange-gold.', p: 4.95 },
      { id: 'x5', no: '—', name: 'Thai Iced Coffee', en: 'Oliang', d: 'Strong, sweet, over ice.', p: 4.95, img: IMG.coffee },
    ]},
  ];

  const ALL = {};
  MENU.forEach(c => c.items.forEach(i => (ALL[i.id] = i)));

  const KEY = 'jns-cart-v1';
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
