/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#0B1F1B',
        'ink-2': '#0F2A24',
        emerald: {
          deep: '#0F3D33',
          DEFAULT: '#175C4C',
          light: '#2C7A64',
        },
        parchment: '#F2ECDD',
        'parchment-dim': '#E7DFC9',
        brass: {
          DEFAULT: '#C8A24A',
          bright: '#E0BE6E',
          dim: '#8C7135',
        },
        gain: '#6FBF97',
        loss: '#C2694F',
        mist: '#B9C7C1',
      },
      fontFamily: {
        display: ['var(--font-fraunces)', 'serif'],
        body: ['var(--font-inter)', 'sans-serif'],
        mono: ['var(--font-plex-mono)', 'monospace'],
      },
      backgroundImage: {
        'ring-grid':
          'radial-gradient(circle at 50% 50%, rgba(200,162,74,0.08) 0%, rgba(200,162,74,0) 60%)',
      },
      keyframes: {
        'ring-expand': {
          '0%': { transform: 'scale(0.85)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'drift': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        drift: 'drift 6s ease-in-out infinite',
        shimmer: 'shimmer 2.5s linear infinite',
      },
    },
  },
  plugins: [],
};
