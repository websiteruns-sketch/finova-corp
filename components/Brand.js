// Finova Corp logo — a 3D navy/gold F monogram paired with the wordmark.
//
//   <Logo />                 horizontal — F mark + "Finova Corp"
//   <Logo showText={false} /> the F mark alone
//   <LogoStacked />          F mark above "Finova Corp"
//
// `mono` swaps to a white wordmark for dark panels; the F mark is a photo,
// so it keeps its own colours on both themes.

const MARK_SRC = "/brand/finova-f-mark.jpg";

function colors(mono) {
  return {
    main: mono ? "text-white" : "text-brand-800",
    sub: mono ? "text-white/80" : "text-accent-600",
  };
}

export function LogoMark({ className = "h-9 w-9" }) {
  return (
    <img
      src={MARK_SRC}
      alt="Finova"
      className={`shrink-0 object-contain ${className}`}
    />
  );
}

export function Logo({ className = "", showText = true, mono = false }) {
  if (!showText) return <LogoMark className={`h-8 w-8 ${className}`} />;
  const c = colors(mono);
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className="h-9 w-9" />
      <span className="inline-flex items-baseline gap-1.5">
        <span className={`font-display text-[22px] font-bold leading-none tracking-[-0.02em] ${c.main}`}>
          Finova
        </span>
        <span className={`text-[10px] font-semibold uppercase tracking-[0.28em] leading-none ${c.sub}`}>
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
      <LogoMark className="h-16 w-16" />
      <span className="inline-flex flex-col items-center">
        <span className={`font-display text-[32px] font-bold leading-none tracking-[-0.02em] ${c.main}`}>
          Finova
        </span>
        <span className={`mt-1.5 text-[11px] font-semibold uppercase tracking-[0.32em] leading-none ${c.sub}`}>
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
