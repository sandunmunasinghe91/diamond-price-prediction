import { getResults } from "@/lib/data";
import { money, plain } from "@/lib/format";

export default function Hero() {
  const data = getResults();
  const stats = data.stats as Record<string, number>;
  const winner = data.models.find((m) => m.name === data.winner)!;

  return (
    <div className="mx-auto max-w-5xl px-5 pt-16 pb-8 md:pt-20">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold">
        Stevens Institute of Technology &middot; CS 559
      </p>

      <h1 className="font-serif text-[clamp(2.25rem,6vw,4.25rem)] font-semibold leading-[1.05] tracking-tight">
        Two one-carat diamonds are not the same price.
      </h1>

      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
        Cut, color, and clarity move the dollars, but a raw average by grade
        hides that, because the weaker grades tend to be the heavier stones.
        This is a finished regression study on{" "}
        {plain(stats.n_clean)} round diamonds, plus a calculator for
        the grades a lab report already lists.
      </p>

      <div className="mt-7 flex flex-wrap items-center gap-4">
        <a
          href="#estimate"
          className="inline-block rounded-full bg-green px-5 py-3 text-sm font-semibold text-[#f6f1e7] no-underline transition-opacity hover:opacity-90"
        >
          Price a stone
        </a>
        <a
          href="#results"
          className="inline-block rounded-full border border-line px-5 py-3 text-sm font-semibold text-ink no-underline transition-colors hover:bg-card"
        >
          See the model comparison
        </a>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {[
          { value: plain(stats.n_clean), label: "stones after cleaning" },
          {
            value: `${money(stats.price_min)}–${money(stats.price_max)}`,
            label: "price range in the table",
          },
          {
            value: money(winner.rmse),
            label: `test RMSE, ${data.winner.toLowerCase()}`,
          },
          {
            value: money(winner.mae),
            label: "average absolute miss",
          },
        ].map((s, i) => (
          <div key={i} className="bg-paper-2 px-5 py-4">
            <span className="block font-serif text-2xl font-semibold tracking-tight">
              {s.value}
            </span>
            <span className="text-sm text-muted">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
