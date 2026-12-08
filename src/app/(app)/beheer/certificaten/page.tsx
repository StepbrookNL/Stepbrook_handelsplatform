import { redirect } from "next/navigation";
import { maakCertificaten, wijsCertificatenToe } from "@/app/actions/certificaten";
import { ActionForm } from "@/components/ActionForm";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const invoerKlasse = "rounded-md border border-slate-300 px-3 py-2 text-sm";

export default async function CertificatenBeheerPage() {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== "ADMIN") redirect("/dashboard");

  const [houders, certificaten] = await Promise.all([
    prisma.user.findMany({ orderBy: { holderNumber: "asc" } }),
    prisma.certificate.findMany({
      include: { owner: true },
      orderBy: { number: "asc" },
    }),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="text-2xl font-bold">Certificaten</h1>
        <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="font-semibold">Certificaten uitgeven</h2>
            <p className="mt-1 text-xs text-slate-500">
              Maakt alle nummers in de reeks aan (elk certificaatnummer is uniek).
            </p>
            <div className="mt-3">
              <ActionForm action={maakCertificaten} submitLabel="Uitgeven">
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Van nummer
                    <input name="van" type="number" min={1} required className={invoerKlasse} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    T/m nummer
                    <input name="tem" type="number" min={1} required className={invoerKlasse} />
                  </label>
                </div>
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Eerste eigenaar (optioneel)
                  <select name="ownerId" className={invoerKlasse} defaultValue="">
                    <option value="">— geen —</option>
                    {houders.map((houder) => (
                      <option key={houder.id} value={houder.id}>
                        {houder.name}
                        {houder.holderNumber !== null ? ` (houdersnr. ${houder.holderNumber})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
              </ActionForm>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="font-semibold">Eigenaar vastleggen per nummer of reeks</h2>
            <div className="mt-3">
              <ActionForm action={wijsCertificatenToe} submitLabel="Toewijzen">
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    Van nummer
                    <input name="van" type="number" min={1} required className={invoerKlasse} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium">
                    T/m nummer
                    <input name="tem" type="number" min={1} required className={invoerKlasse} />
                  </label>
                </div>
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Certificaathouder
                  <select name="ownerId" required className={invoerKlasse}>
                    {houders.map((houder) => (
                      <option key={houder.id} value={houder.id}>
                        {houder.name}
                        {houder.holderNumber !== null ? ` (houdersnr. ${houder.holderNumber})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
              </ActionForm>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">Register</h2>
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-4 py-3 font-medium">Certificaatnummer</th>
                <th className="px-4 py-3 font-medium">Eigenaar</th>
              </tr>
            </thead>
            <tbody>
              {certificaten.map((certificaat) => (
                <tr key={certificaat.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3 font-mono">{certificaat.number}</td>
                  <td className="px-4 py-3">
                    {certificaat.owner ? certificaat.owner.name : "Nog niet toegewezen"}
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
