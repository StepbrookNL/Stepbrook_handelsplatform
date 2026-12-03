"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import type { ActionState } from "@/components/ActionForm";

async function vereisAdmin() {
  const user = await getSessionUser();
  return user?.role === "ADMIN" ? user : null;
}

export async function maakCertificaat(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const number = Number(formData.get("number"));
  const shares = Number(formData.get("shares"));
  const ownerEmail = String(formData.get("ownerEmail") ?? "").trim().toLowerCase();
  if (!Number.isInteger(number) || number <= 0) return { error: "Vul een geldig certificaatnummer in." };
  if (!Number.isInteger(shares) || shares <= 0) return { error: "Vul een geldig aantal aandelen in." };
  const existing = await prisma.certificate.findUnique({ where: { number } });
  if (existing) return { error: `Certificaatnummer ${number} bestaat al.` };
  let ownerId: string | undefined;
  if (ownerEmail) {
    const owner = await prisma.user.findUnique({ where: { email: ownerEmail } });
    if (!owner) return { error: "Geen account gevonden met dit e-mailadres." };
    ownerId = owner.id;
  }
  await prisma.certificate.create({ data: { number, shares, ownerId } });
  revalidatePath("/register");
  revalidatePath("/admin");
  return { success: `Certificaat ${number} is aangemaakt.` };
}

export async function goedkeurOverdracht(formData: FormData): Promise<void> {
  if (!(await vereisAdmin())) return;
  const transferId = String(formData.get("transferId") ?? "");
  await prisma.$transaction(async (tx) => {
    const transfer = await tx.transfer.findUnique({ where: { id: transferId } });
    if (!transfer || transfer.status !== "TER_GOEDKEURING") return;
    const certificate = await tx.certificate.findUnique({
      where: { id: transfer.certificateId },
    });
    if (!certificate || certificate.ownerId !== transfer.fromUserId) return;
    await tx.certificate.update({
      where: { id: transfer.certificateId },
      data: { ownerId: transfer.toUserId },
    });
    await tx.transfer.update({
      where: { id: transferId },
      data: { status: "AFGEROND", decidedAt: new Date() },
    });
  });
  revalidatePath("/admin");
  revalidatePath("/register");
  revalidatePath("/markt");
  revalidatePath("/dashboard");
}

export async function wijsOverdrachtAf(formData: FormData): Promise<void> {
  if (!(await vereisAdmin())) return;
  const transferId = String(formData.get("transferId") ?? "");
  const transfer = await prisma.transfer.findUnique({ where: { id: transferId } });
  if (!transfer || transfer.status !== "TER_GOEDKEURING") return;
  await prisma.$transaction(async (tx) => {
    await tx.transfer.update({
      where: { id: transferId },
      data: { status: "AFGEWEZEN", decidedAt: new Date() },
    });
    if (transfer.listingId) {
      await tx.listing.update({
        where: { id: transfer.listingId },
        data: { status: "OPEN" },
      });
      await tx.bid.updateMany({
        where: { listingId: transfer.listingId, status: "GEACCEPTEERD" },
        data: { status: "OPEN" },
      });
    }
  });
  revalidatePath("/admin");
  revalidatePath("/markt");
  revalidatePath("/dashboard");
}
