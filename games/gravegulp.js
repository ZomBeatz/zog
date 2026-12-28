/* Gulptown (saved as gravegulp, its first name): steer a hungry hole through a busy town. Swallow small things to grow, then bigger ones, then your rivals. */
{
const { rng, int, pick, shuffle, range } = ZOG;
/* n = blocks along each side, pace = how fast rivals move, gain = how much they grow, wait = seconds between their decisions,
   hunt = how far they'll chase a smaller hole, skill = how good the stand-in player is that must be able to win every town. */
const LV = {
  easy:   { n: 3, rivals: 1, pace: .58, gain: .72, wait: 1.1, hunt: 0, time: 65, skill: 0 },
  medium: { n: 4, rivals: 2, pace: .71, gain: .74, wait: .9, hunt: 2, time: 70, skill: .1 },
  hard:   { n: 4, rivals: 3, pace: .78, gain: .8, wait: .75, hunt: 4, time: 75, skill: .3 },
  expert: { n: 5, rivals: 4, pace: .82, gain: .8, wait: .6, hunt: 6, time: 85, skill: .5 }
};
const TOUR = 'tour', YOU = 0;
/* Everyone has a style: pace, gain and hunt adjust the level's own numbers, near = how much more it likes things close to you. */
const WHO = [
  { name: 'You', rim: '#b4e04a' }, { name: 'Doug', rim: '#ff8a5c', say: 'the grazer', pace: 1, gain: 1.05, hunt: 0, near: 1 }, { name: 'Barry', rim: '#6fd3ff', say: 'the bully', pace: 1, gain: .92, hunt: 1.8, near: 1 },
  { name: 'Phil', rim: '#ff7fc0', say: 'the thief', pace: 1.02, gain: 1, hunt: .6, near: 2.2 }, { name: 'Zip', rim: '#ffd23f', say: 'the racer', pace: 1.2, gain: .86, hunt: .8, near: 1 }, { name: 'The Crater', rim: '#d8c7ff', say: 'the boss', pace: .8, gain: .5, hunt: 2.5, near: 1 }
];
/* Things in town: r = footprint, h = height, runs = it runs away, art = [color, path] with the ground at 0 and up negative. */
const box = (a, b, c, d) => `M${a} ${b}H${c}V${d}H${a}z`, oval = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
const THINGS = {
  flower:   { r: .2, art: [['#3f8a4a', box(-.03, -.35, .03, 0)], ['#ff8fb8', oval(0, -.42, .17, .15)], ['#ffe27a', oval(0, -.42, .06, .06)]] },
  apple:    { r: .22, art: [['#d9363e', oval(-.05, -.18, .15, .17) + oval(.06, -.18, .15, .17)], ['#6b4630', box(-.02, -.46, .02, -.32)], ['#4a9a58', oval(.09, -.42, .08, .045)]] },
  melon:    { r: .3, art: [['#3c8f4a', oval(0, -.24, .33, .24)], ['#8fd06a', oval(-.17, -.24, .035, .19) + oval(0, -.24, .04, .23) + oval(.17, -.24, .035, .19)]] },
  barrel:   { r: .36, art: [['#8a5733', 'M-.3 0Q-.4-.4-.3-.8H.3Q.4-.4.3 0z'], ['#5d3a22', box(-.35, -.62, .35, -.54) + box(-.35, -.26, .35, -.18)], ['#a9713f', oval(0, -.8, .3, .09)]] },
  gnome:    { r: .42, art: [['#3a78c2', 'M-.3 0Q-.34-.42 0-.46.34-.42.3 0z'], ['#f2c49b', oval(0, -.5, .18, .14)], ['#ffffff', 'M-.21-.48Q-.16-.1 0-.08.16-.1.21-.48 0-.36-.21-.48z'], ['#d9363e', 'M-.25-.54L.02-.97.25-.54Q0-.62-.25-.54z']] },
  lamp:     { r: .34, art: [['#2b2540', box(-.06, -2, .06, 0) + box(-.2, -.12, .2, 0)], ['#ffe27a', box(-.18, -2.4, .18, -2)], ['#2b2540', 'M-.26-2.4L0-2.65.26-2.4z']] },
  bush:     { r: .52, art: [['#2f6b46', oval(-.2, -.3, .36, .32) + oval(.22, -.28, .34, .3)], ['#4a9a58', oval(0, -.46, .34, .28)]] },
  bench:    { r: .62, art: [['#5d3a22', box(-.6, -.3, -.5, 0) + box(.5, -.3, .6, 0)], ['#a9713f', box(-.68, -.42, .68, -.28) + box(-.68, -.8, .68, -.56)]] },
  scarecrow:{ r: .56, art: [['#8a5733', box(-.05, -1.3, .05, 0) + box(-.6, -1.08, .6, -.98)], ['#b8452f', 'M-.34-1.12H.34L.28-.42H-.28z'], ['#e8c274', oval(0, -1.38, .24, .24)], ['#5d3a22', 'M-.4-1.5H.4L.2-1.62 0-2-.2-1.62z']] },
  tree:     { r: .86, art: [['#6b4630', 'M-.14 0L-.1-1H.1L.16 0z'], ['#2f6b46', 'M0-3.1L.95-.7H-.95z'], ['#4a9a58', 'M0-3.1L.3-2.3Q-.2-1.6-.95-.7z']] },
  car:      { r: 1.0, art: [['#2b2540', oval(-.62, -.16, .24, .2) + oval(.62, -.16, .24, .2)], ['#7a56c2', 'M-1.1-.2V-.6L-.7-.72-.4-1.15H.45L.75-.72 1.1-.6V-.2z'], ['#cbe9ff', 'M-.5-.72L-.3-1.02H0V-.72zM.1-.72V-1.02H.38L.56-.72z']] },
  shed:     { r: 1.4, art: [['#a55b3a', box(-1.2, -1.5, 1.2, 0)], ['#7d3f27', box(-.4, -1.05, .4, 0)], ['#56405f', 'M-1.45-1.4L0-2.5 1.45-1.4z']] },
  house:    { r: 2.0, art: [['#d9b98a', box(-1.7, -2.1, 1.7, 0)], ['#b48f60', box(-1.7, -2.1, -1.1, 0)], ['#c2553f', 'M-2.05-2L-1.2-3.7H1.2L2.05-2z'], ['#7d4a34', box(-.35, -1.15, .35, 0)], ['#ffe27a', box(-1.35, -1.5, -.65, -.85) + box(.65, -1.5, 1.35, -.85)]] },
  chapel:   { r: 2.6, art: [['#a7aec0', box(-2.2, -2.8, 2.2, 0)], ['#33407c', 'M-2.5-2.7L-1.6-4.4H1.6L2.5-2.7z'], ['#c3c9d8', box(-.8, -5.2, .8, 0)], ['#33407c', 'M-1.05-5.1L0-7.4 1.05-5.1z'], ['#ffe27a', 'M-.35-3.2V-3.9a.35.35 0 0 1 .7 0v.7z'], ['#5d3a22', 'M-.4 0V-1.1a.4.4 0 0 1 .8 0V0z']] },
  mansion:  { r: 3.3, art: [['#f4d9b8', box(-2.9, -3.8, 2.9, 0)], ['#e0bd94', box(-2.9, -3.8, -1.9, 0)], ['#3f7f9a', 'M-3.3-3.7L-2.2-5.4H2.2L3.3-3.7z'], ['#f9e6cd', box(1.2, -5.8, 2.6, -3.7)], ['#3f7f9a', 'M.95-5.7L1.9-7.8 2.85-5.7z'], ['#8fd3ee', box(-1.5, -3.1, -.9, -2.2) + box(.9, -3.1, 1.5, -2.2) + box(-1.5, -1.6, -.9, -.7) + box(.9, -1.6, 1.5, -.7) + box(1.65, -5.1, 2.15, -4.4)], ['#8a5733', box(-.5, -1.5, .5, 0)]] },
  // farm
  corn:     { r: .22, h: 1, art: [['#3f8a4a', box(-.04, -.7, .04, 0) + 'M0-.2Q-.25-.3-.2-.55-.02-.45 0-.2zM0-.12Q.25-.25.2-.5.02-.4 0-.12z'], ['#ffd84a', oval(0, -.72, .09, .19)]] },
  hay:      { r: .52, art: [['#d9a441', box(-.52, -.66, .52, 0)], ['#b98530', box(-.52, -.26, .52, -.18) + box(-.52, -.48, .52, -.4)], ['#edc46a', box(-.52, -.66, .52, -.57)]] },
  tractor:  { r: 1.05, h: 2.1, art: [['#c9372c', box(-1, -1, .5, -.35) + box(.1, -1.75, 1, -.3)], ['#cbe9ff', box(.28, -1.6, .84, -1.02)], ['#2b2540', oval(-.68, -.28, .3, .28) + oval(.52, -.46, .48, .46) + box(-.75, -1.6, -.62, -1)], ['#ffd84a', oval(.52, -.46, .2, .2) + oval(-.68, -.28, .12, .11)]] },
  silo:     { r: 1.35, h: 4.2, art: [['#c4cbd6', box(-1, -3, 1, 0)], ['#9aa3b2', box(-1, -3, -.45, 0) + box(-1, -2.1, 1, -2) + box(-1, -1.1, 1, -1)], ['#c2453a', 'M-1.08-2.95a1.08 1 0 0 1 2.16 0z']] },
  windmill: { r: 1.9, h: 5.8, art: [['#e9dcc4', 'M-1.3 0L-.8-3.4H.8L1.3 0z'], ['#8a5733', box(-.35, -1.1, .35, 0) + 'M-.95-3.3L0-4.5.95-3.3z'], ['#fff6e2', 'M-.1-3.5L-2-5.3-1.5-5.7.2-3.7zM.1-3.5L2-5.3 1.5-5.7-.2-3.7zM-.1-3.4L-1.9-1.7-1.4-1.3.2-3.2zM.1-3.4L1.9-1.7 1.4-1.3-.2-3.2z'], ['#5d3a22', oval(0, -3.5, .22, .22)]] },
  barn:     { r: 2.4, h: 4.4, art: [['#b8322b', box(-2, -2.3, 2, 0)], ['#8f241f', box(-2, -2.3, -1.3, 0)], ['#56405f', 'M-2.4-2.2L-1.6-3.6 0-4.3 1.6-3.6 2.4-2.2z'], ['#fff0e2', 'M-.8 0V-1.6H.8V0H.65L0-.68-.65 0zM-.65-.2L-.12-.8-.65-1.4zM.65-.2V-1.4L.12-.8zM-.55-1.45L0-.92.55-1.45z']] },
  // harbor
  shell:    { r: .2, art: [['#ffc2ae', 'M-.24-.06Q-.24-.4 0-.42.24-.4.24-.06L.08 0H-.08z'], ['#f08a78', box(-.02, -.38, .02, -.04) + 'M-.16-.3L-.08-.05H-.05L-.12-.33zM.16-.3L.08-.05H.05L.12-.33z']] },
  buoy:     { r: .34, h: 1.4, art: [['#e8453c', 'M-.34-.06L-.16-.8H.16L.34-.06z'], ['#fff6e2', 'M-.28-.3L-.22-.54H.22L.28-.3z'], ['#ffe27a', oval(0, -.95, .13, .14)]] },
  crate:    { r: .4, art: [['#b98548', box(-.4, -.72, .4, 0)], ['#8a5c2e', box(-.4, -.72, .4, -.62) + box(-.4, -.1, .4, 0) + 'M-.4-.1L.3-.62H.4L-.3-.1z']] },
  parasol:  { r: .6, h: 1.9, art: [['#fff6e2', box(-.04, -1.5, .04, 0)], ['#ff6f61', 'M-.8-1.1Q-.7-1.75 0-1.8.7-1.75.8-1.1z'], ['#fff6e2', 'M-.4-1.1Q-.35-1.65 0-1.8-.05-1.5 0-1.1zM.4-1.1H.8Q.7-1.7 0-1.8.35-1.6.4-1.1z']] },
  palm:     { r: .82, h: 3.2, art: [['#9a6b3f', 'M-.12 0Q.1-1.3 0-2.4H.2Q.3-1.2.14 0z'], ['#2f9a5f', 'M.1-2.4Q-.7-3-1.05-2.1-.5-2.5.1-2.4zM.1-2.4Q.9-3 1.2-2.1.7-2.5.1-2.4zM.1-2.4Q-.4-3.2-.8-3 .1-2.9.1-2.4zM.1-2.4Q.6-3.2 1-3 .2-2.9.1-2.4z'], ['#6b4630', oval(-.02, -2.32, .1, .1) + oval(.22, -2.3, .1, .1)]] },
  boat:     { r: 1.3, h: 3, art: [['#a8542f', 'M-1.4-.7H1.4Q1.2 0 .7 0H-.8Q-1.2 0-1.4-.7z'], ['#fff6e2', box(-1.4, -.78, 1.4, -.62)], ['#5d3a22', box(-.06, -2.8, .06, -.7)], ['#ffffff', 'M.12-2.75Q1.2-1.7 1.1-.95H.12z'], ['#ff8f6b', 'M-.12-2.3Q-.95-1.5-.9-.95H-.12z']] },
  hut:      { r: 1.75, h: 3.3, art: [['#d8b27a', box(-1.4, -1.8, 1.4, 0)], ['#7d4a34', box(-.35, -1.2, .35, 0)], ['#4a7fa8', 'M-1.8-1.7L-.9-3.1H.9L1.8-1.7z'], ['#fff6e2', box(-1.1, -1.35, -.6, -.8) + box(.6, -1.35, 1.1, -.8)]] },
  light:    { r: 2.1, h: 7.6, art: [['#fff6e2', 'M-1.2 0L-.75-5.4H.75L1.2 0z'], ['#e8453c', 'M-1.1-1.2L-1-2.5H1L1.1-1.2zM-.9-3.6L-.82-4.7H.82L.9-3.6z'], ['#ffe27a', box(-.55, -6.4, .55, -5.4)], ['#33407c', box(-.95, -5.5, .95, -5.3) + 'M-.75-6.3L0-7.4.75-6.3z']] },
  ship:     { r: 3.2, h: 7.4, art: [['#6b3f2a', 'M-3.3-2.2L-2.4-1.9H2.2L3.3-2.7Q3 0 2 0H-1.9Q-3 0-3.3-2.2z'], ['#ffd84a', 'M-2.9-1.5H2.8V-1.3H-2.8z'], ['#4b2c1d', box(-.12, -7.1, .12, -2) + box(-1.9, -5.6, -1.7, -2)], ['#f3ecd8', 'M-1.2-6.4H1.5Q1.9-4.7 1.4-2.9H-1.1Q-.7-4.7-1.2-6.4zM-2.7-5.2H-1Q-.7-4-1.05-2.8H-2.6Q-2.3-4-2.7-5.2z'], ['#23122f', oval(.2, -4.8, .42, .4) + box(0, -4.5, .4, -4.1) + 'M.12-7.2H1.3L1-6.9 1.3-6.6H.12z'], ['#f3ecd8', oval(.04, -4.85, .1, .1) + oval(.36, -4.85, .1, .1)]] },
  // fair
  balloon:  { r: .22, h: 1.2, art: [['#fff0f6', box(-.015, -.6, .015, 0)], ['#ff4f7b', oval(0, -.82, .22, .27)], ['#ff9db5', oval(-.07, -.9, .06, .08)]] },
  popcorn:  { r: .28, art: [['#fff6e2', oval(-.13, -.62, .12, .11) + oval(.03, -.7, .13, .12) + oval(.16, -.6, .1, .1)], ['#fff6e2', 'M-.26-.58H.26L.18 0H-.18z'], ['#e8453c', 'M-.26-.58H-.13L-.09 0H-.18zM-.05-.58H.06L.04 0H-.04zM.14-.58H.26L.18 0H.1z']] },
  drum:     { r: .42, art: [['#3c8fe0', box(-.4, -.66, .4, -.06)], ['#ffd84a', box(-.44, -.72, .44, -.6) + box(-.44, -.12, .44, 0) + 'M-.4-.12L-.2-.6H-.13L-.33-.12zM.4-.12L.2-.6H.13L.33-.12zM0-.12L.1-.6H-.1z'], ['#fff6e2', oval(0, -.72, .42, .1)]] },
  bumper:   { r: .85, h: 1.5, art: [['#2b2540', 'M-.95-.4H.95V-.1Q.95 0 .8 0H-.8Q-.95 0-.95-.1z'], ['#ff9a3d', 'M-.8-.4Q-.8-.95-.3-1L-.1-.7H.35L.5-1.05Q.85-.9.8-.4z'], ['#cfd4e2', box(.62, -1.5, .68, -.9)], ['#ffe27a', oval(-.55, -.6, .13, .12)]] },
  stall:    { r: 1.2, h: 2.4, art: [['#8a5733', box(-1, -.9, 1, 0)], ['#5b3a6b', box(-1, -1.6, 1, -.9)], ['#fff6e2', 'M-1.25-1.5L-1-2.3H1L1.25-1.5z'], ['#ff4f7b', 'M-1.25-1.5L-1-2.3H-.6L-.75-1.5zM-.25-1.5L-.2-2.3H.2L.25-1.5zM.75-1.5L.6-2.3H1L1.25-1.5z'], ['#ffd84a', oval(-.5, -1.05, .16, .16) + oval(0, -1.05, .16, .16) + oval(.5, -1.05, .16, .16)]] },
  tent:     { r: 2.2, h: 5.2, art: [['#fff6e2', 'M-2-1.8H2V0H-2zM-2.4-1.7L0-4.5 2.4-1.7z'], ['#e8453c', 'M-2-1.8H-1.2V0H-2zM-.4-1.8H.4V0H-.4zM1.2-1.8H2V0H1.2zM-2.4-1.7L0-4.5-1.2-1.7zM-.4-1.7L0-4.5.4-1.7zM1.2-1.7L0-4.5 2.4-1.7z'], ['#23122f', 'M-.4 0L0-1.6.4 0z'], ['#ffd84a', 'M0-5.1L.8-4.85 0-4.6z' + box(-.05, -5.1, .05, -4.4)]] },
  carousel: { r: 2.6, h: 4.9, art: [['#8058a0', 'M-2.5-.5H2.5V-.15Q2.5 0 2.3 0H-2.3Q-2.5 0-2.5-.15z'], ['#ffd84a', box(-1.9, -3, -1.8, -.5) + box(-.7, -3, -.6, -.5) + box(.6, -3, .7, -.5) + box(1.8, -3, 1.9, -.5)], ['#fff6e2', 'M-2.2-1.3Q-1.9-1.9-1.5-1.5L-1.3-1.05H-2zM-1-1.1Q-.7-1.7-.3-1.3L-.1-.85H-.8zM.3-1.3Q.6-1.9 1-1.5L1.2-1.05H.5zM1.5-1.1Q1.8-1.7 2.2-1.3L2.4-.85H1.7z'], ['#3fb6a8', 'M-2.7-2.9L0-4.6 2.7-2.9z'], ['#ff8fb8', 'M-1.6-2.9L0-4.6-.5-2.9zM.5-2.9L0-4.6 1.6-2.9z'], ['#fff6e2', box(-2.7, -3, 2.7, -2.7)]] },
  wheel:    { r: 3.2, h: 8.4, art: [['#5b3a6b', 'M-1.9 0L-.15-4.2H.15L1.9 0H1.5L0-3.5-1.5 0z'], ['#fff6e2', oval(0, -4.7, 3.3, 3.3) + 'M-3 -4.7a3 3 0 1 1 6 0a3 3 0 1 1-6 0z'], ['#cfd4e2', box(-3, -4.78, 3, -4.62) + box(-.08, -7.7, .08, -1.7) + 'M-2.17-6.98L2.06-2.51 2.17-2.62-2.06-6.89zM2.17-6.98L-2.06-2.51-2.17-2.62 2.06-6.89z'], ['#ff4f7b', oval(0, -7.9, .42, .4) + oval(3.05, -4.7, .42, .4) + oval(-3.05, -4.7, .42, .4)], ['#ffd84a', oval(2.2, -6.9, .42, .4) + oval(-2.2, -6.9, .42, .4) + oval(0, -4.7, .4, .4)], ['#3fb6a8', oval(2.2, -2.5, .42, .4) + oval(-2.2, -2.5, .42, .4) + oval(0, -1.5, .42, .4)]] },
  // snow
  snowball: { r: .2, art: [['#ffffff', oval(0, -.18, .2, .18)], ['#c4d9e8', oval(.06, -.12, .1, .07)]] },
  gift:     { r: .3, art: [['#e03b4f', box(-.28, -.5, .28, 0)], ['#ffd84a', box(-.06, -.5, .06, 0) + box(-.32, -.56, .32, -.44) + oval(-.12, -.63, .11, .08) + oval(.12, -.63, .11, .08)]] },
  snowman:  { r: .5, h: 1.8, art: [['#ffffff', oval(0, -.4, .46, .42) + oval(0, -1.05, .32, .3)], ['#23122f', oval(-.1, -1.12, .04, .05) + oval(.1, -1.12, .04, .05) + box(-.28, -1.36, .28, -1.28) + box(-.18, -1.7, .18, -1.3)], ['#ff8c1a', 'M0-1.05L.3-1 0-.95z'], ['#e03b4f', box(-.3, -.86, .3, -.74) + box(.1, -.8, .22, -.45)]] },
  sled:     { r: .62, art: [['#b8452f', box(-.6, -.42, .6, -.28)], ['#8a5733', 'M-.7-.1H.6Q.85-.15.8-.5H.7Q.72-.22.56-.2H-.7zM-.4-.3H-.3V-.15H-.4zM.3-.3H.4V-.15H.3z']] },
  pine:     { r: .86, h: 3.4, art: [['#6b4630', box(-.12, -.7, .14, 0)], ['#2c6a5a', 'M0-3.1L.95-.6H-.95z'], ['#ffffff', 'M0-3.1L.4-2.05Q.15-2.25 0-2 -.15-2.25-.4-2.05zM-.63-1.45L-.2-1.3.1-1.5.35-1.25.63-1.45.75-1.1.3-.95 0-1.15-.4-.9-.76-1.1z']] },
  cabin:    { r: 1.9, h: 3.8, art: [['#9a5f3a', box(-1.6, -1.9, 1.6, 0)], ['#7a4528', box(-1.6, -1.5, 1.6, -1.42) + box(-1.6, -1, 1.6, -.92) + box(-1.6, -.5, 1.6, -.42) + box(-.35, -1.15, .35, 0)], ['#ffffff', 'M-2-1.75L-1.05-3.2H1.05L2-1.75z' + box(.7, -3.7, 1.2, -2.9)], ['#ffe27a', box(-1.25, -1.4, -.65, -.8) + box(.65, -1.4, 1.25, -.8)]] },
  lodge:    { r: 2.6, h: 5.2, art: [['#7a4a5e', box(-2.3, -2.5, 2.3, 0)], ['#5f3749', box(-2.3, -2.5, -1.5, 0)], ['#ffffff', 'M-2.7-2.3L-1.3-3.9H-.8L0-4.9.8-3.9H1.3L2.7-2.3z'], ['#ffe27a', box(-1.8, -1.9, -1.2, -1.1) + box(1.2, -1.9, 1.8, -1.1) + box(-.8, -1.9, -.3, -1.2) + box(.3, -1.9, .8, -1.2) + oval(0, -3.2, .35, .35)], ['#8a5733', box(-.45, -1, .45, 0)]] },
  icefort:  { r: 3.3, h: 7.4, art: [['#a9d8ee', box(-2.7, -3.3, 2.7, 0) + box(-3.1, -4.6, -1.9, 0) + box(1.9, -4.6, 3.1, 0) + box(-.9, -5.3, .9, 0)], ['#83bcd9', box(-3.1, -4.6, -2.7, 0) + box(1.9, -4.6, 2.25, 0) + box(-.9, -5.3, -.5, 0)], ['#ffffff', 'M-3.3-4.5L-2.5-6.2-1.7-4.5zM1.7-4.5L2.5-6.2 3.3-4.5zM-1.1-5.2L0-7.3 1.1-5.2z' + box(-1.9, -3.5, -.9, -3.15) + box(.9, -3.5, 1.9, -3.15)], ['#33407c', 'M-.5 0V-1.3a.5.5 0 0 1 1 0V0z' + box(-2.65, -3.6, -2.35, -2.9) + box(2.35, -3.6, 2.65, -2.9) + box(-.18, -4.3, .18, -3.4)]] },
  // city
  cone:     { r: .2, art: [['#ff7a2f', 'M-.18-.06L-.05-.6H.05L.18-.06z' + box(-.24, -.08, .24, 0)], ['#ffffff', 'M-.13-.26L-.09-.42H.09L.13-.26z']] },
  hydrant:  { r: .27, art: [['#e03b3b', box(-.16, -.6, .16, 0) + oval(0, -.62, .17, .13) + box(-.28, -.46, .28, -.3)], ['#ffd1c9', box(-.22, -.08, .22, 0) + oval(0, -.38, .07, .07)]] },
  bin:      { r: .34, art: [['#4d6b5e', 'M-.3-.75H.3L.24 0H-.24z'], ['#36504a', box(-.36, -.85, .36, -.72) + box(-.12, -.65, -.07, -.1) + box(.07, -.65, .12, -.1)]] },
  postbox:  { r: .38, h: 1.3, art: [['#2f62b8', 'M-.32 0V-.8a.32.3 0 0 1 .64 0V0z'], ['#1c3f80', box(-.2, -.82, .2, -.74)], ['#ffffff', box(-.18, -.6, .18, -.36)]] },
  bike:     { r: .56, art: [['#23122f', oval(-.36, -.26, .26, .26) + oval(.36, -.26, .26, .26)], ['#d8d3e2', oval(-.36, -.26, .18, .18) + oval(.36, -.26, .18, .18)], ['#e0315a', 'M-.4-.22L-.16-.72H.26L.4-.22H.32L.2-.6-.02-.2H-.1L-.14-.55-.32-.22z' + box(-.26, -.82, -.02, -.74) + box(.18, -.88, .42, -.82)]] },
  taxi:     { r: 1.0, art: [['#2b2540', oval(-.62, -.16, .24, .2) + oval(.62, -.16, .24, .2)], ['#ffc52e', 'M-1.1-.2V-.6L-.7-.72-.4-1.15H.45L.75-.72 1.1-.6V-.2z'], ['#cbe9ff', 'M-.5-.72L-.3-1.02H0V-.72zM.1-.72V-1.02H.38L.56-.72z'], ['#23122f', box(-.2, -1.32, .25, -1.15) + box(-.9, -.46, -.7, -.36) + box(-.5, -.46, -.3, -.36) + box(-.1, -.46, .1, -.36) + box(.3, -.46, .5, -.36) + box(.7, -.46, .9, -.36)]] },
  bus:      { r: 1.6, h: 2.5, art: [['#2b2540', oval(-1, -.22, .32, .24) + oval(1, -.22, .32, .24)], ['#d9423a', 'M-1.75-.25V-2Q-1.75-2.3-1.45-2.3H1.45Q1.75-2.3 1.75-2V-.25z'], ['#cbe9ff', box(-1.5, -2, -.9, -1.3) + box(-.75, -2, -.15, -1.3) + box(0, -2, .6, -1.3) + box(.75, -2, 1.5, -1.3)], ['#ffffff', box(-1.75, -1, 1.75, -.86)]] },
  shop:     { r: 2.0, h: 3.6, art: [['#c98a6b', box(-1.7, -3.2, 1.7, 0)], ['#a56b50', box(-1.7, -3.2, -1.2, 0) + box(-1.85, -3.4, 1.85, -3.15)], ['#cbe9ff', box(-1.3, -1.3, -.2, -.3) + box(-1.1, -2.8, -.5, -2.2) + box(.5, -2.8, 1.1, -2.2)], ['#5d3a22', box(.3, -1.3, 1, 0)], ['#3fb6a8', 'M-1.6-1.9H1.4L1.6-1.4H-1.8z']] },
  office:   { r: 2.6, h: 6.6, art: [['#7f93b8', box(-2.2, -6, 2.2, 0)], ['#64779c', box(-2.2, -6, -1.5, 0) + box(-2.4, -6.3, 2.4, -5.9)], ['#ffe9a3', [0, 1, 2, 3].map(y => [0, 1, 2, 3].map(x => (x + y) % 3 ? box(-1.75 + x * .95, -5.5 + y * 1.1, -1.15 + x * .95, -4.85 + y * 1.1) : '').join('')).join('')], ['#4b5d80', [0, 1, 2, 3].map(y => [0, 1, 2, 3].map(x => (x + y) % 3 ? '' : box(-1.75 + x * .95, -5.5 + y * 1.1, -1.15 + x * .95, -4.85 + y * 1.1)).join('')).join('') + box(-.45, -1, .45, 0)]] },
  tower:    { r: 3.3, h: 10.4, art: [['#4d5f8f', box(-2.6, -6.5, 2.6, 0) + box(-1.7, -9, 1.7, -6.5)], ['#3c4c78', box(-2.6, -6.5, -1.7, 0) + box(-1.7, -9, -1.1, -6.5)], ['#c9d2ea', box(-2.8, -6.7, 2.8, -6.4) + box(-.07, -10.3, .07, -9)], ['#ffe9a3', [0, 1, 2, 3, 4].map(y => [0, 1, 2, 3].map(x => (x * 2 + y) % 3 ? box(-1.9 + x * 1.05, -6 + y * 1.1, -1.25 + x * 1.05, -5.35 + y * 1.1) : '').join('')).join('') + box(-.8, -8.5, -.2, -7.9) + box(.3, -8.5, .9, -7.9) + box(.3, -7.5, .9, -6.9)], ['#23122f', box(-.6, -.95, .6, 0)], ['#ff5b5b', oval(0, -10.25, .14, .14)]] },
  // critters: these run away
  rabbit:   { r: .3, runs: 1, h: 1.1, art: [['#b98a5e', oval(-.05, -.22, .25, .21) + oval(.17, -.5, .15, .14) + oval(.1, -.8, .055, .22) + oval(.24, -.8, .055, .22)], ['#ffffff', oval(-.3, -.24, .08, .08)], ['#ffb9c6', oval(.1, -.8, .025, .15) + oval(.24, -.8, .025, .15)], ['#23122f', oval(.22, -.53, .03, .035)]] },
  chicken:  { r: .28, runs: 1, art: [['#ff9a3d', box(-.1, -.14, -.05, 0) + box(.05, -.14, .1, 0) + 'M.26-.56L.4-.5.26-.45z'], ['#ffffff', oval(-.02, -.3, .26, .19) + oval(.17, -.52, .13, .14) + 'M-.24-.3L-.38-.55-.14-.42z'], ['#e03b4f', oval(.15, -.68, .05, .06) + oval(.21, -.66, .05, .05)], ['#23122f', oval(.2, -.54, .03, .03)]] },
  crab:     { r: .3, runs: 1, art: [['#e8543c', oval(0, -.22, .26, .17) + oval(-.34, -.42, .12, .11) + oval(.34, -.42, .12, .11) + 'M-.2-.2L-.36-.4-.3-.42-.12-.26zM.2-.2L.36-.4.3-.42.12-.26zM-.2-.1L-.34 0H-.28L-.1-.08zM.2-.1L.34 0H.28L.1-.08z'], ['#ffffff', oval(-.09, -.42, .07, .07) + oval(.09, -.42, .07, .07)], ['#23122f', oval(-.09, -.42, .035, .035) + oval(.09, -.42, .035, .035)]] },
  mouse:    { r: .24, runs: 1, art: [['#ffb3c8', 'M-.24-.1Q-.5-.05-.42-.3L-.38-.3Q-.42-.12-.24-.16z' + oval(.08, -.36, .1, .1)], ['#a8a2b8', oval(-.02, -.15, .26, .16) + oval(.18, -.2, .13, .11)], ['#23122f', oval(.22, -.23, .025, .025) + oval(.31, -.18, .025, .025)]] },
  penguin:  { r: .28, runs: 1, h: 1, art: [['#ff9a3d', oval(-.1, -.03, .1, .04) + oval(.1, -.03, .1, .04)], ['#2f3a55', oval(0, -.36, .24, .34)], ['#ffffff', oval(.03, -.32, .16, .25)], ['#ff9a3d', 'M.06-.52L.26-.47.06-.42z'], ['#23122f', oval(.02, -.56, .03, .03) + oval(.13, -.56, .03, .03)]] },
  cat:      { r: .3, runs: 1, art: [['#3a3347', 'M-.3-.02V-.34Q-.3-.44-.15-.44H.12V-.02H.04V-.16H-.2V-.02zM-.28-.36Q-.52-.5-.4-.72L-.34-.7Q-.42-.52-.24-.44z' + oval(.18, -.48, .16, .14) + 'M.04-.54L.05-.74.17-.6zM.32-.54L.31-.74.19-.6z'], ['#b4e04a', oval(.13, -.49, .03, .04) + oval(.25, -.49, .03, .04)]] }
};
Object.entries({ lamp: 2.8, tree: 3.2, scarecrow: 2.1, shed: 2.6, house: 3.8, chapel: 7.5, mansion: 7.9 }).forEach(([k, h]) => { THINGS[k].h = h; });
const KIND = Object.keys(THINGS), SIZE = KIND.map(k => THINGS[k].r), MASS = KIND.map(k => THINGS[k].r ** 2 * (THINGS[k].runs ? 4 : 1)), RUNS = KIND.map(k => !!THINGS[k].runs), id = k => KIND.indexOf(k);
const BLOCK = 9, START = .62, FULL = 4.6;
/* The six towns. Each block is [ground color, what's on it]; along = what lies on the roads, runs = who lives there. */
const TOWNS = [
  { name: 'Maple Town', road: 3.4, tar: '#a09a8f', line: '#cbc5b6', curb: '#d6cfbf', edge: '#4f8a45', runs: 'rabbit', along: ['apple', 'apple', 'flower', 'melon', 'barrel', 'car'], blocks: [
    ['#6f8f6a', { chapel: 1, gnome: 13, flower: 7, apple: 6, tree: 2, lamp: 1 }], ['#86a55f', { house: 2, tree: 2, melon: 7, bush: 4, flower: 6, barrel: 2 }], ['#79a55a', { tree: 5, bench: 4, bush: 6, flower: 12, lamp: 2, gnome: 1 }], ['#b59a5c', { shed: 2, scarecrow: 4, melon: 14, barrel: 5, bush: 2 }], ['#7fa364', { mansion: 1, tree: 2, bush: 4, lamp: 2, flower: 7, gnome: 2 }]] },
  { name: 'Sunny Acres', road: 2.8, tar: '#b08a5e', line: '#c9a679', curb: '#9c7649', edge: '#4f6b35', runs: 'chicken', along: ['corn', 'corn', 'hay', 'melon', 'barrel', 'tractor'], blocks: [
    ['#9aa84a', { corn: 26, scarecrow: 3, hay: 2 }], ['#87a552', { barn: 1, hay: 6, barrel: 4, corn: 8, tractor: 1 }], ['#a99a50', { melon: 16, scarecrow: 2, hay: 4, shed: 1 }], ['#7f9c55', { windmill: 1, tree: 3, flower: 10, bush: 4, corn: 6 }], ['#93a05a', { silo: 2, tractor: 1, hay: 7, corn: 9, barrel: 3 }]] },
  { name: 'Shipwreck Bay', road: 3.2, tar: '#e0c68f', line: '#cdb077', curb: '#f0dcae', edge: '#2f7f97', runs: 'crab', along: ['shell', 'shell', 'crate', 'buoy', 'parasol'], blocks: [
    ['#ecd6a0', { parasol: 7, shell: 12, palm: 3, crate: 2 }], ['#c9a877', { hut: 2, crate: 7, barrel: 4, shell: 6, buoy: 3 }], ['#4fa3b5', { boat: 3, buoy: 10, shell: 7, crate: 3 }], ['#d9c48e', { light: 1, palm: 3, shell: 9, bush: 3, crate: 3 }], ['#45909f', { ship: 1, buoy: 7, crate: 5, shell: 6 }]] },
  { name: 'Fun Fair', road: 3.4, tar: '#7e6aa0', line: '#ffd84a', curb: '#a995c9', edge: '#2a1b45', runs: 'mouse', along: ['popcorn', 'popcorn', 'balloon', 'drum', 'bumper'], blocks: [
    ['#5f8f86', { tent: 1, balloon: 10, popcorn: 7, drum: 4, bench: 2 }], ['#6c84ad', { bumper: 6, balloon: 8, drum: 3, popcorn: 5 }], ['#8a7bb5', { stall: 4, popcorn: 12, balloon: 7, bench: 2, lamp: 1 }], ['#66987a', { carousel: 1, balloon: 9, popcorn: 6, drum: 3, lamp: 2 }], ['#5b7f9e', { wheel: 1, popcorn: 8, balloon: 7, bench: 2, drum: 2 }]] },
  { name: 'Shiverville', road: 3, tar: '#9fb3c6', line: '#c6d6e3', curb: '#e8f1f7', edge: '#4d6a8a', runs: 'penguin', along: ['snowball', 'snowball', 'gift', 'sled', 'snowman'], blocks: [
    ['#cfdfea', { snowman: 6, snowball: 13, pine: 3, lamp: 1 }], ['#bfd4e2', { cabin: 2, gift: 8, pine: 2, sled: 2, snowball: 6 }], ['#b3cfc9', { pine: 8, snowball: 10, gift: 4, sled: 2 }], ['#c7d8e6', { lodge: 1, gift: 8, snowman: 3, sled: 2, snowball: 6 }], ['#bcd2e8', { icefort: 1, snowball: 9, snowman: 3, gift: 4 }]] },
  { name: 'Midnight City', road: 4, tar: '#565a72', line: '#d8c25a', curb: '#8f93a8', edge: '#1d1f33', runs: 'cat', along: ['cone', 'cone', 'taxi', 'hydrant', 'bin', 'bus'], blocks: [
    ['#79809a', { shop: 2, bin: 6, hydrant: 5, postbox: 3, cone: 6, bike: 2 }], ['#6f8f7c', { tree: 5, bench: 4, cone: 8, bin: 4, flower: 8, bike: 3 }], ['#868ba3', { office: 1, taxi: 1, postbox: 4, hydrant: 6, cone: 8, bike: 2 }], ['#70768f', { tower: 1, hydrant: 6, bin: 5, cone: 8, lamp: 2 }], ['#7d8298', { bus: 2, taxi: 2, cone: 12, bike: 4, bin: 4 }]] }
];
const townName = c => TOWNS[c % 6].name + (c > 5 ? ' ' + (Math.floor(c / 6) + 1) : '');
/* Goals: big = be the biggest at the end, order = swallow a list, sweep = swallow a share of the town, hunt = swallow every rival, boss = swallow the Crater. */
/** The Tour: endless towns made by the game. Every ten stages is a new place, and its last stage has the Crater. */
function tour(num) {
  const land = Math.floor((num - 1) / 10), k = (num - 1) % 10, t = Math.min(1.2, (num - 1) / 70), mix = (a, b) => +(a + (b - a) * t).toFixed(2);
  const goal = num === 1 ? 'sweep' : num === 2 ? 'order' : num === 3 ? 'big' : k === 9 ? 'boss' : ['big', 'order', 'big', 'sweep', 'hunt', 'big', 'order', 'big', 'hunt'][(k + land * 2) % 9];
  const rivals = num < 3 ? 0 : goal === 'boss' ? 1 : goal === 'sweep' ? 0 : goal === 'order' ? (land > 1 ? 2 : 1) : goal === 'hunt' ? Math.min(3, 1 + Math.floor((land + 1) / 2)) : Math.min(4, 1 + Math.floor((num + 5) / 14));
  const n = num < 3 ? 2 : goal === 'sweep' || goal === 'boss' ? 3 : rivals > 3 ? 5 : rivals > 1 ? 4 : 3;
  return { goal, rivals, n, pace: mix(.56, .82), gain: mix(.7, .8), wait: mix(1.1, .6), hunt: num < 6 ? 0 : mix(2, 6), time: { sweep: 55 + n * 12, order: 75, hunt: 110, boss: 110, big: 50 + n * 7 }[goal], skill: mix(0, .5), jars: num > 3, lunge: num > 4, land: land % 6 };
}
const NEWS = { 1: 'Swallow anything smaller than you to grow. Drag on the town to steer.', 2: 'New goal: an order. Swallow everything on the list. The arrow points to the next one.', 3: 'A rival! Be the bigger hole when time runs out.', 4: 'New: jars. Swallow one for a burst of power.', 5: 'New: lunge. Tap Lunge for a sudden dash.', 6: 'Rivals now hunt smaller holes. Keep away from any with a red ring.', 10: 'Boss! The Crater is huge. Outgrow it, then swallow it.',
  11: 'New town, new food. Chickens run, but each is worth a lot.' };
const JARS = [['Magnet', '#ff5b7f', 6], ['Mega', '#ffb52e', 7], ['Zoom', '#5fd0ff', 6], ['Chill', '#dff3ff', 4], ['Lid', '#b48cff', 8]]; // name, color, seconds
const dist = (x, y) => Math.sqrt(x * x + y * y); // not Math.hypot, which can round differently from one browser to the next
const steep = d => d * Math.sqrt(d);

/** Lay out a town. */
function build(r, L, town) {
  const n = L.n, T = TOWNS[town], step = BLOCK + T.road, W = +(n * step + T.road).toFixed(2), things = [], blocks = [];
  const add = (k, x, y, gap = .92) => { const R = THINGS[k].r; if (things.some(t => dist(t[1] - x, t[2] - y) < (SIZE[t[0]] + R) * gap + .06)) return false; things.push([id(k), +x.toFixed(2), +y.toFixed(2)]); return true; };
  const plan = []; while (plan.length < n * n) plan.push(...shuffle(r, range(5)));
  if (n === 2) plan[plan.slice(0, 4).includes(4) ? plan.indexOf(4) : 3] = 1; // small towns skip the giant
  for (let b = 0; b < n * n; b++) {
    const X = T.road + b % n * step, Y = T.road + Math.floor(b / n) * step; blocks.push(plan[b]);
    for (const [k, count] of Object.entries(T.blocks[plan[b]][1]).sort((a, b) => THINGS[b[0]].r - THINGS[a[0]].r)) for (let i = 0; i < count; i++) for (let t = 0; t < 25; t++) { const R = THINGS[k].r; if (add(k, X + R + r() * (BLOCK - 2 * R), Y + R + r() * (BLOCK - 2 * R))) break; }
  }
  const seats = []; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) seats.push([+(x * step + T.road / 2).toFixed(2), +(y * step + T.road / 2).toFixed(2)]);
  const spots = [pick(r, seats)]; while (spots.length <= L.rivals) spots.push(seats.reduce((a, b) => { const d = q => Math.min(...spots.map(o => dist(o[0] - q[0], o[1] - q[1]))); return d(b) > d(a) + r() * 4 - 2 ? b : a; }));
  for (let i = 0; i < n * n * 7; i++) { // along the roads
    const line = int(r, n + 1) * step + .5 + r() * (T.road - 1), a = r() * W, x = i % 2 ? line : a, y = i % 2 ? a : line, k = pick(r, T.along);
    if (spots.every(q => dist(q[0] - x, q[1] - y) > 2) && x > 1.2 && y > 1.2 && x < W - 1.2 && y < W - 1.2) add(k, x, y);
  }
  for (let i = 0; i < n * n; i++) { const x = 1.5 + r() * (W - 3), y = 1.5 + r() * (W - 3); if (spots.every(q => dist(q[0] - x, q[1] - y) > 4)) add(T.runs, x, y, .5); }
  const total = things.reduce((a, t) => a + MASS[t[0]], 0);
  return { W, n, town, step, things, blocks, spots, seats, grow: +(FULL * FULL / (total * [0, 0, .72, .72, .6, .48][n])).toFixed(5) };
}
/* State: gone = which things are swallowed, run = where each critter is and heading [x, y, dx, dy, next turn], holes = every hole (you first): x, y, m = what it has swallowed, out, think = seconds to its next decision,
   tx, ty = where it's going, dash = lunging until, cool = when it can lunge again; fx = when each jar's power ends, jar = jars in town [kind, x, y], n = things you swallowed, got = your order so far, kit = your upgrades. */
