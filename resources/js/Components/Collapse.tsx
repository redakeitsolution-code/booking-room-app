import { ReactNode, useEffect, useRef, useState } from 'react';

/** Sama dengan `duration-300` di bawah. */
const DURATION = 300;

/**
 * Panel yang membuka dan menutup dengan halus (accordion). Isinya hanya dirender
 * selama terbuka atau sedang menutup.
 *
 * Letakkan tepat di bawah judulnya, dalam satu elemen pembungkus. Saat dibuka,
 * pembungkus itu digeser halus supaya judul dan isinya terlihat; beri `scroll-mt-*`
 * pada pembungkus bila ada header yang menempel di atas.
 */
export default function Collapse({ show, children }: { show: boolean; children: ReactNode }) {
    const panelRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const wasShown = useRef(show);
    const [rendered, setRendered] = useState(show);

    useEffect(() => {
        if (show) {
            setRendered(true);
            return;
        }
        const timer = setTimeout(() => setRendered(false), DURATION);
        return () => clearTimeout(timer);
    }, [show]);

    useEffect(() => {
        const justOpened = show && !wasShown.current;
        wasShown.current = show;
        const item = panelRef.current?.parentElement;

        if (justOpened && item && contentRef.current) {
            return followIntoView(item, item.offsetHeight - panelRef.current!.offsetHeight + contentRef.current.scrollHeight);
        }
    }, [show]);

    return (
        <div
            ref={panelRef}
            inert={!show}
            className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none ${
                show ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            }`}
        >
            {/* overflow-hidden di panel luar, bukan di sini: kalau di sini isinya terpotong lebih cepat dari tinggi panel. */}
            <div ref={contentRef} className="min-h-0">
                {(show || rendered) && children}
            </div>
        </div>
    );
}

/**
 * Selama panel lain menutup dan panel ini membuka, geser area scroll tiap frame
 * supaya `item` bergerak halus ke posisi yang seluruhnya terlihat, tidak melompat.
 */
function followIntoView(item: HTMLElement, finalHeight: number): (() => void) | undefined {
    let scroller = item.parentElement;
    while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    if (!scroller) return;

    const box = scroller;
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : DURATION;
    const marginTop = parseFloat(getComputedStyle(item).scrollMarginTop) || 0;
    const from = item.getBoundingClientRect().top;
    const startedAt = performance.now();
    let frame = 0;

    const step = (now: number) => {
        const progress = duration === 0 ? 1 : Math.min(1, Math.max(0, now - startedAt) / duration);
        const eased = progress < 0.5 ? 2 * progress * progress : 1 - (2 - 2 * progress) ** 2 / 2;
        const { top, bottom } = box.getBoundingClientRect();
        // Tetap di tempat bila muat; kalau tidak, naik sampai isinya terlihat.
        const target = Math.max(top + marginTop, Math.min(from, bottom - 16 - finalHeight));

        box.scrollTop += item.getBoundingClientRect().top - (from + (target - from) * eased);
        if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);

    // Begitu user menggulir sendiri, jangan dilawan.
    const stop = () => cancelAnimationFrame(frame);
    box.addEventListener('wheel', stop, { passive: true, once: true });
    box.addEventListener('touchmove', stop, { passive: true, once: true });

    return () => {
        stop();
        box.removeEventListener('wheel', stop);
        box.removeEventListener('touchmove', stop);
    };
}
