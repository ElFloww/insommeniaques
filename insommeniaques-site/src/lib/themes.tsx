/** Thèmes d'une sortie, avec des pictogrammes dessinés pour le club (traits, 24 × 24). */
export const THEMES: Record<string, { label: string; color: string; path: string }> = {
  noel: { label: "Run de Noël", color: "#11703d", path: "M12 2.5 8 8h2.5l-4 5.5H9L4.5 19h15L15 13.5h2.5l-4-5.5H16zM12 19v3" },
  halloween: { label: "Halloween", color: "#c75a00", path: "M12 7c5 0 8.5 2.8 8.5 7S17 21 12 21s-8.500-2.800-8.500-7S7 7 12 7zM12 7c0-2 .8-3.500 2.500-4M8.500 11.500 10 14H7zM15.500 11.500 17 14h-3zM7.500 17l2.200-1.200L12 17l2.300-1.200L16.500 17" },
  ravito: { label: "Ravito", color: "#b8125a", path: "M8 3h8l-1 3H9zM9 6h6l2 4v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9zM13 10l-3 4.500h4L11 19" },
  solidaire: { label: "Run solidaire", color: "#c0182f", path: "M12 20.500S3.500 15.500 3.500 9.500A4.500 4.500 0 0 1 12 7.400a4.500 4.500 0 0 1 8.500 2.100c0 6-8.500 11-8.500 11z" },
  special: { label: "Événement spécial", color: "#004aad", path: "m12 3 2.600 5.600 6 .7-4.500 4.100 1.200 6L12 16.400l-5.300 3 1.200-6-4.500-4.100 6-.7z" },
};

export function ThemeIcon({ theme, size = 36 }: { theme: string; size?: number }) {
  const t = THEMES[theme];
  if (!t) return null;
  return (
    <span aria-hidden="true" style={{ display: "inline-grid", placeItems: "center", flex: "none", width: size, height: size, borderRadius: "50%", background: t.color, color: "#fff" }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={t.path} /></svg>
    </span>
  );
}
export const eventName = (r: { theme: string; eventTitle: string }) => r.eventTitle || THEMES[r.theme]?.label || "";
