import Link from "next/link";
import { redirect } from "next/navigation";
import { registreer } from "@/app/actions/auth";
import { ActionForm } from "@/components/ActionForm";
import { getSessionUser } from "@/lib/auth";

export default async function RegistrerenPage() {
  if (await getSessionUser()) redirect("/dashboard");
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="mb-6 text-2xl font-bold">Account aanmaken</h1>
      <ActionForm action={registreer} submitLabel="Registreren">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Naam
          <input
            name="name"
            type="text"
            required
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          E-mailadres
          <input
            name="email"
            type="email"
            required
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Wachtwoord (min. 8 tekens)
          <input
            name="password"
            type="password"
            required
            minLength={8}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
      </ActionForm>
      <p className="mt-6 text-sm text-slate-600">
        Al een account?{" "}
        <Link href="/login" className="font-medium text-slate-900 underline">
          Log in
        </Link>
      </p>
    </main>
  );
}
