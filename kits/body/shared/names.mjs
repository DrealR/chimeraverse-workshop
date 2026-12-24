// Names form a tree.
const split = (name) => {
  const m = /^(.+?)(\.[A-Za-z][A-Za-z0-9]*)?$/.exec(name ?? '')
  if (!m) throw new Error('a branch needs a name to start from')
  return { stem: m[1], end: m[2] ?? '' }
}
const step = /^(.+)-(0[2-9]|[1-9]\d)$/

export const parentOf = (name) => {
  const { stem, end } = split(name)
  const m = step.exec(stem)
  return m ? m[1] + end : null
}

export const depthOf = (name) => {
  const up = parentOf(name)
  return up === null ? 0 : 1 + depthOf(up)
}

// `taken` holds every name ever given, retired ones too, so a number never means two things.
export const cloneName = (name, taken) => {
  const { stem, end } = split(name)
  const used = taken.filter((t) => t && parentOf(t) === name).map((t) => Number(step.exec(split(t).stem)[2]))
  const next = Math.max(1, ...used) + 1
  if (next > 99) throw new Error(`${name} already has 98 branches`)
  return `${stem}-${String(next).padStart(2, '0')}${end}`
}
