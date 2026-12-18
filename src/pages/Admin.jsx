import { useCallback, useEffect, useMemo, useState } from 'react'
import { LayoutDashboard, Users, ClipboardList, BookOpen, LogOut, RefreshCw, ShieldCheck, Shield } from 'lucide-react'
import { supabase, APP_ID } from '../lib/supabase.js'
import { DIAG_CASES, DIAG_CATEGORIES } from '../data/diagnosis.js'
import { SCENARIOS, AGE_GROUPS } from '../data/interview.js'
import { LEVELS } from '../state.jsx'

const TITLES = Object.fromEntries([
  ...DIAG_CASES.map((c) => [c.id, `${c.title} (${c.patient.name})`]),
  ...SCENARIOS.map((s) => [s.id, `${s.patient.name}: ${s.focus}`]),
])
const levelLabel = (id) => LEVELS.find((l) => l.id === id)?.label || '—'
const fmt = (d) => new Date(d).toLocaleString('ar-DZ', { dateStyle: 'short', timeStyle: 'short' })

// Admin panel (#/admin): sign in with an admin account, then overview, trainees, sessions, content.
export default function Admin() {
  const [user, setUser] = useState(undefined)
  const [role, setRole] = useState(null)

  useEffect(() => {
    document.body.classList.add('admin-mode')
    return () => document.body.classList.remove('admin-mode')
  }, [])

  const load = useCallback(async () => {
    const { data } = await supabase.auth.getUser()
    const u = data?.user ?? null
    setUser(u)
    if (u) {
      const { data: p } = await supabase.from('profiles').select('role').eq('id', u.id).maybeSingle()
      setRole(p?.role ?? null)
    } else setRole(null)
  }, [])
  useEffect(() => { load() }, [load])

  if (user === undefined) return <div className="adm-center">جارٍ التحميل…</div>
  if (!user || user.is_anonymous) return <AdminLogin onDone={load} />
  if (role !== 'admin') {
    return (
      <div className="adm-center">
        <div className="card adm-login">
          <Shield size={32} />
          <h2>هذا الحساب ليس مسؤولاً بعد</h2>
          <p className="muted">الحساب: <bdi dir="ltr">{user.email}</bdi></p>
          <p className="small muted">يجب ترقية الحساب إلى «مسؤول» من قاعدة البيانات مرة واحدة، ثم أعد تحميل الصفحة.</p>
          <button className="btn btn-ghost" onClick={async () => { await supabase.auth.signOut(); load() }}><span>تسجيل الخروج</span></button>
        </div>
      </div>
    )
  }
  return <Dashboard user={user} onSignOut={async () => { await supabase.auth.signOut(); load() }} />
}

function AdminLogin({ onDone }) {
  const [mode, setMode] = useState('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    const creds = { email: email.trim(), password }
    // كل حساب جديد يوسم بتطبيقه (app_metadata.app) ليبقى معزولاً عن باقي تطبيقات المشروع
    const { data, error } = mode === 'in'
      ? await supabase.auth.signInWithPassword(creds)
      : await supabase.auth.signUp({ ...creds, options: { data: { app: APP_ID } } })
    setBusy(false)
    if (error) { setMsg({ tone: 'bad', text: error.message === 'Invalid login credentials' ? 'البريد أو كلمة المرور غير صحيحة.' : error.message }); return }
    if (mode === 'up' && !data.session) { setMsg({ tone: 'good', text: 'تم إنشاء الحساب. افتح بريدك وأكّد الحساب ثم سجّل الدخول.' }); setMode('in'); return }
    onDone()
  }
  return (
    <div className="adm-center">
      <form className="card adm-login" onSubmit={submit}>
        <img src="./logo-256.png" width="72" height="72" alt="" />
        <h2>لوحة إدارة Clinic Space</h2>
        <div className="seg">
          <button type="button" className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>تسجيل الدخول</button>
          <button type="button" className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>إنشاء حساب</button>
        </div>
        <label className="field"><span>البريد الإلكتروني</span><input dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
        <label className="field"><span>كلمة المرور</span><input dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} /></label>
        {msg && <p className={`adm-msg tone-${msg.tone}`}>{msg.text}</p>}
        <button className="btn btn-primary" disabled={busy}><span>{busy ? '…' : mode === 'in' ? 'دخول' : 'إنشاء الحساب'}</span></button>
        <a className="small muted" href="#/">العودة إلى التطبيق</a>
      </form>
    </div>
  )
}

