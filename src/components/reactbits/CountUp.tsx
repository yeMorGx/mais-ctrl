'use client';

import { useEffect, useRef } from 'react';
import { useInView, useMotionValue, useSpring } from 'framer-motion';

/** React Bits CountUp: conta de `from` até `to` quando entra na tela. */
export interface CountUpProps {
  to: number;
  from?: number;
  delay?: number;
  duration?: number;
  className?: string;
  format?: (value: number) => string;
  onEnd?: () => void;
}

export default function CountUp({ to, from = 0, delay = 0, duration = 1.6, className = '', format, onEnd }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(from);
  const damping = 20 + 40 * (1 / duration);
  const stiffness = 100 * (1 / duration);
  const spring = useSpring(motionValue, { damping, stiffness });
  const inView = useInView(ref, { once: true, margin: '0px' });
  const fmtRef = useRef(format ?? ((v: number) => v.toFixed(0)));
  fmtRef.current = format ?? ((v: number) => v.toFixed(0));

  useEffect(() => {
    if (ref.current) ref.current.textContent = fmtRef.current(from);
  }, [from]);

  useEffect(() => {
    if (!inView) return;
    const start = setTimeout(() => motionValue.set(to), delay * 1000);
    const end = setTimeout(() => {
      if (ref.current) ref.current.textContent = fmtRef.current(to);
      onEnd?.();
    }, (delay + duration + 0.6) * 1000);
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, [inView, to, delay, duration, motionValue, onEnd]);

  useEffect(
    () =>
      spring.on('change', (latest) => {
        if (ref.current) ref.current.textContent = fmtRef.current(latest);
      }),
    [spring],
  );

  return <span ref={ref} className={className} />;
}
