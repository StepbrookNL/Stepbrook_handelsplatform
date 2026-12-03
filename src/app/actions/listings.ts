"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { parseEuroToCents } from "@/lib/format";
import type { ActionState } from "@/components/ActionForm";

export async function maakAanbieding(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Je moet ingelogd zijn." };
  const certificateId = String(formData.get("certificateId") ?? "");
  const priceCents = parseEuroToCents(String(formData.get("price") ?? ""));
  if (priceCents === null) return { error: "Vul een geldige vraagprijs in euro's in." };
  const certificate = await prisma.certificate.findUnique({
    where: { id: certificateId },
    include: { listings: { where: { status: "OPEN" } } },
  });
  if (!certificate || certificate.ownerId !== user.id) {
    return { error: "Certificaat niet gevonden of niet in jouw bezit." };
  }
  if (certificate.listings.length > 0) {
    return { error: "Dit certificaat staat al te koop." };
  }
  await prisma.listing.create({
    data: { certificateId, sellerId: user.id, priceCents },
  });
  revalidatePath("/markt");
  revalidatePath("/dashboard");
  revalidatePath("/register");
  return { success: "Het certificaat staat nu te koop in de markt." };
}

export async function annuleerAanbieding(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const listingId = String(formData.get("listingId") ?? "");
  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing || listing.sellerId !== user.id || listing.status !== "OPEN") return;
  await prisma.$transaction([
    prisma.listing.update({ where: { id: listingId }, data: { status: "GEANNULEERD" } }),
    prisma.bid.updateMany({
      where: { listingId, status: "OPEN" },
      data: { status: "INGETROKKEN" },
    }),
  ]);
  revalidatePath("/markt");
  revalidatePath("/dashboard");
}
