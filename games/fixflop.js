/* Fixflop: the freezing cottage from the ads. Pick the right tool at the right time, and enjoy what happens when you don't. */
{
const { int, shuffle, brag, move, shake } = ZOG;
/* Every job: what's wrong, the tool that fixes it, what you see when it works, and what goes wrong if you do it before another job.
   Every "before" has to be something you could have thought of yourself by looking at the cottage. Where people would think either way (the cat or the soup first?), both are fine.
   In the dark nobody can work indoors. The chimney and the roof are outside. */
const JOBS = {
  window: { wrong: 'The window is broken.', tool: 'Boards', yes: 'Boarded up. The wind stays outside now.', first: { lamp: 'Ow! In the dark, the hammer found your thumb.' } },
  nest: { wrong: "There's a nest in the chimney.", tool: 'Long broom', yes: 'The nest is safely in a tree, and the chimney is clear.', first: {} },
  pipe: { wrong: 'The pipe is leaking.', tool: 'Wrench', yes: 'One good twist and the leak stops.', first: { lamp: "You can't see the pipe in the dark. You tightened the doorknob." } },
  roof: { wrong: "There's a hole in the roof.", tool: 'Roof patch', yes: 'No more snow in the living room.', first: {} },
  puddle: { wrong: 'The floor is flooded.', tool: 'Mop', yes: 'Dry as a biscuit.', first: { lamp: 'It was so dark that you mopped the cat.', pipe: 'You mopped it up, and the pipe filled it right back in.', roof: 'You mopped it up, and more snow fell in and melted.' } },
  lamp: { wrong: "It's pitch dark.", tool: 'Light bulb', yes: 'Let there be light!', first: {} },
  logs: { wrong: 'The fireplace is empty.', tool: 'Logs', yes: 'The logs are stacked and ready.', first: { lamp: 'You stacked the logs in the dark. On Grandma.', puddle: "The logs are standing in water now. Wet wood won't burn." } },
  fire: { wrong: "The fire isn't lit.", tool: 'Matches', yes: 'Whoosh! A real fire at last.', first: { lamp: 'The match went out before you found the fireplace in the dark.', logs: "There's nothing in the fireplace to burn.", puddle: 'The logs are standing in water. They only hissed.', window: 'The wind blew the match straight out.', nest: 'Smoke everywhere! Something is blocking the chimney.' } },
  cat: { wrong: 'The cat is hungry.', tool: 'Fish', yes: 'The cat forgives everyone.', first: { lamp: 'You tripped over the cat in the dark. It ran off with your sock.' } },
  soup: { wrong: 'Everyone is hungry.', tool: 'Soup pot', yes: 'Hot soup all round.', first: { lamp: 'In the dark, the soup went everywhere but the bowls.', fire: 'Cold soup. Grandma is not impressed.' } },
  cold: { wrong: 'Grandma is shivering.', tool: 'Blanket', yes: 'Grandma is as snug as a bug.', first: { lamp: 'It was so dark that you tucked in the cat.', roof: 'Snow fell on the blanket. Now it is a cold, wet blanket.' } }
};
/** A sensible way through, for the hints: light, then what lets the weather and the water in, then warmth, then food. */
const PLAN = ['lamp', 'nest', 'roof', 'window', 'pipe', 'puddle', 'cold', 'logs', 'fire', 'cat', 'soup'];
const DUDS = { Fan: 'A fan. In a snowstorm. Really?', Ice: "They've got plenty of ice already.", Umbrella: "It's bad luck indoors, and no use either.", Banana: 'Somebody slipped on it.', Balloon: 'Pop. Was that the whole plan?', Sunglasses: 'Very stylish. Still freezing.', Trumpet: 'Loud. Not helpful. The cat left.', 'Rubber duck': 'It squeaked. Nothing else happened.', Cactus: 'Ouch. Why would you do that?' };
const LV = { easy: { n: 5, duds: 3, links: 2 }, medium: { n: 7, duds: 3, links: 5 }, hard: { n: 9, duds: 5, links: 7 }, expert: { n: 10, duds: 5, links: 8 } }, LIVES = 3;
const ID = Object.keys(JOBS), of = tool => ID.find(j => JOBS[j].tool === tool);
/** The job that has to come before this one, if any. */
const early = (p, s, j) => Object.keys(JOBS[j].first).find(k => p.jobs.includes(k) && !s.d.includes(k));
const start = () => ({ d: [], x: [], bad: 0, m: '' }), won = (p, s) => s.d.length === p.jobs.length;
function use(p, s, tool) { const j = of(tool); if (!j) { s.x.push(tool); s.bad++; s.m = DUDS[tool]; return false; } const k = early(p, s, j); if (k) { s.bad++; s.m = JOBS[j].first[k]; return false; } s.d.push(j); s.m = JOBS[j].yes; return true; }
function make(r, level) {
  const L = LV[level], jobs = shuffle(r, ID.slice()).slice(0, L.n), links = jobs.reduce((t, j) => t + Object.keys(JOBS[j].first).filter(k => k !== 'lamp' && jobs.includes(k)).length, 0); // the dark doesn't count, or the hard ones would all be dark
  if (links < L.links || !jobs.includes('fire') && Object.keys(JOBS.fire.first).some(k => k !== 'lamp' && jobs.includes(k))) return null; // with a flood, a nest or a broken window, there can't be a fire burning already
  return { jobs, tools: shuffle(r, [...jobs.map(j => JOBS[j].tool), ...shuffle(r, Object.keys(DUDS)).slice(0, L.duds)]) };
}

/* ---------- Looks ---------- */
const ICON = { // each about one unit across, around 0 0
  Boards: '<path d="M-.45-.3H.45V-.08H-.45zM-.45.08H.45V.3H-.45z" fill="#c98a4a"/><path d="M-.34-.19h.01M.34-.19h.01M-.34.19h.01M.34.19h.01" stroke="#5d3a22" stroke-width=".09" stroke-linecap="round"/>',
  'Long broom': '<path d="M-.42.42L.18-.18" stroke="#a9713f" stroke-width=".1" stroke-linecap="round"/><path d="M.08-.28L.28-.08.5-.22Q.42-.42.22-.5z" fill="#f2c45a"/>',
  Wrench: '<path d="M-.4.4L.14-.14" stroke="#7c869c" stroke-width=".18" stroke-linecap="round"/><path d="M.06-.1A.26.26 0 0 1 .3-.48L.22-.26.32-.2.46-.38A.26.26 0 0 1 .12-.02z" fill="#7c869c"/>',
  'Roof patch': '<path d="M-.44-.28H.44V.3H-.44z" fill="#a8433f"/><path d="M-.44-.08H.44M-.44.12H.44M-.15-.28V-.08M.2-.08V.12M-.15.12V.3" stroke="#6e2523" stroke-width=".05"/>',
  Mop: '<path d="M.36-.46L-.08.1" stroke="#a9713f" stroke-width=".1" stroke-linecap="round"/><path d="M-.2 0L.06.2Q.05.4-.1.44-.4.48-.44.36-.4.1-.2 0z" fill="#e4eaf5"/><path d="M-.2.14L-.3.42M-.06.2L-.12.44" stroke="#9fb0cc" stroke-width=".05"/>',
  'Light bulb': '<circle cy="-.12" r=".32" fill="#ffe27a"/><path d="M-.14.14H.14V.4H-.14z" fill="#9aa3b2"/><path d="M-.1 0L0-.18.1 0" stroke="#c98a1a" stroke-width=".05" fill="none"/>',
  Logs: '<path d="M-.42 0H.26V.3H-.42z" fill="#8a5733"/><circle cx=".28" cy=".15" r=".15" fill="#e8c088"/><path d="M-.3-.32H.36V-.02H-.3z" fill="#a9713f"/><circle cx=".36" cy="-.17" r=".15" fill="#f2d3a0"/>',
  Matches: '<path d="M-.4-.12H.26V.36H-.4z" fill="#d9433b"/><path d="M-.4 0H.26V.12H-.4z" fill="#fff"/><path d="M-.05-.12L.3-.36" stroke="#e8c088" stroke-width=".08" stroke-linecap="round"/><circle cx=".33" cy="-.38" r=".09" fill="#7a2320"/>',
  Fish: '<path d="M-.14 0Q.12-.32.44 0 .12.32-.14 0L-.42-.22V.22z" fill="#4f9fd9"/><circle cx=".26" cy="-.05" r=".05" fill="#16202a"/>',
  'Soup pot': '<path d="M-.36-.1H.36V.24Q.36.38.22.38H-.22Q-.36.38-.36.24z" fill="#4b5d80"/><path d="M-.42-.18H.42V-.06H-.42z" fill="#6f83ab"/><path d="M-.14-.28q-.08-.1 0-.18M.12-.28q-.08-.1 0-.18" stroke="#8fa3c8" stroke-width=".06" fill="none" stroke-linecap="round"/>',
  Blanket: '<rect x="-.4" y="-.32" width=".8" height=".64" rx=".1" fill="#c2255c"/><path d="M-.4-.1H.4M-.4.12H.4M-.14-.32V.32M.14-.32V.32" stroke="#ffb3cd" stroke-width=".06"/>',
  Fan: '<circle cy="-.1" r=".34" fill="#d5deee"/><path d="M0-.1Q-.06-.4.14-.38.2-.2 0-.1zM0-.1Q.28 0 .16.16-.02.14 0-.1zM0-.1Q-.24.08-.3-.1-.2-.26 0-.1z" fill="#3d84e0"/><path d="M-.2.42H.2L.06.26H-.06z" fill="#7c869c"/>',
  Ice: '<path d="M-.38-.1L-.06-.28.28-.14.24.26-.08.4-.36.24z" fill="#aee0f5"/><path d="M-.38-.1L-.06.02.28-.14M-.06.02L-.08.4" stroke="#fff" stroke-width=".05" fill="none"/>',
  Umbrella: '<path d="M-.44 0A.44.42 0 0 1 .44 0Q.3-.1.15 0 0-.1-.15 0-.3-.1-.44 0z" fill="#9a5bd0"/><path d="M0-.04V.34Q0 .44.12.4" stroke="#5d3a22" stroke-width=".07" fill="none" stroke-linecap="round"/>',
  Banana: '<path d="M-.4-.2Q-.2.24.4.1.3.4-.06.34-.42.24-.4-.2z" fill="#ffd23f"/><path d="M-.42-.26h.08v.1h-.08z" fill="#7a5a1a"/>',
  Balloon: '<ellipse cy="-.14" rx=".28" ry=".32" fill="#ff5b7f"/><path d="M0 .18Q.1.3 0 .46" stroke="#5d3a22" stroke-width=".04" fill="none"/><path d="M-.05.17H.05L0 .1z" fill="#c2255c"/>',
  Sunglasses: '<path d="M-.46-.1H.46" stroke="#16121f" stroke-width=".07"/><rect x="-.42" y="-.12" width=".34" height=".28" rx=".1" fill="#16121f"/><rect x=".08" y="-.12" width=".34" height=".28" rx=".1" fill="#16121f"/>',
  Trumpet: '<path d="M-.44-.06H.1L.42-.28V.28L.1.06H-.44z" fill="#f2b52e"/><path d="M-.2-.06V-.22M-.06-.06V-.22" stroke="#a87414" stroke-width=".08"/><path d="M-.24.06Q-.24.24-.1.24T.04.06" stroke="#a87414" stroke-width=".07" fill="none"/>',
  'Rubber duck': '<path d="M-.4.06Q-.38.36-.02.36.36.36.36.06.2.12.1.02-.2.12-.4.06z" fill="#ffd23f"/><circle cx=".1" cy="-.14" r=".22" fill="#ffd23f"/><path d="M.28-.16L.48-.1.28-.02z" fill="#ff8a2a"/><circle cx=".15" cy="-.2" r=".04" fill="#16202a"/>',
  Cactus: '<path d="M-.1.2V-.3A.1.1 0 0 1 .1-.3V.2zM-.34-.12V.02Q-.34.1-.24.1H-.1V0H-.2V-.12A.07.07 0 0 0-.34-.12zM.34-.22V-.06Q.34.02.24.02H.1V-.08H.2V-.22A.07.07 0 0 1 .34-.22z" fill="#3fae5a"/><path d="M-.22.18H.22L.16.44H-.16z" fill="#c9693a"/>'
};
const flake = 'M-.1 0H.1M0-.1V.1M-.07-.07L.07.07M-.07.07L.07-.07';
/** The cottage, 10 wide and 6.6 tall. on(job) says whether that problem is still there. */
function room(on) {
  const cozy = !on('fire'), face = on('cold') ? '#a9c4e0' : '#f2c49b';
  return `<rect width="10" height="6.6" rx=".4" fill="#2f4a78"/><path d="${[[.5, .5], [1.6, 1.3], [8.9, .6], [9.5, 1.7], [.4, 2], [2.4, .4], [7, .35]].map(([x, y]) => `M${x} ${y}m-.1 0h.2m-.1-.1v.2`).join('')}" stroke="#fff" stroke-width=".05" stroke-linecap="round"/>`
    + `<path d="M7.2.5H8.3V2.4H7.2z" fill="#a85a42"/><path d="M7.1.35H8.4V.65H7.1z" fill="#7d3f2d"/>${on('nest') ? '<path d="M7.1.4Q7.75.75 8.4.4L8.2.05H7.3z" fill="#a9713f"/><circle cx="7.75" cy="-.02" r=".22" fill="#4f9fd9"/><path d="M7.94-.05L8.16.02 7.94.09z" fill="#ffb52e"/><circle cx="7.8" cy="-.07" r=".04" fill="#16202a"/>' : cozy ? '<path d="M7.75.2q-.16-.12 0-.24t0-.24" stroke="#dfe6f2" stroke-width=".2" fill="none" stroke-linecap="round" opacity=".8"/>' : ''}`
    + `<path d="M.9 2.5H9.1V6.2H.9z" fill="${cozy ? '#f0cfa0' : '#c9bfae'}"/><path d="M.3 2.65L5 .75 9.7 2.65 9.5 2.95H.5z" fill="#b8483f"/><path d="M.3 2.65L5 .75 9.7 2.65 9.62 2.4 5 .5.38 2.4z" fill="#fff"/>${on('roof') ? '<path d="M3 1.55L3.7 1.35 4.1 1.7 3.9 2.25 4.3 2.95H2.9L3.1 2.3 2.7 2z" fill="#2f4a78"/>' + `<path d="${[[3.4, 1.9], [3.6, 2.7], [3.3, 3.4], [3.7, 4], [3.4, 4.6]].map(([x, y]) => `M${x - .1} ${y}h.2m-.1-.1v.2`).join('')}" stroke="#fff" stroke-width=".06" stroke-linecap="round"/>` : ''}`
    + `<path d="M.9 6.05H9.1V6.6H.9z" fill="#8a5a3c"/>`
    + `<rect x="1.3" y="3.3" width="1.5" height="1.3" fill="#2f4a78" stroke="#7d4a34" stroke-width=".14"/>${on('window') ? '<path d="M1.4 3.4L1.9 3.7 1.7 4 1.4 3.95zM2.7 3.4L2.3 3.75 2.7 3.9zM2.7 4.5L2.4 4.2 2.1 4.5z" fill="#bfe3f5"/><path d="M1.7 4.05h1.9q.3 0 .3-.22M1.9 4.3h2.4q.3 0 .3.2" stroke="#fff" stroke-width=".08" fill="none" stroke-linecap="round"/>' : '<path d="M1.2 3.4L2.9 3.65V3.95L1.2 3.7zM1.2 4.15L2.9 4V4.3L1.2 4.45z" fill="#c98a4a"/>'}`
    + `<path d="M.9 5H1.5V5.5H.9z" fill="#7c869c"/><path d="M1.35 4.9H1.7V5.6H1.35z" fill="#5d667a"/>${on('pipe') ? '<path d="M1.7 5.15Q2.2 5.1 2.3 6" stroke="#4fb3e8" stroke-width=".16" fill="none" stroke-linecap="round"/>' : ''}`
    + `<path d="M6.6 3.7H8.9V6.05H6.6z" fill="#a85a42"/><path d="M6.4 3.5H9.1V3.8H6.4z" fill="#7d3f2d"/><path d="M7 6.05V4.7Q7 4.2 7.75 4.2T8.5 4.7V6.05z" fill="#2a1f28"/>${on('logs') ? '' : '<path d="M7.15 5.8H8.35V6H7.15z" fill="#8a5733"/><path d="M7.3 5.6H8.2V5.8H7.3z" fill="#a9713f"/>'}${cozy ? '<path d="M7.75 4.6Q8.45 5.2 8.1 5.75H7.4Q7.05 5.2 7.4 5 7.6 5 7.75 4.6z" fill="#ff8a2a"/><path d="M7.75 5.1Q8.1 5.45 7.92 5.75H7.58Q7.4 5.45 7.75 5.1z" fill="#ffe27a"/>' : ''}`
    + `<path d="M5.6 2.95V3.3" stroke="#3b3340" stroke-width=".07"/><path d="M5.2 3.6Q5.25 3.25 5.6 3.25T6 3.6z" fill="#3b3340"/>${on('lamp') ? '' : '<circle cx="5.6" cy="3.68" r=".15" fill="#fff3b0"/><path d="M5.2 3.62L4 6H7.200L6 3.62z" fill="#fff3b0" opacity=".28"/>'}`
    + `<path d="M3.700 4.700H6.100V6.050H3.700z" fill="#4f8a6a"/><path d="M3.500 5.100H3.950V6.050H3.500zM5.850 5.100H6.300V6.050H5.850z" fill="#3b6e53"/><g class="folk"><circle cx="4.450" cy="4.650" r=".34" fill="${face}"/><path d="M4.100 4.600A.36.36 0 0 1 4.800 4.600Q4.450 4.350 4.100 4.600z" fill="#e4e8f2"/><circle cx="4.450" cy="4.230" r=".15" fill="#e4e8f2"/><circle cx="5.400" cy="4.850" r=".28" fill="${face}"/><path d="M5.120 4.800A.29.29 0 0 1 5.680 4.800Q5.400 4.620 5.120 4.800z" fill="#7a4a2a"/><path d="M4.330 4.660h.01M4.570 4.660h.01M5.300 4.870h.01M5.500 4.870h.01" stroke="#1d2440" stroke-width=".08" stroke-linecap="round"/>${on('soup') || on('cold') ? '<path d="M4.340 4.840Q4.450 4.760 4.560 4.840M5.310 5.020Q5.400 4.950 5.490 5.020" stroke="#1d2440" stroke-width=".04" fill="none" stroke-linecap="round"/>' : '<path d="M4.320 4.780Q4.450 4.900 4.580 4.780M5.300 4.980Q5.400 5.080 5.500 4.980" stroke="#1d2440" stroke-width=".04" fill="none" stroke-linecap="round"/>'}<path d="M4.050 5.950V5.300Q4.050 5 4.450 5T4.850 5.300V5.950zM5.080 5.950V5.350Q5.080 5.120 5.400 5.120T5.720 5.350V5.950z" fill="#5b6fb0"/>${on('cold') ? '' : '<path d="M3.900 5.950V5.350Q3.950 5.100 4.450 5.150T5.850 5.300V5.950z" fill="#c2255c"/><path d="M3.900 5.600H5.850M4.500 5.150V5.950M5.150 5.180V5.950" stroke="#ffb3cd" stroke-width=".05"/>'}${on('soup') ? '' : '<path d="M4.600 5.350H5.200Q5.180 5.650 4.900 5.650T4.600 5.350z" fill="#fff"/><path d="M4.800 5.250q-.08-.1 0-.2M5 5.250q-.08-.1 0-.2" stroke="#fff" stroke-width=".05" fill="none"/>'}</g>`.replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1')
    + `<g transform="translate(2.75 5.95)"><path d="M-.4 0Q-.45-.45 0-.45T.35 0z" fill="#e8963c"/><circle cx=".3" cy="-.5" r=".24" fill="#e8963c"/><path d="M.1-.6L.12-.88.32-.7zM.32-.7L.5-.88.52-.58z" fill="#e8963c"/><path d="M-.38-.05Q-.75-.1-.62-.5" stroke="#e8963c" stroke-width=".12" fill="none" stroke-linecap="round"/>${on('cat') ? '<path d="M.18-.52l.1.05M.44-.52l-.1.05" stroke="#1d2440" stroke-width=".05" stroke-linecap="round"/><ellipse cx=".31" cy="-.36" rx=".07" ry=".06" fill="#7a2320"/>' : '<path d="M.17-.5q.05-.06.1 0M.35-.5q.05-.06.1 0M.26-.4q.05.05.1 0" stroke="#1d2440" stroke-width=".04" fill="none" stroke-linecap="round"/>'}</g>`
    + (on('puddle') ? '<path d="M.9 5.95Q1.800 5.700 2.900 5.900T5.200 5.880 7.200 5.920 9.100 5.900V6.350H.9z" fill="#4fb3e8" opacity=".8"/>'.replace(/(\.\d)00/g, '$1') : '') + (on('lamp') ? '<path d="M.9 2.95H9.1V6.6H.9z" fill="#10162e" opacity=".5"/>' : '');
}

ZOG.add({
  id: 'fixflop', name: 'Fixflop', kind: 'Which tool?', noUndo: true, retry: true, unit: 'cottage',
  goal: "Grandma's cottage is freezing, and the ad always picks the wrong tool. Can you fix everything in an order that makes sense?",
  theme: { bg: '#24395f', rise: '#34507f', line: '#5674ab', text: '#f2f7ff', dim: '#bccdea', hot: '#ffb52e', ink: '#1a2745' },
  art: `<g transform="translate(-14 -2) scale(14.8)">${room(j => ['window', 'fire', 'cold', 'soup'].includes(j))}</g>`,
  rules: ['Tap a tool to use it. Each real problem has one tool that fixes it.', 'The order matters, and common sense gets you there. If it\'s dark, light comes first, because nobody can work indoors in the dark. The chimney and the roof are outside.', 'Mopping is no use while the pipe still leaks, and a match won\'t stay lit in the wind.', 'When two things don\'t get in each other\'s way, either one can go first.', 'Some of the tools are no help at all.', 'Three wrong picks and it\'s over, just like in the ad. The difference is that you can try again.', 'Look closely at the cottage. Everything that\'s wrong is in the picture.'],
  levels: Object.fromEntries(Object.entries(LV).map(([k, v]) => [k, { name: k[0].toUpperCase() + k.slice(1), info: `${v.n} problems, ${v.n + v.duds} tools` }])),
  make, start, won, rate: (p, s) => [Math.max(1, 3 - s.bad), 'Not one wrong pick gets you all three stars.'],
  extra: (p, s) => (s.bad ? `${ZOG.many(s.bad, 'wrong pick')}. ` : 'Not one wrong pick! ') + brag(p),
  lost: (p, s) => s.bad >= LIVES && !won(p, s) && `${s.m} That's three wrong picks, which is exactly how the ad ends.`,
  status: (p, s) => s.m ? `${s.m}${won(p, s) ? '' : ` ${p.jobs.length - s.d.length} to go.`}` : `${p.jobs.length} things are wrong here. What would you fix first?`,
  hint(p, s) { const j = PLAN.find(j => p.jobs.includes(j) && !s.d.includes(j) && !early(p, s, j)), next = p.jobs.filter(k => !s.d.includes(k) && JOBS[k].first[j]).length; return { tool: JOBS[j].tool, label: 'Use it', text: `${JOBS[j].wrong} Nothing gets in the way of fixing that now${next ? `, and ${next === 1 ? 'another job has' : `${next} other jobs have`} to wait for it` : ''}. Use the ${JOBS[j].tool.toLowerCase()}.`, act: s => { use(p, s, JOBS[j].tool); } }; },
  view(G) {
    const { p, el } = G, n = p.tools.length, per = n > 12 ? 5 : 4, rows = Math.ceil(n / per), cw = 10 / per, ch = 1.95, top = 7.15, H = top + rows * ch; let old = null;
    el.innerHTML = `<svg viewBox="0 0 10 ${H}"><g class="room"></g><g class="lives"></g><g class="tools"></g></svg>`; const $ = c => el.querySelector(c), cell = i => [(i % per + .5) * cw, top + (Math.floor(i / per) + .5) * ch];
    return {
      w: 10, h: H,
      draw() {
        const s = G.s, h = G.hint; $('.room').innerHTML = room(j => p.jobs.includes(j) && !s.d.includes(j));
        $('.lives').innerHTML = Array.from({ length: LIVES }, (_, i) => { const off = i >= LIVES - s.bad; return `<path transform="translate(${8.35 + i * .55} 6.32) scale(.46)" d="${ZOG.MARKS[6]}" fill="${off ? '#5b4a44' : '#ff5b7f'}"/>`; }).join('');
        $('.tools').innerHTML = p.tools.map((t, i) => { const [x, y] = cell(i), used = s.d.includes(of(t)) || s.x.includes(t), lit = h && h.tool === t, size = t.length > 10 && per > 4 ? .27 : t.length > 9 ? .3 : .36; return `<g opacity="${used ? .3 : 1}"><rect x="${x - cw / 2 + .08}" y="${y - ch / 2 + .08}" width="${cw - .16}" height="${ch - .16}" rx=".25" fill="${lit ? '#ffd23f' : '#eaf2ff'}"/><g transform="translate(${x} ${y - .22}) scale(1.12)">${ICON[t]}</g><text x="${x}" y="${y + .7}" text-anchor="middle" font-size="${size}" font-weight="700" fill="#1a2745">${t}</text></g>`; }).join('');
        if (old && s.bad > old.bad) shake($('.room')); if (old && s.d.length > old.d.length) move($('.room'), [{ opacity: .55 }, { opacity: 1 }], 350); old = { bad: s.bad, d: s.d.slice() };
        if (p.jobs.includes('cold') && !s.d.includes('cold') && !ZOG.still()) $('.folk').animate([{ transform: 'translateX(-.03px)' }, { transform: 'translateX(.03px)' }], { duration: 90, iterations: Infinity, direction: 'alternate' });
      },
      tap(x, y) { if (y < top) return; const i = Math.floor((y - top) / ch) * per + Math.floor(x / cw), t = p.tools[i]; if (!t || G.s.d.includes(of(t)) || G.s.x.includes(t)) return; G.commit(s => { use(p, s, t); }); }
    };
  }
});
ZOG.get('fixflop').parts = { use, early, JOBS, DUDS, of, PLAN };
}
