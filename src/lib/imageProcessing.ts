import type { ConversionSettings, HeightField } from "./types";

export const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
export const SUPPORTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SAMPLE_WIDTH = 96;

export function validateImageFile(file: File): string | null {
  if (!SUPPORTED_IMAGE_TYPES.includes(file.type)) {
    return "Format non supporte. Importez une image PNG, JPG, JPEG ou WEBP.";
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return "Image trop lourde pour cette V1. Limite actuelle : 6 Mo.";
  }

  return null;
}

export async function loadImageBitmap(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error("Image incompatible ou illisible.");
  }
}

export function imageToHeightField(
  image: ImageBitmap,
  settings: ConversionSettings
): HeightField {
  if (image.width < 32 || image.height < 32) {
    throw new Error("Image trop petite. Utilisez une image d'au moins 32 x 32 pixels.");
  }

  if (settings.conversionMode === "round_keychain") {
    return imageToRoundKeychainHeightField(image, settings);
  }

  if (settings.conversionMode === "composite_medallion") {
    return imageToCompositeMedallionHeightField(image, settings);
  }

  const aspectRatio = image.height / image.width;
  const widthSegments = Math.min(MAX_SAMPLE_WIDTH, Math.max(24, Math.round(settings.targetWidthMm)));
  const heightSegments = Math.max(12, Math.round(widthSegments * aspectRatio));
  const widthMm = settings.targetWidthMm;
  const heightMm = Math.max(8, widthMm * aspectRatio);

  const canvas = document.createElement("canvas");
  canvas.width = widthSegments;
  canvas.height = heightSegments;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("Impossible de lire l'image dans le navigateur.");
  }

  context.drawImage(image, 0, 0, widthSegments, heightSegments);
  const pixels = context.getImageData(0, 0, widthSegments, heightSegments).data;
  const luminances: number[] = [];
  let minLum = 1;
  let maxLum = 0;

  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index] / 255;
    const green = pixels[index + 1] / 255;
    const blue = pixels[index + 2] / 255;
    const alpha = pixels[index + 3] / 255;
    const luminance = alpha * (0.2126 * red + 0.7152 * green + 0.0722 * blue) + (1 - alpha);
    luminances.push(luminance);
    minLum = Math.min(minLum, luminance);
    maxLum = Math.max(maxLum, luminance);
  }

  const contrastRange = Math.max(0.0001, maxLum - minLum);
  const lowContrast = contrastRange < 0.18;
  const baseThickness = Math.max(0.8, settings.maxHeightMm - settings.reliefDepthMm);
  const values: number[][] = [];

  for (let y = 0; y < heightSegments; y += 1) {
    const row: number[] = [];

    for (let x = 0; x < widthSegments; x += 1) {
      const rawLum = luminances[y * widthSegments + x];
      const normalized = settings.grayscaleMode ? (rawLum - minLum) / contrastRange : rawLum > 0.5 ? 1 : 0;
      const mapped = settings.invertRelief ? 1 - normalized : normalized;
      row.push(heightForMode(mapped, baseThickness, settings));
    }

    values.push(row);
  }

  return {
    widthSegments,
    heightSegments,
    widthMm,
    heightMm,
    minZ: 0,
    maxZ: settings.maxHeightMm,
    values,
    lowContrast,
    highDetail: false,
    warnings: lowContrast ? ["Contraste faible detecte : le relief peut etre peu lisible."] : []
  };
}

