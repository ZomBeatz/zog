/* Stitchery: number clues reveal a cross-stitch picture. The pictures are drawn by code, a little different each time. */
{
const { rng, pick, shuffle, range } = ZOG;
const LV = { tiny: { w: 5, h: 5 }, easy: { w: 8, h: 8 }, medium: { w: 10, h: 10 }, hard: { w: 15, h: 15 }, expert: { w: 15, h: 20 } };
const C = { red: '#d1344b', pink: '#ef7fa6', orange: '#ee8a2c', gold: '#e8b423', green: '#4a9a4b', dark: '#2f6b46', teal: '#1f9490', blue: '#3b74c4', navy: '#33407c', purple: '#8453b0', brown: '#8a5733', gray: '#7f8794', black: '#3b3340', tan: '#cf9f63' }, KEYS = Object.keys(C);

/* Drawing on a 100 × 100 sheet. d.e = ellipse, d.r = box, d.p = polygon, d.l = thick line, d.turn = tilt whatever comes next; color 0 cuts a hole.
   A picture that's the same on both sides is half a puzzle, so these are seen from the side, tilted, or have something going on. */
const ART = {
  // animals, all seen from the side or up to something
  snail(d, j) { d.r(8, 80, 94, 95, 'tan'); d.r(8, 48, 25, 90, 'tan'); d.l(12, 50, 5, 28, 7, 'tan'); d.l(20, 50, 28, 28, 7, 'tan'); d.e(62, 50, j(30, 34), 33, 'orange'); d.e(60, 54, 19, 20, 0); d.e(64, 58, 10, 10, 'orange'); },
  elephant(d, j) { d.e(64, 48, 33, j(25, 29), 'gray'); d.r(40, 60, 55, 98, 'gray'); d.r(78, 56, 93, 98, 'gray'); d.e(30, 38, 21, 23, 'gray'); d.l(14, 46, 10, 86, 12, 'gray'); d.l(8, 90, 24, 90, 10, 'gray'); d.e(40, 40, 8, 14, 0); d.l(96, 44, 98, 68, 6, 'gray'); d.e(20, 34, 4, 4, 0); },
  whale(d, j) { d.e(42, 68, 42, j(25, 29), 'blue'); d.p([[72, 62], [90, 40], [80, 24], [100, 30], [100, 58], [82, 84]], 'blue'); d.e(18, 62, 5, 5, 0); d.r(6, 78, 40, 84, 0); d.l(38, 40, 38, 18, 7, 'teal'); d.l(38, 18, 22, 10, 8, 'teal'); d.l(38, 18, 54, 6, 8, 'teal'); },
  dog(d, j) { d.r(26, 46, 82, 72, 'brown'); d.r(8, 20, 40, 50, 'brown'); d.r(0, 34, 12, 48, 'brown'); d.r(30, 12, 44, 40, 'black'); d.r(26, 68, 38, 100, 'brown'); d.r(70, 68, 82, 100, 'brown'); d.l(80, 50, 96, j(20, 30), 9, 'brown'); d.e(18, 30, 4, 5, 0); },
  bird(d, j) { d.e(48, 46, 29, j(21, 25), 'blue'); d.e(28, 26, 17, 17, 'blue'); d.p([[14, 20], [0, 30], [14, 34]], 'orange'); d.p([[66, 40], [100, j(52, 62)], [94, 76], [58, 62]], 'navy'); d.r(40, 66, 47, 84, 'orange'); d.r(0, 82, 100, 91, 'brown'); d.e(84, 94, 14, 7, 'green'); d.e(24, 22, 5, 5, 0); },
  swan(d, j) { d.e(62, 74, 36, j(18, 21), 'pink'); d.l(28, 72, 20, 44, 13, 'pink'); d.l(20, 44, 32, 18, 12, 'pink'); d.e(26, 13, 14, 10, 'pink'); d.p([[14, 8], [0, 18], [14, 20]], 'orange'); d.p([[80, 68], [100, 42], [98, 76]], 'pink'); d.r(0, 90, 100, 98, 'blue'); },
  rooster(d, j) { d.e(48, 58, 27, 20, 'brown'); d.l(30, 28, 38, 56, 19, 'brown'); d.e(28, 24, 13, 13, 'brown'); d.r(20, 2, 38, 14, 'red'); d.p([[16, 22], [2, 29], [16, 34]], 'gold'); d.r(16, 34, 24, 46, 'red'); d.p([[62, 54], [70, 20], [90, j(8, 16)], [100, 34], [90, 66]], 'dark'); d.r(42, 76, 49, 98, 'gold'); d.r(32, 92, 49, 99, 'gold'); d.e(26, 22, 4, 4, 0); },
  turtle(d, j) { d.e(44, 56, 38, j(34, 40), 'green'); d.r(0, 58, 100, 100, 0); d.r(4, 56, 84, 68, 'dark'); d.e(88, 44, 12, 13, 'tan'); d.r(76, 50, 90, 64, 'tan'); d.r(14, 66, 30, 86, 'tan'); d.r(60, 66, 76, 86, 'tan'); d.p([[8, 60], [0, 78], [14, 68]], 'tan'); d.e(36, 38, 8, 8, 0); d.e(58, 44, 6, 6, 0); },
  dinosaur(d, j) { d.e(56, 62, 30, 20, 'green'); d.l(38, 58, 26, 16, 16, 'green'); d.e(18, 13, 18, 11, 'green'); d.p([[72, 50], [100, 58], [100, j(68, 78)], [76, 78]], 'green'); d.r(34, 68, 49, 100, 'green'); d.r(64, 68, 79, 100, 'green'); d.e(16, 10, 4, 4, 0); d.p([[44, 48], [54, 30], [62, 48]], 'dark'); d.p([[62, 48], [72, 34], [78, 52]], 'dark'); },
  giraffe(d, j) { d.l(38, 56, 28, 14, 13, 'gold'); d.e(20, 13, 17, 9, 'gold'); d.r(28, 0, 34, 10, 'brown'); d.r(32, 48, 84, 68, 'gold'); d.r(32, 60, 42, 100, 'gold'); d.r(74, 60, 84, 100, 'gold'); d.l(84, 52, 96, j(68, 78), 6, 'brown'); d.e(52, 56, 6, 5, 0); d.e(68, 60, 5, 5, 0); },
  rabbit(d, j) { d.e(58, 70, 32, 28, 'gray'); d.e(30, 46, 20, 17, 'gray'); d.l(34, 34, j(20, 28), 5, 11, 'gray'); d.l(42, 36, 52, 6, 11, 'gray'); d.e(90, 78, 10, 10, 'pink'); d.r(16, 88, 60, 99, 'gray'); d.e(24, 42, 5, 5, 0); },
  squirrel(d, j) { d.e(76, 46, 20, 38, 'orange'); d.e(68, 16, 20, 15, 'orange'); d.e(66, 32, 9, 12, 0); d.e(46, 68, 23, 28, 'brown'); d.e(28, 38, 18, 15, 'brown'); d.p([[30, 28], [36, 10], [44, 30]], 'brown'); d.r(26, 88, 84, 98, 'brown'); d.e(14, 66, 10, j(10, 13), 'gold'); d.r(6, 52, 22, 59, 'brown'); d.e(24, 35, 4, 4, 0); },
  fox(d, j) { d.r(28, 48, 72, 72, 'orange'); d.p([[4, 48], [22, 26], [24, 6], [34, 22], [44, 10], [46, 54], [26, 60]], 'orange'); d.r(28, 66, 38, 98, 'orange'); d.r(62, 66, 72, 98, 'orange'); d.p([[66, 48], [90, 22], [100, 40], [96, 66], [72, 66]], 'red'); d.p([[88, j(18, 26)], [100, 14], [100, 40]], 'gray'); d.e(28, 36, 4, 4, 0); },
  crocodile(d, j) { d.r(36, 48, 84, 70, 'green'); d.p([[42, 48], [0, j(22, 30)], [2, 40], [42, 62]], 'green'); d.p([[42, 62], [0, 72], [0, 82], [42, 74]], 'dark'); d.e(40, 42, 9, 9, 'green'); d.e(40, 40, 4, 4, 0); d.p([[80, 48], [100, 58], [100, 90], [80, 70]], 'green'); d.r(44, 66, 54, 88, 'green'); d.r(68, 66, 78, 88, 'green'); d.p([[54, 48], [60, 36], [66, 48]], 'dark'); d.p([[68, 48], [74, 36], [80, 48]], 'dark'); },
  shark(d, j) { d.e(46, 54, 45, j(18, 21), 'gray'); d.p([[42, 40], [62, 6], [68, 44]], 'gray'); d.p([[82, 52], [98, 22], [94, 54], [100, 84]], 'gray'); d.p([[36, 68], [54, 66], [62, 94]], 'gray'); d.e(18, 48, 4, 5, 0); d.p([[4, 62], [26, 60], [16, 70]], 0); d.r(30, 46, 34, 60, 0); },
  seahorse(d, j) { d.e(42, 18, 17, 14, 'orange'); d.l(32, 20, 8, j(22, 28), 9, 'orange'); d.l(50, 24, 60, 48, 22, 'orange'); d.l(60, 48, 50, 70, 17, 'orange'); d.e(42, 84, 19, 15, 'orange'); d.e(38, 82, 8, 6, 0); d.p([[68, 38], [92, 34], [86, 60], [66, 56]], 'gold'); d.r(40, 0, 54, 8, 'gold'); d.e(38, 16, 4, 4, 0); },
  snake(d, j) { d.r(6, 84, 90, 97, 'green'); d.r(78, 60, 90, 90, 'green'); d.r(22, 60, 90, 72, 'green'); d.r(22, 36, 34, 70, 'green'); d.r(22, 36, 74, 48, 'green'); d.r(62, 14, 74, 46, 'green'); d.e(74, 14, 18, j(11, 14), 'green'); d.e(78, 10, 4, 4, 0); d.r(88, 16, 100, 21, 'red'); d.p([[8, 84], [0, 70], [0, 97]], 'green'); },
  bat(d, j) { d.turn(j(14, 26)); const t = j(12, 22); d.p([[50, 42], [4, t], [2, 74], [18, 60], [32, 76], [50, 64]], 'black'); d.p([[50, 42], [96, t + 18], [92, 84], [80, 64], [66, 78], [50, 64]], 'black'); d.e(50, 52, 14, 24, 'black'); d.p([[36, 16], [48, 32], [36, 42]], 'black'); d.p([[64, 16], [52, 32], [64, 42]], 'black'); d.e(44, 42, 4, 4, 0); d.e(56, 42, 4, 4, 0); },
  fish(d, j) { d.e(42, 52, j(38, 42), j(26, 32), 'orange'); d.p([[70, 50], [100, j(14, 22)], [100, j(66, 76)]], 'gold'); d.p([[26, 32], [54, 4], [66, 10], [62, 36]], 'gold'); d.p([[40, 78], [56, 74], [60, 96]], 'gold'); d.e(20, 44, 6, 6, 0); if (j(0, 1) > .5) d.r(44, 34, 50, 66, 0); },
  duck(d, j) { d.e(56, 70, 42, j(25, 30), 'gold'); d.e(30, 28, 22, 23, 'gold'); d.r(22, 40, 44, 64, 'gold'); d.r(0, 28, 14, 38, 'orange'); d.e(26, 22, 6, 6, 0); d.p([[82, 62], [100, j(36, 48)], [96, 74]], 'gold'); },
  cat(d, j) { d.e(56, 74, 26, 25, 'black'); d.p([[36, 40], [66, 52], [72, 80], [36, 84]], 'black'); d.e(34, 32, 22, 19, 'black'); d.p([[14, 26], [16, 2], [34, 18]], 'black'); d.p([[36, 16], [54, 2], [56, 30]], 'black'); d.r(26, 70, 38, 98, 'black'); d.l(76, 90, 94, 78, 11, 'black'); d.l(94, 78, 90, j(44, 54), 11, 'black'); d.e(26, 32, 5, 5, 0); d.e(44, 32, 5, 5, 0); },
  spider(d, j) { d.turn(j(16, 30)); d.e(50, 62, 22, 24, 'black'); d.e(50, 34, 14, 13, 'black'); d.l(50, 48, 8, j(22, 30), 7, 'black'); d.l(50, 58, 4, 60, 7, 'black'); d.l(50, 66, 14, 96, 7, 'black'); d.l(50, 48, 92, 38, 7, 'black'); d.l(50, 58, 98, 74, 7, 'black'); d.l(50, 66, 78, 98, 7, 'black'); d.e(50, 66, 7, 7, 0); },
  butterfly(d, j) { d.turn(j(28, 42)); const a = j(26, 32); d.e(26, a, 24, 24, 'purple'); d.e(74, a, 24, 24, 'purple'); d.e(30, 70, 19, 19, 'pink'); d.e(70, 70, 19, 19, 'pink'); d.r(45, 12, 55, 92, 'black'); d.e(24, a, 8, 8, 0); d.e(76, a, 8, 8, 0); },
  octopus(d, j) { d.e(42, 30, 28, j(25, 29), 'purple'); d.r(16, 32, 68, 56, 'purple'); d.l(22, 54, 8, 86, 11, 'purple'); d.l(38, 54, 36, 94, 11, 'purple'); d.l(54, 54, 62, 82, 11, 'purple'); d.l(62, 82, 78, 92, 10, 'purple'); d.l(64, 50, 88, 58, 11, 'purple'); d.l(88, 58, 92, 34, 10, 'purple'); d.e(32, 32, 6, 7, 0); d.e(52, 32, 6, 7, 0); },
  // things that go
  sailboat(d, j) { d.r(46, 0, 54, 72, 'brown'); d.p([[56, 4], [j(90, 98), 60], [56, 60]], 'gold'); d.p([[42, 20], [42, 60], [j(10, 20), 60]], 'orange'); d.p([[0, 70], [98, 70], [80, 90], [18, 90]], 'red'); d.r(28, 74, 38, 82, 0); d.r(0, 92, 100, 100, 'blue'); d.p([[28, 0], [46, 0], [46, 14]], 'red'); },
  rocket(d, j) { d.turn(j(34, 48)); d.e(50, 42, j(18, 23), 44, 'gray'); d.p([[32, 48], [8, 84], [32, 76]], 'red'); d.p([[68, 48], [92, 84], [68, 76]], 'red'); d.e(50, 32, 9, 9, 0); d.p([[36, 82], [64, 82], [50, 112]], 'orange'); },
  tractor(d, j) { d.r(6, 44, 56, 72, 'green'); d.r(44, 8, 88, 52, 'green'); d.r(54, 18, 78, 40, 0); d.r(18, j(14, 22), 27, 46, 'gray'); d.e(72, 70, 27, 27, 'black'); d.e(72, 70, 10, 10, 0); d.e(20, 82, 16, 16, 'black'); d.e(20, 82, 5, 5, 0); },
  train(d, j) { d.r(6, 42, 64, 74, 'navy'); d.r(58, 16, 94, 74, 'red'); d.r(68, 26, 84, 44, 0); d.r(16, 20, 30, 44, 'black'); d.e(j(34, 40), 8, 15, 8, 'gray'); d.e(20, 84, 13, 14, 'black'); d.e(48, 84, 13, 14, 'black'); d.e(80, 84, 14, 14, 'black'); d.e(80, 84, 5, 5, 0); },
  truck(d, j) { d.r(36, j(10, 18), 100, 74, 'orange'); d.p([[0, 74], [0, 50], [12, 30], [34, 30], [34, 74]], 'blue'); d.r(12, 38, 26, 54, 0); d.r(48, 26, 78, 36, 0); d.r(58, 46, 90, 56, 0); d.e(18, 82, 13, 17, 'black'); d.e(64, 82, 13, 17, 'black'); d.e(92, 82, 10, 17, 'black'); },
  helicopter(d, j) { d.e(36, 56, 33, j(21, 25), 'teal'); d.r(54, 46, 96, 56, 'teal'); d.r(88, 26, 98, 60, 'navy'); d.r(4, 18, 76, 26, 'gray'); d.r(34, 24, 42, 38, 'gray'); d.e(20, 52, 11, 10, 0); d.r(12, 90, 66, 97, 'black'); d.r(26, 74, 33, 94, 'black'); d.r(48, 74, 55, 94, 'black'); },
  airplane(d, j) { d.e(48, 48, 48, 13, 'gray'); d.p([[74, 46], [92, j(8, 14)], [100, 12], [96, 48]], 'red'); d.p([[34, 50], [60, 50], [90, 92], [72, 92]], 'blue'); d.p([[44, 40], [58, 40], [74, 22], [66, 22]], 'blue'); d.e(14, 44, 6, 4, 0); d.r(28, 42, 34, 47, 0); },
  submarine(d, j) { d.e(48, 66, 44, j(20, 24), 'gold'); d.r(40, 28, 62, 54, 'gold'); d.r(54, 6, 61, 30, 'gray'); d.r(54, 6, 76, 14, 'gray'); d.r(90, 48, 99, 86, 'gray'); d.e(24, 64, 7, 7, 0); d.e(46, 64, 7, 7, 0); d.e(68, 64, 7, 7, 0); },
  car(d, j) { d.p([[j(34, 40), 22], [74, 22], [92, 50], [22, 50]], 'teal'); d.r(0, 48, 100, 74, 'teal'); d.r(42, 30, 54, 47, 0); d.r(60, 30, 74, 47, 0); d.e(22, 76, 14, 15, 'black'); d.e(78, 76, 14, 15, 'black'); d.r(0, 52, 8, 60, 'gold'); },
  'pirate ship'(d, j) { d.p([[2, 66], [98, 66], [88, 96], [22, 96]], 'brown'); d.r(74, 52, 100, 70, 'brown'); d.r(42, 0, 49, 68, 'black'); d.p([[50, 16], [88, 22], [82, j(46, 52)], [50, 50]], 'gray'); d.p([[42, 20], [16, 28], [12, 54], [42, 50]], 'gray'); d.r(50, 0, 68, 11, 'black'); d.l(4, 66, 0, 50, 7, 'brown'); d.r(34, 76, 42, 84, 0); d.r(58, 76, 66, 84, 0); },
  // food
  mushroom(d, j) { d.e(38, 44, 36, j(32, 40), 'red'); d.r(0, 48, 100, 100, 0); d.r(28, 48, 50, 98, 'tan'); d.e(80, 76, 19, 16, 'orange'); d.r(60, 78, 100, 100, 0); d.r(74, 78, 87, 98, 'tan'); d.e(j(24, 32), 28, 7, 8, 0); d.e(54, 38, 6, 6, 0); },
  mug(d, j) { d.e(74, 62, 24, j(19, 24), 'blue'); d.e(74, 62, 12, 11, 0); d.r(8, 34, 74, 98, 'blue'); d.r(j(18, 26), 4, 32, 24, 'gray'); d.r(50, j(4, 12), 58, 24, 'gray'); },
  teapot(d, j) { d.e(82, 58, 18, 21, 'teal'); d.e(82, 58, 8, 11, 0); d.e(50, 62, 31, 30, 'teal'); d.l(28, 72, 4, j(34, 42), 12, 'teal'); d.r(32, 26, 66, 36, 'navy'); d.e(50, 18, 8, 8, 'navy'); d.r(28, 88, 72, 97, 'teal'); },
  apple(d, j) { d.e(34, 62, 30, j(32, 36), 'red'); d.e(62, 62, 30, 34, 'red'); d.r(46, 8, 54, 34, 'brown'); d.e(j(68, 74), 16, 18, 9, 'green'); d.e(98, 54, 20, 17, 0); d.e(24, 50, 6, 9, 0); },
  banana(d, j) { d.e(54, 36, 46, 58, 'gold'); d.e(42, 20, 44, j(50, 54), 0); d.r(0, 0, 74, 24, 0); d.r(84, 6, 96, 28, 'brown'); d.r(4, 66, 16, 78, 'brown'); },
  'pair of cherries'(d, j) { d.e(24, 78, 21, 21, 'red'); d.e(72, j(64, 70), 22, 22, 'red'); d.l(26, 58, 60, 8, 7, 'green'); d.l(72, 46, 60, 8, 7, 'green'); d.e(82, 14, 17, 10, 'green'); d.e(18, 72, 5, 6, 0); },
  carrot(d, j) { d.turn(j(20, 28)); d.p([[26, 34], [36, 26], [64, 26], [74, 34], [54, 104], [46, 104]], 'orange'); d.l(50, 26, 34, 2, 9, 'green'); d.l(50, 26, 54, -4, 10, 'green'); d.l(50, 26, 74, 6, 9, 'green'); d.r(26, 46, 46, 51, 0); d.r(50, 66, 66, 71, 0); },
  'ice cream'(d, j) { d.turn(j(-20, -12)); d.p([[24, 52], [76, 52], [54, 104], [46, 104]], 'tan'); d.e(50, 40, 30, 20, 'pink'); d.e(58, 18, 23, 18, 'purple'); d.l(34, 26, 16, -2, 9, 'brown'); d.e(72, -2, 8, 8, 'red'); d.e(40, j(38, 44), 5, 5, 0); },
  'slice of pizza'(d, j) { d.turn(j(14, 22)); d.p([[4, 22], [96, 22], [50, 102]], 'gold'); d.l(4, 14, 96, 14, 17, 'brown'); d.e(32, 36, 8, 8, 0); d.e(64, j(42, 48), 8, 8, 0); d.e(48, 70, 7, 7, 0); d.r(70, 56, 78, 78, 'gold'); },
  'piece of cheese'(d, j) { d.p([[2, 50], [98, j(10, 18)], [98, 52], [2, 52]], 'gold'); d.r(2, 50, 98, 90, 'orange'); d.e(22, 68, 9, 10, 0); d.e(52, 78, 7, 7, 0); d.e(72, 62, 9, 9, 0); d.e(100, 82, 10, 10, 0); d.e(74, 34, 7, 6, 0); },
  // around the house, and in the garden
  house(d, j) { d.p([[42, j(2, 10)], [82, 46], [0, 46]], 'red'); d.r(8, 46, 74, 100, 'tan'); d.r(40, 66, 58, 100, 0); d.r(16, 56, 30, 72, 0); d.r(60, 6, 70, 34, 'brown'); d.r(86, 70, 93, 100, 'brown'); d.e(89, 58, 11, 16, 'green'); },
  castle(d, j) { d.r(4, 44, 74, 100, 'gray'); d.r(4, 32, 16, 46, 'gray'); d.r(26, 32, 38, 46, 'gray'); d.r(48, 32, 58, 46, 'gray'); d.r(66, 24, 96, 100, 'gray'); d.p([[60, 26], [81, 4], [100, 26]], 'purple'); d.e(32, 82, 10, 14, 0); d.r(22, 82, 42, 100, 0); d.r(76, j(36, 44), 86, 58, 0); },
  lighthouse(d, j) { d.p([[22, 32], [46, 32], [54, 90], [14, 90]], 'red'); d.r(24, 12, 44, 32, 'gold'); d.p([[18, 14], [50, 14], [34, 0]], 'navy'); d.p([[50, 22], [100, 6], [100, j(34, 42)]], 'gold'); d.r(12, 46, 56, 54, 0); d.r(12, 68, 56, 76, 0); d.r(0, 88, 70, 100, 'dark'); d.r(66, 93, 100, 100, 'blue'); },
  'palm tree'(d, j) { d.l(36, 92, 44, 62, 10, 'brown'); d.l(44, 62, 60, 34, 10, 'brown'); d.l(60, 32, 24, j(22, 28), 11, 'green'); d.l(26, 26, 12, 42, 9, 'green'); d.l(60, 32, 46, 8, 10, 'green'); d.l(60, 32, 84, 10, 10, 'green'); d.l(60, 32, 94, 36, 10, 'green'); d.l(92, 36, 96, 54, 8, 'green'); d.e(44, 98, 44, 12, 'gold'); },
  'pine tree'(d, j) { d.p([[36, 0], [58, 34], [14, 34]], 'green'); d.p([[36, 14], [64, 58], [8, 58]], 'green'); d.p([[36, 34], [74, 84], [0, 84]], 'dark'); d.r(30, 84, 43, 100, 'brown'); d.p([[84, j(48, 56)], [100, 88], [68, 88]], 'green'); d.r(80, 88, 88, 100, 'brown'); },
  flower(d, j) { d.l(40, 40, 52, 70, 8, 'green'); d.l(52, 70, 46, 100, 8, 'green'); d.e(72, j(66, 74), 19, 8, 'green'); const t = j(0, 1); for (let i = 0; i < 5; i++) d.e(36 + 21 * Math.cos(t + i * 1.2566), 28 + 20 * Math.sin(t + i * 1.2566), 13, 12, 'pink'); d.e(36, 28, 9, 9, 'gold'); d.e(82, 34, 9, 11, 'pink'); d.l(82, 44, 58, 74, 6, 'green'); },
  cactus(d, j) { const a = j(48, 56), b = j(22, 32); d.r(38, 6, 60, 92, 'green'); d.e(49, 10, 11, 10, 'green'); d.r(8, a - 18, 21, a + 14, 'green'); d.r(8, a + 4, 40, a + 17, 'green'); d.r(78, b - 14, 92, b + 24, 'green'); d.r(58, b + 12, 92, b + 26, 'green'); d.r(0, 91, 100, 100, 'tan'); d.e(84, b - 14, 8, 6, 'pink'); },
  leaf(d, j) { d.p([[6, 40], [26, 14], [64, 2], [96, 6], [92, 44], [72, 74], [36, 82], [14, 68]], 'green'); d.l(0, 100, 78, 22, 6, 0); d.l(0, 100, 22, 78, 8, 'brown'); d.l(44, 56, 40, j(28, 34), 4, 0); d.l(56, 44, 80, 48, 4, 0); },
  'watering can'(d, j) { d.r(34, 40, 78, 94, 'green'); d.l(38, 84, 10, 40, 10, 'green'); d.l(0, j(44, 50), 20, 28, 10, 'dark'); d.e(82, 60, 18, 24, 'dark'); d.e(80, 60, 9, 14, 0); d.r(34, 40, 78, 94, 'green'); d.e(56, 34, 22, 20, 'dark'); d.e(56, 36, 12, 11, 0); d.r(34, 40, 78, 94, 'green'); },
  boot(d, j) { d.r(34, 2, 72, 74, 'brown'); d.r(30, 2, 76, j(14, 20), 'tan'); d.r(8, 58, 72, 88, 'brown'); d.e(14, 72, 14, 16, 'brown'); d.r(0, 86, 50, 97, 'black'); d.r(54, 86, 74, 100, 'black'); },
  candle(d, j) { d.r(24, j(34, 42), 56, 86, 'pink'); d.r(48, 34, 56, 60, 0); d.e(42, 14, 11, 15, 'orange'); d.r(37, 26, 43, 42, 'black'); d.r(4, 84, 72, 98, 'gold'); d.e(82, 82, 17, 16, 'gold'); d.e(82, 82, 7, 7, 0); },
  key(d, j) { d.e(26, 40, 25, 29, 'gold'); d.e(24, 40, 12, 14, 0); d.r(46, 34, 100, 47, 'gold'); d.r(j(66, 70), 44, 78, 72, 'gold'); d.r(88, 44, 99, 80, 'gold'); d.l(8, 62, 14, 94, 7, 'red'); d.e(20, 92, 15, 8, 'red'); },
  umbrella(d, j) { d.turn(j(20, 32)); d.e(50, 46, 47, j(38, 44), 'teal'); d.r(-20, 46, 120, 130, 0); d.r(46, 40, 54, 92, 'brown'); d.r(28, 88, 54, 97, 'brown'); d.r(28, 78, 36, 96, 'brown'); d.e(26, 48, 9, 8, 0); d.e(74, 48, 9, 8, 0); },
  hammer(d, j) { d.turn(j(16, 24)); d.r(42, 26, 57, 104, 'brown'); d.r(14, 6, 66, 32, 'gray'); d.p([[62, 6], [96, 0], [80, j(16, 22)], [64, 32]], 'gray'); d.r(8, 2, 20, 36, 'navy'); },
  'magnifying glass'(d, j) { d.e(40, 38, 38, 37, 'navy'); d.e(40, 38, 26, 25, 0); d.turn(-38); d.r(43, 80, 58, 122, 'brown'); d.turn(0); d.e(j(34, 40), 40, 12, 9, 'green'); d.r(48, 42, 58, 48, 'green'); },
  paintbrush(d, j) { d.r(j(18, 22), 0, 32, 46, 'brown'); d.r(12, 42, 40, 58, 'gray'); d.p([[10, 58], [42, 58], [40, 76], [22, 96], [12, 78]], 'blue'); d.e(72, 76, 27, 21, 'tan'); d.e(62, 70, 6, 5, 'red'); d.e(84, 84, 7, 6, 0); d.e(76, 66, 7, 5, 'green'); d.r(24, 84, 60, 94, 'blue'); },
  guitar(d, j) { d.turn(j(-30, -22)); d.e(50, 76, 29, 25, 'orange'); d.e(50, 48, 21, 18, 'orange'); d.e(50, 62, 9, 8, 0); d.r(45, -6, 56, 46, 'brown'); d.r(40, -16, 64, 2, 'black'); d.r(38, 82, 62, 88, 0); },
  saxophone(d, j) { d.l(14, 14, 34, 6, 9, 'black'); d.l(34, 6, 44, 24, 10, 'gold'); d.l(44, 20, 46, 74, 13, 'gold'); d.e(62, 78, 24, 21, 'gold'); d.e(62, 70, 10, 13, 0); d.p([[72, 74], [68, j(38, 44)], [100, 34], [88, 78]], 'gold'); d.e(47, 40, 3, 3, 0); d.e(47, 56, 3, 3, 0); },
  // stories
  sword(d, j) { d.turn(j(10, 18)); d.r(43, 24, 57, 84, 'gray'); d.r(26, 18, 74, 27, 'gold'); d.r(45, 0, 55, 20, 'brown'); d.e(50, -2, 9, 8, 'gold'); d.turn(0); d.p([[4, 100], [12, 78], [34, 66], [62, 72], [84, 62], [98, 100]], 'green'); d.r(j(58, 64), 84, 78, 91, 0); },
  anchor(d, j) { d.turn(j(18, 30)); d.e(50, 14, 14, 14, 'navy'); d.e(50, 14, 5, 5, 0); d.e(50, 58, 45, 38, 'navy'); d.e(50, 50, 33, 32, 0); d.r(-10, 10, 24, 54, 0); d.r(76, 10, 110, 54, 0); d.r(43, 26, 57, 92, 'navy'); d.r(26, 32, 74, 43, 'navy'); },
  crown(d, j) { d.turn(j(12, 20)); d.p([[4, 28], [28, 56], [50, j(6, 14)], [72, 56], [96, 28], [88, 92], [12, 92]], 'gold'); d.r(14, 72, 86, 80, 'red'); d.e(4, 22, 7, 7, 'red'); d.e(50, 6, 7, 7, 'red'); d.e(96, 22, 7, 7, 'red'); },
  ghost(d, j) { d.e(42, 34, 32, 33, 'purple'); d.p([[10, 34], [74, 34], [78, 62], [98, j(76, 86)], [88, 98], [54, 90], [30, 98], [12, 80]], 'purple'); d.l(72, 50, 94, 36, 13, 'purple'); d.e(28, 34, 7, 9, 0); d.e(50, 34, 7, 9, 0); d.e(38, 54, 8, 6, 0); },
  skull(d, j) { d.turn(j(-20, -12)); d.e(52, 40, 45, 38, 'gray'); d.r(28, 62, 74, 94, 'gray'); d.e(32, 44, 13, 13, 0); d.e(68, 44, j(8, 11), 10, 0); d.p([[50, 56], [58, 70], [44, 70]], 0); d.r(40, 80, 46, 96, 0); d.r(58, 80, 64, 96, 0); d.l(70, 4, 78, 24, 5, 0); },
  pumpkin(d, j) { d.e(46, 62, 44, j(33, 37), 'orange'); d.l(46, 28, 58, 8, 13, 'green'); d.l(60, 14, 92, 24, 7, 'green'); d.e(90, 30, 9, 9, 'green'); d.p([[28, 44], [40, 60], [16, 60]], 0); d.r(52, 52, 72, 59, 0); d.p([[18, 70], [74, 66], [62, 84], [34, 84]], 0); d.r(40, 68, 50, 75, 'orange'); },
  'witch hat'(d, j) { d.p([[18, 78], [36, 18], [62, 2], [94, j(16, 24)], [64, 28], [74, 78]], 'purple'); d.e(46, 82, 46, 12, 'purple'); d.p([[22, 62], [70, 60], [74, 74], [18, 76]], 'gold'); d.r(40, 64, 52, 74, 0); },
  snowman(d, j) { d.e(40, 76, j(30, 34), 25, 'blue'); d.e(40, 40, 20, 19, 'blue'); d.r(24, 4, 56, 22, 'black'); d.r(14, 18, 64, 27, 'black'); d.p([[36, 38], [14, 44], [36, 47]], 'orange'); d.l(66, 68, 88, 52, 6, 'brown'); d.r(84, 28, 91, 100, 'brown'); d.r(76, 6, 99, 32, 'gold'); d.e(46, 36, 4, 4, 0); d.l(44, 56, 60, 74, 9, 'red'); },
  gravestone(d, j) { d.turn(j(-16, -9)); d.e(42, 36, 34, 32, 'gray'); d.r(8, 36, 76, 92, 'gray'); d.r(38, 18, 47, 64, 0); d.r(26, 30, 60, 39, 0); d.turn(0); d.r(0, 86, 100, 100, 'green'); d.r(86, 60, 92, 90, 'dark'); d.e(88, 54, 11, 11, 'red'); },
  heart(d, j) { d.turn(j(-26, -16)); const y = j(30, 36); d.e(28, y, 24, 23, 'red'); d.e(66, y, 24, 23, 'red'); d.p([[5, y + 6], [89, y + 6], [47, 94]], 'red'); d.e(26, y - 2, 8, 8, 0); d.turn(0); d.l(4, 92, 26, 76, 8, 'gold'); d.l(80, 22, 98, 8, 8, 'gold'); },
  'hot air balloon'(d, j) { d.e(38, 34, j(32, 36), 33, 'red'); d.r(30, 2, 44, 68, 'gold'); d.l(20, 58, 30, 80, 6, 'brown'); d.l(56, 58, 46, 80, 6, 'brown'); d.r(26, 78, 50, 96, 'brown'); d.e(84, 68, 15, 14, 'purple'); d.r(80, 80, 89, 92, 'brown'); },
  'moon and stars'(d, j) { d.e(44, 50, 43, 48, 'gold'); d.e(j(64, 70), j(38, 46), 38, 40, 0); d.e(76, 30, 8, 8, 'blue'); d.e(j(82, 92), 62, 7, 7, 'blue'); },
  volcano(d, j) { d.p([[0, 100], [30, 44], [54, 44], [96, 100]], 'brown'); d.p([[30, 44], [54, 44], [64, 76], [52, 64], [44, 86], [38, 62]], 'red'); d.e(48, 26, 14, 12, 'gray'); d.e(68, 16, 16, 12, 'gray'); d.e(90, j(8, 14), 10, 10, 'gray'); },
  kite(d, j) { d.p([[66, 0], [100, 26], [58, 64], [30, 20]], 'red'); d.p([[66, 0], [30, 20], [62, 28]], 'gold'); d.l(56, 62, 38, 74, 6, 'brown'); d.l(38, 74, 34, 88, 6, 'brown'); d.l(34, 88, 8, j(92, 97), 6, 'brown'); d.e(44, 76, 8, 7, 'blue'); d.e(20, 90, 8, 8, 'blue'); },
  'rain cloud'(d, j) { d.e(78, 24, 20, 21, 'gold'); d.e(30, 40, 24, 20, 'gray'); d.e(56, 34, 24, j(22, 26), 'gray'); d.r(8, 42, 88, 62, 'gray'); d.l(20, 72, 12, 92, 7, 'blue'); d.l(40, 72, 34, 86, 7, 'blue'); d.p([[62, 60], [50, 82], [62, 82], [54, 100], [84, 76], [70, 76], [78, 60]], 'gold'); },
  flag(d, j) { d.r(24, 2, 33, 92, 'brown'); d.p([[33, 6], [60, 12], [94, 4], [90, 30], [96, j(46, 54)], [62, 56], [33, 48]], 'red'); d.e(58, 30, 9, 10, 0); d.e(40, 100, 42, 17, 'green'); }
};
/** These need more than 8 stitches each way to look like anything. */
const BIG = ['airplane', 'anchor', 'bat', 'butterfly', 'carrot', 'crown', 'gravestone', 'heart', 'helicopter', 'ice cream', 'kite', 'magnifying glass', 'pirate ship', 'pumpkin', 'rain cloud', 'saxophone', 'seahorse', 'shark', 'skull', 'snowman', 'spider', 'turtle', 'umbrella', 'whale'];
function sketch(r, name, w, h) {
  const j = (a, b) => a + r() * (b - a), flip = r() < .5, L = []; let sin = 0, cos = 1;
  const add = (col, inside) => { const S = sin, K = cos; L.push([col ? KEYS.indexOf(col) + 1 : 0, (x, y) => inside(50 + (x - 50) * K + (y - 50) * S, 50 + (y - 50) * K - (x - 50) * S)]); };
  const d = {
    turn: a => { sin = Math.sin(a * Math.PI / 180); cos = Math.cos(a * Math.PI / 180); },
    e: (cx, cy, rx, ry, col) => add(col, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1),
    r: (a, b, c, e, col) => add(col, (x, y) => x >= a && x <= c && y >= b && y <= e),
    p: (P, col) => add(col, (x, y) => { let on = false; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const [a, b] = P[i], [c, e] = P[k]; if (b > y !== e > y && x < (c - a) * (y - b) / (e - b) + a) on = !on; } return on; }),
    l: (a, b, c, e, t, col) => add(col, (x, y) => { const q = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); return Math.hypot(x - a - q * (c - a), y - b - q * (e - b)) <= t / 2; })
  };
  ART[name](d, j); const at = (x, y) => { let k = 0; for (const [col, inside] of L) if (inside(x, y)) k = col; return k; };
  // Where it really sits on the sheet, so that it can be stretched a bit to fill the cloth
  let x0 = 99, x1 = 0, y0 = 99, y1 = 0; for (let y = -10; y <= 110; y += 3) for (let x = -10; x <= 110; x += 3) if (at(x, y)) { x0 = Math.min(x0, x - 1.5); x1 = Math.max(x1, x + 1.5); y0 = Math.min(y0, y - 1.5); y1 = Math.max(y1, y + 1.5); }
  const fit = (a, b) => { const size = Math.max(b - a, 74), low = (a + b - size) / 2; return v => low + v * size; }, X = fit(x0, x1), Y = fit(y0, y1);
  return range(w * h).map(c => { const u = (c % w + .5) / w; return at(X(flip ? 1 - u : u), Y((Math.floor(c / w) + .5) / h)); });
}

