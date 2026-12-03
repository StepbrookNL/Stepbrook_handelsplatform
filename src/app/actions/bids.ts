"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { parseEuroToCents } from "@/lib/format";
import type { ActionState } from "@/components/ActionForm";

export async function plaatsBod(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Je moet ingelogd zijn." };
  const listingId = String(formData.get("listingId") ?? "");
  const amountCents = parseEuroToCents(String(formData.get("amount") ?? ""));
  if (amountCents === null) return { error: "Vul een geldig bodbedrag in euro's in." };
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    include: { bids: { where: { status: "OPEN" }, orderBy: { amountCents: "desc" } } },
  });
  if (!listing || listing.status !== "OPEN") return { error: "Deze aanbieding is niet langer open." };
  if (listing.sellerId === user.id) return { error: "Je kunt niet op je eigen aanbieding bieden." };
  const hoogste = listing.bids[0];
  if (hoogste && amountCents <= hoogste.amountCents) {
    return { error: "Je bod moet hoger zijn dan het huidige hoogste bod." };
  }
  if (amountCents > listing.priceCents * 2) {
    return { error: "Je bod is meer dan het dubbele van de vraagprijs." };
  }
  await prisma.bid.create({
    data: { listingId, buyerId: user.id, amountCents },
  });
  revalidatePath("/markt");
  revalidatePath(`/certificaten/${listing.certificateId}`);
  return { success: "Je bod is geplaatst." };
}

export async function trekBodIn(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const bidId = String(formData.get("bidId") ?? "");
  const bid = await prisma.bid.findUnique({ where: { id: bidId } });
  if (!bid || bid.buyerId !== user.id || bid.status !== "OPEN") return;
  await prisma.bid.update({ where: { id: bidId }, data: { status: "INGETROKKEN" } });
  revalidatePath("/markt");
  revalidatePath("/dashboard");
}

export async function wijsBodAf(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const bidId = String(formData.get("bidId") ?? "");
  const bid = await prisma.bid.findUnique({ where: { id: bidId }, include: { listing: true } });
  if (!bid || bid.listing.sellerId !== user.id || bid.status !== "OPEN") return;
  await prisma.bid.update({ where: { id: bidId }, data: { status: "AFGEWEEZEN" } });
  revalidatePath("/markt");
  revalidatePath("/dashboard");
}

export async function accepteerBod(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const bidId = String(formData.get("bidId") ?? "");
  await prisma.$transaction(async (tx) => {
    const bid = await tx.bid.findUnique({
      where: { id: bidId },
      include: { listing: true },
    });
    if (!bid || bid.status !== "OPEN") return;
    if (bid.listing.sellerId !== user.id || bid.listing.status !== "OPEN") return;
    await tx.bid.update({ where: { id: bidId }, data: { status: "GEACCEPTEERD" } });
    await tx.bid.updateMany({
      where: { listingId: bid.listingId, id: { not: bidId }, status: "OPEN" },
      data: { status: "AFGEWEEZEN" },
    });
    await tx.listing.update({
      where: { id: bid.listingId },
      data: { status: "IN_ACCORD" },
    });
    await tx.transfer.create({
      data: {
        certificateId: bid.listing.certificateId,
        fromUserId: bid.listing.sellerId,
        toUserId: bid.buyerId,
        listingId: bid.listingId,
        priceCents: bid.amountCents,
        status: "TER_GOEDKEURING",
      },
    });
  });
  revalidatePath("/markt");
  revalidatePath("/dashboard");
  revalidatePath("/admin");
}
