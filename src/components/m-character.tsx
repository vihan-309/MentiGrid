'use client'

import { useState } from 'react'

export function MCharacter() {
  const [isKickingLeg, setIsKickingLeg] = useState(false)
  const [showHi, setShowHi] = useState(false)

  const handleLegInteract = () => {
    setIsKickingLeg(true)
    setShowHi(true)
    setTimeout(() => {
      setIsKickingLeg(false)
      setShowHi(false)
    }, 2200)
  }

  return (
    <div className="relative flex flex-col items-center justify-center select-none group">
      {/* Keyframe animations for Blinking Eyes, Normal Head Sway, and Leg Kick Hi */}
      <style jsx global>{`
        @keyframes eye-blink {
          0%, 88%, 100% { transform: scaleY(1); }
          94% { transform: scaleY(0.08); }
        }
        @keyframes head-sway {
          0%, 100% { transform: rotate(-7deg); }
          50% { transform: rotate(7deg); }
        }
        @keyframes leg-wave-hi {
          0%, 100% { transform: rotate(0deg) translateY(0); }
          25% { transform: rotate(-25deg) translateY(-8px); }
          50% { transform: rotate(15deg) translateY(-4px); }
          75% { transform: rotate(-20deg) translateY(-6px); }
        }
        .animate-eye-blink {
          transform-origin: center;
          animation: eye-blink 3.8s ease-in-out infinite;
        }
        .animate-head-sway {
          transform-origin: 120px 48px;
          animation: head-sway 4s ease-in-out infinite;
        }
        .animate-leg-kick {
          transform-origin: 170px 175px;
          animation: leg-wave-hi 0.8s ease-in-out 2;
        }
      `}</style>

      {/* Floating "Hi! 👋" Speech Bubble anchored near the character */}
      {(showHi || isKickingLeg) && (
        <div className="absolute -top-12 right-4 bg-slate-900 text-white dark:bg-white dark:text-slate-950 text-xs font-black px-4 py-2 rounded-full shadow-2xl border-2 border-slate-700 dark:border-slate-200 animate-bounce z-30 flex items-center gap-1.5">
          <span>Hi there!</span>
          <span className="text-sm">👋</span>
        </div>
      )}

      {/* SVG M.ov Character */}
      <svg
        className="w-48 h-48 md:w-56 md:h-56 overflow-visible"
        viewBox="0 0 240 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* CHARACTER HEAD (Normal Left and Right Sway Animation) */}
        <g className="animate-head-sway cursor-pointer hover:scale-105 transition-transform">
          {/* Head Circle (Theme-Aware) */}
          <circle cx="120" cy="48" r="32" className="fill-slate-900 dark:fill-white" />

          {/* Eyes Group with Eye Blinking Animation */}
          <g className="animate-eye-blink">
            {/* Left Eye */}
            <circle cx="109" cy="43" r="3.8" className="fill-white dark:fill-slate-950" />
            {/* Right Eye */}
            <circle cx="131" cy="43" r="3.8" className="fill-white dark:fill-slate-950" />
          </g>

          {/* Nose */}
          <path
            d="M 120 45 C 122 48 123 51 120 53"
            className="stroke-white dark:stroke-slate-950"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Smile Mouth */}
          <path
            d="M 108 55 Q 120 66 132 55"
            className="stroke-white dark:stroke-slate-950"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>

        {/* M BODY (Letter M - Theme-Aware) */}
        <g className="fill-slate-900 dark:fill-white">
          {/* Left Vertical Stem */}
          <rect x="52" y="70" width="30" height="105" rx="8" />

          {/* Right Vertical Stem */}
          <rect x="158" y="70" width="30" height="105" rx="8" />

          {/* Left Diagonal Notch */}
          <path d="M 75 70 L 120 145 L 94 145 L 60 85 Z" />

          {/* Right Diagonal Notch */}
          <path d="M 165 70 L 120 145 L 146 145 L 180 85 Z" />
        </g>



        {/* FEET / BOOTS (Interactive Leg Hi & Wave Motion) */}
        <g
          onMouseEnter={handleLegInteract}
          onClick={handleLegInteract}
          className="cursor-pointer"
        >
          {/* LEFT SHOE */}
          <g>
            {/* Ankle Ring */}
            <rect
              x="55"
              y="173"
              width="24"
              height="6"
              rx="3"
              className="fill-[#f4f4f6] dark:fill-slate-950 stroke-slate-900 dark:stroke-white"
              strokeWidth="2.5"
            />
            {/* Boot */}
            <path
              d="M 40 198 C 40 184 50 178 64 178 L 78 178 L 78 200 L 44 200 C 41 200 40 199 40 198 Z"
              className="fill-slate-900 dark:fill-white"
            />
            {/* Highlight */}
            <path
              d="M 45 190 Q 48 184 54 184"
              className="stroke-white dark:stroke-slate-950"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>

          {/* RIGHT SHOE (Animated Leg Kick / Wave Hi) */}
          <g className={isKickingLeg ? 'animate-leg-kick' : 'hover:scale-110 transition-transform origin-bottom-right'}>
            {/* Ankle Ring */}
            <rect
              x="161"
              y="173"
              width="24"
              height="6"
              rx="3"
              className="fill-[#f4f4f6] dark:fill-slate-950 stroke-slate-900 dark:stroke-white"
              strokeWidth="2.5"
            />
            {/* Boot */}
            <path
              d="M 146 198 C 146 184 156 178 170 178 L 184 178 L 184 200 L 150 200 C 147 200 146 199 146 198 Z"
              className="fill-slate-900 dark:fill-white"
            />
            {/* Highlight */}
            <path
              d="M 151 190 Q 154 184 160 184"
              className="stroke-white dark:stroke-slate-950"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        </g>
      </svg>
    </div>
  )
}
