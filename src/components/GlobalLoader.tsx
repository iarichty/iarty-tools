import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';

export default function GlobalLoader() {
    const location = useLocation();
    const lastPathRef = useRef(location.pathname);

    useEffect(() => {
        if (lastPathRef.current === location.pathname) return;
        lastPathRef.current = location.pathname;

        const tr = document.getElementById('tr');
        const pn = document.querySelectorAll('#tr i');
        const trc = document.getElementById('trc');
        const ldp = document.getElementById('ldp');

        if (!tr || !trc || !ldp) return;

        if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
            tr.style.visibility = 'hidden';
            tr.style.pointerEvents = 'none';
            return;
        }

        const fin = () => {
            tr.style.visibility = 'hidden';
            tr.style.pointerEvents = 'none';
            gsap.set(pn, { scaleY: 0 });
            gsap.set(trc, { opacity: 0 });
        };

        const ctx = gsap.context(() => {
            tr.style.visibility = 'visible';
            tr.style.pointerEvents = 'all';
            gsap.set(pn, { transformOrigin: '50% 100%', scaleY: 0 });
            gsap.set(trc, { opacity: 0, scale: 0.9 });

            gsap.timeline({ onComplete: fin })
                .to(pn, { scaleY: 1, duration: 0.28, stagger: { each: 0.025, from: 'edges' }, ease: 'expo.inOut' })
                .to(trc, { opacity: 1, scale: 1, duration: 0.18, ease: 'back.out(2)' }, '-=.14')
                .set(pn, { transformOrigin: '50% 0%' }, '+=.08')
                .to(trc, { opacity: 0, duration: 0.14 }, '<')
                .to(pn, { scaleY: 0, duration: 0.34, stagger: { each: 0.025, from: 'center' }, ease: 'expo.inOut' });
        });

        return () => {
            ctx.revert();
            fin();
        };
    }, [location.pathname]);

    return (
        <div
            id="tr"
            aria-hidden="true"
            style={{ visibility: 'hidden', pointerEvents: 'none' }}
        >
            <i></i>
            <i></i>
            <i></i>
            <i></i>
            <i></i>
            <i></i>
            <div id="trc">
                <svg className="ldl" viewBox="0 0 1024 1024">
                    <path
                        id="ldp"
                        d="M 523.13 -0.56 L 635.4 111.72 L 228.69 518.43 L 616.78 906.53 L 499.81 1023.5 L -0.56 523.13 Z M 717.03 193.34 L 1023.51 499.82 L 703.11 820.21 L 590.74 707.84 L 794.16 504.41 L 600.06 310.31 Z M 428.66 432 L 594.11 432 L 594.11 590.73 L 428.66 590.73 Z"
                    />
                </svg>
            </div>
        </div>
    );
}