/* Tiny pictures for the starter, 5 by 5: a letter for each color, r red, p pink, o orange, y gold, g green, d dark green, t teal, b blue, n navy, v purple, w brown, s gray, k black, a tan. */
const MINI = {
  duck: '.yy..oyy.y.yyyy.yyyy..oo.', boot: '.ww...ww...www..wwwwkkkkk', mug: '.....bbbb.bbbbbbbbbbbbbb.', flag: 'krrr.krrrrkrrr.k....k....', key: 'yyy..y.y..yyyyy...y....yy', fish: '..o...oo.ooooooooooo..o..', 'music note': '..kkk..k.k..k.kkkk.kkk.kk',
  tree: '.ggg.ggggg.ggg...w..aaaa.', house: '..rwb.rrwbrrrrraa.aaaa.aa'.replace(/b/g, '.'), cat: 'k.k..kkk..kkk.kkkkk.k.kk.', umbrella: '..t...ttt.ttttt..w...ww..', sailboat: '..r....rr...w..wwwww.www.', moon: '.yy..yy...yy...yyy.y.yyy.', candle: '..o....o...pp...pp..yyyyy', mushroom: '.rrr.rrrrrr.rrr..aa...aa.',
  bird: '.bb..obb...bbbb..bb...o..', hammer: 'ssss.sssss..w....w....w..', snake: 'gggg.g....gggg....g.gggg.', dog: 'w....ww..wwwwww.www..w.w.', sock: '..rr...rr...rr..rrr.rrr..', 'pair of cherries': '..ggg.g.g.rr.g.rr.rr...rr', banana: '....w...yy...yy..yy.yyy..', cactus: '..g..g.g..ggg.g..ggg..g..', snail: '..ooo..o.o..oooaa.o.aaaaa'
};
const INKS = { r: 'red', p: 'pink', o: 'orange', y: 'gold', g: 'green', d: 'dark', t: 'teal', b: 'blue', n: 'navy', v: 'purple', w: 'brown', s: 'gray', k: 'black', a: 'tan' }, small = (name, flip) => range(25).map(c => { const q = MINI[name][flip ? c - c % 5 + 4 - c % 5 : c]; return q === '.' ? 0 : KEYS.indexOf(INKS[q]) + 1; });