function imageToCompositeMedallionHeightField(image: ImageBitmap, settings: ConversionSettings): HeightField {
  const segments = 192;
  const diameterMm = settings.keychainDiameterMm;
  const radius = diameterMm / 2;
  const baseThickness = Math.max(2.5, settings.keychainBaseThicknessMm);
  const textRelief = Math.max(0.5, settings.compositeTextReliefDepthMm);
  const centerRelief = Math.min(2.2, Math.max(0.6, settings.reliefDepthMm));
  const rimWidthMm = Math.max(2, diameterMm * 0.045);
  const rimHeight = baseThickness + Math.max(0.8, settings.outerRimHeightMm);
  const maxModelHeight = baseThickness + Math.max(textRelief, centerRelief, settings.outerRimHeightMm);
  const holeRadius = Math.max(1.8, settings.innerHoleDiameterMm / 2);
  const bossRadius = Math.max(holeRadius + 2, settings.outerRingDiameterMm / 2);
  const externalOverlapMm = Math.max(bossRadius * 0.38, 2.2);
  const topExtraMm = Math.max(0, bossRadius * 2 - externalOverlapMm);
  const fieldHeightMm = diameterMm + topExtraMm;
  const topY = radius + topExtraMm;
  const bottomY = -radius;
  const holeCenterY = radius + bossRadius - externalOverlapMm;
  const stepMm = diameterMm / (segments - 1);
  const yStepMm = fieldHeightMm / (segments - 1);
  const centerImageRadius = radius * 0.42;
  const textMap = renderCompositeTextMap(settings, segments);
  const centerMap = settings.compositeUseCenterImage ? renderCenterReliefMap(image, segments) : null;
  const values: number[][] = [];
  const mask: boolean[][] = [];

  for (let y = 0; y < segments; y += 1) {
    const valueRow: number[] = [];
    const maskRow: boolean[] = [];

    for (let x = 0; x < segments; x += 1) {
      const px = -radius + x * stepMm;
      const py = topY - y * yStepMm;
      const distance = Math.hypot(px, py);
      const holeDistance = Math.hypot(px, py - holeCenterY);
      const insideDisk = distance <= radius;
      const insideBoss = holeDistance <= bossRadius;
      const insideHole = holeDistance <= holeRadius;
      const insideShape = (insideDisk || insideBoss) && !insideHole;
      const insideRim = insideDisk && distance >= radius - rimWidthMm;
      let height = baseThickness;

      if (insideRim || (insideBoss && !insideHole)) {
        height = rimHeight;
      }

      if (insideDisk && settings.compositeSmoothBackground) {
        height = Math.max(height, baseThickness);
      }

      const textAlpha = textMap[y][x];
      if (insideDisk && textAlpha > 0.08) {
        height = Math.max(height, baseThickness + textAlpha * textRelief);
      }

      if (centerMap && insideDisk && distance <= centerImageRadius && textAlpha < 0.1) {
        const centerValue = centerMap[y][x];
        if (centerValue > 0.08) {
          height = Math.max(height, baseThickness + centerValue * centerRelief);
        }
      }

      valueRow.push(Math.min(maxModelHeight, height));
      maskRow.push(insideShape);
    }

    values.push(valueRow);
    mask.push(maskRow);
  }

  return {
    widthSegments: segments,
    heightSegments: segments,
    widthMm: diameterMm,
    heightMm: fieldHeightMm,
    minZ: 0,
    maxZ: maxModelHeight,
    values,
    mask,
    lowContrast: false,
    highDetail: true,
    warnings: [
      "Mode medaillon compose : le texte est reconstruit localement en relief canvas, pas en typographie vectorielle 3D professionnelle.",
      "Le motif central reste une simplification de l'image source pour limiter le bruit du STL.",
      "Verifier le STL dans Bambu Studio avant slicing et impression."
    ]
  };
}

function renderCompositeTextMap(settings: ConversionSettings, segments: number): number[][] {
  const canvas = document.createElement("canvas");
  canvas.width = segments;
  canvas.height = segments;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("Impossible de generer le texte du medaillon.");
  }

  context.clearRect(0, 0, segments, segments);
  context.fillStyle = "white";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `700 ${Math.max(12, Math.round(settings.compositeTextSizeMm * 2.7))}px Arial, sans-serif`;
  drawArcText(context, settings.compositeTopText, segments / 2, segments / 2, (segments * settings.compositeTopTextRadiusPercent) / 200, -Math.PI * 0.82, -Math.PI * 0.18, false);
  drawArcText(context, settings.compositeBottomText, segments / 2, segments / 2, (segments * settings.compositeBottomTextRadiusPercent) / 200, Math.PI * 0.18, Math.PI * 0.82, true);

  const pixels = context.getImageData(0, 0, segments, segments).data;
  const map: number[][] = [];

  for (let y = 0; y < segments; y += 1) {
    const row: number[] = [];
    for (let x = 0; x < segments; x += 1) {
      row.push(pixels[(y * segments + x) * 4 + 3] / 255);
    }
    map.push(row);
  }

  return dilateValues(map, 1);
}

function drawArcText(context: CanvasRenderingContext2D, text: string, centerX: number, centerY: number, radiusPx: number, startAngle: number, endAngle: number, reverse: boolean): void {
  const letters = text.trim().split("");
  if (letters.length === 0) return;

  const total = Math.max(1, letters.length - 1);
  const ordered = reverse ? [...letters].reverse() : letters;

  ordered.forEach((letter, index) => {
    const t = total === 0 ? 0.5 : index / total;
    const angle = startAngle + (endAngle - startAngle) * t;
    const x = centerX + Math.cos(angle) * radiusPx;
    const y = centerY + Math.sin(angle) * radiusPx;

    context.save();
    context.translate(x, y);
    context.rotate(angle + Math.PI / 2 + (reverse ? Math.PI : 0));
    context.fillText(letter, 0, 0);
    context.restore();
  });
}

