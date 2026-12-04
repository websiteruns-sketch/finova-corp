// Finova Corp wordmark — text-based lockup used across the app.
//
//   <Logo />                 horizontal — "Finova" with a "Corp" tag
//   <Logo showText={false} /> the F initial only, in a rounded tile
//   <LogoStacked />          "Finova" above a spaced "CORP" tag
//
// `mono` forces white text for dark panels.

function colors(mono) {
  return {
    main: mono ? "text-white" : "text-brand-800",
    sub: mono ? "text-white/80" : "text-accent-600",
    tileBg: mono ? "bg-white/15 text-white" : "bg-brand-800 text-white",
  };
}

export function LogoMark({ className = "h-8 w-8", mono = false }) {
  const c = colors(mono);
  return (
    <span
      role="img"
      aria-label="Finova"
      className={`inline-flex items-center justify-center rounded-lg font-display font-bold ${c.tileBg} ${className}`}
    >
      <span className="text-[55%] leading-none">F</span>
    </span>
  );
}

export function Logo({ className = "", showText = true, mono = false }) {
  if (!showText) return <LogoMark mono={mono} className={`h-8 w-8 ${className}`} />;
  const c = colors(mono);
  return (
    <span className={`inline-flex items-baseline gap-1.5 ${className}`}>
      <span className={`font-display text-[22px] font-bold leading-none tracking-[-0.01em] ${c.main}`}>
        Finova
      </span>
      <span className={`text-[10px] font-semibold uppercase tracking-[0.28em] leading-none ${c.sub}`}>
        Corp
      </span>
    </span>
  );
}

export function LogoStacked({ className = "", mono = false }) {
  const c = colors(mono);
  return (
    <span className={`inline-flex flex-col items-center ${className}`}>
      <span className={`font-display text-[40px] font-bold leading-none tracking-[-0.02em] ${c.main}`}>
        Finova
      </span>
      <span className={`mt-1 text-[11px] font-semibold uppercase tracking-[0.32em] leading-none ${c.sub}`}>
        Corp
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
