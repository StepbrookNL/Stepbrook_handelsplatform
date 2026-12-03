import Link from "next/link";
import { prisma } from "@/lib/db";

export default async function RegisterPage() {
  const certificaten = await prisma.certificate.findMany({
    include: {
      owner: true,
      listings: { where: { status: "OPEN" } },
    },
    orderBy: { number: "asc" },
  });
  const totaalAandelen = certificaten.reduce((sum, cert) => sum + cert.shares, 0);

  return (
    <div>
      <h1 className="text-2xl font-bold">Certificaatregister</h1>
      <p className="mt-2 text-sm text-slate-600">
        {certificaten.length} certificaten met samen {totaalAandelen} aandelen.
      </p>
      <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-600">
              <th className="px-4 py-3 font-medium">Nummer</th>
              <th className="px-4 py-3 font-medium">Aandelen</th>
              <th className="px-4 py-3 font-medium">Eigenaar</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {certificaten.map((cert) => (
              <tr key={cert.id} className="border-b border-slate-100 last:border-0">
                <td className="px-4 py-3">
                  <Link href={`/certificaten/${cert.id}`} className="underline">
                    {cert.number}
                  </Link>
                </td>
                <td className="px-4 py-3">{cert.shares}</td>
                <td className="px-4 py-3">{cert.owner ? cert.owner.name : "Nog niet uitgegeven"}</td>
                <td className="px-4 py-3">
                  {cert.listings.length > 0 ? (
                    <span className="text-green-700">Te koop</span>
                  ) : (
                    <span className="text-slate-500">In portefeuille</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
