// Keep these inline so the existing hover and press rules retain their specificity.
const blur = 'blur(20px) saturate(180%)';
const shadow = 'inset 0 0 0 0.5px color-mix(in srgb, var(--ink) 14%, transparent),0 1px 4px rgba(0,0,0,0.06)';
const backdrop = { backdropFilter: blur, WebkitBackdropFilter: blur };
export const tintedGlass = { background: 'color-mix(in srgb, var(--bg) 58%, transparent)', ...backdrop };
export const filterGlass = { ...tintedGlass, boxShadow: shadow };
export const glass = { background: 'color-mix(in srgb, var(--field) 62%, transparent)', ...backdrop, boxShadow: shadow };
export const iconButton = {
  width: '44px', height: '44px', padding: '0', border: 'none', borderRadius: '50%', ...glass,
  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--ink2)',
} as const;
