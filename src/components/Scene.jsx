import Avatar from './Avatar.jsx'

// Soft consultation-room backdrop (window light, plant, lamp) behind the virtual patient.
export function Room({ children }) {
  return (
    <div className="room">
      <svg className="room-bg" viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#eef2ee" />
            <stop offset="1" stopColor="#d9e2df" />
          </linearGradient>
          <radialGradient id="lamp" cx=".85" cy=".3" r=".5">
            <stop offset="0" stopColor="#fff3d9" stopOpacity=".9" />
            <stop offset="1" stopColor="#fff3d9" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="360" height="300" fill="url(#wall)" />
        <rect x="18" y="30" width="96" height="130" rx="6" fill="#f7faf9" opacity=".75" />
        <path d="M66 30 v130 M18 95 h96" stroke="#dfe6e3" strokeWidth="3" />
        <rect width="360" height="300" fill="url(#lamp)" />
        <g opacity=".85">
          <path d="M40 300 q4 -70 -6 -110 M40 300 q10 -60 30 -96 M40 300 q-8 -50 -26 -80" stroke="#6f8f7c" strokeWidth="3" fill="none" />
          <ellipse cx="33" cy="186" rx="10" ry="18" fill="#8fae97" transform="rotate(-20 33 186)" />
          <ellipse cx="70" cy="200" rx="9" ry="17" fill="#7fa08a" transform="rotate(30 70 200)" />
          <ellipse cx="16" cy="222" rx="8" ry="15" fill="#9dbaa4" transform="rotate(-40 16 222)" />
        </g>
        <rect x="300" y="150" width="6" height="150" fill="#c9b8a0" />
        <path d="M282 150 h42 l-8 -34 h-26 z" fill="#f2e6cf" />
      </svg>
      {children}
    </div>
  )
}

export function PatientView({ patient, speaking, caption, badge, top, size = 220 }) {
  return (
    <Room>
      {top && <div className="room-top">{top}</div>}
      <div className="room-avatar"><Avatar look={patient.look} gender={patient.gender} speaking={speaking} size={size} /></div>
      {badge && <div className="room-badge"><b>{patient.name}</b><span>{badge}</span></div>}
      {speaking && <div className="room-wave" aria-hidden="true"><i /><i /><i /><i /></div>}
      {caption && <div className="room-caption">{caption}</div>}
    </Room>
  )
}

// Home banner: armchair, side table and plant, drawn in the app palette.
export function HomeArt() {
  return (
    <svg className="home-art" viewBox="0 0 360 150" aria-hidden="true">
      <defs>
        <linearGradient id="hb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f1ea" />
          <stop offset="1" stopColor="#e7efec" />
        </linearGradient>
      </defs>
      <rect width="360" height="150" fill="url(#hb)" />
      <rect x="0" y="128" width="360" height="22" fill="#e2e8e2" />
      <g transform="translate(36 40)">
        <path d="M30 88 q-6 -40 -2 -70 M30 88 q10 -36 28 -60 M30 88 q-16 -30 -32 -46" stroke="#5f826d" strokeWidth="3" fill="none" />
        <ellipse cx="28" cy="18" rx="8" ry="16" fill="#86a891" />
        <ellipse cx="58" cy="28" rx="8" ry="15" fill="#7b9e86" transform="rotate(40 58 28)" />
        <ellipse cx="0" cy="44" rx="7" ry="14" fill="#9ab9a3" transform="rotate(-50 0 44)" />
        <path d="M14 86 h34 l-5 26 h-24 z" fill="#d9cdbb" />
      </g>
      <g transform="translate(118 74)">
        <ellipse cx="22" cy="8" rx="26" ry="6" fill="#d8c3a5" />
        <path d="M20 12 v42" stroke="#c4ad8c" strokeWidth="4" />
        <path d="M10 -14 h22 l-3 22 h-16 z" fill="#e7d9c3" />
        <path d="M21 -14 q-6 -14 -14 -18 M21 -14 q4 -16 12 -20" stroke="#7a9e86" strokeWidth="2.5" fill="none" />
      </g>
      <g transform="translate(200 46)">
        <path d="M6 30 q0 -30 34 -30 h56 q34 0 34 30 v40 h-124 z" fill="#8fb7bf" />
        <rect x="0" y="52" width="136" height="34" rx="14" fill="#7aa9b2" />
        <rect x="-8" y="40" width="22" height="46" rx="10" fill="#6d9ea8" />
        <rect x="122" y="40" width="22" height="46" rx="10" fill="#6d9ea8" />
        <path d="M14 86 l-4 16 M122 86 l4 16" stroke="#b49c7c" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  )
}
