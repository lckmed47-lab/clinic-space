import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Play, Pause, RotateCcw, Check, ChevronLeft, AlertTriangle, CheckCircle2, Captions, ClipboardList } from 'lucide-react'
import { DIAG_CATEGORIES, SCALES, casesOf, diagById, scaleBand } from '../data/diagnosis.js'
import { scoreDiagnosis, grade } from '../lib/engine.js'
import { speak, stop, estimateMs, voiceAvailable } from '../lib/tts.js'
import { useApp, useDraft } from '../state.jsx'
import { Screen, Header, Btn, Bottom, Progress, Ring, Steps } from '../components/UI.jsx'
import { PatientView } from '../components/Scene.jsx'

const EMPTY = { picks: [], choice: null, scale: null, scaleFirst: null, treat: null, why: '', watched: false, started: 0 }
const useDx = (id) => useDraft('dx:' + id, { ...EMPTY, started: Date.now() })

// PDF screen 5: disorder classification
export function DiagCategories() {
  const nav = useNavigate()
  const { sessions } = useApp()
  const doneIds = new Set(sessions.filter((s) => s.kind === 'diagnosis').map((s) => s.caseId))
  function open(cat) {
    const list = casesOf(cat)
    const next = list.find((c) => !doneIds.has(c.id)) || list[Math.floor(Math.random() * list.length)]
    sessionStorage.removeItem('dx:' + next.id)
    nav(`/diagnosis/${next.id}/video`)
  }
  return (
    <Screen tabs>
      <Header title="محور التشخيص العيادي" sub="اختر تصنيف الاضطراب لبدء تحليل الحالة السريرية" />
      <div className="cat-list">
        {DIAG_CATEGORIES.map((c, i) => {
          const list = casesOf(c.id)
          const done = list.filter((x) => doneIds.has(x.id)).length
          return (
            <button key={c.id} className={`cat tint-${['teal', 'pink', 'sage'][i % 3]}`} onClick={() => open(c.id)}>
              <span className="cat-n">{i + 1}</span>
              <span className="cat-txt"><b>{c.title}</b><small>{list.length} {list.length > 1 ? 'حالات' : 'حالة'} · أنجزت {done}</small></span>
              <ChevronLeft size={20} />
            </button>
          )
        })}
      </div>
      <Btn kind="ghost" arrow={false} onClick={() => nav('/home')}>رجوع للرئيسية</Btn>
    </Screen>
  )
}

function useCase() {
  const { id } = useParams()
  return diagById(id)
}