function renderCenterReliefMap(image: ImageBitmap, segments: number): number[][] {
  const canvas = document.createElement("canvas");
  canvas.width = segments;
  canvas.height = segments;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("Impossible de lire l'image centrale.");
  }

  const size = Math.round(segments * 0.52);
  const offset = Math.round((segments - size) / 2);
  context.clearRect(0, 0, segments, segments);
  context.drawImage(image, offset, offset, size, size);
  const pixels = context.getImageData(0, 0, segments, segments).data;
  const values: number[][] = [];
  const alphas: number[][] = [];
  let minLum = 1;
  let maxLum = 0;

  for (let y = 0; y < segments; y += 1) {
    const row: number[] = [];
    const alphaRow: number[] = [];
    for (let x = 0; x < segments; x += 1) {
      const index = (y * segments + x) * 4;
      const alpha = pixels[index + 3] / 255;
      const luminance = 0.2126 * (pixels[index] / 255) + 0.7152 * (pixels[index + 1] / 255) + 0.0722 * (pixels[index + 2] / 255);
      row.push(luminance);
      alphaRow.push(alpha);
      if (alpha > 0.08) {
        minLum = Math.min(minLum, luminance);
        maxLum = Math.max(maxLum, luminance);
      }
    }
    values.push(row);
    alphas.push(alphaRow);
  }

  const range = Math.max(0.0001, maxLum - minLum);
  let normalized = normalizeAndSmooth(values, alphas, minLum, range, 2);
  normalized = edgeAwareSmooth(normalized, alphas, 0.2);

  return normalized.map((row, y) =>
    row.map((value, x) => {
      const dx = x - segments / 2;
      const dy = y - segments / 2;
      if (Math.hypot(dx, dy) > segments * 0.26 || alphas[y][x] <= 0.08) return 0;
      const contrasted = value > 0.52 ? Math.min(1, (value - 0.35) * 1.35) : 0;
      return contrasted;
    })
  );
}

function dilateValues(values: number[][], passes: number): number[][] {
  let current = values.map((row) => [...row]);

  for (let pass = 0; pass < passes; pass += 1) {
    current = current.map((row, y) =>
      row.map((value, x) => {
        let max = value;
        for (let oy = -1; oy <= 1; oy += 1) {
          for (let ox = -1; ox <= 1; ox += 1) {
            max = Math.max(max, current[y + oy]?.[x + ox] ?? 0);
          }
        }
        return max;
      })
    );
  }

  return current;
}

function imageToRoundKeychainHeightField(image: ImageBitmap, settings: ConversionSettings): HeightField {
  if (settings.useImageContour) {
    const contourField = imageToContourKeychainHeightField(image, settings);
    if (contourField) {
      return contourField;
    }

    return imageToGeneratedKeychainHeightField(image, settings, [
      "Transparence exploitable absente ou contour impossible a detecter : fallback en medaillon genere."
    ]);
  }

  return imageToGeneratedKeychainHeightField(image, settings);
}

