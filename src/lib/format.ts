export function parseEuroToCents(input: string): number | null {
  const cleaned = input.replace(/[€\s\u00A0]/g, "");
  if (!cleaned) return null;
  const normalized = cleaned.includes(",")
    ? cleaned.replace(/\./g, "").replace(",", ".")
    : cleaned;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}

export function formatDatum(date: Date): string {
  return new Intl.DateTimeFormat("nl-NL", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

/**
 * Zet een gesorteerde lijst certificaatnummers om naar een leesbare reeks-
 * weergave: opvolgende nummers worden samengevoegd tot "laagste - hoogste",
 * losse nummers worden apart getoond. Bijv. 1400 t/m 1499 plus 1833 wordt
 * "1400 - 1499, 1833".
 */
export function formatCertificaatNummers(nummers: number[]): string {
  if (nummers.length === 0) return "";
  const delen: string[] = [];
  let start = nummers[0];
  let vorige = nummers[0];
  for (const nummer of nummers.slice(1)) {
    if (nummer === vorige + 1) {
      vorige = nummer;
      continue;
    }
    delen.push(start === vorige ? `${start}` : `${start} - ${vorige}`);
    start = nummer;
    vorige = nummer;
  }
  delen.push(start === vorige ? `${start}` : `${start} - ${vorige}`);
  return delen.join(", ");
}
