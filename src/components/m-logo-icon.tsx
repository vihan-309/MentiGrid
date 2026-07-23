'use client'

export function MLogoIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      className={`${className} overflow-visible shrink-0 inline-block`}
      viewBox="0 0 240 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Head */}
      <g>
        <circle cx="120" cy="48" r="32" className="fill-slate-900 dark:fill-white" />
        <circle cx="109" cy="43" r="3.8" className="fill-white dark:fill-slate-950" />
        <circle cx="131" cy="43" r="3.8" className="fill-white dark:fill-slate-950" />
        <path d="M 120 45 C 122 48 123 51 120 53" className="stroke-white dark:stroke-slate-950" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 108 55 Q 120 66 132 55" className="stroke-white dark:stroke-slate-950" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* M Body */}
      <g className="fill-slate-900 dark:fill-white">
        <rect x="52" y="70" width="30" height="105" rx="8" />
        <rect x="158" y="70" width="30" height="105" rx="8" />
        <path d="M 75 70 L 120 145 L 94 145 L 60 85 Z" />
        <path d="M 165 70 L 120 145 L 146 145 L 180 85 Z" />
      </g>

      {/* Shoes */}
      <g>
        <rect x="55" y="173" width="24" height="6" rx="3" className="fill-slate-200 dark:fill-slate-800 stroke-slate-900 dark:stroke-white" strokeWidth="2.5" />
        <path d="M 40 198 C 40 184 50 178 64 178 L 78 178 L 78 200 L 44 200 C 41 200 40 199 40 198 Z" className="fill-slate-900 dark:fill-white" />
        <rect x="161" y="173" width="24" height="6" rx="3" className="fill-slate-200 dark:fill-slate-800 stroke-slate-900 dark:stroke-white" strokeWidth="2.5" />
        <path d="M 146 198 C 146 184 156 178 170 178 L 184 178 L 184 200 L 150 200 C 147 200 146 199 146 198 Z" className="fill-slate-900 dark:fill-white" />
      </g>
    </svg>
  )
}