function imageToGeneratedKeychainHeightField(image: ImageBitmap, settings: ConversionSettings, extraWarnings: string[] = []): HeightField {
  const detailConfig = detailConfigFor(settings.reliefDetail);
  const segments = detailConfig.segments;
  const diameterMm = settings.keychainDiameterMm;
  const radius = diameterMm / 2;
  const baseThickness = Math.max(1, settings.keychainBaseThicknessMm);
  const rimWidthMm = Math.max(1.4, diameterMm * 0.045);
  const rimHeight = baseThickness + Math.max(0, settings.outerRimHeightMm);
  const reliefMaxHeight = baseThickness + maxReliefHeightAboveBase(settings);
  const maxModelHeight = Math.max(reliefMaxHeight, rimHeight);
  const holeRadius = settings.enableKeychainHole ? Math.max(1, settings.innerHoleDiameterMm / 2) : 0;
  const bossRadius = settings.enableKeychainHole ? Math.max(holeRadius + 1.2, settings.outerRingDiameterMm / 2) : 0;
  const externalHole = settings.enableKeychainHole && settings.holePosition === "external_top";
  const externalOverlapMm = externalHole ? Math.max(bossRadius * 0.38, 2.2) : 0;
  const topExtraMm = externalHole ? Math.max(0, bossRadius * 2 - externalOverlapMm) : 0;
  const fieldHeightMm = diameterMm + topExtraMm;
  const topY = radius + topExtraMm;
  const bottomY = -radius;
  const holeCenterY = settings.enableKeychainHole
    ? externalHole
      ? radius + bossRadius - externalOverlapMm
      : radius - Math.max(bossRadius + 1.6, radius * 0.18)
    : 0;

  const canvas = document.createElement("canvas");
  canvas.width = segments;
  canvas.height = segments;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("Impossible de lire l'image dans le navigateur.");
  }

  context.drawImage(image, 0, 0, segments, segments);
  const pixels = context.getImageData(0, 0, segments, segments).data;
  const luminances: number[][] = [];
  const alphas: number[][] = [];
  let minLum = 1;
  let maxLum = 0;

  for (let y = 0; y < segments; y += 1) {
    const lumRow: number[] = [];
    const alphaRow: number[] = [];

    for (let x = 0; x < segments; x += 1) {
      const index = (y * segments + x) * 4;
      const red = pixels[index] / 255;
      const green = pixels[index + 1] / 255;
      const blue = pixels[index + 2] / 255;
      const alpha = pixels[index + 3] / 255;
      const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      lumRow.push(luminance);
      alphaRow.push(alpha);

      if (alpha > 0.08) {
        minLum = Math.min(minLum, luminance);
        maxLum = Math.max(maxLum, luminance);
      }
    }

    luminances.push(lumRow);
    alphas.push(alphaRow);
  }

  const contrastRange = Math.max(0.0001, maxLum - minLum);
  const lowContrast = contrastRange < 0.18;
  const effectiveSmoothing = Math.max(0, settings.smoothingPasses + detailConfig.smoothingAdjustment);
  const normalized = prepareReliefMap(normalizeAndSmooth(luminances, alphas, minLum, contrastRange, effectiveSmoothing), alphas, settings);
  const highDetail = detectFineDetails(normalized, alphas);
  const mask: boolean[][] = [];
  const values: number[][] = [];
  const stepMm = diameterMm / (segments - 1);
  const yStepMm = fieldHeightMm / (segments - 1);
  const reliefRadius = Math.max(0, radius - rimWidthMm - 0.6);

  for (let y = 0; y < segments; y += 1) {
    const maskRow: boolean[] = [];
    const valueRow: number[] = [];

    for (let x = 0; x < segments; x += 1) {
      const px = -radius + x * stepMm;
      const py = topY - y * yStepMm;
      const distanceFromCenter = Math.hypot(px, py);
      const distanceFromHole = settings.enableKeychainHole ? Math.hypot(px, py - holeCenterY) : Number.POSITIVE_INFINITY;
      const insideDisk = distanceFromCenter <= radius;
      const insideExternalBoss = externalHole && distanceFromHole <= bossRadius;
      const insideHole = settings.enableKeychainHole && distanceFromHole <= holeRadius;
      const insideShape = insideDisk || insideExternalBoss;
      const insideRim = settings.enableOuterRim && insideDisk && distanceFromCenter >= radius - rimWidthMm;
      const insideBoss = settings.enableKeychainHole && distanceFromHole <= bossRadius && distanceFromHole > holeRadius;
      const sourceY = sourceYForRelief(segments, topY, bottomY, py, settings.flipReliefVertically);
      const activeAlpha = alphas[sourceY]?.[x] > 0.08;
      const canReceiveRelief = insideDisk && distanceFromCenter <= reliefRadius && !insideBoss && activeAlpha;

      let height = baseThickness;
      if (insideRim || insideBoss) {
        height = rimHeight;
      } else if (canReceiveRelief) {
        height = mapReliefHeight(normalized, sourceY, x, baseThickness, settings, detailConfig.contrastPower);
      }

      maskRow.push(insideShape && !insideHole);
      valueRow.push(Math.min(maxModelHeight, height));
    }

    mask.push(maskRow);
    values.push(valueRow);
  }

  const warnings = [
    ...extraWarnings,
    ...(settings.reliefStyle === "antique_medal" ? ["Le style medaille ancienne simplifie l'image en niveaux de hauteur et ne reproduit pas parfaitement tous les degrades."] : []),
    ...(settings.noiseCleanup === "strong" ? ["Un nettoyage trop fort peut supprimer des petits details utiles."] : []),
    ...(strongReliefWarning(settings) ? ["Un relief trop fort peut rendre le STL plus rugueux et moins fidele aux details fins."] : []),
    "Les textes fins issus d'une image peuvent rester illisibles en FDM. Preferer un texte vectorise ou plus epais.",
    ...(settings.reliefDetail === "high" ? ["Detail eleve : le STL sera plus lourd et la generation peut etre plus lente."] : []),
    ...(lowContrast ? ["Contraste faible detecte : le relief du medaillon peut etre peu lisible."] : []),
    ...(highDetail ? ["Image tres detaillee : le relief est simplifie pour limiter le bruit du STL."] : [])
  ];

  return {
    widthSegments: segments,
    heightSegments: segments,
    widthMm: diameterMm,
    heightMm: fieldHeightMm,
    minZ: 0,
    maxZ: maxModelHeight,
    values,
    mask,
    lowContrast,
    highDetail,
    warnings
  };
}

