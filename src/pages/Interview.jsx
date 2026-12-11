import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Headphones, Captions, PhoneOff, Volume2, Check, X, Target, ChevronDown, Baby, User, UserRound, Users } from 'lucide-react'
import { AGE_GROUPS, GENDERS, STAGES, scenarioFor, scenarioById } from '../data/interview.js'
import { scoreInterview, shuffle, grade } from '../lib/engine.js'
import { speak, stop, voiceAvailable } from '../lib/tts.js'
import { useApp, useDraft } from '../state.jsx'
import { Screen, Header, Btn, Bottom, Progress, Ring } from '../components/UI.jsx'
import { PatientView } from '../components/Scene.jsx'

// PDF screen 11: welcome to the clinical interview
export function InterviewIntro() {
  const nav = useNavigate()
  return (
    <Screen tabs>
      <Header title="محور المقابلة العيادية" sub="الواجهة التمهيدية لبدء المقابلة" />
      <div className="welcome">
        <div className="welcome-badge pink"><Headphones size={30} /></div>
        <h2 className="center">مرحباً بك في المقابلة العيادية</h2>
        <div className="card soft-teal">
          <h3 className="card-title">هدف المحور</h3>
          <p>محاكاة المقابلة النفسية التفاعلية مع حالات سريرية افتراضية مختلفة.</p>
        </div>
        <div className="card">
          <h3 className="card-title">خطوات العمل</h3>
          <ol className="num-list">
            <li>اختيار الفئة العمرية المناسبة والجنس.</li>
            <li>الاستماع للحالة الصوتية.</li>
            <li>طرح الأسئلة العيادية واختيار الردود، مع تقييم جودتها وتصحيحها فوراً.</li>
          </ol>
        </div>
      </div>
      <Btn onClick={() => nav('/interview/setup')}>ابدأ المقابلة (اختر الفئة العمرية)</Btn>
    </Screen>
  )
}

const AGE_ICONS = { child: Baby, adolescent: User, adult: UserRound, elderly: Users }

// PDF screen 12: age group and gender
export function InterviewSetup() {
  const nav = useNavigate()
  const [age, setAge] = useState('adult')
  const [gender, setGender] = useState('m')
  const sc = scenarioFor(age, gender)
  return (
    <Screen>
      <Header title="تحديد الفئة العمرية والجنس" back="/interview" />
      <h2 className="section-title">اختر الفئة العمرية المناسبة</h2>
      <div className="grid-2" role="radiogroup">
        {AGE_GROUPS.map((a) => {
          const I = AGE_ICONS[a.id]
          return (
            <button key={a.id} role="radio" aria-checked={age === a.id} className={`tile ${age === a.id ? 'on' : ''}`} onClick={() => setAge(a.id)}>
              <I size={26} strokeWidth={1.6} /><b>{a.label}</b><small dir="ltr">{a.en}</small>
            </button>
          )
        })}
      </div>
      <h2 className="section-title">اختر الجنس</h2>
      <div className="seg big" role="radiogroup">
        {GENDERS.map((g) => (
          <button key={g.id} role="radio" aria-checked={gender === g.id} className={gender === g.id ? 'on' : ''} onClick={() => setGender(g.id)}>
            {g.label} <small dir="ltr">({g.en})</small>
          </button>
        ))}
      </div>
      {sc && (
        <div className="card soft-pink case-peek">
          <b>{sc.patient.name}، {sc.patient.age} {sc.patient.age > 10 ? 'سنة' : 'سنوات'}</b>
          <p>{sc.context}</p>
        </div>
      )}
      <div className="spacer" />
      <Bottom>
        <Btn onClick={() => { sessionStorage.removeItem('iv:' + sc.id); nav(`/interview/${sc.id}/stages`) }}>الانتقال للمقابلة</Btn>
      </Bottom>
    </Screen>
  )
}

// PDF screen 13: the three stages
export function InterviewStages() {
  const { id } = useParams()
  const nav = useNavigate()
  const sc = scenarioById(id)
  if (!sc) return <Navigate to="/interview/setup" replace />
  return (
    <Screen>
      <Header title="المقابلة التفاعلية بثلاث مراحل" sub="حوار متدرج مع الحالة بدل مقطع صوتي واحد" back="/interview/setup" />
      <div className="stage-cards">
        {STAGES.map((s) => (
          <div key={s.n} className="stage-card">
            <span className="stage-n">{s.n}</span>
            <b>{s.title}</b>
            <small>{s.sub}</small>
          </div>
        ))}
      </div>
      <div className="card soft-teal">
        <p>في كل مرحلة: تستمع للحالة، تختار ردك أو سؤالك، وتحصل على تغذية راجعة فورية.</p>
      </div>
      <div className="card">
        <h3 className="card-title">الحالة: {sc.patient.name}</h3>
        <p>{sc.context}</p>
      </div>
      <div className="spacer" />
      <Bottom><Btn onClick={() => nav(`/interview/${sc.id}/session`)}>ابدأ المرحلة 1: المقابلة الترحيبية</Btn></Bottom>
    </Screen>
  )
}

