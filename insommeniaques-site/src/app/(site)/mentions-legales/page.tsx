import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mentions légales · Les Insommeniaques" };

const Todo = ({ children }: { children: string }) => <mark>[À compléter : {children}]</mark>;

export default function MentionsLegales() {
  return (
    <main className="wrap page legal">
      <h1 className="h big">Mentions légales</h1>

      <h2>Éditeur du site</h2>
      <p>Les Insommeniaques, association loi 1901.</p>
      <ul>
        <li>Siège social : <Todo>adresse du siège</Todo></li>
        <li>Numéro RNA : <Todo>numéro W…</Todo></li>
        <li>Directeur ou directrice de la publication : <Todo>nom, en principe la présidence de l'association</Todo></li>
        <li>Contact : <a href="mailto:lesinsommeniaques.asso@gmail.com">lesinsommeniaques.asso@gmail.com</a></li>
      </ul>

      <h2>Hébergement</h2>
      <p><Todo>nom, adresse et téléphone de l'hébergeur</Todo></p>

      <h2>Propriété intellectuelle</h2>
      <p>Les textes, le logo, les photos et les vidéos de ce site ne peuvent pas être réutilisés sans l'accord de l'association ou de leurs auteurs.</p>

      <h2>Photos des sorties</h2>
      <p>Tu apparais sur une photo ou une vidéo et tu veux qu'elle soit retirée ? Écris-nous à l'adresse ci-dessus.</p>

      <h2>Données personnelles</h2>
      <p>Voir la page <a href="/confidentialite">Confidentialité</a>.</p>
    </main>
  );
}