function imageToContourKeychainHeightField(image: ImageBitmap, settings: ConversionSettings): HeightField | null {
  const detailConfig = detailConfigFor(settings.reliefDetail);
  const source = readImagePixels(image, Math.min(1024, Math.max(image.width, image.height)));
  const bbox = findOpaqueBoundingBox(source.alphas);

  if (!bbox) {
    return null;
  }

  const opaqueCoverage = countOpaquePixels(source.alphas) / (source.width * source.height);
  if (opaqueCoverage > 0.985) {
    return null;
  }

  const cropWidth = bbox.maxX - bbox.minX + 1;
  const cropHeight = bbox.maxY - bbox.minY + 1;
  const aspectRatio = cropHeight / cropWidth;
  const longestSegments = detailConfig.segments;
  const widthSegments = aspectRatio >= 1 ? Math.max(48, Math.round(longestSegments / aspectRatio)) : longestSegments;
  const heightSegments = aspectRatio >= 1 ? longestSegments : Math.max(48, Math.round(longestSegments * aspectRatio));
  const widthMm = aspectRatio >= 1 ? settings.keychainDiameterMm / aspectRatio : settings.keychainDiameterMm;
  const heightMm = aspectRatio >= 1 ? settings.keychainDiameterMm : settings.keychainDiameterMm * aspectRatio;
  const baseThickness = Math.max(1, settings.keychainBaseThicknessMm);
  const maxModelHeight = baseThickness + maxReliefHeightAboveBase(settings);

  const canvas = document.createElement("canvas");
  canvas.width = widthSegments;
  canvas.height = heightSegments;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("Impossible de lire l'image dans le navigateur.");
  }

  context.drawImage(
    source.canvas,
    bbox.minX,
    bbox.minY,
    cropWidth,
    cropHeight,
    0,
    0,
    widthSegments,
    heightSegments
  );

  const pixels = context.getImageData(0, 0, widthSegments, heightSegments).data;
  const luminances: number[][] = [];
  const alphas: number[][] = [];
  let minLum = 1;
  let maxLum = 0;

  for (let y = 0; y < heightSegments; y += 1) {
    const lumRow: number[] = [];
    const alphaRow: number[] = [];

    for (let x = 0; x < widthSegments; x += 1) {
      const index = (y * widthSegments + x) * 4;
      const alpha = pixels[index + 3] / 255;
      const luminance = 0.2126 * (pixels[index] / 255) + 0.7152 * (pixels[index + 1] / 255) + 0.0722 * (pixels[index + 2] / 255);
      lumRow.push(luminance);
      alphaRow.push(alpha);

      if (alpha > 0.08) {
        minLum = Math.min(minLum, luminance);
        maxLum = Math.max(maxLum, luminance);
      }
    }

    luminances.push(lumRow);
    alphas.push(alphaRow);
  }

  const contrastRange = Math.max(0.0001, maxLum - minLum);
  const lowContrast = contrastRange < 0.18;
  const effectiveSmoothing = Math.max(0, settings.reliefDetail === "high" ? Math.min(settings.smoothingPasses, 1) : settings.smoothingPasses + detailConfig.smoothingAdjustment);
  const normalized = prepareReliefMap(normalizeAndSmooth(luminances, alphas, minLum, contrastRange, effectiveSmoothing), alphas, settings);
  const highDetail = detectFineDetails(normalized, alphas);
  const mask: boolean[][] = [];
  const values: number[][] = [];
  const insetPixels = Math.round((Math.min(widthSegments, heightSegments) * settings.reliefInsetPercent) / 100);
  const reliefMask = insetPixels > 0 ? erodeMask(alphas, insetPixels) : null;
  const hole = settings.forceKeychainHole ? forcedHole(widthSegments, heightSegments, settings) : null;

  for (let modelY = 0; modelY < heightSegments; modelY += 1) {
    const sourceY = settings.flipReliefVertically ? modelY : heightSegments - 1 - modelY;
    const maskRow: boolean[] = [];
    const valueRow: number[] = [];

    for (let x = 0; x < widthSegments; x += 1) {
      const opaque = alphas[sourceY][x] > 0.08;
      const insideForcedHole = hole ? Math.hypot(x - hole.x, sourceY - hole.y) <= hole.radius : false;
      const active = opaque && !insideForcedHole;
      const canReceiveRelief = active && (!reliefMask || reliefMask[sourceY][x]);
      let height = baseThickness;

      if (canReceiveRelief) {
        height = mapReliefHeight(normalized, sourceY, x, baseThickness, settings, detailConfig.contrastPower);
      }

      maskRow.push(active);
      valueRow.push(Math.min(maxModelHeight, height));
    }

    mask.push(maskRow);
    values.push(valueRow);
  }

  const transparentHoleDetected = detectInternalTransparentArea(alphas);
  const warnings = [
    "Contour image actif : la transparence de l'image sert de gabarit, sans second medaillon genere.",
    ...(!transparentHoleDetected && !settings.forceKeychainHole ? ["Aucun trou transparent interne detecte. Activez 'Forcer trou d'accroche' si le STL doit etre perce."] : []),
    ...(settings.reliefStyle === "antique_medal" ? ["Le style medaille ancienne simplifie l'image en niveaux de hauteur et ne reproduit pas parfaitement tous les degrades."] : []),
    ...(settings.noiseCleanup === "strong" ? ["Un nettoyage trop fort peut supprimer des petits details utiles."] : []),
    ...(strongReliefWarning(settings) ? ["Un relief trop fort peut rendre le STL plus rugueux et moins fidele aux details fins."] : []),
    "Les textes fins issus d'une image peuvent rester illisibles en FDM. Preferer un texte vectorise ou plus epais.",
    ...(settings.reliefDetail === "high" ? ["Detail eleve : le STL sera plus lourd et la generation peut etre plus lente."] : []),
    ...(lowContrast ? ["Contraste faible detecte : le relief du medaillon peut etre peu lisible."] : []),
    ...(highDetail ? ["Image tres detaillee : le relief est simplifie pour limiter le bruit du STL."] : [])
  ];

  return {
    widthSegments,
    heightSegments,
    widthMm,
    heightMm,
    minZ: 0,
    maxZ: maxModelHeight,
    values,
    mask,
    lowContrast,
    highDetail,
    warnings
  };
}

