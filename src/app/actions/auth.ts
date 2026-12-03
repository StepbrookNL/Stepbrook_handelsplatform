"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import type { ActionState } from "@/components/ActionForm";

export async function registreer(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!name || !email || !password) return { error: "Vul alle velden in." };
  if (!email.includes("@")) return { error: "Vul een geldig e-mailadres in." };
  if (password.length < 8) return { error: "Het wachtwoord moet minimaal 8 tekens bevatten." };
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "Er bestaat al een account met dit e-mailadres." };
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { name, email, passwordHash } });
  await createSession(user.id);
  redirect("/dashboard");
}

export async function login(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Vul alle velden in." };
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Onjuist e-mailadres of wachtwoord." };
  }
  await createSession(user.id);
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/login");
}
