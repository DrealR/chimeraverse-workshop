// Make space around the selected light.
// Keeper: Chai.
// Four rules:
//   1. Pick one thing: room opens around it.
//   2. Its family comes closer: the stronger the tie, the nearer it sits.
//   3. Everything else moves back and gets smaller: nothing is hidden or deleted.
//   4. Let go and every thing returns to exactly where it was: attention changes the view, never the data.

import { parentOf } from '../shared/names.mjs';
import { tie_pull, step_gap, node_scale } from './rattle/laws.mjs';

const MAP_STORE = new WeakMap();
const SCALE_UNIT = 128;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_COORD = 1e12;
const MAX_RADIUS = 1e9;
const MAX_TREE_DEPTH = 256;

function cleanZero(n) {
  return Object.is(n, -0) ? 0 : n;
}

function assertFinite(name, val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new TypeError(`${name} must be a finite number`);
  }
  return cleanZero(val);
}

function assertCoord(name, val) {
  const n = assertFinite(name, val);
  if (Math.abs(n) > MAX_COORD) {
    throw new RangeError(`${name} magnitude must be <= ${MAX_COORD}`);
  }
  return n;
}

function assertRadius(name, val) {
  const n = assertFinite(name, val);
  if (n <= 0 || n > MAX_RADIUS) {
    throw new RangeError(`${name} must be in (0, ${MAX_RADIUS}]`);
  }
  return n;
}

function assertCleanString(name, val) {
  if (typeof val !== 'string' || val.length === 0 || val.trim() !== val || /[\u0000-\u001f\u007f]/.test(val)) {
    throw new TypeError(`${name} must be a trimmed non-empty string without control characters`);
  }
  return val;
}

function assertIsoDate(name, val) {
  if (typeof val !== 'string') throw new TypeError(`${name} must be a string`);
  const m = ISO_DATE.exec(val);
  if (!m) throw new RangeError(`${name} must be a valid YYYY-MM-DD calendar date`);
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (
    y < 1 ||
    mo < 1 ||
    mo > 12 ||
    d < 1 ||
    d > 31 ||
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== mo - 1 ||
    dt.getUTCDate() !== d
  ) {
    throw new RangeError(`${name} must be a valid YYYY-MM-DD calendar date`);
  }
  return val;
}

function assertByte(name, val) {
  const n = assertFinite(name, val);
  if (!Number.isInteger(n) || n < 0 || n > 255) {
    throw new RangeError(`${name} must be an integer in [0, 255]`);
  }
  return n;
}

function lineageOf(name) {
  const chain = [name];
  let cur = name;
  for (let depth = 0; depth <= MAX_TREE_DEPTH; depth++) {
    const up = parentOf(cur);
    if (up === null) return Object.freeze(chain);
    if (depth === MAX_TREE_DEPTH) {
      throw new RangeError(`tree depth exceeds maximum (${MAX_TREE_DEPTH})`);
    }
    chain.push(up);
    cur = up;
  }
  return Object.freeze(chain);
}

// The card every thing carries: Name, Who, Made, Done (empty = still alive), ID (immutable).
export function makeCard({ id, name, who, made, done = '' } = {}) {
  const cleanId = assertCleanString('card.id', id);
  const cleanName = assertCleanString('card.name', name);
  const cleanWho = assertCleanString('card.who', who);
  const cleanMade = assertIsoDate('card.made', made);
  if (typeof done !== 'string') throw new TypeError('card.done must be a string');
  if (done !== '') {
    assertIsoDate('card.done', done);
    if (done < cleanMade) {
      throw new RangeError('card.done cannot precede card.made');
    }
  }
  const lineage = lineageOf(cleanName);
  const treeParent = lineage.length > 1 ? lineage[1] : null;
  const treeDepth = lineage.length - 1;
  const root = lineage[lineage.length - 1];
  return Object.freeze({
    id: cleanId,
    name: cleanName,
    who: cleanWho,
    made: cleanMade,
    done,
    alive: done === '',
    treeParent,
    treeDepth,
    root,
  });
}

export function renameCard(card, nextName) {
  if (!card || typeof card !== 'object' || Array.isArray(card)) {
    throw new TypeError('card must be an object');
  }
  return makeCard({
    id: card.id,
    name: nextName,
    who: card.who,
    made: card.made,
    done: card.done,
  });
}