const runs = a => { const o = []; let n = 0; for (const v of [...a, 0]) if (v === 1) n++; else if (n) { o.push(n); n = 0; } return o; };
const linesOf = p => [...range(p.h).map(y => ({ row: true, i: y, clue: p.rows[y], cells: range(p.w).map(x => y * p.w + x) })), ...range(p.w).map(x => ({ row: false, i: x, clue: p.cols[x], cells: range(p.h).map(y => y * p.w + x) }))];
/** F[j][i]: the first j groups fit in the first i squares. v: 0 unknown, 1 stitched, 2 empty. */
function reach(clue, v) {
  const n = v.length, k = clue.length, F = range(k + 1).map(() => Array(n + 1).fill(false)); F[0][0] = true;
  for (let j = 0; j <= k; j++) for (let i = 1; i <= n; i++) {
    if (v[i - 1] !== 1 && F[j][i - 1]) F[j][i] = true;
    else if (j) { const L = clue[j - 1], a = i - L; if (a >= 0 && !v.slice(a, i).includes(2) && (a === 0 ? j === 1 : v[a - 1] !== 1 && F[j - 1][a - 1])) F[j][i] = true; }
  }
  return F;
}
const both = (clue, v) => [reach(clue, v), reach(clue.slice().reverse(), v.slice().reverse())];
/** Can group j start at square a? */
const sits = (clue, v, F, B, j, a) => { const n = v.length, k = clue.length, b = a + clue[j]; return a >= 0 && b <= n && !v.slice(a, b).includes(2) && (a === 0 ? j === 0 : v[a - 1] !== 1 && F[j][a - 1]) && (b === n ? j === k - 1 : v[b] !== 1 && B[k - j - 1][n - b - 1]); };
/** Which groups of a line are done: their stitches are all there, and they can't belong to any other number. Goes by what's stitched and marked in this line only. */
function finished(clue, v) {
  const done = clue.map(() => false); if (!v.includes(1)) return done; if (runs(v).join() === clue.join()) return done.map(() => true); const [F, B] = both(clue, v);
  for (let a = 0; a < v.length; a++) { if (v[a] !== 1) continue; let b = a; while (v[b] === 1) b++; const can = range(clue.length).filter(j => range(Math.max(0, clue[j] - (b - a) + 1)).some(k => sits(clue, v, F, B, j, a - k))); if (can.length === 1 && clue[can[0]] === b - a) done[can[0]] = true; a = b; }
  return done;
}
/** The board with the leftover squares marked empty in every line whose stitches match its numbers, right or wrong. These marks aren't kept anywhere: take a stitch out, and they're gone again. */
function tidy(p, s, on = true) { const t = s.slice(); if (on) for (const l of linesOf(p)) if (runs(l.cells.map(c => s[c])).join() === l.clue.join()) for (const c of l.cells) if (!t[c]) t[c] = 2; return t; }
const auto = G => !G || !G.opt || G.opt('rest');
/** What every possible layout of one line agrees on. Null if nothing fits. */
function settle(clue, v) {
  const n = v.length, k = clue.length, [F, B] = both(clue, v);
  if (!F[k][n]) return null;
  const on = Array(n).fill(false), off = Array(n).fill(false);
  for (let i = 0; i < n; i++) if (v[i] !== 1) for (let j = 0; j <= k; j++) if (F[j][i] && B[k - j][n - i - 1]) { off[i] = true; break; }
  for (let j = 0; j < k; j++) for (let a = 0; a + clue[j] <= n; a++) if (sits(clue, v, F, B, j, a)) for (let i = a; i < a + clue[j]; i++) on[i] = true;
  return v.map((_, i) => on[i] && off[i] ? 0 : on[i] ? 1 : 2);
}
/** The line that settles the most squares right now. */
function step(p, s) {
  let best = null;
  for (const L of linesOf(p)) {
    const v = L.cells.map(c => s[c]); if (!v.includes(0)) continue;
    const t = settle(L.clue, v), set = t ? L.cells.map((c, i) => [c, t[i]]).filter(([c, x]) => x && !s[c]) : [];
    if (set.length && (!best || set.length > best.set.length)) best = { L, set };
  }
  return best;
}
/** Work the whole board out, every line at once, round after round. */
function solve(p) {
  const s = Array(p.w * p.h).fill(0), L = linesOf(p);
  for (let rounds = 0; ; rounds++) {
    const t = s.slice(); let hit = false;
    for (const l of L) settle(l.clue, l.cells.map(c => s[c])).forEach((x, i) => { if (x && !s[l.cells[i]]) { t[l.cells[i]] = x; hit = true; } });
    if (!hit) return { s, rounds }; t.forEach((x, c) => { s[c] = x; });
  }
}
const sheet = (w, h, name, pic) => ({ w, h, name, pic, rows: range(h).map(y => runs(range(w).map(x => pic[y * w + x] ? 1 : 0))), cols: range(w).map(x => runs(range(h).map(y => pic[y * w + x] ? 1 : 0))) });
/** How much of a picture stays the same when it's folded over: 1 = all of it. From top to bottom counts for a little less, as that's harder to notice. */
function mirror(pic, w, h) {
  const all = pic.filter(Boolean).length; let best = 0;
  for (const [n, m, k, at] of [[w, h, 1, (a, b) => b * w + a], [h, w, .9, (a, b) => a * w + b]]) for (let fold = n - 4; fold <= n + 2; fold++) { let same = 0; for (let b = 0; b < m; b++) for (let a = Math.max(0, fold - n + 1); a < n && a <= fold; a++) if (pic[at(a, b)] && pic[at(fold - a, b)]) same++; best = Math.max(best, same / all * k); }
  return best;
}
/** One go at a picture: null if it can't be worked out by logic alone, or if one half gives the other away. */
function draw(r, name, w, h) {
  const pic = sketch(r, name, w, h), most = Math.ceil(w * h * .025);
  for (let fix = 0; fix <= most; fix++) {
    const p = sheet(w, h, name, pic), q = solve(p);
    if (!q.s.includes(0)) { const fill = pic.filter(Boolean).length / (w * h); if (fill < .22 || fill > .9 || p.rows.filter(a => !a.length).length + p.cols.filter(a => !a.length).length > w / 4 || mirror(pic, w, h) > .8) return null; return Object.assign(p, { rounds: q.rounds, art: 2 }); }
    // Nearly there: change one unsettled stitch on the picture's edge to match its neighbor.
    const c = pick(r, range(w * h).filter(c => !q.s[c])), n = [c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1, c - w, c + w < w * h ? c + w : -1].filter(d => d >= 0 && !!pic[d] !== !!pic[c]);
    if (n.length) pic[c] = pic[pick(r, n)];
  }
  return null;
}
/* Pictures of your own. The one that's ready to play is kept as text, 'width.height.the squares.the name', with a letter for each square. */
const LETTERS = '.abcdefghijklmn', pack = q => [q.w, q.h, q.v.map(k => LETTERS[k]).join(''), q.name].join('.' + '|'), unpack = t => { const [w, h, v, name] = t.split('.|'); return { w: +w, h: +h, name, pic: [...v].map(c => LETTERS.indexOf(c)) }; };
/** The squares that could still go either way with just the numbers to go by. None means that it works as a puzzle. */
const loose = q => { const s = solve(sheet(q.w, q.h, '', q.v)).s; return range(s.length).filter(c => !s[c]); };
async function make(r, level, breathe, num, own) { // goes through every picture before repeating one
  if (level === 'draw') { const [w, h] = (own || '10.10').split('.').map(Number); return { w, h, draw: 1, art: 2 }; }
  if (level === 'mine' && !own) level = 'tiny'; // nobody has drawn one yet
  if (level === 'mine') { const q = unpack(own); return { ...sheet(q.w, q.h, q.name, q.pic), mine: 1, art: 2 }; }
  if (level === 'tiny') { const names = Object.keys(MINI), lap = Math.floor((num - 1) / names.length), name = shuffle(rng(lap * 7331 + 25), names.slice())[(num - 1) % names.length]; return Object.assign(sheet(5, 5, name, small(name, r() < .5)), { art: 2 }); }
  const { w, h } = LV[level], names = Object.keys(ART).filter(n => w > 8 || !BIG.includes(n)), lap = Math.floor((num - 1) / names.length), order = shuffle(rng(lap * 7331 + w * h), names.slice()), at = (num - 1) % names.length;
  for (let k = 0; k < names.length; k++) for (let t = 0; t < 30; t++) { await breathe(); const p = draw(r, order[(at + k * 11) % names.length], w, h); if (p) return p; }
  return null;
}
const stitch = (x, y, col) => `<rect x="${x + .05}" y="${y + .05}" width=".9" height=".9" rx=".16" fill="${col}"/><path d="M${x + .25} ${y + .25}l.5.5m0-.5l-.5.5" stroke="#fff" stroke-opacity=".5" stroke-width=".13" stroke-linecap="round"/>`;
let close = false; // the closer look, once it's been switched on
const TILE = ['..rr.rr.', '.rrrrrrr', '.rrrrrrr', '..rrrrr.', '...rrr..', '....r...'];

