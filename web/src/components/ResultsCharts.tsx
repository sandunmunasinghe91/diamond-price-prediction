"use client";

import { useState } from "react";
import type { ModelRow, Band } from "@/lib/data";

function formatDollar(v: number) {
  return "$" + Math.round(v).toLocaleString("en-US");
}

export function ModelRMSEChart({
  models,
  winnerName,
}: {
  models: ModelRow[];
  winnerName: string;
}) {
  const [hover, setHover] = useState<number | null>(null);

  const sorted = [...models].sort((a, b) => a.rmse - b.rmse);
  const maxRmse = Math.max(...sorted.map((m) => m.rmse));
  const labels = sorted.map((m) =>
    m.name
      .replace(" regression", "")
      .replace(" (one-hot grades)", "")
      .replace(" (ordinal grades)", "")
  );

  const barH = 26;
  const gap = 6;
  const labelW = 130;
  const rightPad = 60;
  const topPad = 4;
  const totalH = sorted.length * (barH + gap) + topPad;

  return (
    <svg
      viewBox={`0 0 480 ${totalH}`}
      className="h-auto w-full"
      role="img"
      aria-label="Horizontal bar chart of test RMSE by model"
    >
      {sorted.map((m, i) => {
        const y = topPad + i * (barH + gap);
        const barW = ((480 - labelW - rightPad) * m.rmse) / maxRmse;
        const isWinner = m.name === winnerName;
        const isHovered = hover === i;

        return (
          <g
            key={m.name}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            style={{ cursor: "default" }}
          >
            <text
              x={labelW - 6}
              y={y + barH / 2 + 1}
              textAnchor="end"
              dominantBaseline="central"
              fontSize="11"
              fill="#1c1915"
              fontWeight={isWinner ? 600 : 400}
            >
              {labels[i]}
            </text>
            <rect
              x={labelW}
              y={y}
              width={barW}
              height={barH}
              rx={4}
              fill={isWinner ? "#1b3f32" : "#c4b7a6"}
              opacity={isHovered ? 0.85 : 1}
            />
            <text
              x={labelW + barW + 5}
              y={y + barH / 2 + 1}
              dominantBaseline="central"
              fontSize="11"
              fill="#5f584f"
            >
              {formatDollar(m.rmse)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function ErrorByBandChart({ bands }: { bands: Band[] }) {
  const [hover, setHover] = useState<number | null>(null);

  const maxMape = Math.max(...bands.map((b) => b.mape));
  const ceilMape = Math.ceil(maxMape);

  const leftPad = 36;
  const rightPad = 10;
  const topPad = 10;
  const bottomPad = 48;
  const chartW = 400;
  const chartH = 200;
  const plotW = chartW - leftPad - rightPad;
  const plotH = chartH - topPad - bottomPad;
  const barW = Math.min(40, (plotW / bands.length) * 0.65);
  const bandSpacing = plotW / bands.length;

  return (
    <svg
      viewBox={`0 0 ${chartW} ${chartH}`}
      className="h-auto w-full"
      role="img"
      aria-label="Bar chart of mean absolute percent error by price band"
    >
      {[0, ceilMape / 2, ceilMape].map((tick) => {
        const y = topPad + plotH - (tick / ceilMape) * plotH;
        return (
          <g key={tick}>
            <line
              x1={leftPad}
              x2={chartW - rightPad}
              y1={y}
              y2={y}
              stroke="#e3d9cb"
              strokeDasharray="3 3"
            />
            <text
              x={leftPad - 4}
              y={y}
              textAnchor="end"
              dominantBaseline="central"
              fontSize="10"
              fill="#5f584f"
            >
              {tick.toFixed(tick % 1 ? 1 : 0)}%
            </text>
          </g>
        );
      })}
      {bands.map((b, i) => {
        const x = leftPad + i * bandSpacing + (bandSpacing - barW) / 2;
        const h = (b.mape / ceilMape) * plotH;
        const y = topPad + plotH - h;
        const isHovered = hover === i;

        return (
          <g
            key={b.band}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            style={{ cursor: "default" }}
          >
            <rect
              x={x}
              y={y}
              width={barW}
              height={h}
              rx={3}
              fill="#8a6232"
              opacity={isHovered ? 0.8 : 1}
            />
            {isHovered && (
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                fontSize="10"
                fontWeight={600}
                fill="#1c1915"
              >
                {b.mape.toFixed(1)}%
              </text>
            )}
            <text
              x={x + barW / 2}
              y={topPad + plotH + 14}
              textAnchor="middle"
              fontSize="9"
              fill="#5f584f"
              transform={`rotate(-15, ${x + barW / 2}, ${topPad + plotH + 14})`}
            >
              {b.band}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
