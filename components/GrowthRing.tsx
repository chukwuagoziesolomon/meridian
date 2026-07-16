'use client';

import { motion } from 'framer-motion';
import { useMemo } from 'react';

/**
 * The Growth Ring — Meridian's signature motif.
 * Concentric, slightly irregular rings like a tree cross-section,
 * each ring representing a year of compounding. Rings draw themselves
 * outward on mount, echoing capital accreting over time.
 */

function ringPath(radius: number, wobble: number, seed: number) {
  const points = 64;
  let d = '';
  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const noise =
      Math.sin(angle * 3 + seed) * wobble +
      Math.sin(angle * 7 + seed * 2) * (wobble * 0.4);
    const r = radius + noise;
    const x = 200 + r * Math.cos(angle);
    const y = 200 + r * Math.sin(angle);
    d += i === 0 ? `M ${x} ${y} ` : `L ${x} ${y} `;
  }
  return d + 'Z';
}

interface GrowthRingProps {
  size?: number;
  ringCount?: number;
  className?: string;
  interactive?: boolean;
}

export default function GrowthRing({
  size = 420,
  ringCount = 9,
  className = '',
  interactive = false,
}: GrowthRingProps) {
  const rings = useMemo(() => {
    const arr = [];
    for (let i = 1; i <= ringCount; i++) {
      const radius = (i / ringCount) * 170 + 8;
      const wobble = 2.5 + (i % 3);
      arr.push({
        d: ringPath(radius, wobble, i * 1.7),
        i,
      });
    }
    return arr;
  }, [ringCount]);

  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      className={className}
      role="img"
      aria-label="Concentric growth rings representing compounding returns over time"
    >
      <defs>
        <radialGradient id="ringGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E0BE6E" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#E0BE6E" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="200" cy="200" r="185" fill="url(#ringGlow)" />

      {rings.map(({ d, i }) => {
        const isBrass = i % 3 === 0;
        const isLast = i === ringCount;
        return (
          <motion.path
            key={i}
            d={d}
            fill="none"
            stroke={isLast ? '#E0BE6E' : isBrass ? '#C8A24A' : '#2C7A64'}
            strokeWidth={isLast ? 1.6 : 1}
            strokeOpacity={isLast ? 0.9 : 0.55}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              duration: 1.1,
              delay: i * 0.09,
              ease: [0.16, 1, 0.3, 1],
            }}
            whileHover={
              interactive ? { strokeOpacity: 1, strokeWidth: 2 } : undefined
            }
          />
        );
      })}

      {/* center seed */}
      <motion.circle
        cx="200"
        cy="200"
        r="4"
        fill="#E0BE6E"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: ringCount * 0.09 + 0.2, duration: 0.4 }}
      />
    </svg>
  );
}
