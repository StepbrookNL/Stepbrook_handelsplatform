export type VeilingOrder = {
  id: string;
  userId: string;
  side: "VERKOOP" | "KOOP";
  type: "PRIJS" | "BESTENS";
  priceCents: number | null;
  quantity: number;
};

export type VeilingGrenzen = {
  minPriceCents: number;
  maxPriceCents: number;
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
 * Bepaalt de transactieprijs volgens de veilingregels (regel 6):
 * - Alleen bestensorders aan beide zijden (6d): de transactieprijs volgt uit
 *   de formule min + vraag/(vraag+aanbod) * (max - min), afgerond op centen.
 * - Alleen bestens verkooporders (6b): de hoogste door kopers opgegeven
 *   maximumprijs waarbij al het aanbod verkocht kan worden.
 * - Alleen bestens kooporders (6c): de laagste door verkopers opgegeven
 *   minimumprijs waarbij de volledige vraag gevuld kan worden.
 * - In alle andere gevallen (6e-f): start bij de hoogste verkopersminimumprijs.
 *   Is de vraag op dat niveau groter dan of gelijk aan het aanbod op dat
 *   niveau, dan is dat de transactieprijs; anders blijven de certificaten op
 *   dat niveau onverkocht en herhaalt het proces zich op het volgende niveau.
 * - Kan er geen evenwicht worden bereikt, dan wordt de veiling gesloten
 *   zonder transacties (regel 5 en 6g): het resultaat is null.
 */
export function matchVeiling(
  orders: VeilingOrder[],
  grenzen: VeilingGrenzen
): VeilingResultaat | null {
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

  // Regel 5: zonder vraag of zonder aanbod wordt de veiling direct gesloten.
  if (verkopen.length === 0 || kopen.length === 0) return null;
  if (som(verkopen) === 0 || som(kopen) === 0) return null;

  const vraagOp = (p: number) =>
    som(prijsKopen.filter((o) => (o.priceCents ?? 0) >= p)) + bestensKoop;
  const aanbodOp = (p: number) =>
    som(prijsVerkopen.filter((o) => (o.priceCents ?? 0) <= p)) + bestensVerkoop;

  const verkoopNiveausAflopend = [
    ...new Set(prijsVerkopen.map((o) => o.priceCents ?? 0)),
  ].sort((a, b) => b - a);
  const koopNiveausAflopend = [
    ...new Set(prijsKopen.map((o) => o.priceCents ?? 0)),
  ].sort((a, b) => b - a);

  let prijs: number | null = null;

  if (prijsVerkopen.length === 0 && prijsKopen.length === 0) {
    // Regel 6d: alleen bestensorders aan beide zijden.
    const totaal = bestensVerkoop + bestensKoop;
    if (totaal === 0) return null;
    const fractie = bestensKoop / totaal;
    prijs = Math.round(
      grenzen.minPriceCents +
        fractie * (grenzen.maxPriceCents - grenzen.minPriceCents)
    );
  } else if (prijsVerkopen.length === 0) {
    // Regel 6b: alleen bestens verkooporders; hoogste koopniveau waarbij
    // al het aanbod verkocht kan worden.
    for (const p of koopNiveausAflopend) {
      if (vraagOp(p) >= bestensVerkoop) {
        prijs = p;
        break;
      }
    }
  } else if (prijsKopen.length === 0) {
    // Regel 6c: alleen bestens kooporders; laagste verkopersniveau waarbij
    // de volledige vraag gevuld kan worden.
    const verkoopNiveausOplopend = [...verkoopNiveausAflopend].reverse();
    for (const p of verkoopNiveausOplopend) {
      if (aanbodOp(p) >= bestensKoop) {
        prijs = p;
        break;
      }
    }
  } else {
    // Regel 6e-f: hoogste minimumprijs eerst; bij geen evenwicht blijft het
    // aanbod op dat niveau onverkocht en volgt het volgende niveau.
    for (const p of verkoopNiveausAflopend) {
      if (vraagOp(p) >= aanbodOp(p)) {
        prijs = p;
        break;
      }
    }
  }

  if (prijs === null) return null;

  // Regel 6i: alleen partijen die aan de prijsvoorwaarden voldoen doen mee;
  // bestensorders worden gelijk behandeld aan orders met prijs (6h).
  const gekwalificeerdeVerkopen = verkopen.filter(
    (o) =>
      o.type === "BESTENS" || (o.type === "PRIJS" && (o.priceCents ?? 0) <= prijs)
  );
  const gekwalificeerdeKopen = kopen.filter(
    (o) =>
      o.type === "BESTENS" || (o.type === "PRIJS" && (o.priceCents ?? 0) >= prijs)
  );
  const totaalAanbod = som(gekwalificeerdeVerkopen);
  const totaalVraag = som(gekwalificeerdeKopen);
  const quantity = Math.min(totaalAanbod, totaalVraag);

  // Regel 6j: gelijk aantal — iedereen volledig. Regel 6k-o: meer vraag dan
  // aanbod — gelijkmatige verdeling en loting onder de kopers. Regel 6p-t:
  // meer aanbod dan vraag — gelijkmatige verdeling en loting onder de
  // verkopers.
  const verkopenToewijzing = verdeelGelijkmatig(quantity, gekwalificeerdeVerkopen);
  const kopenToewijzing = verdeelGelijkmatig(quantity, gekwalificeerdeKopen);
  const toegewezenKopen = kopenToewijzing.reduce(
    (totaal, t) => totaal + t.quantity,
    0
  );

  return {
    priceCents: prijs,
    quantity,
    verkopen: verkopenToewijzing,
    kopen: kopenToewijzing,
    restNaLoting: quantity - toegewezenKopen,
  };
}

/**
 * Verdeelt een aantal certificaten over de deelnemers (kopers of verkopers)
 * volgens de veilingregels:
 * - basisbedrag = naar beneden afgerond (totaal / aantal deelnemers), per
 *   deelnemer begrensd op zijn eigen aantal (regel 6l-m en 6q-r);
 * - vrijgekomen certificaten worden gelijkmatig verdeeld, extra certificaten
 *   alleen zolang alle resterende deelnemers er nog eentje extra kunnen
 *   krijgen (regel 6n en 6s);
 * - wat overblijft wordt bij loting toegekend, maximaal één per deelnemer;
 *   een gelotte deelnemer wordt uitgesloten van volgende lotingen (regel 6o
 *   en 6t).
 */
function verdeelGelijkmatig(
  totaal: number,
  orders: VeilingOrder[]
): OrderToewijzing[] {
  const groepen = new Map<
    string,
    { userId: string; orders: VeilingOrder[]; eigen: number; toegewezen: number }
  >();
  for (const order of orders) {
    let groep = groepen.get(order.userId);
    if (!groep) {
      groep = { userId: order.userId, orders: [], eigen: 0, toegewezen: 0 };
      groepen.set(order.userId, groep);
    }
    groep.orders.push(order);
    groep.eigen += order.quantity;
  }
  const deelnemers = [...groepen.values()];
  if (deelnemers.length === 0) return [];

  let rest = totaal;

  const basis = Math.floor(totaal / deelnemers.length);
  for (const deelnemer of deelnemers) {
    const toewijzing = Math.min(basis, deelnemer.eigen);
    deelnemer.toegewezen = toewijzing;
    rest -= toewijzing;
  }

  const gelot = new Set<string>();
  while (true) {
    const resterend = deelnemers.filter((d) => d.toegewezen < d.eigen);
    if (resterend.length === 0 || rest < resterend.length) break;
    for (const deelnemer of resterend) {
      deelnemer.toegewezen += 1;
      rest -= 1;
    }
  }

  while (rest > 0) {
    const kandidaten = deelnemers.filter(
      (d) => d.toegewezen < d.eigen && !gelot.has(d.userId)
    );
    if (kandidaten.length === 0) break;
    const winnaar = kandidaten[Math.floor(Math.random() * kandidaten.length)];
    winnaar.toegewezen += 1;
    rest -= 1;
    gelot.add(winnaar.userId);
  }

  const resultaat: OrderToewijzing[] = [];
  for (const deelnemer of deelnemers) {
    let resterend = deelnemer.toegewezen;
    const gesorteerd = [...deelnemer.orders].sort((a, b) => {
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