const KIT = [['Big start', 'Begin 5% bigger', 5], ['Loose dirt', 'Move 3% faster', 5], ['Wide jaw', 'Swallow things 2% bigger', 5], ['Late night', '2 more seconds on the clock', 5], ['Fresh jars', 'Jar powers last 12% longer', 5], ['Spring legs', 'Lunge comes back 10% sooner', 3]];
const start = (p, R) => {
  const kit = KIT.map((_, i) => p.stage && R && R.kit && R.kit[i] || 0), m = START * START * ((1 + .05 * kit[0]) * (1 + .05 * kit[0]) - 1) / p.grow;
  return { t: 0, k: 0, gone: p.things.map(() => 0), run: Object.fromEntries(p.things.map((t, j) => [t, j]).filter(e => RUNS[e[0][0]]).map(([t, j]) => [j, [t[1], t[2], 0, 0, 0]])), kit, n: 0, got: (p.list || []).map(() => 0), fx: JARS.map(() => 0), jar: [], next: 5, fell: 0,
    holes: p.spots.map(([x, y], i) => ({ x, y, m: i ? p.who[i] === 5 ? p.boss : 0 : m, out: 0, think: 0, tx: x, ty: y, dash: 0, cool: 0, safe: 0, back: 0 })) };
};
const radius = (p, h) => Math.sqrt(START * START + h.m * p.grow);
/** How wide a hole gapes right now, jars included. */
const gape = (p, s, i) => radius(p, s.holes[i]) * (!i && s.fx[1] > s.t ? 1.4 : 1);
const speed = R => 4.1 + R * .75, limit = (p, s) => p.time + 2 * s.kit[3], REST = 5;
const lungeReady = (p, s, i = 0) => (i || p.lunge) && !s.holes[i].out && s.holes[i].cool <= s.t;
function lunge(p, s, i = 0) { if (!lungeReady(p, s, i)) return false; const h = s.holes[i]; h.dash = s.t + .4; h.cool = s.t + (i ? 8 : REST * (1 - .1 * s.kit[5])); return true; }
const place = (p, s, j) => s.run[j] || [p.things[j][1], p.things[j][2]];
const wanted = (p, s, k) => !!p.list && p.list.some((e, q) => e[0] === k && s.got[q] < e[1]);

