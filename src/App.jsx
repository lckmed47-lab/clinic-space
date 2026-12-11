import { Component, useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { AppProvider, useApp } from './state.jsx'
import { Toast } from './components/UI.jsx'
import { Auth, Welcome, Level } from './pages/Onboarding.jsx'
import Home from './pages/Home.jsx'
import { DiagCategories, DiagVideo, DiagScale, DiagPlan, DiagReport } from './pages/Diagnosis.jsx'
import { InterviewIntro, InterviewSetup, InterviewStages, InterviewSession, InterviewReport } from './pages/Interview.jsx'
import { Library, Book } from './pages/Library.jsx'
import Admin from './pages/Admin.jsx'

function Guard({ children, needLevel = true }) {
  const { profile } = useApp()
  if (!profile) return <Navigate to="/" replace />
  if (needLevel && !profile.level) return <Navigate to="/level" replace />
  return children
}

function Start() {
  const { profile } = useApp()
  if (profile?.level) return <Navigate to="/home" replace />
  if (profile) return <Navigate to="/welcome" replace />
  return <Auth />
}

const HOME_ROUTES = ['/', '/home']
function BackButton() {
  const nav = useNavigate()
  const loc = useLocation()
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const h = CapApp.addListener('backButton', () => {
      if (HOME_ROUTES.includes(loc.pathname)) CapApp.exitApp()
      else nav(-1)
    })
    return () => { h.then((x) => x.remove()) }
  }, [loc.pathname, nav])
  return null
}

function Animated({ children }) {
  const loc = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  return <div key={loc.pathname} className="page">{children}</div>
}

class Boundary extends Component {
  state = { err: null }
  static getDerivedStateFromError(err) { return { err } }
  render() {
    if (!this.state.err) return this.props.children
    return (
      <div className="screen"><main className="screen-body center crash">
        <h2>حدث خطأ غير متوقع</h2>
        <p className="muted">{String(this.state.err.message || this.state.err)}</p>
        <button className="btn btn-primary" onClick={() => { this.setState({ err: null }); location.hash = '#/home' }}><span>العودة للرئيسية</span></button>
      </main></div>
    )
  }
}

export default function App() {
  return (
    <Boundary>
      <AppProvider>
        <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <BackButton />
          <div className="app">
            <Animated>
              <Routes>
                <Route path="/" element={<Start />} />
                <Route path="/welcome" element={<Guard needLevel={false}><Welcome /></Guard>} />
                <Route path="/level" element={<Guard needLevel={false}><Level /></Guard>} />
                <Route path="/home" element={<Guard><Home /></Guard>} />
                <Route path="/diagnosis" element={<Guard><DiagCategories /></Guard>} />
                <Route path="/diagnosis/:id/video" element={<Guard><DiagVideo /></Guard>} />
                <Route path="/diagnosis/:id/scale" element={<Guard><DiagScale /></Guard>} />
                <Route path="/diagnosis/:id/plan" element={<Guard><DiagPlan /></Guard>} />
                <Route path="/diagnosis/:id/report" element={<Guard><DiagReport /></Guard>} />
                <Route path="/interview" element={<Guard><InterviewIntro /></Guard>} />
                <Route path="/interview/setup" element={<Guard><InterviewSetup /></Guard>} />
                <Route path="/interview/:id/stages" element={<Guard><InterviewStages /></Guard>} />
                <Route path="/interview/:id/session" element={<Guard><InterviewSession /></Guard>} />
                <Route path="/interview/:id/report" element={<Guard><InterviewReport /></Guard>} />
                <Route path="/library" element={<Guard><Library /></Guard>} />
                <Route path="/library/:id" element={<Guard><Book /></Guard>} />
                <Route path="/admin" element={<Admin />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Animated>
            <Toast />
          </div>
        </HashRouter>
      </AppProvider>
    </Boundary>
  )
}
