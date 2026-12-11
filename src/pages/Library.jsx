import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Search, BookMarked, ExternalLink } from 'lucide-react'
import { LIBRARY, bookById } from '../data/library.js'
import { normalize } from '../lib/engine.js'
import { Screen, Header, Btn } from '../components/UI.jsx'

// PDF screen 18: digital library and international references
export function Library() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const n = normalize(q)
  const list = LIBRARY.filter((b) => !n || normalize([b.title, b.sub, ...b.sections.map((s) => s.h + ' ' + (s.p || '') + ' ' + (s.list || []).join(' '))].join(' ')).includes(n))
  return (
    <Screen tabs>
      <Header title="المكتبة الرقمية والمراجع العالمية" sub={<>تصفح المراجع النفسية المعتمدة <bdi dir="ltr">DSM-5 · PDM-2 · ICD-11</bdi></>} />
      <label className="search">
        <Search size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث في المكتبة…" aria-label="بحث" />
      </label>
      <div className="books">
        {list.map((b, i) => (
          <div key={b.id} className={`book tint-${['teal', 'pink', 'sage', 'teal'][i % 4]}`}>
            <div className="book-cover" dir="ltr"><BookMarked size={18} />{b.title}</div>
            <div className="book-txt"><b dir="ltr">{b.title}</b><small>{b.sub}</small></div>
            <button className="btn-mini" onClick={() => nav(`/library/${b.id}`)}>عرض</button>
          </div>
        ))}
        {list.length === 0 && <p className="muted center">لا توجد نتائج لـ «{q}».</p>}
      </div>
      <Btn kind="ghost" arrow={false} onClick={() => nav('/home')}>رجوع القائمة الرئيسية</Btn>
    </Screen>
  )
}

export function Book() {
  const { id } = useParams()
  const b = bookById(id)
  if (!b) return <Navigate to="/library" replace />
  return (
    <Screen>
      <Header title={b.title} sub={b.sub} back="/library" />
      <p className="muted small">{b.publisher}</p>
      {b.sections.map((s) => (
        <div key={s.h} className="card">
          <h3 className="card-title">{s.h}</h3>
          {s.p && <p>{s.p}</p>}
          {s.list && <ul className="dots">{s.list.map((x) => <li key={x}>{x}</li>)}</ul>}
        </div>
      ))}
      <a className="btn btn-soft" href={b.url} target="_blank" rel="noreferrer"><span>المصدر الرسمي <ExternalLink size={16} /></span></a>
    </Screen>
  )
}
