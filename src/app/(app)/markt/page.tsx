import Link from "next/link";
import { plaatsBod } from "@/app/actions/bids";
import { ActionForm } from "@/components/ActionForm";
import { prisma } from "@/lib/db";
import { getSessionUser, formatEuro } from "@/lib/auth";
import { formatDatum } from "@/lib/format";

export default async function MarktPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const listings = await prisma.listing.findMany({
    where: { status: "OPEN" },
    include: {
      certificate: true,
      seller: true,
      bids: { where: { status: "OPEN" }, orderBy: { amountCents: "desc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold">Markt</h1>
      <p className="mt-2 text-sm text-slate-600">
        Certificaten die momenteel te koop worden aangeboden.
      </p>
      {listings.length === 0 ? (
        <p className="mt-6 text-sm text-slate-600">Er zijn momenteel geen certificaten te koop.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {listings.map((listing) => {
            const hoogsteBod = listing.bids[0];
            return (
              <li key={listing.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <Link
                      href={`/certificaten/${listing.certificate.id}`}
                      className="font-medium underline"
                    >
                      Certificaat {listing.certificate.number}
                    </Link>
                    <p className="text-sm text-slate-600">
                      {listing.certificate.shares} aandelen — aangeboden door{" "}
                      {listing.seller.name} sinds {formatDatum(listing.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatEuro(listing.priceCents)}</p>
                    <p className="text-xs text-slate-500">Vraagprijs</p>
                  </div>
                </div>
                <div className="mt-3 text-sm text-slate-600">
                  {hoogsteBod
                    ? `Hoogste bod: ${formatEuro(hoogsteBod.amountCents)}`
                    : "Nog geen boden uitgebracht."}
                </div>
                {listing.sellerId !== user.id && (
                  <div className="mt-3 max-w-xs">
                    <ActionForm action={plaatsBod} submitLabel="Bod uitbrengen" className="flex items-end gap-3">
                      <input type="hidden" name="listingId" value={listing.id} />
                      <label className="flex flex-col gap-1 text-sm font-medium">
                        Jouw bod (€)
                        <input
                          name="amount"
                          type="text"
                          required
                          placeholder={hoogsteBod ? `min. hoger dan ${formatEuro(hoogsteBod.amountCents)}` : "bijv. 1.200,00"}
                          className="w-40 rounded-md border border-slate-300 px-3 py-2 text-sm"
                        />
                      </label>
                    </ActionForm>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
