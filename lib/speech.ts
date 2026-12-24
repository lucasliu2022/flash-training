/** 浏览器语音合成发音（Web Speech API），无需静态音频资源 */

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function speakWord(text: string, rate: number = 0.9): void {
  if (!speechSupported()) return
  try {
    const synth = window.speechSynthesis
    synth.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-US'
    utterance.rate = rate
    utterance.pitch = 1
    const voices = synth.getVoices()
    const voice =
      voices.find((v) => v.lang?.toLowerCase() === 'en-us') ??
      voices.find((v) => v.lang?.toLowerCase().startsWith('en'))
    if (voice) utterance.voice = voice
    synth.speak(utterance)
  } catch {
    // 忽略语音合成错误
  }
}

export function stopSpeech(): void {
  if (!speechSupported()) return
  try {
    window.speechSynthesis.cancel()
  } catch {
    // ignore
  }
}