export function treeStep(cardA, cardB) {
  if (!cardA || !cardB || typeof cardA.name !== 'string' || typeof cardB.name !== 'string') {
    throw new TypeError('two valid cards required');
  }
  if (cardA.id === cardB.id) return 0;
  const linA = lineageOf(cardA.name);
  const linB = lineageOf(cardB.name);
  const idxA = new Map(linA.map((n, i) => [n, i]));
  for (let dB = 0; dB < linB.length; dB++) {
    if (idxA.has(linB[dB])) {
      const dA = idxA.get(linB[dB]);
      if (dA + dB <= 1 || (dA === 1 && dB === 1)) return 0; // direct parent/child or siblings (line)
      if (dA + dB <= 3) return 1; // grandparent/grandchild or close branch (paragraph)
      return 2; // wider shared tree family (page)
    }
  }
  return 3; // outside family
}

export function treeKinshipTie(cardA, cardB) {
  if (cardA.id === cardB.id) return 0;
  const step = treeStep(cardA, cardB);
  if (step === 0) return 180;
  if (step === 1) return 110;
  if (step === 2) return 55;
  return 0;
}

function pairKey(a, b) {
  const [x, y] = a < b ? [a, b] : [b, a];
  return `${x.length}:${x}:${y}`;
}

export function createMap(rawItems, rawTies = []) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new TypeError('items must be a non-empty array');
  }
  if (!Array.isArray(rawTies)) {
    throw new TypeError('ties must be an array');
  }

  const byId = new Map();
  const items = [];

  for (let idx = 0; idx < rawItems.length; idx++) {
    if (!Object.hasOwn(rawItems, idx)) {
      throw new TypeError(`item[${idx}] is missing (sparse array)`);
    }
    const raw = rawItems[idx];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new TypeError(`item[${idx}] must be an object`);
    }
    const card = makeCard(raw.card ?? raw);
    if (byId.has(card.id)) {
      throw new Error(`duplicate card.id: ${card.id}`);
    }
    const x = assertCoord(`item[${idx}].x`, raw.x);
    const y = assertCoord(`item[${idx}].y`, raw.y);
    const r = assertRadius(`item[${idx}].r`, raw.r ?? 10);
    const node = Object.freeze({ index: idx, card, x, y, r });
    byId.set(card.id, node);
    items.push(node);
  }

  const tieMap = new Map();
  for (let i = 0; i < rawTies.length; i++) {
    if (!Object.hasOwn(rawTies, i)) {
      throw new TypeError(`ties[${i}] is missing (sparse array)`);
    }
    const e = rawTies[i];
    if (!e || typeof e !== 'object' || Array.isArray(e)) {
      throw new TypeError(`ties[${i}] must be an object`);
    }
    const a = assertCleanString(`ties[${i}].a`, e.a);
    const b = assertCleanString(`ties[${i}].b`, e.b);
    if (!byId.has(a)) throw new Error(`unknown tie endpoint: ${a}`);
    if (!byId.has(b)) throw new Error(`unknown tie endpoint: ${b}`);
    if (a === b) continue;
    const strength = assertByte(`ties[${i}].strength`, e.strength);
    const k = pairKey(a, b);
    const prev = tieMap.get(k) ?? 0;
    if (strength > prev) tieMap.set(k, strength);
  }

  const frozenItems = Object.freeze(items);
  const mapObj = Object.freeze({
    count: frozenItems.length,
    ids: () => Object.freeze(frozenItems.map((it) => it.card.id)),
  });
  MAP_STORE.set(mapObj, { items: frozenItems, byId, tieMap });
  return mapObj;
}

function storeOf(mapObj) {
  const s = MAP_STORE.get(mapObj);
  if (!s) throw new TypeError('invalid attention map');
  return s;
}

export function getHome(mapObj) {
  const { items } = storeOf(mapObj);
  return Object.freeze(
    items.map((it) =>
      Object.freeze({
        id: it.card.id,
        card: it.card,
        x: it.x,
        y: it.y,
        r: it.r,
        scale: 1,
        vr: it.r,
        visible: true,
      })
    )
  );
}

