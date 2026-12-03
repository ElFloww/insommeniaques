"use client";
import { useRef, useState } from "react";

const FIRST = 9; // une grande photo et huit petites : la grille tombe juste

export function Gallery({ photos }: { photos: { id: string; url: string; alt: string }[] }) {
  const [all, setAll] = useState(false);
  const [at, setAt] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);
  const step = (n: number) => setAt((i) => (i + n + photos.length) % photos.length);
  const photo = photos[at] ?? photos[0];
  return (
    <>
      <ul className="spotted__grid">
        {(all ? photos : photos.slice(0, FIRST)).map((p, i) => (
          <li key={p.id}><button type="button" aria-label={`Agrandir : ${p.alt}`} onClick={() => { setAt(i); viewer.current?.showModal(); }}><img src={p.url} alt={p.alt} loading="lazy" /></button></li>
        ))}
      </ul>
      {!all && photos.length > FIRST && <div className="spotted__more"><button type="button" className="btn btn--line" onClick={() => setAll(true)}>Voir les {photos.length} photos</button></div>}
      <dialog className="viewer" ref={viewer} aria-label="Photo en grand" onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
        <button type="button" className="viewer__close" aria-label="Fermer" onClick={() => viewer.current?.close()}>×</button>
        {photo && <img src={photo.url} alt={photo.alt} />}
        <div><button type="button" aria-label="Photo précédente" onClick={() => step(-1)}>←</button><button type="button" aria-label="Photo suivante" onClick={() => step(1)}>→</button></div>
      </dialog>
    </>
  );
}
