import { NavLink, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Home, Stethoscope, MessagesSquare, BookOpen } from 'lucide-react'
import { useApp } from '../state.jsx'

export function Logo({ size = 40 }) {
  return <img className="logo" src="./logo-256.png" width={size} height={size} alt="Clinic Space" />
}

export function Header({ title, sub, back, right, logo = true }) {
  const nav = useNavigate()
  return (
    <header className="hdr">
      <div className="hdr-row">
        {back !== undefined && (
          <button className="icon-btn" aria-label="رجوع" onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))}>
            <ChevronRight size={24} />
          </button>
        )}
        <div className="hdr-text">
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        {right}
        {logo && !right && <Logo size={38} />}
      </div>
    </header>
  )
}

export function Screen({ children, tabs = false, className = '' }) {
  return (
    <div className={`screen ${tabs ? 'with-tabs' : ''} ${className}`}>
      <main className="screen-body">{children}</main>
      {tabs && <TabBar />}
    </div>
  )
}

const TABS = [
  { to: '/home', label: 'الرئيسية', Icon: Home },
  { to: '/diagnosis', label: 'التشخيص', Icon: Stethoscope },
  { to: '/interview', label: 'المقابلة', Icon: MessagesSquare },
  { to: '/library', label: 'المكتبة', Icon: BookOpen },
]

export function TabBar() {
  return (
    <nav className="tabbar" aria-label="التنقل الرئيسي">
      {TABS.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}>
          <Icon size={22} strokeWidth={1.8} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export function Btn({ children, onClick, disabled, kind = 'primary', arrow = true, type = 'button', className = '' }) {
  return (
    <button type={type} className={`btn btn-${kind} ${className}`} onClick={onClick} disabled={disabled}>
      <span>{children}</span>
      {arrow && <ChevronLeft size={20} />}
    </button>
  )
}

export function Bottom({ children }) {
  return <div className="bottom-bar">{children}</div>
}

export function Progress({ value, tone = 'teal' }) {
  return (
    <div className={`progress tone-${tone}`} role="progressbar" aria-valuenow={value} aria-valuemin="0" aria-valuemax="100">
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}

export function Ring({ value, size = 112, label }) {
  const r = 46
  const c = 2 * Math.PI * r
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 108 108">
        <circle cx="54" cy="54" r={r} className="ring-bg" />
        <circle cx="54" cy="54" r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <div className="ring-txt"><b>{value}%</b>{label && <small>{label}</small>}</div>
    </div>
  )
}

export function Steps({ n, total, label }) {
  return (
    <div className="steps" aria-label={`الخطوة ${n} من ${total}`}>
      {Array.from({ length: total }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}
      {label && <span>{label}</span>}
    </div>
  )
}

export function Toast() {
  const { toast } = useApp()
  if (!toast) return null
  return <div key={toast.id} className={`toast tone-${toast.tone}`} role="status">{toast.text}</div>
}
