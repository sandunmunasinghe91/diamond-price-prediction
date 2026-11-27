import { getResults } from "@/lib/data";
import { plain } from "@/lib/format";

function encodingLine(prefix: string, models: { name: string; fold_mean: number | null }[]): string {
  const group = models.filter((m) => m.name.startsWith(prefix));
  if (group.length < 2) return "";
  const kept = group.reduce((a, b) =>
    (a.fold_mean ?? Infinity) < (b.fold_mean ?? Infinity) ? a : b
  );
  const other = group.reduce((a, b) =>
    (a.fold_mean ?? Infinity) > (b.fold_mean ?? Infinity) ? a : b
  );
  const encoding = kept.name.split("(").pop()?.replace(")", "") ?? "";
  const otherEnc = other.name.split("(").pop()?.replace(")", "") ?? "";
  return `For ${prefix.toLowerCase().trim()}, ${encoding} had the lower cross-validated error ($${Math.round(
    kept.fold_mean ?? 0
  ).toLocaleString()} against $${Math.round(
    other.fold_mean ?? 0
  ).toLocaleString()}), so that is the version in the table.`;
}

export default function Method() {
  const data = getResults();
  const stats = data.stats as Record<string, number>;

  const encodingNotes = [
    encodingLine("Linear regression", data.models),
    encodingLine("Ridge regression", data.models),
    encodingLine("k-nearest neighbors", data.models),
  ].filter(Boolean);

  return (
    <section id="method" className="py-16">
      <div className="mx-auto max-w-5xl px-5">
        <h2 className="font-serif text-3xl font-semibold tracking-tight">
          How the comparison was run
        </h2>

        <div className="prose mt-4 max-w-3xl text-base leading-relaxed">
          <p>
            The cleaned rows were split {plain(stats.n_train)} /{" "}
            {plain(stats.n_test)}, training and test, with seed {data.seed}.
            Every method used that same division. The test set was scored after
            the settings were frozen. Nothing was tuned on it.
          </p>
          <p>
            Five-fold cross-validation on the training rows chose the ridge
            penalty, how many neighbors to use, the tree depth and leaf size,
            the forest&rsquo;s feature fraction and leaf size, and the boosting
            learning rate, depth, and number of iterations. Fold scores are for
            choosing. They are not the numbers in the results table.
          </p>
          <p>
            Linear regression, ridge, and nearest neighbors saw standardized
            numbers, with the mean and spread taken from the training fold only.
            Trees kept the original units. Grades went in as integers in quality
            order (Fair&nbsp;=&nbsp;0 up to Ideal&nbsp;=&nbsp;4, J&nbsp;=&nbsp;0
            up to D, I1&nbsp;=&nbsp;0 up to IF). Equal steps are a strong
            assumption, so the linear models and nearest neighbors were also fit
            with indicator columns. The encoding with the lower validation error
            is the one reported as the method&rsquo;s result.
          </p>
          {encodingNotes.map((note, i) => (
            <p key={i} className="text-sm text-muted">
              {note}
            </p>
          ))}
          <p>
            The log-log model is a different linear baseline. It regresses log
            price on log carat, the square of log carat, and grade indicators,
            then returns to dollars with Duan&rsquo;s smearing factor, the
            average of exp(residual) on the training rows.
          </p>
          <p>
            Root mean squared error in dollars is the ranking metric. Mean
            absolute error is closer to the miss on a single stone. Percent
            error is there because dollar error is dominated by expensive
            stones. R&sup2; is reported, but carat alone already explains most
            of the linear variance, so a high R&sup2; is not the interesting
            part.
          </p>
        </div>
      </div>
    </section>
  );
}
