import type { ConversionMode, ConversionSettings, PrintRecommendation } from "./types";

export function createPrintRecommendation(
  printJobId: string,
  fileName: string,
  settings: ConversionSettings,
  heightMm: number
): PrintRecommendation & { fileName: string; dimensions: string; modeLabel: string } {
  const modeLabel = conversionModeLabel(settings.conversionMode);
  const widthMm = settings.conversionMode === "round_keychain" || settings.conversionMode === "composite_medallion" ? settings.keychainDiameterMm : settings.targetWidthMm;
  const maxHeightMm =
    settings.conversionMode === "round_keychain" || settings.conversionMode === "composite_medallion"
      ? Math.max(settings.keychainBaseThicknessMm + maxReliefHeightAboveBase(settings), settings.keychainBaseThicknessMm + settings.outerRimHeightMm)
      : settings.maxHeightMm;

  return {
    id: crypto.randomUUID(),
    printJobId,
    fileName,
    dimensions: `${widthMm} x ${heightMm.toFixed(1)} x ${maxHeightMm.toFixed(1)} mm`,
    modeLabel,
    suggestedSlicer: "Bambu Studio",
    suggestedMaterial: suggestedMaterial(settings),
    suggestedLayerHeight: settings.conversionMode === "lithophane" ? "0,16 mm" : "0,20 mm",
    suggestedOrientation: suggestedOrientation(settings.conversionMode),
    warningMessage: warningMessage(settings),
    createdAt: new Date()
  };
}

function maxReliefHeightAboveBase(settings: ConversionSettings): number {
  if (settings.conversionMode === "composite_medallion") {
    return Math.max(settings.reliefDepthMm, settings.compositeTextReliefDepthMm);
  }

  if (settings.conversionMode !== "round_keychain" || settings.reliefStyle !== "antique_medal") {
    return settings.reliefDepthMm;
  }

  return Math.max(settings.reliefDepthMm, settings.backgroundHeightMm, settings.detailHeightMm, settings.mainReliefHeightMm, settings.textContourHeightMm);
}

function suggestedMaterial(settings: ConversionSettings): string {
  if ((settings.conversionMode === "round_keychain" && settings.reliefStyle === "antique_medal") || settings.conversionMode === "composite_medallion") {
    return "PLA gris anthracite, gris metal ou filament effet metal";
  }

  return "PLA";
}

function warningMessage(settings: ConversionSettings): string {
  const base = "Ouvrir le STL dans Bambu Studio, verifier l'echelle et l'orientation, slicer, puis generer le G-code uniquement apres verification.";

  if ((settings.conversionMode === "round_keychain" && settings.reliefStyle === "antique_medal") || settings.conversionMode === "composite_medallion") {
    return `${base} Pour un effet medaille, tester une finition manuelle avec lavis noir dans les creux et brossage a sec argent. Une impression multicolore par hauteur peut aussi etre testee si disponible.`;
  }

  return base;
}

export function conversionModeLabel(mode: ConversionMode): string {
  if (mode === "round_keychain") {
    return "Porte-cles rond / medaillon";
  }

  if (mode === "composite_medallion") {
    return "Medaillon compose";
  }

  if (mode === "logo_plate") {
    return "Plaque / logo extrude";
  }

  if (mode === "lithophane") {
    return "Lithophane simple";
  }

  return "Relief plat type medaillon";
}

function suggestedOrientation(mode: ConversionMode): string {
  if (mode === "lithophane") {
    return "Debout ou a plat selon le rendu souhaite, a verifier dans le slicer.";
  }

  if (mode === "round_keychain" || mode === "composite_medallion") {
    return "A plat sur la face inferieure, relief vers le haut. Verifier que l'oreille d'accroche et le trou restent propres apres slicing.";
  }

  return "A plat sur la face inferieure, relief vers le haut.";
}