// PDF screen 6: case video + symptom extraction
export function DiagVideo() {
  const c = useCase()
  const nav = useNavigate()
  const [d, setD] = useDx(c?.id)
  const [playing, setPlaying] = useState(false)
  const [line, setLine] = useState(-1)
  const [cc, setCc] = useState(true)
  const run = useRef(0)
  const total = useMemo(() => (c ? c.script.reduce((s, t) => s + estimateMs(t), 0) : 0), [c])
  useEffect(() => () => { run.current++; stop() }, [])
  if (!c) return <Navigate to="/diagnosis" replace />

  async function play(from = line < 0 || line >= c.script.length - 1 ? 0 : line) {
    const my = ++run.current
    setPlaying(true)
    for (let i = from; i < c.script.length; i++) {
      if (my !== run.current) return
      setLine(i)
      await speak(c.script[i], { gender: c.patient.gender })
    }
    if (my === run.current) { setPlaying(false); setD((x) => ({ ...x, watched: true })) }
  }
  function pause() { run.current++; stop(); setPlaying(false) }

  const elapsed = line < 0 ? 0 : c.script.slice(0, line + (playing ? 0 : 1)).reduce((s, t) => s + estimateMs(t), 0)
  const pct = Math.round((100 * elapsed) / total)
  const fmt = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
  const toggle = (i) => setD((x) => ({ ...x, picks: x.picks.includes(i) ? x.picks.filter((p) => p !== i) : [...x.picks, i] }))
  const cat = DIAG_CATEGORIES.find((x) => x.id === c.category)

  return (
    <Screen>
      <Header title="عرض الحالة واستخراج الأعراض" sub={cat?.title} back="/diagnosis" />
      <Steps n={1} total={4} label="الفيديو والأعراض" />
      <div className="video">
        <PatientView patient={c.patient} speaking={playing} size={200}
          badge={`${c.patient.age} سنة · مريض افتراضي`}
          top={<span className="live"><i />{fmt(elapsed)} / {fmt(total)}</span>}
          caption={cc && line >= 0 ? c.script[line] : null} />
        {!playing && line < 0 && (
          <button className="video-play" aria-label="تشغيل الفيديو" onClick={() => play(0)}><Play size={34} fill="currentColor" /></button>
        )}
        <div className="video-bar">
          <button className="icon-btn" aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'} onClick={() => (playing ? pause() : play())}>
            {playing ? <Pause size={20} /> : <Play size={20} />}
          </button>
          <Progress value={pct} />
          <button className="icon-btn" aria-label="إعادة" onClick={() => { pause(); setLine(-1); setTimeout(() => play(0), 50) }}><RotateCcw size={18} /></button>
          <button className={`icon-btn ${cc ? 'on' : ''}`} aria-label="الترجمة" onClick={() => setCc(!cc)}><Captions size={18} /></button>
        </div>
      </div>
      {!voiceAvailable() && <p className="muted small center">لا يوجد صوت عربي على هذا المتصفح: تابع الحالة عبر الترجمة المكتوبة.</p>}

      <div className="card">
        <h3 className="card-title"><ClipboardList size={18} /> استخراج الأعراض واستبيان الحالة</h3>
        <p className="muted small">({c.patient.name} {c.patient.age} سنة) حدد الأعراض التي لاحظتها في الحالة:</p>
        <div className="checks">
          {c.symptoms.map((s, i) => (
            <button key={i} role="checkbox" aria-checked={d.picks.includes(i)} className={`check ${d.picks.includes(i) ? 'on' : ''}`} onClick={() => toggle(i)}>
              <span className="box">{d.picks.includes(i) && <Check size={14} strokeWidth={3} />}</span>{s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">التشخيص المرجّح</h3>
        <div className="choice-list compact" role="radiogroup">
          {c.options.map((o, i) => (
            <button key={i} role="radio" aria-checked={d.choice === i} className={`choice ${d.choice === i ? 'on' : ''}`} onClick={() => setD((x) => ({ ...x, choice: i }))}>
              <span className="radio" /><span className="choice-txt"><b>{o}</b></span>
            </button>
          ))}
        </div>
      </div>
      <Bottom>
        <Btn disabled={d.choice === null || d.picks.length === 0} onClick={() => { pause(); nav(`/diagnosis/${c.id}/scale`) }}>التالي: اختيار الاستبيان والمقياس</Btn>
      </Bottom>
    </Screen>
  )
}

// PDF screen 7: questionnaire and scale
export function DiagScale() {
  const c = useCase()
  const nav = useNavigate()
  const [d, setD] = useDx(c?.id)
  const [applied, setApplied] = useState(!!d.scale && d.scale === c?.scale.answer)
  if (!c) return <Navigate to="/diagnosis" replace />
  const sel = d.scale
  const right = sel === c.scale.answer
  const sc = SCALES[c.scale.answer]
  return (
    <Screen>
      <Header title="اختيار الاستبيان والمقياس" sub={`اختر المقياس المناسب لتشخيص شدة الأعراض لدى ${c.patient.name}`} back={`/diagnosis/${c.id}/video`} />
      <Steps n={2} total={4} label="المقياس" />
      <div className="choice-list" role="radiogroup">
        {c.scale.options.map((id) => (
          <button key={id} role="radio" aria-checked={sel === id} className={`choice ${sel === id ? 'on' : ''}`}
            onClick={() => { setApplied(false); setD((x) => ({ ...x, scale: id })) }}>
            <span className="radio" />
            <span className="choice-txt"><b dir="ltr">{SCALES[id].name}</b><small>{SCALES[id].full}</small></span>
          </button>
        ))}
      </div>
      {sel && !applied && (
        <Btn kind="soft" arrow={false} onClick={() => { setApplied(true); setD((x) => ({ ...x, scaleFirst: x.scaleFirst ?? sel })) }}>تطبيق المقياس على الحالة</Btn>
      )}
      {applied && right && (
        <div className="card soft-good result-card">
          <CheckCircle2 size={22} />
          <div>
            <b>نتيجة {c.patient.name} على {sc.name}: {c.scale.score} / {sc.max}</b>
            <p>المستوى: <strong>{scaleBand(c.scale.answer, c.scale.score)}</strong></p>
            <Progress value={Math.round((100 * ((c.scale.score - (sc.min || 0)) / (sc.max - (sc.min || 0)))))} tone="good" />
          </div>
        </div>
      )}
      {applied && !right && (
        <div className="card soft-warn result-card">
          <AlertTriangle size={22} />
          <div><b>هذا المقياس لا يقيس الأعراض الرئيسية للحالة.</b><p>راجع الأعراض التي استخرجتها واختر مقياساً آخر. اختيارك الأول سيُحتسب في التقرير.</p></div>
        </div>
      )}
      <div className="spacer" />
      <Bottom>
        <Btn disabled={!applied || !right} onClick={() => nav(`/diagnosis/${c.id}/plan`)}>التالي: صياغة الخطة العلاجية</Btn>
      </Bottom>
    </Screen>
  )
}

// PDF screen 8: treatment plan and justification
export function DiagPlan() {
  const c = useCase()
  const nav = useNavigate()
  const { saveSession } = useApp()
  const [d, setD] = useDx(c?.id)
  const [busy, setBusy] = useState(false)
  const saving = useRef(false)
  if (!c) return <Navigate to="/diagnosis" replace />
  async function finish() {
    if (saving.current) return
    saving.current = true
    setBusy(true)
    const r = scoreDiagnosis(c, { ...d, scale: d.scaleFirst ?? d.scale })
    await saveSession({
      kind: 'diagnosis', caseId: c.id, title: `تشخيص: ${c.title}`, score: r.overall,
      answers: { picks: d.picks, choice: d.choice, scale: d.scaleFirst ?? d.scale, treat: d.treat, why: d.why },
      feedback: { diagnosis: r.diagnosis, details: r.details, treatment: r.treatment },
      durationS: Math.round((Date.now() - (d.started || Date.now())) / 1000),
    })
    setD((x) => ({ ...x, report: r }))
    nav(`/diagnosis/${c.id}/report`, { replace: true })
  }
  return (
    <Screen>
      <Header title="اقتراح الخطة العلاجية والتبرير" back={`/diagnosis/${c.id}/scale`} />
      <Steps n={3} total={4} label="الخطة العلاجية" />
      <h2 className="section-title">ما هو العلاج المناسب للحالة؟ ولماذا؟</h2>
      <div className="choice-list compact" role="radiogroup">
        {c.treatments.map((t, i) => (
          <button key={i} role="radio" aria-checked={d.treat === i} className={`choice ${d.treat === i ? 'on' : ''}`} onClick={() => setD((x) => ({ ...x, treat: i }))}>
            <span className="radio" /><span className="choice-txt"><b>{t}</b></span>
          </button>
        ))}
      </div>
      <label className="field">
        <span>التبرير السريري</span>
        <textarea rows={4} value={d.why} onChange={(e) => setD((x) => ({ ...x, why: e.target.value }))}
          placeholder={`مثال: لأن حالة ${c.patient.name} تعاني من… لذلك فإن…`} />
        <small className="muted">اذكر الأعراض التي تبرر اختيارك والتقنيات التي ستستعملها.</small>
      </label>
      <Bottom>
        <Btn disabled={d.treat === null || d.why.trim().length < 10 || busy} onClick={finish}>{busy ? 'جارٍ التقييم…' : 'إنهاء وعرض التقرير والتغذية الراجعة'}</Btn>
      </Bottom>
    </Screen>
  )
}

// PDF screen 9: evaluation report
export function DiagReport() {
  const c = useCase()
  const nav = useNavigate()
  const [d] = useDx(c?.id)
  if (!c) return <Navigate to="/diagnosis" replace />
  if (!d.report && d.choice === null) return <Navigate to={`/diagnosis/${c.id}/video`} replace />
  const r = d.report || scoreDiagnosis(c, { ...d, scale: d.scaleFirst ?? d.scale })
  const g = grade(r.overall)
  return (
    <Screen>
      <Header title="تقرير التقييم والتغذية الراجعة" sub="عرض نسب الدقة والتفاصيل المهملة" back="/home" />
      <Steps n={4} total={4} label="التقرير" />
      <div className="report-head">
        <Ring value={r.overall} label="النتيجة" />
        <div><b className={`grade tone-${g.tone}`}>{g.label}</b><p className="muted">{c.patient.name} · {c.title}</p></div>
      </div>

      <div className={`card ${r.dxOk ? 'soft-good' : 'soft-bad'} rep`}>
        <h3>تأكيد التشخيص (الدقة: {r.diagnosis}%)</h3>
        <p>{r.dxOk ? `تم تشخيص «${r.answer}» بدقة` : `اخترت «${r.chosen}»، والتشخيص الصحيح هو «${r.answer}»`}، {r.scaleOk ? 'واستعملت المقياس المناسب' : 'لكن المقياس الأول الذي اخترته لم يكن مناسباً'}: {r.scaleName} بلغت درجته {r.scaleScore} ({r.scaleBand}).</p>
        <p className="muted small">{r.rationale}</p>
      </div>

      <div className={`card ${r.missed.length || r.wrong.length ? 'soft-warn' : 'soft-good'} rep`}>
        <h3>دقة استخراج الأعراض ({r.details}%)</h3>
        {r.missed.length > 0 && <><p>تفاصيل تم إهمالها:</p><ul>{r.missed.map((m) => <li key={m}>{m}</li>)}</ul></>}
        {r.wrong.length > 0 && <><p>أعراض أضفتها وليست موجودة في الحالة:</p><ul>{r.wrong.map((m) => <li key={m}>{m}</li>)}</ul></>}
        {!r.missed.length && !r.wrong.length && <p>استخرجت كل الأعراض بدقة.</p>}
      </div>

      <div className={`card ${r.treatOk ? 'soft-teal' : 'soft-bad'} rep`}>
        <h3>التوجيه العلاجي ({r.treatment}%)</h3>
        <p>{r.treatOk ? 'اقتراحك العلاجي مناسب.' : `الخيار الأنسب: ${r.treatAnswer}.`}</p>
        <p className="muted small">{r.treatWhy}</p>
      </div>

      <Bottom>
        <Btn onClick={() => nav('/interview')}>الانتقال إلى محور المقابلة</Btn>
        <div className="row-btns">
          <Btn kind="ghost" arrow={false} onClick={() => nav('/diagnosis')}>حالة أخرى</Btn>
          <Btn kind="ghost" arrow={false} onClick={() => nav('/home')}>القائمة الرئيسية</Btn>
        </div>
      </Bottom>
    </Screen>
  )
}
