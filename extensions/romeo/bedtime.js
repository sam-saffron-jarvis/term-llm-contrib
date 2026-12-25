// Pure bedtime policy, separated from DOM and animation scheduling.
// Durations are milliseconds. A 1/30 chance is not a guaranteed every-30th event.
export const BEDTIME = Object.freeze({
  yawnMs: 2600,
  ritualMs: 3200,
  flopMs: 3500,
  bellyMs: 5000,
  ritualOdds: 30,
});

export function createBedtimeRoutine({ random = Math.random, ritualOdds = BEDTIME.ritualOdds } = {}) {
  if (!Number.isInteger(ritualOdds) || ritualOdds < 0) {
    throw new RangeError('ritualOdds must be a nonnegative integer (0 disables the Easter egg)');
  }
  let rolledFor = null;
  let chosenDuration = 0;

  function poseAt(now, settlingAt, reducedMotion = false) {
    if (rolledFor !== settlingAt) {
      rolledFor = settlingAt;
      chosenDuration = !reducedMotion && ritualOdds > 0 && Math.floor(random() * ritualOdds) === 0
        ? BEDTIME.ritualMs : 0;
    }
    const age = now - settlingAt;
    const ritual = reducedMotion ? 0 : chosenDuration;
    if (age < BEDTIME.yawnMs) return 'yawn';
    if (age < BEDTIME.yawnMs + ritual) return 'bedtime';
    if (age < BEDTIME.yawnMs + ritual + BEDTIME.flopMs) return 'flop';
    if (age < BEDTIME.yawnMs + ritual + BEDTIME.flopMs + BEDTIME.bellyMs) return 'belly';
    return 'sleep';
  }

  function reset() {
    rolledFor = null;
    chosenDuration = 0;
  }

  return { poseAt, reset };
}
