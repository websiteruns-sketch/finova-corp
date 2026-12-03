"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

// Thin progress bar along the top of the screen while the member app moves to
// another page. Starts on any click on an internal link (or a manual
// startRouteProgress() before router.push), finishes when the path changes.

const EVENT = "hcb:route-start";

export function startRouteProgress() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export function RouteProgress() {
  const pathname = usePathname();
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  const timer = useRef(null);
  const last = useRef(pathname);

  useEffect(() => {
    const start = () => {
      clearInterval(timer.current);
      setVisible(true);
      setWidth(12);
      // Ease towards 90% until the new page arrives.
      timer.current = setInterval(() => setWidth((w) => (w < 90 ? w + (90 - w) * 0.12 : w)), 120);
    };
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      start();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener(EVENT, start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(EVENT, start);
      clearInterval(timer.current);
    };
  }, []);

  // New page reached: run to 100% and fade out.
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    clearInterval(timer.current);
    setVisible(true);
    setWidth(100);
    const t = setTimeout(() => {
      setVisible(false);
      setWidth(0);
    }, 350);
    return () => clearTimeout(t);
  }, [pathname]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]">
      <div
        className="h-full bg-primary shadow-[0_0_10px_var(--color-primary)] transition-[width,opacity] duration-300 ease-out"
        style={{ width: `${width}%`, opacity: visible ? 1 : 0 }}
      />
    </div>
  );
}
