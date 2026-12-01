import { useEffect, useState } from "react";

// Site-wide "we are rebuilding" notice. A translucent, blurred panel over the live site: the site
// stays visible behind it but cannot be scrolled, clicked, tabbed into or selected, and there is
// no way to dismiss it. On by default; set REACT_APP_MAINTENANCE=0 (Vercel env, then redeploy) to
// switch it off.
export const MAINTENANCE_ON = process.env.REACT_APP_MAINTENANCE !== "0";

const SCROLL_KEYS = new Set([" ", "Spacebar", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);

export default function MaintenanceNotice() {
  // Rendered after mount only, so the prerendered landing HTML keeps its real content for search engines.
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);

  useEffect(() => {
    if (!MAINTENANCE_ON) return undefined;
    const html = document.documentElement;
    const prevHtml = html.style.overflow;
    const prevBody = document.body.style.overflow;
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    // Everything that is the site itself becomes inert: no clicks, focus, tabbing, selection or screen-reader access.
    const lock = () => document.querySelectorAll("[data-site-root]").forEach((el) => el.setAttribute("inert", ""));
    lock();

    // Capture phase, so these run before the smooth-scroll library's own listeners.
    const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
    const onKey = (e) => { if (SCROLL_KEYS.has(e.key)) stop(e); };
    window.addEventListener("wheel", stop, { capture: true, passive: false });
    window.addEventListener("touchmove", stop, { capture: true, passive: false });
    window.addEventListener("keydown", onKey, true);
    window.__lenis?.stop();

    return () => {
      html.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
      document.querySelectorAll("[data-site-root]").forEach((el) => el.removeAttribute("inert"));
      window.removeEventListener("wheel", stop, true);
      window.removeEventListener("touchmove", stop, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [ready]);

  if (!MAINTENANCE_ON || !ready) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="maintenance-title"
      className="fixed inset-0 z-[100000] flex items-center justify-center px-4"
      style={{
        background: "rgba(6, 11, 24, 0.5)",
        backdropFilter: "blur(7px) saturate(1.1)",
        WebkitBackdropFilter: "blur(7px) saturate(1.1)",
        color: "#fff",
      }}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-white/15 px-7 py-10 text-center sm:px-12 sm:py-14"
        style={{
          background: "rgba(10, 13, 24, 0.62)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          boxShadow: "0 30px 90px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.06)",
        }}
      >
        <p
          className="text-[11px] uppercase text-[#437eeb]"
          style={{ fontFamily: "'JetBrains Mono Variable', 'JetBrains Mono', monospace", letterSpacing: "0.28em" }}
        >
          Sapphire Alpha Capital
        </p>
        <h1
          id="maintenance-title"
          className="mt-5 text-3xl leading-tight sm:text-4xl"
          style={{ fontFamily: "'Bodoni Moda Variable', 'Bodoni Moda', serif", fontWeight: 500, textWrap: "balance" }}
        >
          We&rsquo;re rebuilding this, and doing it properly.
        </h1>
        <p
          className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-slate-300"
          style={{ fontFamily: "'Archivo Variable', 'Archivo', sans-serif", textWrap: "pretty" }}
        >
          The platform you&rsquo;re looking at is being rebuilt from the ground up. New signals, new tools,
          a new way to read the market. Until it&rsquo;s ready, the site stays open to look at but closed to use.
        </p>
        <p
          className="mt-7 text-sm text-white"
          style={{ fontFamily: "'Archivo Variable', 'Archivo', sans-serif" }}
        >
          Come back soon.
        </p>
      </div>
    </div>
  );
}
