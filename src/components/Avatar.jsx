// Illustrated virtual patient (no photos of real people). Mouth moves while speaking, eyes blink.
const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16)
  const c = (v) => Math.max(0, Math.min(255, v + amt))
  return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')
}

export default function Avatar({ look = {}, gender = 'f', speaking = false, size = 220, framed = false }) {
  const skin = look.skin || '#e5b894'
  const hair = look.gray ? (look.hair || '#bdb6ae') : (look.hair || '#2b1d15')
  const child = look.child
  const old = look.old
  const shirt = gender === 'f' ? '#d9a9ad' : '#6f8f99'
  const headRy = child ? 52 : 50
  const headRx = child ? 46 : gender === 'f' ? 40 : 42
  const cy = child ? 98 : 92
  const id = 'a' + Math.abs((skin + hair + gender).split('').reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7))

  return (
    <svg className={`avatar ${speaking ? 'speaking' : ''}`} viewBox="0 0 200 240" width={size} height={size * 1.2} role="img" aria-label="مريض افتراضي">
      <defs>
        <radialGradient id={id + 'f'} cx="45%" cy="40%" r="70%">
          <stop offset="0%" stopColor={shade(skin, 18)} />
          <stop offset="100%" stopColor={shade(skin, -18)} />
        </radialGradient>
        <linearGradient id={id + 's'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={shade(shirt, 10)} />
          <stop offset="100%" stopColor={shade(shirt, -25)} />
        </linearGradient>
      </defs>
      {framed && <rect x="0" y="0" width="200" height="240" rx="24" fill="#e9f1f1" />}

      {/* long hair behind the head */}
      {gender === 'f' && !look.hijab && (
        <path d={`M${100 - headRx - 8} ${cy} Q${100 - headRx - 14} ${cy + 80} ${100 - headRx + 4} ${cy + 96} L${100 + headRx - 4} ${cy + 96} Q${100 + headRx + 14} ${cy + 80} ${100 + headRx + 8} ${cy} Z`} fill={shade(hair, -10)} />
      )}

      {/* torso */}
      <path d={`M28 240 Q32 ${child ? 176 : 170} 100 ${child ? 168 : 162} Q168 ${child ? 176 : 170} 172 240 Z`} fill={`url(#${id}s)`} />
      {/* neck */}
      <path d={`M86 ${cy + 36} L86 ${cy + 64} Q100 ${cy + 74} 114 ${cy + 64} L114 ${cy + 36} Z`} fill={shade(skin, -22)} />

      {look.hijab && (
        <path d={`M${100 - headRx - 14} ${cy - 6} Q100 ${cy - headRy - 22} ${100 + headRx + 14} ${cy - 6} Q${100 + headRx + 22} ${cy + 60} 150 ${cy + 92} Q100 ${cy + 108} 50 ${cy + 92} Q${100 - headRx - 22} ${cy + 60} ${100 - headRx - 14} ${cy - 6} Z`} fill={look.hijabColor || '#9fb8c0'} />
      )}

      {/* ears */}
      {!look.hijab && <>
        <ellipse cx={100 - headRx + 1} cy={cy + 6} rx="7" ry="11" fill={shade(skin, -12)} />
        <ellipse cx={100 + headRx - 1} cy={cy + 6} rx="7" ry="11" fill={shade(skin, -12)} />
      </>}

      {/* face */}
      <ellipse cx="100" cy={cy} rx={headRx} ry={headRy} fill={`url(#${id}f)`} />

      {/* hair on top */}
      {!look.hijab && (gender === 'f'
        ? <path d={`M${100 - headRx - 4} ${cy + 4} Q${100 - headRx} ${cy - headRy - 10} 100 ${cy - headRy - 4} Q${100 + headRx} ${cy - headRy - 10} ${100 + headRx + 4} ${cy + 4} Q${100 + headRx - 6} ${cy - 24} 112 ${cy - 30} Q92 ${cy - 22} ${100 - headRx + 8} ${cy - 10} Z`} fill={hair} />
        : old
          ? <path d={`M${100 - headRx} ${cy - 4} Q${100 - headRx + 2} ${cy - 30} ${100 - headRx + 16} ${cy - 36} L${100 - headRx + 18} ${cy - 22} Q${100 - headRx + 6} ${cy - 16} ${100 - headRx + 4} ${cy - 2} Z M${100 + headRx} ${cy - 4} Q${100 + headRx - 2} ${cy - 30} ${100 + headRx - 16} ${cy - 36} L${100 + headRx - 18} ${cy - 22} Q${100 + headRx - 6} ${cy - 16} ${100 + headRx - 4} ${cy - 2} Z`} fill={hair} />
          : <path d={`M${100 - headRx - 2} ${cy - 2} Q${100 - headRx - 4} ${cy - headRy - 6} 100 ${cy - headRy - 8} Q${100 + headRx + 4} ${cy - headRy - 6} ${100 + headRx + 2} ${cy - 2} Q${100 + headRx - 4} ${cy - 26} 100 ${cy - 30} Q${100 - headRx + 4} ${cy - 26} ${100 - headRx - 2} ${cy - 2} Z`} fill={hair} />)}

      {/* brows */}
      <path d={`M72 ${cy - 12} Q81 ${cy - 17} 90 ${cy - 12}`} stroke={shade(look.gray ? '#8d867f' : hair, -10)} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d={`M110 ${cy - 12} Q119 ${cy - 17} 128 ${cy - 12}`} stroke={shade(look.gray ? '#8d867f' : hair, -10)} strokeWidth="3" fill="none" strokeLinecap="round" />

      {/* eyes */}
      <g className="eyes">
        <ellipse cx="81" cy={cy} rx="6" ry={child ? 6.5 : 5.2} fill="#fff" />
        <ellipse cx="119" cy={cy} rx="6" ry={child ? 6.5 : 5.2} fill="#fff" />
        <circle cx="81" cy={cy + 0.5} r="3.6" fill="#3a2a22" />
        <circle cx="119" cy={cy + 0.5} r="3.6" fill="#3a2a22" />
        <circle cx="82.2" cy={cy - 0.8} r="1.1" fill="#fff" />
        <circle cx="120.2" cy={cy - 0.8} r="1.1" fill="#fff" />
      </g>
      {old && <>
        <path d={`M70 ${cy + 8} q5 3 10 1`} stroke={shade(skin, -40)} strokeWidth="1.2" fill="none" />
        <path d={`M120 ${cy + 9} q5 2 10 -1`} stroke={shade(skin, -40)} strokeWidth="1.2" fill="none" />
        <path d={`M84 ${cy - 24} q16 -3 32 0`} stroke={shade(skin, -32)} strokeWidth="1.2" fill="none" />
      </>}

      {look.glasses && <g stroke="#33414a" strokeWidth="2.2" fill="rgba(255,255,255,.12)">
        <rect x="68" y={cy - 9} width="26" height="18" rx="7" />
        <rect x="106" y={cy - 9} width="26" height="18" rx="7" />
        <path d={`M94 ${cy - 1} h12`} />
      </g>}

      {/* nose */}
      <path d={`M100 ${cy + 4} Q96 ${cy + 18} 101 ${cy + 20}`} stroke={shade(skin, -38)} strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* cheeks */}
      <ellipse cx="74" cy={cy + 18} rx="8" ry="5" fill="#e88f8f" opacity=".18" />
      <ellipse cx="126" cy={cy + 18} rx="8" ry="5" fill="#e88f8f" opacity=".18" />

      {look.beard && <path d={`M${100 - headRx + 4} ${cy + 8} Q${100 - headRx + 6} ${cy + headRy + 4} 100 ${cy + headRy + 8} Q${100 + headRx - 6} ${cy + headRy + 4} ${100 + headRx - 4} ${cy + 8} Q${100 + headRx - 12} ${cy + 34} 100 ${cy + 30} Q${100 - headRx + 12} ${cy + 34} ${100 - headRx + 4} ${cy + 8} Z`} fill={hair} opacity=".88" />}

      {/* mouth */}
      <g className="mouth" style={{ transformOrigin: `100px ${cy + 31}px` }}>
        <path d={`M89 ${cy + 30} Q100 ${cy + 36} 111 ${cy + 30} Q100 ${cy + 33} 89 ${cy + 30} Z`} fill="#a4515a" stroke="#8a3f48" strokeWidth="1.4" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
