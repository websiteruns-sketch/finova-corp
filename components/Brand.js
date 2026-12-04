// Finova Corp logo — stylised navy/gold F monogram, rendered inline so it
// scales crisply and has no baked-in background.
//
//   <Logo />                 horizontal — F mark + "Finova Corp"
//   <Logo showText={false} /> the F mark alone
//   <LogoStacked />          F mark above "Finova Corp"
//
// `mono` swaps text to white for dark panels.

function colors(mono) {
  return {
    main: mono ? "text-white" : "text-brand-800",
    sub: mono ? "text-accent-400" : "text-accent-600",
  };
}

// 3D F mark — navy body with gold bevels on the top, middle arm and bottom.
export function LogoMark({ className = "h-9 w-9" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Finova"
      role="img"
      className={`shrink-0 ${className}`}
    >
      {/* vertical trunk */}
      <path d="M16 6 h20 l-4 6 h-10 v40 l-6 6 z" fill="#1e2a4a" />
      {/* top bar face */}
      <path d="M22 12 h26 l-4 6 h-22 z" fill="#1e2a4a" />
      {/* top bevel */}
      <path d="M22 12 l-6 -6 h26 l-4 6 z" fill="#c69b4a" />
      <path d="M48 12 l-4 6 l4 -6 z" fill="#8f6a2a" />
      {/* middle arm face */}
      <path d="M22 26 h18 l-4 6 h-14 z" fill="#1e2a4a" />
      {/* middle bevel */}
      <path d="M22 26 l-6 -6 h20 l-2 6 z" fill="#c69b4a" />
      <path d="M40 26 l-4 6 l4 -6 z" fill="#8f6a2a" />
      {/* bottom gold angle (foot of F) */}
      <path d="M16 46 l6 -6 l-4 6 z" fill="#c69b4a" />
      <path d="M16 52 l6 -6 l-6 6 z" fill="#8f6a2a" />
      {/* subtle inner highlight on the trunk */}
      <path d="M17 7 l2 1 v38 l-2 2 z" fill="#2a3a66" opacity="0.6" />
    </svg>
  );
}

export function Logo({ className = "", showText = true, mono = false }) {
  if (!showText) return <LogoMark className={`h-9 w-9 ${className}`} />;
  const c = colors(mono);
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="h-9 w-9" />
      <span className="inline-flex flex-col leading-none">
        <span className={`font-display text-[20px] font-bold tracking-[-0.02em] ${c.main}`}>
          Finova
        </span>
        <span className={`mt-0.5 text-[9px] font-semibold uppercase tracking-[0.28em] ${c.sub}`}>
          Corp
        </span>
      </span>
    </span>
  );
}

export function LogoStacked({ className = "", mono = false }) {
  const c = colors(mono);
  return (
    <span className={`inline-flex flex-col items-center gap-3 ${className}`}>
      <LogoMark className="h-14 w-14" />
      <span className="inline-flex flex-col items-center leading-none">
        <span className={`font-display text-[28px] font-bold tracking-[-0.02em] ${c.main}`}>
          Finova
        </span>
        <span className={`mt-1.5 text-[10px] font-semibold uppercase tracking-[0.32em] ${c.sub}`}>
          Corp
        </span>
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
