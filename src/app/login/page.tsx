import { redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import { ActionForm } from "@/components/ActionForm";
import { getSessionUser } from "@/lib/auth";

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/dashboard");
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="mb-2 text-2xl font-bold">Inloggen</h1>
      <p className="mb-6 text-sm text-slate-600">
        Certificaathouders ontvangen hun inloggegevens van de beheerder.
      </p>
      <ActionForm action={login} submitLabel="Inloggen">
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
          Wachtwoord
          <input
            name="password"
            type="password"
            required
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
      </ActionForm>
    </main>
  );
}
