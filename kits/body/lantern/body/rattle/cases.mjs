// A second answer for every colour and every possible fraction of one step.
export const cases = { shade: (whole, fraction) => Math.min(255, Math.round(whole + fraction / 256)) }
