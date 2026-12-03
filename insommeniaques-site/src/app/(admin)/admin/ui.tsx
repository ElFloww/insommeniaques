export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return <div className="pagehead"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children}</div>;
}
export function Avatar({ u, big }: { u: { firstName: string; lastName: string; photo: string | null }; big?: boolean }) {
  const cls = `avatar${big ? " avatar--big" : ""}`;
  return u.photo ? <img className={cls} src={u.photo} alt="" /> : <span className={cls} aria-hidden="true">{u.firstName[0]}{u.lastName[0]}</span>;
}
