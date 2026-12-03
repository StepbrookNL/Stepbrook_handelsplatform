import Link from "next/link";
import { getSessionUser } from "@/lib/auth";

export default async function Home() {
  const user = await getSessionUser();
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-8 px-6 text-center">
      <h1 className="text-4xl font-bold tracking-tight">Certificatenhandel</h1>
      <p className="text-lg text-slate-600">
        Handelsplatform voor certificaten van aandelen in de besloten vennootschap.
        Aandeelhouders bieden hun certificaten te koop aan, andere aandeelhouders
        doen boden en de beheerder keurt elke overdracht goed.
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
          <>
            <Link
              href="/login"
              className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
            >
              Inloggen
            </Link>
            <Link
              href="/registreren"
              className="rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Account aanmaken
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
