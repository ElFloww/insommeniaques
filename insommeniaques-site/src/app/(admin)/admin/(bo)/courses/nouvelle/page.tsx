import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { ActionForm } from "../../../ActionForm";
import { saveRace } from "../../../activity-actions";
import { PageHead } from "../../../ui";
import { RaceFields } from "../RaceFields";

export default async function NewRace() {
  await requireUser("courses");
  return (
    <>
      <p><Link href="/admin/courses">← Toutes les courses</Link></p>
      <PageHead title="Ajouter une course" sub="Elle apparaît sur le site dès qu'elle est enregistrée." />
      <section className="card">
        <ActionForm action={saveRace} className="fields">
          <input type="hidden" name="then" value="voir" />
          <RaceFields />
          <div className="wide actions"><Link className="btn btn--ghost" href="/admin/courses">Annuler</Link><button className="btn">Ajouter la course</button></div>
        </ActionForm>
      </section>
    </>
  );
}
