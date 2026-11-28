// All of Turkey Run's sound is synthesised live with WebAudio: no audio files, no
// network, just oscillators and a little noise. The first user gesture unlocks it;
// every call is guarded so a silent browser never breaks the game.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      return null;
    }
    return context;
  }

  function tone({ frequency, endFrequency, duration, type, gain, when = 0 }) {
    const audio = ensure();
    if (!audio || muted) return;
    try {
      const start = audio.currentTime + when;
      const oscillator = audio.createOscillator();
      const amplifier = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (endFrequency !== undefined) {
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
      }
      amplifier.gain.setValueAtTime(gain, start);
      amplifier.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(amplifier).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    } catch {
      // A sound failing is never a reason to stop the game.
    }
  }

  function thud() {
    const audio = ensure();
    if (!audio || muted) return;
    try {
      const duration = 0.18;
      const buffer = audio.createBuffer(1, audio.sampleRate * duration, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < data.length; index += 1) {
        data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
      }
      const source = audio.createBufferSource();
      const amplifier = audio.createGain();
      amplifier.gain.setValueAtTime(0.35, audio.currentTime);
      amplifier.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
      source.buffer = buffer;
      source.connect(amplifier).connect(audio.destination);
      source.start();
    } catch {
      // Silence is fine; the game goes on.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    jump() {
      tone({ frequency: 280, endFrequency: 620, duration: 0.14, type: 'square', gain: 0.08 });
    },
    pickup() {
      tone({ frequency: 880, duration: 0.07, type: 'sine', gain: 0.12 });
      tone({ frequency: 1318, duration: 0.1, type: 'sine', gain: 0.12, when: 0.07 });
    },
    hit() {
      thud();
      tone({ frequency: 160, endFrequency: 60, duration: 0.25, type: 'sawtooth', gain: 0.16 });
    },
    gobble() {
      // The farmer's taunt: three quick descending clucks.
      for (let index = 0; index < 3; index += 1) {
        tone({ frequency: 420 - index * 60, endFrequency: 180, duration: 0.09, type: 'square', gain: 0.09, when: index * 0.11 });
      }
    },
    caught() {
      tone({ frequency: 392, duration: 0.16, type: 'triangle', gain: 0.14 });
      tone({ frequency: 311, duration: 0.16, type: 'triangle', gain: 0.14, when: 0.16 });
      tone({ frequency: 233, duration: 0.4, type: 'triangle', gain: 0.14, when: 0.32 });
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((frequency, index) => {
        tone({ frequency, duration: 0.22, type: 'triangle', gain: 0.14, when: index * 0.13 });
      });
    },
  };
}
