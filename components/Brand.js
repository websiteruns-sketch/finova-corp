// Finova Corp logo — the "N" monogram with gold accents over the
// FINOVA / CORPORATE BANK wordmark. Source artwork lives in
// public/brand/finova-logo.webp.
//
//   <Logo />                 horizontal lockup — headers, sidebars
//   <Logo showText={false} /> mark only — small spaces
//   <LogoStacked />          mark above wordmark — splash / lock screens
//
// `mono` forces white (via a CSS filter) so the same image works on dark
// panels. Everything else just scales to the height class you pass.

const LOGO_SRC = "/brand/finova-logo.webp";

// Filter that collapses the colour image to pure white — used on dark panels.
// brightness(0) → black, then invert(1) → white; drop-shadow helps the thin
// gold strokes stay visible against dark backgrounds.
const MONO_FILTER = "brightness(0) invert(1)";

// Shared <img> wrapper. We use the full stacked artwork everywhere and crop or
// scale with CSS, because one source keeps weight (and the brand) consistent.
function LogoImage({ className = "", mono = false, alt = "Finova Corp", style = {} }) {
  return (
    <img
      src={LOGO_SRC}
      alt={alt}
      className={`shrink-0 object-contain ${className}`}
      style={{ ...(mono ? { filter: MONO_FILTER } : null), ...style }}
    />
  );
}

// Mark only — the N monogram alone, cropped from the top of the artwork.
// The source webp is 1536×1024 with the N in roughly the top 58% of the frame
// and the wordmark below; a background-image crop isolates the mark at any
// size without stretching or bleeding the wordmark in.
export function LogoMark({ className = "h-8 w-auto", mono = false }) {
  return (
    <span
      role="img"
      aria-label="Finova"
      className={`inline-block ${className}`}
      style={{
        aspectRatio: "1 / 1",
        backgroundImage: `url(${LOGO_SRC})`,
        backgroundRepeat: "no-repeat",
        // The N mark is roughly 40%×55% of the artwork, centered at ~50% ~28%.
        // Scale the background so that 40% of width → 100% of this element.
        backgroundSize: "260% auto",
        backgroundPosition: "50% 15%",
        ...(mono ? { filter: MONO_FILTER } : null),
      }}
    />
  );
}

// Horizontal lockup (default) or mark only. Size with a height class.
// The source artwork is stacked; for headers we use it at its natural
// proportions so the wordmark reads clearly rather than squashing it.
export function Logo({ className = "", showText = true, mono = false }) {
  if (!showText) return <LogoMark mono={mono} className={`h-8 w-auto ${className}`} />;
  return <LogoImage mono={mono} className={`h-10 w-auto ${className}`} />;
}

// Stacked lockup — the full supplied artwork.
export function LogoStacked({ className = "h-32 w-auto", mono = false }) {
  return <LogoImage mono={mono} className={className} />;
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
