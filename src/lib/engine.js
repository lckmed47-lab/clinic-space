// Scoring for the diagnosis axis (report, PDF screen 9) and the interview axis (report, screen 17).
import { SCALES, scaleBand } from '../data/diagnosis.js'
import { STAGES } from '../data/interview.js'

export function normalize(s = '') {
  return String(s)
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[؟?!.,،؛:"'()«»\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

const pct = (x) => Math.max(0, Math.min(100, Math.round(x)))

// a = { picks: number[], choice: number, scale: string, treat: number, why: string }
export function scoreDiagnosis(c, a) {
  const picked = new Set(a.picks || [])
  const symptoms = c.symptoms.map((s, i) => ({ ...s, picked: picked.has(i) }))
  const missed = symptoms.filter((s) => s.present && !s.picked)
  const wrong = symptoms.filter((s) => !s.present && s.picked)
  const details = pct((100 * symptoms.filter((s) => s.picked === s.present).length) / symptoms.length)

  const dxOk = a.choice === c.answer
  const scaleOk = a.scale === c.scale.answer
  const diagnosis = pct((dxOk ? 70 : 0) + (scaleOk ? 30 : 0))

  const why = normalize(a.why)
  const keyHits = c.treatKeys.filter((k) => why.includes(normalize(k))).length
  const treatOk = a.treat === c.treatAnswer
  const treatment = pct((treatOk ? 70 : 0) + Math.min(30, keyHits * 10) + (why.split(' ').length >= 8 && keyHits === 0 ? 5 : 0))

  const sc = SCALES[c.scale.answer]
  return {
    overall: pct((diagnosis + details + treatment) / 3),
    diagnosis, details, treatment,
    dxOk, scaleOk, treatOk,
    answer: c.options[c.answer],
    chosen: c.options[a.choice] ?? '',
    scaleName: sc.name, scaleScore: c.scale.score, scaleMax: sc.max, scaleBand: scaleBand(c.scale.answer, c.scale.score),
    missed: missed.map((s) => s.label),
    wrong: wrong.map((s) => s.label),
    rationale: c.rationale,
    treatAnswer: c.treatments[c.treatAnswer],
    treatWhy: c.treatWhy,
    keyHits,
  }
}

// picks: per turn, the list of option indexes tried in order (first one counts for the score)
export function scoreInterview(scenario, picks) {
  const stages = STAGES.map((s) => ({ ...s, total: 0, good: 0 }))
  const corrections = []
  scenario.turns.forEach((t, i) => {
    const st = stages[t.stage - 1]
    st.total++
    const tries = picks[i] || []
    const first = t.options[tries[0]]
    if (first?.ok) st.good++
    for (const idx of tries) {
      const o = t.options[idx]
      if (o && !o.ok) corrections.push({ stage: t.stage, patient: t.patient, said: o.text, tag: o.tag, why: o.why, better: t.options.find((x) => x.ok).text })
    }
  })
  const total = scenario.turns.length
  const good = stages.reduce((s, x) => s + x.good, 0)
  return {
    quality: pct((100 * good) / total),
    stages: stages.map((s) => ({ n: s.n, title: s.title, score: s.total ? pct((100 * s.good) / s.total) : 0 })),
    corrections,
    good, total,
  }
}

export function grade(score) {
  if (score >= 85) return { label: 'ممتاز', tone: 'good' }
  if (score >= 70) return { label: 'جيد جداً', tone: 'good' }
  if (score >= 50) return { label: 'مقبول', tone: 'mid' }
  return { label: 'يحتاج تدريباً', tone: 'low' }
}

export function shuffle(arr, seed = 1) {
  const a = arr.map((x, i) => [x, i])
  let s = seed
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280
    const j = Math.floor((s / 233280) * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
