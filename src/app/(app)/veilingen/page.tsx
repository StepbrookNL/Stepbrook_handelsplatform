import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSessionUser, formatEuro } from "@/lib/auth";
import { formatDatum } from "@/lib/format";
import { veilingStatusLabels } from "@/lib/status";

export default async function VeilingenPage() {
  const user = await getSessionUser();
  if (!user) return null;
  const veilingen = await prisma.auction.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Veilingen</h1>
        {user.role === "ADMIN" && (
          <Link
            href="/veilingen/nieuw"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Nieuwe veiling
          </Link>
        )}
      </div>
      {veilingen.length === 0 ? (
        <p className="mt-6 text-sm text-slate-600">
          Er zijn nog geen veilingen georganiseerd.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-4 py-3 font-medium">Veiling</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Start</th>
                <th className="px-4 py-3 font-medium">Sluiting</th>
                <th className="px-4 py-3 font-medium">Transactieprijs</th>
              </tr>
            </thead>
            <tbody>
              {veilingen.map((veiling) => {
                const status = veilingStatusLabels[veiling.status];
                return (
                  <tr key={veiling.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-4 py-3">
                      <Link href={`/veilingen/${veiling.id}`} className="underline">
                        {veiling.title}
                      </Link>
                    </td>
                    <td className={`px-4 py-3 ${status.klasse}`}>{status.label}</td>
                    <td className="px-4 py-3">
                      {veiling.startAt ? formatDatum(veiling.startAt) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {veiling.deadlineAt ? formatDatum(veiling.deadlineAt) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {veiling.transactionPriceCents !== null
                        ? formatEuro(veiling.transactionPriceCents)
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
