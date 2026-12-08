export const veilingStatusLabels: Record<string, { label: string; klasse: string }> = {
  VOORBEREIDING: { label: "In voorbereiding", klasse: "text-slate-500" },
  GEOPEND: { label: "Geopend", klasse: "text-green-700" },
  AFGELOTEN: { label: "Transacties bepaald", klasse: "text-amber-700" },
  VERWERKT: { label: "Verwerkt", klasse: "text-slate-900" },
};

export const zijdeLabels: Record<string, string> = {
  VERKOOP: "Verkooporder",
  KOOP: "Kooporder",
};

export const typeLabels: Record<string, string> = {
  PRIJS: "Met prijs",
  BESTENS: "Bestensorder",
};
