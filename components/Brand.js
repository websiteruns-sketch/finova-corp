// North Wind logo — a navy roundel with a gold N monogram and a compass
// north-point above, rendered inline so it scales crisply and carries no
// baked-in background.
//
//   <Logo />                 horizontal — mark + "North Wind"
//   <Logo showText={false} /> the mark alone
//   <LogoStacked />          mark above "North Wind"
//
// `mono` swaps text to white for dark panels.

function colors(mono) {
  return {
    main: mono ? "text-white" : "text-brand-800",
    sub: mono ? "text-accent-400" : "text-accent-600",
  };
}

// Navy roundel with a gold N and a small north-compass point above it.
export function LogoMark({ className = "h-9 w-9" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="North Wind"
      role="img"
      className={`shrink-0 ${className}`}
    >
      {/* navy roundel */}
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#1e2a4a" />
      {/* subtle gold hairline */}
      <rect
        x="4.25"
        y="4.25"
        width="55.5"
        height="55.5"
        rx="12"
        fill="none"
        stroke="#c69b4a"
        strokeWidth="0.75"
        opacity="0.55"
      />
      {/* compass north point (small gold triangle at top) */}
      <path d="M32 7 L 36 13 L 32 11 L 28 13 Z" fill="#e5bc67" />
      {/* bold N monogram */}
      <path
        d="M19 48 L 19 20 L 45 48 L 45 20"
        fill="none"
        stroke="#c69b4a"
        strokeWidth="6"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      {/* highlight on left stroke, suggests polish */}
      <path d="M19 20 L 20.5 22 L 20.5 46 L 19 48 Z" fill="#e5bc67" opacity="0.4" />
    </svg>
  );
}

export function Logo({ className = "", showText = true, mono = false }) {
  if (!showText) return <LogoMark className={`h-9 w-9 ${className}`} />;
  const c = colors(mono);
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="h-9 w-9" />
      <span
        className={`font-display text-[20px] font-bold leading-none tracking-[-0.02em] ${c.main}`}
      >
        North Wind
      </span>
    </span>
  );
}

export function LogoStacked({ className = "", mono = false }) {
  const c = colors(mono);
  return (
    <span className={`inline-flex flex-col items-center gap-3 ${className}`}>
      <LogoMark className="h-14 w-14" />
      <span
        className={`font-display text-[28px] font-bold leading-none tracking-[-0.02em] ${c.main}`}
      >
        North Wind
      </span>
    </span>
  );
}

export function Avatar({ name = "", src = null, size = 40, className = "" }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`inline-block shrink-0 rounded-full object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-white ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials}
    </div>
  );
}
