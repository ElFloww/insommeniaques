"use client";
import { useEffect, useRef, useState } from "react";

type Days = Record<string, string>;
const pad = (n: number) => String(n).padStart(2, "0");

/** Une case par jour : on coche les dates des sorties, vacances et jours fériés sous les yeux. */
export function Calendar({ today, holidays, publics, runs }: { today: string; holidays: Days; publics: Days; runs: Days }) {
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const form = root.current?.closest("form"), clear = () => setPicked([]);
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  const [y, m] = today.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + offset, 1));
  const year = first.getUTCFullYear(), month = first.getUTCMonth();
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const blanks = (first.getUTCDay() + 6) % 7;
  const days = Array.from({ length: count }, (_, i) => `${year}-${pad(month + 1)}-${pad(i + 1)}`);
  const title = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(first);
  const periods = [...new Set(days.map((d) => holidays[d]).filter(Boolean))];
  const toggle = (d: string) => setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d].sort()));
  const wednesdays = (skip: boolean) => setPicked((p) => [...new Set([...p, ...days.filter((d) => d >= today && new Date(`${d}T12:00:00Z`).getUTCDay() === 3 && !runs[d] && !(skip && holidays[d]))])].sort());
  const short = (d: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));

  return (
    <div className="cal" ref={root}>
      <div className="cal__head">
        <button type="button" className="btn btn--ghost btn--small" aria-label="Mois précédent" disabled={offset === 0} onClick={() => setOffset(offset - 1)}>←</button>
        <b aria-live="polite">{title}</b>
        <button type="button" className="btn btn--ghost btn--small" aria-label="Mois suivant" disabled={offset >= 13} onClick={() => setOffset(offset + 1)}>→</button>
      </div>
      <div className="cal__grid">
        {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => <span className="cal__dow" key={d}>{d}</span>)}
        {Array.from({ length: blanks }, (_, i) => <span key={i} />)}
        {days.map((d) => {
          const label = [runs[d] && (runs[d] === "Pas de run" ? "pas de run annoncé" : `sortie déjà déclarée à ${runs[d]}`), publics[d], holidays[d]].filter(Boolean).join(", ");
          return (
            <button type="button" key={d} disabled={d < today} aria-pressed={picked.includes(d)} aria-label={`${short(d)}${label ? `, ${label}` : ""}`} title={label || undefined}
              className={["cal__day", holidays[d] && "is-holiday", publics[d] && "is-public", runs[d] && "has-run", runs[d] === "Pas de run" && "is-off", d === today && "is-today"].filter(Boolean).join(" ")} onClick={() => toggle(d)}>
              <b>{Number(d.slice(8))}</b>
              {runs[d] && <small>{runs[d]}</small>}
              {publics[d] && <small>Férié</small>}
            </button>
          );
        })}
      </div>
      <ul className="cal__legend">
        <li><i className="is-holiday" />Vacances scolaires{periods.length > 0 && ` : ${periods.join(", ")}`}</li>
        <li><i className="is-public" />Jour férié</li>
        <li><i className="has-run" />Sortie déjà déclarée</li>
      </ul>
      <div className="cal__quick">
        <button type="button" className="btn btn--ghost btn--small" onClick={() => wednesdays(false)}>Tous les mercredis du mois</button>
        <button type="button" className="btn btn--ghost btn--small" onClick={() => wednesdays(true)}>Mercredis hors vacances</button>
        {picked.length > 0 && <button type="button" className="btn btn--ghost btn--small" onClick={() => setPicked([])}>Tout décocher</button>}
      </div>
      <p className="cal__picked" aria-live="polite">{picked.length ? `${picked.length} jour(s) choisi(s) : ${picked.map(short).join(", ")}` : "Aucun jour choisi."}{picked.some((d) => holidays[d]) && " Attention, certains tombent pendant les vacances."}</p>
      {picked.map((d) => <input type="hidden" name="dates" value={d} key={d} />)}
    </div>
  );
}
