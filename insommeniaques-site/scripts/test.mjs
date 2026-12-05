import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, checkPassword, sniff, parisDate, holidayDays, publicHolidays, coverage, webLink, pickRuns, toForm, calendar, pushEndpoint } from "../src/lib/core.mjs";

test("mot de passe", () => {
  const h = hashPassword("essai-de-test");
  assert.ok(checkPassword("essai-de-test", h));
  assert.ok(!checkPassword("autre", h));
  assert.ok(!checkPassword("essai-de-test", null));
});
test("type de fichier", () => {
  assert.equal(sniff(Buffer.from("ffd8ffe000104a4649460001", "hex")), "jpg");
  assert.equal(sniff(Buffer.from("\0\0\0\x18ftypmp42", "latin1")), "mp4");
  assert.equal(sniff(Buffer.from("<script>alert(1)</script>")), null);
});
test("heure d'Amiens, hiver et été", () => {
  assert.equal(parisDate("2026-12-09", "19:00").toISOString(), "2026-12-09T18:00:00.000Z");
  assert.equal(parisDate("2027-06-09", "19:00").toISOString(), "2027-06-09T17:00:00.000Z");
});
test("vacances et jours fériés", () => {
  const d = holidayDays([{ description: "Noël", population: "-", start_date: "2026-12-18T23:00:00+00:00", end_date: "2027-01-03T23:00:00+00:00" }, { description: "Pont", population: "-", start_date: "2027-05-06T22:00:00+00:00", end_date: "2027-05-06T22:00:00+00:00" }, { description: "Profs", population: "Enseignants", start_date: "2027-07-02T22:00:00+00:00", end_date: "2027-08-31T22:00:00+00:00" }]);
  assert.ok(d["2026-12-19"] && d["2027-01-03"] && !d["2026-12-18"] && !d["2027-01-04"] && d["2027-05-07"] && !d["2027-07-10"]);
  const f = publicHolidays(2027);
  assert.equal(f["2027-03-29"], "Lundi de Pâques");
  assert.equal(f["2027-05-06"], "Ascension");
});
test("couverture de l'encadrement : deux par groupe", () => {
  const c = coverage([{ pace: "5'00" }, { pace: "5'00" }, { pace: "7'00" }]);
  assert.deepEqual(c.map((g) => g.missing), [0, 2, 2, 2, 1]);
});
test("liens saisis", () => {
  assert.equal(webLink("exemple.fr/course"), "https://exemple.fr/course");
  assert.equal(webLink("javascript:alert(1)"), null);
  assert.equal(webLink(""), "");
});
test("la sortie reste affichée jusqu'à minuit, heure d'Amiens", () => {
  const r = (iso, cancelled = false, alert = "") => ({ startsAt: new Date(iso), cancelled, alert });
  const runs = [r("2026-12-16T18:00Z", true), r("2026-12-09T18:00Z"), r("2026-12-23T18:00Z", false, "Départ avancé"), r("2027-03-03T18:00Z", true)];
  const soir = pickRuns(runs, new Date("2026-12-09T22:59Z")); // 23:59 à Amiens
  assert.equal(soir.next.startsAt.toISOString(), "2026-12-09T18:00:00.000Z");
  const apres = pickRuns(runs, new Date("2026-12-09T23:00Z")); // 00:00 le 10
  assert.equal(apres.next.startsAt.toISOString(), "2026-12-23T18:00:00.000Z");
  assert.deepEqual(apres.notices.map((x) => x.startsAt.toISOString().slice(0, 10)), ["2026-12-16", "2026-12-23"]);
  assert.equal(pickRuns(runs, new Date("2026-12-16T22:00Z")).notices[0].cancelled, true); // le soir même
  assert.equal(pickRuns([]).next, null);
});
test("corps de l'API vers champs de formulaire", () => {
  const f = toForm({ distance: ["5 km", "10 km"], multiple: true, showOnSite: false, photo: null, options: ["Oui", "Non"], n: 3 });
  assert.deepEqual(f.getAll("distance"), ["5 km", "10 km"]);
  assert.equal(f.get("multiple"), "on");
  assert.ok(!f.has("showOnSite") && !f.has("photo"));
  assert.equal(f.get("options"), "Oui\nNon");
  assert.equal(f.get("n"), "3");
});
test("calendrier iCalendar : échappement, annulation, lignes pliées", () => {
  const run = { id: "a", startsAt: new Date("2026-12-09T18:00:00Z"), place: "Parvis; A\\B", cancelled: true, alert: "", note: "é".repeat(100) + "\nfin", title: "" };
  const ics = calendar([run]);
  assert.ok(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
  const flat = ics.replaceAll("\r\n ", "");
  assert.ok(flat.includes("DTEND:20261209T184500Z"));
  assert.ok(flat.includes("SUMMARY:ANNULÉE · Sortie Les Insommeniaques"));
  assert.ok(flat.includes("LOCATION:Parvis\\; A\\\\B\\, Amiens"));
  assert.ok(flat.includes(`DESCRIPTION:${"é".repeat(100)}\\nfin`));
  assert.ok(calendar([], new Date(), "Mon, agenda").includes("X-WR-CALNAME:Mon\\, agenda"));
});
test("adresse de notification", () => {
  assert.ok(pushEndpoint("https://fcm.googleapis.com/fcm/send/abc"));
  assert.ok(pushEndpoint("https://web.push.apple.com/abc"));
  for (const bad of ["http://fcm.googleapis.com/x", "https://127.0.0.1/x", "https://db:5432/x", "https://fcm.googleapis.com.exemple.fr/x", "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x", "n'importe quoi"])
    assert.equal(pushEndpoint(bad), null, bad);
});
