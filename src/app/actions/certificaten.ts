"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import type { ActionState } from "@/components/ActionForm";

async function vereisAdmin() {
  return getSessionUser().then((u) => (u?.role === "ADMIN" ? u : null));
}

export async function maakCertificaten(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const van = Number(formData.get("van"));
  const tem = Number(formData.get("tem"));
  const ownerIdRaw = String(formData.get("ownerId") ?? "");
  const ownerId = ownerIdRaw === "" ? null : ownerIdRaw;

  if (!Number.isInteger(van) || !Number.isInteger(tem) || van <= 0 || tem < van) {
    return { error: "Vul een geldige reeks certificaatnummers in (van t/m)." };
  }
  const bestaande = await prisma.certificate.findMany({
    where: { number: { gte: van, lte: tem } },
    select: { number: true },
  });
  if (bestaande.length > 0) {
    return {
      error: `Certificaatnummer(s) ${bestaande
        .map((c) => c.number)
        .sort((a, b) => a - b)
        .join(", ")} bestaan al.`,
    };
  }
  await prisma.certificate.createMany({
    data: Array.from({ length: tem - van + 1 }, (_, i) => ({
      number: van + i,
      ownerId,
    })),
  });
  revalidatePath("/beheer/certificaten");
  revalidatePath("/register");
  return { success: `Certificaten ${van} t/m ${tem} aangemaakt.` };
}

export async function wijsCertificatenToe(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const van = Number(formData.get("van"));
  const tem = Number(formData.get("tem"));
  const ownerId = String(formData.get("ownerId") ?? "");

  if (!Number.isInteger(van) || !Number.isInteger(tem) || van <= 0 || tem < van) {
    return { error: "Vul een geldige reeks certificaatnummers in (van t/m)." };
  }
  if (!ownerId) return { error: "Kies een certificaathouder." };
  const eigenaar = await prisma.user.findUnique({ where: { id: ownerId } });
  if (!eigenaar) return { error: "Certificaathouder niet gevonden." };

  const inReeks = await prisma.certificate.findMany({
    where: { number: { gte: van, lte: tem } },
    select: { number: true },
  });
  if (inReeks.length !== tem - van + 1) {
    const bestaand = new Set(inReeks.map((c) => c.number));
    const ontbrekend: number[] = [];
    for (let n = van; n <= tem; n++) {
      if (!bestaand.has(n)) ontbrekend.push(n);
    }
    return {
      error: `Certificaatnummer(s) ${ontbrekend.join(", ")} bestaan niet in het register.`,
    };
  }
  await prisma.certificate.updateMany({
    where: { number: { gte: van, lte: tem } },
    data: { ownerId },
  });
  revalidatePath("/beheer/certificaten");
  revalidatePath("/register");
  revalidatePath("/dashboard");
  return {
    success: `Certificaten ${van} t/m ${tem} toegewezen aan ${eigenaar.name}.`,
  };
}
