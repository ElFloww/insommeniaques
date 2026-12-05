"use client";
import { useRef } from "react";

const LINKS = [["/#allures", "Allures"], ["/#agenda", "Agenda"], ["/#courses", "Courses"], ["/#equipement", "Équipement"], ["/#equipe", "L'équipe"], ["/#faq", "Questions"], ["/#merch", "Merch"]];

export function Header() {
  const menu = useRef<HTMLDialogElement>(null);
  const close = () => menu.current?.close();
  const logo = <a className="top__logo" href="/#top" aria-label="Les Insommeniaques, accueil" onClick={close}><img src="/img/logo.png" alt="" width={40} height={40} /></a>;
  return (
    <>
      <header className="top">
        {logo}
        <ul className="top__links">{[LINKS[0], LINKS[1], LINKS[2], LINKS[4]].map(([h, t]) => <li key={h}><a href={h}>{t}</a></li>)}<li className="top__vol"><a href="/admin">Espace bénévole</a></li></ul>
        <a className="top__cta" href="/rejoindre">Rejoindre les bénévoles <span aria-hidden="true">→</span></a>
        <button className="burger" type="button" aria-label="Ouvrir le menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}><span /><span /><span /><span /></button>
      </header>
      <dialog className="menu" ref={menu} aria-label="Menu">
        <div className="menu__bar">{logo}<button className="menu__close" type="button" aria-label="Fermer le menu" onClick={close}>×</button></div>
        <nav aria-label="Navigation principale">{LINKS.map(([h, t]) => <a key={h} href={h} onClick={close}>{t}</a>)}</nav>
        <div className="menu__foot">
          <a className="btn" href="/rejoindre" onClick={close}>Rejoindre les bénévoles</a>
          <a href="/admin">Espace bénévole</a>
          <a href="https://www.instagram.com/les.insommeniaques/" rel="noopener">Instagram</a>
          <a href="https://www.strava.com/clubs/1923732" rel="noopener">Strava</a>
        </div>
      </dialog>
    </>
  );
}
