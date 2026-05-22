"use client";

import { useState } from "react";
import type { AI3DGenerationResult, AI3DImageAnalysis } from "@/lib/ai3d/types";

type AIExperimentalPanelProps = {
  sourceFile: File | null;
  appliedSummary: string[] | null;
  onApplyRecommendations: (analysis: AI3DImageAnalysis) => void;
};

type APIResult = AI3DGenerationResult & {
  providerConfigured: boolean;
};

type ExternalAIProvider = "meshy" | "tripo" | "other";

const externalProviders: Array<{ value: ExternalAIProvider; label: string }> = [
  { value: "meshy", label: "Meshy" },
  { value: "tripo", label: "Tripo" },
  { value: "other", label: "Autre" }
];

const manualTestSteps = [
  "Ouvrir Meshy, Tripo ou l'outil choisi.",
  "Importer l'image source du medaillon.",
  "Coller le prompt genere.",
  "Lancer la generation dans le service externe.",
  "Exporter en STL ou 3MF si disponible.",
  "Ouvrir le fichier dans Bambu Studio.",
  "Verifier l'echelle, la geometrie, puis slicer uniquement apres controle."
];

const comparisonCriteria = [
  "Silhouette fidele",
  "Trou correct",
  "Fond lisse",
  "Varan reconnaissable",
  "Texte lisible",
  "Plume visible",
  "Marteau visible",
  "Fichier STL/3MF exportable",
  "Ouverture Bambu Studio",
  "Slicing possible"
];

