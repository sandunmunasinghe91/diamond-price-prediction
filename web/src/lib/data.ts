import results from "@/data/results.json";

export type ModelRow = {
  rmse: number;
  mae: number;
  mape: number;
  r2: number;
  name: string;
  folds: number[];
  fold_mean: number | null;
  notes: string;
  chosen: string;
  kept?: boolean;
};

export type Band = {
  band: string;
  n: number;
  rmse: number;
  mae: number;
  mape: number;
};

export type Ablation = {
  rmse: number;
  mae: number;
  mape: number;
  r2: number;
  name: string;
};

export type GradeEffect = {
  grade: string;
  price: number;
};

export function getResults() {
  return results as {
    seed: number;
    stats: Record<string, unknown>;
    models: ModelRow[];
    winner: string;
    tie: boolean;
    tie_note: string;
    paired_fold_mean: number;
    paired_fold_sd: number;
    bands: Band[];
    bootstrap: { low: number; high: number; mean: number };
    ablations: Ablation[];
    sensitivity: Record<string, unknown>;
    buyer_metrics: { rmse: number; mae: number; mape: number; r2: number };
    buyer_params: Record<string, unknown>;
    grade_effects: {
      cut: GradeEffect[];
      color: GradeEffect[];
      clarity: GradeEffect[];
    };
    defaults: {
      depth: number;
      table: number;
      near_depth: number;
      near_table: number;
    };
    orders: {
      cut: string[];
      color: string[];
      clarity: string[];
    };
  };
}

export function keptModels(): ModelRow[] {
  const data = getResults();
  return data.models.filter((m) => m.kept).sort((a, b) => a.rmse - b.rmse);
}

export function money(value: number): string {
  return "$" + Math.round(value).toLocaleString("en-US");
}