/** Where should this hole go next? st = { see, err, hunt, near, flee, wait }; you and the rivals share this, only the numbers differ. */
function decide(p, s, i, st, r) {
  const H = s.holes, h = H[i], R = H.map((_, j) => gape(p, s, j)), me = R[i], bite = me * .9;
  let scare = null, d0 = 1e9; H.forEach((o, j) => { if (j === i || o.out || R[j] <= me * 1.1 || !i && s.fx[4] > s.t) return; const d = dist(o.x - h.x, o.y - h.y); if (d < R[j] * 1.6 + me * .4 + st.flee && d < d0) { d0 = d; scare = o; } });
  if (scare) { // run, bending toward the middle when the edge is near
    let ux = (h.x - scare.x) / (d0 || 1), uy = (h.y - scare.y) / (d0 || 1); const mx = p.W / 2 - h.x, my = p.W / 2 - h.y, e = Math.min(h.x, h.y, p.W - h.x, p.W - h.y); if (e < 3) { const q = dist(mx, my) || 1; ux += mx / q * (1.2 - e * .3); uy += my / q * (1.2 - e * .3); }
    return { x: h.x + ux * 8, y: h.y + uy * 8, run: d0 < R[H.indexOf(scare)] + me + 1.2 };
  }
  let best = 0, to = null; const you = H[0], err = () => st.err ? 1 - st.err + r() * st.err * 2 : 1, sweep = !i && p.goal === 'sweep';
  p.things.forEach((t, j) => {
    if (s.gone[j] || SIZE[t[0]] > bite) return; const q = s.run[j], x = (q ? q[0] : t[1]) - h.x, y = (q ? q[1] : t[2]) - h.y, d = dist(x, y); if (d > st.see + me) return;
    let v = (sweep ? .25 + MASS[t[0]] * .4 : MASS[t[0]]) / steep(1.2 + d) * err(); if (!i && p.list && wanted(p, s, t[0])) v = (v + .6 / steep(1.2 + d)) * 8; if (st.near > 1 && dist(x + h.x - you.x, y + h.y - you.y) < 6 + R[0]) v *= st.near;
    if (v > best) { best = v; to = [x + h.x, y + h.y, 0]; }
  });
  if (!i) for (const [, x, y] of s.jar) { const d = dist(x - h.x, y - h.y); if (d < st.see + me) { const v = (.35 + me * me * .35) / steep(1.2 + d) * err(); if (v > best) { best = v; to = [x, y, 0]; } } }
  if (st.hunt) H.forEach((o, j) => {
    if (j === i || o.out || o.safe > s.t || me < R[j] * 1.18 || !j && s.fx[4] > s.t) return; const d = dist(o.x - h.x, o.y - h.y); if (d > st.hunt + me) return; const goal = !i && (p.goal === 'hunt' || p.goal === 'boss');
    const v = (R[j] * R[j] * (j ? 1.5 : 2.2) + (goal ? 3 : 0)) / steep(1.2 + d) * err(); if (v > best) { best = v; to = [o.x, o.y, d < me + 2.6 && d > me * .8 ? 1 : 0]; }
  });
  return to ? { x: to[0], y: to[1], run: to[2] } : { x: (h.x + p.W / 2) / 2 + (r() - .5) * 8, y: (h.y + p.W / 2) / 2 + (r() - .5) * 8, run: 0 };
}
/** A stand-in player: skill 0 is a slow beginner, 1 is sharp. Call it every frame; it returns where to steer. */
function autopilot(skill, seed) {
  const r = rng(seed), st = { see: 6 + skill * 3, err: .7 - skill * .5, hunt: 5 + skill * 6, near: 1, flee: .4 + skill * 1.2 }; let wait = 0, to = null;
  return (p, s, dt) => {
    const h = s.holes[0]; wait -= dt; if (h.out) return [0, 0];
    if (wait <= 0 || !to || dist(to.x - h.x, to.y - h.y) < .15) { wait = (.75 - skill * .45) * (.7 + r() * .6); to = decide(p, s, 0, st, r); if (to.run && r() < .3 + skill * .6) lunge(p, s); }
    const x = to.x - h.x, y = to.y - h.y, d = dist(x, y) || 1, z = d < .1 ? 0 : .86 + skill * .12; return [x / d * z, y / d * z];
  };
}

