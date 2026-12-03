import type { User } from "@prisma/client";
import { ROLES } from "@/lib/roles";

export function MemberFields({ u }: { u?: User }) {
  return (
    <>
      {u && <input type="hidden" name="id" value={u.id} />}
      <label>Prénom<input name="firstName" defaultValue={u?.firstName} required maxLength={60} autoComplete="off" /></label>
      <label>Nom<input name="lastName" defaultValue={u?.lastName} required maxLength={60} autoComplete="off" /></label>
      <label>E-mail<input type="email" name="email" defaultValue={u?.email ?? ""} autoComplete="off" /></label>
      <label>Téléphone<input type="tel" name="phone" defaultValue={u?.phone} maxLength={30} autoComplete="off" /></label>
      <label>Rôle <small>ce qu'il ou elle peut faire ici</small><select name="role" defaultValue={u?.role ?? "MEMBRE"}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label>Fonction <small>affichée sur le site</small><input name="title" defaultValue={u?.title} placeholder="Présidence, événementiel…" maxLength={60} /></label>
      <label>Photo <small>facultative</small><input type="file" name="photo" accept="image/*" /></label>
      {u?.photo && <label className="check wide"><input type="checkbox" name="removePhoto" />Retirer la photo</label>}
      <label className="check wide"><input type="checkbox" name="showOnSite" defaultChecked={u?.showOnSite} />Afficher dans « L'équipe » sur le site public (avec son accord)</label>
    </>
  );
}
