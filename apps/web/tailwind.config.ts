import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: { '2xl': '1400px' },
    },
    extend: {
      colors: {
        // ─── Interviewaxis Brand Colors ───────────────────────
        navy: {
          50:  '#EEF1F7',
          100: '#D5DCE9',
          200: '#ABB9D3',
          300: '#7F96BC',
          400: '#5572A5',
          500: '#2B4E8E',
          600: '#1E3A72',
          700: '#162B56',
          800: '#0D1B2A',  // PRIMARY NAVY (logo 'A')
          900: '#060D14',
          950: '#030609',
        },
        crimson: {
          50:  '#FDF2F2',
          100: '#FBE4E4',
          200: '#F6C9C9',
          300: '#EFABAB',
          400: '#E57A7A',
          500: '#C41E3A',  // PRIMARY CRIMSON (logo 'i')
          600: '#A51830',
          700: '#8B1226',
          800: '#700E1D',
          900: '#560B16',
          950: '#3E0810',
        },
        // ─── Semantic / ShadCN ───────────────────────────────
        border:      'hsl(var(--border))',
        input:       'hsl(var(--input))',
        ring:        'hsl(var(--ring))',
        background:  'hsl(var(--background))',
        foreground:  'hsl(var(--foreground))',
        primary: {
          DEFAULT:    'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT:    'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT:    'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT:    'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT:    'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT:    'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT:    'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        // ─── Surface Grays ────────────────────────────────────
        surface: {
          50:  '#FAFAFA',
          100: '#F4F5F7',
          200: '#E8EAED',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#111827',
        },
        // ─── Status Colors ───────────────────────────────────
        success: { DEFAULT: '#16A34A', light: '#DCFCE7', dark: '#15803D' },
        warning: { DEFAULT: '#D97706', light: '#FEF3C7', dark: '#B45309' },
        error:   { DEFAULT: '#DC2626', light: '#FEE2E2', dark: '#B91C1C' },
        info:    { DEFAULT: '#2563EB', light: '#DBEAFE', dark: '#1D4ED8' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.875rem' }],
        xs:   ['0.75rem',  { lineHeight: '1rem' }],
        sm:   ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem',     { lineHeight: '1.5rem' }],
        lg:   ['1.125rem', { lineHeight: '1.75rem' }],
        xl:   ['1.25rem',  { lineHeight: '1.75rem' }],
        '2xl':['1.5rem',   { lineHeight: '2rem' }],
        '3xl':['1.875rem', { lineHeight: '2.25rem' }],
        '4xl':['2.25rem',  { lineHeight: '2.5rem' }],
        '5xl':['3rem',     { lineHeight: '1' }],
        '6xl':['3.75rem',  { lineHeight: '1' }],
        '7xl':['4.5rem',   { lineHeight: '1' }],
      },
      spacing: {
        '4.5': '1.125rem',
        '13':  '3.25rem',
        '15':  '3.75rem',
        '18':  '4.5rem',
        '22':  '5.5rem',
        '26':  '6.5rem',
        '30':  '7.5rem',
      },
      borderRadius: {
        lg:  'var(--radius)',
        md:  'calc(var(--radius) - 2px)',
        sm:  'calc(var(--radius) - 4px)',
        xl:  '12px',
        '2xl': '16px',
        '3xl': '24px',
      },
      boxShadow: {
        'card':     '0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04)',
        'card-md':  '0 4px 6px -1px rgba(0,0,0,.07), 0 2px 4px -1px rgba(0,0,0,.04)',
        'card-lg':  '0 10px 15px -3px rgba(0,0,0,.07), 0 4px 6px -2px rgba(0,0,0,.05)',
        'card-xl':  '0 20px 25px -5px rgba(0,0,0,.08), 0 10px 10px -5px rgba(0,0,0,.04)',
        'navy':     '0 4px 14px rgba(13,27,42,.18)',
        'crimson':  '0 4px 14px rgba(196,30,58,.25)',
        'focus':    '0 0 0 3px rgba(196,30,58,.2)',
        'inner-sm': 'inset 0 1px 2px rgba(0,0,0,.06)',
      },
      backgroundImage: {
        'gradient-navy':    'linear-gradient(135deg, #0D1B2A 0%, #1E3A72 100%)',
        'gradient-crimson': 'linear-gradient(135deg, #8B1226 0%, #C41E3A 100%)',
        'gradient-brand':   'linear-gradient(135deg, #0D1B2A 0%, #1E3A72 50%, #C41E3A 100%)',
        'gradient-light':   'linear-gradient(135deg, #F8FAFC 0%, #EEF1F7 100%)',
        'hero-pattern':     "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%230D1B2A' fill-opacity='0.04'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in-up': {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.95)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'shimmer': {
          from: { backgroundPosition: '-200% 0' },
          to: { backgroundPosition: '200% 0' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.95)', boxShadow: '0 0 0 0 rgba(196,30,58, 0.4)' },
          '70%': { transform: 'scale(1)', boxShadow: '0 0 0 10px rgba(196,30,58, 0)' },
          '100%': { transform: 'scale(0.95)', boxShadow: '0 0 0 0 rgba(196,30,58, 0)' },
        },
      },
      animation: {
        'accordion-down':  'accordion-down 0.2s ease-out',
        'accordion-up':    'accordion-up 0.2s ease-out',
        'fade-in':         'fade-in 0.3s ease-out',
        'fade-in-up':      'fade-in-up 0.4s ease-out',
        'slide-in-right':  'slide-in-right 0.3s ease-out',
        'slide-in-left':   'slide-in-left 0.3s ease-out',
        'scale-in':        'scale-in 0.2s ease-out',
        'shimmer':         'shimmer 2s infinite linear',
        'pulse-ring':      'pulse-ring 2s cubic-bezier(0.455, 0.03, 0.515, 0.955) infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
