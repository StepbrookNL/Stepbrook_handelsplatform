import { redirect } from "next/navigation";
import { goedkeurOverdracht, wijsOverdrachtAf, maakCertificaat } from "@/app/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { prisma } from "@/lib/db";
import { getSessionUser, formatEuro } from "@/lib/auth";
import { formatDatum } from "@/lib/format";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== "ADMIN") redirect("/dashboard");

  const [inBehandeling, afgerond, gebruikers] = await Promise.all([
    prisma.transfer.findMany({
      where: { status: "TER_GOEDKEURING" },
      include: { certificate: true, from: true, to: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.transfer.findMany({
      where: { status: { not: "TER_GOEDKEURING" } },
      include: { certificate: true, from: true, to: true },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.user.findMany({ orderBy: { createdAt: "asc" } }),
  ]);

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="text-2xl font-bold">Overdrachten ter goedkeuring</h1>
        {inBehandeling.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">Er zijn geen overdrachten in behandeling.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {inBehandeling.map((transfer) => (
              <li
                key={transfer.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm"
              >
                <span>
                  Certificaat {transfer.certificate.number}: van {transfer.from.name} naar{" "}
                  {transfer.to.name} voor {formatEuro(transfer.priceCents)} (
                  {formatDatum(transfer.createdAt)})
                </span>
                <div className="flex gap-2">
                  <form action={goedkeurOverdracht}>
                    <input type="hidden" name="transferId" value={transfer.id} />
                    <button className="rounded-md bg-green-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-600">
                      Goedkeuren
                    </button>
                  </form>
                  <form action={wijsOverdrachtAf}>
                    <input type="hidden" name="transferId" value={transfer.id} />
                    <button className="rounded-md border border-slate-300 px-3 py-1.5 text-xs hover:bg-slate-100">
                      Afwijzen
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold">Certificaat uitgeven</h2>
        <div className="mt-4 max-w-sm rounded-lg border border-slate-200 bg-white p-4">
          <ActionForm action={maakCertificaat} submitLabel="Uitgeven">
            <label className="flex flex-col gap-1 text-sm font-medium">
              Certificaatnummer
              <input
                name="number"
                type="number"
                min={1}
                required
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Aantal aandelen
              <input
                name="shares"
                type="number"
                min={1}
                required
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              E-mail eerste eigenaar (optioneel)
              <input
                name="ownerEmail"
                type="email"
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
          </ActionForm>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">Gebruikers</h2>
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-600">
                <th className="px-4 py-3 font-medium">Naam</th>
                <th className="px-4 py-3 font-medium">E-mailadres</th>
                <th className="px-4 py-3 font-medium">Rol</th>
              </tr>
            </thead>
            <tbody>
              {gebruikers.map((gebruiker) => (
                <tr key={gebruiker.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3">{gebruiker.name}</td>
                  <td className="px-4 py-3">{gebruiker.email}</td>
                  <td className="px-4 py-3">
                    {gebruiker.role === "ADMIN" ? "Beheerder" : "Aandeelhouder"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {afgerond.length > 0 && (
        <section>
          <h2 className="text-xl font-bold">Behandelde overdrachten</h2>
          <ul className="mt-4 flex flex-col gap-2">
            {afgerond.map((transfer) => (
              <li key={transfer.id} className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
                Certificaat {transfer.certificate.number}: van {transfer.from.name} naar{" "}
                {transfer.to.name} voor {formatEuro(transfer.priceCents)} —{" "}
                {transfer.status === "AFGEROND" ? "goedgekeurd" : "afgewezen"} op{" "}
                {transfer.decidedAt ? formatDatum(transfer.decidedAt) : "onbekend"}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
