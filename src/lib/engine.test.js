import { describe, it, expect } from 'vitest'
import { normalize, detectTopics, patientReply, evaluateInterview, scoreDiagnosis } from './engine.js'
import { CASES, caseById } from '../data/cases.js'

describe('normalize', () => {
  it('unifies alef, ta marbuta and removes harakat', () => {
    expect(normalize('أَهلاً بِكِ في الجلسة؟')).toBe('اهلا بك في الجلسه')
  })
})

describe('detectTopics', () => {
  it('finds sleep and suicide topics', () => {
    expect(detectTopics('كيف هو نومك؟')).toContain('sleep')
    expect(detectTopics('هل راودتك أفكار حول الانتحار؟')).toContain('suicide')
    expect(detectTopics('هل تراودك أفكار بإيذاء نفسك؟')).toContain('suicide')
  })
  it('does not read a greeting as family', () => {
    expect(detectTopics('أهلاً وسهلاً')).not.toContain('family')
  })
})

describe('patientReply', () => {
  const laila = caseById('gad-laila')
  it('answers topic questions from the case', () => {
    expect(patientReply(laila, 'كيف هو نومك هذه الأيام؟').reply).toBe(laila.a.sleep)
    expect(patientReply(laila, 'متى بدأت هذه الأعراض؟').topics).toEqual(['onset'])
  })
  it('uses case-specific answers first', () => {
    expect(patientReply(laila, 'هل تأتيك نوبات هلع فجأة؟').reply).toMatch(/ليست نوبات/)
  })
  it('falls back politely on unknown questions', () => {
    expect(patientReply(laila, 'ما لونك المفضل').topics).toEqual([])
  })
  it('every case answers every common topic', () => {
    for (const c of CASES) for (const t of c.key) expect(c.a[t], c.id + ':' + t).toBeTruthy()
  })
})

describe('evaluateInterview', () => {
  const karim = caseById('mdd-karim')
  it('rewards a complete interview', () => {
    const qs = ['مرحباً، أتفهم أن المجيء صعب. ما الذي جاء بك اليوم؟', 'متى بدأ هذا؟', 'كيف هو مزاجك؟',
      'حدثني عن الأشياء التي كنت تستمتع بها', 'كيف هو نومك؟', 'وماذا عن الأكل والوزن؟', 'كيف هي طاقتك؟',
      'كيف هو تركيزك في العمل؟', 'هل تدخن أو تتعاطى مواد؟', 'أتفهم أن هذا مؤلم. هل راودتك أفكار حول الموت أو الانتحار؟',
      'إذا فهمتك جيداً، أنت تعاني منذ أربعة أشهر...']
    const tr = []
    for (const q of qs) { tr.push({ from: 'clinician', text: q }); const r = patientReply(karim, q); tr.push({ from: 'patient', text: r.reply, topics: r.topics }) }
    const ev = evaluateInterview(karim, tr)
    expect(ev.missed).toEqual([])
    expect(ev.score).toBeGreaterThanOrEqual(85)
  })
  it('flags a missing risk assessment', () => {
    const ev = evaluateInterview(karim, [{ from: 'clinician', text: 'هل تنام؟' }, { from: 'patient', text: '', topics: ['sleep'] }])
    expect(ev.score).toBeLessThan(40)
    expect(ev.tips.join(' ')).toMatch(/الانتحارية/)
  })
})

describe('scoreDiagnosis', () => {
  it('gives full marks for a correct, justified answer', () => {
    const c = caseById('panic-sara')
    const picks = c.symptoms.map((s, i) => (s.present ? i : -1)).filter((i) => i >= 0)
    const r = scoreDiagnosis(c, picks, c.answer, 'نوبات متكررة غير متوقعة مع قلق استباقي وتجنب لأكثر من شهر والفحوص سليمة')
    expect(r.correct).toBe(true)
    expect(r.score).toBe(100)
  })
})
