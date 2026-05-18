"use client";

import { useState } from "react";
import type { AI3DGenerationResult } from "@/lib/ai3d/types";

type AIExperimentalPanelProps = {
  sourceFile: File | null;
};

type APIResult = AI3DGenerationResult & {
  providerConfigured: boolean;
};

export function AIExperimentalPanel({ sourceFile }: AIExperimentalPanelProps) {
  const [result, setResult] = useState<APIResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyzeWithAI() {
    setIsAnalyzing(true);
    setError(null);

    try {
      const formData = new FormData();
      if (sourceFile) {
        formData.append("image", sourceFile);
      }

      const response = await fetch("/api/ai3d/analyze", {
        method: "POST",
        body: formData
      });

      if (!response.ok) {
        throw new Error("Analyse IA indisponible.");
      }

      setResult((await response.json()) as APIResult);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Analyse IA impossible.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">A configurer</p>
          <h2 className="mt-1 text-lg font-semibold text-ink">Mode IA experimental</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Architecture preparee pour une future analyse image vers 3D. Le provider actuel est un mock local sans appel externe.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!sourceFile || isAnalyzing}
          onClick={analyzeWithAI}
          className="rounded-md border border-accent px-4 py-2 text-sm font-semibold text-accent transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
        >
          {isAnalyzing ? "Analyse IA..." : "Analyser avec IA"}
        </button>
        <button
          type="button"
          disabled
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-400"
          title="Aucun provider IA 3D reel n'est configure."
        >
          Generer avec IA 3D
        </button>
      </div>

      {!sourceFile ? <p className="mt-3 text-sm text-slate-600">Importez une image pour tester le diagnostic IA mock.</p> : null}
      {error ? <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-md border border-slate-200 bg-panel p-4">
          <h3 className="text-sm font-semibold text-ink">Diagnostic IA</h3>
          {result ? (
            <div className="mt-3 space-y-3 text-sm text-slate-700">
              <p>{result.diagnostic}</p>
              <ul className="list-disc space-y-1 pl-5">
                {result.recommendations.map((recommendation) => (
                  <li key={recommendation}>{recommendation}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Aucun diagnostic lance pour le moment.</p>
          )}
        </div>

        <div className="rounded-md border border-slate-200 bg-panel p-4">
          <h3 className="text-sm font-semibold text-ink">Limites et confidentialite</h3>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <p>Aucun fournisseur IA reel n&apos;est appele dans cette version.</p>
            <p>Si un provider externe est active plus tard, les images pourront etre envoyees a ce fournisseur uniquement apres configuration serveur explicite.</p>
            <p>Aucune cle API ne doit etre exposee dans le navigateur. Tout appel futur passera par une route serveur.</p>
            <p>Tout modele genere devra etre verifie dans Bambu Studio avant slicing.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