function readImagePixels(image: ImageBitmap, maxSide: number): { canvas: HTMLCanvasElement; width: number; height: number; alphas: number[][] } {
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("Impossible de lire l'image dans le navigateur.");
  }

  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  const alphas: number[][] = [];

  for (let y = 0; y < height; y += 1) {
    const row: number[] = [];
    for (let x = 0; x < width; x += 1) {
      row.push(pixels[(y * width + x) * 4 + 3] / 255);
    }
    alphas.push(row);
  }

  return { canvas, width, height, alphas };
}

function findOpaqueBoundingBox(alphas: number[][]): { minX: number; minY: number; maxX: number; maxY: number } | null {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < alphas.length; y += 1) {
    for (let x = 0; x < alphas[y].length; x += 1) {
      if (alphas[y][x] <= 0.08) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (maxX < minX || maxY < minY) return null;
  return { minX, minY, maxX, maxY };
}

function countOpaquePixels(alphas: number[][]): number {
  let count = 0;
  for (const row of alphas) {
    for (const alpha of row) {
      if (alpha > 0.08) count += 1;
    }
  }
  return count;
}

function erodeMask(alphas: number[][], iterations: number): boolean[][] {
  let current = alphas.map((row) => row.map((alpha) => alpha > 0.08));

  for (let pass = 0; pass < iterations; pass += 1) {
    current = current.map((row, y) =>
      row.map((active, x) => {
        if (!active) return false;
        return Boolean(current[y - 1]?.[x] && current[y + 1]?.[x] && current[y]?.[x - 1] && current[y]?.[x + 1]);
      })
    );
  }

  return current;
}

function forcedHole(widthSegments: number, heightSegments: number, settings: ConversionSettings): { x: number; y: number; radius: number } {
  const radiusPx = Math.max(1, Math.round((settings.innerHoleDiameterMm / settings.keychainDiameterMm) * Math.max(widthSegments, heightSegments) * 0.5));
  return {
    x: Math.round(widthSegments / 2),
    y: settings.holePosition === "external_top" ? Math.round(heightSegments * 0.12) : Math.round(heightSegments * 0.22),
    radius: radiusPx
  };
}

function detectInternalTransparentArea(alphas: number[][]): boolean {
  const height = alphas.length;
  const width = alphas[0]?.length ?? 0;
  const visited = Array.from({ length: height }, () => Array.from({ length: width }, () => false));
  const queue: Array<[number, number]> = [];

  const enqueueIfTransparent = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height || visited[y][x] || alphas[y][x] > 0.08) return;
    visited[y][x] = true;
    queue.push([x, y]);
  };

  for (let x = 0; x < width; x += 1) {
    enqueueIfTransparent(x, 0);
    enqueueIfTransparent(x, height - 1);
  }
  for (let y = 0; y < height; y += 1) {
    enqueueIfTransparent(0, y);
    enqueueIfTransparent(width - 1, y);
  }

  for (let index = 0; index < queue.length; index += 1) {
    const [x, y] = queue[index];
    enqueueIfTransparent(x + 1, y);
    enqueueIfTransparent(x - 1, y);
    enqueueIfTransparent(x, y + 1);
    enqueueIfTransparent(x, y - 1);
  }

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      if (alphas[y][x] <= 0.08 && !visited[y][x]) {
        return true;
      }
    }
  }

  return false;
}

function detailConfigFor(detail: ConversionSettings["reliefDetail"]): { segments: number; smoothingAdjustment: number; contrastPower: number } {
  if (detail === "high") {
    return { segments: 192, smoothingAdjustment: -1, contrastPower: 0.85 };
  }

  if (detail === "low") {
    return { segments: 96, smoothingAdjustment: 1, contrastPower: 1.25 };
  }

  return { segments: 144, smoothingAdjustment: 0, contrastPower: 1 };
}

function prepareReliefMap(values: number[][], alphas: number[][], settings: ConversionSettings): number[][] {
  if (settings.noiseCleanup === "off" && !settings.smoothBackground) {
    return values;
  }

  const cleanup = cleanupConfig(settings);
  let current = values.map((row) => [...row]);

  for (let pass = 0; pass < cleanup.passes; pass += 1) {
    current = edgeAwareSmooth(current, alphas, cleanup.edgeTolerance);
  }

  if (settings.smoothBackground) {
    current = smoothBackgroundValues(current, alphas, settings.contrastThreshold, cleanup.backgroundTolerance);
  }

  if (settings.noiseCleanup !== "off") {
    current = removeIsolatedDetails(current, alphas, settings, cleanup);
  }

  return current;
}

function cleanupConfig(settings: ConversionSettings): { passes: number; edgeTolerance: number; islandRadius: number; islandThreshold: number; backgroundTolerance: number } {
  const sizeBoost = settings.minimumDetailSize === "large" ? 1 : settings.minimumDetailSize === "medium" ? 0.5 : 0;

  if (settings.noiseCleanup === "strong") {
    return { passes: 3, edgeTolerance: 0.28, islandRadius: 2 + sizeBoost, islandThreshold: 0.2, backgroundTolerance: 0.12 };
  }

  if (settings.noiseCleanup === "medium") {
    return { passes: 2, edgeTolerance: 0.22, islandRadius: 1 + sizeBoost, islandThreshold: 0.16, backgroundTolerance: 0.09 };
  }

  if (settings.noiseCleanup === "light") {
    return { passes: 1, edgeTolerance: 0.16, islandRadius: 1, islandThreshold: 0.12, backgroundTolerance: 0.06 };
  }

  return { passes: 0, edgeTolerance: 0.12, islandRadius: 0, islandThreshold: 0.1, backgroundTolerance: 0.05 };
}

