import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

import { tie_pull, step_gap, node_scale, sourceId } from './rattle/laws.mjs';
import { cases } from './rattle/cases.mjs';
import {
  makeCard,
  renameCard,
  treeStep,
  createMap,
  getHome,
  tieBetween,
  focus,
  release,
  verifyFocusView,
} from './attention.mjs';

test('Rattle laws match sourceId, cases.mjs, and pin every single one of 196,608 (u8, u8) pairs uniquely in ensures', () => {
  const rtSrc = readFileSync(new URL('./rattle/src/lib.rt', import.meta.url), 'utf8');
  const expectedHash = createHash('sha256').update(rtSrc).digest('hex');
  assert.equal(sourceId, expectedHash);

  const pullEnsures = (t, d, r) =>
    (t !== 0 || r === 0) &&
    (!(t > 0 && d === 0) || r === t) &&
    (!(t === 1 && d === 1) || r === 1) &&
    (!(t >= 2 && d === 1) || r === t - Math.floor(t / 4)) &&
    (!(t > 0 && t <= 2 && d >= 2) || r === 1) &&
    (!(t >= 3 && d >= 2) || r === Math.floor(t / 2));

  const gapEnsures = (s, c, r) =>
    r >= 8 &&
    r <= 135 &&
    (s !== 0 || r === 8 + Math.floor(c / 4)) &&
    (s !== 1 || r === 24 + Math.floor(c / 4)) &&
    (s !== 2 || r === 48 + Math.floor(c / 4)) &&
    (!(s >= 3) || r === 72 + Math.floor(c / 4));

  const scaleEnsures = (f, t, r) =>
    r >= 48 &&
    r <= 192 &&
    (!(f > 0) || r === 192) &&
    (!(f === 0 && t === 0) || r === 48) &&
    (!(f === 0 && t > 0) || r === 64 + Math.floor(t / 2));

  let mismatches = 0;
  let unpinned = 0;

  for (let a = 0; a < 256; a++) {
    for (let b = 0; b < 256; b++) {
      const pv = tie_pull(a, b);
      const gv = step_gap(a, b);
      const sv = node_scale(a, b);
      if (pv !== cases.tie_pull(a, b) || !pullEnsures(a, b, pv)) mismatches++;
      if (gv !== cases.step_gap(a, b) || !gapEnsures(a, b, gv)) mismatches++;
      if (sv !== cases.node_scale(a, b) || !scaleEnsures(a, b, sv)) mismatches++;
      let pc = 0;
      let gc = 0;
      let sc = 0;
      for (let r = 0; r < 256; r++) {
        if (pullEnsures(a, b, r)) pc++;
        if (gapEnsures(a, b, r)) gc++;
        if (scaleEnsures(a, b, r)) sc++;
      }
      if (pc !== 1 || gc !== 1 || sc !== 1) unpinned++;
    }
  }
  assert.equal(mismatches, 0);
  assert.equal(unpinned, 0);
});

test('Card identity: branch naming hierarchy is symmetric, empty done means alive, and ID never changes on rename', () => {
  const root = makeCard({ id: 'id-root', name: 'Chimera', who: 'Chai', made: '2026-12-23' });
  const c2 = makeCard({ id: 'id-02', name: 'Chimera-02', who: 'Chai', made: '2026-12-23' });
  const c22 = makeCard({ id: 'id-02-02', name: 'Chimera-02-02', who: 'Mei', made: '2026-12-23', done: '2026-12-23' });
  const other = makeCard({ id: 'id-other', name: 'Beacon', who: 'Ra', made: '2026-12-23' });

  assert.equal(root.alive, true);
  assert.equal(c22.alive, false);
  assert.equal(c2.treeParent, 'Chimera');
  assert.equal(c22.treeParent, 'Chimera-02');
  assert.equal(c22.treeDepth, 2);
  assert.equal(treeStep(root, c2), 0);
  assert.equal(treeStep(c2, root), 0);
  assert.equal(treeStep(root, c22), 1);
  assert.equal(treeStep(c22, root), 1);
  assert.equal(treeStep(root, other), 3);

  const renamed = renameCard(c2, 'Chimera-03');
  assert.equal(renamed.id, 'id-02');
  assert.equal(renamed.name, 'Chimera-03');
  assert.equal(renamed.treeParent, 'Chimera');
});

