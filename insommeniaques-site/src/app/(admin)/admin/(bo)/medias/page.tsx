import { requireUser } from "@/lib/auth";
import { siteMedia, SLOTS, type Slot } from "@/lib/media";
import { ActionForm } from "../../ActionForm";
import { addMedia, editMedia } from "../../actions";
import { PageHead } from "../../ui";

const GROUPS: [string, Slot[]][] = [
  ["Ouverture et club", ["hero", "club"]],
  ["Les allures", ["allure-500", "allure-530", "allure-600", "allure-630", "allure-700"]],
  ["L'équipement", ["kit-shoe", "kit-lamp", "kit-vest", "kit-bottle"]],
];

export default async function MediaPage() {
  await requireUser("medias");
  const media = await siteMedia();
  return (
    <>
      <PageHead title="Images et vidéo" sub="Chaque case correspond à un emplacement précis du site." />
      {GROUPS.map(([title, slots]) => (
        <section key={title} style={{ marginBottom: 28 }}>
          <h2>{title}</h2>
          <ul className="grid">
            {slots.map((slot) => {
              const { label, video, fallback } = SLOTS[slot], url = media.url(slot);
              return (
                <li className="tile" key={slot}>
                  <b>{label}</b>
                  {video ? <video className="thumb" src={url} controls muted preload="metadata" /> : <img className="thumb" src={url} alt="" loading="lazy" />}
                  <span className={`tag${url === fallback ? " tag--grey" : " tag--ok"}`} style={{ justifySelf: "start" }}>{url === fallback ? "Fichier d'origine" : "Fichier du club"}</span>
                  <ActionForm action={addMedia} className="stack" reset>
                    <input type="hidden" name="slot" value={slot} />
                    <input type="file" name="files" accept={video ? "video/mp4" : "image/*"} aria-label={video ? "Nouvelle vidéo MP4, 50 Mo maximum" : `Nouvelle photo : ${label}`} required />
                    {video && <span className="muted">MP4, 50 Mo maximum</span>}
                    <button className="btn btn--small">Remplacer</button>
                  </ActionForm>
                  {url !== fallback && (
                    <ActionForm action={editMedia} className="stack" confirm="Revenir au fichier d'origine ? Le fichier envoyé sera supprimé.">
                      <input type="hidden" name="slot" value={slot} />
                      <button className="btn btn--ghost btn--small" name="intent" value="reset">Revenir à l'origine</button>
                    </ActionForm>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