const TABS = [
  { id: 'overview', label: 'نظرة عامة', Icon: LayoutDashboard },
  { id: 'trainees', label: 'المتدربون', Icon: Users },
  { id: 'sessions', label: 'الجلسات', Icon: ClipboardList },
  { id: 'content', label: 'المحتوى', Icon: BookOpen },
]

function Dashboard({ user, onSignOut }) {
  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [profiles, setProfiles] = useState([])
  const [sessions, setSessions] = useState([])
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    setBusy(true); setErr(null)
    const [s, p, ss] = await Promise.all([
      supabase.rpc('admin_stats'),
      supabase.from('profiles').select('id, full_name, email, level, role, created_at').order('created_at', { ascending: false }).limit(500),
      supabase.from('sessions').select('id, user_id, case_id, kind, score, duration_s, created_at').order('created_at', { ascending: false }).limit(300),
    ])
    const e = s.error || p.error || ss.error
    if (e) setErr(e.message)
    setStats(s.data); setProfiles(p.data || []); setSessions(ss.data || [])
    setBusy(false)
  }, [])
  useEffect(() => { refresh() }, [refresh])

  const byUser = useMemo(() => {
    const m = {}
    for (const s of sessions) { (m[s.user_id] ||= []).push(s) }
    return m
  }, [sessions])
  const nameOf = (id) => profiles.find((p) => p.id === id)?.full_name || '—'

  async function setRoleOf(p, role) {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', p.id)
    if (error) setErr(error.message); else refresh()
  }

  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-brand"><img src="./logo-256.png" width="40" height="40" alt="" /><b>Clinic Space</b></div>
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}><Icon size={18} />{label}</button>
        ))}
        <div className="adm-foot">
          <small dir="ltr">{user.email}</small>
          <button onClick={onSignOut}><LogOut size={16} /> خروج</button>
        </div>
      </aside>
      <main className="adm-main">
        <div className="adm-top">
          <h1>{TABS.find((t) => t.id === tab).label}</h1>
          <button className="btn-mini" onClick={refresh} disabled={busy}><RefreshCw size={14} /> تحديث</button>
        </div>
        {err && <p className="adm-msg tone-bad">{err}</p>}

        {tab === 'overview' && stats && (
          <>
            <div className="adm-kpis">
              <Kpi label="المتدربون" value={stats.trainees} />
              <Kpi label="الجلسات" value={stats.sessions} />
              <Kpi label="جلسات آخر 7 أيام" value={stats.sessions_7d} />
              <Kpi label="متوسط التشخيص" value={stats.avg_diagnosis != null ? stats.avg_diagnosis + '%' : '—'} />
              <Kpi label="متوسط المقابلة" value={stats.avg_interview != null ? stats.avg_interview + '%' : '—'} />
            </div>
            <div className="adm-grid">
              <div className="card">
                <h3 className="card-title">المتدربون حسب المستوى</h3>
                <table className="adm-table"><tbody>
                  {Object.entries(stats.by_level || {}).map(([k, n]) => <tr key={k}><td>{k === 'none' ? 'لم يحدد بعد' : levelLabel(k)}</td><td>{n}</td></tr>)}
                </tbody></table>
              </div>
              <div className="card">
                <h3 className="card-title">الحالات الأكثر تدريباً</h3>
                <table className="adm-table">
                  <thead><tr><th>الحالة</th><th>المحور</th><th>عدد</th><th>المتوسط</th></tr></thead>
                  <tbody>
                    {(stats.by_case || []).slice(0, 12).map((c) => (
                      <tr key={c.case_id + c.kind}><td>{TITLES[c.case_id] || c.case_id}</td><td>{c.kind === 'diagnosis' ? 'تشخيص' : 'مقابلة'}</td><td>{c.n}</td><td>{c.avg}%</td></tr>
                    ))}
                    {!(stats.by_case || []).length && <tr><td colSpan="4" className="muted">لا توجد جلسات بعد.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab === 'trainees' && (
          <div className="card adm-scroll">
            <table className="adm-table">
              <thead><tr><th>الاسم</th><th>البريد</th><th>المستوى</th><th>الجلسات</th><th>المتوسط</th><th>التسجيل</th><th>الدور</th></tr></thead>
              <tbody>
                {profiles.map((p) => {
                  const l = byUser[p.id] || []
                  const avg = l.length ? Math.round(l.reduce((a, s) => a + s.score, 0) / l.length) + '%' : '—'
                  return (
                    <tr key={p.id}>
                      <td>{p.full_name || '—'}</td><td dir="ltr">{p.email || '—'}</td><td>{levelLabel(p.level)}</td>
                      <td>{l.length}</td><td>{avg}</td><td>{fmt(p.created_at)}</td>
                      <td>
                        {p.role === 'admin'
                          ? <button className="chip on" disabled={p.id === user.id} onClick={() => setRoleOf(p, 'trainee')}><ShieldCheck size={14} /> مسؤول</button>
                          : <button className="chip" onClick={() => setRoleOf(p, 'admin')}>ترقية لمسؤول</button>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'sessions' && (
          <div className="card adm-scroll">
            <table className="adm-table">
              <thead><tr><th>التاريخ</th><th>المتدرب</th><th>المحور</th><th>الحالة</th><th>النتيجة</th><th>المدة</th></tr></thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td>{fmt(s.created_at)}</td><td>{nameOf(s.user_id)}</td><td>{s.kind === 'diagnosis' ? 'تشخيص' : 'مقابلة'}</td>
                    <td>{TITLES[s.case_id] || s.case_id}</td><td><b className={s.score >= 70 ? 'tone-good' : s.score >= 50 ? 'tone-mid' : 'tone-low'}>{s.score}%</b></td>
                    <td>{s.duration_s ? Math.round(s.duration_s / 60) + ' د' : '—'}</td>
                  </tr>
                ))}
                {!sessions.length && <tr><td colSpan="6" className="muted">لا توجد جلسات بعد.</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'content' && (
          <div className="adm-grid">
            <div className="card">
              <h3 className="card-title">حالات محور التشخيص ({DIAG_CASES.length})</h3>
              <table className="adm-table"><thead><tr><th>التصنيف</th><th>الحالة</th><th>التشخيص</th></tr></thead><tbody>
                {DIAG_CASES.map((c) => <tr key={c.id}><td>{DIAG_CATEGORIES.find((x) => x.id === c.category)?.title}</td><td>{c.patient.name}، {c.patient.age}</td><td>{c.options[c.answer]}</td></tr>)}
              </tbody></table>
            </div>
            <div className="card">
              <h3 className="card-title">سيناريوهات المقابلة ({SCENARIOS.length})</h3>
              <table className="adm-table"><thead><tr><th>الفئة</th><th>الحالة</th><th>المحور</th><th>المواقف</th></tr></thead><tbody>
                {SCENARIOS.map((s) => <tr key={s.id}><td>{AGE_GROUPS.find((a) => a.id === s.age)?.label} · {s.gender === 'm' ? 'ذكر' : 'أنثى'}</td><td>{s.patient.name}</td><td>{s.focus}</td><td>{s.turns.length}</td></tr>)}
              </tbody></table>
              <p className="muted small">المحتوى السريري مدمج في التطبيق (src/data) ويعمل دون إنترنت.</p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function Kpi({ label, value }) {
  return <div className="card kpi"><small>{label}</small><b>{value ?? '—'}</b></div>
}