// PDF screens 14 to 16: stage-by-stage dialogue with immediate feedback
export function InterviewSession() {
  const { id } = useParams()
  const nav = useNavigate()
  const sc = scenarioById(id)
  const { saveSession } = useApp()
  const [st, setSt] = useDraft('iv:' + id, { turn: 0, picks: [], started: Date.now() })
  const [speaking, setSpeaking] = useState(false)
  const [cc, setCc] = useState(true)
  const [goalsOpen, setGoalsOpen] = useState(false)
  const run = useRef(0)
  const saving = useRef(false)
  const turn = sc?.turns[st.turn]
  const order = useMemo(() => (turn ? shuffle(turn.options, st.turn * 7 + (id?.length || 3)) : []), [turn, st.turn, id])
  const tries = st.picks[st.turn] || []
  const solved = tries.some((i) => turn?.options[i]?.ok)

  async function listen() {
    if (!turn) return
    const my = ++run.current
    setSpeaking(true)
    await speak(turn.patient.replace(/\([^)]*\)/g, ''), { gender: sc.patient.gender })
    if (my === run.current) setSpeaking(false)
  }
  useEffect(() => { listen(); return () => { run.current++; stop() } }, [st.turn]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!sc) return <Navigate to="/interview/setup" replace />
  if (!turn) return <Navigate to={`/interview/${id}/report`} replace />
  const stage = STAGES[turn.stage - 1]

  function pick(i) {
    if (solved || tries.includes(i)) return
    setSt((s) => { const p = [...s.picks]; p[s.turn] = [...(p[s.turn] || []), i]; return { ...s, picks: p } })
  }
  async function next() {
    run.current++; stop()
    if (st.turn + 1 < sc.turns.length) { setSt((s) => ({ ...s, turn: s.turn + 1 })); return }
    if (saving.current) return
    saving.current = true
    const r = scoreInterview(sc, st.picks)
    await saveSession({
      kind: 'interview', caseId: sc.id, title: `مقابلة: ${sc.patient.name} (${sc.focus})`, score: r.quality,
      answers: { picks: st.picks }, feedback: { stages: r.stages.map((x) => x.score) },
      durationS: Math.round((Date.now() - (st.started || Date.now())) / 1000),
    })
    nav(`/interview/${id}/report`, { replace: true })
  }
  async function end() {
    run.current++; stop()
    const answered = st.picks.filter((p) => p && p.length).length
    if (answered === 0) { nav('/interview', { replace: true }); return }
    if (saving.current) return
    saving.current = true
    const r = scoreInterview({ ...sc, turns: sc.turns.slice(0, answered) }, st.picks)
    await saveSession({ kind: 'interview', caseId: sc.id, title: `مقابلة (غير مكتملة): ${sc.patient.name}`, score: r.quality, answers: { picks: st.picks }, feedback: {}, durationS: 0 })
    nav(`/interview/${id}/report`, { replace: true })
  }

  return (
    <Screen className="iv">
      <Header title={`المرحلة ${stage.n}: ${stage.title}`} sub={stage.sub} back={`/interview/${id}/stages`} />
      <div className="stage-tabs">
        {STAGES.map((s) => <span key={s.n} className={s.n === stage.n ? 'on' : s.n < stage.n ? 'done' : ''}>{s.n}. {s.short}</span>)}
      </div>
      <Progress value={Math.round((100 * st.turn) / sc.turns.length)} />

      <button className="goals-toggle" onClick={() => setGoalsOpen(!goalsOpen)} aria-expanded={goalsOpen}>
        <Target size={16} /> أهداف المرحلة <ChevronDown size={16} className={goalsOpen ? 'flip' : ''} />
      </button>
      {goalsOpen && <ul className="goals">{stage.goals.map((g) => <li key={g}>{g}</li>)}</ul>}

      <div className="call">
        <PatientView patient={sc.patient} speaking={speaking} size={150} badge="حالة افتراضية"
          top={<span className="live"><i />الحالة {st.turn + 1} / {sc.turns.length}</span>} />
        <div className="call-bar">
          <button className="cb" onClick={listen} aria-label="إعادة الاستماع"><Volume2 size={20} /><small>استماع</small></button>
          <button className={`cb ${cc ? 'on' : ''}`} onClick={() => setCc(!cc)} aria-label="الترجمة"><Captions size={20} /><small>الترجمة</small></button>
          <button className="cb end" onClick={end} aria-label="إنهاء المقابلة"><PhoneOff size={20} /><small>إنهاء</small></button>
        </div>
      </div>
      {!voiceAvailable() && <p className="muted small center">الصوت العربي غير متوفر على هذا المتصفح، تابع عبر الترجمة.</p>}

      {cc && <div className="bubble"><span className="who">الحالة:</span> «{turn.patient}»</div>}

      <div className="replies">
        {order.map(([o, i]) => {
          const chosen = tries.includes(i)
          const cls = chosen ? (o.ok ? 'good' : 'bad') : solved && o.ok ? 'good' : ''
          return (
            <button key={i} className={`reply ${cls}`} onClick={() => pick(i)} disabled={solved && !chosen}>
              <span>«{o.text}»</span>
              {chosen && (
                <span className="verdict">{o.ok ? <Check size={16} /> : <X size={16} />} {o.tag}</span>
              )}
              {chosen && !o.ok && <small className="why">{o.why}</small>}
            </button>
          )
        })}
      </div>
      {tries.length > 0 && !solved && <p className="hint">جرّب رداً آخر: محاولتك الأولى هي التي تُحتسب في التقييم.</p>}
      <Bottom>
        <Btn disabled={!solved} onClick={next}>
          {st.turn + 1 >= sc.turns.length ? 'إنهاء وعرض التقييم' : sc.turns[st.turn + 1].stage !== turn.stage ? `الانتقال للمرحلة ${turn.stage + 1}` : 'متابعة الحوار'}
        </Btn>
      </Bottom>
    </Screen>
  )
}

