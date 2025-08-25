"use client";

import React, { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  ArrowUpRight,
  ArrowDownRight,
  Brain,
  GitBranch,
  Sparkles,
  Upload,
  Moon,
  Sun,
} from "lucide-react";

/**
 * V0 Results Dashboard
 * - Pega/edita el JSON con resultados (abajo), y todo se recalcula.
 * - Animaciones con framer-motion, gráficos con Recharts y Tailwind UI.
 * - Ideal para pegar como `app/page.tsx` en un proyecto Next.js con Tailwind.
 */

const INITIAL_DATA = {
  baseline_val: {
    model: "baseline",
    split: "val",
    exact_match: 0.6398601398601399,
    f1_micro: 0.8005952380952381,
    f1_macro: 0.7342422876487694,
    per_class: {
      cardiovascular: 0.8295454545454546,
      hepatorenal: 0.6917293233082706,
      neurological: 0.8926174496644296,
      oncological: 0.5230769230769231,
    },
  },
  baseline_test: {
    model: "baseline",
    split: "test",
    exact_match: 0.6549789621318373,
    f1_micro: 0.8116113744075829,
    f1_macro: 0.7662826651808338,
    per_class: {
      cardiovascular: 0.821917808219178,
      hepatorenal: 0.7251461988304093,
      neurological: 0.8894952251023193,
      oncological: 0.6285714285714286,
    },
  },
  embeddings_val: {
    model: "embeddings",
    split: "val",
    exact_match: 0.7027972027972028,
    f1_micro: 0.8575380359612724,
    f1_macro: 0.8477422783836529,
    per_class: {
      cardiovascular: 0.8795811518324608,
      hepatorenal: 0.8165680473372781,
      neurological: 0.8808664259927798,
      oncological: 0.813953488372093,
    },
  },
  embeddings_test: {
    model: "embeddings",
    split: "test",
    exact_match: 0.6760168302945302,
    f1_micro: 0.8527472527472527,
    f1_macro: 0.8470743773882958,
    per_class: {
      cardiovascular: 0.8450704225352113,
      hepatorenal: 0.8571428571428571,
      neurological: 0.8653295128939829,
      oncological: 0.8207547169811321,
    },
  },
};

const METRICS = [
  { key: "exact_match", label: "Exact Match" },
  { key: "f1_micro", label: "F1 Micro" },
  { key: "f1_macro", label: "F1 Macro" },
];

function pct(n: number | null | undefined): string {
  if (typeof n !== "number" || Number.isNaN(n)) return "–";
  return `${(n * 100).toFixed(1)}%`;
}


function delta(a, b) {
  if (a == null || b == null) return null;
  return b - a; // embeddings - baseline
}

