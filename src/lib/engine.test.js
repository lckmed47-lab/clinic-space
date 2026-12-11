import { describe, it, expect } from 'vitest'
import { normalize, scoreDiagnosis, scoreInterview, shuffle } from './engine.js'
import { DIAG_CASES, DIAG_CATEGORIES, SCALES, diagById, scaleBand } from '../data/diagnosis.js'
import { SCENARIOS, AGE_GROUPS, GENDERS, scenarioFor } from '../data/interview.js'

describe('content integrity', () => {
  it('every diagnosis category has at least one case', () => {
    for (const cat of DIAG_CATEGORIES) expect(DIAG_CASES.some((c) => c.category === cat.id), cat.id).toBe(true)
  })
  it('every case is consistent', () => {
    for (const c of DIAG_CASES) {
      expect(c.options[c.answer], c.id).toBeTruthy()
      expect(c.treatments[c.treatAnswer], c.id).toBeTruthy()
      expect(c.scale.options).toContain(c.scale.answer)
      for (const s of c.scale.options) expect(SCALES[s], s).toBeTruthy()
      expect(scaleBand(c.scale.answer, c.scale.score), c.id).not.toBe('')
      expect(c.symptoms.some((s) => s.present) && c.symptoms.some((s) => !s.present)).toBe(true)
    }
  })
  it('every age group and gender has a scenario with exactly one good reply per turn', () => {
    for (const a of AGE_GROUPS) for (const g of GENDERS) expect(scenarioFor(a.id, g.id), a.id + g.id).toBeTruthy()
    for (const s of SCENARIOS) for (const t of s.turns) {
      expect(t.options.filter((o) => o.ok).length, s.id).toBe(1)
      for (const o of t.options.filter((x) => !x.ok)) expect(o.why, s.id).toBeTruthy()
    }
  })
})

describe('normalize', () => {
  it('unifies letters and strips marks', () => expect(normalize('أَفكارٌ كارثيّة')).toBe('افكار كارثيه'))
})

describe('scoreDiagnosis', () => {
  const c = diagById('gad-ahmed')
  const all = c.symptoms.map((s, i) => (s.present ? i : -1)).filter((i) => i >= 0)
  it('gives full marks for a perfect answer', () => {
    const r = scoreDiagnosis(c, { picks: all, choice: 0, scale: 'GAD7', treat: 0, why: 'أفكار كارثية وقلق مفرط، إعادة البناء المعرفي والاسترخاء العضلي' })
    expect(r).toMatchObject({ diagnosis: 100, details: 100, treatment: 100, overall: 100, scaleBand: 'شديد' })
  })
  it('reports missed details and wrong scale', () => {
    const r = scoreDiagnosis(c, { picks: [0], choice: 0, scale: 'BDI2', treat: 1, why: '' })
    expect(r.diagnosis).toBe(70)
    expect(r.missed.length).toBe(3)
    expect(r.treatment).toBe(0)
  })
})

describe('scoreInterview', () => {
  const s = scenarioFor('adult', 'm')
  const good = s.turns.map((t) => [t.options.findIndex((o) => o.ok)])
  it('100% when every first reply is right', () => {
    const r = scoreInterview(s, good)
    expect(r.quality).toBe(100)
    expect(r.corrections).toEqual([])
  })
  it('counts only the first try and lists corrections', () => {
    const p = [...good]
    const bad = s.turns[1].options.findIndex((o) => !o.ok)
    p[1] = [bad, good[1][0]]
    const r = scoreInterview(s, p)
    expect(r.quality).toBe(75)
    expect(r.corrections).toHaveLength(1)
    expect(r.stages[1].score).toBe(50)
  })
})

describe('shuffle', () => {
  it('keeps all items', () => expect(shuffle([1, 2, 3], 7).map((x) => x[0]).sort()).toEqual([1, 2, 3]))
})
