"use client";

import { useEffect, useMemo, useState } from "react";
import { ConversionSettings } from "@/components/ConversionSettings";
import { AIExperimentalPanel } from "@/components/AIExperimentalPanel";
import { ImageUploader } from "@/components/ImageUploader";
import { Preview3D } from "@/components/Preview3D";
import { createPrintRecommendation } from "@/lib/printRecommendations";
import { imageToHeightField, loadImageBitmap } from "@/lib/imageProcessing";
import { createStlBlob, heightFieldToStl } from "@/lib/stlExport";
import type { AI3DImageAnalysis } from "@/lib/ai3d/types";
import type { ConversionSettings as ConversionSettingsType, HeightField, PrintJob } from "@/lib/types";

const defaultSettings: ConversionSettingsType = {
  conversionMode: "relief",
  targetWidthMm: 80,
  maxHeightMm: 4,
  reliefDepthMm: 2.5,
  invertRelief: false,
  grayscaleMode: true,
  keychainDiameterMm: 60,
  keychainBaseThicknessMm: 2.5,
  useImageContour: true,
  enableOuterRim: true,
  outerRimHeightMm: 0.9,
  enableKeychainHole: true,
  forceKeychainHole: false,
  holePosition: "external_top",
  outerRingDiameterMm: 11,
  innerHoleDiameterMm: 5,
  reliefInsetPercent: 0,
  contrastThreshold: 0.55,
  reliefIntensity: 1.5,
  reliefContrast: 1.35,
  edgeBoost: 0.25,
  strongBasRelief: true,
  reliefStyle: "antique_medal",
  layerCount: 4,
  backgroundHeightMm: 0,
  detailHeightMm: 0.8,
  mainReliefHeightMm: 1.6,
  textContourHeightMm: 2.5,
  layerSeparationStrength: 0.65,
  carvedBackground: true,
  reinforceHighReliefs: true,
  noiseCleanup: "medium",
  smoothBackground: true,
  minimumDetailSize: "medium",
  smoothingPasses: 0,
  flipReliefVertically: false,
  reliefDetail: "high",
  compositeTopText: "Sauriana",
  compositeBottomText: "behavior & more",
  compositeTextSizeMm: 6,
  compositeTextReliefDepthMm: 1.8,
  compositeTopTextRadiusPercent: 72,
  compositeBottomTextRadiusPercent: 72,
  compositeSmoothBackground: true,
  compositeUseCenterImage: true
};

