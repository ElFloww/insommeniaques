import { requireUser } from "@/lib/auth";
import { siteMedia } from "@/lib/media";
import { ActionForm } from "../../ActionForm";
import { addMedia, editMedia } from "../../actions";
import { PageHead } from "../../ui";

export default async function GalleryAdmin() {
  await requireUser("medias");
  const { parvis } = await siteMedia();
  return (
    <>
      <PageHead title="Galerie du parvis" sub={`${parvis.length} photo(s). La première s'affiche en grand, les 9 premières sont visibles d'emblée.`} />
      <section className="card">
        <h2>Ajouter des photos</h2>
        <ActionForm action={addMedia} reset>
          <input type="hidden" name="slot" value="parvis" />
          <label>Autant de photos que tu veux, de n'importe quelle taille : elles sont réduites automatiquement<input type="file" name="files" accept="image/*" multiple required /></label>
          <button className="btn">Ajouter</button>
        </ActionForm>
        <p className="muted" style={{ marginTop: 12, marginBottom: 0 }}>N'ajoute que des photos de personnes qui sont d'accord.</p>
      </section>
      <ul className="grid">
        {parvis.map((m, i) => (
          <li className="tile" key={m.id}>
            <img className="thumb" src={m.url} alt={m.alt} loading="lazy" />
            {i === 0 && <span className="tag">En grand sur le site</span>}
            <div className="btns">
              {i > 0 && <ActionForm action={editMedia}><input type="hidden" name="id" value={m.id} /><button className="btn btn--ghost btn--small" name="intent" value="top">Mettre en premier</button></ActionForm>}
              <ActionForm action={editMedia} confirm="Supprimer définitivement cette photo ?"><input type="hidden" name="id" value={m.id} /><button className="btn btn--danger btn--small" name="intent" value="delete">Supprimer</button></ActionForm>
            </div>
            <details>
              <summary>Description</summary>
              <ActionForm action={editMedia} className="stack">
                <input type="hidden" name="id" value={m.id} />
                <input name="alt" defaultValue={m.alt} maxLength={200} aria-label="Description de la photo" />
                <button className="btn btn--ghost btn--small" name="intent" value="save">Enregistrer</button>
              </ActionForm>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
