// Patient voice: native TTS inside the Android/iOS app, Web Speech in browsers,
// and a silent timed fallback (captions only) when no Arabic voice exists.
import { Capacitor } from '@capacitor/core'
import { TextToSpeech } from '@capacitor-community/text-to-speech'

const native = Capacitor.isNativePlatform()
let token = 0
let timer = null

export const estimateMs = (text) => Math.max(1500, text.length * 75)

function arabicVoice(gender) {
  if (typeof speechSynthesis === 'undefined') return null
  const vs = speechSynthesis.getVoices().filter((v) => /^ar/i.test(v.lang))
  if (!vs.length) return null
  const female = /(female|zariyah|salma|hoda|laila|mariam|fatima|amina|google)/i
  const male = /(male|hamed|naayf|tarik|maged|shakir|omar)/i
  return vs.find((v) => (gender === 'f' ? female : male).test(v.name)) || vs[0]
}

export function voiceAvailable() {
  if (native) return true
  return !!arabicVoice('f')
}

// Warm up the browser voice list (it loads asynchronously in Chrome).
if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.getVoices()
  speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices()
}

export function stop() {
  token++
  clearTimeout(timer)
  if (native) TextToSpeech.stop().catch(() => {})
  else if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
}

// Resolves when finished (or stopped). Never rejects.
export function speak(text, { gender = 'f', rate = 0.95, muted = false } = {}) {
  stop()
  const my = ++token
  const silent = () => new Promise((res) => { timer = setTimeout(res, estimateMs(text)) })
  if (muted) return silent()
  if (native) {
    return TextToSpeech.speak({ text, lang: 'ar-SA', rate, pitch: gender === 'f' ? 1.1 : 0.9, volume: 1 })
      .catch(() => (my === token ? silent() : undefined))
  }
  const v = arabicVoice(gender)
  if (!v) return silent()
  return new Promise((res) => {
    const u = new SpeechSynthesisUtterance(text)
    u.voice = v
    u.lang = v.lang
    u.rate = rate
    u.pitch = gender === 'f' ? 1.1 : 0.85
    let t = null
    const done = () => { clearTimeout(t); res() }
    u.onend = done
    u.onerror = done
    // safety net: some engines never fire onend (timer is per utterance; stop() clears the latest)
    t = timer = setTimeout(done, estimateMs(text) * 2 + 2000)
    speechSynthesis.speak(u)
  })
}
