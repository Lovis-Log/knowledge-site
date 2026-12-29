// Dirichlet ends. Each node reads the same old row, even during playback by hand.
export function conduct(old: readonly number[], ratio: number) {
  if (!(ratio >= 0 && ratio <= 0.5) || old.length < 3 || !old.every(Number.isFinite)) {
    throw new RangeError("Invalid explicit diffusion step");
  }
  return old.map((t, i) => i === 0 || i === old.length - 1 ? t :
    t + ratio * (old[i - 1] - 2 * t + old[i + 1]));
}
export const rod = [0, 0, 80, 0, 0] as const;
export const temperature = (value: number) => Number(value.toFixed(2)).toString();

export function backwardChoice(acceptZero: boolean) {
  const branches = [0, 1, 2, 3].map(offer => {
    const accept = offer > 0 || acceptZero;
    return { offer, accept, proposer: accept ? 3 - offer : 0, responder: accept ? offer : 0 };
  });
  const best = branches.reduce((a,b) => a.proposer > b.proposer ? a : b);
  return { branches, best };
}
