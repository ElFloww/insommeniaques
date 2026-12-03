"use client";
import { useEffect, useRef, useState } from "react";
import { DISTANCES, distances } from "@/lib/activity";

/** Distances proposées en un clic, plus autant de distances personnalisées qu'on veut. */
export function DistancePicker({ initial }: { initial: string[] }) {
  const [chosen, setChosen] = useState(initial);
  const [custom, setCustom] = useState("");
  const ref = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    const form = ref.current?.closest("form");
    const clear = () => { setChosen(initial); setCustom(""); };
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, [initial]);
  const toggle = (d: string) => setChosen((l) => (l.includes(d) ? l.filter((x) => x !== d) : [...l, d]));
  const add = () => { setChosen((l) => [...new Set([...l, ...distances(custom)])]); setCustom(""); };
  const others = chosen.filter((d) => !DISTANCES.includes(d));
  return (
    <fieldset className="wide distances" ref={ref}>
      <legend>Distances</legend>
      <div className="btns">
        {DISTANCES.map((d) => <button type="button" className="chip" key={d} aria-pressed={chosen.includes(d)} onClick={() => toggle(d)}>{d}</button>)}
        {others.map((d) => <button type="button" className="chip" key={d} aria-pressed="true" aria-label={`Retirer ${d}`} onClick={() => toggle(d)}>{d} ✕</button>)}
      </div>
      <div className="distances__add">
        <input value={custom} maxLength={60} placeholder="Autre distance, ex. 8 km marche" aria-label="Autre distance" onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="btn btn--ghost" onClick={add} disabled={!custom.trim()}>Ajouter</button>
      </div>
      {chosen.map((d) => <input type="hidden" name="distance" value={d} key={d} />)}
      {/* une distance tapée sans cliquer sur « Ajouter » est quand même prise en compte */}
      {custom.trim() && <input type="hidden" name="distance" value={custom} />}
    </fieldset>
  );
}
