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
  let nextChange = Infinity;
  let rolledFor = null;
  let chosenDuration = 0;

  function poseAt(now, settlingAt, reducedMotion = false) {
    if (rolledFor !== settlingAt) {
      rolledFor = settlingAt;
      chosenDuration = !reducedMotion && ritualOdds > 0 && Math.floor(random() * ritualOdds) === 0
        ? BEDTIME.ritualMs : 0;
    }
    nextChange = settlingAt + BEDTIME.yawnMs;
    if (now < nextChange) return 'yawn';
    if (!reducedMotion) nextChange += chosenDuration;
    if (now < nextChange) return 'bedtime';
    nextChange += BEDTIME.flopMs;
    if (now < nextChange) return 'flop';
    nextChange += BEDTIME.bellyMs;
    if (now < nextChange) return 'belly';
    nextChange = Infinity;
    return 'sleep';
  }

  function reset() {
    nextChange = Infinity;
    rolledFor = null;
    chosenDuration = 0;
  }

  return { poseAt, reset, get nextChange() { return nextChange; } };
}
