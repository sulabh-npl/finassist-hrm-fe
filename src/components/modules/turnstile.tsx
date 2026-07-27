"use client";

import { useEffect, useRef } from "react";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export default function TurnstileWidget({
    onTokenChange,
}: {
    onTokenChange: (token: string) => void;
}) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let attempts = 0;

        const tryRender = () => {
            if (!ref.current) return;

            if (window.turnstile) {
                ref.current.innerHTML = "";

                window.turnstile.render(ref.current, {
                    sitekey: SITE_KEY!,
                    callback: onTokenChange,
                });

                return;
            }

            attempts++;
            if (attempts < 50) {
                setTimeout(tryRender, 100);
            }
        };

        tryRender();
    }, []);

    return <div ref={ref} />;
}
