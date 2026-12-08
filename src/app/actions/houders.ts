"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import type { ActionState } from "@/components/ActionForm";

function vereisAdmin() {
  return getSessionUser().then((u) => (u?.role === "ADMIN" ? u : null));
}

export async function maakHouder(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const holderNumber = Number(formData.get("holderNumber"));
  const name = String(formData.get("name") ?? "").trim();
  const emailRaw = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const email = emailRaw === "" ? null : emailRaw;

  if (!Number.isInteger(holderNumber) || holderNumber <= 0) {
    return { error: "Vul een geldig certificaathoudersnummer in." };
  }
  if (!name) return { error: "De naam is verplicht." };
  if (email && !password) {
    return {
      error:
        "Vul een inlogwachtwoord in (min. 8 tekens) of laat het e-mailadres leeg.",
    };
  }
  if (email && password.length < 8) {
    return { error: "Het wachtwoord moet minimaal 8 tekens bevatten." };
  }

  const bestaandNummer = await prisma.user.findUnique({
    where: { holderNumber },
  });
  if (bestaandNummer) {
    return { error: `Certificaathoudersnummer ${holderNumber} is al in gebruik.` };
  }
  if (email) {
    const bestaandeEmail = await prisma.user.findUnique({ where: { email } });
    if (bestaandeEmail) {
      return { error: "Er bestaat al een account met dit e-mailadres." };
    }
  }

  const gegenereerdWachtwoord =
    email && !password ? randomBytes(6).toString("base64url") : password;
  await prisma.user.create({
    data: {
      name,
      email,
      holderNumber,
      passwordHash: await bcrypt.hash(gegenereerdWachtwoord, 10),
    },
  });
  revalidatePath("/beheer/houders");
  revalidatePath("/register");
  return {
    success: `Certificaathoudersnummer ${holderNumber} toegekend aan ${name}.` + (email ? ` Inlogwachtwoord: ${gegenereerdWachtwoord}` : ""),
  };
}

export async function wijzigHouder(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const emailRaw = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const email = emailRaw === "" ? null : emailRaw;

  if (!name) return { error: "De naam is verplicht." };
  const bestaande = await prisma.user.findUnique({ where: { id } });
  if (!bestaande) return { error: "Certificaathouder niet gevonden." };
  if (email) {
    const zelfdeEmail = await prisma.user.findUnique({ where: { email } });
    if (zelfdeEmail && zelfdeEmail.id !== id) {
      return { error: "Er bestaat al een account met dit e-mailadres." };
    }
  }

  const data: { name: string; email: string | null; passwordHash?: string } = {
    name,
    email,
  };
  if (password) {
    if (password.length < 8) {
      return { error: "Het wachtwoord moet minimaal 8 tekens bevatten." };
    }
    if (!email) return { error: "Een wachtwoord kan alleen bij een e-mailadres." };
    data.passwordHash = await bcrypt.hash(password, 10);
  }
  await prisma.user.update({ where: { id }, data });
  revalidatePath("/beheer/houders");
  revalidatePath("/register");
  return { success: "Certificaathouder bijgewerkt." };
}
