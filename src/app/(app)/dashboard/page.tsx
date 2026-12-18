import Link from "next/link";
import { annuleerOrder } from "@/app/actions/orders";
import { prisma } from "@/lib/db";
import { getSessionUser, formatEuro } from "@/lib/auth";
import { formatCertificaatNummers } from "@/lib/format";
import { zijdeLabels, typeLabels } from "@/lib/status";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  const [certificaten, orders, transacties] = await Promise.all([
    prisma.certificate.findMany({
      where: { ownerId: user.id },
      orderBy: { number: "asc" },
    }),
    prisma.order.findMany({
      where: { userId: user.id, auction: { status: { in: ["GEOPEND", "AFGELOTEN"] } } },
      include: { auction: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.transaction.findMany({
      where: { userId: user.id, auction: { status: "VERWERKT" } },
      include: { auction: true },
    }),
  ]);

  const perVeiling = new Map<string, { verkoop: number; koop: number; prijs: number; titel: string }>();
  for (const t of transacties) {
    const groep = perVeiling.get(t.auctionId) ?? {
      verkoop: 0,
      koop: 0,
      prijs: t.priceCents,
      titel: t.auction.title,
    };
    if (t.side === "VERKOOP") groep.verkoop += t.quantity;
    else groep.koop += t.quantity;
    perVeiling.set(t.auctionId, groep);
  }

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="text-2xl font-bold">Mijn certificaten</h1>
        {certificaten.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Je hebt momenteel geen certificaten in je bezit.
          </p>
        ) : (
          <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-600">
              Totaal {certificaten.length} certificaten:
            </p>
            <p className="mt-2 font-mono text-sm">
              {formatCertificaatNummers(certificaten.map((c) => c.number))}
            </p>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Mijn orders in lopende veilingen</h2>
        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Je hebt geen orders ingelegd. Bekijk de{" "}
            <Link href="/veilingen" className="underline">
              veilingen
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm"
              >
                <span>
                  <Link href={`/veilingen/${order.auctionId}`} className="font-medium underline">
                    {order.auction.title}
                  </Link>{" "}
                  — {zijdeLabels[order.side]}, {typeLabels[order.type]}: {order.quantity}
                  {order.priceCents !== null
                    ? ` @ ${formatEuro(order.priceCents)}`
                    : " (tegen de vastgestelde transactieprijs)"}
                </span>
                {order.auction.status === "GEOPEND" && (
                  <form action={annuleerOrder}>
                    <input type="hidden" name="orderId" value={order.id} />
                    <button className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100">
                      Intrekken
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Mijn afgehandelde veilingen</h2>
        {perVeiling.size === 0 ? (
          <p className="mt-3 text-sm text-slate-600">Nog geen verwerkte veilingtransacties.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {[...perVeiling.entries()].map(([veilingId, g]) => (
              <li key={veilingId} className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
                <Link href={`/veilingen/${veilingId}`} className="font-medium underline">
                  {g.titel}
                </Link>
                :{" "}
                {g.verkoop > 0 && `verkocht ${g.verkoop} certificaten`}
                {g.verkoop > 0 && g.koop > 0 && ", "}
                {g.koop > 0 && `gekocht ${g.koop} certificaten`}{" "}
                tegen {formatEuro(g.prijs)} per certificaat
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
