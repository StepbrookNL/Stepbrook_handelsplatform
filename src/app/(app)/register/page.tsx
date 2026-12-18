import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatCertificaatNummers } from "@/lib/format";

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }
  const gebruikers = await prisma.user.findMany({
    where: { holderNumber: { not: null } },
    include: { certificates: { orderBy: { number: "asc" } } },
    orderBy: { holderNumber: "asc" },
  });
  const certificaten = await prisma.certificate.findMany({
    include: { owner: true },
    orderBy: { number: "asc" },
  });

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="text-2xl font-bold">Overzicht van de certificaathouders</h1>
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-4 py-3 font-medium">Certificaathoudersnummer</th>
                <th className="px-4 py-3 font-medium">Naam</th>
                <th className="px-4 py-3 font-medium">Aantal certificaten</th>
                <th className="px-4 py-3 font-medium">Certificaatnummers</th>
              </tr>
            </thead>
            <tbody>
              {gebruikers.map((gebruiker) => (
                <tr key={gebruiker.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3">{gebruiker.holderNumber}</td>
                  <td className="px-4 py-3">{gebruiker.name}</td>
                  <td className="px-4 py-3">{gebruiker.certificates.length}</td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {gebruiker.certificates.length > 0
                      ? formatCertificaatNummers(gebruiker.certificates.map((c) => c.number))
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">Certificaatregister</h2>
        <p className="mt-2 text-sm text-slate-600">
          {certificaten.length} certificaten, elk met een uniek certificaatnummer.
        </p>
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-4 py-3 font-medium">Certificaatnummer</th>
                <th className="px-4 py-3 font-medium">Eigenaar</th>
                <th className="px-4 py-3 font-medium">Houdersnummer</th>
              </tr>
            </thead>
            <tbody>
              {certificaten.map((certificaat) => (
                <tr key={certificaat.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-mono">{certificaat.number}</td>
                  <td className="px-4 py-3">
                    {certificaat.owner ? certificaat.owner.name : "Nog niet toegewezen"}
                  </td>
                  <td className="px-4 py-3">
                    {certificaat.owner?.holderNumber ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
