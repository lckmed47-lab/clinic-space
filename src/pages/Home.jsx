import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Settings, Stethoscope, MessagesSquare, BookOpen, ChevronLeft, CheckCircle2, X, LogOut, History } from 'lucide-react'
import { useApp, LEVELS } from '../state.jsx'
import { Screen, Logo } from '../components/UI.jsx'
import { HomeArt } from '../components/Scene.jsx'
import IosInstall from '../components/IosInstall.jsx'

const AXES = [
  { n: 1, kind: 'diagnosis', to: '/diagnosis', title: 'التشخيص العيادي', sub: 'محاكاة فيديو، استخراج الأعراض، اختيار المقاييس والخطة العلاجية', Icon: Stethoscope, tint: 'teal' },
  { n: 2, kind: 'interview', to: '/interview', title: 'المقابلة العيادية', sub: 'محاكاة صوتية تفاعلية حسب الفئة العمرية مع تقييم الجودة', Icon: MessagesSquare, tint: 'pink' },
  { n: 3, kind: 'library', to: '/library', title: 'المكتبة الخاصة', sub: 'تصفح الدلائل التشخيصية العالمية', tags: 'DSM-5 · PDM-2 · ICD-11', Icon: BookOpen, tint: 'sage' },
]

// PDF screens 4 and 10: main menu (shows which axes are already completed)
export default function Home() {
  const { profile, sessions } = useApp()
  const nav = useNavigate()
  const [sheet, setSheet] = useState(false)
  const level = LEVELS.find((l) => l.id === profile?.level)
  const done = (kind) => sessions.some((s) => s.kind === kind)
  const avg = (kind) => {
    const l = sessions.filter((s) => s.kind === kind)
    return l.length ? Math.round(l.reduce((a, s) => a + s.score, 0) / l.length) : null
  }

  return (
    <Screen tabs>
      <div className="home-top">
        <button className="icon-btn" aria-label="الإعدادات والسجل" onClick={() => setSheet(true)}><Settings size={22} /></button>
        <Logo size={44} />
      </div>
      <div className="home-hello">
        <h1>مرحباً، {profile?.name?.split(' ')[0]}</h1>
        <p>رحلتك في علم النفس السريري تبدأ من هنا</p>
        {level && <span className="pill pill-teal">{level.label}</span>}
      </div>
      <div className="home-banner"><HomeArt /></div>
      <IosInstall />

      {done('diagnosis') && (
        <div className="card soft-good done-note">
          <CheckCircle2 size={20} />
          <div><b>انتهى محور التشخيص العيادي</b><small>بعد عرض تقرير التقييم يمكنك اختيار محور آخر.</small></div>
        </div>
      )}

      <h2 className="section-title">اختر محور التدريب</h2>
      <div className="axis-list">
        {AXES.map(({ n, kind, to, title, sub, tags, Icon, tint }) => (
          <button key={kind} className={`axis tint-${tint}`} onClick={() => nav(to)}>
            <span className="axis-icon"><Icon size={30} strokeWidth={1.5} /></span>
            <span className="axis-txt">
              <b>{n}. {title}</b>
              <small>{sub}</small>
              {tags && <small className="axis-tags" dir="ltr">{tags}</small>}
              {avg(kind) !== null && <em className="axis-score">متوسط نتائجك: {avg(kind)}%</em>}
            </span>
            {done(kind) ? <CheckCircle2 className="axis-done" size={20} /> : <ChevronLeft size={20} className="axis-chev" />}
          </button>
        ))}
      </div>
      {sheet && <SettingsSheet onClose={() => setSheet(false)} />}
    </Screen>
  )
}

function SettingsSheet({ onClose }) {
  const { profile, sessions, updateProfile, signOut, userId, notify } = useApp()
  const nav = useNavigate()
  const [name, setName] = useState(profile?.name || '')
  const [level, setLevel] = useState(profile?.level || '')
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="الإعدادات" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>ملفي</h2>
          <button className="icon-btn" aria-label="إغلاق" onClick={onClose}><X size={22} /></button>
        </div>
        <label className="field"><span>الاسم</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field"><span>البريد الإلكتروني</span><input dir="ltr" value={profile?.email || ''} readOnly /></label>
        <div className="seg">
          {LEVELS.map((l) => <button key={l.id} className={level === l.id ? 'on' : ''} onClick={() => setLevel(l.id)}>{l.label}</button>)}
        </div>
        <button className="btn btn-primary" onClick={async () => { await updateProfile({ name: name.trim() || profile.name, level }); notify('تم حفظ التعديلات', 'good'); onClose() }}><span>حفظ</span></button>
        <p className="muted small">{userId ? 'بياناتك محفوظة في حسابك على السحابة.' : 'وضع محلي: نتائجك محفوظة على هذا الجهاز فقط.'}</p>

        <h3 className="sheet-sub"><History size={18} /> سجل التدريب</h3>
        {sessions.length === 0 && <p className="muted">لا توجد جلسات بعد.</p>}
        <ul className="history">
          {sessions.slice(0, 12).map((s) => (
            <li key={s.id}>
              <span className={`dot ${s.kind}`} />
              <span className="h-title">{s.title}<small>{new Date(s.at).toLocaleDateString('ar-DZ')}</small></span>
              <b>{s.score}%</b>
            </li>
          ))}
        </ul>
        <button className="btn btn-ghost danger" onClick={async () => { await signOut(); nav('/', { replace: true }) }}><span><LogOut size={18} /> تسجيل الخروج</span></button>
      </div>
    </div>
  )
}
