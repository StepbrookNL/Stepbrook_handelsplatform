import { redirect } from "next/navigation";
import { maakHouder, wijzigHouder } from "@/app/actions/houders";
import { ActionForm } from "@/components/ActionForm";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const invoerKlasse = "rounded-md border border-slate-300 px-3 py-2 text-sm";

export default async function HoudersBeheerPage() {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== "ADMIN") redirect("/dashboard");

  const houders = await prisma.user.findMany({
    where: { holderNumber: { not: null } },
    include: { certificates: true },
    orderBy: { holderNumber: "asc" },
  });
  const volgendeNummer =
    houders.length > 0 ? Math.max(...houders.map((h) => h.holderNumber ?? 0)) + 1 : 1;

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="text-2xl font-bold">Certificaathouders</h1>
        <p className="mt-2 text-sm text-slate-600">
          Ken certificaathoudersnummers toe. De naam is verplicht; het
          e-mailadres mag leeg blijven. Met een e-mailadres kan de houder
          inloggen.
        </p>
        <div className="mt-4 max-w-md rounded-lg border border-slate-200 bg-white p-4">
          <ActionForm action={maakHouder} submitLabel="Certificaathoudersnummer toekennen">
            <label className="flex flex-col gap-1 text-sm font-medium">
              Certificaathoudersnummer
              <input
                name="holderNumber"
                type="number"
                min={1}
                required
                defaultValue={volgendeNummer}
                className={invoerKlasse}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Naam (verplicht)
              <input name="name" type="text" required className={invoerKlasse} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              E-mailadres (optioneel)
              <input name="email" type="email" className={invoerKlasse} />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Inlogwachtwoord (verplicht bij e-mailadres)
              <input name="password" type="text" minLength={8} className={invoerKlasse} />
            </label>
          </ActionForm>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">Toegekende nummers</h2>
        <div className="mt-4 flex flex-col gap-3">
          {houders.map((houder) => (
            <div key={houder.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-sm">
                <strong>Houdersnr. {houder.holderNumber}</strong> — {houder.name} —{" "}
                {houder.certificates.length} certificaat
                {houder.certificates.length === 1 ? "" : "en"}
                {houder.email ? ` — ${houder.email}` : " — geen e-mailadres"}
              </p>
              <div className="mt-3 max-w-md">
                <ActionForm action={wijzigHouder} submitLabel="Bijwerken" className="flex flex-col gap-2">
                  <input type="hidden" name="id" value={houder.id} />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      name="name"
                      type="text"
                      required
                      defaultValue={houder.name}
                      className={invoerKlasse}
                      aria-label="Naam"
                    />
                    <input
                      name="email"
                      type="email"
                      defaultValue={houder.email ?? ""}
                      placeholder="E-mailadres"
                      className={invoerKlasse}
                      aria-label="E-mailadres"
                    />
                    <input
                      name="password"
                      type="text"
                      placeholder="Nieuw wachtwoord (optioneel)"
                      className={invoerKlasse}
                      aria-label="Nieuw wachtwoord"
                    />
                  </div>
                </ActionForm>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
