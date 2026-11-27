"use client";

import { useState } from "react";
import type { GradeEffect } from "@/lib/data";

function formatDollar(v: number) {
  return "$" + Math.round(v).toLocaleString("en-US");
}

function Panel({ title, data }: { title: string; data: GradeEffect[] }) {
  const [hover, setHover] = useState<number | null>(null);

  const yMin = 2800;
  const yMax = 9000;

  const leftPad = 52;
  const rightPad = 12;
  const topPad = 12;
  const bottomPad = 36;
  const chartW = 280;
  const chartH = 210;
  const plotW = chartW - leftPad - rightPad;
  const plotH = chartH - topPad - bottomPad;

  const xStep = data.length > 1 ? plotW / (data.length - 1) : plotW;

  function px(i: number) {
    return leftPad + i * xStep;
  }
  function py(price: number) {
    return topPad + plotH - ((price - yMin) / (yMax - yMin)) * plotH;
  }

  const ticks = [3000, 5000, 7000, 9000];
  const path = data
    .map((d, i) => `${i === 0 ? "M" : "L"}${px(i).toFixed(1)},${py(d.price).toFixed(1)}`)
    .join(" ");

  return (
    <div className="rounded-lg border border-line bg-card p-4">
      <p className="mb-2 text-center text-sm font-semibold text-ink">{title}</p>
      <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-auto w-full">
        {ticks.map((tick) => {
          const y = py(tick);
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
                x={leftPad - 5}
                y={y}
                textAnchor="end"
                dominantBaseline="central"
                fontSize="9"
                fill="#5f584f"
              >
                {formatDollar(tick)}
              </text>
            </g>
          );
        })}
        <path d={path} fill="none" stroke="#1b3f32" strokeWidth="2" />
        {data.map((d, i) => (
          <g
            key={d.grade}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            style={{ cursor: "default" }}
          >
            <circle
              cx={px(i)}
              cy={py(d.price)}
              r={hover === i ? 6 : 4}
              fill="#1b3f32"
              stroke="#fffdf9"
              strokeWidth={hover === i ? 2 : 0}
            />
            {hover === i && (
              <text
                x={px(i)}
                y={py(d.price) - 10}
                textAnchor="middle"
                fontSize="10"
                fontWeight={600}
                fill="#1c1915"
              >
                {formatDollar(d.price)}
              </text>
            )}
            <text
              x={px(i)}
              y={topPad + plotH + 16}
              textAnchor="middle"
              fontSize="10"
              fill="#5f584f"
            >
              {d.grade}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function GradeEffectsChart({
  cut,
  color,
  clarity,
}: {
  cut: GradeEffect[];
  color: GradeEffect[];
  clarity: GradeEffect[];
}) {
  return (
    <div className="mt-6 grid gap-4 md:grid-cols-3">
      <Panel title="Cut" data={cut} />
      <Panel title="Color" data={color} />
      <Panel title="Clarity" data={clarity} />
    </div>
  );
}
