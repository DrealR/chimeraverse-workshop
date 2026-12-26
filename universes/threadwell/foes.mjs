// Everything Tideworks sends besides the Great Siphon: cannon walkers, tankers, and Drought. And the well you are fighting over.
import {T, loft, blade, at, both, join, drum, metal, water, lamp} from './kit.mjs'
import {makeHero, DROUGHT} from './hero.mjs'
import {makeLeeches, leechStep} from './titan.mjs'
import {smooth, clamp} from './rules.mjs'
const box = (w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => at(new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz)
export const makeFoes = scene => {
  const iron = metal('#4a4d55', {rough: .48, grain: 2.4, worn: .8, rust: '#4a2413'}), dark = metal('#1d2026', {rough: .6, grain: 3, worn: .4, rust: '#2c1710'}), brass = metal('#a5793c', {rough: .36, grain: 3, worn: .6}), red = metal('#8c1f16', {rough: .5, grain: 3, worn: .7, rust: '#3a2018'}), eye = lamp('#ff3b1c', 7), fireM = new T.MeshBasicMaterial({color: new T.Color(4, 1.5, .5), transparent: true, opacity: .8}), sea = water({deep: '#0a5068', lit: '#5fe2ff', glow: 1.5, grain: 2, flow: 1})
  const kits = {}, put = (to, name, m, make) => { const q = new T.Mesh(kits[name] ||= join(make()), m); q.castShadow = q.receiveShadow = true; to.add(q); return q }, node = (to, x = 0, y = 0, z = 0) => { const g = new T.Group; g.position.set(x, y, z); to.add(g); return g }
  const leeches = makeLeeches(scene, 10)
  // cannon walker: a gun with legs that bend backward
  const gunners = Array.from({length: 10}, () => {
    const g = node(scene), top = node(g, 0, .55, 0); g.visible = false
    put(top, 'ga', iron, () => [loft([[1.05, .16, .16, 0, .1, 1.4], [.8, .62, .44, 0, .05, 1.6], [.1, .78, .58, 0, 0, 1.7], [-.75, .56, .46, 0, 0, 1.6], [-1.05, .3, .28, 0, 0, 1.4]], 16)].map(s => at(s, 0, 0, 0, Math.PI / 2)))
    put(top, 'gb', red, () => [both(at(blade([[-.8, -.1], [.5, -.25], [.95, .1], [.3, .5], [-.9, .42]], .12), .74, .1, 0, 0, 0, -.18)), box(.5, .1, 1.1, 0, .58, -.1, .06)])
    const gun = node(top, 0, -.1, .7); put(gun, 'gc', dark, () => [at(drum(.2, 1.7, 14), 0, 0, .75, Math.PI / 2), at(drum(.29, .34, 14), 0, 0, 1.5, Math.PI / 2), at(drum(.3, .5, 14), 0, 0, .1, Math.PI / 2)]); put(gun, 'gd', brass, () => [.5, .8, 1.1].map(z => at(new T.TorusGeometry(.23, .04, 6, 18), 0, 0, z)))
    const hot = new T.Mesh(new T.SphereGeometry(.2, 10, 8), new T.MeshBasicMaterial({color: '#000'})); hot.position.z = 1.66; gun.add(hot); put(top, 'ge', eye, () => [both(at(new T.SphereGeometry(.1, 8, 6), .3, .3, .82, 0, 0, .3, [1.7, .5, 1]))])
    const jar = new T.Mesh(new T.SphereGeometry(.4, 14, 10), sea); jar.position.set(0, .42, -.75); top.add(jar)
    const legs = [-1, 1].map(s => { const hip = node(g, s * .62, .35, 0), shin = node(hip, 0, -.72, -.42), foot = node(shin, 0, -.86, .42)
      put(hip, 'gf', iron, () => [at(drum(.24, .3, 12), 0, 0, 0, 0, 0, Math.PI / 2), at(loft([[.05, .17, .2, 0, 0, 1.5], [-.85, .13, .15, 0, 0, 1.5]], 10), 0, 0, 0, .53)]); put(shin, 'gg', dark, () => [at(drum(.17, .3, 12), 0, 0, 0, 0, 0, Math.PI / 2), at(loft([[.05, .13, .15, 0, 0, 1.5], [-.98, .09, .1, 0, 0, 1.5]], 10), 0, 0, 0, -.46)]); put(foot, 'gh', red, () => [box(.42, .12, .75, 0, .0, .12), box(.3, .16, .3, 0, .1, -.02)]); return {hip, shin, foot, s} })
    const burn = new T.Mesh(kits.gb2 ||= join(both(at(new T.ConeGeometry(.2, 1.3, 9), .45, -.75, -.2, Math.PI))), fireM); g.add(burn); return {g, top, gun, hot, legs, burn, walk: 0}
  })
  // airship: an iron hull with three glass tanks of stolen sea slung under it
  const ships = Array.from({length: 4}, () => {
    const g = node(scene), body = node(g); g.visible = false; const flat = (rows, n) => at(loft(rows, n), 0, 0, 0, Math.PI / 2)
    put(body, 'ta', iron, () => [flat([[13.4, .12, .12, 0, .3], [12, 1.1, 1, 0, .2], [8.5, 2.5, 2.2], [3, 3.2, 2.7], [-4, 3.1, 2.6], [-9, 2.1, 1.9, 0, -.1], [-12.4, .8, .8, 0, -.3], [-12.8, .3, .3, 0, -.3]], 22), box(1.7, .5, 17, 0, -2.6, 0)])
    put(body, 'tb', red, () => [at(blade([[-13.4, 5.4], [-9.6, 5], [-7.6, 1.4], [-12.4, .5]], .22), 0, 0, 0), both(at(blade([[-13.4, 5.8], [-9.8, 5.2], [-7.6, 1.6], [-12.4, .4]], .2), 0, 0, 0, 0, 0, Math.PI / 2 - .25)), loft([[1.1, .7, 1.6, 0, 0, 3], [.4, 1.2, 2.4, 0, 0, 3], [0, 1.3, 2.7, 0, 0, 3]], 14)].flat().map((s, i, l) => i === l.length - 1 ? at(s, 0, 2.3, 3.5) : s))
    put(body, 'td', brass, () => [-8.6, -4.4, 0, 4.4, 8.6].map(z => { const k = Math.abs(z) > 8 ? .8 : 1; return at(new T.TorusGeometry(z < -8 ? 2.25 : z > 8 ? 2.55 : 3.22, .13, 7, 32), 0, 0, z, 0, 0, 0, [1.01, .86, 1]) }))
    put(body, 'tc', dark, () => [-5.4, 0, 5.4].flatMap(z => [at(new T.TorusGeometry(1.95, .13, 7, 24), 0, -2.9, z), at(new T.TorusGeometry(1.95, .13, 7, 24), 0, -2.9, z, 0, Math.PI / 2), at(new T.TorusGeometry(1.95, .16, 7, 24), 0, -2.9, z, Math.PI / 2), at(drum(.6, .6, 12), 0, -4.8, z)]).concat(both(at(drum(.75, 2.6, 14, .9), 4.6, -.6, -5, Math.PI / 2)), both(box(2.2, .3, .7, 3.6, -.5, -5))))
    put(body, 'tf', eye, () => [both(at(new T.SphereGeometry(.24, 10, 8), 1.3, .3, 11.2, 0, 0, 0, [1, .6, 1.6])), at(new T.SphereGeometry(.2, 8, 6), 0, 5.5, -11.5)].flat())
    const tanks = [-1, 0, 1].map(k => { const m = new T.Mesh(new T.SphereGeometry(1.78, 24, 18), sea); m.position.set(0, -2.9, k * 5.4); body.add(m); return m }), fans = [-1, 1].map(s => { const f = node(body, s * 4.6, -.6, -6.5); put(f, 'tg', brass, () => [0, 1, 2, 3].map(i => box(.34, 2.5, .08, 0, 0, 0, 0, 0, i * .785))); return f }); return {g, body, tanks, fans}
  })
  const ace = makeHero(scene, DROUGHT); ace.g.visible = false; ace.g.scale.multiplyScalar(1.16)
  // the well: a stone throat with a capped iron head
  const well = node(scene), stone = new T.MeshStandardMaterial({color: '#6b5a4e', roughness: .95, flatShading: true}); well.visible = false
  put(well, 'wa', stone, () => Array.from({length: 14}, (_, i) => { const a = i * .4488; return box(.95, .75 + (i * 7 % 4) * .1, .6, Math.sin(a) * 2, .36, Math.cos(a) * 2, 0, a, (i * 5 % 3 - 1) * .05) }))
  put(well, 'wb', iron, () => [loft([[1.05, 1.25, 1.25, 0, 0, 1.3], [.85, 1.75, 1.75, 0, 0, 1.1], [.2, 1.8, 1.8]], 24), at(drum(.5, 1.5, 16, .38), 0, 1.7, 0), Array.from({length: 8}, (_, i) => at(drum(.12, .2, 8), Math.sin(i * .785) * 1.45, 1, Math.cos(i * .785) * 1.45))].flat()); put(well, 'wc', brass, () => [at(new T.TorusGeometry(.85, .09, 8, 28), 0, 2.6, 0, Math.PI / 2), box(1.7, .1, .12, 0, 2.6, 0), box(.12, .1, 1.7, 0, 2.6, 0)])
  const heart = new T.Mesh(new T.CylinderGeometry(.42, .52, .5, 20, 1, true), sea); heart.position.y = 1.35; heart.scale.set(1.2, 1, 1.2); well.add(heart)
  const jet = new T.Mesh(new T.CylinderGeometry(1.5, .55, 15, 24, 10, true).translate(0, 7.5, 0), water({deep: '#1d86a8', lit: '#d8fbff', glow: 1.5, grain: 6, flow: 14, side: T.DoubleSide})); jet.position.y = 1; jet.visible = false; well.add(jet); let up = 0
  const rockets = Array.from({length: 12}, () => { const m = new T.Mesh(kits.rk ||= join([at(drum(.09, .55, 8, .05), 0, 0, 0, Math.PI / 2)]), red); m.visible = false; scene.add(m); return m })
  return {ace, gunners, ships, well, clear: p => { for (const m of [...leeches, ...gunners]) if (m.g.visible && m.g.position.distanceTo(p) < 3.4) m.g.visible = false }, step: (g, dt, t) => {
    const of = k => g.leeches.filter(q => q.kind === k); leechStep(leeches, {leeches: of('leech'), t: g.t}, dt)
    const G = of('gunner'); gunners.forEach((m, i) => { const q = G[i]; m.g.visible = !!q; if (!q) return; const v = Math.hypot(q.v.x, q.v.z), fly = q.act === 'fly', aim = q.act === 'aim' ? clamp(q.at / .7) : 0; m.burn.visible = !!g.sky; m.burn.scale.y = .8 + Math.random() * .5; m.walk += dt * (g.sky ? 0 : v) * 1.5; m.g.position.set(q.p.x, q.p.y, q.p.z); m.g.rotation.set(fly ? Math.sin(q.reel * 9) * .7 : 0, q.yaw, fly ? Math.cos(q.reel * 7) * .5 : 0, 'YXZ'); m.g.scale.setScalar(1 + (q.lit || 0) * .07); m.top.position.y = .55 + Math.abs(Math.sin(m.walk)) * .12 * clamp(v / 4) - aim * .2; m.top.rotation.x = -(q.lit || 0) * .3
      m.hot.material.color.setRGB(9 * aim * aim, 2.4 * aim * aim, .7 * aim * aim); m.hot.scale.setScalar(.7 + aim * .8); m.gun.position.z = .7 - (q.act === 'aim' && q.at > .75 ? Math.max(0, .3 - ((q.at - .75) % .28)) : 0)
      for (const l of m.legs) { const s = Math.sin(m.walk + (l.s > 0 ? Math.PI : 0)), c = Math.max(0, Math.cos(m.walk + (l.s > 0 ? Math.PI : 0))), k = clamp(v / 4); l.hip.rotation.x = g.sky ? .9 + Math.sin(t * 3 + l.s) * .1 : fly ? .6 : -s * .5 * k - c * .3 * k; l.shin.rotation.x = g.sky ? -1 : fly ? -.7 : c * .7 * k; l.foot.rotation.x = -l.hip.rotation.x - l.shin.rotation.x } })
    const H = of('hauler'); ships.forEach((m, i) => { const q = H[i]; m.g.visible = !!q; if (!q) return; const k = q.act === 'sink' ? q.at : 0; m.g.position.set(q.p.x, q.p.y, q.p.z); m.g.rotation.set(q.act === 'ride' ? (q.tilt || 0) * .8 : k * .22, q.yaw, k * k * .09 + Math.sin(t * .7 + i) * .025 + Math.sin(t * 40) * .02 * (q.lit || 0), 'YXZ'); m.tanks.forEach((w, n) => { w.visible = q.pods[n] > 0; w.scale.setScalar(.72 + .28 * q.pods[n] / 140) }); for (const f of m.fans) f.rotation.z += dt * (k ? 4 : 22) })
    const A = of('ace')[0] || g.ally; ace.halo.color.set(g.ally ? '#7deeff' : '#ff5a36'); ace.g.visible = !!A; if (A) { ace.step(A.h, dt, t, {x: 4, z: 1, t}); ace.halo.intensity = 13 + ace.swing * 14 } else ace.halo.intensity = 0
    well.visible = !!(g.hasWell || g.plan.well) && g.scene?.kind !== 'rise'; up += ((g.phase === 'clear' || g.phase === 'won' ? 1 : 0) - up) * (1 - Math.exp(-dt * 2.4)); jet.visible = up > .02; jet.scale.set(.5 + up * .5, up, .5 + up * .5); jet.rotation.y = t * 2
    rockets.forEach((m, i) => { const r = g.rockets[i]; m.visible = !!r && r.t >= 0; if (m.visible) { m.position.set(r.p.x, r.p.y, r.p.z); m.lookAt(r.p.x + r.v.x, r.p.y + r.v.y, r.p.z + r.v.z) } })
  }}
}
