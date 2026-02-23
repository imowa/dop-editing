/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    theme: {
        extend: {
            colors: {
                accent: {
                    DEFAULT: '#7c3aed',
                    light: '#8b5cf6',
                    subtle: 'rgba(124,58,237,0.12)',
                },
                surface: {
                    base: '#09090f',
                    DEFAULT: '#0f0f1a',
                    elevated: '#141428',
                },
            },
            fontFamily: {
                sans: ['Outfit', 'sans-serif'],
            },
            transitionTimingFunction: {
                spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
            },
            boxShadow: {
                'glow-sm': '0 0 10px rgba(124,58,237,0.35)',
                'glow': '0 0 20px rgba(124,58,237,0.35), 0 0 40px rgba(124,58,237,0.15)',
                'card': '0 4px 24px rgba(0,0,0,0.4)',
            },
        },
    },
    plugins: [],
};
