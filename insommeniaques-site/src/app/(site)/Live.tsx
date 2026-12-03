"use client";
import { useEffect, useRef, useState } from "react";

export function HeroVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { ref.current?.pause(); setPaused(true); }
  }, []);
  return (
    <>
      <video ref={ref} className="hero__vid" autoPlay muted loop playsInline preload="metadata" poster="/img/groupe.webp" src={src} onPlay={() => setPaused(false)} onPause={() => setPaused(true)} />
      <button className="vidbtn" type="button" aria-label={`${paused ? "Lire" : "Mettre en pause"} la vidéo`} onClick={() => (ref.current?.paused ? ref.current.play() : ref.current?.pause())}>{paused ? "Lecture" : "Pause"}</button>
    </>
  );
}

const LABELS: [number[], string][] = [[[0], "Ciel clair"], [[1, 2], "Éclaircies"], [[3], "Couvert"], [[45, 48], "Brouillard"], [[51, 53, 55, 56, 57], "Bruine"], [[61, 63, 65, 66, 67, 80, 81, 82], "Pluie"], [[71, 73, 75, 77, 85, 86], "Neige"], [[95, 96, 99], "Orage"]];

/** Prévision Open-Meteo à l'heure de la sortie (aucune donnée personnelle envoyée). */
export function Weather({ at }: { at: string }) {
  const [text, setText] = useState("…");
  useEffect(() => {
    const hourKey = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" }).format(new Date(at)).replace(" ", "T").slice(0, 13) + ":00";
    fetch("https://api.open-meteo.com/v1/forecast?latitude=49.8941&longitude=2.2958&hourly=temperature_2m,weather_code,precipitation_probability&timezone=Europe%2FParis&forecast_days=8")
      .then((r) => r.json())
      .then(({ hourly: h }) => {
        const i = h.time.indexOf(hourKey);
        if (i < 0) return setText("Prévision quelques jours avant");
        const label = LABELS.find(([c]) => c.includes(h.weather_code[i]))?.[1] ?? "Variable";
        setText(`${Math.round(h.temperature_2m[i])} °C · ${label} · pluie ${h.precipitation_probability[i] ?? 0} %`);
      })
      .catch(() => setText("Météo indisponible"));
  }, [at]);
  return <>{text}</>;
}
