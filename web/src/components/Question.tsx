import { getResults } from "@/lib/data";
import { money, plain } from "@/lib/format";

export default function Question() {
  const data = getResults();
  const stats = data.stats as Record<string, number | Record<string, number>>;
  const meanCaratByCut = stats.mean_carat_by_cut as Record<string, number>;
  const medianByCut = stats.median_by_cut as Record<string, number>;

  return (
    <section id="question" className="py-16">
      <div className="mx-auto max-w-5xl px-5">
        <h2 className="font-serif text-3xl font-semibold tracking-tight">
          The question
        </h2>

        <div className="prose mt-4 max-w-3xl text-base leading-relaxed">
          <p>
            A grading report gives carat, cut, color, and clarity. It does not
            give a price. Stones of the same weight still land far apart. In
            this table the 1.00-carat stones (there are{" "}
            {plain(stats.one_ct_n as number)} of them) run from about{" "}
            {money(stats.one_ct_p05 as number)} at the 5th percentile to{" "}
            {money(stats.one_ct_p95 as number)} at the 95th.
          </p>
          <p>
            That spread is awkward for a buyer checking a listing, and awkward
            for a seller who wants one rule for a whole inventory. Averaging
            price inside each grade does not fix it. Ideal stones have a lower
            mean price than Fair stones in the raw table, and J color has a
            higher mean price than D, only because the weaker grades are
            heavier. Mean carat is {plain(meanCaratByCut.Fair, 2)} for Fair and{" "}
            {plain(meanCaratByCut.Ideal, 2)} for Ideal.
          </p>
          <p>
            Hold the weight near one carat and the ranking turns around. The
            model on this page is a reference built from these catalog prices. It
            is not an appraisal, and a grade effect here is an association in the
            table, not a claim that recutting a stone would produce that many
            dollars.
          </p>
        </div>

        <blockquote className="mt-8 border-l-[3px] border-gold bg-card px-6 py-5 shadow-sm">
          <p className="font-serif text-xl leading-snug tracking-tight md:text-2xl">
            Near one carat, Ideal stones have a median price of{" "}
            {money(medianByCut.Ideal)}. Fair stones, in the same weight
            band, sit at {money(medianByCut.Fair)}.
          </p>
        </blockquote>
      </div>
    </section>
  );
}
