import { veilingRegels } from "@/lib/veilingregels";

export default function VeilingregelsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Veilingregels</h1>
        <p className="mt-2 text-sm text-slate-600">
          Deze regels zijn van toepassing op elke veiling van certificaten die via dit
          platform wordt georganiseerd.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <ol className="flex flex-col gap-4">
          {veilingRegels.map((regel) => (
            <li key={regel.nummer} className="text-sm leading-relaxed">
              <span className="font-semibold">{regel.nummer}. </span>
              {regel.tekst}
              {regel.onderdelen && (
                <ol className="mt-2 flex flex-col gap-2 pl-8">
                  {regel.onderdelen.map((onderdeel, index) => (
                    <li
                      key={index}
                      className={
                        regel.nummer === "6"
                          ? "list-outside list-[lower-alpha] text-sm leading-relaxed"
                          : "list-outside list-disc text-sm leading-relaxed"
                      }
                    >
                      {onderdeel}
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