export function tieBetween(mapObj, idA, idB) {
  const { byId, tieMap } = storeOf(mapObj);
  const a = byId.get(idA);
  const b = byId.get(idB);
  if (!a) throw new Error(`unknown id: ${String(idA)}`);
  if (!b) throw new Error(`unknown id: ${String(idB)}`);
  if (idA === idB) return 0;
  const explicit = tieMap.get(pairKey(idA, idB)) ?? 0;
  const kin = treeKinshipTie(a.card, b.card);
  return Math.max(explicit, kin);
}

function packRingGroup(entries, minRadius, minSep) {
  // Deterministic non-overlapping concentric placement preserving original angles.
  // Exact all-pairs chord guarantee prevents both adjacent and non-adjacent overlaps even on extreme radius ratios.
  const sorted = [...entries].sort((u, v) => u.angle - v.angle || u.entry.index - v.entry.index);
  const placed = [];
  let cursor = 0;
  let currentInner = minRadius;

  while (cursor < sorted.length) {
    let batchCount = sorted.length - cursor;
    const maxPerRing = Math.max(12, Math.ceil(Math.sqrt(sorted.length) * 3));
    if (batchCount > maxPerRing) batchCount = maxPerRing;
    const batch = sorted.slice(cursor, cursor + batchCount);
    cursor += batchCount;

    let maxVr = 0;
    let totalArc = 0;
    for (const item of batch) {
      if (item.vr > maxVr) maxVr = item.vr;
      totalArc += 2 * item.vr + minSep;
    }

    // Assign proportional angular slots starting at batch[0]'s original angle.
    const angles = [];
    if (batch.length === 1) {
      angles.push(batch[0].angle);
    } else {
      let theta = batch[0].angle;
      for (let i = 0; i < batch.length; i++) {
        const span = (2 * Math.PI * (2 * batch[i].vr + minSep)) / totalArc;
        angles.push(theta + span / 2);
        theta += span;
      }
    }

    let R = currentInner + maxVr;
    if (batch.length === 2) {
      const pairMin = (batch[0].vr + batch[1].vr + minSep) / 2;
      if (pairMin > R) R = pairMin;
    } else if (batch.length >= 3) {
      R = Math.max(R, totalArc / (2 * Math.PI));
      // Exact all-pairs chord check: chord(i, j) = 2 * R * sin(minGap / 2) >= vr_i + vr_j + minSep.
      for (let i = 0; i < batch.length; i++) {
        for (let j = i + 1; j < batch.length; j++) {
          const rawDiff = Math.abs(angles[j] - angles[i]) % (2 * Math.PI);
          const minGap = Math.min(rawDiff, 2 * Math.PI - rawDiff);
          const sinHalf = Math.sin(minGap / 2);
          const needChord = batch[i].vr + batch[j].vr + minSep;
          if (sinHalf > 1e-12) {
            const needR = needChord / (2 * sinHalf);
            if (needR > R) R = needR;
          }
        }
      }
    }
    // Small epsilon against floating-point trig rounding.
    R *= 1.0001;

    for (let i = 0; i < batch.length; i++) {
      placed.push({
        item: batch[i],
        R,
        angle: angles[i],
      });
    }

    currentInner = R + maxVr + minSep;
  }

  return { placed, outerRadius: currentInner };
}

