import Link from "next/link";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { getSessionUser } from "@/lib/auth";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/veilingen", label: "Veilingen" },
    { href: "/veilingregels", label: "Veilingregels" },
    ...(user.role === "ADMIN" ? [{ href: "/register", label: "Register" }] : []),
    ...(user.role === "ADMIN" ? [{ href: "/beheer", label: "Beheer" }] : []),
  ];
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="font-semibold">
              Certificatenhandel
            </Link>
            <nav className="flex gap-4 text-sm">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-slate-600 hover:text-slate-900"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600">
              {user.name}
              {user.holderNumber !== null ? ` (houdersnr. ${user.holderNumber})` : ""}
              {user.role === "ADMIN" ? " — beheerder" : ""}
            </span>
            <form action={logout}>
              <button className="text-slate-500 underline hover:text-slate-900">
                Uitloggen
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
