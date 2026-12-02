/* Las Caras Mexican Grill demo — menu data (prices from lascaras.com/menu-1, Dec 2026; confirm with the restaurant) + cart store (localStorage). Demo only: no payments. */
(function () {
  const U = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w || 600}&q=70`;
  const IMG = {
    smoth: '1562059390-a761a084768e', smoth2: '1731090389603-d63060ee08a6', enchi: '1786052600217-992704210ff8', enchi2: '1570461226513-e08b58a52c53',
    quesa: '1759337169580-e21b49e1e8ce', relleno: '1786052599180-aea3127970b6', fajita: '1756521973435-4e4e1d2884b7', chips: '1648437595584-62d15da353b7',
    tacos: '1648437595587-e6a8b0cdf1f9', bfast: '1776286952319-53e7320e0cd0', eggs: '1585975754487-25489eabf36a', nachos: '1768252688649-13d169feadc0',
    nachos2: '1570466199120-80bba1eabad7', salad: '1589656613566-eab25964fb6b', steak: '1760322327926-65aaca03150b', meat: '1596995804697-27d11d43652e',
    gchili: '1792427566393-5c55fb19adb7', gchili2: '1722239312486-2675eac7cec3', spread: '1711306723534-d94adf3c2199', guac: '1700625914554-bbe8da256868',
    rice: '1584208632869-05fa2b2a5934', dessert: '1570974664655-c18622cc48fb', icecream: '1565087170449-fa23854a6100', margarita: '1556855810-ac404aa91e85',
  };
  const FILL = (extra) => ({ name: 'Filling', req: true, opts: [['Refried beans', 0], ['Chicken', 0], ['Ground beef', 0], ['Chicken + beef mix', 0], ['Grilled steak', extra == null ? 1 : extra]] });
  const SAUCE = { name: 'Smothered in', req: true, opts: [['Green chili', 0], ['Enchilada sauce', 0], ['Half & half', 0]] };
  const SAUCE3 = { name: 'Sauce', req: true, opts: [['Salsa', 0], ['Green chili', 0], ['Enchilada sauce', 0]] };
  const SALSA = { name: 'Salsa', req: true, opts: [['Red onion salsa', 0], ['Green chili', 0], ['Both', 0]], def: [0] };
  const COUNT = (two, three, label) => ({ name: 'How many', req: true, opts: [['One', 0], [label || 'Two', two], [label ? 'Three' : 'Trio', three]] });
  const TFILL = { name: 'Filling', req: true, opts: [['Bean', 0], ['Chicken', 0], ['Ground beef', 0], ['Grilled steak (+$1 each)', 1]] };

  const MENU = [
    { cat: 'Breakfast', vn: 'Burritos · Mon–Fri 8:30–11, Sat 9–11', items: [
      { id: 'k1', no: '01', name: 'Breakfast Burrito', en: 'Potatoes, cheese & eggs', d: 'Potatoes, cheese and eggs with green chili sausage, bacon, or the combo. Smother it in green chili.', p: 9.25, img: IMG.bfast, tag: 'Morning hit', mods: [{ name: 'Meat', req: true, opts: [['Green chili sausage', 0], ['Bacon', 0], ['Combo', 0]] }, { name: 'Make it', req: true, opts: [['Handheld', 0], ['Smothered in green chili & cheese', 5.7]] }] },
      { id: 'k2', no: '02', name: 'Meatless Breakfast Burrito', en: 'Potatoes, cheese & eggs', d: 'The same burrito without the meat. Handheld or smothered in green chili.', p: 8.75, img: IMG.eggs, tag: 'Veg', mods: [{ name: 'Make it', req: true, opts: [['Handheld', 0], ['Smothered in green chili & cheese', 5.2]] }] },
    ]},
    { cat: 'Starters', vn: 'Chips, dips & fries', items: [
      { id: 's1', no: '03', name: 'Chips & Red Onion Salsa', en: 'The famous one', d: 'The house red onion salsa people drive across town for. $1.00 dine-in, $2.95 to go.', p: 2.95, img: IMG.chips, tag: 'Signature' },
      { id: 's2', no: '04', name: 'Chips & Guacamole Salad', en: 'With salsa', d: 'Fresh guacamole salad with chips and salsa.', p: 10.49, img: IMG.guac },
      { id: 's3', no: '05', name: 'Warm Queso Dip', en: 'With chips', d: 'Hot melted queso served with a basket of chips.', p: 6.5, img: IMG.nachos2, mods: [{ name: 'Size', req: true, opts: [['Small', 0], ['Large', 3.45]] }] },
      { id: 's4', no: '06', name: 'Quesadilla', en: 'Lettuce, tomato, sour cream, guac', d: 'Griddled flour tortilla, melted cheese, with lettuce, tomato, sour cream and guacamole.', p: 13.95, img: IMG.quesa, mods: [{ name: 'Filling', req: true, opts: [['Cheese', 0], ['Grilled chicken', 2], ['Ground beef', 2], ['Grilled steak', 4]] }] },
      { id: 's5', no: '07', name: 'Nachos', en: 'Loaded', d: 'Topped with cheese, lettuce, tomato, sour cream and guacamole.', p: 13.95, img: IMG.nachos, mods: [{ name: 'Topping', req: true, opts: [['Bean', 0], ['Grilled chicken', 3], ['Ground beef', 3], ['Grilled steak', 5]] }] },
      { id: 's6', no: '08', name: 'Green Chili Cheese Fries', en: 'Smothered', d: 'Fries under homemade green chili and melted cheese.', p: 14.95, img: IMG.nachos2, tag: 'Popular' },
      { id: 's7', no: '09', name: 'Cheese Fries', en: '', d: 'Crisp fries with melted cheese.', p: 12.95, img: IMG.nachos2 },
      { id: 's8', no: '10', name: 'French Fries', en: '', d: 'Plain, hot and salted.', p: 6.5, img: IMG.nachos2 },
    ]},
    { cat: 'Combinations', vn: 'Served with rice & refried beans', items: [
      { id: 'c1', no: '11', name: '#1  Relleno + Smothered Burrito', en: 'Great Combination', d: 'One chili relleno and one smothered burrito. Lettuce, tomato and sour cream on the side.', p: 17.95, img: IMG.relleno, tag: 'Popular', mods: [FILL(), SAUCE] },
      { id: 'c2', no: '12', name: '#2  Taco + Enchilada + Smothered Burrito', en: 'Great Combination', d: 'A little of everything. With rice and refried beans.', p: 18.95, img: IMG.enchi, mods: [FILL(), SAUCE] },
      { id: 'c3', no: '13', name: '#3  Taco + Enchilada + Relleno', en: 'Great Combination', d: 'Crispy taco, cheese enchilada and a chili relleno.', p: 17.95, img: IMG.enchi2, mods: [FILL(0.5), SAUCE] },
      { id: 'c4', no: '14', name: '#4  Cheese Enchilada + Relleno', en: 'Great Combination', d: 'Two classics on one plate.', p: 16.95, img: IMG.relleno, mods: [SAUCE] },
      { id: 'c5', no: '15', name: '#5  Enchilada + Relleno + Smothered Burrito', en: 'Great Combination', d: 'The three-way.', p: 18.95, img: IMG.enchi, mods: [FILL(), SAUCE] },
      { id: 'c6', no: '16', name: '#6  Taco + Relleno + Smothered Burrito', en: 'Great Combination', d: 'Taco, relleno and burrito, with rice and beans.', p: 18.95, img: IMG.smoth, mods: [FILL(), SAUCE] },
      { id: 'c7', no: '17', name: '#7  The Whole Plate', en: 'Taco, enchilada, relleno & burrito', d: 'Everything, for the hungriest table.', p: 19.95, img: IMG.spread, tag: 'Big appetite', mods: [FILL(), SAUCE] },
      { id: 'c8', no: '18', name: '#8  Two Chili Rellenos', en: 'Great Combination', d: 'Cheese-stuffed roasted chilies in crispy egg batter.', p: 16.95, img: IMG.relleno, mods: [SAUCE] },
      { id: 'c9', no: '19', name: '#9  Two Cheese Enchiladas', en: 'Great Combination', d: 'Smothered in enchilada sauce or green chili.', p: 16.95, img: IMG.enchi2, mods: [SAUCE] },
    ]},
    { cat: 'Burritos', vn: 'Smothered · stuffed', items: [
      { id: 'b1', no: '20', name: 'Smothered Burrito', en: 'Large flour tortilla', d: 'Smothered in homemade green chili or enchilada sauce.', p: 12.95, img: IMG.smoth, tag: 'House favorite', mods: [{ name: 'Filling', req: true, opts: [['Bean', 0], ['Grilled chicken', 3], ['Ground beef', 3], ['Grilled steak', 6]] }, SAUCE] },
      { id: 'b2', no: '21', name: 'Stuffed Burrito', en: 'Citrus rice, cheese, lettuce, tomato', d: 'Citrus rice, cheese, lettuce, tomato and sour cream, with salsa.', p: 12.95, img: IMG.smoth2, mods: [{ name: 'Filling', req: true, opts: [['Veggie', 0], ['Grilled chicken', 2], ['Grilled steak', 3], ['Combo', 3]] }, SALSA, { name: 'Make it', req: true, opts: [['Handheld', 0], ['Smothered in green chili & cheese', 3]] }] },
      { id: 'b3', no: '22', name: 'Stuffed Fajita Burrito', en: 'Peppers & onions', d: 'Citrus rice, grilled peppers and onions, cheese, lettuce, tomato and sour cream.', p: 14.95, img: IMG.fajita, mods: [{ name: 'Protein', req: true, opts: [['Grilled chicken', 0], ['Grilled steak', 1], ['Combo', 1]] }, SALSA, { name: 'Make it', req: true, opts: [['Handheld', 0], ['Smothered in green chili & cheese', 3]] }] },
    ]},
    { cat: 'Enchiladas & Rellenos', vn: 'Smothered in sauce', items: [
      { id: 'e1', no: '23', name: 'Enchiladas', en: 'Soft corn tortillas', d: 'Cheese, chicken, beef or steak, smothered in enchilada sauce or green chili.', p: 11.49, img: IMG.enchi, mods: [{ name: 'Filling', req: true, opts: [['Cheese', 0], ['Chicken', 0], ['Beef', 0], ['Steak (+$1 each)', 1]] }, COUNT(4.46, 7.46), SAUCE.opts ? { name: 'Smothered in', req: true, opts: [['Enchilada sauce', 0], ['Green chili', 0], ['Half & half', 0]] } : SAUCE] },
      { id: 'e2', no: '24', name: 'Chili Rellenos', en: 'Cheese-stuffed', d: 'Roasted chili stuffed with cheese, in crispy egg batter, smothered in green chili or enchilada sauce.', p: 11.49, img: IMG.relleno, tag: 'Fan favorite', mods: [COUNT(4.46, 7.46), SAUCE] },
    ]},
    { cat: 'Tacos & Salads', vn: 'Crispy, soft, stacked', items: [
      { id: 't1', no: '25', name: 'Tacos', en: 'Bean, chicken or beef', d: 'Soft flour or crispy corn, with cheese, lettuce and tomato.', p: 5.95, img: IMG.tacos, mods: [TFILL, { name: 'How many', req: true, opts: [['One', 0], ['Three', 8.04]] }] },
      { id: 't2', no: '26', name: 'Guacamole Tacos', en: '', d: 'Fresh guacamole in a taco shell.', p: 6.95, img: IMG.guac, mods: [{ name: 'How many', req: true, opts: [['One', 0], ['Three', 11.04]] }] },
      { id: 't3', no: '27', name: 'Tostadas', en: 'Bean, chicken or beef', d: 'Crispy tortilla piled with toppings.', p: 6.75, img: IMG.spread, mods: [TFILL, { name: 'How many', req: true, opts: [['One', 0], ['Three', 10.24]] }] },
      { id: 't4', no: '28', name: 'Taco Salad', en: 'Crispy shell', d: 'Crispy tortilla shell with lettuce, tomato, cheese, sour cream and guacamole.', p: 12.95, img: IMG.salad, mods: [{ name: 'Topping', req: true, opts: [['Bean', 0], ['Grilled chicken', 2], ['Ground beef', 2], ['Grilled steak', 5]] }] },
    ]},
    { cat: 'Las Caras Specials', vn: 'Citrus rice · grilled', items: [
      { id: 'x1', no: '29', name: 'Hyde Park Special', en: 'Citrus rice & romaine', d: 'Citrus rice, grilled meat, romaine and tomato with your choice of sauce.', p: 15.49, img: IMG.steak, tag: 'Regulars’ pick', mods: [{ name: 'Meat', req: true, opts: [['Grilled chicken', 0], ['Grilled steak', 2.46], ['Combo', 2.46]] }, SAUCE3] },
      { id: 'x2', no: '30', name: '“Tubba T” Special', en: 'Chicken & steak', d: 'Citrus rice, refried beans, chicken and steak, romaine, tomato and three flour tortillas.', p: 19.49, img: IMG.meat, mods: [{ name: 'Meat', req: true, opts: [['Chicken + steak', 0], ['All steak', 3]] }, SAUCE3] },
    ]},
    { cat: 'Green Chili & Sides', vn: 'Homemade green chili', items: [
      { id: 'g1', no: '31', name: 'Cup of Green Chili', en: 'Homemade', d: 'The green chili that goes with everything.', p: 5.95, img: IMG.gchili, tag: 'Signature' },
      { id: 'g2', no: '32', name: 'Bowl of Green Chili', en: 'Homemade', d: 'A full bowl for the cold days.', p: 10.49, img: IMG.gchili2 },
      { id: 'g3', no: '33', name: 'Side of Green Chili', en: '', d: 'For dipping and pouring.', p: 2.95, img: IMG.gchili },
      { id: 'g4', no: '34', name: 'Rice', en: 'Citrus rice', d: 'Side of rice.', p: 3, img: IMG.rice },
      { id: 'g5', no: '35', name: 'Beans', en: 'Side', d: 'Refried, pinto or black.', p: 3, img: IMG.rice, mods: [{ name: 'Beans', req: true, opts: [['Refried', 0], ['Pinto', 0], ['Black', 0]] }] },
      { id: 'g6', no: '36', name: 'Guacamole', en: 'Side', d: 'Fresh, by the side cup.', p: 3.25, img: IMG.guac },
      { id: 'g7', no: '37', name: 'Pint of Red Onion Salsa', en: 'Take it home', d: 'The famous salsa by the pint.', p: 8.95, img: IMG.chips, tag: 'Take home' },
      { id: 'g8', no: '38', name: 'Sour Cream', en: 'Side', d: 'Side of sour cream.', p: 1.75, img: IMG.guac },
      { id: 'g9', no: '39', name: 'Flour Tortilla (6")', en: 'Side', d: 'One warm flour tortilla.', p: 1.75, img: IMG.rice },
      { id: 'g10', no: '40', name: 'Jalapeño Slices', en: 'Side', d: 'Fresh or grilled.', p: 2.25, img: IMG.rice, mods: [{ name: 'Style', req: true, opts: [['Fresh', 0], ['Grilled', 0]] }] },
    ]},
    { cat: 'Dessert & Drinks', vn: 'Sweet finish', items: [
      { id: 'd1', no: '41', name: 'Sopapillas (3)', en: 'Puffy fried pastry', d: 'Three sopapillas, honey on the side.', p: 9.95, img: IMG.dessert, tag: 'Sweet' },
      { id: 'd2', no: '42', name: 'Fried Ice Cream', en: '', d: 'Crispy shell, cold center.', p: 8.95, img: IMG.icecream },
      { id: 'd3', no: '43', name: 'Ice Cream Sundae', en: '', d: 'Ice cream with toppings.', p: 5.25, img: IMG.icecream },
      { id: 'd4', no: '44', name: 'Ice Cream', en: '', d: 'A scoop of the classic.', p: 3.95, img: IMG.icecream },
      { id: 'd5', no: '45', name: 'Fountain Drink', en: '', d: 'Coke, Diet Coke, Cherry Coke, Mr. Pibb, Sprite, raspberry iced tea, root beer or lemonade.', p: 3.95, img: IMG.margarita, mods: [{ name: 'Flavor', req: true, opts: [['Coke', 0], ['Diet Coke', 0], ['Cherry Coke', 0], ['Mr. Pibb', 0], ['Sprite', 0], ['Raspberry iced tea', 0], ['Root beer', 0], ['Lemonade', 0]] }] },
      { id: 'd6', no: '46', name: 'Bottled Fruit Drink', en: 'Assorted', d: 'Assorted non-alcoholic fruit drinks.', p: 4.25, img: IMG.margarita },
    ]},
  ];

  const ALL = {};
  MENU.forEach(c => c.items.forEach(i => (ALL[i.id] = i)));

  const KEY = 'lcg-cart-v1';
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
