import Link from "next/link";
import { notFound } from "next/navigation";
import { plaatsOrder, annuleerOrder } from "@/app/actions/orders";
import {
  wijzigVeiling,
  wijzigDeadline,
  startVeiling,
  bepaalTransacties,
  slaVaststellingsdatumOp,
  verwerkTransacties,
} from "@/app/actions/veilingen";
import { ActionForm } from "@/components/ActionForm";
import { prisma } from "@/lib/db";
import { getSessionUser, formatEuro } from "@/lib/auth";
import { formatDatum } from "@/lib/format";
import { veilingStatusLabels, zijdeLabels, typeLabels } from "@/lib/status";

const invoerKlasse = "rounded-md border border-slate-300 px-3 py-2 text-sm";
const knopKlasse =
  "rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50";

function datetimeWaarde(datum: Date | null): string {
  if (!datum) return "";
  const lokale = new Date(datum.getTime() - datum.getTimezoneOffset() * 60000);
  return lokale.toISOString().slice(0, 16);
}

export default async function VeilingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) return null;

  const veiling = await prisma.auction.findUnique({
    where: { id },
    include: { orders: { include: { user: true }, orderBy: { createdAt: "asc" } } },
  });
  if (!veiling) notFound();

  const isAdmin = user.role === "ADMIN";
  const status = veilingStatusLabels[veiling.status];
  const nu = new Date();
  const vensterOpen =
    veiling.status === "GEOPEND" &&
    veiling.startAt !== null &&
    veiling.deadlineAt !== null &&
    nu >= veiling.startAt &&
    nu <= veiling.deadlineAt;

  const mijnOrders = veiling.orders.filter((o) => o.userId === user.id);
  const inBezit = await prisma.certificate.count({ where: { ownerId: user.id } });

  const transacties =
    veiling.status === "AFGELOTEN" || veiling.status === "VERWERKT"
      ? await prisma.transaction.findMany({
          where: { auctionId: id },
          include: { user: true },
        })
      : [];
  const perGebruiker = new Map<
    string,
    { naam: string; houdersnummer: number | null; verkoop: number; koop: number }
  >();
  for (const t of transacties) {
    const groep =
      perGebruiker.get(t.userId) ??
      {
        naam: t.user.name,
        houdersnummer: t.user.holderNumber,
        verkoop: 0,
        koop: 0,
      };
    if (t.side === "VERKOOP") groep.verkoop += t.quantity;
    else groep.koop += t.quantity;
    perGebruiker.set(t.userId, groep);
  }
  const deelnemers = [...perGebruiker.values()].sort(
    (a, b) => (a.houdersnummer ?? Infinity) - (b.houdersnummer ?? Infinity)
  );
  const mijnResultaat = perGebruiker.get(user.id);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/veilingen" className="text-sm text-slate-500 underline">
          ← Alle veilingen
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{veiling.title}</h1>
          <span className={`text-sm font-medium ${status.klasse}`}>{status.label}</span>
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="inline font-medium">Datum 1 (start): </dt>
            <dd className="inline text-slate-600">
              {veiling.startAt ? formatDatum(veiling.startAt) : "nog in te vullen"}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium">Datum 2 (sluiting orders): </dt>
            <dd className="inline text-slate-600">
              {veiling.deadlineAt ? formatDatum(veiling.deadlineAt) : "nog in te vullen"}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium">Datum 3 (transacties vastgesteld): </dt>
            <dd className="inline text-slate-600">
              {veiling.determinedAt ? formatDatum(veiling.determinedAt) : "—"}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium">Datum 4 (definitief bevestigd): </dt>
            <dd className="inline text-slate-600">
              {veiling.settledAt ? formatDatum(veiling.settledAt) : "—"}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium">Minimumprijs: </dt>
            <dd className="inline text-slate-600">
              {veiling.minPriceCents !== null ? formatEuro(veiling.minPriceCents) : "—"}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium">Maximumprijs: </dt>
            <dd className="inline text-slate-600">
              {veiling.maxPriceCents !== null ? formatEuro(veiling.maxPriceCents) : "—"}
            </dd>
          </div>
        </dl>
      </div>

      {isAdmin && veiling.status === "VOORBEREIDING" && (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="font-semibold">Veilinginstellingen (beheerder)</h2>
          <div className="mt-4 max-w-md">
            <ActionForm action={wijzigVeiling} submitLabel="Instellingen opslaan">
              <input type="hidden" name="auctionId" value={veiling.id} />
              <label className="flex flex-col gap-1 text-sm font-medium">
                Datum 1 — start van de veiling
                <input
                  name="startAt"
                  type="datetime-local"
                  required
                  defaultValue={datetimeWaarde(veiling.startAt)}
                  className={invoerKlasse}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Datum 2 — uiterste datum voor orders
                <input
                  name="deadlineAt"
                  type="datetime-local"
                  required
                  defaultValue={datetimeWaarde(veiling.deadlineAt)}
                  className={invoerKlasse}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Minimumprijs per certificaat (€)
                <input
                  name="minPrice"
                  type="text"
                  required
                  defaultValue={veiling.minPriceCents !== null ? (veiling.minPriceCents / 100).toFixed(2).replace(".", ",") : ""}
                  className={invoerKlasse}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Maximumprijs per certificaat (€)
                <input
                  name="maxPrice"
                  type="text"
                  required
                  defaultValue={veiling.maxPriceCents !== null ? (veiling.maxPriceCents / 100).toFixed(2).replace(".", ",") : ""}
                  className={invoerKlasse}
                />
              </label>
            </ActionForm>
          </div>
          <form action={startVeiling} className="mt-4">
            <input type="hidden" name="auctionId" value={veiling.id} />
            <button className={knopKlasse}>Start veiling</button>
          </form>
        </section>
      )}

      {isAdmin && veiling.status === "GEOPEND" && (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h2 className="font-semibold">Beheer van de geopende veiling</h2>
          <p className="mt-2 text-sm">
            <Link
              href={`/veilingen/${veiling.id}/orders`}
              className="font-medium underline"
            >
              Ingelegde orders bekijken
            </Link>{" "}
            <span className="text-slate-600">
              ({veiling.orders.length} order{veiling.orders.length === 1 ? "" : "s"})
            </span>
          </p>
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <p className="text-sm text-slate-600">
                Sluitingsdatum vervroegen (bijv. om te testen of de veiling eerder te sluiten):
              </p>
              <div className="mt-2 max-w-sm">
                <ActionForm action={wijzigDeadline} submitLabel="Sluitingsdatum wijzigen">
                  <input type="hidden" name="auctionId" value={veiling.id} />
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Nieuwe datum 2
                    <input
                      name="deadlineAt"
                      type="datetime-local"
                      required
                      defaultValue={datetimeWaarde(veiling.deadlineAt)}
                      className={invoerKlasse}
                    />
                  </label>
                </ActionForm>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-600">
                Na het verstrijken van datum 2 worden aanbod en vraag gematched:
              </p>
              <div className="mt-2 max-w-sm">
                <ActionForm action={bepaalTransacties} submitLabel="Transacties bepalen">
                  <input type="hidden" name="auctionId" value={veiling.id} />
                </ActionForm>
              </div>
            </div>
          </div>
        </section>
      )}

      {isAdmin && veiling.status === "AFGELOTEN" && (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h2 className="font-semibold">Verwerking (beheerder)</h2>
          {veiling.transactionPriceCents !== null && (
            <p className="mt-2 text-sm">
              Transactieprijs:{" "}
              <strong>{formatEuro(veiling.transactionPriceCents)}</strong> per certificaat
            </p>
          )}
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <p className="text-sm text-slate-600">
                Datum 3 — vul in nadat je de transactielijst hebt ontvangen:
              </p>
              <div className="mt-2 max-w-sm">
                <ActionForm action={slaVaststellingsdatumOp} submitLabel="Datum 3 opslaan">
                  <input type="hidden" name="auctionId" value={veiling.id} />
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Datum en tijd van vaststelling
                    <input
                      name="determinedAt"
                      type="datetime-local"
                      required
                      defaultValue={datetimeWaarde(veiling.determinedAt)}
                      className={invoerKlasse}
                    />
                  </label>
                </ActionForm>
              </div>
            </div>
            {veiling.determinedAt && (
              <div>
                <p className="text-sm text-slate-600">
                  Datum 4 — vul in zodra alle kopers hebben betaald; bij bevestigen worden de
                  transacties verwerkt in het register:
                </p>
                <div className="mt-2 max-w-sm">
                  <ActionForm action={verwerkTransacties} submitLabel="Transacties definitief bevestigen">
                    <input type="hidden" name="auctionId" value={veiling.id} />
                    <label className="flex flex-col gap-1 text-sm font-medium">
                      Datum en tijd van bevestiging
                      <input
                        name="settledAt"
                        type="datetime-local"
                        required
                        defaultValue={datetimeWaarde(veiling.settledAt)}
                        className={invoerKlasse}
                      />
                    </label>
                  </ActionForm>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {(veiling.status === "AFGELOTEN" || veiling.status === "VERWERKT") && (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="font-semibold">
            Transactielijst {veiling.transactionPriceCents !== null && `— ${formatEuro(veiling.transactionPriceCents)} per certificaat`}
          </h2>
          {isAdmin ? (
            deelnemers.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">Geen transacties.</p>
            ) : (
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-600">
                    <th className="py-2 font-medium">Houdersnr.</th>
                    <th className="py-2 font-medium">Naam</th>
                    <th className="py-2 font-medium">Verkoopt</th>
                    <th className="py-2 font-medium">Koopt</th>
                  </tr>
                </thead>
                <tbody>
                  {deelnemers.map((d) => (
                    <tr key={d.naam} className="border-b border-slate-100 last:border-0">
                      <td className="py-2">{d.houdersnummer ?? "—"}</td>
                      <td className="py-2">{d.naam}</td>
                      <td className="py-2">{d.verkoop > 0 ? `${d.verkoop} cert.` : "—"}</td>
                      <td className="py-2">{d.koop > 0 ? `${d.koop} cert.` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : mijnResultaat ? (
            <p className="mt-2 text-sm">
              {mijnResultaat.verkoop > 0 && (
                <span>
                  Je verkoopt {mijnResultaat.verkoop} certificaten
                  {mijnResultaat.koop > 0 ? " en " : " "}
                </span>
              )}
              {mijnResultaat.koop > 0 && <span>je koopt {mijnResultaat.koop} certificaten </span>}
              tegen {formatEuro(veiling.transactionPriceCents ?? 0)} per certificaat.
            </p>
          ) : (
            <p className="mt-2 text-sm text-slate-600">
              Je hebt aan deze veilingtransacties niet deelgenomen.
            </p>
          )}
        </section>
      )}

      {vensterOpen && (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="font-semibold">Orders inleggen</h2>
          <p className="mt-1 text-sm text-slate-600">
            Prijzen mogen tussen de minimumprijs ({formatEuro(veiling.minPriceCents ?? 0)}) en
            de maximumprijs ({formatEuro(veiling.maxPriceCents ?? 0)}) liggen. Je bezit momenteel{" "}
            {inBezit} certifica{inBezit === 1 ? "at" : "aten"}.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-md border border-slate-200 p-4">
              <h3 className="text-sm font-semibold">Verkopen</h3>
              <div className="mt-3">
                <ActionForm action={plaatsOrder} submitLabel="Verkooporder inleggen">
                  <input type="hidden" name="auctionId" value={veiling.id} />
                  <input type="hidden" name="side" value="VERKOOP" />
                  <input type="hidden" name="type" value="PRIJS" />
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Aantal certificaten
                    <input name="quantity" type="number" min={1} required className={invoerKlasse} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Eigen minimumprijs (€)
                    <input name="price" type="text" required placeholder="bijv. 95,00" className={invoerKlasse} />
                  </label>
                </ActionForm>
              </div>
              <div className="mt-4 border-t border-slate-100 pt-4">
                <ActionForm action={plaatsOrder} submitLabel="Bestensorder verkopen">
                  <input type="hidden" name="auctionId" value={veiling.id} />
                  <input type="hidden" name="side" value="VERKOOP" />
                  <input type="hidden" name="type" value="BESTENS" />
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Aantal certificaten
                    <input name="quantity" type="number" min={1} required className={invoerKlasse} />
                  </label>
                </ActionForm>
                <p className="mt-2 text-xs text-slate-500">
                  Verkoopt tegen de transactieprijs die op de veiling wordt vastgesteld.
                </p>
              </div>
            </div>
            <div className="rounded-md border border-slate-200 p-4">
              <h3 className="text-sm font-semibold">Kopen</h3>
              <div className="mt-3">
                <ActionForm action={plaatsOrder} submitLabel="Kooporder inleggen">
                  <input type="hidden" name="auctionId" value={veiling.id} />
                  <input type="hidden" name="side" value="KOOP" />
                  <input type="hidden" name="type" value="PRIJS" />
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Aantal certificaten
                    <input name="quantity" type="number" min={1} required className={invoerKlasse} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Maximumprijs (€)
                    <input name="price" type="text" required placeholder="bijv. 100,00" className={invoerKlasse} />
                  </label>
                </ActionForm>
              </div>
              <div className="mt-4 border-t border-slate-100 pt-4">
                <ActionForm action={plaatsOrder} submitLabel="Bestensorder kopen">
                  <input type="hidden" name="auctionId" value={veiling.id} />
                  <input type="hidden" name="side" value="KOOP" />
                  <input type="hidden" name="type" value="BESTENS" />
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Aantal certificaten
                    <input name="quantity" type="number" min={1} required className={invoerKlasse} />
                  </label>
                </ActionForm>
                <p className="mt-2 text-xs text-slate-500">
                  Koopt tegen de transactieprijs die op de veiling wordt vastgesteld.
                </p>
              </div>
            </div>
          </div>
          {mijnOrders.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold">Mijn ingelegde orders</h3>
              <ul className="mt-2 flex flex-col gap-2">
                {mijnOrders.map((order) => (
                  <li
                    key={order.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-slate-200 p-3 text-sm"
                  >
                    <span>
                      {zijdeLabels[order.side]}, {typeLabels[order.type]}: {order.quantity}
                      {order.priceCents !== null ? ` @ ${formatEuro(order.priceCents)}` : ""}
                    </span>
                    <form action={annuleerOrder}>
                      <input type="hidden" name="orderId" value={order.id} />
                      <button className="rounded-md border border-slate-300 px-3 py-1.5 text-xs hover:bg-slate-100">
                        Intrekken
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {veiling.status === "GEOPEND" && !vensterOpen && (
        <section className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
          {veiling.startAt && nu < veiling.startAt
            ? `De veiling opent op ${formatDatum(veiling.startAt)}.`
            : `De biedingsronde is gesloten${veiling.deadlineAt ? ` op ${formatDatum(veiling.deadlineAt)}` : ""}.`}
        </section>
      )}
    </div>
  );
}
