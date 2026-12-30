// Today's challenge: one a day, the same for everybody. Nothing is drawn here.
// Every one of them counts a single thing, and three amounts of it are worth one, two and three stars.
// up: more is better. place: the smaller the better.
const place = g => g.me.done ? g.me.end : g.me.place, lines = g => g.stats.slings + g.stats.swings + g.stats.vines
export const DARES = {
  last: {icon: 'flag', name: 'Start in last place', say: 'They all start in front of us today. Let us pass every one of them.', rule: 'last', level: 1, place: 1, of: place, need: [6, 3, 1]},
  smash: {icon: 'knock', name: 'Send them flying', say: 'Hit back, throw, bowl! Today we count every car we send flying.', of: g => g.stats.smashes, need: {desert: [5, 9, 13], forest: [4, 7, 10], hills: [2, 5, 8], ice: [8, 14, 19], city: [4, 7, 10]}},
  dry: {icon: 'draft', name: 'No boost today', say: 'The tank is empty today! Stay behind them for the wind, and use my line.', rule: 'dry', place: 1, of: place, need: [6, 3, 1]},
  slide: {icon: 'slip', name: 'Glowing slides', say: 'Hold a turn until the wheels glow, then let go. Today we count those.', of: g => g.stats.drifts, need: {desert: [3, 6, 9], forest: [4, 8, 12], hills: [1, 3, 5], ice: [3, 6, 9], city: [1, 2, 3]}, one: 'line'},
  line: {icon: 'hook', name: 'Crafty’s line', say: 'Today I throw my line at everything!', of: lines, need: {desert: [3, 6, 9], forest: [4, 7, 10], hills: [2, 4, 7], ice: [2, 4, 6], city: [3, 6, 9]}},
  rush: {icon: 'flag', name: 'The fastest ones came', say: 'The fastest drivers came today. All of them want to win.', level: 2, place: 1, of: place, need: [5, 3, 1]},
  own: {}}
// every place has one that only happens there
const OWN = {
  desert: {icon: 'ring', name: 'Rings over the canyon', say: 'Fly through the rings today, cousin. I hold the wing!', of: g => g.stats.rings, need: [1, 2, 4]},
  forest: {icon: 'swing', name: 'Swing and ride', say: 'Logs on the river, ropes in the trees. Today we count them all.', of: g => g.stats.logs + g.stats.vines + g.stats.swings, need: [2, 4, 6]},
  hills: {icon: 'dive', name: 'Perfect dives', say: 'Dive on the way down, land on the far side. Today we count the perfect ones.', of: g => g.stats.dives, need: [1, 2, 4]},
  ice: {icon: 'whale', name: 'Whale to whale', say: 'Bounce right when we land on them. Today we count the good ones!', of: g => g.stats.hops, need: [1, 2, 3]},
  city: {icon: 'close', name: 'Close calls', say: 'Drive right past the traffic. The closer, the better. Today we count the close ones!', of: g => g.stats.close, need: [2, 4, 7]}}
// the city is not in the daily round yet
const PLACES = ['desert', 'forest', 'hills', 'ice'], KINDS = Object.keys(DARES)
export const dare = (kind, where) => { const d = kind === 'own' ? OWN[where] : DARES[kind]; return {...d, need: d.need[where] || d.need, kind, where} }
// a new one at midnight, wherever you are. 28 days go by before one comes back
export const today = (solo = false, now = new Date) => { const day = Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5), where = PLACES[day % 4], k = KINDS[day % 7], d = dare(k, where); return {...(solo && d.one ? dare(d.one, where) : d), day} }
export const stars = (d, g) => { const n = d.of(g); return d.need.filter(q => d.place ? n <= q : n >= q).length }
