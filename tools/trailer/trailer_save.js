// TRAILER – poprawki kopii zapisu lv16 (plik w saves/ zostaje bez zmian): sprzęt wędkarski założony, kilka ryb w plecaku, wolne miejsce na łup.
module.exports = sv => {
  sv.eq2 = sv.eq2 || {};
  sv.eq2.weapon = { sl: 'weapon', r: 3, name: 'Epic Rod', isFishGear: 1, val: 250, fp: 175, s: {} };
  sv.eq2.hook = { sl: 'hook', r: 3, name: 'Epic Hook', isFishGear: 1, fp: 105, val: 10, s: {} };
  // plecak: tylko materiały + 2 ryby (miejsce na łup – przy pełnym plecaku walka się nie zaczyna)
  sv.inv = (sv.inv || []).filter(i => i.mat).concat([
    { sl: 'fish_catfish', r: 2, name: 'Catfish', mat: 1, qty: 7, val: 80, s: {} },
    { sl: 'fish_barracuda', r: 2, name: 'Barracuda', mat: 1, qty: 3, val: 150, s: {} }
  ]);
};
