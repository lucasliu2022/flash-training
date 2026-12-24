/** Web Audio 合成音效（零静态资源，首次用户手势后解锁） */

let audioCtx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    if (!audioCtx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      audioCtx = new Ctor()
    }
    if (audioCtx.state === 'suspended') void audioCtx.resume()
    return audioCtx
  } catch {
    return null
  }
}

function tone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.08,
): void {
  try {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const start = ctx.currentTime + startOffset
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + duration + 0.02)
  } catch {
    // 忽略音频错误，不影响游戏
  }
}

export function playClick(): void {
  const ctx = getCtx()
  if (!ctx) return
  tone(ctx, 660, 0, 0.05, 'triangle', 0.03)
}

/** 答对：明亮上行三音，连击等级越高越"亮" */
export function playCorrect(tier: number = 0): void {
  const ctx = getCtx()
  if (!ctx) return
  tone(ctx, 523.25, 0, 0.12, 'sine', 0.06)
  tone(ctx, 659.25, 0.06, 0.14, 'sine', 0.06)
  tone(ctx, 783.99, 0.12, 0.18, 'sine', 0.07)
  if (tier >= 2) tone(ctx, 1046.5, 0.18, 0.16, 'triangle', 0.05)
}

/** 答错：低沉短促的下行音（温和，不刺耳） */
export function playWrong(): void {
  const ctx = getCtx()
  if (!ctx) return
  tone(ctx, 246.94, 0, 0.14, 'triangle', 0.06)
  tone(ctx, 185.0, 0.1, 0.2, 'triangle', 0.05)
}

/** 通关 / 完成：上行琶音 */
export function playComplete(): void {
  const ctx = getCtx()
  if (!ctx) return
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((freq, i) => tone(ctx, freq, i * 0.1, 0.3, 'sine', 0.07))
}

/** 倒计时提示音 */
export function playTick(urgent: boolean = false): void {
  const ctx = getCtx()
  if (!ctx) return
  tone(ctx, urgent ? 880 : 660, 0, 0.06, 'square', 0.02)
}
