import { useEffect, useRef, useState } from 'react';
import { createProfile, drawFortune } from './demo-data';
import { randomInt } from '../shared/random';

// Keep the card in memory for the browser's Back action from the gift page.
const resultsByEntry = new Map();

export default function useDemoDraw(entryKey) {
    const [restored] = useState(() => resultsByEntry.get(entryKey) || null);
    const [values, setValues] = useState(createProfile);
    const [resendAt, setResendAt] = useState(0);
    const [smsSeconds, setSmsSeconds] = useState(0);
    const locked = useRef(false);

    useEffect(() => {
        if (!resendAt) return;
        const update = () => {
            const remaining = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
            setSmsSeconds(remaining);
            if (!remaining) setResendAt(0);
        };
        update();
        const timer = window.setInterval(update, 1000);
        return () => window.clearInterval(timer);
    }, [resendAt]);

    function fillDemoCode() {
        const verifyCode = String(randomInt(100000, 999999));
        setValues(previous => ({ ...previous, verifyCode }));
        setResendAt(Date.now() + 60000);
    }

    function draw() {
        if (locked.current) return null;
        locked.current = true;
        const result = drawFortune();
        resultsByEntry.clear();
        resultsByEntry.set(entryKey, result);
        return result;
    }

    return { values, setValues, restored, draw, smsSeconds, fillDemoCode };
}