export function AIExperimentalPanel({ sourceFile, appliedSummary, onApplyRecommendations }: AIExperimentalPanelProps) {
  const [result, setResult] = useState<APIResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [externalProvider, setExternalProvider] = useState<ExternalAIProvider>("meshy");
  const [externalPrompt, setExternalPrompt] = useState("");
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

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

  function generateExternalPrompt() {
    const providerLabel = externalProviders.find((provider) => provider.value === externalProvider)?.label ?? "the selected tool";
    setCopyStatus(null);
    setExternalPrompt(
      `Create a 3D printable round keychain medallion from the provided image for ${providerLabel}. Preserve the circular medal shape, the top loop with a clean hole, a flat back, and a watertight solid mesh suitable for FDM 3D printing. Recreate an antique carved metal relief style with a smooth recessed background and raised sculpted details. Keep the central reptile / monitor lizard character recognizable, with visible fingers and body shape. Preserve the hammer and feather as distinct raised elements. Preserve the curved circular text layout if possible, but make it thick enough for FDM printing. Avoid random surface noise, grain, bumps, and unwanted texture on the background. Keep the model robust, not too thin, and export as STL or 3MF if available.`
    );
  }

  async function copyExternalPrompt() {
    if (!externalPrompt) return;

    try {
      await navigator.clipboard.writeText(externalPrompt);
      setCopyStatus("Prompt copie.");
    } catch {
      setCopyStatus("Copie impossible automatiquement. Selectionnez le prompt manuellement.");
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">A configurer</p>
          <h2 className="mt-1 text-lg font-semibold text-ink">Mode IA experimental</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Architecture preparee pour analyser une image et recommander des reglages. OpenAI ne genere pas de STL : la generation reste locale.
          </p>
          <p className="mt-2 max-w-2xl rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Cette analyse envoie l&apos;image a OpenAI si le provider serveur openai_vision est configure. Ne pas envoyer d&apos;image sensible.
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
        <button
          type="button"
          disabled={!result?.analysis}
          onClick={() => {
            if (result?.analysis) {
              onApplyRecommendations(result.analysis);
            }
          }}
          className="rounded-md border border-accent px-4 py-2 text-sm font-semibold text-accent transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
          title={result?.analysis ? "Appliquer ces reglages aux parametres locaux." : "Lancez une analyse structuree avant application."}
        >
          Appliquer les recommandations IA
        </button>
      </div>

      {!sourceFile ? <p className="mt-3 text-sm text-slate-600">Importez une image pour tester le diagnostic IA mock.</p> : null}
      {error ? <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
      {appliedSummary ? (
        <div className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          <p className="font-semibold">Reglages IA appliques</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {appliedSummary.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-2">Le STL n&apos;est pas genere automatiquement. Lancez la generation manuellement apres verification.</p>
        </div>
      ) : null}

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
              {result.analysis ? (
                <StructuredAnalysis analysis={result.analysis} />
              ) : null}
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Aucun diagnostic lance pour le moment.</p>
          )}
        </div>

        <div className="rounded-md border border-slate-200 bg-panel p-4">
          <h3 className="text-sm font-semibold text-ink">Limites et confidentialite</h3>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <p>Le provider mock local n&apos;envoie aucune image a un service externe.</p>
            <p>Avec openai_vision configure cote serveur, l&apos;image est envoyee a OpenAI uniquement apres clic sur Analyser avec IA.</p>
            <p>Aucune cle API ne doit etre exposee dans le navigateur. Tout appel futur passera par une route serveur.</p>
            <p>Tout modele genere devra etre verifie dans Bambu Studio avant slicing.</p>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-md border border-slate-200 bg-panel p-4">
        <h3 className="text-sm font-semibold text-ink">Test IA 3D externe</h3>
        <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Ce test envoie l&apos;image a un service externe si vous l&apos;importez dans Meshy, Tripo ou un autre outil. Ne pas envoyer d&apos;image sensible.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-[220px_1fr]">
          <label className="block text-sm font-medium text-slate-700">
            Outil a comparer
            <select
              value={externalProvider}
              onChange={(event) => {
                setExternalProvider(event.target.value as ExternalAIProvider);
                setCopyStatus(null);
              }}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
            >
              {externalProviders.map((provider) => (
                <option key={provider.value} value={provider.value}>
                  {provider.label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap items-end gap-3">
            <button
              type="button"
              onClick={generateExternalPrompt}
              className="rounded-md border border-accent px-4 py-2 text-sm font-semibold text-accent transition hover:bg-emerald-50"
            >
              Generer un prompt de test IA 3D
            </button>
            <button
              type="button"
              disabled={!externalPrompt}
              onClick={copyExternalPrompt}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:text-slate-400"
            >
              Copier le prompt
            </button>
            {copyStatus ? <p className="text-sm text-slate-600">{copyStatus}</p> : null}
          </div>
        </div>

        {externalPrompt ? (
          <div className="mt-4 rounded-md border border-slate-200 bg-white p-3">
            <h4 className="text-sm font-semibold text-ink">Prompt de test</h4>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{externalPrompt}</p>
          </div>
        ) : null}

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-md border border-slate-200 bg-white p-3">
            <h4 className="text-sm font-semibold text-ink">Etapes de test manuel</h4>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
              {manualTestSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="rounded-md border border-slate-200 bg-white p-3">
            <h4 className="text-sm font-semibold text-ink">Grille de comparaison</h4>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {comparisonCriteria.map((criterion) => (
                <label key={criterion} className="flex items-center gap-2 rounded-md border border-slate-200 px-2 py-2 text-sm text-slate-700">
                  <input type="checkbox" className="h-4 w-4" />
                  <span>{criterion}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function StructuredAnalysis({ analysis }: { analysis: AI3DImageAnalysis }) {
  return (
    <div className="grid gap-3">
      <AnalysisBlock title="Objet detecte" value={analysis.objectType} />
      <AnalysisBlock title="Mode recommande" value={analysis.recommendedMode} />
      <AnalysisBlock title="Forme / contour" value={analysis.useImageContour ? "Utiliser le contour de l'image comme gabarit." : "Contour image non recommande par l'analyse."} />
      <AnalysisBlock title="Trou / accroche" value={analysis.holeDetected ? `Trou detecte, position estimee : ${analysis.holePosition}.` : "Aucun trou detecte clairement."} />
      <AnalysisBlock title="Texte et risque FDM" value={analysis.hasText ? `Texte detecte. Risque FDM : ${analysis.textRiskForFDM}.` : "Pas de texte detecte."} />
      <AnalysisBlock title="Style de relief" value={analysis.recommendedReliefStyle} />
      <AnalysisBlock
        title="Dimensions recommandees"
        value={`Diametre ${analysis.recommendedDiameterMm} mm, base ${analysis.recommendedBaseThicknessMm} mm, relief ${analysis.recommendedReliefDepthMm} mm.`}
      />
      <AnalysisBlock title="Nettoyage recommande" value={`Bruit : ${analysis.noiseCleanup}. Detail minimum : ${analysis.minimumDetailSize}. Fond lisse : ${analysis.smoothBackground ? "oui" : "non"}.`} />
      <div className="rounded-md border border-slate-200 bg-white p-3">
        <h4 className="text-sm font-semibold text-ink">Avertissements</h4>
        {analysis.warnings.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-800">
            {analysis.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-700">Aucun avertissement specifique retourne.</p>
        )}
      </div>
      <div className="rounded-md border border-slate-200 bg-white p-3">
        <h4 className="text-sm font-semibold text-ink">Prompt externe pour IA 3D</h4>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{analysis.suggestedExternalPromptFor3DProvider}</p>
      </div>
    </div>
  );
}

function AnalysisBlock({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      <h4 className="text-sm font-semibold text-ink">{title}</h4>
      <p className="mt-2 break-words text-sm text-slate-700">{value}</p>
    </div>
  );
}