/** Move everything along by dt seconds. (ux, uy) is where you're steering. Returns what happened: ['eat', thing, by], ['gulp', hole, by], ['jar', kind, x, y] or ['lunge', hole]. */
function tick(p, s, dt, ux, uy) {
  s.t += dt; const out = [], H = s.holes, me = H[0], cold = s.fx[3] > s.t;
  H.forEach((h, i) => { if (h.out && h.back && s.t >= h.back) { h.out = h.back = 0; h.safe = s.t + 2.5; h.think = 0; } }); // dug back out
  const R = H.map((_, i) => gape(p, s, i));
  H.forEach((h, i) => {
    if (h.out) return; const quick = h.dash > s.t ? 2.3 : 1;
    if (i) {
      if (cold) { h.think = Math.max(h.think, .1); return; } const W = WHO[p.who[i]]; h.think -= dt;
      if (h.think <= 0) {
        h.think = p.wait * (.9 + i * .1); const to = decide(p, s, i, { see: 99, err: 0, hunt: p.hunt * W.hunt, near: W.near, flee: 1.1, wait: p.wait }, null_r); h.tx = to.x; h.ty = to.y;
        if (to.run && p.hunt > 4 && lunge(p, s, i)) out.push(['lunge', i]);
      }
      const dx = h.tx - h.x, dy = h.ty - h.y, d = dist(dx, dy), v = speed(radius(p, h)) * p.pace * W.pace * quick;
      if (d > .05) { const k = Math.min(1, v * dt / d); h.x += dx * k; h.y += dy * k; } else h.think = Math.min(h.think, .05);
    } else {
      let d = Math.max(1, dist(ux, uy)); if (ux || uy) { h.tx = ux / d; h.ty = uy / d; } else if (quick > 1) { ux = h.tx; uy = h.ty; d = dist(ux, uy) || 1; }
      const v = speed(radius(p, h)) * quick * (s.fx[2] > s.t ? 1.45 : 1) * (1 + .03 * s.kit[1]); h.x += ux / d * v * dt; h.y += uy / d * v * dt;
    }
    h.x = Math.max(.3, Math.min(p.W - .3, h.x)); h.y = Math.max(.3, Math.min(p.W - .3, h.y));
  });
  // Critters wander, and bolt from any hole that comes close
  for (const j in s.run) {
    const c = s.run[j]; let near = null, d0 = 2.4; H.forEach((h, i) => { if (h.out) return; const d = dist(c[0] - h.x, c[1] - h.y) - R[i]; if (d < d0) { d0 = d; near = h; } });
    if (near) { const x = c[0] - near.x, y = c[1] - near.y, d = dist(x, y) || 1; c[2] = x / d * 3.3; c[3] = y / d * 3.3; c[4] = s.t + .6; }
    else if (s.t >= c[4]) { const a = ((s.k = (s.k * 16807 + 11 + +j) % 2147483647) % 1000) / 500 - 1, b = (s.k >> 9) % 1000 / 500 - 1; c[2] = a * 1.1; c[3] = b * 1.1; c[4] = s.t + 1.5; }
    c[0] = Math.max(.4, Math.min(p.W - .4, c[0] + c[2] * dt)); c[1] = Math.max(.4, Math.min(p.W - .4, c[1] + c[3] * dt));
  }
  // Jars turn up at crossings, away from you
  if (p.jars && s.t >= s.next) {
    s.next = s.t + 9; if (s.jar.length < 2) { const r = rng(p.seed + Math.floor(s.t * 3)), open = p.seats.filter(q => dist(q[0] - me.x, q[1] - me.y) > 4 && s.jar.every(e => e[1] !== q[0] || e[2] !== q[1])).sort((a, b) => dist(a[0] - me.x, a[1] - me.y) - dist(b[0] - me.x, b[1] - me.y)).slice(0, 5); if (open.length) { let k = int(r, p.rivals ? 5 : 3); s.jar.push([k, ...pick(r, open)]); } }
  }
  if (!me.out) s.jar = s.jar.filter(([k, x, y]) => { if (dist(x - me.x, y - me.y) > R[0] + .35) return true; s.fx[k] = s.t + JARS[k][2] * (1 + .12 * s.kit[4]); out.push(['jar', k, x, y]); return false; });
  const pull = s.fx[0] > s.t ? 2.2 : 0, top = Math.max(...H.map((h, i) => i && h.out ? 0 : radius(p, h))), hungry = 1 + 1.6 * (1 - radius(p, me) / top); // you grow faster while you're behind
  p.things.forEach((t, j) => {
    if (s.gone[j]) return; const c = s.run[j], x = c ? c[0] : t[1], y = c ? c[1] : t[2], q = SIZE[t[0]];
    for (let i = 0; i < H.length; i++) {
      const h = H[i]; if (h.out || q > R[i] * (i ? .92 : .92 + .02 * s.kit[2])) continue; const dx = x - h.x, dy = y - h.y, e = Math.max(R[i] * .5, R[i] - q * .45) + (i ? 0 : pull);
      if (dx * dx + dy * dy < e * e) { s.gone[j] = 1; if (c) { out.push(['eat', j, i, x, y]); delete s.run[j]; } else out.push(['eat', j, i, x, y]); h.m += MASS[t[0]] * (i ? p.gain * WHO[p.who[i]].gain : hungry); if (!i) { s.n++; (p.list || []).forEach((e, q) => { if (e[0] === t[0]) s.got[q]++; }); } break; }
    }
  });
  H.forEach((h, i) => H.forEach((o, j) => {
    if (i === j || h.out || o.out || o.safe > s.t || R[i] <= R[j] * 1.1 || !j && s.fx[4] > s.t || i && cold || dist(h.x - o.x, h.y - o.y) >= R[i] - R[j] * .35) return;
    o.out = 1; const m = radius(p, o); h.m += m * m / p.grow * (i ? .2 : .5); out.push(['gulp', j, i]);
    if (j && p.goal !== 'big') return; // gone for good
    // Lose some size, then dig out somewhere quiet a moment later
    o.m *= j ? .7 : .85; o.back = s.t + (j ? 5 : 2); if (!j) s.fell++; let best = -1; for (const [X, Y] of p.seats) { const d = Math.min(99, ...H.filter(q => q !== o).map(q => q.out ? 99 : dist(q.x - X, q.y - Y))); if (d > best) { best = d; o.x = X; o.y = Y; } }
  }));
  return out;
}
const null_r = () => .5;
/** A look back at what went down the hole: how much, what most of all, and the biggest thing. */
function recap(p, s) { const L = Object.entries(s.ate || {}).map(([k, n]) => [+k, n]).sort((a, b) => b[1] - a[1]); if (!L.length) return ''; const all = L.reduce((n, q) => n + q[1], 0), top = L.reduce((a, b) => SIZE[b[0]] > SIZE[a[0]] ? b : a), [k, n] = L[0], a = label(top[0]); return `<p>You swallowed ${all === 1 ? 'one thing' : all + ' things'}${n > 1 && L.length > 1 ? `, most of all ${label(k, n)} (${n})` : ''}. The biggest was ${/^[aeiou]/i.test(a) ? 'an' : 'a'} ${a}.</p>`; }
const rivalsOut = s => s.holes.length > 1 && s.holes.slice(1).every(h => h.out), eaten = s => s.gone.reduce((a, b) => a + b, 0);
/** Is the goal reached early? Being biggest is only settled when time runs out, or when the town is picked clean. */
const done = (p, s) => p.goal === 'order' ? p.list.every((e, q) => s.got[q] >= e[1]) : p.goal === 'sweep' ? s.n >= p.need : p.goal === 'big' ? eaten(s) >= p.things.length * .95 : rivalsOut(s);
const over = (p, s) => s.t >= limit(p, s) || done(p, s);
const order = (p, s) => s.holes.map((h, i) => [h.out && i && !h.back ? -1 : h.m, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(e => e[1]);
const won = (p, s) => over(p, s) && (p.goal === 'big' ? order(p, s)[0] === 0 : done(p, s));
const feet = (p, h) => Math.round(radius(p, h) * 6), metric = () => ZOG.opt('gravegulp', 'metric'), long = (n, short) => metric() ? `${(n * .3048).toFixed(1)} ${short ? 'm' : 'meters'}` : `${n} ${short ? 'ft' : 'feet'}`; // sizes count in feet, and may be shown in meters

async function make(r, level, breathe, num) {
  const T = level === TOUR, L = T ? tour(num) : LV[level], town = T ? L.land : int(r, 6), p = build(r, L, town), goal = L.goal || 'big';
  Object.assign(p, { goal, rivals: L.rivals, who: [0], time: L.time, pace: L.pace, gain: L.gain, wait: L.wait, hunt: L.hunt, seed: int(r, 1e9), jars: T ? L.jars : true, lunge: T ? L.lunge : true });
  p.who.push(...(goal === 'boss' ? [5] : shuffle(r, [1, 2, 3, 4]).slice(0, L.rivals)));
  if (T) { p.stage = num; p.tip = NEWS[num] || ''; }
  if (goal === 'boss') { const big = Math.min(3, 2.4 + num / 100); p.boss = Math.round((big * big - START * START) / p.grow); }
  if (goal === 'sweep') p.need = Math.round(p.things.length * (num === 1 ? .35 : .5));
  if (goal === 'order') { // three kinds: something small, something in the middle and something big
    const count = KIND.map((_, k) => p.things.filter(t => t[0] === k).length), of = (a, b, c, most) => { const k = pick(r, shuffle(r, range(KIND.length)).filter(k => count[k] >= c && SIZE[k] >= a && SIZE[k] < b).concat(-1).slice(0, 1)); return k < 0 ? null : [k, Math.min(most, Math.floor(count[k] * .45))]; };
    p.list = [of(0, .35, 8, 12), of(.35, .8, 4, 6), of(.8, num > 20 ? 2.2 : 1.5, 2, 2)].filter(e => e && e[1]); if (p.list.length < 2) return null;
  }
  // The stand-in player, with no jars or upgrades to count on, has to be able to win this town, and to make a game of it.
  const keep = p.jars; p.jars = false; let k = 0;
  const run = async skill => { const s = start(p), go = autopilot(skill, p.seed + 1); while (!over(p, s)) { tick(p, s, 1 / 12, ...go(p, s, 1 / 12)); if (++k % 60 === 0) await breathe(); } return s; };
  const s = await run(L.skill); if (!won(p, s) || goal !== 'big' && s.t < 12) return null;
  if (T) { // the goal for the second star comes from what a good player manages
    const best = await run(.85), ease = num < 10 ? .85 : .98;
    p.par = goal === 'big' ? Math.max(8, Math.floor(feet(p, best.holes[0]) * ease)) : Math.min(L.time - 5, Math.ceil((won(p, best) ? best.t : s.t) / ease / 5) * 5);
  }
  p.jars = keep;
  return p;
}

/* ---------- Looks ---------- */
const LABEL = { light: 'lighthouse', wheel: 'Ferris wheel', ship: 'pirate ship', tower: 'skyscraper', icefort: 'ice castle', gnome: 'garden gnome', melon: 'watermelon', bumper: 'bumper car', hut: 'beach hut', lodge: 'ski lodge', bin: 'trash can', postbox: 'mailbox', drum: 'drum', pine: 'pine tree', corn: 'corn cob', hay: 'hay bale', lamp: 'lamp post', stall: 'candy stall', tent: 'circus tent', office: 'office block', popcorn: 'popcorn tub', shell: 'seashell' };
const label = (k, n = 1) => { const w = LABEL[KIND[k]] || KIND[k]; return n === 1 ? w : /(s|sh|ch)$/.test(w) ? w + 'es' : /mouse$/.test(w) ? 'mice' : w + 's'; };
const clockText = t => { const s = Math.ceil(Math.max(0, t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const ORD = ['1st', '2nd', '3rd', '4th', '5th'], svg = a => a.map(e => `<path d="${e[1]}" fill="${e[0]}"/>`).join('');
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
/* Outfits for your hole, drawn around a hole of radius 1. The number is how many Tour stars unlock it; the last comes from the daily trials. */
const WEAR = [['Plain', 0], ['Candy', 15], ['Petals', 35], ['Zigzag', 60], ['Flames', 90], ['Clockwork', 125], ['Halo', 170], ['Golden crown', -1]];
const at = (a, d) => `${(Math.cos(a) * d).toFixed(3)} ${(Math.sin(a) * d).toFixed(3)}`, ringOf = (n, f) => range(n).map(i => f(i / n * 6.2832, 6.2832 / n)).join('');
const spikes = (n, a, b) => ringOf(n, (t, w) => `M${at(t, a)}L${at(t + w / 2, b)} ${at(t + w, a)}z`);
/** [behind the hole, in front of it] */
const outfit = i => [[[], []], [[], [['#ffffff', ringOf(9, (t, w) => `M${at(t, .99)}L${at(t, 1.16)} ${at(t + w * .25, 1.17)} ${at(t + w * .5, 1.16)} ${at(t + w * .5, .99)} ${at(t + w * .25, 1)}z`)]]],
  [[['#ff8fb8', ringOf(11, t => { const [x, y] = [Math.cos(t) * 1.2, Math.sin(t) * 1.2]; return oval(+x.toFixed(3), +y.toFixed(3), .3, .3); })]], []], [[], [['#fff6e2', ringOf(14, (t, w) => `M${at(t, 1.02)}L${at(t + w / 2, .74)} ${at(t + w, 1.02)}z`)]]],
  [[['#ff6a2b', spikes(13, 1, 1.52)], ['#ffc93c', spikes(13, 1, 1.32)]], []], [[['#aeb6c6', ringOf(12, (t, w) => `M${at(t, 1)}L${at(t + w * .08, 1.32)} ${at(t + w * .52, 1.32)} ${at(t + w * .6, 1)}z`)], ['#8c95a8', oval(0, 0, 1.18, 1.18)]], []],
  [[], [['#ffe27a', 'M-.62-1.36a.62.17 0 1 0 1.24 0a.62.17 0 1 0-1.24 0zM-.46-1.36a.46.09 0 1 1 .92 0a.46.09 0 1 1-.92 0z']]], [[], [['#ffc93c', 'M-.55-.92L-.68-1.55-.3-1.25 0-1.7.3-1.25.68-1.55.55-.92Q0-1.12-.55-.92z'], ['#e0315a', oval(0, -1.2, .09, .09)]]]][i] || [[], []];
const face = i => { const [under, over] = outfit(i); return `<svg viewBox="-1.75 -1.8 3.5 3.45" aria-hidden="true">${svg(under)}<circle r="1.13" fill="${WHO[0].rim}"/><circle r="1" fill="#1b0f25"/>${svg(over)}<circle cx="-.3" cy="-.05" r=".18" fill="#fff"/><circle cx=".3" cy="-.05" r=".18" fill="#fff"/><circle cx="-.26" cy="-.02" r=".085" fill="#1b0f25"/><circle cx=".34" cy="-.02" r=".085" fill="#1b0f25"/></svg>`; };
const BUTTON = '<svg viewBox="0 0 18 18" width="17" height="17" aria-label="buttons"><circle cx="9" cy="9" r="8" fill="#ff8a5c"/><circle cx="9" cy="9" r="5.6" fill="#ffb08c"/><path fill="#8a3b1e" d="M6 6h2v2H6zM10 6h2v2h-2zM6 10h2v2H6zM10 10h2v2h-2z"/></svg>';
const jarArt = col => [['rgba(20,10,30,.3)', oval(0, 0, .42, .13)], ['#ffffff', 'M-.36-.12V-.7Q-.36-.86-.2-.9V-1.02H.2V-.9Q.36-.86.36-.7V-.12Q.36 0 .24 0H-.24Q-.36 0-.36-.12z'], [col, 'M-.29-.14V-.62H.29V-.14Q.29-.07.21-.07H-.21Q-.29-.07-.29-.14z'], ['#8a5733', box(-.24, -1.14, .24, -.98)], ['rgba(255,255,255,.75)', box(-.23, -.56, -.14, -.2)]];
const goalText = p => p.goal === 'order' ? `Swallow ${list(p.list.map(([k, c]) => `${c} ${label(k, c)}`))}.` : p.goal === 'sweep' ? `Swallow ${Math.round(p.need / p.things.length * 100)}% of the town.` : p.goal === 'hunt' ? `Swallow ${p.rivals === 1 ? WHO[p.who[1]].name : 'all ' + p.rivals + ' rivals'} before time runs out.` : p.goal === 'boss' ? 'Outgrow the Crater, then swallow it.' : 'Be the biggest hole when time runs out.';
const often = n => n === 1 ? 'Swallowed once.' : `Swallowed ${n} times.`;

ZOG.add({
  id: 'gravegulp', name: 'Gulptown', kind: 'Hungry hole', arcade: true, rev: 2, noTime: true, unit: 'town',
  goal: 'Steer a hungry hole around town and swallow everything smaller than you. Win stages of the Tour to earn buttons, upgrades and outfits.',
  theme: { bg: '#2f6e3d', rise: '#377b44', line: '#62a866', text: '#f6ffec', dim: '#dff4d7', hot: '#ffd23f', ink: '#23301a' },
  art: `<rect width="120" height="90" fill="#8cc4ec"/><path d="M0 40H120V60H0z" fill="#86b85a"/><path d="M0 58H120V90H0z" fill="#a09a8f"/><g transform="translate(24 50) scale(9)">${svg(THINGS.house.art)}</g><g transform="translate(98 46) scale(11)">${svg(THINGS.tree.art)}</g><ellipse cx="62" cy="64" rx="35" ry="20" fill="#b4e04a"/><ellipse cx="62" cy="65" rx="31" ry="17" fill="#1b0f25"/><circle cx="52" cy="66" r="4.5" fill="#fff"/><circle cx="72" cy="66" r="4.5" fill="#fff"/><circle cx="53" cy="65" r="2" fill="#1b0f25"/><circle cx="73" cy="65" r="2" fill="#1b0f25"/><g transform="rotate(24 64 40) translate(64 48) scale(13)">${svg(THINGS.melon.art)}</g><g transform="rotate(-20 84 40) translate(88 47) scale(13)">${svg(THINGS.gnome.art)}</g>`,
  keys: 'Arrow keys or WASD steer, and space lunges.', options: [{ key: 'metric', label: 'Sizes in meters', def: false }],
  rules: ["Drag anywhere on the town to steer. Let go to stop.", "You can swallow anything smaller than your hole, and everything you swallow makes you grow. Start with the small stuff and work up to houses and towers.",
    "<b>Lunge</b><br>Tap Lunge, or tap the town, for a sudden dash. It takes 5 seconds to come back.",
    "<b>Rivals</b><br>Swallow holes smaller than yours, and keep away from any with a red ring. If one gets you, you dig back out a little smaller. You grow faster while you're behind, so you can always catch up. Doug just grazes, Barry hunts, Phil steals food near you, and Zip is fast.",
    "<b>Critters</b><br>They run when you get close, but each is worth four times its size.",
    ...[['Magnet', 'Pulls in food from further away.'], ['Mega', 'Makes you much wider for a while.'], ['Zoom', 'Makes you faster.'], ['Chill', 'Freezes every rival.'], ['Lid', 'Nobody can swallow you.']].map(([n, t], i) => `<svg viewBox="-.5 -1.2 1 1.35" width="36" height="48" style="float:left;margin:0 12px 2px 0" aria-hidden="true">${svg(jarArt(JARS[i][1]))}</svg><b>${n} jar</b><br>${t}`),
    "In quick towns and daily trials, be the biggest when time runs out or the town is picked clean. Rivals you swallow dig back out too.",
    "<b>The Tour</b><br>Endless towns with different goals, and a boss every ten stages. Win for one star, reach the goal size or time for another, and never get swallowed for a third. New stars pay buttons, which buy upgrades. Quick towns and daily trials don't use upgrades."],
  levels: Object.assign({ [TOUR]: { name: 'The Tour', info: 'A long trip, with bosses and upgrades', stages: true } }, Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: `Quick town, ${v.rivals} ${v.rivals === 1 ? 'rival' : 'rivals'}` }]))),
  make, start, won,
  stars: (p, s) => 1 + (p.goal === 'big' ? feet(p, s.holes[0]) >= p.par : s.t <= p.par) + !s.fell,
  land: townName, coin: BUTTON, coins: 'buttons', shops: ZOG.shops({ kit: KIT, wear: WEAR, coin: BUTTON, face }),
  clock: (p, s) => clockText(limit(p, s) - s.t),
  lost: (p, s) => over(p, s) && !won(p, s) && (p.goal === 'order' ? `Time's up. You still needed ${list(p.list.map(([k, c], q) => [k, c - s.got[q]]).filter(e => e[1] > 0).map(([k, c]) => `${c} ${label(k, c)}`))}.` : p.goal === 'sweep' ? `Time's up. You swallowed ${s.n} of ${p.need}.` : p.goal === 'boss' ? "Time's up, and the Crater is still hungry. Grow first, then go for it." : p.goal === 'hunt' ? `Time's up. ${list(s.holes.map((h, i) => i && !h.out ? WHO[p.who[i]].name : '').filter(Boolean))} got away.` : `${WHO[p.who[order(p, s)[0]]].name} grew bigger. You came ${ORD[order(p, s).indexOf(0)]}.`),
  extra: (p, s) => p.stage ? `${p.goal === 'big' ? `${long(feet(p, s.holes[0]))} across, goal ${long(p.par)}.` : `Done in ${clockText(s.t)}, goal ${clockText(p.par)}.`} ${s.fell ? often(s.fell) : 'Never swallowed.'}` : `Biggest hole in town, ${long(feet(p, s.holes[0]))} across!`,
  status(p, s) {
    const me = s.holes[0]; if (me.out) return 'Swallowed! Digging back out…'; if (p.tip && s.t < 7) return p.tip;
    if (s.t < (p.tip ? 12 : 5)) return p.stage && !s.t ? `${p.goal === 'order' ? 'Swallow the whole list.' : goalText(p)} Star goals: ${p.goal === 'big' ? long(p.par) : clockText(p.par)}, and never swallowed.` : goalText(p);
    const now = JARS.filter((_, i) => s.fx[i] > s.t).map(j => j[0]); if (now.length) return { Magnet: 'Magnet! Food flies in from further away.', Mega: 'Mega! Swallow the big stuff while it lasts.', Zoom: 'Zoom! You move much faster.', Chill: 'Chill! Every rival is frozen.', Lid: 'Lid on. Nobody can swallow you.' }[now[now.length - 1]];
    if (p.goal === 'boss') { const you = radius(p, me), it = radius(p, s.holes[1]); return you > it * 1.1 ? 'You outgrew the Crater. Go and swallow it!' : `You're ${long(feet(p, me))} across. The Crater is ${long(feet(p, s.holes[1]))}.`; }
    return p.goal === 'big' ? `You're ${ORD[order(p, s).indexOf(0)]} of ${s.holes.length}, ${long(feet(p, me))} across.` : `${goalText(p)} You're ${long(feet(p, me))} across.`;
  },
  aside: (p, s) => recap(p, s),
  view(G) {
    const { p, el } = G, VW = 10, VH = 14, FONT = 'Roboto,system-ui,sans-serif', still = matchMedia('(prefers-reduced-motion:reduce)').matches, T = TOWNS[p.town], pitch = p.step, road = T.road, name = i => WHO[p.who[i]].name, rim = i => WHO[p.who[i]].rim;
    el.innerHTML = '<canvas></canvas>'; const cv = el.firstChild, c = cv.getContext('2d');
    let steer = [0, 0], base = null, going = false, last = 0, said = 0, falls = [], pops = [], dust = [], span = 0, blink = 0, cam = null, quit = false, shown = -1, shake = 0, reach = -1, fresh = {};
    const inRow = p.things.map((_, j) => j).filter(j => !RUNS[p.things[j][0]]).sort((a, b) => p.things[a][2] - p.things[b][2]); // back to front, never changes
    const stamp = (art, half, up, px) => ({ art, half, up, px, w: half * 2, h: up + .3 });
    /** Draw a set of stamps onto one shared sheet, so the phone can paint hundreds of them in one go. */
    const sheet = L => { const a = document.createElement('canvas'), W = 1024; let x = 0, y = 0, row = 0; for (const S of L) { S.a = a; S.pw = Math.ceil(S.w * S.px); S.ph = Math.ceil(S.h * S.px); if (x + S.pw > W) { x = 0; y += row + 2; row = 0; } S.x = x; S.y = y; x += S.pw + 2; row = Math.max(row, S.ph); } a.width = W; a.height = y + row; const q = a.getContext('2d'); for (const S of L) { q.setTransform(S.px, 0, 0, S.px, S.x + S.half * S.px, S.y + S.up * S.px); for (const [col, d] of S.art) { q.fillStyle = col; q.fill(new Path2D(d)); } } return L; };
    const put = (S, x, y, w = S.w, h = S.h) => c.drawImage(S.a, S.x, S.y, S.pw, S.ph, x, y, w, h);
    const here = new Set(p.things.map(t => t[0])), sprite = KIND.map((k, i) => { if (!here.has(i)) return null; const t = THINGS[k], up = t.h || 1.3, half = t.r * 1.28 + .12; const px = Math.min(110, 440 / Math.max(up, half * 2)); return [1, .6, .36].map(z => stamp([['rgba(20,10,30,.25)', oval(0, 0, t.r * 1.05, Math.min(.28, t.r * .4))], ...t.art], half, up, Math.ceil(px * z))); }); // each thing is drawn once in three sizes, then stamped
    let zoom = 40; const pic = q => { const L = sprite[q]; return L[2].px >= zoom ? L[2] : L[1].px >= zoom ? L[1] : L[0]; }; // the smallest one that's still sharp
    const jars = JARS.map(j => stamp(jarArt(j[1]), .5, 1.2, 80)); [0, 1, 2].forEach(z => sheet([...sprite.filter(Boolean).map(L => L[z]), ...(z ? [] : jars)]));
    const dress = outfit(G.rec && G.rec.wear || 0).map(a => a.map(([col, d]) => [col, new Path2D(d)]));
    const pop = (text, col = '#fff') => { const old = pops.find(q => q.text === text); if (old) { old.n++; old.age = 0; return; } pops = pops.slice(-2); pops.push({ text, col, age: 0, n: 1 }); };
    function hole(o, i, R, s) {
      const q = gape(p, s, i), ice = i && s.fx[3] > s.t, mad = i && q > R * 1.1 && s.fx[4] <= s.t; if (mad) { c.fillStyle = '#ff2e4a'; c.beginPath(); c.arc(o.x, o.y, q * 1.05 + .07 + span * .012, 0, 7); c.fill(); }
      if (o.safe > s.t && blink % .3 < .15) c.globalAlpha = .45;
      if (!i && s.fx[0] > s.t) { c.strokeStyle = 'rgba(255,91,127,.75)'; c.lineWidth = .08; for (const w of [0, .5]) { const z = 1 - (blink * 1.4 + w) % 1; c.beginPath(); c.arc(o.x, o.y, q + 2.2 * z, 0, 7); c.stroke(); } }
      if (o.dash > s.t) { c.fillStyle = 'rgba(255,255,255,.35)'; for (const w of [1, 2]) { c.beginPath(); c.arc(o.x - (i ? 0 : o.tx) * w * .35 * q, o.y - (i ? 0 : o.ty) * w * .35 * q, q * (1 - w * .15), 0, 7); c.fill(); } }
      const wear = i ? null : dress; if (wear) { c.save(); c.translate(o.x, o.y); c.scale(q, q); for (const [col, d] of wear[0]) { c.fillStyle = col; c.fill(d); } c.restore(); }
      const g = c.createRadialGradient(o.x, o.y + q * .25, q * .1, o.x, o.y, q); c.fillStyle = ice ? '#dff3ff' : !i && s.fx[4] > s.t ? '#b48cff' : rim(i); c.beginPath(); c.arc(o.x, o.y, q * (p.who[i] === 5 ? 1.12 : 1.05) + .07, 0, 7); c.fill();
      const teeth = p.who[i] === 5; g.addColorStop(0, '#0d0713'); g.addColorStop(1, '#3a2347');
      c.fillStyle = g; c.beginPath(); c.arc(o.x, o.y, q, 0, 7); c.fill();
      c.save(); c.clip();
      falls.forEach(f => { if (f.by !== i) return; const z = f.age / .4, S = pic(f.k), m = 1 - z * .65, x = f.x + (o.x - f.x) * z, y = f.y + (o.y + q * .3 - f.y) * z; c.globalAlpha = 1 - z * z; c.translate(x, y + z * q * .6); c.rotate(f.turn * z); put(S, -S.half * m, -S.up * m, S.w * m, S.h * m); c.rotate(-f.turn * z); c.translate(-x, -y - z * q * .6); });
      c.restore(); c.globalAlpha = o.safe > s.t && blink % .3 < .15 ? .45 : 1;
      if (teeth) { c.fillStyle = '#fff6e2'; c.beginPath(); for (let e = 0; e < 16; e++) { const a = e * .3927, w = .3927; c.moveTo(o.x + Math.cos(a) * q * 1.02, o.y + Math.sin(a) * q * 1.02); c.lineTo(o.x + Math.cos(a + w / 2) * q * .76, o.y + Math.sin(a + w / 2) * q * .76); c.lineTo(o.x + Math.cos(a + w) * q * 1.02, o.y + Math.sin(a + w) * q * 1.02); } c.fill(); }
      const lx = i ? o.tx - o.x : steer[0], ly = i ? o.ty - o.y : steer[1], d = Math.hypot(lx, ly) || 1, shut = (blink + i * 1.3) % 3.6 < .12;
      for (const e of [-1, 1]) { c.fillStyle = teeth ? '#ffd23f' : '#fff'; c.beginPath(); c.ellipse(o.x + e * q * .3, o.y - q * .05, q * .17, shut ? q * .02 : q * .19, 0, 0, 7); c.fill(); if (!shut) { c.fillStyle = '#1b0f25'; c.beginPath(); c.arc(o.x + e * q * .3 + lx / d * q * .07, o.y - q * .05 + ly / d * q * .08, q * .085, 0, 7); c.fill(); if (mad || teeth) { c.strokeStyle = rim(i); c.lineWidth = q * .07; c.beginPath(); c.moveTo(o.x + e * q * .5, o.y - q * .36); c.lineTo(o.x + e * q * .13, o.y - q * .2); c.stroke(); } } }
      if (wear) { c.save(); c.translate(o.x, o.y); c.scale(q, q); for (const [col, d] of wear[1]) { c.fillStyle = col; c.fill(d); } c.restore(); }
      c.globalAlpha = 1;
    }
    function paint(dt) {
      const s = G.s, me = s.holes[0], R = gape(p, s, 0), dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr);
      cam = cam && Math.hypot(cam[0] - me.x, cam[1] - me.y) > 1.5 ? [cam[0] + (me.x - cam[0]) * Math.min(1, dt * 4), cam[1] + (me.y - cam[1]) * Math.min(1, dt * 4)] : [me.x, me.y]; // glide after digging out, otherwise stay locked on
      if (!w) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.cssText = 'width:100%;height:100%;border-radius:12px;display:block'; }
      const want = 10.5 + radius(p, me) * 4.2; span = span ? span + (want - span) * Math.min(1, dt * 2) : want; blink += dt; shake = Math.max(0, shake - dt * 3);
      const k = w / span, tall = h / k, X = (p.W < span ? (p.W - span) / 2 : Math.max(-2, Math.min(p.W + 2 - span, cam[0] - span / 2))) + (still ? 0 : Math.sin(blink * 50) * shake * .15), Y = p.W < tall ? (p.W - tall) / 2 : Math.max(-2, Math.min(p.W + 2 - tall, cam[1] - tall / 2));
      zoom = k; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = T.edge; c.fillRect(0, 0, w, h); c.setTransform(k, 0, 0, k, -X * k, -Y * k);
      c.fillStyle = T.tar; c.fillRect(0, 0, p.W, p.W);
      c.fillStyle = T.line; // dashes down the middle of each road, only where you can see them
      for (let i = 0; i <= p.n; i++) {
        const a = i * pitch + road / 2 - .06;
        if (a > X - 1 && a < X + span) for (let b = Math.max(0, Math.floor(Y / 1.8) * 1.8); b < Math.min(p.W, Y + tall); b += 1.8) c.fillRect(a, b, .12, Math.min(.9, p.W - b));
        if (a > Y - 1 && a < Y + tall) for (let b = Math.max(0, Math.floor(X / 1.8) * 1.8); b < Math.min(p.W, X + span); b += 1.8) c.fillRect(b, a, Math.min(.9, p.W - b), .12);
      }
      p.blocks.forEach((b, i) => { const x = road + i % p.n * pitch, y = road + Math.floor(i / p.n) * pitch; if (x > X + span || y > Y + tall || x + BLOCK < X || y + BLOCK < Y) return; c.fillStyle = T.curb; c.fillRect(x - .25, y - .25, BLOCK + .5, BLOCK + .5); c.fillStyle = T.blocks[b][0]; c.fillRect(x, y, BLOCK, BLOCK); });
      s.holes.map((o, i) => [o, i]).filter(e => !e[0].out).sort((a, b) => a[0].m - b[0].m).forEach(([o, i]) => hole(o, i, R, s));
      // What you've just grown big enough to swallow glows for a while
      if (Object.keys(fresh).length) { const z = still ? .5 : .5 + .5 * Math.sin(blink * 7); for (const t of p.things) { if (!(fresh[t[0]] > blink)) continue; const j = p.things.indexOf(t), q = s.run[j]; if (s.gone[j]) continue; const x = q ? q[0] : t[1], y = q ? q[1] : t[2]; if (x < X - 2 || x > X + span + 2 || y < Y - 2 || y > Y + tall + 2) continue; const u = SIZE[t[0]] * 1.15 + .12; c.globalAlpha = Math.min(1, fresh[t[0]] - blink) * (.45 + .4 * z); c.fillStyle = '#ffe27a'; c.beginPath(); c.ellipse(x, y - .02, u, u * .62, 0, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = .06; c.stroke(); } c.globalAlpha = 1; }
      // Things and critters, back to front
      const seen = (x, y) => x > X - 4 && x < X + span + 4 && y > Y - 1 && y < Y + tall + 9, walk = Object.entries(s.run).filter(([, q]) => seen(q[0], q[1])).sort((a, b) => a[1][1] - b[1][1]); let n = 0;
      const crowd = y => { while (n < walk.length && walk[n][1][1] <= y) { const [j, q] = walk[n++], S = pic(p.things[j][0]), moving = Math.abs(q[2]) + Math.abs(q[3]), hop = still ? 0 : Math.abs(Math.sin(blink * (4 + moving * 3) + +j)) * .07 * Math.min(2, moving); c.save(); c.translate(q[0], q[1] - hop); if (q[2] < 0) c.scale(-1, 1); put(S, -S.half, -S.up, S.w, S.h); c.restore(); } };
      for (const j of inRow) {
        const t = p.things[j]; if (s.gone[j] || t[1] < X - 4 || t[1] > X + span + 4 || t[2] < Y - 1) continue; if (t[2] > Y + tall + 10.5) break; crowd(t[2]);
        const S = pic(t[0]), hide = THINGS[KIND[t[0]]].r > 1 && s.holes.some(o => !o.out && Math.abs(o.x - t[1]) < S.half + .3 && o.y < t[2] - .2 && o.y > t[2] - S.up); // see-through when a hole is behind it
        c.globalAlpha = hide ? .5 : 1; put(S, t[1] - S.half, t[2] - S.up, S.w, S.h);
      } c.globalAlpha = 1; crowd(1e9);
      s.jar.forEach(([i, x, y]) => { const S = jars[i], z = 1.15, b = still ? 0 : Math.sin(blink * 4) * .08; c.strokeStyle = JARS[i][1]; c.lineWidth = .1; c.globalAlpha = .9 - blink % 1 * .9; c.beginPath(); c.arc(x, y, .5 + blink % 1 * .7, 0, 7); c.stroke(); c.globalAlpha = 1; put(S, x - S.half * z, y - S.up * z + .1 - Math.abs(b), S.w * z, S.h * z); });
      dust.forEach(q => { c.globalAlpha = (1 - q.age / .5) * .8; c.fillStyle = q.col; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(q.x + Math.cos(i * .785) * q.r * (1 + q.age * 1.6), q.y + Math.sin(i * .785) * q.r * (1 + q.age * 1.6), q.r * .16, 0, 7); c.fill(); } }); c.globalAlpha = 1;
      c.textAlign = 'center'; c.font = `700 ${span * .036}px ${FONT}`; c.lineJoin = 'round';
      s.holes.forEach((o, i) => { if (!i || o.out) return; const y = o.y - radius(p, o) - span * .025; c.strokeStyle = '#23122f'; c.lineWidth = span * .01; c.strokeText(name(i), o.x, y); c.fillStyle = rim(i); c.fillText(name(i), o.x, y); });
      hud(s, w, h, k, X, Y, R);
    }
    /** Everything pinned to the screen: standings, the goal, active jars, arrows and messages, in hundredths of the width. */
    function hud(s, w, h, k, X, Y, R) {
      const me = s.holes[0], U = w / 100, tall = h / U; c.setTransform(U, 0, 0, U, 0, 0); c.lineJoin = 'round'; const words = (t, x, y, px, col, side = 'left') => { c.textAlign = side; c.font = `700 ${px}px ${FONT}`; c.lineWidth = px * .28; c.strokeStyle = '#23122f'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
      const arrow = (x, y, col, art) => { // points at something off screen
        const sx = (x - X) * k / U, sy = (y - Y) * k / U; if (sx > 4 && sx < 96 && sy > 4 && sy < tall - 4) return; const cx = (me.x - X) * k / U, cy = (me.y - Y) * k / U, dx = sx - cx, dy = sy - cy, m = Math.min(dx > 0 ? (93 - cx) / dx : dx < 0 ? (7 - cx) / dx : 9, dy > 0 ? (tall - 8 - cy) / dy : dy < 0 ? (16 - cy) / dy : 9), a = Math.atan2(dy, dx), ax = cx + dx * m, ay = cy + dy * m;
        c.save(); c.translate(ax, ay); if (art) { c.fillStyle = 'rgba(35,18,47,.75)'; c.beginPath(); c.arc(-Math.cos(a) * 6.5, -Math.sin(a) * 6.5, 4.4, 0, 7); c.fill(); const z = Math.min(7 / art.h, 7 / art.w); put(art, -Math.cos(a) * 6.5 - art.w * z / 2, -Math.sin(a) * 6.5 - art.h * z / 2, art.w * z, art.h * z); }
        c.rotate(a); c.beginPath(); c.moveTo(3.2, 0); c.lineTo(-1.6, -2.7); c.lineTo(-1.6, 2.7); c.closePath(); c.strokeStyle = '#23122f'; c.lineWidth = 1; c.stroke(); c.fillStyle = col; c.fill(); c.restore();
      };
      if (!me.out && !G.won) {
        s.jar.forEach(([i, x, y]) => arrow(x, y, JARS[i][1], jars[i]));
        if (p.goal === 'hunt' || p.goal === 'boss') s.holes.forEach((o, i) => { if (i && !o.out) arrow(o.x, o.y, radius(p, o) > R * 1.1 ? '#ff2e4a' : rim(i)); });
        if (p.goal === 'order') { let d0 = 1e9, best = null; p.things.forEach((t, j) => { if (s.gone[j] || !wanted(p, s, t[0]) || SIZE[t[0]] > R * .92) return; const [x, y] = place(p, s, j), d = Math.hypot(x - me.x, y - me.y); if (d < d0) { d0 = d; best = [x, y, t[0]]; } }); if (best) arrow(best[0], best[1], '#b4e04a', pic(best[2])); }
      }
      const list = s.holes.length > 1 ? order(p, s) : [0], z = Math.min(4.6, tall * .4 / (list.length * 1.3)), text = i => { const o = s.holes[i], off = o.out && i; return [name(i), off ? o.back ? 'digging out' : 'gone' : long(feet(p, o), true), off]; }; // who's how big, in a box of its own so the town doesn't show through
      { c.font = `700 ${z}px ${FONT}`; const A = c.measureText('Barry').width + z * 1.7, one = list.length < 2, w1 = one ? c.measureText(text(0)[1]).width + z : Math.max(...list.map(i => { const [a, b] = text(i); return Math.max(A, c.measureText(a).width + z * 1.9) + c.measureText(b).width; })) + z * .8; c.fillStyle = 'rgba(35,18,47,.82)'; c.beginPath(); c.roundRect(2, 2, w1, list.length * z * 1.3 + z * .5, 2); c.fill(); c.textAlign = 'left';
        list.forEach((i, n) => { const [a, b, off] = text(i), y = 2 + z * 1.25 + n * z * 1.3; c.globalAlpha = off ? .6 : 1; c.fillStyle = rim(i); if (!one) { c.fillText(n + 1, 2 + z * .5, y); c.fillText(a, 2 + z * 1.4, y); } c.fillText(b, one ? 2 + z * .5 : 2 + Math.max(A, c.measureText(a).width + z * 1.9), y); }); c.globalAlpha = 1; }
      if (p.goal === 'order') p.list.forEach(([q, need], n) => { const left = Math.max(0, need - s.got[n]), S = pic(q), y = 7 + n * 9.5, z = Math.min(8 / S.h, 8 / S.w); c.fillStyle = 'rgba(35,18,47,.7)'; c.beginPath(); if (c.roundRect) c.roundRect(77, y - 4.7, 21, 9, 2.5); else c.rect(77, y - 4.7, 21, 9); c.fill(); put(S, 82.5 - S.w * z / 2, y - S.h * z / 2, S.w * z, S.h * z); words(left ? '× ' + left : 'Done', 96, y + 1.5, left ? 4.6 : 3.8, left ? '#fff' : '#b4e04a', 'right'); });
      if (p.goal === 'sweep') { const f = Math.min(1, s.n / p.need); c.fillStyle = '#23122f'; c.fillRect(30, 2.5, 66, 5.5); c.fillStyle = '#b4e04a'; c.fillRect(30.7, 3.2, 64.6 * f, 4.1); words(`${s.n} of ${p.need}`, 63, 6.6, 3.6, '#fff', 'center'); }
      if (p.goal === 'boss') { const f = Math.min(1, R / (radius(p, s.holes[1]) * 1.1)); c.fillStyle = '#23122f'; c.fillRect(48, 2.5, 48, 5.5); c.fillStyle = f >= 1 ? '#b4e04a' : '#d8c7ff'; c.fillRect(48.7, 3.2, 46.6 * f, 4.1); words(f >= 1 ? 'Swallow it!' : 'Outgrow the Crater', 72, 6.6, 3.6, '#fff', 'center'); }
      let y = tall - 4; JARS.forEach(([n, col, len], i) => { const left = s.fx[i] - s.t; if (left <= 0) return; c.fillStyle = 'rgba(35,18,47,.75)'; c.fillRect(3, y - 4.6, 30, 6.2); c.fillStyle = col; c.fillRect(3, y + .6, 30 * Math.min(1, left / (len * (1 + .12 * s.kit[4]))), 1); words(n, 5, y - .4, 3.6, col); y -= 7.5; });
      pops.forEach((q, i) => { c.globalAlpha = Math.min(1, 3 - q.age / .4); words(q.text + (q.n > 1 ? ' ×' + q.n : ''), 50, tall * .3 - q.age * 5 - (pops.length - 1 - i) * 7, 6, q.col, 'center'); }); c.globalAlpha = 1;
      const left = limit(p, s) - s.t; if (going && left < 5.05 && left > 0) { c.globalAlpha = .5; words(String(Math.ceil(left)), 50, tall * .62, 26, '#fff', 'center'); c.globalAlpha = 1; }
      if (!going && !G.won) { c.fillStyle = 'rgba(35,18,47,.7)'; c.fillRect(0, tall * .4, 100, tall * .13); words(s.t ? 'Paused. Drag to carry on' : 'Drag to start', 50, tall * .478, 6, '#fff', 'center'); }
    }
    function jump() { if (G.won || !G.alive()) return; going = true; if (lunge(p, G.s)) { const o = G.s.holes[0]; if (!still) dust.push({ x: o.x, y: o.y, r: radius(p, o), col: '#fff', age: 0 }); button(); } }
    /** The Lunge button fills up again as it recovers. */
    function button() {
      if (!p.lunge || G.won) return; const s = G.s, rest = REST * (1 - .1 * s.kit[5]), f = Math.max(0, Math.min(20, Math.ceil((s.holes[0].cool - s.t) / rest * 20))); if (f === shown) return; shown = f; let b = G.pad.firstChild;
      if (!b) { G.pad.innerHTML = '<button class="key lunge">Lunge</button>'; b = G.pad.firstChild; b.onpointerdown = e => { e.preventDefault(); jump(); }; b.onclick = e => { if (!e.detail) jump(); }; } // detail 0: pressed from a keyboard
      b.style.setProperty('--left', f * 5 + '%'); b.classList.toggle('wait', f > 0);
    }
    function step(dt) {
      const s = G.s;
      for (const [what, a, b, x, y] of tick(p, s, dt, steer[0], steer[1])) {
        if (what === 'eat') { const q = p.things[a][0]; if (!b) { s.ate = s.ate || {}; s.ate[q] = (s.ate[q] || 0) + 1; } if (!still && falls.length < 60) falls.push({ k: q, x, y, by: b, age: 0, turn: (a % 2 ? 1 : -1) * 1.2 }); if (!b && SIZE[q] >= 1.3) { pop(`Gulped a${/^[aeiou]/i.test(label(q)) ? 'n' : ''} ${label(q)}!`); shake = Math.min(1, SIZE[q] / 3); } else if (!b && RUNS[q]) pop(`Caught a ${label(q)}!`, '#b4e04a'); }
        else if (what === 'gulp') { if (!b) { pop(`Swallowed ${name(a).replace('The', 'the')}!`, rim(a)); shake = .8; } else if (!a) { steer = [0, 0]; base = null; pop(`${name(b)} got you!`, '#ff8a9a'); shake = 1; } }
        else if (what === 'jar') { pop(JARS[a][0] + '!', JARS[a][1]); if (!still) dust.push({ x: b, y: x, r: .9, col: JARS[a][1], age: 0 }); }
      }
      G.secs = Math.floor(s.t); button();
      { const R = gape(p, s, 0) * (.92 + .02 * s.kit[2]), mega = s.fx[1] > s.t; if (reach < 0 || R < reach * .8) reach = R; else if (R > reach && !s.holes[0].out && !mega) { const L = [...new Set(p.things.map(t => t[0]))].filter(k => SIZE[k] > reach && SIZE[k] <= R && p.things.some((t, j) => t[0] === k && !s.gone[j])); reach = R; if (L.length) { const k = L.sort((a, b) => SIZE[b] - SIZE[a])[0]; L.forEach(k => { fresh[k] = blink + 5; }); if (SIZE[k] > .3) pop(`Now you fit ${label(k, 2)}!`, '#ffe27a'); } } }
      if (over(p, s)) { going = false; G.check(); if (G.won) G.pad.innerHTML = ''; } else if (s.t - said > .4 || s.t < said) { said = s.t; G.live(); }
    }
    (function loop(now) {
      if (!el.contains(cv)) return; requestAnimationFrame(loop); // stops once another screen takes over
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000 || 0)); last = now;
      if (!G.alive()) { going = false; return; }
      if (G.won && !falls.length && !pops.length && quit) return;
      if (going && !G.won) step(dt);
      const age = (L, t) => L.length ? L.filter(q => (q.age += dt) < t) : L; falls = age(falls, .4); pops = age(pops, 1.2); dust = age(dust, .5); paint(dt); quit = G.won;
    })(0);
    const stick = (x, y) => { const d = Math.hypot(x, y); return d < .12 ? [0, 0] : [x / Math.max(d, .7), y / Math.max(d, .7)]; };
    return {
      w: VW, h: VH, draw() { quit = false; shown = -1; button(); }, step: (dt, x, y) => { steer = [x, y]; going = true; step(dt); }, tap: jump, second: jump,
      drag(x, y, x0, y0, first) {
        if (first) base = [x0, y0]; else if (!base) base = [x, y]; going = true;
        const dx = x - base[0], dy = y - base[1], d = Math.hypot(dx, dy); if (d > 1.3) { base[0] = x - dx / d * 1.3; base[1] = y - dy / d * 1.3; } // the stick follows your thumb
        steer = stick(x - base[0], y - base[1]); return true;
      },
      drop() { steer = [0, 0]; base = null; },
      steer(x, y) { const d = Math.hypot(x, y) || 1; steer = [x / d, y / d]; if (x || y) going = true; }, key(k) { if (k !== ' ') return false; jump(); return true; }
    };
  }
});
ZOG.get('gravegulp').parts = { tick, over, done, won, radius, gape, order, feet, autopilot, lunge, start, tour, limit, SIZE, MASS, KIND, KIT, LV, TOWNS, JARS };
}