test('Four rules on a messy overlapping set of 240 things: 0 overlaps, strict tie-distance order, nothing hidden, bit-exact release', () => {
  let s = 1337;
  const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);

  const items = [];
  items.push({ id: 'n0', name: 'Chimera', who: 'Chai', made: '2026-12-23', x: 100.125, y: -42.5, r: 12 });
  for (let i = 1; i < 240; i++) {
    const stacked = i % 5 === 0;
    const x = stacked ? 100.125 : Number(((rng() - 0.5) * 60).toFixed(4));
    const y = stacked ? -42.5 : Number(((rng() - 0.5) * 60).toFixed(4));
    const name =
      i <= 8
        ? `Chimera-${String(i + 1).padStart(2, '0')}`
        : i <= 20
        ? `Chimera-02-${String(i - 7).padStart(2, '0')}`
        : `Spark-${String(i).padStart(2, '0')}`;
    items.push({
      id: `n${i}`,
      name,
      who: i % 3 === 0 ? 'Chai' : i % 3 === 1 ? 'Mei' : 'Ra',
      made: '2026-12-23',
      done: i % 11 === 0 ? '2026-12-23' : '',
      x,
      y,
      r: 6 + (i % 7),
    });
  }

  const ties = [
    { a: 'n0', b: 'n30', strength: 250 },
    { a: 'n0', b: 'n31', strength: 210 },
    { a: 'n0', b: 'n32', strength: 150 },
    { a: 'n0', b: 'n33', strength: 90 },
    { a: 'n0', b: 'n34', strength: 30 },
  ];

  const map = createMap(items, ties);
  const homeBefore = getHome(map);

  const view = focus(map, 'n0', { progress: 1 });
  const check = verifyFocusView(map, view);
  assert.equal(check.ok, true);
  assert.equal(check.overlaps, 0);
  assert.equal(check.orderViolations, 0);

  const byId = new Map(view.nodes.map((n) => [n.id, n]));
  assert.equal(byId.get('n0').scale, 1.5);
  assert.ok(byId.get('n30').dist < byId.get('n31').dist);
  assert.ok(byId.get('n31').dist < byId.get('n32').dist);
  assert.ok(byId.get('n32').dist < byId.get('n33').dist);
  assert.ok(byId.get('n33').dist < byId.get('n34').dist);
  assert.ok(byId.get('n34').dist < byId.get('n200').dist);

  const mid = focus(map, 'n0', { progress: 0.5 });
  assert.equal(mid.nodes.length, 240);
  assert.ok(mid.nodes.every((n) => n.visible && Number.isFinite(n.x) && Number.isFinite(n.y)));

  const after = release(map);
  assert.equal(after.nodes.length, 240);
  for (let i = 0; i < 240; i++) {
    assert.equal(Object.is(after.nodes[i].x, homeBefore[i].x), true);
    assert.equal(Object.is(after.nodes[i].y, homeBefore[i].y), true);
    assert.equal(Object.is(after.nodes[i].r, homeBefore[i].r), true);
    assert.equal(after.nodes[i].scale, 1);
  }
  assert.deepEqual(focus(map, 'n0', { progress: 0 }).nodes, after.nodes);
});

