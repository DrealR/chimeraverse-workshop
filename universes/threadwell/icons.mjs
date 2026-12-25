// A picture for every goal, so you can tell what to do without reading.
const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
export const ICONS = {
  light: I('M9 21h6M10 21l1-11h2l1 11M9 10h6V6l-3-3-3 3zM2 5l4 2M2 11l4-2M22 5l-4 2M22 11l-4-2'), whale: I('M2 13c0 4 4 6 9 6 6 0 9-4 9-8M20 11c-2 0-3-1-3-3M20 11c1 0 2-1 2-3M2 13c0-3 3-5 7-5 5 0 6 3 11 3M7 12h.01M9 5V3M9 5l-2-2M9 5l2-2'), note: I('M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0'), rain: I('M6 13a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.500 3.500 0 0 1 0 7zM8 17l-1 3M12 17l-1 3M16 17l-1 3'), boat: I('M3 15h18l-3 5H6zM12 15V3l7 9h-7M10 12H6l4-6z'),
  talk: I('M4 4h16v11H11l-5 5v-5H4zM8 8h8M8 11h5'), gather: I('M12 3l2.600 5.700 6.400.7-4.800 4.200 1.400 6.200L12 16.600 6.400 19.800l1.400-6.200L3 9.400l6.400-.7z'), put: I('M12 3v11M7 10l5 5 5-5M4 20h16'), race: I('M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M8 12h8M13 9l3 3-3 3'), aim: I('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'), listen: I('M8 20c4 0 3-5 6-7a6 6 0 1 0-9-5M9 9a3 3 0 1 1 4 3')
}
Object.assign(ICONS, {calm: ICONS.whale, guide: ICONS.whale, song: ICONS.note, chase: ICONS.note, valves: ICONS.rain, tow: ICONS.boat})