export default function Home() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [settings, setSettings] = useState<ConversionSettingsType>(defaultSettings);
  const [status, setStatus] = useState<PrintJob["status"]>("idle");
  const [heightField, setHeightField] = useState<HeightField | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [generatedFileName, setGeneratedFileName] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [appliedAISummary, setAppliedAISummary] = useState<string[] | null>(null);

  useEffect(() => {
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl, imageUrl]);

  const recommendation = useMemo(() => {
    if (!jobId || !generatedFileName || !heightField) return null;
    return createPrintRecommendation(jobId, generatedFileName, settings, heightField.heightMm);
  }, [generatedFileName, heightField, jobId, settings]);

  function handleFileAccepted(file: File, previewUrl: string) {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setSourceFile(file);
    setImageUrl(previewUrl);
    setFileError(null);
    setGenerationError(null);
    setStatus("idle");
    setHeightField(null);
    setGeneratedFileName(null);
    setJobId(null);
    setAppliedAISummary(null);
    clearDownload();
  }

  function handleFileError(message: string) {
    setFileError(message);
    setStatus("error");
  }

  async function generateStl() {
    if (!sourceFile) {
      setGenerationError("Importez une image avant de generer un STL.");
      return;
    }

    setStatus("processing");
    setGenerationError(null);
    clearDownload();

    try {
      const bitmap = await loadImageBitmap(sourceFile);
      const field = imageToHeightField(bitmap, settings);
      bitmap.close();

      const nextJobId = crypto.randomUUID();
      const safeBaseName = sourceFile.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_") || "image";
      const nextFileName = `print3dlab_${safeBaseName}_${settings.conversionMode}.stl`;
      const stl = heightFieldToStl(field, nextFileName);
      const blob = createStlBlob(stl);

      setHeightField(field);
      setDownloadUrl(URL.createObjectURL(blob));
      setGeneratedFileName(nextFileName);
      setJobId(nextJobId);
      setStatus("success");
    } catch (error) {
      setStatus("error");
      setGenerationError(error instanceof Error ? error.message : "Generation impossible avec cette image.");
    }
  }

  function clearDownload() {
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
    }
    setDownloadUrl(null);
  }

  function applyAIRecommendations(analysis: AI3DImageAnalysis) {
    const hasFDMTextRisk = analysis.hasText && (analysis.textRiskForFDM === "medium" || analysis.textRiskForFDM === "high");
    const recommendedDiameter = Number.isFinite(analysis.recommendedDiameterMm) ? analysis.recommendedDiameterMm : settings.keychainDiameterMm;
    const recommendedBase = Number.isFinite(analysis.recommendedBaseThicknessMm) ? analysis.recommendedBaseThicknessMm : settings.keychainBaseThicknessMm;
    const recommendedRelief = Number.isFinite(analysis.recommendedReliefDepthMm) ? analysis.recommendedReliefDepthMm : settings.reliefDepthMm;
    const guardedDiameter = Math.max(hasFDMTextRisk ? 65 : 20, Math.min(160, recommendedDiameter));
    const guardedBase = Math.max(2.5, Math.min(6, recommendedBase));
    const guardedRelief = Math.max(0.2, Math.min(4, recommendedRelief));
    const isRoundKeychain = analysis.recommendedMode === "round_keychain";
    const nextReliefStyle = analysis.recommendedReliefStyle === "antique_medal" ? "antique_medal" : "progressive";

    setSettings((current) => ({
      ...current,
      conversionMode: isRoundKeychain ? "round_keychain" : current.conversionMode,
      targetWidthMm: guardedDiameter,
      keychainDiameterMm: guardedDiameter,
      keychainBaseThicknessMm: guardedBase,
      reliefDepthMm: guardedRelief,
      maxHeightMm: guardedBase + guardedRelief,
      useImageContour: isRoundKeychain ? true : analysis.useImageContour,
      reliefStyle: nextReliefStyle,
      smoothBackground: analysis.smoothBackground,
      noiseCleanup: analysis.noiseCleanup,
      minimumDetailSize: analysis.minimumDetailSize,
      reliefDetail: "high",
      smoothingPasses: analysis.smoothBackground ? Math.min(current.smoothingPasses, 1) : current.smoothingPasses
    }));

    setGenerationError(null);
    setStatus("idle");
    setHeightField(null);
    setGeneratedFileName(null);
    setJobId(null);
    clearDownload();
    setAppliedAISummary([
      `Mode local : ${isRoundKeychain ? "porte-cles rond / medaillon" : "conserve, recommandation IA : " + analysis.recommendedMode}.`,
      `Diametre applique : ${guardedDiameter} mm${hasFDMTextRisk ? " (minimum 65 mm car texte avec risque FDM)" : ""}.`,
      `Epaisseur de base appliquee : ${guardedBase} mm.`,
      `Relief maximum applique : ${guardedRelief} mm.`,
      `Style de relief : ${nextReliefStyle}.`,
      `Contour image : ${isRoundKeychain || analysis.useImageContour ? "active" : "desactive"}.`,
      `Nettoyage : ${analysis.noiseCleanup}, taille minimale des details : ${analysis.minimumDetailSize}.`
    ]);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">Prototype local STL</p>
        <h1 className="mt-2 text-3xl font-bold text-ink sm:text-4xl">Print3DLab</h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">
          Importez une image 2D, choisissez une transformation simple, generez un STL de base, puis ouvrez-le dans Bambu Studio pour verifier l&apos;echelle, slicer et preparer l&apos;impression.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="space-y-6">
          <ImageUploader imageUrl={imageUrl} fileName={sourceFile?.name ?? null} error={fileError} onFileAccepted={handleFileAccepted} onError={handleFileError} />
          <AIExperimentalPanel sourceFile={sourceFile} appliedSummary={appliedAISummary} onApplyRecommendations={applyAIRecommendations} />
          <ConversionSettings settings={settings} disabled={!sourceFile || status === "processing"} onChange={setSettings} />

          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!sourceFile || status === "processing"}
                onClick={generateStl}
                className="rounded-md bg-accent px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {status === "processing" ? "Generation en cours..." : "Generer le STL"}
              </button>
              {downloadUrl && generatedFileName ? (
                <a
                  href={downloadUrl}
                  download={generatedFileName}
                  className="rounded-md border border-slate-300 px-5 py-3 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent"
                >
                  Telecharger le STL
                </a>
              ) : null}
            </div>

            <StatusMessage status={status} generationError={generationError} warnings={heightField?.warnings ?? []} />
          </section>
        </div>

        <div className="space-y-6">
          <Preview3D heightField={heightField} />
          <RecommendationsPanel recommendation={recommendation} />
        </div>
      </div>
    </main>
  );
}

function StatusMessage({
  status,
  generationError,
  warnings
}: {
  status: PrintJob["status"];
  generationError: string | null;
  warnings: string[];
}) {
  if (generationError) {
    return <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{generationError}</p>;
  }

  if (status === "success") {
    return (
      <div className="mt-4 space-y-2">
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">STL genere. Verifiez toujours le modele dans Bambu Studio avant impression.</p>
        {warnings.map((warning) => (
          <p key={warning} className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {warning}
          </p>
        ))}
      </div>
    );
  }

  if (status === "processing") {
    return <p className="mt-4 rounded-md bg-slate-100 px-3 py-2 text-sm text-slate-700">Traitement local de l&apos;image et generation du STL...</p>;
  }

  return <p className="mt-4 text-sm text-slate-600">Le bouton reste desactive tant qu&apos;aucune image valide n&apos;est importee.</p>;
}

function RecommendationsPanel({ recommendation }: { recommendation: ReturnType<typeof createPrintRecommendation> | null }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-ink">Fiche Bambu Studio</h2>
      {recommendation ? (
        <dl className="mt-4 grid gap-3 text-sm">
          <InfoRow label="Fichier" value={recommendation.fileName} />
          <InfoRow label="Conversion" value={recommendation.modeLabel} />
          <InfoRow label="Dimensions" value={recommendation.dimensions} />
          <InfoRow label="Slicer conseille" value={recommendation.suggestedSlicer} />
          <InfoRow label="Materiau par defaut" value={recommendation.suggestedMaterial} />
          <InfoRow label="Hauteur de couche" value={recommendation.suggestedLayerHeight} />
          <InfoRow label="Orientation" value={recommendation.suggestedOrientation} />
          <div className="rounded-md bg-amber-50 p-3 text-amber-900">{recommendation.warningMessage}</div>
        </dl>
      ) : (
        <p className="mt-3 text-sm text-slate-600">La fiche sera generee apres creation du STL.</p>
      )}
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 border-b border-slate-100 pb-2 sm:grid-cols-[150px_1fr]">
      <dt className="font-medium text-slate-500">{label}</dt>
      <dd className="break-words text-ink">{value}</dd>
    </div>
  );
}
