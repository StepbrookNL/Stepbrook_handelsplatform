import Link from "next/link";
import { annuleerAanbieding } from "@/app/actions/listings";
import { trekBodIn } from "@/app/actions/bids";
import { maakAanbieding } from "@/app/actions/listings";
import { ActionForm } from "@/components/ActionForm";
import { prisma } from "@/lib/db";
import { getSessionUser, formatEuro } from "@/lib/auth";
import { formatDatum } from "@/lib/format";

const bidStatusLabels: Record<string, string> = {
  AFGEWEEZEN: "Afgewezen",
  INGETROKKEN: "Ingetrokken",
};

const statusLabels: Record<string, string> = {
  TER_GOEDKEURING: "Ter goedkeuring van de beheerder",
  AFGEROND: "Afgerond",
  AFGEWEZEN: "Afgewezen",
};

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const [certificaten, mijnBiedingen, transfers] = await Promise.all([
    prisma.certificate.findMany({
      where: { ownerId: user.id },
      include: { listings: { where: { status: "OPEN" } } },
      orderBy: { number: "asc" },
    }),
    prisma.bid.findMany({
      where: { buyerId: user.id },
      include: { listing: { include: { certificate: true, seller: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.transfer.findMany({
      where: { OR: [{ fromUserId: user.id }, { toUserId: user.id }] },
      include: { certificate: true, from: true, to: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="text-2xl font-bold">Mijn certificaten</h1>
        {certificaten.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Je hebt nog geen certificaten in je bezit.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {certificaten.map((cert) => (
              <li key={cert.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Link href={`/certificaten/${cert.id}`} className="font-medium underline">
                      Certificaat {cert.number}
                    </Link>
                    <p className="text-sm text-slate-600">{cert.shares} aandelen</p>
                  </div>
                  {cert.listings.length > 0 ? (
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-slate-600">
                        Te koop voor {formatEuro(cert.listings[0].priceCents)}
                      </span>
                      <form action={annuleerAanbieding}>
                        <input type="hidden" name="listingId" value={cert.listings[0].id} />
                        <button className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100">
                          Aanbieding intrekken
                        </button>
                      </form>
                    </div>
                  ) : (
                    <ActionForm action={maakAanbieding} submitLabel="Te koop aanbieden" className="flex items-end gap-3">
                      <input type="hidden" name="certificateId" value={cert.id} />
                      <label className="flex flex-col gap-1 text-sm font-medium">
                        Vraagprijs (€)
                        <input
                          name="price"
                          type="text"
                          required
                          placeholder="bijv. 1.250,00"
                          className="w-40 rounded-md border border-slate-300 px-3 py-2 text-sm"
                        />
                      </label>
                    </ActionForm>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Mijn biedingen</h2>
        {mijnBiedingen.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Je hebt nog geen boden uitgebracht. Bekijk de{" "}
            <Link href="/markt" className="underline">
              markt
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {mijnBiedingen.map((bid) => (
              <li
                key={bid.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm"
              >
                <div>
                  <Link href={`/certificaten/${bid.listing.certificate.id}`} className="font-medium underline">
                    Certificaat {bid.listing.certificate.number}
                  </Link>
                  <span className="text-slate-600">
                    {" "}
                    — bod {formatEuro(bid.amountCents)} op aanbieding van{" "}
                    {bid.listing.seller.name} ({formatDatum(bid.createdAt)})
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={
                      bid.status === "GEACCEPTEERD"
                        ? "text-green-700"
                        : bid.status === "OPEN"
                          ? "text-slate-700"
                          : "text-slate-500"
                    }
                  >
                    {bid.status === "OPEN"
                      ? "In behandeling"
                      : bid.status === "GEACCEPTEERD"
                        ? "Geaccepteerd"
                        : bidStatusLabels[bid.status]}
                  </span>
                  {bid.status === "OPEN" && (
                    <form action={trekBodIn}>
                      <input type="hidden" name="bidId" value={bid.id} />
                      <button className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100">
                        Bod intrekken
                      </button>
                    </form>
                  )}
                  {bid.status === "GEACCEPTEERD" && (
                    <span className="text-xs text-slate-500">
                      Overdracht wacht op goedkeuring
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Overdrachten</h2>
        {transfers.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">Nog geen overdrachten.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {transfers.map((transfer) => (
              <li key={transfer.id} className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Certificaat {transfer.certificate.number}: van {transfer.from.name} naar{" "}
                    {transfer.to.name} voor {formatEuro(transfer.priceCents)} —{" "}
                    {formatDatum(transfer.createdAt)}
                  </span>
                  <span
                    className={
                      transfer.status === "AFGEROND" ? "text-green-700" : "text-slate-500"
                    }
                  >
                    {statusLabels[transfer.status]}
                  </span>
                </div>
                {transfer.status === "TER_GOEDKEURING" && transfer.toUserId === user.id && (
                  <p className="mt-2 text-xs text-slate-500">
                    Zodra de beheerder deze overdracht goedkeurt, wordt het certificaat op jouw
                    naam gesteld.
                  </p>
                )}

              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
