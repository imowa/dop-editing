/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    theme: {
        extend: {
            colors: {
                accent: {
                    DEFAULT: '#7c3aed',
                    light: '#8b5cf6',
                    glow: '#a78bfa',
                    subtle: 'rgba(124,58,237,0.12)',
                },
                surface: {
                    base: '#050508',
                    DEFAULT: '#0a0a10',
                    elevated: '#12121b',
                    glass: 'rgba(20, 20, 30, 0.4)',
                },
                success: {
                    DEFAULT: '#10b981',
                    glow: '#34d399',
                }
            },
            fontFamily: {
                sans: ['Outfit', 'sans-serif'],
            },
            transitionTimingFunction: {
                spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                'smooth-out': 'cubic-bezier(0.16, 1, 0.3, 1)',
            },
            boxShadow: {
                'glow-sm': '0 0 12px rgba(124,58,237,0.4)',
                'glow': '0 0 24px rgba(124,58,237,0.5), 0 0 48px rgba(124,58,237,0.2)',
                'glow-success': '0 0 20px rgba(16,185,129,0.5), 0 0 40px rgba(16,185,129,0.2)',
                'card': '0 8px 32px rgba(0,0,0,0.5)',
                'glass-inset': 'inset 0 1px 0 rgba(255,255,255,0.1)',
            },
            animation: {
                'fade-in-up': 'fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                'stagger-up': 'fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                'pulse-ring': 'pulseRing 2s cubic-bezier(0.34, 1.56, 0.64, 1) infinite',
                'float': 'float 3s ease-in-out infinite',
                'shutter': 'shutterFlash 0.4s ease-out forwards',
                'shimmer': 'shimmer 2s infinite',
            },
            keyframes: {
                fadeInUp: {
                    '0%': { opacity: '0', transform: 'translateY(16px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                pulseRing: {
                    '0%': { boxShadow: '0 0 0 0 rgba(124,58,237,0.6)' },
                    '70%': { boxShadow: '0 0 0 12px transparent' },
                    '100%': { boxShadow: '0 0 0 0 transparent' },
                },
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-6px)' },
                },
                shutterFlash: {
                    '0%': { backgroundColor: 'rgba(255,255,255,0.8)', opacity: '1' },
                    '100%': { backgroundColor: 'rgba(255,255,255,0)', opacity: '0' },
                },
                shimmer: {
                    '0%': { transform: 'translateX(-100%)' },
                    '100%': { transform: 'translateX(100%)' },
                }
            }
        },
    },
    plugins: [],
};