test('Helium review regressions: raw tie order beats depth attenuation, extreme radius ratios have 0 non-adjacent overlaps, forged views & bad dates rejected', () => {
  // Catch #2: direct child (tie=180, depth=1) sits nearer & draws larger than stranger (tie=140, depth=0); deep tie=120 beats same-depth tie=100.
  const orderMap = createMap(
    [
      { id: 'root', name: 'Chimera', who: 'Chai', made: '2026-12-23', x: 0, y: 0, r: 10 },
      { id: 'child', name: 'Chimera-02', who: 'Chai', made: '2026-12-23', x: 5, y: 0, r: 10 },
      { id: 'stranger', name: 'Spark-A', who: 'Mei', made: '2026-12-23', x: 5, y: 5, r: 10 },
      { id: 'deep', name: 'Chimera-02-02-02-02', who: 'Ra', made: '2026-12-23', x: -5, y: 0, r: 10 },
      { id: 'shallow', name: 'Spark-B', who: 'Ra', made: '2026-12-23', x: 0, y: -5, r: 10 },
    ],
    [
      { a: 'root', b: 'stranger', strength: 140 },
      { a: 'root', b: 'deep', strength: 120 },
      { a: 'root', b: 'shallow', strength: 100 },
    ]
  );
  const ov = focus(orderMap, 'root');
  assert.equal(verifyFocusView(orderMap, ov).ok, true);
  const om = new Map(ov.nodes.map((n) => [n.id, n]));
  assert.ok(om.get('child').dist < om.get('stranger').dist);
  assert.ok(om.get('child').scale > om.get('stranger').scale);
  assert.ok(om.get('deep').dist < om.get('shallow').dist);
  assert.ok(om.get('deep').scale > om.get('shallow').scale);

  // Catch #4: extreme 5000:1 radius ratios on a single ring have 0 overlaps (including all non-adjacent pairs).
  const vrs = [1, 1, 1, 5500, 1660, 4380, 1, 5925, 1, 1, 1, 1];
  const extItems = [{ id: 'f', name: 'Chimera', who: 'Chai', made: '2026-12-23', x: 0, y: 0, r: 10 }];
  for (let i = 0; i < vrs.length; i++) {
    extItems.push({ id: `e${i}`, name: `Spark-${String(i + 2).padStart(2, '0')}`, who: 'Mei', made: '2026-12-23', x: i, y: 1, r: vrs[i] });
  }
  const extMap = createMap(extItems);
  const extView = focus(extMap, 'f');
  const extCheck = verifyFocusView(extMap, extView);
  assert.equal(extCheck.ok, true);
  assert.equal(extCheck.overlaps, 0);

  // Catch #1: forged/tampered views (fake IDs, negative/NaN vr, lied dist, sparse array) are rejected.
  const forged1 = {
    focusedId: 'root',
    nodes: [
      { id: 'FAKE', x: 0, y: 0, r: 10, scale: 1, vr: -50, visible: true, focused: false, pull: 0, dist: 0 },
      { id: 'FAKE', x: 0, y: 0, r: 10, scale: 1, vr: NaN, visible: true, focused: false, pull: 0, dist: 0 },
      { id: 'FAKE', x: 0, y: 0, r: 10, scale: 1, vr: 10, visible: true, focused: false, pull: 0, dist: 0 },
      { id: 'FAKE', x: 0, y: 0, r: 10, scale: 1, vr: 10, visible: true, focused: false, pull: 0, dist: 0 },
      { id: 'FAKE', x: 0, y: 0, r: 10, scale: 1, vr: 10, visible: true, focused: false, pull: 0, dist: 0 },
    ],
  };
  assert.equal(verifyFocusView(orderMap, forged1).ok, false);
  const forgedOrder = {
    focusedId: 'root',
    nodes: ov.nodes.map((n) => (n.id === 'child' ? { ...n, x: 5000, y: 0, dist: 1 } : n)),
  };
  assert.equal(verifyFocusView(orderMap, forgedOrder).ok, false);
  const sparseNodes = new Array(5);
  sparseNodes[0] = ov.nodes[0];
  assert.equal(verifyFocusView(orderMap, { focusedId: 'root', nodes: sparseNodes }).ok, false);

  // Catch #3, #5, #6: NUL/untrimmed strings, invalid calendar dates, done < made, huge radii/coords, deep > 256 chains.
  assert.throws(() => makeCard({ id: 'a\0b', name: 'Chimera', who: 'Chai', made: '2026-12-23' }), TypeError);
  assert.throws(() => makeCard({ id: 'a', name: 'Chimera ', who: 'Chai', made: '2026-12-23' }), TypeError);
  assert.throws(() => makeCard({ id: 'a', name: 'Chimera', who: 'Chai', made: '2026-02-31' }), RangeError);
  assert.throws(() => makeCard({ id: 'a', name: 'Chimera', who: 'Chai', made: '2026-02-29' }), RangeError);
  assert.throws(() => makeCard({ id: 'a', name: 'Chimera', who: 'Chai', made: '2026-12-23', done: '2026-12-22' }), RangeError);
  assert.throws(() => makeCard({ id: 'a', name: 'Chimera' + '-02'.repeat(260), who: 'Chai', made: '2026-12-23' }), RangeError);
  assert.throws(() => createMap([{ id: 'a', name: 'Chimera', who: 'Chai', made: '2026-12-23', x: 1e17, y: 0, r: 1 }]), RangeError);
  assert.throws(() => createMap([{ id: 'a', name: 'Chimera', who: 'Chai', made: '2026-12-23', x: 0, y: 0, r: 1e308 }]), RangeError);
});