function edgeAwareSmooth(values: number[][], alphas: number[][], edgeTolerance: number): number[][] {
  return values.map((row, y) =>
    row.map((value, x) => {
      if (alphas[y][x] <= 0.08 || localEdgeStrength(values, y, x) > edgeTolerance) return value;

      let total = value;
      let count = 1;

      for (const [offsetX, offsetY] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const nextY = y + offsetY;
        const nextX = x + offsetX;
        const nextValue = values[nextY]?.[nextX];
        if (nextValue === undefined || alphas[nextY][nextX] <= 0.08 || Math.abs(nextValue - value) > edgeTolerance) continue;
        total += nextValue;
        count += 1;
      }

      return total / count;
    })
  );
}

function smoothBackgroundValues(values: number[][], alphas: number[][], threshold: number, tolerance: number): number[][] {
  const backgroundLimit = Math.max(0, threshold - tolerance);

  return values.map((row, y) =>
    row.map((value, x) => {
      if (alphas[y][x] <= 0.08 || value > threshold + tolerance) return value;
      return Math.min(value, backgroundLimit);
    })
  );
}

function removeIsolatedDetails(
  values: number[][],
  alphas: number[][],
  settings: ConversionSettings,
  cleanup: { islandRadius: number; islandThreshold: number }
): number[][] {
  const radius = Math.max(1, Math.round(cleanup.islandRadius));

  return values.map((row, y) =>
    row.map((value, x) => {
      if (alphas[y][x] <= 0.08) return value;

      const neighbors = collectNeighborValues(values, alphas, x, y, radius);
      if (neighbors.length < 3) return value;

      const average = neighbors.reduce((sum, item) => sum + item, 0) / neighbors.length;
      const isSmallBrightSpeck = value - average > cleanup.islandThreshold && value < settings.contrastThreshold + 0.22;
      const isSmallDarkPit = average - value > cleanup.islandThreshold && value > settings.contrastThreshold - 0.22;

      if (!isSmallBrightSpeck && !isSmallDarkPit) return value;
      return average;
    })
  );
}

function collectNeighborValues(values: number[][], alphas: number[][], x: number, y: number, radius: number): number[] {
  const neighbors: number[] = [];

  for (let offsetY = -radius; offsetY <= radius; offsetY += 1) {
    for (let offsetX = -radius; offsetX <= radius; offsetX += 1) {
      if (offsetX === 0 && offsetY === 0) continue;
      const nextY = y + offsetY;
      const nextX = x + offsetX;
      const nextValue = values[nextY]?.[nextX];
      if (nextValue === undefined || alphas[nextY][nextX] <= 0.08) continue;
      neighbors.push(nextValue);
    }
  }

  return neighbors;
}

function sourceYForRelief(segments: number, topY: number, bottomY: number, modelY: number, flipReliefVertically: boolean): number {
  const normalizedFromTop = Math.min(1, Math.max(0, (topY - modelY) / (topY - bottomY)));
  const canvasY = Math.round(normalizedFromTop * (segments - 1));
  return flipReliefVertically ? segments - 1 - canvasY : canvasY;
}

function mapReliefHeight(values: number[][], y: number, x: number, baseThickness: number, settings: ConversionSettings, detailContrastPower: number): number {
  if (settings.reliefStyle === "antique_medal") {
    return baseThickness + mapAntiqueMedalReliefValue(values, y, x, settings, detailContrastPower);
  }

  return baseThickness + mapReliefValue(values, y, x, settings, detailContrastPower) * settings.reliefDepthMm;
}

function maxReliefHeightAboveBase(settings: ConversionSettings): number {
  if (settings.reliefStyle !== "antique_medal") {
    return settings.reliefDepthMm;
  }

  return Math.max(settings.reliefDepthMm, settings.backgroundHeightMm, settings.detailHeightMm, settings.mainReliefHeightMm, settings.textContourHeightMm);
}

function mapReliefValue(values: number[][], y: number, x: number, settings: ConversionSettings, detailContrastPower: number): number {
  const rawValue = values[y][x];
  const baseValue = settings.grayscaleMode ? applyContrastCurve(rawValue, settings.contrastThreshold, settings.reliefContrast, detailContrastPower) : rawValue >= settings.contrastThreshold ? 1 : 0;
  const strongValue = settings.strongBasRelief ? strengthenBasRelief(baseValue) : baseValue;
  const edgeValue = localEdgeStrength(values, y, x) * settings.edgeBoost;
  const intensified = 0.5 + (strongValue - 0.5) * settings.reliefIntensity;
  const mapped = Math.min(1, Math.max(0, intensified + edgeValue));
  return settings.invertRelief ? 1 - mapped : mapped;
}

