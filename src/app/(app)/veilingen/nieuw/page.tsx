import { redirect } from "next/navigation";
import { maakVeiling } from "@/app/actions/veilingen";
import { ActionForm } from "@/components/ActionForm";
import { getSessionUser } from "@/lib/auth";

const invoerKlasse = "rounded-md border border-slate-300 px-3 py-2 text-sm";

export default async function NieuweVeilingPage() {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== "ADMIN") redirect("/veilingen");

  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-bold">Nieuwe veiling organiseren</h1>
      <p className="mt-2 text-sm text-slate-600">
        Vul datum 1 (start van de veiling), datum 2 (uiterste datum voor het
        inleggen van orders) en de minimale en maximale prijs in. Daarna start
        je de veiling vanaf de veilingpagina.
      </p>
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
        <ActionForm action={maakVeiling} submitLabel="Veiling aanmaken">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Naam
            <input name="title" type="text" required className={invoerKlasse} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Datum 1 — start van de veiling
            <input name="startAt" type="datetime-local" required className={invoerKlasse} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Datum 2 — uiterste datum voor orders
            <input name="deadlineAt" type="datetime-local" required className={invoerKlasse} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Minimumprijs per certificaat (€)
            <input name="minPrice" type="text" required placeholder="bijv. 90,00" className={invoerKlasse} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Maximumprijs per certificaat (€)
            <input name="maxPrice" type="text" required placeholder="bijv. 110,00" className={invoerKlasse} />
          </label>
        </ActionForm>
      </div>
    </div>
  );
}
