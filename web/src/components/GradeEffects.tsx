import { getResults } from "@/lib/data";
import { money, plain } from "@/lib/format";
import GradeEffectsChart from "./GradeEffectsChart";

export default function GradeEffects() {
  const data = getResults();
  const effects = data.grade_effects;
  const defaults = data.defaults;

  const cut = effects.cut;
  const clarity = effects.clarity;
  const color = effects.color;

  const dip =
    cut.some((_, i) => i > 0 && cut[i].price + 1 < cut[i - 1].price)
      ? " Cut does not rise at every step. In this slice Premium sits a little under Very Good."
      : "";

  return (
    <section id="grades" className="py-16">
      <div className="mx-auto max-w-5xl px-5">
        <h2 className="font-serif text-3xl font-semibold tracking-tight">
          What a grade is worth, once size is fixed
        </h2>

        <div className="prose mt-4 max-w-3xl text-base leading-relaxed">
          <p>
            The curves below are the calculator model at exactly 1.00 carat.
            Depth and table are held at the median of training stones between
            0.90 and 1.10 carats ({plain(defaults.near_depth, 1)}% and{" "}
            {plain(defaults.near_table, 1)}%). Only one grade moves at a time.
            The other two stay at Ideal, G, and VS2. These are fitted
            references, not the medians from the raw band above.
          </p>
        </div>

        <GradeEffectsChart cut={cut} color={color} clarity={clarity} />

        <p className="mt-4 text-sm text-muted">
          The three panels share a dollar scale, so the size of each move is
          comparable. Clarity runs from {money(clarity[0].price)} at{" "}
          {clarity[0].grade} to {money(clarity[clarity.length - 1].price)} at{" "}
          {clarity[clarity.length - 1].grade}. Color runs from{" "}
          {money(color[0].price)} at {color[0].grade} to{" "}
          {money(color[color.length - 1].price)} at{" "}
          {color[color.length - 1].grade}. Cut runs from{" "}
          {money(cut[0].price)} at {cut[0].grade} to{" "}
          {money(cut[cut.length - 1].price)} at {cut[cut.length - 1].grade},
          the smallest of the three moves.{dip}
        </p>
      </div>
    </section>
  );
}
