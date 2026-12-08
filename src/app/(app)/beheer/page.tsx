import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export default async function BeheerPage() {
  const user = await getSessionUser();
  if (!user) return null;
  if (user.role !== "ADMIN") redirect("/dashboard");

  const taken = [
    {
      href: "/beheer/houders",
      titel: "Certificaathouders",
      omschrijving:
        "Certificaathoudersnummers toekennen met naam en (optioneel) e-mailadres.",
    },
    {
      href: "/beheer/certificaten",
      titel: "Certificaten",
      omschrijving:
        "Certificaten uitgeven per nummer of reeks en de eigenaar per nummer of reeks vastleggen.",
    },
    {
      href: "/veilingen",
      titel: "Veilingen",
      omschrijving:
        "Veilingen organiseren: data, minimumprijs, maximumprijs en het volledige veilingproces.",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold">Beheer</h1>
      <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {taken.map((taak) => (
          <li key={taak.href} className="rounded-lg border border-slate-200 bg-white p-4">
            <Link href={taak.href} className="font-medium underline">
              {taak.titel}
            </Link>
            <p className="mt-2 text-sm text-slate-600">{taak.omschrijving}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