/** A finished picture as a small patch for the quilt, the same every time: [how wide, its squares]. */
const patch = name => { const own = MINI[name] && !ART[name]; return own ? [5, small(name)] : [14, sketch(rng([...name].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)), name, 14, 14)]; };
const tame = t => String(t || '').replace(/[<>&"'`|]/g, '').trim().slice(0, 24), easy = (p, s) => { if (s.v.filter(Boolean).length < 4) return 'Pick a color, and draw something. Tap a square again to clear it.'; const n = loose({ ...p, v: s.v }).length; return n ? `Not a puzzle yet: ${n === 1 ? '1 square' : `${n} squares`} could go either way. Hint shows where.` : 'This works as a puzzle! Tap Done when you like it.'; };
/** Where you draw a picture of your own. */
let paint = 1;
function easel(G) {
  const { p, el, pad } = G, { w, h } = p; let to = 0, last = -1; el.innerHTML = `<svg viewBox="-.05 -.05 ${w + .1} ${h + .1}"><g></g></svg>`; const g = el.querySelector('g'), at = (x, y) => { const a = Math.floor(x - .05), b = Math.floor(y - .05); return a < 0 || b < 0 || a >= w || b >= h ? -1 : b * w + a; };
  pad.innerHTML = `<div class="paints">${KEYS.map(k => `<button aria-label="${k}" style="background:${C[k]}"></button>`).join('')}</div><div class="named"><input maxlength="24" placeholder="What is it?" aria-label="What is it?"><button class="key">Done</button></div>`; const [paints, named] = pad.children, [name, ok] = named.children; name.value = G.s.name;
  name.oninput = () => { G.s.name = name.value; G.live(); }; [...paints.children].forEach((b, i) => { b.onclick = () => { paint = i + 1; G.draw(); }; }); ok.onclick = () => G.commit(s => { s.name = name.value; s.done = 1; });
  let grid = ''; for (let x = 0; x <= w; x++) grid += `M${x} 0V${h}`; for (let y = 0; y <= h; y++) grid += `M0 ${y}H${w}`;
  return {
    w: w + .1, h: h + .1, cursor: () => ({ cols: w, rows: h, x: .05, y: .05 }),
    draw() {
      const s = G.s, Q = G.hint; g.innerHTML = `<rect width="${w}" height="${h}" fill="#fffaf0"/>${s.v.map((v, c) => v ? stitch(c % w, Math.floor(c / w), C[KEYS[v - 1]]) : '').join('')}${G.won ? '' : `<path d="${grid}" stroke="#a98d62" stroke-width=".04" fill="none"/>`}${Q ? Q.aim.map(c => `<rect x="${c % w + .07}" y="${Math.floor(c / w) + .07}" width=".86" height=".86" rx=".14" fill="none" stroke="#b3245a" stroke-width=".13"/>`).join('') : ''}`;
      [...paints.children].forEach((b, i) => b.classList.toggle('on', i + 1 === paint)); ok.disabled = G.won || s.v.filter(Boolean).length < 4 || loose({ ...p, v: s.v }).length > 0; if (document.activeElement !== name) name.value = s.name; pad.hidden = G.won;
    },
    tap(x, y) { const c = at(x, y); if (c >= 0) G.commit(s => { s.v[c] = s.v[c] === paint ? 0 : paint; }); }, hold(x, y) { const c = at(x, y); if (c >= 0 && G.s.v[c]) G.commit(s => { s.v[c] = 0; }); },
    drag(x, y, x0, y0, first) { const c = at(x, y), c0 = at(x0, y0); if (first) { if (c0 < 0) return false; if (c === c0) return !first; G.snap(); to = G.s.v[c0] === paint ? 0 : paint; G.s.v[c0] = to; last = c0; } if (c < 0) return true; const a = last % w, b = Math.floor(last / w), u = c % w - a, v = Math.floor(c / w) - b, n = Math.max(Math.abs(u), Math.abs(v)); for (let i = 1; i <= n; i++) G.s.v[Math.round(b + v * i / n) * w + Math.round(a + u * i / n)] = to; last = c; G.live(); return true; }
  };
}

ZOG.add({
  id: 'stitchery', name: 'Stitchery', kind: 'Picture logic',
  keys: 'Arrow keys pick a square, Enter or Space stitches it, X marks it empty, and N goes to the next line that isn\'t finished.',
  goal: 'The numbers tell how many stitches sit side by side in each row and column, in order. Follow them to reveal a picture.',
  theme: { bg: '#f4e8d2', rise: '#e6d4b4', line: '#cdb68d', text: '#3a2740', dim: '#6d5868', hot: '#b3245a', ink: '#fff8ea' },
  art: `<rect width="120" height="90" fill="#efe0c4"/><path d="${range(10).map(i => `M${10 + i * 11} 0V90`).join('')}${range(8).map(i => `M0 ${8 + i * 11}H120`).join('')}" stroke="#d9c39b" stroke-width="1"/><circle cx="58" cy="44" r="43" fill="none" stroke="#a8763f" stroke-width="5"/><g transform="translate(10 8) scale(11)">${TILE.map((t, y) => [...t].map((c, x) => c === 'r' ? stitch(x, y + .5, C.red) : '').join('')).join('')}</g><path d="M66 76L104 34" stroke="#8b93a3" stroke-width="3.500" stroke-linecap="round"/><path d="M104 34q14-14 4-24t-20 4" fill="none" stroke="#d1344b" stroke-width="2.500"/>`.replace(/\.500/g, '.5'),
  rules: ["The numbers beside a row or above a column are its groups of stitches, in order.", "A clue of 3 2 means three stitches in a row, a gap of at least one, then two more.", "A number turns gray once its stitches are in, as soon as it's clear they can't belong to another number.", "Tap a square to stitch it, or drag to sew a whole line.", "Hold a square, or switch to Mark empty, to mark a square you know is empty.", "Once the stitches in a row or column match its numbers, the rest of it is marked empty for you. That doesn't mean it's right. You can switch this off on the game's page.", "If the squares are small on your screen, there's a Zoom in button. The numbers stay in sight, and you can drag them, or the small picture in the corner, to look somewhere else.", "You never have to guess. Finish to see the picture in color.", "Every picture you finish gets a patch on <b>your quilt</b>. And with <b>Make your own</b>, you draw a picture, and somebody else works it out from the numbers."],
  levels: {
    ...Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, k === 'tiny' ? { name: 'Starter', info: '5 × 5 stitches', little: true } : { name: k[0].toUpperCase() + k.slice(1), info: `${v.w} × ${v.h} stitches` }])),
    draw: { name: 'Your own picture', info: 'Draw one for somebody else', solo: true, off: true, track: true, last: 1, noTime: true }, mine: { name: 'A picture for you', info: 'Somebody here made this one', solo: true, off: true, track: true, last: 1 }
  },
  own: (lv, q, R) => lv === 'draw' ? R.easel || '10.10' : lv === 'mine' ? R.mine || '' : '',
  log(R, { lv, p, s, good }) { if (!good) return; if (lv === 'draw') R.mine = pack({ w: p.w, h: p.h, v: s.v, name: tame(s.name) }); else if (!p.mine) (R.quilt = R.quilt || {})[p.name] = 1; },
  after: (R, { lv, good }) => lv === 'draw' && good ? { text: 'Hand it over', lv: 'mine', n: 1, go() {} } : null,
  page(R, box, { go, save }) {
    const had = R.quilt || {}, all = [...Object.keys(ART), ...Object.keys(MINI).filter(k => !ART[k])], n = all.filter(k => had[k]).length, d = document.createElement('details'); d.className = 'ways'; d.innerHTML = `<summary>Your quilt<small>${n ? `${n} of ${all.length} pictures` : 'every picture you finish gets a patch'}</small></summary><div class="quilt"></div>`;
    d.ontoggle = () => { const q = d.querySelector('.quilt'); if (!d.open || q.firstChild) return; q.innerHTML = `${all.map(k => { const [w, pic] = had[k] ? patch(k) : [0]; return w ? `<svg viewBox="0 0 ${w} ${w}" role="img" aria-label="${k}"><title>${k}</title><rect width="${w}" height="${w}" fill="#fffaf0"/>${KEYS.map((col, i) => { const at = range(w * w).filter(c => pic[c] === i + 1); return at.length ? `<path d="${at.map(c => `M${c % w} ${Math.floor(c / w)}h1.03v1.03h-1.03z`).join('')}" fill="${C[col]}"/>` : ''; }).join('')}</svg>` : '<i></i>'; }).join('')}`; };
    const m = document.createElement('details'); m.className = 'ways'; m.innerHTML = `<summary>Make your own<small>draw a picture for a friend to work out</small></summary><div class="sizes">${[[5, 5], [8, 8], [10, 10], [15, 15]].map(([a, b]) => `<button class="key">${a} × ${b}</button>`).join('')}</div>${R.mine ? '<button class="text">Play the last one again</button>' : ''}`;
    m.querySelectorAll('.sizes button').forEach((b, i) => { b.onclick = () => { R.easel = ['5.5', '8.8', '10.10', '15.15'][i]; save(); go('draw', 1); }; }); if (R.mine) m.querySelector('.text').onclick = () => go('mine', 1); box.append(d, m);
  },
  make,
  /** Boards that were made ahead with the old, mirrored pictures and haven't been started make way for new ones. */
  adopt(R) { for (const [lv, p] of Object.entries(R.boards || {})) if (p && p.art !== 2 && !(R.games || {})[lv]) delete R.boards[lv]; },
  options: [{ key: 'rest', label: 'Mark the rest empty once a line is full', def: true }],
  start: p => p.draw ? { v: Array(p.w * p.h).fill(0), name: '', done: 0 } : Array(p.w * p.h).fill(0), // 0 blank, 1 stitched, 2 marked empty
  won: (p, s) => p.draw ? !!s.done : p.pic.every((v, c) => !!v === (s[c] === 1)),
  extra: (p, s) => p.draw ? 'Your puzzle is ready. Hand it to somebody, and only the numbers will show.' : p.mine ? p.name ? `It's called "${p.name}"!` : 'There it is!' : /^moon/.test(p.name) ? 'The moon and stars!' : `It's ${/^[aeiou]/.test(p.name) ? 'an' : 'a'} ${p.name}!`,
  status: (p, s) => p.draw ? easy(p, s) : `${s.filter(v => v === 1).length} of ${p.pic.filter(Boolean).length} stitches. Tap or drag to sew.`,
  print(p, G) {
    const { w, h } = p, wide = n => n > 9 ? .95 : .62, mx = Math.max(...p.rows.map(q => q.reduce((a, n) => a + wide(n), 0)), .62) + .15, my = Math.max(...p.cols.map(q => q.length), 1) * .8 + .15, T = (x, y, n) => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}">${n}</text>`, F = 'font-family="Roboto,Arial,sans-serif" font-size=".7" text-anchor="middle"', line = (d, s) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${s}"/>`, at = (n, f) => range(n + 1).filter(f), put = f => at(w, f).map(x => `M${x} 0V${h}`).join('') + at(h, f).map(y => `M0 ${y}H${w}`).join('');
    const nums = linesOf(p).flatMap(l => { const q = l.clue.length ? l.clue : [0]; return q.map((n, i) => l.row ? T(-.1 - q.slice(i + 1).reduce((a, m) => a + wide(m), 0) - wide(n) / 2, l.i + .75, n) : T(l.i + .5, -.12 - (q.length - 1 - i) * .8, n)); }).join('');
    return ZOG.sheet(G, { ask: 'Fill in squares until every number fits. A picture comes out.', how: 'The numbers say how many squares in a row are filled in, in that order, with at least one empty square between two groups. A dot in the squares that stay empty helps.', box: [-mx, -my, w + mx, h + my], draw: key => `${key ? `<path d="${p.pic.map((v, c) => v ? `M${c % w} ${Math.floor(c / w)}h1v1h-1z` : '').join('')}"/>` : ''}${line(put(i => i % 5), .025)}${line(put(i => i % 5 === 0) + `M${w} 0V${h}M0 ${h}H${w}`, .08)}${key ? '' : `<g ${F}>${nums}</g>`}` });
  },
  hint(p, s, G) {
    if (p.draw) { const L = loose({ ...p, v: s.v }); return s.v.filter(Boolean).length < 4 ? { text: 'Draw something first. Even a few squares will do.', aim: [] } : L.length ? { text: `The numbers don't settle ${L.length === 1 ? 'the outlined square' : `these ${L.length} squares`}. Fill or clear one of them, or a square next to them, and look again.`, aim: L } : { text: 'Everything can be worked out from the numbers. Tap Done when you like it.', aim: [] }; }
    const bad = range(s.length).filter(c => s[c] && (s[c] === 1) !== !!p.pic[c]);
    if (bad.length) return { text: bad.length === 1 ? "This square isn't right." : "These squares aren't right.", aim: bad, look: null, label: 'Clear', act: s => { bad.forEach(c => { s[c] = 0; }); } };
    s = tidy(p, s, auto(G)); const k = step(p, s), q = k.L.clue, on = k.set.filter(e => e[1] === 1).length, off = k.set.length - on, who = `${k.L.row ? 'Row' : 'Column'} ${k.L.i + 1}`;
    const need = !q.length ? 'has no stitches' : `needs ${q.length === 1 ? q[0] : q.slice(0, -1).join(', ') + ' and ' + q[q.length - 1]}`;
    const say = !q.length ? 'so all of it stays empty.' : !on && k.L.cells.filter(c => s[c] === 1).length === q.reduce((a, b) => a + b) ? 'and has them all, so the rest is empty.'
      : `and every way to fit ${q.length === 1 ? 'that' : 'them'} ${on && off ? 'agrees on the outlined squares.' : on ? 'stitches the outlined squares.' : 'leaves the outlined squares empty.'}`;
    return { nudge: { aim: [], look: k.L, text: `Look at ${who.toLowerCase()}. ${!q.length ? 'What does a 0 mean?' : 'Its numbers settle some squares, wherever the groups go.'}` }, text: `${who} ${need}, ${say}`, aim: k.set.map(e => e[0]), look: k.L, label: 'Fill in', act: s => { k.set.forEach(([c, x]) => { s[c] = x; }); } };
  },
  /* On the biggest boards a square is smaller than a fingertip, so there's a closer look: the numbers stay at the edges, and a small copy of the picture in the corner shows where you are. */
  view(G) {
    if (G.p.draw) return easel(G); const { p, el, pad } = G, { w, h } = p, wide = n => n > 9 ? .98 : .66, mx = Math.max(...p.rows.map(q => q.reduce((a, n) => a + wide(n), 0)), .66) + .16, my = Math.max(...p.cols.map(q => q.length)) * .82 + .2;
    let marks = false, base = null, seen = null, k = 1, ox = 0, oy = 0, from = null, shown = null;
    const W = w + mx + .1, H = h + my + .1; el.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><svg></svg><svg></svg><svg></svg><g></g></svg>`; const board = el.firstChild, [body, tops, sides] = board.querySelectorAll('svg'), map = board.lastChild;
    const size = () => (el.clientWidth || 390) / W, tiny = () => !ZOG.mouse() && size() < 27, cols = () => W * k - mx - .1, rows = () => H * k - my - .1, keep = () => { ox = Math.max(0, Math.min(w - cols(), ox)); oy = Math.max(0, Math.min(h - rows(), oy)); };
    /** From a spot on the board to one on the picture. */
    const on = (x, y) => [x * k - mx + ox, y * k - my + oy], cell = (x, y) => { if (x * k < mx || y * k < my) return -1; const [a, b] = on(x, y).map(Math.floor); return a >= w || b >= h ? -1 : b * w + a; };
    const zoom = near => { k = near ? Math.min(1, Math.max(size() / 36, (6 + mx + .1) / W, (6 + my + .1) / H)) : 1; keep(); }, corner = (x, y) => k < 1 && x * k < mx && y * k < my, z = Math.min((mx - .3) / w, (my - .3) / h);
    /** Looks at the part around a square. */
    const look = (a, b) => { ox = a - cols() / 2; oy = b - rows() / 2; keep(); }, peek = (x, y) => look((x * k - (mx - w * z) / 2) / z, (y * k - (my - h * z) / 2) / z);
    if (close && tiny()) zoom(true);
    pad.innerHTML = '<button class="key">Stitch</button><button class="key">Mark empty</button><button class="key"></button>';
    pad.onclick = e => { const i = [...pad.children].indexOf(e.target.closest('button')); if (i === 2) { close = k === 1; if (close && G.hint) shown = null; zoom(close); } else if (i >= 0) marks = i === 1; if (i >= 0) G.draw(); };
    const put = (c, m) => G.commit(s => { const v = m ? 2 : 1; s[c] = s[c] === v ? 0 : v; });
    let grid = ''; for (let x = 0; x <= w; x++) grid += `<path d="M${x} 0V${h}" stroke="#a98d62" stroke-width="${x % 5 ? .035 : .09}"/>`; for (let y = 0; y <= h; y++) grid += `<path d="M0 ${y}H${w}" stroke="#a98d62" stroke-width="${y % 5 ? .035 : .09}"/>`;
    return {
      w: W, h: H, cursor: () => k < 1 ? null : { cols: w, rows: h, x: mx, y: my },
      draw() {
        const s = tidy(p, G.s, auto(G)), Q = G.hint, small = !G.won && tiny(); let o = '<rect width="' + w + '" height="' + h + '" fill="#fffaf0"/>', up = '', left = '', L = Q && Q.look; if (k < 1 && !small) zoom(false);
        if (Q && Q !== shown && k < 1 && Q.aim.length) { const mid = f => (Math.min(...Q.aim.map(f)) + Math.max(...Q.aim.map(f)) + 1) / 2; look(mid(c => c % w), mid(c => Math.floor(c / w))); } shown = Q;
        if (L) { const at = `<rect x="${L.row ? -mx : L.i}" y="${L.row ? L.i : -my}" width="${L.row ? w + mx : 1}" height="${L.row ? 1 : h + my}" fill="#f6c667" opacity=".55"/>`; o += at; if (L.row) left += at; else up += at; }
        s.forEach((v, c) => { const x = c % w, y = Math.floor(c / w); if (v === 1) o += G.won ? `<g class="pop" style="animation-delay:${(x + y) * 25}ms;animation-fill-mode:backwards">${stitch(x, y, C[KEYS[p.pic[c] - 1]])}</g>` : stitch(x, y, '#5b3a6b'); else if (v === 2 && !G.won) o += `<circle cx="${x + .5}" cy="${y + .5}" r=".11" fill="#a98d62"/>`; });
        if (!G.won) o += grid;
        const num = (x, y, n, done) => `<text x="${x}" y="${y}" fill="${done ? '#b7a382' : '#3a2740'}">${n}</text>`;
        const F = '<g font-size=".74" font-weight="700" text-anchor="middle">'; up += F; left += F;
        for (const l of linesOf(p)) { const q = l.clue.length ? l.clue : [0], v = l.cells.map(c => s[c]), done = l.clue.length ? finished(l.clue, v) : [!v.includes(1)]; q.forEach((n, i) => { const back = l.row ? q.slice(i + 1).reduce((a, m) => a + wide(m), 0) + wide(n) / 2 : q.length - i - .5; if (l.row) left += num(-.08 - back, l.i + .77, n, done[i]); else up += num(l.i + .5, -.1 - (back - .5) * .82, n, done[i]); }); }
        up += '</g>'; left += '</g>';
        if (Q) o += Q.aim.map(c => `<rect x="${c % w + .07}" y="${Math.floor(c / w) + .07}" width=".86" height=".86" rx=".14" fill="none" stroke="#b3245a" stroke-width=".13"/>`).join('');
        const vw = cols(), vh = rows(), put = (e, x, y, a, b, u, v, t) => { for (const [n, q] of [['x', x], ['y', y], ['width', a], ['height', b], ['viewBox', `${u} ${v} ${a} ${b}`]]) e.setAttribute(n, q); e.innerHTML = t; };
        board.setAttribute('viewBox', `0 0 ${W * k} ${H * k}`); put(body, mx - .05, my - .05, vw + .1, vh + .1, ox - .05, oy - .05, o); put(tops, mx, 0, vw, my, ox, -my, up); put(sides, 0, my, mx, vh, -mx, oy, left);
        map.innerHTML = k < 1 ? `<g transform="translate(${(mx - w * z) / 2} ${(my - h * z) / 2}) scale(${z})"><rect width="${w}" height="${h}" fill="#fffaf0"/><path d="${s.map((v, c) => v === 1 ? `M${c % w} ${Math.floor(c / w)}h1v1h-1z` : '').join('')}" fill="#5b3a6b"/><rect x="${ox}" y="${oy}" width="${vw}" height="${vh}" fill="#f6c667" fill-opacity=".25" stroke="#b3245a" stroke-width="${.09 / z}"/></g>` : '';
        pad.style.gridTemplateColumns = small ? '1fr 1fr 1fr' : '1fr 1fr'; [...pad.children].forEach((b, i) => { b.classList.toggle('on', i < 2 && marks === (i === 1)); b.disabled = G.won; }); pad.lastChild.hidden = !small; pad.lastChild.textContent = k < 1 ? 'Zoom out' : 'Zoom in';
      },
      key(n) { // N: on to the next line that still has something to do
        if (n.toLowerCase() !== 'n' || k < 1) return false; const s = tidy(p, G.s, auto(G)), L = linesOf(p), at = L.length; for (let i = 1; i <= at; i++) { const j = ((this.line === undefined ? -1 : this.line) + i) % at, l = L[j], c = l.cells.find(c => !s[c]); if (c === undefined) continue; this.line = j; G.point(c % w, Math.floor(c / w)); return true; } return true;
      },
      tap(x, y) { if (corner(x, y)) { peek(x, y); return G.draw(); } const c = cell(x, y); if (c >= 0) put(c, marks); },
      hold(x, y) { const c = cell(x, y); if (c >= 0) put(c, !marks); },
      drag(x, y, x0, y0, first) { // a straight run from where the finger went down; only squares like the first one change
        if (first) { from = cell(x0, y0); if (from < 0 && k < 1) from = corner(x0, y0) ? 'map' : { ox, oy }; }
        if (from === 'map') { peek(x, y); G.draw(); return true; } if (from.ox !== undefined) { ox = y0 * k < my ? from.ox + (x0 - x) * k : from.ox; oy = x0 * k < mx ? from.oy + (y0 - y) * k : from.oy; keep(); G.draw(); return true; } // the corner and the numbers move the closer look
        const c = from; if (c < 0) return false;
        if (first) { G.snap(); base = G.s.slice(); seen = tidy(p, base, auto(G)); }
        const a = c % w, b = Math.floor(c / w), [u, t] = on(x, y), X = Math.max(Math.floor(ox + .01), Math.min(Math.ceil(ox + cols() - .01) - 1, Math.floor(u))), Y = Math.max(Math.floor(oy + .01), Math.min(Math.ceil(oy + rows() - .01) - 1, Math.floor(t))), v = marks ? 2 : 1, to = base[c] === v ? 0 : v, s = base.slice();
        const run = Math.abs(X - a) >= Math.abs(Y - b) ? range(Math.abs(X - a) + 1).map(i => b * w + a + i * Math.sign(X - a)) : range(Math.abs(Y - b) + 1).map(i => (b + i * Math.sign(Y - b)) * w + a);
        run.forEach(d => { if (seen[d] === seen[c]) s[d] = to; }); G.s = s; G.live(); return true;
      }
    };
  }
});
ZOG.get('stitchery').parts = { MINI, small, sheet, solve, loose, patch, ART, LV, C, draw, mirror, finished, settle };
}
