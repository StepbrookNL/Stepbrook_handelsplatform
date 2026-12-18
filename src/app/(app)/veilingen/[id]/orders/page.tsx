import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser, formatEuro } from "@/lib/auth";
import { formatDatum } from "@/lib/format";
import { zijdeLabels, typeLabels, veilingStatusLabels } from "@/lib/status";

export default async function VeilingOrdersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== "ADMIN") {
    redirect(`/veilingen/${id}`);
  }

  const veiling = await prisma.auction.findUnique({
    where: { id },
    include: {
      orders: {
        include: { user: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!veiling) notFound();

  const orders = [...veiling.orders].sort(
    (a, b) =>
      (a.user.holderNumber ?? Number.MAX_SAFE_INTEGER) -
        (b.user.holderNumber ?? Number.MAX_SAFE_INTEGER) ||
      a.createdAt.getTime() - b.createdAt.getTime()
  );
  const totaalVerkoop = orders
    .filter((o) => o.side === "VERKOOP")
    .reduce((totaal, o) => totaal + o.quantity, 0);
  const totaalKoop = orders
    .filter((o) => o.side === "KOOP")
    .reduce((totaal, o) => totaal + o.quantity, 0);
  const status = veilingStatusLabels[veiling.status];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href={`/veilingen/${id}`} className="text-sm text-slate-500 underline">
          ← Terug naar de veiling
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">Ingelegde orders — {veiling.title}</h1>
          <span className={`text-sm font-medium ${status.klasse}`}>{status.label}</span>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Totaal ingelegd: {totaalVerkoop} certificaat{totaalVerkoop === 1 ? "" : "en"} aangeboden
          en {totaalKoop} certificaat{totaalKoop === 1 ? "" : "en"} gevraagd, in {orders.length}{" "}
          order{orders.length === 1 ? "" : "s"}.
        </p>
      </div>

      {orders.length === 0 ? (
        <p className="text-sm text-slate-600">
          Er zijn nog geen orders voor deze veiling ingelegd.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-4 py-3 font-medium">Houdersnr.</th>
                <th className="px-4 py-3 font-medium">Certificaathouder</th>
                <th className="px-4 py-3 font-medium">Soort order</th>
                <th className="px-4 py-3 font-medium">Aantal certificaten</th>
                <th className="px-4 py-3 font-medium">Prijs</th>
                <th className="px-4 py-3 font-medium">Ingelegd op</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3">{order.user.holderNumber ?? "—"}</td>
                  <td className="px-4 py-3">{order.user.name}</td>
                  <td className="px-4 py-3">{zijdeLabels[order.side]}</td>
                  <td className="px-4 py-3">{order.quantity}</td>
                  <td className="px-4 py-3">
                    {order.type === "BESTENS" ? (
                      <span>
                        {typeLabels[order.type]}{" "}
                        <span className="text-slate-500">
                          (tegen de vastgestelde transactieprijs)
                        </span>
                      </span>
                    ) : (
                      <span>
                        {typeLabels[order.type]}: {formatEuro(order.priceCents ?? 0)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {formatDatum(order.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
