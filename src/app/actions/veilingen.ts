"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { parseEuroToCents } from "@/lib/format";
import { matchVeiling, type VeilingOrder } from "@/lib/veiling";
import type { ActionState } from "@/components/ActionForm";

async function vereisAdmin() {
  return getSessionUser().then((u) => (u?.role === "ADMIN" ? u : null));
}

function leesDatum(formData: FormData, naam: string): Date | null {
  const ruw = String(formData.get(naam) ?? "").trim();
  if (!ruw) return null;
  const datum = new Date(ruw);
  return Number.isNaN(datum.getTime()) ? null : datum;
}

async function valideerBasis(
  startAt: Date | null,
  deadlineAt: Date | null,
  minPriceCents: number | null,
  maxPriceCents: number | null
): Promise<string | null> {
  if (!startAt || !deadlineAt) return "Vul beide data in.";
  if (deadlineAt <= startAt) {
    return "De sluitingsdatum moet na de startdatum liggen.";
  }
  if (minPriceCents === null || maxPriceCents === null) {
    return "Vul de minimumprijs en de maximumprijs in.";
  }
  if (maxPriceCents <= minPriceCents) {
    return "De maximumprijs moet hoger zijn dan de minimumprijs.";
  }
  return null;
}

export async function maakVeiling(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const title = String(formData.get("title") ?? "").trim();
  const startAt = leesDatum(formData, "startAt");
  const deadlineAt = leesDatum(formData, "deadlineAt");
  const minPriceCents = parseEuroToCents(String(formData.get("minPrice") ?? ""));
  const maxPriceCents = parseEuroToCents(String(formData.get("maxPrice") ?? ""));

  if (!title) return { error: "Vul een naam voor de veiling in." };
  const fout = await valideerBasis(startAt, deadlineAt, minPriceCents, maxPriceCents);
  if (fout) return { error: fout };

  const veiling = await prisma.auction.create({
    data: {
      title,
      startAt,
      deadlineAt,
      minPriceCents,
      maxPriceCents,
    },
  });
  revalidatePath("/veilingen");
  redirect(`/veilingen/${veiling.id}`);
}

export async function wijzigVeiling(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const id = String(formData.get("auctionId") ?? "");
  const veiling = await prisma.auction.findUnique({ where: { id } });
  if (!veiling || veiling.status !== "VOORBEREIDING") {
    return { error: "De veiling kan alleen in voorbereiding worden gewijzigd." };
  }
  const startAt = leesDatum(formData, "startAt");
  const deadlineAt = leesDatum(formData, "deadlineAt");
  const minPriceCents = parseEuroToCents(String(formData.get("minPrice") ?? ""));
  const maxPriceCents = parseEuroToCents(String(formData.get("maxPrice") ?? ""));
  const fout = await valideerBasis(startAt, deadlineAt, minPriceCents, maxPriceCents);
  if (fout) return { error: fout };

  await prisma.auction.update({
    where: { id },
    data: { startAt, deadlineAt, minPriceCents, maxPriceCents },
  });
  revalidatePath(`/veilingen/${id}`);
  revalidatePath("/veilingen");
  return { success: "De veilinginstellingen zijn opgeslagen." };
}

export async function wijzigDeadline(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const id = String(formData.get("auctionId") ?? "");
  const veiling = await prisma.auction.findUnique({ where: { id } });
  if (!veiling || veiling.status !== "GEOPEND" || !veiling.startAt) {
    return { error: "De sluitingsdatum kan alleen bij een geopende veiling worden gewijzigd." };
  }
  const deadlineAt = leesDatum(formData, "deadlineAt");
  if (!deadlineAt) return { error: "Vul de nieuwe sluitingsdatum in." };
  if (deadlineAt <= veiling.startAt) {
    return { error: "De sluitingsdatum moet na de startdatum liggen." };
  }
  await prisma.auction.update({ where: { id }, data: { deadlineAt } });
  revalidatePath(`/veilingen/${id}`);
  revalidatePath("/veilingen");
  return { success: "De sluitingsdatum is gewijzigd." };
}

