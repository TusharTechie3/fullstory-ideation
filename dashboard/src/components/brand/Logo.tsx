export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id="perceptra-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#perceptra-g)" />
      <path d="M5 16c3-5 6.5-7.5 11-7.5S24 11 27 16c-3 5-6.5 7.5-11 7.5S8 21 5 16z" fill="none" stroke="#fff" strokeWidth="2" />
      <circle cx="16" cy="16" r="3.6" fill="#fff" />
    </svg>
  )
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      <div className="leading-tight">
        <div className="text-[15px] font-semibold tracking-tight">Perceptra</div>
        <div className="text-[10px] text-muted">by Rawat Labs</div>
      </div>
    </div>
  )
}
