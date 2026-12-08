"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { parseEuroToCents } from "@/lib/format";
import type { ActionState } from "@/components/ActionForm";

export async function plaatsOrder(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Je moet ingelogd zijn." };
  const auctionId = String(formData.get("auctionId") ?? "");
  const sideRaw = String(formData.get("side") ?? "");
  const side = sideRaw === "VERKOOP" ? "VERKOOP" : sideRaw === "KOOP" ? "KOOP" : null;
  if (!side) return { error: "Onbekende orderzijde." };
  const isBestens = String(formData.get("type") ?? "") === "BESTENS";
  const quantity = Number(formData.get("quantity"));
  const priceCents = isBestens ? null : parseEuroToCents(String(formData.get("price") ?? ""));

  const veiling = await prisma.auction.findUnique({ where: { id: auctionId } });
  if (!veiling) return { error: "Veiling niet gevonden." };
  if (veiling.status !== "GEOPEND") return { error: "De veiling is niet geopend." };
  const nu = new Date();
  if (!veiling.startAt || !veiling.deadlineAt || nu < veiling.startAt || nu > veiling.deadlineAt) {
    return {
      error: "Orders kunnen alleen tussen de start van de veiling en de sluitingsdatum worden ingelegd.",
    };
  }
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { error: "Vul een geldig aantal certificaten in." };
  }
  if (!isBestens && priceCents === null) {
    return { error: "Vul een geldige prijs in euro's in." };
  }
  if (veiling.minPriceCents === null || veiling.maxPriceCents === null) {
    return { error: "De veilingprijzen zijn niet ingesteld." };
  }
  if (!isBestens && priceCents !== null) {
    if (priceCents > veiling.maxPriceCents) {
      return { error: "De prijs mag niet hoger zijn dan de maximumprijs van de veiling." };
    }
    if (priceCents < veiling.minPriceCents) {
      return { error: "De prijs mag niet lager zijn dan de minimumprijs van de veiling." };
    }
  }

  if (side === "VERKOOP") {
    const inBezit = await prisma.certificate.count({ where: { ownerId: user.id } });
    const bestaandAanbod = await prisma.order.aggregate({
      where: { auctionId, userId: user.id, side: "VERKOOP" },
      _sum: { quantity: true },
    });
    const totaal = (bestaandAanbod._sum.quantity ?? 0) + quantity;
    if (totaal > inBezit) {
      return {
        error: `Je biedt in totaal ${totaal} certificaten aan, maar je bezit er ${inBezit}.`,
      };
    }
  }

  await prisma.order.create({
    data: {
      auctionId,
      userId: user.id,
      side,
      type: isBestens ? "BESTENS" : "PRIJS",
      priceCents,
      quantity,
    },
  });
  revalidatePath(`/veilingen/${auctionId}`);
  revalidatePath("/dashboard");
  return {
    success: isBestens
      ? "Je bestensorder is ingelegd."
      : "Je order is ingelegd.",
  };
}

export async function annuleerOrder(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;
  const orderId = String(formData.get("orderId") ?? "");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.userId !== user.id) return;
  const veiling = await prisma.auction.findUnique({ where: { id: order.auctionId } });
  if (!veiling || veiling.status !== "GEOPEND") return;
  const nu = new Date();
  if (!veiling.deadlineAt || nu > veiling.deadlineAt) return;
  await prisma.order.delete({ where: { id: orderId } });
  revalidatePath(`/veilingen/${order.auctionId}`);
  revalidatePath("/dashboard");
}
