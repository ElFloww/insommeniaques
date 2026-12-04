import type { Metadata } from "next";

export const metadata: Metadata = { title: "Confidentialité · Les Insommeniaques" };

const Todo = ({ children }: { children: string }) => <mark>[À compléter : {children}]</mark>;

export default function Confidentialite() {
  return (
    <main className="wrap page legal">
      <h1 className="h big">Confidentialité</h1>

      <h2>Responsable du traitement</h2>
      <p>L'association Les Insommeniaques. Contact : <a href="mailto:lesinsommeniaques.asso@gmail.com">lesinsommeniaques.asso@gmail.com</a>.</p>

      <h2>Candidature pour devenir bénévole</h2>
      <p>Le formulaire enregistre ton prénom, ton nom, ton e-mail, ton message et, si tu le donnes, ton téléphone. Les responsables du club habilités les lisent, votent et peuvent commenter la candidature. Base légale : ton consentement, que tu peux retirer à tout moment.</p>
      <p>Durée de conservation : <Todo>durée choisie par le club</Todo></p>

      <h2>Membres avec un compte</h2>
      <p>Pour organiser le club : identité, coordonnées, rôle, photo, encadrement des sorties, participation aux courses, messages et réponses aux sondages. Le mot de passe n'est conservé que sous forme chiffrée irréversible (hachage). Base légale : l'intérêt légitime de l'association à organiser son activité.</p>
      <p>Les membres présentés dans la section « L'équipe » y apparaissent avec leur nom, leur fonction et leur photo.</p>
      <p>Durée de conservation : <Todo>durée choisie par le club après le départ d'un membre</Todo></p>

      <h2>Cookies</h2>
      <p>Aucun cookie publicitaire ni de mesure d'audience. Un seul cookie, nécessaire à la connexion des membres à leur espace, valable 14 jours.</p>

      <h2>Services extérieurs</h2>
      <ul>
        <li>Google Fonts (polices), Open-Meteo (météo) et, pour certaines images d'illustration, Pexels : ton navigateur les contacte directement et leur transmet donc ton adresse IP.</li>
        <li>Brevo : envoi des e-mails d'invitation aux membres.</li>
        <li>Instagram, Strava et Google Agenda : seulement si tu cliques sur leurs liens.</li>
      </ul>

      <h2>Sauvegardes</h2>
      <p>La base de données est sauvegardée chaque jour. Une information supprimée du site peut rester dans ces sauvegardes.</p>

      <h2>Tes droits</h2>
      <p>Tu peux demander l'accès à tes données, leur rectification, leur effacement, la limitation ou l'opposition à leur traitement, et leur portabilité. Écris à l'adresse ci-dessus. Si la réponse ne te convient pas, tu peux saisir la <a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener noreferrer">CNIL</a>.</p>
    </main>
  );
}
