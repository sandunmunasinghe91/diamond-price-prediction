import Image from "next/image";
import { getResults } from "@/lib/data";
import { money, plain } from "@/lib/format";

const CUT = ["Fair", "Good", "Very Good", "Premium", "Ideal"];
const COLOR = ["D", "E", "F", "G", "H", "I", "J"];
const CLARITY = ["I1", "SI2", "SI1", "VS2", "VS1", "VVS2", "VVS1", "IF"];

function GradeCard({
  title,
  grades,
  medians,
}: {
  title: string;
  grades: string[];
  medians: Record<string, number>;
}) {
  return (
    <div className="rounded-lg border border-line bg-card p-4">
      <h3 className="mb-3 font-serif text-lg font-semibold">{title}</h3>
      <table className="w-full text-sm">
        <tbody>
          {grades.map((g) => (
            <tr key={g} className="border-b border-line/60 last:border-0">
              <td className="py-1.5 text-muted">{g}</td>
              <td className="py-1.5 text-right tabular-nums font-medium">
                {medians[g] !== undefined ? money(medians[g]) : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DataSection() {
  const data = getResults();
  const stats = data.stats as Record<string, unknown>;
  const nRaw = stats.n_raw as number;
  const nDropped = stats.n_dropped as number;
  const nClean = stats.n_clean as number;
  const priceMedian = stats.price_median as number;
  const priceMean = stats.price_mean as number;
  const shareOver15000 = stats.share_over_15000 as number;
  const corrCarat = stats.corr_carat as number;
  const corrLog = stats.corr_log as number;
  const logSlope = stats.log_slope as number;
  const corrX = stats.corr_x as number;
  const corrY = stats.corr_y as number;
  const corrZ = stats.corr_z as number;
  const corrDepth = stats.corr_depth as number;
  const corrTable = stats.corr_table as number;
  const corrCaratX = stats.corr_carat_x as number;
  const nDepthOff = stats.n_depth_off as number;
  const nDups = stats.n_exact_duplicate_rows as number;
  const caratMin = stats.carat_min as number;
  const caratMax = stats.carat_max as number;
  const bandN = stats.band_n as number;

  const medianByCut = stats.median_by_cut as Record<string, number>;
  const medianByColor = stats.median_by_color as Record<string, number>;
  const medianByClarity = stats.median_by_clarity as Record<string, number>;

  return (
    <section id="data" className="py-16">
      <div className="mx-auto max-w-5xl px-5">
        <h2 className="font-serif text-3xl font-semibold tracking-tight">
          What is in the table
        </h2>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="prose max-w-none text-base leading-relaxed">
            <p>
              The source is the Diamonds table on Kaggle, the same columns that
              ship with ggplot2. It starts at {plain(nRaw)} round stones and ten
              columns, with nothing missing. We dropped {nDropped} rows whose
              length, width, or depth was zero or larger than 30&nbsp;mm.{" "}
              {plain(nClean)} stones remain.
            </p>
            <p>
              Price is skewed. The median is {money(priceMedian)} and the mean
              is {money(priceMean)}, so a smaller group of expensive stones
              pulls the mean up. About {plain(shareOver15000 * 100, 1)}% of
              stones are priced above $15,000. Carat correlates with price at{" "}
              {corrCarat.toFixed(3)}. On log scales the correlation is{" "}
              {corrLog.toFixed(3)} and the slope is {logSlope.toFixed(2)}, which
              means price grows faster than carat.
            </p>
            <p>
              Length, width, and depth correlate with price at{" "}
              {corrX.toFixed(3)}, {corrY.toFixed(3)}, and {corrZ.toFixed(3)},
              and they mostly repeat carat (carat and length correlate at{" "}
              {corrCaratX.toFixed(3)}). Depth percent is essentially flat (
              {corrDepth.toFixed(3)}). Table percent is weak (
              {corrTable.toFixed(3)}).
            </p>
            <p>
              Another {nDepthOff} rows have a depth percent more than 5 points
              away from the usual formula, and {nDups} rows repeat an earlier
              row exactly. Both groups stayed in the main fit.
            </p>
            <p className="text-sm text-muted">
              Color runs from D (best) to J. Clarity runs from I1 to IF. Cut
              here is a quality grade, Fair up to Ideal, not the outline. Every
              row is already round.
            </p>
          </div>

          <div>
            <div className="overflow-hidden rounded-lg border border-line bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper-2">
                    <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      Column
                    </th>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      What it is
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    [
                      "carat",
                      `Weight, ${plain(caratMin, 2)} to ${plain(caratMax, 2)}`,
                    ],
                    ["cut", "Fair, Good, Very Good, Premium, Ideal"],
                    ["color", "D best, then E, F, G, H, I, J"],
                    ["clarity", "I1 up to IF"],
                    ["depth, table", "Proportions, in percent"],
                    ["x, y, z", "Length, width, depth in mm"],
                    ["price", "Target, in dollars"],
                  ].map(([col, desc]) => (
                    <tr key={col} className="border-b border-line/60 last:border-0">
                      <td className="px-4 py-2 font-mono text-xs text-green">
                        {col}
                      </td>
                      <td className="px-4 py-2 text-muted">{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <figure className="mt-8 overflow-hidden rounded-lg border border-line bg-card p-3">
          <Image
            src="/figures/price_carat.png"
            alt="Log-log scatter of price against carat"
            width={1008}
            height={644}
            className="w-full rounded"
          />
          <figcaption className="px-2 pt-2 text-sm text-muted">
            Each point is a stone. The lines are median price inside carat bins
            for three clarity grades. Clarity still separates stones after
            weight is on the horizontal axis.
          </figcaption>
        </figure>

        <figure className="mt-6 overflow-hidden rounded-lg border border-line bg-card p-3">
          <Image
            src="/figures/correlations.png"
            alt="Bar chart of correlation between each numeric column and price"
            width={924}
            height={532}
            className="w-full rounded"
          />
          <figcaption className="px-2 pt-2 text-sm text-muted">
            Correlation with price. The three millimeter columns are almost
            stand-ins for carat.
          </figcaption>
        </figure>

        <h3 className="mt-10 font-serif text-xl font-semibold">
          Same weight, different grade
        </h3>
        <p className="mt-2 text-base text-muted">
          Medians below use only stones from 0.90 to 1.10 carats (
          {plain(bandN)} of them). This is the raw table, not the model.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <GradeCard title="Cut" grades={CUT} medians={medianByCut} />
          <GradeCard title="Color" grades={COLOR} medians={medianByColor} />
          <GradeCard
            title="Clarity"
            grades={CLARITY}
            medians={medianByClarity}
          />
        </div>

        <p className="mt-4 text-sm text-muted">
          Color only partly lines up, even in this band. D is the best color,
          but it is not the highest median here. The stones are still not
          perfectly matched on weight, so the model later holds the other fields
          fixed.
        </p>
      </div>
    </section>
  );
}
