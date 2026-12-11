import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Check } from 'lucide-react'
import { useApp, LEVELS } from '../state.jsx'
import { Btn, Screen, Header, Steps } from '../components/UI.jsx'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// PDF screen 1: personal data (name + email)
export function Auth() {
  const { register } = useApp()
  const nav = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const n = {}
    if (name.trim().length < 2) n.name = 'اكتب اسمك الكامل (حرفان على الأقل).'
    if (!EMAIL.test(email.trim())) n.email = 'اكتب بريداً إلكترونياً صحيحاً، مثل name@mail.com'
    setErr(n)
    if (Object.keys(n).length) return
    setBusy(true)
    await register(name, email)
    setBusy(false)
    nav('/welcome', { replace: true })
  }

  return (
    <Screen className="auth">
      <div className="auth-hero">
        <img className="logo auth-logo" src="./logo.png" alt="" width="150" height="150" />
        <h1 className="brand">Clinic Space</h1>
        <p className="brand-sub">منصة التدريب السريري والمحاكاة النفسية</p>
      </div>
      <form className="card form-card" onSubmit={submit} noValidate>
        <h2>مرحباً بك</h2>
        <p className="muted">سجّل بياناتك لنبدأ رحلتك التدريبية.</p>
        <label className="field">
          <span>الاسم واللقب الكامل</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: سهيلة بن علي" autoComplete="name" aria-invalid={!!err.name} />
          {err.name && <em className="err">{err.name}</em>}
        </label>
        <label className="field">
          <span>البريد الإلكتروني / Email</span>
          <input dir="ltr" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="souhaila@clinicia.edu" autoComplete="email" aria-invalid={!!err.email} />
          {err.email && <em className="err">{err.email}</em>}
        </label>
        <Btn type="submit" disabled={busy}>{busy ? 'جارٍ التسجيل…' : 'متابعة التسجيل'}</Btn>
      </form>
      <div className="auth-wave" aria-hidden="true" />
    </Screen>
  )
}

// PDF screen 2: welcome message
export function Welcome() {
  const { profile } = useApp()
  const nav = useNavigate()
  return (
    <Screen>
      <Header title="الترحيب بالمتدرب" sub="رسالة ترحيبية مخصصة لك" />
      <Steps n={2} total={3} />
      <div className="welcome">
        <div className="welcome-badge"><Sparkles size={30} /></div>
        <h2 className="center">أهلاً بك معنا!</h2>
        <div className="card soft-teal welcome-card">
          <p className="lead">مرحباً بك يا {profile?.name}!</p>
          <p>هذه المنصة مخصصة لتطوير مهاراتك العيادية في التشخيص واستخراج الأعراض، وإجراء المقابلة النفسية التفاعلية عبر محاكاة حالات سريرية افتراضية.</p>
          <ul className="ticks">
            <li><Check size={16} /> محاكاة حالات بالفيديو والصوت</li>
            <li><Check size={16} /> تقييم فوري وتغذية راجعة مفصلة</li>
            <li><Check size={16} /> مكتبة مراجع عالمية: <bdi dir="ltr">DSM-5 · PDM-2 · ICD-11</bdi></li>
          </ul>
        </div>
      </div>
      <div className="spacer" />
      <Btn onClick={() => nav('/level')}>الانتقال لتحديد المستوى</Btn>
    </Screen>
  )
}

// PDF screen 3: clinical level
export function Level() {
  const { profile, updateProfile } = useApp()
  const nav = useNavigate()
  const [level, setLevel] = useState(profile?.level || '')
  return (
    <Screen>
      <Header title="تحديد المستوى العيادي" sub="لتخصيص الحالات والمقاييس السريرية" />
      <Steps n={3} total={3} />
      <h2 className="section-title">حدد مستواك الدراسي</h2>
      <div className="choice-list" role="radiogroup">
        {LEVELS.map((l) => (
          <button key={l.id} role="radio" aria-checked={level === l.id} className={`choice ${level === l.id ? 'on' : ''}`} onClick={() => setLevel(l.id)}>
            <span className="radio" />
            <span className="choice-txt"><b>{l.label}</b><small dir="ltr">{l.en}</small></span>
          </button>
        ))}
      </div>
      <div className="spacer" />
      <Btn disabled={!level} onClick={async () => { await updateProfile({ level }); nav('/home', { replace: true }) }}>دخول القائمة الرئيسية</Btn>
    </Screen>
  )
}
