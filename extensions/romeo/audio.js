// Local synthesized bark. Audio is created only after an explicit interaction.
// canPlay is checked again after resume(), so stale work cannot bark later.
export function createBarkPlayer(canPlay) {
  let context = null;
  let disposed = false;

  async function play() {
    try {
      if (disposed || !canPlay()) return;
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      context ||= new Audio();
      const ctx = context;
      if (ctx.state === 'suspended') await ctx.resume();
      if (disposed || !canPlay() || ctx.state !== 'running') return;

      const start = ctx.currentTime;
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .2), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(700, start);
      filter.frequency.exponentialRampToValueAtTime(280, start + .19);
      filter.Q.value = 1.2;

      const voice = ctx.createOscillator();
      voice.type = 'triangle';
      voice.frequency.setValueAtTime(180, start);
      voice.frequency.exponentialRampToValueAtTime(85, start + .19);
      const tone = ctx.createGain();
      tone.gain.value = .35;
      const envelope = ctx.createGain();
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(.16, start + .018);
      envelope.gain.exponentialRampToValueAtTime(.001, start + .2);

      noise.connect(filter).connect(envelope);
      voice.connect(tone).connect(envelope);
      envelope.connect(ctx.destination);
      noise.start(start);
      voice.start(start);
      noise.stop(start + .21);
      voice.stop(start + .21);
      noise.onended = () => {
        noise.disconnect();
        filter.disconnect();
      };
      voice.onended = () => {
        voice.disconnect();
        tone.disconnect();
        envelope.disconnect();
      };
    } catch {
      // The visual reaction still works when browser audio is unavailable.
    }
  }

  function dispose() {
    disposed = true;
    if (context && context.state !== 'closed') void context.close().catch(() => {});
  }

  return { play, dispose };
}
