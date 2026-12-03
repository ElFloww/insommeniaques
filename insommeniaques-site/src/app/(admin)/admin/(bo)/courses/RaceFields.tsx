import type { Race } from "@prisma/client";
import { distances } from "@/lib/activity";
import { parisDay } from "@/lib/core.mjs";
import { DistancePicker } from "./DistancePicker";

export function RaceFields({ race }: { race?: Race }) {
  const list = distances(race?.distances ?? "");
  return (
    <>
      {race && <input type="hidden" name="id" value={race.id} />}
      <label>Nom de la course<input name="name" defaultValue={race?.name} required maxLength={100} /></label>
      <label>Date<input type="date" name="date" defaultValue={race ? parisDay(race.date) : ""} required /></label>
      <label>Lieu<input name="place" defaultValue={race?.place} required maxLength={100} /></label>
      <label><span>Lien <small>inscription ou infos</small></span><input name="link" defaultValue={race?.link} inputMode="url" placeholder="https://…" maxLength={500} /></label>
      <DistancePicker initial={list} />
      <label className="wide">Description<textarea name="description" rows={3} defaultValue={race?.description} maxLength={1000} /></label>
      <label className="wide"><span>Image <small>facultative</small></span><input type="file" name="photo" accept="image/*" /></label>
      {race?.image && <label className="check wide"><input type="checkbox" name="removePhoto" />Retirer l'image</label>}
    </>
  );
}
