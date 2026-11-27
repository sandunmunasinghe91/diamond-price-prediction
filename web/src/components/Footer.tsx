import { getResults } from "@/lib/data";

export default function Footer() {
  const data = getResults();

  return (
    <footer className="border-t border-line py-6">
      <div className="mx-auto max-w-5xl px-5 text-sm text-muted">
        Data:{" "}
        <a
          href="https://www.kaggle.com/datasets/shivam2503/diamonds"
          className="text-green underline underline-offset-2 hover:text-green-2"
          target="_blank"
          rel="noopener noreferrer"
        >
          Diamonds, Kaggle
        </a>
        , the ggplot2 diamonds table. Split seed {data.seed}. Rebuild with{" "}
        <code className="rounded bg-paper-2 px-1.5 py-0.5 text-xs">
          analysis/run_study.py
        </code>
        .
      </div>
    </footer>
  );
}
