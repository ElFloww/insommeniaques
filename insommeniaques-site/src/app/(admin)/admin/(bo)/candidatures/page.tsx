import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { day } from "@/lib/format";
import { STATUS, tally } from "@/lib/votes";
import { Avatar, PageHead } from "../../ui";

export default async function Applications({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const me = await requireUser("candidatures");
  const asked = (await searchParams).statut ?? "";
  const status = (Object.hasOwn(STATUS, asked) ? asked : "EN_ATTENTE") as keyof typeof STATUS;
  const all = await db.application.findMany({ include: { votes: true }, orderBy: { createdAt: "desc" } });
  const list = all.filter((a) => a.status === status);
  return (
    <>
      <PageHead title="Candidatures" sub="Les demandes pour rejoindre les bénévoles." />
      <nav className="tabs" aria-label="Filtrer par statut">
        {Object.entries(STATUS).map(([k, v]) => <Link key={k} href={`/admin/candidatures?statut=${k}`} aria-current={k === status ? "page" : undefined}>{v} ({all.filter((a) => a.status === k).length})</Link>)}
      </nav>
      <section className="card">
        {!list.length && <p className="muted">Aucune candidature dans cette liste.</p>}
        <ul className="list">
          {list.map((a) => (
            <li key={a.id}>
              <Link className="rowlink" href={`/admin/candidatures/${a.id}`}>
                <span className="who"><Avatar u={{ ...a, photo: null }} /><span><b>{a.firstName} {a.lastName}</b><br /><span className="muted">{day(a.createdAt)} · {tally(a.votes)}</span></span></span>
                {status === "EN_ATTENTE" && !a.votes.some((v) => v.userId === me.id) && <span className="tag tag--wait">À voter</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
