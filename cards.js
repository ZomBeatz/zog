/* The playing cards that ZOG's card games share, all drawn here. A card is 1 wide and TALL high, with its corner at x y. */
ZOG.deck = (() => {
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], SUITS = ['spades', 'hearts', 'clubs', 'diamonds'], called = r => ({ 0: 'ace', 10: 'jack', 11: 'queen', 12: 'king' })[r] || RANKS[r], say = (u, r) => `the ${called(r)} of ${SUITS[u]}`;
const PIP = [
  'M0-.48C.1-.27.44-.1.44.13.44.35.17.41.05.22Q.06.4.17.47H-.17Q-.06.4-.05.22C-.17.41-.44.35-.44.13-.44-.1-.1-.27 0-.48z',
  'M0 .46C-.1.24-.46.05-.46-.2-.46-.5-.09-.52 0-.25.09-.52.46-.5.46-.2.46.05.1.24 0 .46z',
  'M0-.48a.225.225 0 0 1 .175.367A.225.225 0 1 1 .06.17Q.07.4.18.47H-.18Q-.07.4-.06.17A.225.225 0 1 1-.175-.113.225.225 0 0 1 0-.48z',
  'M0-.49Q.14-.2.37 0 .14.2 0 .49-.14.2-.37 0-.14-.2 0-.49z'
], BLACK = '#20222b', RED = '#c9202e', FOUR = [BLACK, RED, '#1b7a3d', '#2a5fc4'];
const pip = (k, u, col, x, y, z) => { k.save(); k.translate(x, y); k.scale(z, z); k.fillStyle = col; k.fill(ZOG.path(PIP[u])); k.restore(); };
const box = (k, x, y, w, h, r, col, line, t) => { k.beginPath(); k.roundRect(x, y, w, h, r); if (col) { k.fillStyle = col; k.fill(); } if (line) { k.strokeStyle = line; k.lineWidth = t; k.stroke(); } };
const TALL = 1.45, CARD = [0, 0, 1, TALL], BOLD = '700 100px Roboto,system-ui,sans-serif', letter = (k, t, x, y, z, col, most) => { k.save(); k.translate(x, y); k.scale(z / 100, z / 100); k.font = BOLD; k.fillStyle = col; k.fillText(t, 0, 0, most * 100 / z); k.restore(); };
/** The jack, queen and king: a head and shoulders in a frame. */
function court(k, r, col) {
  const shape = (d, f) => { k.fillStyle = f; k.fill(ZOG.path(d)); }, gold = '#e9b23c', skin = '#f4cda5', hair = ['#8a4b22', '#d99a3a', '#7d7f88'][r - 10];
  k.save(); k.translate(.5, .95); box(k, -.35, -.42, .7, .84, .05, '#f6eeda', col, .025); k.beginPath(); k.roundRect(-.335, -.405, .67, .81, .04); k.clip();
  if (r === 11) shape('M-.2-.12Q-.2-.3 0-.3.2-.3.2-.12L.23.2H-.23z', hair); else shape('M-.16-.1Q-.17-.28 0-.28.17-.28.16-.1L.17.06H-.17z', hair);
  shape('M-.34.42Q-.34.14-.1.12L0 .2.1.12Q.34.14.34.42z', col); shape('M-.11.11L0 .24.11.11.15.17 0 .33-.15.17z', gold); shape('M-.06.0H.06V.13L0 .2-.06.13z', '#e3b388'); shape(ZOG.oval(0, -.06, .125, .15), skin);
  if (r === 12) shape('M-.13-.04Q0 .02.13-.04.13.17 0 .19-.13.17-.13-.04zM-.05.03H.05V.05H-.05z', hair); k.fillStyle = '#3a2a22'; k.beginPath(); k.arc(-.045, -.075, .016, 0, 7); k.arc(.045, -.075, .016, 0, 7); k.fill(); if (r < 12) { k.strokeStyle = '#a8503f'; k.lineWidth = .018; k.beginPath(); k.arc(0, -.005, .035, .3, 2.84); k.stroke(); }
  if (r === 10) { shape('M-.19-.17Q-.2-.32.02-.33.2-.33.18-.17z', col); shape('M-.2-.19H.19V-.145H-.2z', gold); shape('M.1-.24Q.2-.42.3-.36.24-.24.12-.2z', gold); } else if (r === 11) { shape('M-.15-.17L-.17-.31-.08-.24 0-.37.08-.24.17-.31.15-.17z', gold); k.fillStyle = col; k.beginPath(); k.arc(0, -.235, .022, 0, 7); k.fill(); } else { shape('M-.17-.15L-.2-.36-.09-.26 0-.4.09-.26.2-.36.17-.15z', gold); shape('M-.17-.2H.17V-.165H-.17z', col); }
  k.restore();
}
/** One card, face up: u = its suit, r = its rank from 0 (ace) to 12 (king), four = a color of its own for every suit, tag = a small number in the corner under the letter, fan = the suit close to the letter, for hands where the next card covers the rest. */
const face = (c, u, r, x, y, four, tag, fan) => { const col = four ? FOUR[u] : u & 1 ? RED : BLACK; ZOG.sprite(c, `spf${four ? 4 : ''}${u}-${r}${tag ? '-' + tag : ''}${fan ? 'f' : ''}`, CARD, x, y, 1, k => {
  box(k, .015, .015, .97, TALL - .03, .1, '#fffefa', '#8d9490', .025); letter(k, RANKS[r], .07, .41, .46, col, fan ? .37 : .5); k.font = BOLD; pip(k, u, col, ...(fan ? [.24 + Math.min(.37, k.measureText(RANKS[r]).width * .0046), .26, .28] : [.765, .26, .36])); if (r > 9) court(k, r, col); else pip(k, u, col, .5, .95, .68); if (tag) { k.fillStyle = '#e9e2cf'; k.beginPath(); k.roundRect(.07, .5, .4, .3, .07); k.fill(); letter(k, String(tag), .1, .65, .29, '#4a4436', .34); } }); };
/** The back of a card, in two colors. */
const rear = (c, x, y, col = '#274f9e', line = '#6f97dd') => ZOG.sprite(c, 'spback' + col, CARD, x, y, 1, k => { box(k, .015, .015, .97, TALL - .03, .1, '#fffefa', '#8d9490', .025); k.save(); k.beginPath(); k.roundRect(.08, .08, .84, TALL - .16, .06); k.fillStyle = col; k.fill(); k.clip(); k.strokeStyle = line; k.lineWidth = .022; k.beginPath(); for (let i = -8; i < 16; i++) { k.moveTo(i * .14, 0); k.lineTo(i * .14 + TALL, TALL); k.moveTo(i * .14, 0); k.lineTo(i * .14 - TALL, TALL); } k.stroke(); k.restore(); });
/** A frame around a card, or around a pile of them that's h tall. */
const ring = (c, x, y, col, h = TALL, t = .1) => box(c, x - .02, y - .02, 1.04, h + .04, .12, null, col, t);
return { RANKS, SUITS, PIP, BLACK, RED, FOUR, TALL, CARD, called, say, pip, box, letter, court, face, rear, ring };
})();
