import Link from "next/link";
import { getSessionUser } from "@/lib/auth";

export default async function Home() {
  const user = await getSessionUser();
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-8 px-6 text-center">
      <h1 className="text-4xl font-bold tracking-tight">Certificatenhandel</h1>
      <p className="text-lg text-slate-600">
        Handelsplatform voor certificaten van de besloten vennootschap. De
        beheerder organiseert veilingen waarin certificaathouders certificaten
        aanbieden en kopen tegen een door het veilingproces bepaalde
        evenwichtsprijs.
      </p>
      <div className="flex gap-4">
        {user ? (
          <Link
            href="/dashboard"
            className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
          >
            Naar mijn dashboard
          </Link>
        ) : (
          <Link
            href="/login"
            className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
          >
            Inloggen
          </Link>
        )}
      </div>
    </main>
  );
}
