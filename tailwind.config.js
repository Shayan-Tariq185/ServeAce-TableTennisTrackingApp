/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Backgrounds — near-black with real depth between surface layers
        background: '#0A0A0B',
        surface: '#141416', // cards, list rows
        raised: '#1A1A1D', // modals, active/selected states
        sunken: '#0F0F11', // input fields, score panels

        // Borders
        'border-subtle': '#1F1F23',
        'border-strong': '#2A2A2F',

        // Text
        primary: '#4F8EF7', // brand accent (emerald)
        'primary-strong': '#2563EB',
        primaryDim: '#1E2E4A', // very dark blue tint for card backgrounds
        primaryGlow: 'rgba(79,142,247,0.18)',

        secondary: '#5B9FE8', // info / blue
        accent: '#E8B03F', // warning / mid stats (was orange)
        danger: '#E86B6B',
        'danger-bg': '#2A1414',
        success: '#3FE0A5',
        'success-bg': '#132A21',
        warning: '#E8B03F',
        violet: '#8B7FE8',

        // Text scale
        text: '#F2F1ED', // off-white, not pure white
        'text-secondary': '#9A9A9F',
        'text-tertiary': '#6B6B70',
        'text-disabled': '#4A4A50',

        // Legacy aliases kept so old className references don't break
        card: '#141416',
        muted: '#9A9A9F',
      },
      borderRadius: {
        sm: '10px',
        card: '16px', // was 20px — slight tightening per the doc
        lg: '22px',
        xl: '28px',
      },
    },
  },
  plugins: [],
};
