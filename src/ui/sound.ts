export interface Sound {
  /** Um bipe por palpite: quanto mais perto, mais agudo. */
  hint(intensity: number): void;
  win(): void;
}

/**
 * Sintetizado com Web Audio: nenhum arquivo de som para baixar nem licenciar.
 * O AudioContext só nasce no primeiro som, que sempre vem de um gesto da pessoa
 * (exigência das políticas de autoplay) e nunca com o som desligado.
 */
export function createSound(factory: () => AudioContext = () => new AudioContext()): Sound {
  let context: AudioContext | null = null;

  function beep(frequency: number, delay: number, duration: number): void {
    try {
      context ??= factory();
      if (context.state === 'suspended') void context.resume();
      const start = context.currentTime + delay;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'square';
      oscillator.frequency.value = frequency;
      // Rampas curtas evitam o estalo de ligar e desligar o oscilador no volume cheio.
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
    } catch {
      // Sem áudio disponível: o retorno visual e textual já diz tudo.
    }
  }

  return {
    hint: (intensity) => beep(180 + Math.round(intensity * 900), 0, 0.14),
    win: () => [523, 659, 784, 1047].forEach((note, index) => beep(note, index * 0.11, 0.16)),
  };
}