export async function startVeiling(formData: FormData): Promise<void> {
  if (!(await vereisAdmin())) return;
  const id = String(formData.get("auctionId") ?? "");
  const veiling = await prisma.auction.findUnique({ where: { id } });
  if (!veiling || veiling.status !== "VOORBEREIDING") return;
  if (!veiling.startAt || !veiling.deadlineAt || veiling.minPriceCents === null || veiling.maxPriceCents === null) {
    return;
  }
  await prisma.auction.update({ where: { id }, data: { status: "GEOPEND" } });
  revalidatePath(`/veilingen/${id}`);
  revalidatePath("/veilingen");
}

export async function bepaalTransacties(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const id = String(formData.get("auctionId") ?? "");
  const veiling = await prisma.auction.findUnique({
    where: { id },
    include: { orders: true },
  });
  if (!veiling) return { error: "Veiling niet gevonden." };
  if (veiling.status !== "GEOPEND") return { error: "De veiling is niet geopend." };
  if (!veiling.deadlineAt || new Date() < veiling.deadlineAt) {
    return {
      error: "De sluitingsdatum is nog niet verstreken. Pas zo nodig de sluitingsdatum aan.",
    };
  }
  if (veiling.minPriceCents === null || veiling.maxPriceCents === null) {
    return { error: "De veilingprijzen zijn niet ingesteld." };
  }

  const orders: VeilingOrder[] = veiling.orders.map((o) => ({
    id: o.id,
    userId: o.userId,
    side: o.side,
    type: o.type,
    priceCents: o.priceCents,
    quantity: o.quantity,
  }));
  const resultaat = matchVeiling(orders, {
    minPriceCents: veiling.minPriceCents,
    maxPriceCents: veiling.maxPriceCents,
  });
  if (!resultaat) {
    return {
      error:
        "Er kan geen evenwichtsprijs worden bereikt; volgens de veilingregels wordt de veiling gesloten zonder transacties.",
    };
  }

  await prisma.$transaction(async (tx) => {
    for (const toewijzing of resultaat.verkopen) {
      await tx.transaction.create({
        data: {
          auctionId: id,
          orderId: toewijzing.order.id,
          userId: toewijzing.order.userId,
          side: "VERKOOP",
          quantity: toewijzing.quantity,
          priceCents: resultaat.priceCents,
        },
      });
    }
    for (const toewijzing of resultaat.kopen) {
      await tx.transaction.create({
        data: {
          auctionId: id,
          orderId: toewijzing.order.id,
          userId: toewijzing.order.userId,
          side: "KOOP",
          quantity: toewijzing.quantity,
          priceCents: resultaat.priceCents,
        },
      });
    }
    await tx.auction.update({
      where: { id },
      data: {
        status: "AFGELOTEN",
        transactionPriceCents: resultaat.priceCents,
      },
    });
  });
  revalidatePath(`/veilingen/${id}`);
  revalidatePath("/veilingen");
  return {
    success: `Transacties bepaald: ${resultaat.quantity} certificaten tegen ${(
      resultaat.priceCents / 100
    ).toFixed(2).replace(".", ",")} euro.`,
  };
}

export async function slaVaststellingsdatumOp(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const id = String(formData.get("auctionId") ?? "");
  const veiling = await prisma.auction.findUnique({ where: { id } });
  if (!veiling || veiling.status !== "AFGELOTEN") {
    return { error: "Deze stap hoort bij een afgesloten veiling." };
  }
  const determinedAt = leesDatum(formData, "determinedAt");
  if (!determinedAt) return { error: "Vul de vaststellingsdatum in." };
  if (veiling.deadlineAt && determinedAt <= veiling.deadlineAt) {
    return { error: "De vaststellingsdatum moet na de sluitingsdatum liggen." };
  }
  await prisma.auction.update({ where: { id }, data: { determinedAt } });
  revalidatePath(`/veilingen/${id}`);
  return { success: "De vaststellingsdatum is opgeslagen." };
}