export function focus(mapObj, targetId, { progress = 1 } = {}) {
  const store = storeOf(mapObj);
  const { items, byId } = store;
  const target = byId.get(targetId);
  if (!target) throw new Error(`unknown targetId: ${String(targetId)}`);

  const p = assertFinite('progress', progress);
  if (p < 0 || p > 1) throw new RangeError('progress must be in [0, 1]');

  // Rule 4: at progress === 0, return exact untouched home coordinates bit-for-bit.
  if (p === 0) {
    return Object.freeze({
      focusedId: null,
      progress: 0,
      nodes: getHome(mapObj),
    });
  }

  const crowding = Math.min(255, items.length);
  const fx = target.x;
  const fy = target.y;
  const focusScale = node_scale(1, 255) / SCALE_UNIT;
  const focusVr = target.r * focusScale;
  const minSep = step_gap(0, crowding) / 8; // strictly positive >= 1.0
  const focusRoom = step_gap(1, crowding) / 4; // room opens around picked item
  const familyGroupGap = step_gap(2, crowding) / 4; // gap makes the paragraph

  const peers = [];
  for (const it of items) {
    if (it.card.id === target.card.id) continue;
    const tie = tieBetween(mapObj, target.card.id, it.card.id);
    const dGap = Math.min(255, Math.abs(target.card.treeDepth - it.card.treeDepth));
    const pull = tie_pull(tie, dGap);
    const rank = tie * 256 + pull; // Primary: raw tie (Done condition), Secondary: tree-depth pull!
    const step = treeStep(target.card, it.card);
    const scale = node_scale(0, tie) / SCALE_UNIT;
    const vr = it.r * scale;
    const dx = it.x - fx;
    const dy = it.y - fy;
    const homeDist = Math.hypot(dx, dy);
    const angle = homeDist > 1e-9 ? Math.atan2(dy, dx) : ((it.index * GOLDEN_ANGLE) % (2 * Math.PI)) - Math.PI;
    peers.push({ entry: it, tie, dGap, pull, rank, step, scale, vr, homeDist, angle });
  }

  // Group strictly by descending (tie, pull) so every stronger tie sits strictly nearer AND never draws smaller.
  const tierMap = new Map();
  for (const peer of peers) {
    const key = peer.rank;
    if (!tierMap.has(key)) tierMap.set(key, []);
    tierMap.get(key).push(peer);
  }
  const ranksDesc = [...tierMap.keys()].sort((a, b) => b - a);

  const solvedById = new Map();
  solvedById.set(target.card.id, {
    entry: target,
    tx: fx,
    ty: fy,
    scale: focusScale,
    vr: focusVr,
    tie: 255,
    pull: 255,
    rank: 255 * 256 + 255,
    step: 0,
    dist: 0,
  });

  let frontier = focusVr + focusRoom;
  let hadFamily = false;

  for (const rankVal of ranksDesc) {
    const group = tierMap.get(rankVal);
    if (rankVal === 0 && hadFamily) {
      // Clear paragraph/page gap between family and outside background.
      frontier += familyGroupGap;
    }
    if (rankVal > 0) hadFamily = true;

    const { placed, outerRadius } = packRingGroup(group, frontier, minSep);
    for (const pl of placed) {
      const tx = cleanZero(fx + Math.cos(pl.angle) * pl.R);
      const ty = cleanZero(fy + Math.sin(pl.angle) * pl.R);
      solvedById.set(pl.item.entry.card.id, {
        entry: pl.item.entry,
        tx,
        ty,
        scale: pl.item.scale,
        vr: pl.item.vr,
        tie: pl.item.tie,
        pull: pl.item.pull,
        rank: pl.item.rank,
        step: pl.item.step,
        dist: pl.R,
      });
    }
    frontier = outerRadius + minSep;
  }

  // Smoothstep easing for continuous motion when 0 < progress < 1.
  const ease = p === 1 ? 1 : p * p * (3 - 2 * p);

  const nodes = items.map((it) => {
    const s = solvedById.get(it.card.id);
    const x = ease === 1 ? s.tx : cleanZero(it.x + (s.tx - it.x) * ease);
    const y = ease === 1 ? s.ty : cleanZero(it.y + (s.ty - it.y) * ease);
    const scale = ease === 1 ? s.scale : cleanZero(1 + (s.scale - 1) * ease);
    const vr = cleanZero(it.r * scale);
    const dist = cleanZero(Math.hypot(x - fx, y - fy));
    return Object.freeze({
      id: it.card.id,
      card: it.card,
      x,
      y,
      r: it.r,
      scale,
      vr,
      tie: s.tie,
      pull: s.pull,
      step: s.step,
      dist,
      focused: it.card.id === target.card.id,
      visible: true,
    });
  });

  return Object.freeze({
    focusedId: target.card.id,
    progress: p,
    nodes: Object.freeze(nodes),
  });
}

export function release(mapObj) {
  return Object.freeze({
    focusedId: null,
    progress: 0,
    nodes: getHome(mapObj),
  });
}

