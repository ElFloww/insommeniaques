import { THEMES, ThemeIcon } from "@/lib/themes";

export function EventFields({ theme = "", title = "" }: { theme?: string; title?: string }) {
  return (
    <fieldset className="themes">
      <legend>Un événement en plus ?</legend>
      <div>
        <label><input type="radio" name="theme" value="" defaultChecked={!theme} /><span>Sortie normale</span></label>
        {Object.entries(THEMES).map(([k, t]) => <label key={k}><input type="radio" name="theme" value={k} defaultChecked={theme === k} /><ThemeIcon theme={k} size={28} /><span>{t.label}</span></label>)}
      </div>
      <label className="themes__title">Nom affiché <small>facultatif, sinon le nom du thème</small><input name="eventTitle" defaultValue={title} maxLength={60} placeholder="Run de Noël, distribution de gels…" /></label>
    </fieldset>
  );
}
