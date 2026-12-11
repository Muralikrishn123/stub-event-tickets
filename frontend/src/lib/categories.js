/**
 * Each category gets its own ticket "print": colours and a label style.
 * The same EventStub component renders all of them, only the theme changes.
 */
export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export const categoryThemes = {
  concert: {
    label: 'Concert',
    glyph: '♫',
    card: 'bg-[#1b1033] text-[#f7e9ff]',
    accent: 'text-[#ff4fb0]',
    chip: 'bg-[#ff4fb0] text-[#1b1033]',
    button: 'bg-[#ff4fb0] text-[#1b1033] hover:bg-[#ff77c3]',
    gauge: 'bg-[#ff4fb0]',
    glow: 'shadow-[0_0_0_1px_#ff4fb055,0_18px_40px_-18px_#ff4fb0aa]',
  },
  conference: {
    label: 'Conference',
    glyph: '◆',
    card: 'bg-[#eef1f6] text-[#14213d]',
    accent: 'text-[#2453d6]',
    chip: 'bg-[#2453d6] text-white',
    button: 'bg-[#14213d] text-white hover:bg-[#2453d6]',
    gauge: 'bg-[#2453d6]',
    glow: 'shadow-[0_18px_40px_-22px_#14213d88]',
  },
  sports: {
    label: 'Sports',
    glyph: '●',
    card: 'bg-[#0f3b2c] text-[#eafbe9]',
    accent: 'text-[#ffd23f]',
    chip: 'bg-[#ffd23f] text-[#0f3b2c]',
    button: 'bg-[#ffd23f] text-[#0f3b2c] hover:bg-[#ffe27a]',
    gauge: 'bg-[#ffd23f]',
    glow: 'shadow-[0_18px_40px_-20px_#0f3b2caa]',
  },
  theatre: {
    label: 'Theatre',
    glyph: '❦',
    card: 'bg-[#5a0f1c] text-[#fbeee0]',
    accent: 'text-[#e9b949]',
    chip: 'bg-[#e9b949] text-[#5a0f1c]',
    button: 'bg-[#e9b949] text-[#5a0f1c] hover:bg-[#f3cd73]',
    gauge: 'bg-[#e9b949]',
    glow: 'shadow-[0_18px_40px_-20px_#5a0f1caa]',
  },
};

export function themeFor(category) {
  return categoryThemes[category] ?? categoryThemes.conference;
}
