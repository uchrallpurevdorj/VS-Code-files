/* Taqueria La Familia demo — menu data (from the restaurant's online listing; confirm prices with the restaurant) + cart store (localStorage). Demo only: no payments. */
(function () {
  const U = (id, w) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w || 600}&q=70`;
  const IMG = {
    pastor: '1768716697811-75b2ce9c5b54', asada: '1779414518295-b03b6c60921b', tacos: '1648437595587-e6a8b0cdf1f9',
    tacos2: '1768716575089-7ba787da9afb', tacos3: '1783451730116-7e9c994850a4', chick: '1788601988443-9b859ba3fdf4',
    basket: '1719948515819-71265e1abb0d', burrito: '1562059390-a761a084768e', burrito2: '1731090389603-d63060ee08a6',
    wrap: '1760888549051-f1109fb8de8c', enchi: '1786052600217-992704210ff8', enchi2: '1570461226513-e08b58a52c53',
    quesa: '1759337169580-e21b49e1e8ce', chile: '1786052599180-aea3127970b6', fajita: '1756521973435-4e4e1d2884b7',
    steak: '1760322327926-65aaca03150b', eggs: '1585975754487-25489eabf36a', eggs2: '1705445092630-0886055661ad',
    bfast: '1776286952319-53e7320e0cd0', shrimp: '1726514727700-404de26f3a01', shrimp2: '1762631934037-5d19a6d9454a',
    ceviche: '1728694509221-68115ef8bf35', soup: '1666025954339-97a97468de17', chips: '1648437595584-62d15da353b7',
    meat: '1596995804697-27d11d43652e',
  };
  const MEAT = { name: 'Meat', req: true, opts: [['Ground beef', 0], ['Chicken', 0], ['Steak', 0], ['Pork', 0]] };
  const SALSA = { name: 'Salsa', req: true, opts: [['Roja', 0], ['Verde', 0], ['Both', 0]], def: [2] };
  const BRK = { name: 'Meat', req: true, opts: [['Bacon', 0], ['Chorizo (house-made)', 0]] };
  const GC = { name: 'Smother', req: true, opts: [['Green chile', 0], ['Veggie green chile', 0]] };

  const MENU = [
    { cat: 'Tacos', vn: 'Street tacos · onion, cilantro, salsa', items: [
      { id: 't1', no: '01', name: 'Tacos al Pastor', en: 'Marinated pork', d: 'With onions, cilantro and house salsa. The order regulars say you can’t skip.', p: 9.99, img: IMG.pastor, tag: 'Favorite', mods: [SALSA] },
      { id: 't2', no: '02', name: 'Tacos de Asada', en: 'Grilled steak', d: 'Pico de gallo, avocado, onion, cilantro and salsa.', p: 9.99, img: IMG.asada, mods: [SALSA] },
      { id: 't3', no: '03', name: 'Tacos de Lengua', en: 'Beef tongue', d: 'Slow-cooked and tender. Onion, cilantro, salsa.', p: 8.99, img: IMG.tacos, tag: 'Must try', mods: [SALSA] },
      { id: 't4', no: '04', name: 'Tacos de Buche', en: 'Pork stomach', d: 'With pico de gallo.', p: 8.99, img: IMG.tacos2, mods: [SALSA] },
      { id: 't5', no: '05', name: 'Tacos de Tripa', en: 'Tripe', d: 'Crispy tripe with cilantro and onion.', p: 8.99, img: IMG.tacos3, mods: [SALSA] },
      { id: 't6', no: '06', name: 'Veggie Tacos', en: 'Vegetarian', d: 'From the vegetarian menu. Beans made without lard.', p: 10.95, img: IMG.basket, tag: 'Veg', mods: [SALSA] },
      { id: 't7', no: '07', name: 'Fish Tacos', en: 'Tacos de pescado', d: 'Crispy fish tacos.', p: 9.75, img: IMG.chick },
    ]},
    { cat: 'Burritos', vn: 'Smothered or handheld', items: [
      { id: 'b1', no: '08', name: 'Smothered Burrito', en: 'Burrito ahogado', d: 'Smothered in green chile with melted cheese.', p: 8.99, img: IMG.burrito, tag: 'Popular', mods: [MEAT, GC] },
      { id: 'b2', no: '09', name: 'El Grande Super Burrito', en: 'The big one', d: 'Chicharrones, pork or steak. Bring an appetite.', p: 8.99, img: IMG.wrap, mods: [{ name: 'Filling', req: true, opts: [['Chicharrones', 0], ['Pork', 0], ['Steak', 0]] }] },
      { id: 'b3', no: '10', name: 'Burrito', en: 'Handheld', d: 'Ground beef, chicken, steak or pork.', p: 3.5, img: IMG.burrito2, mods: [MEAT] },
      { id: 'b4', no: '11', name: 'Bean & Cheese Burrito', en: 'Frijol y queso', d: 'Simple and perfect.', p: 3, img: IMG.burrito2 },
    ]},
    { cat: 'Desayuno', vn: 'Breakfast · from 8:30 AM', items: [
      { id: 'e1', no: '12', name: 'Breakfast Burrito', en: 'Smothered', d: 'Bacon or house chorizo with eggs and potatoes, smothered in green chile.', p: 7.5, img: IMG.burrito, tag: 'Morning hit', mods: [BRK, GC] },
      { id: 'e2', no: '13', name: 'Huevos Rancheros', en: 'Ranch-style eggs', d: 'With beans, rice, lettuce and tomato.', p: 6.99, img: IMG.eggs },
      { id: 'e3', no: '14', name: 'Chorizo con Huevos', en: 'House chorizo & eggs', d: 'Chorizo made in-house, with eggs and beans.', p: 6.99, img: IMG.eggs2 },
      { id: 'e4', no: '15', name: 'Bacon or Tocino con Huevos', en: 'With potatoes & toast', d: 'Bacon or tocino with eggs, potatoes and toast.', p: 6.99, img: IMG.bfast },
      { id: 'e5', no: '16', name: 'Steak and Eggs', en: 'Bistec con huevos', d: 'Served with potatoes and beans.', p: 8.99, img: IMG.eggs2 },
    ]},
    { cat: 'Platos', vn: 'Plates · rice & beans', items: [
      { id: 'p1', no: '17', name: 'Combination Plate', en: 'Burrito + enchilada', d: 'Smothered burrito with your choice of enchilada.', p: 9.99, img: IMG.enchi, mods: [{ name: 'Enchilada', req: true, opts: [['Beef', 0], ['Chicken', 0], ['Cheese', 0]] }] },
      { id: 'p2', no: '18', name: 'Enchilada Plate', en: 'Plato de enchiladas', d: 'Beef, chicken or cheese with rice, lettuce and tomato.', p: 9.99, img: IMG.enchi, mods: [{ name: 'Filling', req: true, opts: [['Beef', 0], ['Chicken', 0], ['Cheese', 0]] }] },
      { id: 'p3', no: '19', name: 'Chile Relleno Combo', en: 'Relleno, taco & enchilada', d: 'With rice, beans, lettuce and tomato.', p: 10.99, img: IMG.enchi2 },
      { id: 'p4', no: '20', name: 'Flauta Plate', en: 'Crispy rolled tacos', d: 'Pork or chicken with rice, beans, sour cream and avocado.', p: 9.99, img: IMG.enchi2, mods: [{ name: 'Filling', req: true, opts: [['Pork', 0], ['Chicken', 0]] }] },
      { id: 'p5', no: '21', name: 'Costillas de Puerco', en: 'Pork ribs in green chile', d: 'With rice, beans and fried potatoes.', p: 9.99, img: IMG.meat },
      { id: 'p6', no: '22', name: 'Green Chile Plate', en: 'Chile verde', d: 'With rice, beans and fried potatoes.', p: 9.99, img: IMG.chile },
      { id: 'p7', no: '23', name: 'Bistec Ranchero', en: 'Steak strips ranchero', d: 'With rice, beans and potatoes.', p: 9.99, img: IMG.steak },
      { id: 'p8', no: '24', name: 'Gorditas Plate', en: 'Stuffed masa pockets', d: 'Chicharrones, pork, steak, chicken or cheese.', p: 9.5, img: IMG.quesa },
      { id: 'p9', no: '25', name: 'Fajitas', en: 'Sizzling', d: 'Chicken, beef or shrimp with rice, beans, avocado and sour cream.', p: 12.99, img: IMG.fajita, mods: [{ name: 'Protein', req: true, opts: [['Chicken', 0], ['Beef', 0], ['Shrimp', 0]] }] },
      { id: 'p10', no: '26', name: 'NY Strip or Chuleta', en: '12 oz', d: 'With rice, beans, potatoes and guacamole.', p: 12.99, img: IMG.steak },
    ]},
    { cat: 'Mariscos & Caldos', vn: 'Seafood · soups', items: [
      { id: 'm1', no: '27', name: 'Coctel de Camarones', en: 'Shrimp cocktail', d: 'Chilled, with avocado.', p: 10.99, img: IMG.shrimp, mods: [{ name: 'Size', req: true, opts: [['Regular', 0], ['Grande', 2]] }] },
      { id: 'm2', no: '28', name: 'Tostadas de Ceviche', en: 'Seafood tostadas (3)', d: 'Three ceviche tostadas with avocado.', p: 12.99, img: IMG.ceviche },
      { id: 'm3', no: '29', name: 'Camarones Rancheros', en: 'Spicy shrimp', d: 'With rice, potatoes, guacamole and beans.', p: 12.99, img: IMG.shrimp2 },
      { id: 'm4', no: '30', name: 'Caldo de Camarón y Pescado', en: 'Shrimp & fish soup', d: 'Hearty seafood broth.', p: 10.99, img: IMG.shrimp2 },
      { id: 'm5', no: '31', name: 'Menudo', en: 'Weekend classic', d: 'Traditional tripe soup.', p: 8.99, img: IMG.soup },
      { id: 'm6', no: '32', name: 'Caldo de Res', en: 'Beef stew', d: 'Beef and vegetables in broth.', p: 7.99, img: IMG.soup },
    ]},
    { cat: 'Extras', vn: 'Sides · tortas', items: [
      { id: 'x1', no: '33', name: 'Torta', en: 'Mexican sandwich', d: 'Asada, marinated pork or ham.', p: 5, img: IMG.steak, mods: [{ name: 'Filling', req: true, opts: [['Asada', 0], ['Marinated pork', 0], ['Ham', 0]] }] },
      { id: 'x2', no: '34', name: 'Papas Smothered', en: 'Chile cheese fries', d: 'Fries smothered in green chile and cheese.', p: 5.99, img: IMG.chile },
      { id: 'x3', no: '35', name: 'Guacamole, Chips & Salsa', en: 'Homemade', d: 'Fresh guac with chips and house salsa.', p: 5, img: IMG.chips },
      { id: 'x4', no: '36', name: 'Chicharrones', en: 'Crispy pork', d: 'Crunchy and salty.', p: 5, img: IMG.meat },
      { id: 'x5', no: '37', name: 'Mexican Hamburger', en: 'Denver classic', d: 'Beef patty in a flour tortilla with beans, fries, lettuce and tomato, smothered.', p: 7.99, img: IMG.burrito2 },
    ]},
  ];

  const ALL = {};
  MENU.forEach(c => c.items.forEach(i => (ALL[i.id] = i)));

  const KEY = 'tlf-cart-v1';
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