function mapAntiqueMedalReliefValue(values: number[][], y: number, x: number, settings: ConversionSettings, detailContrastPower: number): number {
  const progressive = mapReliefValue(values, y, x, { ...settings, invertRelief: false }, detailContrastPower);
  const edge = localEdgeStrength(values, y, x);
  const separated = Math.min(1, Math.max(0, 0.5 + (progressive - 0.5) * (1 + settings.layerSeparationStrength)));
  const reinforced = settings.reinforceHighReliefs ? Math.min(1, separated + edge * settings.edgeBoost * 0.7) : separated;
  const value = settings.invertRelief ? 1 - reinforced : reinforced;
  const levels = settings.layerCount === 3 ? threeLevelHeights(settings) : fourLevelHeights(settings);
  const index = quantizeLevel(value, levels.length);
  return levels[index];
}

function threeLevelHeights(settings: ConversionSettings): number[] {
  const background = settings.carvedBackground ? settings.backgroundHeightMm : Math.max(0, settings.backgroundHeightMm);
  return [background, settings.mainReliefHeightMm, settings.textContourHeightMm];
}

function fourLevelHeights(settings: ConversionSettings): number[] {
  const background = settings.carvedBackground ? settings.backgroundHeightMm : Math.max(0, settings.backgroundHeightMm);
  return [background, settings.detailHeightMm, settings.mainReliefHeightMm, settings.textContourHeightMm];
}

function quantizeLevel(value: number, levelCount: number): number {
  return Math.min(levelCount - 1, Math.max(0, Math.floor(value * levelCount)));
}

function applyContrastCurve(value: number, threshold: number, reliefContrast: number, detailContrastPower: number): number {
  const centered = value - threshold;
  const contrastAdjusted = threshold + centered * reliefContrast;
  const normalized = Math.min(1, Math.max(0, contrastAdjusted));
  const shaped = normalized < 0.5 ? 0.5 * Math.pow(normalized * 2, detailContrastPower) : 1 - 0.5 * Math.pow((1 - normalized) * 2, detailContrastPower);
  return Math.min(1, Math.max(0, shaped));
}

function strengthenBasRelief(value: number): number {
  if (value < 0.5) {
    return 0.5 * Math.pow(value * 2, 1.35);
  }

  return 1 - 0.5 * Math.pow((1 - value) * 2, 1.35);
}

function localEdgeStrength(values: number[][], y: number, x: number): number {
  const center = values[y][x];
  const left = values[y][Math.max(0, x - 1)];
  const right = values[y][Math.min(values[y].length - 1, x + 1)];
  const top = values[Math.max(0, y - 1)][x];
  const bottom = values[Math.min(values.length - 1, y + 1)][x];
  return Math.min(1, (Math.abs(center - left) + Math.abs(center - right) + Math.abs(center - top) + Math.abs(center - bottom)) * 0.75);
}

function strongReliefWarning(settings: ConversionSettings): boolean {
  return settings.strongBasRelief || settings.reliefIntensity > 1.7 || settings.edgeBoost > 0.35;
}

function normalizeAndSmooth(
  luminances: number[][],
  alphas: number[][],
  minLum: number,
  contrastRange: number,
  smoothingPasses: number
): number[][] {
  let current = luminances.map((row, y) => row.map((value, x) => (alphas[y][x] > 0.08 ? (value - minLum) / contrastRange : 0)));

  for (let pass = 0; pass < smoothingPasses; pass += 1) {
    current = current.map((row, y) =>
      row.map((value, x) => {
        if (alphas[y][x] <= 0.08) return value;
        let total = 0;
        let count = 0;

        for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
          for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
            const nextY = y + offsetY;
            const nextX = x + offsetX;
            if (current[nextY]?.[nextX] === undefined || alphas[nextY][nextX] <= 0.08) continue;
            total += current[nextY][nextX];
            count += 1;
          }
        }

        return count > 0 ? total / count : value;
      })
    );
  }

  return current;
}

function detectFineDetails(values: number[][], alphas: number[][]): boolean {
  let sharpTransitions = 0;
  let sampled = 0;

  for (let y = 1; y < values.length - 1; y += 2) {
    for (let x = 1; x < values[y].length - 1; x += 2) {
      if (alphas[y][x] <= 0.08) continue;
      const deltaX = Math.abs(values[y][x] - values[y][x + 1]);
      const deltaY = Math.abs(values[y][x] - values[y + 1][x]);
      sampled += 1;
      if (Math.max(deltaX, deltaY) > 0.38) {
        sharpTransitions += 1;
      }
    }
  }

  return sampled > 0 && sharpTransitions / sampled > 0.18;
}

function heightForMode(mapped: number, baseThickness: number, settings: ConversionSettings): number {
  if (settings.conversionMode === "lithophane") {
    return 0.8 + (1 - mapped) * Math.max(0.6, settings.maxHeightMm - 0.8);
  }

  if (settings.conversionMode === "logo_plate") {
    return baseThickness + (mapped > 0.48 ? settings.reliefDepthMm : 0);
  }

  return baseThickness + mapped * settings.reliefDepthMm;
}
