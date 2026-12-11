import { useState } from 'react'
import { Share, PlusSquare, X } from 'lucide-react'

// iPhone has no install prompt: show a 3-step guide in Safari when the app is not installed yet.
export default function IosInstall() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone
  const [hidden, setHidden] = useState(() => localStorage.getItem('cs:iosHint') === '1')
  if (!ios || standalone || hidden || window.Capacitor?.isNativePlatform?.()) return null
  return (
    <div className="card soft-teal ios-hint">
      <button className="icon-btn" aria-label="إخفاء" onClick={() => { localStorage.setItem('cs:iosHint', '1'); setHidden(true) }}><X size={18} /></button>
      <b>ثبّت Clinic Space على الآيفون</b>
      <ol>
        <li>اضغط زر المشاركة <Share size={15} /> أسفل Safari.</li>
        <li>اختر «إضافة إلى الشاشة الرئيسية» <PlusSquare size={15} />.</li>
        <li>اضغط «إضافة»، وسيظهر التطبيق كأيقونة.</li>
      </ol>
    </div>
  )
}
