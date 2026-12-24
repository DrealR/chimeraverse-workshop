// Hand-written answer sheet for attention-space/rattle/src/lib.rt.
export const cases = {
  tie_pull: (tie, depthGap) => {
    if (tie === 0) return 0;
    if (depthGap === 0) return tie;
    if (depthGap === 1) return tie === 1 ? 1 : tie - Math.floor(tie / 4);
    return tie <= 2 ? 1 : Math.floor(tie / 2);
  },
  step_gap: (stepLevel, crowding) => {
    const c = Math.floor(crowding / 4);
    if (stepLevel === 0) return 8 + c;
    if (stepLevel === 1) return 24 + c;
    if (stepLevel === 2) return 48 + c;
    return 72 + c;
  },
  node_scale: (focusFlag, tie) => {
    if (focusFlag > 0) return 192;
    if (tie === 0) return 48;
    return 64 + Math.floor(tie / 2);
  },
};
