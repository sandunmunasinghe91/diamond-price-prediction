import { getResults, keptModels } from "@/lib/data";
import { money, plain } from "@/lib/format";
import { ModelRMSEChart, ErrorByBandChart } from "./ResultsCharts";

export default function Results() {
  const data = getResults();
  const models = keptModels();
  const winner = models.find((m) => m.name === data.winner)!;
  const forest = data.models.find((m) => m.name === "Random forest")!;
  const boost = data.models.find((m) => m.name === "Gradient boosting")!;
  const sensitivity = data.sensitivity as Record<string, number>;

  const comparison = `On the test stones the forest's RMSE is ${money(
    forest.rmse
  )} and boosting's is ${money(boost.rmse)}. The average absolute miss is ${money(
    forest.mae
  )} for the forest and ${money(boost.mae)} for boosting. ${data.tie_note}`;

  return (
    <section id="results" className="py-16">
      <div className="mx-auto max-w-5xl px-5">
        <h2 className="font-serif text-3xl font-semibold tracking-tight">
          What held up on the test stones
        </h2>

        <p className="prose mt-4 max-w-3xl text-base leading-relaxed">
          {comparison} Resampling the test rows a thousand times puts a 95%
          interval on the forest&rsquo;s RMSE from{" "}
          {money(data.bootstrap.low)} to {money(data.bootstrap.high)}.
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-sm">
              <thead>
                <tr className="border-b-2 border-line">
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                    Model
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                    RMSE
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                    MAE
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                    MAPE
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                    R&sup2;
                  </th>
                </tr>
              </thead>
              <tbody>
                {models.map((row) => (
                  <tr
                    key={row.name}
                    className={`border-b border-line/60 ${
                      row.name === data.winner ? "bg-[#eef4f0]" : ""
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <span className="font-medium">{row.name}</span>
                      <br />
                      <span className="text-xs text-muted">{row.notes}</span>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {money(row.rmse)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {money(row.mae)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {plain(row.mape, 1)}%
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {row.r2.toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-lg border border-line bg-card p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
              Test RMSE by model
            </p>
            <ModelRMSEChart models={models} winnerName={data.winner} />
            <p className="mt-2 text-xs text-muted">
              Lower is better. The highlighted bar is the model we keep.
            </p>
          </div>
        </div>

        <h3 className="mt-12 font-serif text-xl font-semibold">
          Error is not the same at every price
        </h3>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="prose mb-4 text-base leading-relaxed">
              Dollar error piles up on the expensive stones. Percent error is
              the fairer way to read a cheap stone against an expensive one.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="border-b-2 border-line">
                    <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                      Listed price
                    </th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                      Stones
                    </th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                      RMSE
                    </th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                      MAE
                    </th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                      MAPE
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.bands.map((band) => (
                    <tr
                      key={band.band}
                      className="border-b border-line/60 last:border-0"
                    >
                      <td className="px-3 py-2">{band.band}</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {plain(band.n)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {money(band.rmse)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {money(band.mae)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {plain(band.mape, 1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-lg border border-line bg-card p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
              Mean absolute % error by price band
            </p>
            <ErrorByBandChart bands={data.bands} />
          </div>
        </div>

        <h3 className="mt-12 font-serif text-xl font-semibold">
          Do the millimeter columns earn their keep?
        </h3>

        <div className="prose mt-4 max-w-3xl text-base leading-relaxed">
          <p>
            Boosting was refit three ways, with the same settings, and scored on
            the same test rows.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[380px] text-sm">
              <thead>
                <tr className="border-b-2 border-line">
                  <th className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted">
                    Features
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                    RMSE
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                    MAE
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-wider text-muted">
                    MAPE
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.ablations.map((row) => (
                  <tr
                    key={row.name}
                    className="border-b border-line/60 last:border-0"
                  >
                    <td className="px-3 py-2">{row.name}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {money(row.rmse)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {money(row.mae)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {plain(row.mape, 1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Length, width, and depth take a little off the dollar error. A buyer
            rarely has those millimeters in front of them, so the calculator
            leaves them out and uses carat, the three grades, depth percent, and
            table percent. On the test stones that version has an RMSE of{" "}
            {money(data.buyer_metrics.rmse)} and a mean absolute error of{" "}
            {money(data.buyer_metrics.mae)}.
          </p>
          <p>
            Dropping the {sensitivity.dropped_depth} depth-inconsistent rows and
            the {sensitivity.dropped_duplicate_extras} exact duplicate extras,
            then refitting on the remaining {plain(sensitivity.n)} stones,
            leaves boosting at an RMSE of {money(sensitivity.rmse)}. The main
            conclusion does not depend on keeping them.
          </p>
        </div>
      </div>
    </section>
  );
}