function DeltaBadge({ d }) {
  if (d == null) return null;
  const up = d >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${up
        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
        : "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
        }`}
      title={`${up ? "+" : ""}${(d * 100).toFixed(1)} pts`}
    >
      <Icon className="h-3.5 w-3.5" />
      {(d * 100).toFixed(1)}
    </span>
  );
}

function Card({ children, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={`rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/60 ${className}`}
    >
      {children}
    </motion.div>
  );
}

export default function V0ResultsDashboard() {
  const [raw, setRaw] = useState(JSON.stringify(INITIAL_DATA, null, 2));
  const [data, setData] = useState(INITIAL_DATA);
  const [split, setSplit] = useState("test");
  const [dark, setDark] = useState(true);

  useEffect(() => {
    if (dark) document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
  }, [dark]);

  const baseline = useMemo(
    () => data[`baseline_${split}`] || null,
    [data, split]
  );
  const embed = useMemo(
    () => data[`embeddings_${split}`] || null,
    [data, split]
  );

  const summaryRows = useMemo(() => {
    return METRICS.map((m) => {
      const b = baseline?.[m.key];
      const e = embed?.[m.key];
      return { metric: m.label, baseline: b, embeddings: e, d: delta(b, e) };
    });
  }, [baseline, embed]);

  const perClassKeys = useMemo(() => {
    const keys = new Set();
    if (baseline?.per_class) Object.keys(baseline.per_class).forEach((k) => keys.add(k));
    if (embed?.per_class) Object.keys(embed.per_class).forEach((k) => keys.add(k));
    return Array.from(keys);
  }, [baseline, embed]);

  const perClassData = useMemo(() => {
    return perClassKeys.map((cls) => ({
      class: cls,
      baseline: baseline?.per_class?.[cls] ?? null,
      embeddings: embed?.per_class?.[cls] ?? null,
      delta: delta(baseline?.per_class?.[cls], embed?.per_class?.[cls]),
    }));
  }, [perClassKeys, baseline, embed]);

  const barsSummary = useMemo(() => {
    return METRICS.map((m) => ({
      metric: m.label,
      Baseline: baseline?.[m.key] ?? 0,
      Embeddings: embed?.[m.key] ?? 0,
    }));
  }, [baseline, embed]);

  function tryLoad() {
    try {
      const parsed = JSON.parse(raw);
      setData(parsed);
    } catch (err) {
      alert("JSON inválido. Revisa la sintaxis.");
    }
  }

  const overallDelta = useMemo(() => ({
    exact_match: delta(baseline?.exact_match, embed?.exact_match),
    f1_micro: delta(baseline?.f1_micro, embed?.f1_micro),
    f1_macro: delta(baseline?.f1_macro, embed?.f1_macro),
  }), [baseline, embed]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 p-6 text-slate-900 dark:from-slate-950 dark:to-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <motion.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex items-center gap-3 text-2xl font-bold tracking-tight md:text-3xl"
            >
              <Sparkles className="h-6 w-6" /> V0 Results Dashboard
            </motion.h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Comparador de modelos <span className="font-semibold">baseline</span> vs <span className="font-semibold">embeddings</span> — splits <span className="font-semibold">val</span> y <span className="font-semibold">test</span>.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSplit("val")}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${split === "val"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "bg-white text-slate-900 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                }`}
              title="Validación"
            >
              Val
            </button>
            <button
              onClick={() => setSplit("test")}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${split === "test"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "bg-white text-slate-900 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                }`}
              title="Test"
            >
              Test
            </button>
            <button
              onClick={() => setDark((d) => !d)}
              className="ml-2 inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-medium text-slate-900 shadow-sm transition hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              title="Tema"
            >
              {dark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />} {dark ? "Oscuro" : "Claro"}
            </button>
          </div>
        </div>

        {/* Hero Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          {METRICS.map((m) => (
            <Card key={m.key}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {m.label} — {split}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-2xl font-bold">{pct(embed?.[m.key])}</span>
                    <DeltaBadge d={overallDelta[m.key]} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Embeddings vs Baseline
                  </p>
                </div>
                <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800/80">
                  {m.key === "f1_macro" ? (
                    <Brain className="h-6 w-6" />
                  ) : m.key === "f1_micro" ? (
                    <GitBranch className="h-6 w-6" />
                  ) : (
                    <Sparkles className="h-6 w-6" />
                  )}
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold">Baseline:</span> {pct(baseline?.[m.key])} · <span className="font-semibold">Embeddings:</span> {pct(embed?.[m.key])}
              </div>
            </Card>
          ))}
        </div>

        {/* Summary Bars */}
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Resumen por métrica</h2>
            <span className="text-xs text-slate-500">Comparación directa</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer>
              <BarChart data={barsSummary}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} width={40} />
                <Tooltip formatter={(v) => `${(v * 100).toFixed(1)}%`} />
                <Legend />
                <Bar dataKey="Baseline" fill="#94a3b8" radius={[8, 8, 0, 0]} />
                <Bar dataKey="Embeddings" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Per-class table + chart */}
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">F1 por clase ({split})</h2>
              <span className="text-xs text-slate-500">Más alto es mejor</span>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer>
                <BarChart data={perClassData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="class" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} width={40} />
                  <Tooltip formatter={(v) => `${(v * 100).toFixed(1)}%`} />
                  <Legend />
                  <Bar dataKey="baseline" name="Baseline" fill="#a78bfa" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="embeddings" name="Embeddings" fill="#22c55e" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Tabla (Δ Embeddings − Baseline)</h2>
              <span className="text-xs text-slate-500">ordenado por mejora</span>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
                <thead className="bg-slate-50/60 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Clase</th>
                    <th className="px-3 py-2 text-left font-medium">Baseline</th>
                    <th className="px-3 py-2 text-left font-medium">Embeddings</th>
                    <th className="px-3 py-2 text-left font-medium">Δ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {perClassData
                    .slice()
                    .sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0))
                    .map((row) => (
                      <tr key={row.class} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-2 capitalize">{row.class}</td>
                        <td className="px-3 py-2">{pct(row.baseline)}</td>
                        <td className="px-3 py-2">{pct(row.embeddings)}</td>
                        <td className="px-3 py-2">
                          <DeltaBadge d={row.delta} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* JSON Loader */}
        <Card>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base font-semibold">Carga tu JSON</h2>
            <span className="text-xs text-slate-500">mismo formato que el ejemplo</span>
          </div>
          <div className="grid gap-4 md:grid-cols-[1fr_auto]">
            <textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              className="h-56 w-full resize-none rounded-xl border border-slate-200 bg-slate-50/60 p-3 font-mono text-xs outline-none focus:ring-2 focus:ring-sky-400 dark:border-slate-800 dark:bg-slate-900/60"
              spellCheck={false}
            />
            <div className="flex flex-col gap-3">
              <button
                onClick={tryLoad}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-400"
              >
                <Upload className="h-4 w-4" /> Cargar JSON
              </button>
              <button
                onClick={() => setRaw(JSON.stringify(data, null, 2))}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 font-medium text-slate-900 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Formatear actual
              </button>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Tip: si solo tienes otra pareja de modelos (p. ej., `clfA_*` y `clfB_*`), renómbralos internamente como <code>baseline_*</code> y <code>embeddings_*</code> antes de pegar.
          </p>
        </Card>

        {/* Insight callout */}
        <Card className="bg-gradient-to-r from-emerald-50 to-sky-50 dark:from-emerald-950/30 dark:to-sky-950/30">
          <h3 className="mb-2 text-lg font-semibold">Insights rápidos</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
            <li>
              En <b>{split}</b>, <b>Embeddings</b> supera a <b>Baseline</b> en las 3 métricas globales (Exact Match, F1 Micro y F1 Macro).
            </li>
            <li>
              La mayor ganancia por clase suele estar en <b>Oncological</b> (revisa la tabla a la derecha). También hay mejoras sólidas en <b>Hepatorenal</b>.
            </li>
            <li>
              F1 Macro alto indica desempeño más equilibrado entre clases. Observa cómo sube respecto al baseline.
            </li>
          </ul>
        </Card>

        <footer className="pb-10 pt-2 text-center text-xs text-slate-500">
          Hecho con ❤️ para dashboards de evaluación. Ajusta colores, tipografías y copia libremente.
        </footer>
      </div>
    </div>
  );
}
