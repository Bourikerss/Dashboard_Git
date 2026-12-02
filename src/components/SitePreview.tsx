"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** Largeur de bureau simulée : le site est rendu à cette taille puis réduit dans le cadre. */
const VIEWPORT_WIDTH = 1280;
const VIEWPORT_HEIGHT = 800;

const subscribe = () => () => {};

/**
 * Peut-on afficher l'aperçu ? Non pendant le rendu serveur, non si cette page est elle-même
 * dans un aperçu (pas d'imbrication sans fin), non si l'URL est cette page (le dashboard lui-même).
 */
function usePreviewAllowed(url: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      if (window.self !== window.top) return false;
      try {
        const u = new URL(url);
        return !(u.origin === window.location.origin && window.location.pathname.startsWith(u.pathname));
      } catch {
        return false;
      }
    },
    () => false,
  );
}

/**
 * Aperçu en direct d'un site, en miniature et non interactif.
 * L'iframe est isolée (sandbox sans allow-same-origin) : le site ne peut ni lire ni modifier cette page,
 * même s'il est servi depuis le même domaine github.io.
 */
export function SitePreview({ url, name }: { url: string; name: string }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const allowed = usePreviewAllowed(url);

  useEffect(() => {
    const el = wrapper.current;
    if (!el || !allowed) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / VIEWPORT_WIDTH);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [allowed]);

  return (
    <div
      ref={wrapper}
      className="relative aspect-[16/10] w-full overflow-hidden rounded-[3px] bg-surface-2"
      aria-hidden
    >
      {/* Monogramme : visible pendant le chargement, ou à la place de l'aperçu. */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-display text-[clamp(3rem,9vw,7rem)] leading-none font-bold text-border select-none">
          {name.slice(0, 1).toUpperCase()}
        </span>
      </div>
      {allowed && scale > 0 && (
        <iframe
          src={url}
          title={`Aperçu de ${name}`}
          loading="lazy"
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          tabIndex={-1}
          onLoad={() => setLoaded(true)}
          data-loaded={loaded}
          className="preview-frame pointer-events-none absolute top-0 left-0 origin-top-left border-0 bg-white"
          style={{ width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT, transform: `scale(${scale})` }}
        />
      )}
    </div>
  );
}
