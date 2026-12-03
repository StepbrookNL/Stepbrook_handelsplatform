import Link from "next/link";
import { notFound } from "next/navigation";
import { accepteerBod, wijsBodAf } from "@/app/actions/bids";
import { prisma } from "@/lib/db";
import { getSessionUser, formatEuro } from "@/lib/auth";
import { formatDatum } from "@/lib/format";

export default async function CertificaatPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) return null;

  const cert = await prisma.certificate.findUnique({
    where: { id },
    include: {
      owner: true,
      listings: {
        orderBy: { createdAt: "desc" },
        include: {
          seller: true,
          bids: { include: { buyer: true }, orderBy: { amountCents: "desc" } },
        },
      },
      transfers: {
        include: { from: true, to: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!cert) notFound();

  const openListing = cert.listings.find((l) => l.status === "OPEN");

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/register" className="text-sm text-slate-500 underline">
          ← Terug naar het register
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Certificaat {cert.number}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {cert.shares} aandelen — in bezit van {cert.owner ? cert.owner.name : "niemand"}
        </p>
      </div>

      {openListing && (
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="font-semibold">Huidige aanbieding</h2>
          <p className="mt-1 text-sm text-slate-600">
            Te koop door {openListing.seller.name} voor {formatEuro(openListing.priceCents)} sinds{" "}
            {formatDatum(openListing.createdAt)}
          </p>
          <div className="mt-4">
            <h3 className="text-sm font-medium">Boden</h3>
            {openListing.bids.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">Nog geen boden uitgebracht.</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {openListing.bids.map((bid) => (
                  <li
                    key={bid.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 p-3 text-sm"
                  >
                    <span>
                      {formatEuro(bid.amountCents)} — {bid.buyer.name},{" "}
                      {formatDatum(bid.createdAt)}
                    </span>
                    {openListing.sellerId === user.id && (
                      <div className="flex gap-2">
                        <form action={accepteerBod}>
                          <input type="hidden" name="bidId" value={bid.id} />
                          <button className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700">
                            Accepteren
                          </button>
                        </form>
                        <form action={wijsBodAf}>
                          <input type="hidden" name="bidId" value={bid.id} />
                          <button className="rounded-md border border-slate-300 px-3 py-1.5 text-xs hover:bg-slate-100">
                            Afwijzen
                          </button>
                        </form>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-xl font-bold">Overdrachtsgeschiedenis</h2>
        {cert.transfers.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">Dit certificaat is nog niet overgedragen.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {cert.transfers.map((transfer) => (
              <li key={transfer.id} className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
                {formatDatum(transfer.createdAt)} — van {transfer.from.name} naar{" "}
                {transfer.to.name} voor {formatEuro(transfer.priceCents)} (
                {transfer.status === "AFGEROND"
                  ? "afgerond"
                  : transfer.status === "AFGEWEZEN"
                    ? "afgewezen"
                    : "ter goedkeuring"}
                )
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
