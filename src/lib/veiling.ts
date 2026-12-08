export type VeilingOrder = {
  id: string;
  userId: string;
  side: "VERKOOP" | "KOOP";
  type: "PRIJS" | "BESTENS";
  priceCents: number | null;
  quantity: number;
};

export type OrderToewijzing = { order: VeilingOrder; quantity: number };

export type VeilingResultaat = {
  priceCents: number;
  quantity: number;
  verkopen: OrderToewijzing[];
  kopen: OrderToewijzing[];
  restNaLoting: number;
};

function som(orders: VeilingOrder[]): number {
  return orders.reduce((totaal, o) => totaal + o.quantity, 0);
}

/**
 * Bepaalt de evenwichtsprijs volgens het veilingproces:
 * - Start bij de hoogste minimumprijs van de verkopers. Is daar voldoende
 *   vraag (prijzige kooporders met maximumprijs >= p, plus bestensorders),
 *   dan is p de transactieprijs en wordt het volledige aanbod verkocht.
 * - Anders blijven de certificaten op dat prijsniveau onverkocht en wordt
 *   hetzelfde herhaald op het volgende (lagere) prijsniveau.
 * - Bestaan er geen verkooporders met prijs, dan wordt het hoogste
 *   koopniveau geprobeerd waarop de vraag het bestens-aanbod volledig dekt.
 * - Komt geen enkel niveau tot evenwicht, dan is er geen transactie.
 */
export function matchVeiling(orders: VeilingOrder[]): VeilingResultaat | null {
  const verkopen = orders.filter((o) => o.side === "VERKOOP");
  const kopen = orders.filter((o) => o.side === "KOOP");
  const bestensVerkoop = som(verkopen.filter((o) => o.type === "BESTENS"));
  const bestensKoop = som(kopen.filter((o) => o.type === "BESTENS"));
  const prijsVerkopen = verkopen.filter(
    (o) => o.type === "PRIJS" && o.priceCents !== null
  );
  const prijsKopen = kopen.filter(
    (o) => o.type === "PRIJS" && o.priceCents !== null
  );

  const vraagOp = (p: number) =>
    som(prijsKopen.filter((o) => (o.priceCents ?? 0) >= p)) + bestensKoop;
  const aanbodOp = (p: number) =>
    som(prijsVerkopen.filter((o) => (o.priceCents ?? 0) <= p)) + bestensVerkoop;

  const verkoopNiveaus = [
    ...new Set(prijsVerkopen.map((o) => o.priceCents ?? 0)),
  ].sort((a, b) => b - a);

  let prijs: number | null = null;
  for (const p of verkoopNiveaus) {
    if (vraagOp(p) >= aanbodOp(p)) {
      prijs = p;
      break;
    }
  }

  if (prijs === null && prijsVerkopen.length === 0 && bestensVerkoop > 0) {
    const koopNiveaus = [...new Set(prijsKopen.map((o) => o.priceCents ?? 0))].sort(
      (a, b) => b - a
    );
    for (const p of koopNiveaus) {
      if (vraagOp(p) >= bestensVerkoop) {
        prijs = p;
        break;
      }
    }
  }

  if (prijs === null) return null;

  const quantity = aanbodOp(prijs);

  const verkopenToewijzing: OrderToewijzing[] = verkopen
    .filter(
      (o) => o.type === "BESTENS" || (o.type === "PRIJS" && (o.priceCents ?? 0) <= prijs)
    )
    .map((o) => ({ order: o, quantity: o.quantity }));

  const gekwalificeerdeKopen = kopen.filter(
    (o) => o.type === "BESTENS" || (o.type === "PRIJS" && (o.priceCents ?? 0) >= prijs)
  );
  const kopenToewijzing = verdeelOnderKopers(quantity, gekwalificeerdeKopen);
  const toegewezen = kopenToewijzing.reduce((totaal, t) => totaal + t.quantity, 0);

  return {
    priceCents: prijs,
    quantity,
    verkopen: verkopenToewijzing,
    kopen: kopenToewijzing,
    restNaLoting: quantity - toegewezen,
  };
}

/**
 * Verdeelt een aantal certificaten over de kopers volgens de regels:
 * 9. basisbedrag = naar beneden afgerond (totaal / aantal kopers), per koper
 *    begrensd op zijn gevraagde aantal;
 * 10. vrijgekomen certificaten worden gelijkmatig verdeeld, extra certificaten
 *     alleen zolang alle resterende kopers er nog eentje extra kunnen krijgen;
 * 11. wat overblijft wordt bij loting toegekend, maximaal één per koper;
 *     een gelotte koper wordt uitgesloten van volgende lotingen.
 */
function verdeelOnderKopers(
  totaal: number,
  orders: VeilingOrder[]
): OrderToewijzing[] {
  const groepen = new Map<
    string,
    { userId: string; orders: VeilingOrder[]; gevraagd: number; toegewezen: number }
  >();
  for (const order of orders) {
    let groep = groepen.get(order.userId);
    if (!groep) {
      groep = { userId: order.userId, orders: [], gevraagd: 0, toegewezen: 0 };
      groepen.set(order.userId, groep);
    }
    groep.orders.push(order);
    groep.gevraagd += order.quantity;
  }
  const kopers = [...groepen.values()];
  if (kopers.length === 0) return [];

  let rest = totaal;

  const basis = Math.floor(totaal / kopers.length);
  for (const koper of kopers) {
    const toewijzing = Math.min(basis, koper.gevraagd);
    koper.toegewezen = toewijzing;
    rest -= toewijzing;
  }

  const gelot = new Set<string>();
  while (true) {
    const resterend = kopers.filter((k) => k.toegewezen < k.gevraagd);
    if (resterend.length === 0 || rest < resterend.length) break;
    for (const koper of resterend) {
      koper.toegewezen += 1;
      rest -= 1;
    }
  }

  while (rest > 0) {
    const kandidaten = kopers.filter(
      (k) => k.toegewezen < k.gevraagd && !gelot.has(k.userId)
    );
    if (kandidaten.length === 0) break;
    const winnaar = kandidaten[Math.floor(Math.random() * kandidaten.length)];
    winnaar.toegewezen += 1;
    rest -= 1;
    gelot.add(winnaar.userId);
  }

  const resultaat: OrderToewijzing[] = [];
  for (const koper of kopers) {
    let resterend = koper.toegewezen;
    const gesorteerd = [...koper.orders].sort((a, b) => {
      if (a.type !== b.type) return a.type === "PRIJS" ? -1 : 1;
      return (b.priceCents ?? 0) - (a.priceCents ?? 0);
    });
    for (const order of gesorteerd) {
      if (resterend <= 0) break;
      const quantity = Math.min(order.quantity, resterend);
      resterend -= quantity;
      resultaat.push({ order, quantity });
    }
  }
  return resultaat;
}
