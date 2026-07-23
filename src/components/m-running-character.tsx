'use client'

export function MRunningCharacter() {
  return (
    <div className="relative flex flex-col items-center justify-center w-full max-w-lg select-none py-6 overflow-hidden">
      {/* Keyframe animations for Running M, Wind Breeze Trails, and Scrolling Road */}
      <style jsx global>{`
        @keyframes run-body-bounce {
          0%, 100% { transform: translateY(0px) rotate(8deg); }
          50% { transform: translateY(-10px) rotate(12deg); }
        }

        @keyframes run-leg-left {
          0% { transform: rotate(-35deg) translateY(-4px); }
          50% { transform: rotate(35deg) translateY(0px); }
          100% { transform: rotate(-35deg) translateY(-4px); }
        }

        @keyframes run-leg-right {
          0% { transform: rotate(35deg) translateY(0px); }
          50% { transform: rotate(-35deg) translateY(-4px); }
          100% { transform: rotate(35deg) translateY(0px); }
        }

        @keyframes breeze-sweep {
          0% { transform: translateX(120px); opacity: 0; }
          20% { opacity: 0.9; }
          80% { opacity: 0.9; }
          100% { transform: translateX(-160px); opacity: 0; }
        }

        @keyframes road-lines {
          0% { transform: translateX(0px); }
          100% { transform: translateX(-60px); }
        }

        .animate-running-body {
          transform-origin: 120px 140px;
          animation: run-body-bounce 0.5s ease-in-out infinite;
        }

        .animate-run-left {
          transform-origin: 67px 160px;
          animation: run-leg-left 0.5s ease-in-out infinite;
        }

        .animate-run-right {
          transform-origin: 173px 160px;
          animation: run-leg-right 0.5s ease-in-out infinite;
        }

        .animate-breeze-line-1 { animation: breeze-sweep 1.2s linear infinite; }
        .animate-breeze-line-2 { animation: breeze-sweep 1.5s linear 0.3s infinite; }
        .animate-breeze-line-3 { animation: breeze-sweep 1.1s linear 0.6s infinite; }

        .animate-road {
          animation: road-lines 0.6s linear infinite;
        }
      `}</style>

      {/* Main Graphics Container */}
      <div className="relative w-full h-56 flex items-center justify-center">
        {/* Wind Breeze Trails behind Character */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0" viewBox="0 0 400 200">
          {/* Breeze Trail Lines */}
          <path d="M 280 40 L 360 40" stroke="currentColor" className="text-blue-400/70 dark:text-blue-300/80 animate-breeze-line-1" strokeWidth="4" strokeLinecap="round" strokeDasharray="12 8" />
          <path d="M 290 85 L 390 85" stroke="currentColor" className="text-indigo-400/80 dark:text-indigo-300/90 animate-breeze-line-2" strokeWidth="5" strokeLinecap="round" strokeDasharray="16 10" />
          <path d="M 260 130 L 350 130" stroke="currentColor" className="text-sky-400/70 dark:text-sky-300/80 animate-breeze-line-3" strokeWidth="4" strokeLinecap="round" strokeDasharray="10 8" />
        </svg>

        {/* M.ov Running Character */}
        <div className="relative z-10 animate-running-body">
          <svg
            className="w-44 h-44 md:w-52 md:h-52 overflow-visible"
            viewBox="0 0 240 240"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* HEAD (Tilted forward in running motion) */}
            <g className="cursor-pointer">
              <circle cx="120" cy="48" r="32" className="fill-slate-900 dark:fill-white" />
              {/* Eyes looking forward right */}
              <circle cx="113" cy="43" r="3.8" className="fill-white dark:fill-slate-950" />
              <circle cx="135" cy="43" r="3.8" className="fill-white dark:fill-slate-950" />
              {/* Determined Smile */}
              <path d="M 112 55 Q 124 64 134 53" className="stroke-white dark:stroke-slate-950" strokeWidth="3" strokeLinecap="round" />
            </g>

            {/* M BODY */}
            <g className="fill-slate-900 dark:fill-white">
              <rect x="52" y="70" width="30" height="105" rx="8" />
              <rect x="158" y="70" width="30" height="105" rx="8" />
              <path d="M 75 70 L 120 145 L 94 145 L 60 85 Z" />
              <path d="M 165 70 L 120 145 L 146 145 L 180 85 Z" />
            </g>

            {/* RUNNING LEGS & SHOES */}
            {/* Left Running Leg */}
            <g className="animate-run-left">
              <rect x="55" y="173" width="24" height="6" rx="3" className="fill-slate-200 dark:fill-slate-800 stroke-slate-900 dark:stroke-white" strokeWidth="2.5" />
              <path d="M 40 198 C 40 184 50 178 64 178 L 78 178 L 78 200 L 44 200 C 41 200 40 199 40 198 Z" className="fill-slate-900 dark:fill-white" />
              <path d="M 45 190 Q 48 184 54 184" className="stroke-white dark:stroke-slate-950" strokeWidth="2.5" strokeLinecap="round" />
            </g>

            {/* Right Running Leg */}
            <g className="animate-run-right">
              <rect x="161" y="173" width="24" height="6" rx="3" className="fill-slate-200 dark:fill-slate-800 stroke-slate-900 dark:stroke-white" strokeWidth="2.5" />
              <path d="M 146 198 C 146 184 156 178 170 178 L 184 178 L 184 200 L 150 200 C 147 200 146 199 146 198 Z" className="fill-slate-900 dark:fill-white" />
              <path d="M 151 190 Q 154 184 160 184" className="stroke-white dark:stroke-slate-950" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      </div>

      {/* ROAD WITH SCROLLING DASH LINES */}
      <div className="w-full h-8 bg-slate-900 dark:bg-slate-800 rounded-2xl overflow-hidden relative border border-slate-800 shadow-inner mt-2">
        {/* Scrolling Road Stripes */}
        <div className="absolute inset-0 flex items-center gap-6 animate-road w-[200%] px-2">
          {Array.from({ length: 24 }).map((_, i) => (
            <div key={i} className="h-2 w-10 bg-amber-400 rounded-full shrink-0 shadow-sm" />
          ))}
        </div>
      </div>
    </div>
  )
}