export async function verwerkTransacties(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!(await vereisAdmin())) return { error: "Geen toegang." };
  const id = String(formData.get("auctionId") ?? "");
  const veiling = await prisma.auction.findUnique({
    where: { id },
    include: { transactions: { include: { user: true } } },
  });
  if (!veiling) return { error: "Veiling niet gevonden." };
  if (veiling.status !== "AFGELOTEN" || !veiling.transactionPriceCents) {
    return { error: "De transacties zijn nog niet bepaald." };
  }
  if (!veiling.determinedAt) {
    return { error: "Vul eerst de vaststellingsdatum (datum 3) in." };
  }
  const settledAt = leesDatum(formData, "settledAt");
  if (!settledAt) return { error: "Vul de bevestigingsdatum in." };
  if (settledAt < veiling.determinedAt) {
    return { error: "De bevestigingsdatum kan niet vóór de vaststellingsdatum liggen." };
  }

  const verkopen = new Map<string, number>();
  const kopen = new Map<string, number>();
  for (const transactie of veiling.transactions) {
    const doelen = transactie.side === "VERKOOP" ? verkopen : kopen;
    doelen.set(transactie.userId, (doelen.get(transactie.userId) ?? 0) + transactie.quantity);
  }
  const totaalVerkocht = [...verkopen.values()].reduce((a, b) => a + b, 0);
  const totaalGekocht = [...kopen.values()].reduce((a, b) => a + b, 0);
  if (totaalVerkocht === 0 || totaalVerkocht !== totaalGekocht) {
    return { error: "De transactielijst is niet in evenwicht. Verwerking gestopt." };
  }

  const transactieprijs = veiling.transactionPriceCents;
  const fout = await prisma.$transaction(async (tx) => {
    // Verkopers leveren eerst hun laagste certificaatnummers.
    const geleverd: { id: string; number: number; fromUserId: string }[] = [];
    for (const [sellerId, aantal] of verkopen) {
      const certificaten = await tx.certificate.findMany({
        where: { ownerId: sellerId },
        orderBy: { number: "asc" },
        take: aantal,
      });
      if (certificaten.length < aantal) {
        return `Verkoper ${sellerId} heeft niet genoeg certificaten in bezit.`;
      }
      for (const certificaat of certificaten) {
        geleverd.push({
          id: certificaat.id,
          number: certificaat.number,
          fromUserId: sellerId,
        });
      }
    }
    geleverd.sort((a, b) => a.number - b.number);

    // Kopers met het laagste certificaathoudersnummer krijgen de laagste
    // certificaatnummers.
    const kopersMetNummer = [];
    for (const [buyerId, aantal] of kopen) {
      const koper = await tx.user.findUnique({ where: { id: buyerId } });
      if (!koper) return `Koper ${buyerId} bestaat niet meer.`;
      kopersMetNummer.push({
        id: buyerId,
        aantal,
        holderNumber: koper.holderNumber ?? Number.MAX_SAFE_INTEGER,
      });
    }
    kopersMetNummer.sort((a, b) => a.holderNumber - b.holderNumber);

    let index = 0;
    for (const koper of kopersMetNummer) {
      const toegewezen = geleverd.slice(index, index + koper.aantal);
      index += koper.aantal;
      if (toegewezen.length < koper.aantal) {
        return "Er zijn niet genoeg geleverde certificaten om alle kopers te bedienen.";
      }
      for (const certificaat of toegewezen) {
        await tx.transfer.create({
          data: {
            certificateId: certificaat.id,
            fromUserId: certificaat.fromUserId,
            toUserId: koper.id,
            auctionId: id,
            priceCents: transactieprijs,
          },
        });
        await tx.certificate.update({
          where: { id: certificaat.id },
          data: { ownerId: koper.id },
        });
      }
    }
    await tx.auction.update({
      where: { id },
      data: { status: "VERWERKT", settledAt },
    });
    return null;
  });

  if (fout) return { error: fout };
  revalidatePath(`/veilingen/${id}`);
  revalidatePath("/veilingen");
  revalidatePath("/register");
  revalidatePath("/dashboard");
  return {
    success: `Transacties verwerkt en bevestigd op ${settledAt.toLocaleString("nl-NL")}. Het certificaatregister is bijgewerkt.`,
  };
}