// Independent verification of the blueprint's Done condition:
// Recomputes ID bijection, focus anchor, visual radii, pairwise overlaps, and strict (tie, pull) distance ordering from mapObj.
export function verifyFocusView(mapObj, view) {
  const { items, byId } = storeOf(mapObj);
  if (!view || typeof view !== 'object' || !Array.isArray(view.nodes)) {
    throw new TypeError('invalid view');
  }

  const countMatches = view.nodes.length === items.length;
  const seenIds = new Set();
  const minVisibleScale = 48 / SCALE_UNIT;
  let allVisible = true;
  let validStructure = countMatches;
  let focusedNode = null;
  let focusedCount = 0;

  const verified = [];
  for (let i = 0; i < view.nodes.length; i++) {
    if (!Object.hasOwn(view.nodes, i)) {
      validStructure = false;
      allVisible = false;
      continue;
    }
    const n = view.nodes[i];
    if (!n || typeof n !== 'object' || typeof n.id !== 'string' || !byId.has(n.id) || seenIds.has(n.id)) {
      validStructure = false;
      allVisible = false;
      continue;
    }
    seenIds.add(n.id);
    const home = byId.get(n.id);
    const finiteCoords =
      typeof n.x === 'number' && Number.isFinite(n.x) &&
      typeof n.y === 'number' && Number.isFinite(n.y) &&
      typeof n.scale === 'number' && Number.isFinite(n.scale) &&
      typeof n.vr === 'number' && Number.isFinite(n.vr);
    if (!finiteCoords || n.visible !== true || n.scale < minVisibleScale - 1e-12 || n.vr <= 0) {
      allVisible = false;
      continue;
    }
    const expectedVr = home.r * n.scale;
    if (Math.abs(n.vr - expectedVr) > 1e-6 * Math.max(1, expectedVr)) {
      validStructure = false;
    }
    if (n.focused === true) {
      focusedCount++;
      focusedNode = { node: n, home };
    }
    verified.push({ node: n, home, vr: expectedVr });
  }

  if (seenIds.size !== items.length || focusedCount !== 1 || !focusedNode || focusedNode.node.id !== view.focusedId) {
    validStructure = false;
  }
  if (focusedNode) {
    const fDrift = Math.hypot(focusedNode.node.x - focusedNode.home.x, focusedNode.node.y - focusedNode.home.y);
    if (fDrift > 1e-6) validStructure = false;
  }

  let overlaps = 0;
  for (let i = 0; i < verified.length; i++) {
    const a = verified[i];
    for (let j = i + 1; j < verified.length; j++) {
      const b = verified[j];
      const d = Math.hypot(a.node.x - b.node.x, a.node.y - b.node.y);
      if (d < a.vr + b.vr - 1e-6) overlaps++;
    }
  }

  // Recompute true distance and true (tie, pull) rank from mapObj — never trust forged view.dist or view.pull.
  let orderViolations = 0;
  if (focusedNode) {
    const fx = focusedNode.home.x;
    const fy = focusedNode.home.y;
    const fCard = focusedNode.home.card;
    const byRank = new Map();
    for (const v of verified) {
      if (v.node.id === fCard.id) continue;
      if (!(v.node.scale < focusedNode.node.scale)) orderViolations++;
      const trueTie = tieBetween(mapObj, fCard.id, v.home.card.id);
      const dGap = Math.min(255, Math.abs(fCard.treeDepth - v.home.card.treeDepth));
      const truePull = tie_pull(trueTie, dGap);
      const rank = trueTie * 256 + truePull;
      const trueDist = Math.hypot(v.node.x - fx, v.node.y - fy);
      if (!byRank.has(rank)) byRank.set(rank, { min: Infinity, max: -Infinity });
      const b = byRank.get(rank);
      if (trueDist < b.min) b.min = trueDist;
      if (trueDist > b.max) b.max = trueDist;
    }
    const ranksDesc = [...byRank.keys()].sort((a, b) => b - a);
    for (let i = 0; i + 1 < ranksDesc.length; i++) {
      const stronger = byRank.get(ranksDesc[i]);
      const weaker = byRank.get(ranksDesc[i + 1]);
      if (!(stronger.max < weaker.min)) orderViolations++;
    }
  } else {
    orderViolations++;
  }

  return Object.freeze({
    ok: validStructure && countMatches && allVisible && overlaps === 0 && orderViolations === 0,
    validStructure,
    countMatches,
    allVisible,
    overlaps,
    orderViolations,
  });
}