// PDF screen 17: interview evaluation and clinical correction
export function InterviewReport() {
  const { id } = useParams()
  const nav = useNavigate()
  const sc = scenarioById(id)
  const [st] = useDraft('iv:' + id, { turn: 0, picks: [] })
  if (!sc) return <Navigate to="/interview" replace />
  if (!st.picks.some((p) => p && p.length)) return <Navigate to={`/interview/${id}/stages`} replace />
  const answered = st.picks.filter((p) => p && p.length).length || sc.turns.length
  const r = scoreInterview({ ...sc, turns: sc.turns.slice(0, answered) }, st.picks)
  const g = grade(r.quality)
  return (
    <Screen>
      <Header title="تقييم المقابلة والتصحيح العيادي" sub="تقييم دقة الأسئلة المطروحة في المراحل الثلاث" back="/home" />
      <div className="report-head">
        <Ring value={r.quality} label="الجودة" />
        <div><b className={`grade tone-${g.tone}`}>{g.label}</b><p className="muted">{sc.patient.name} · {sc.focus}</p></div>
      </div>
      <div className="card soft-good rep">
        <h3>تقييم السؤال المطروح (جودة: {r.quality}%)</h3>
        <p>اخترت الرد المناسب من المحاولة الأولى في {r.good} من {r.total} مواقف.</p>
        {r.stages.map((s) => (
          <div key={s.n} className="stage-score"><span>{s.n}. {s.title}</span><Progress value={s.score} tone={s.score >= 70 ? 'good' : s.score >= 50 ? 'warn' : 'bad'} /><b>{s.score}%</b></div>
        ))}
      </div>
      <div className={`card ${r.corrections.length ? 'soft-warn' : 'soft-teal'} rep`}>
        <h3>التصحيح والتوجيه العيادي</h3>
        {r.corrections.length === 0 && <p>لا أخطاء: حافظت على الألفة، استكشفت الأعراض، وقدمت خطة واضحة.</p>}
        {r.corrections.map((c, i) => (
          <div key={i} className="corr">
            <p className="muted small">المرحلة {c.stage} · الحالة: «{c.patient}»</p>
            <p><X size={14} className="bad-ic" /> قلت: «{c.said}» <em>({c.tag})</em></p>
            <p className="small">{c.why}</p>
            <p><Check size={14} className="good-ic" /> الأفضل: «{c.better}»</p>
          </div>
        ))}
        <p className="muted small">تذكير: يُفضَّل دائماً ربط الأعراض الحالية بالتاريخ الأسري والضغوط البيئية المحيطة، وعدم تجاوز تقييم الخطر.</p>
      </div>
      <Bottom>
        <Btn onClick={() => nav('/library')}>الانتقال للمكتبة الرقمية والمراجع</Btn>
        <div className="row-btns">
          <Btn kind="ghost" arrow={false} onClick={() => nav('/interview/setup')}>مقابلة أخرى</Btn>
          <Btn kind="ghost" arrow={false} onClick={() => nav('/home')}>القائمة الرئيسية</Btn>
        </div>
      </Bottom>
    </Screen>
  )
}
