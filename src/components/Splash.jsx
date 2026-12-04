import { useState } from 'react'

const wanted = () =>
  matchMedia('(max-width: 800px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches

// Opening animation on narrow screens. The app loads behind it; a tap skips it.
function Splash() {
  const [show, setShow] = useState(wanted)
  if (!show) return null

  return (
    <div
      className="splash"
      aria-hidden="true"
      onClick={() => setShow(false)}
      onAnimationEnd={(event) => event.target === event.currentTarget && setShow(false)}
    >
      <svg viewBox="128 128 768 768">
        <rect x="128" y="128" width="768" height="768" rx="160" fill="#ea6121" />
        <g className="splash-coin">
          <circle cx="512" cy="386" r="132" fill="#fbc62d" />
          <circle cx="512" cy="386" r="112" fill="#eaaf1b" />
        </g>
        <path fill="#fff" d="M321 391q191 100 382 0v272q0 30-27 45l-139 69q-25 11-50 0l-139-69q-27-15-27-45z" />
        <path fill="none" stroke="#f3cfc4" strokeWidth="5" strokeDasharray="14 12" strokeLinecap="round" d="M342 425v235q0 22 20 32l133 66q17 8 34 0l133-66q20-10 20-32V425" />
      </svg>
      <p>Kantongku</p>
    </div>
  )
}

export default Splash
