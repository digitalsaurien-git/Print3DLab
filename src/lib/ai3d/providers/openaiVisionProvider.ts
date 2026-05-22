import type { AI3DGenerationRequest, AI3DGenerationResult, AI3DImageAnalysis, AI3DProvider } from "../types";

const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const DEFAULT_MODEL = "gpt-4.1-mini";

function openAIAPIKey(): string {
  return (process.env.OPENAI_API_KEY || "").trim();
}

const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    objectType: { type: "string" },
    recommendedMode: { type: "string", enum: ["round_keychain", "relief", "logo_plate", "lithophane"] },
    useImageContour: { type: "boolean" },
    holeDetected: { type: "boolean" },
    holePosition: { type: "string", enum: ["external_top", "inside_medallion", "none", "unclear"] },
    hasText: { type: "boolean" },
    textRiskForFDM: { type: "string", enum: ["low", "medium", "high"] },
    smoothBackground: { type: "boolean" },
    recommendedReliefStyle: { type: "string", enum: ["progressive", "antique_medal"] },
    recommendedDiameterMm: { type: "number" },
    recommendedBaseThicknessMm: { type: "number" },
    recommendedReliefDepthMm: { type: "number" },
    noiseCleanup: { type: "string", enum: ["off", "light", "medium", "strong"] },
    minimumDetailSize: { type: "string", enum: ["small", "medium", "large"] },
    warnings: {
      type: "array",
      items: { type: "string" }
    },
    suggestedExternalPromptFor3DProvider: { type: "string" }
  },
  required: [
    "objectType",
    "recommendedMode",
    "useImageContour",
    "holeDetected",
    "holePosition",
    "hasText",
    "textRiskForFDM",
    "smoothBackground",
    "recommendedReliefStyle",
    "recommendedDiameterMm",
    "recommendedBaseThicknessMm",
    "recommendedReliefDepthMm",
    "noiseCleanup",
    "minimumDetailSize",
    "warnings",
    "suggestedExternalPromptFor3DProvider"
  ]
};

function baseResult(): Omit<AI3DGenerationResult, "status" | "diagnostic"> {
  return {
    provider: "openai_vision",
    analysis: null,
    recommendations: [],
    generatedModelUrl: null,
    generatedFormat: null,
    warningMessage:
      "OpenAI Vision analyse l'image uniquement pour recommander des reglages. Le STL reste genere localement par Print3DLab."
  };
}

function notConfiguredResult(request: AI3DGenerationRequest): AI3DGenerationResult {
  return {
    ...baseResult(),
    status: "not_configured",
    diagnostic: `Provider openai_vision demande pour ${request.sourceImageName}, mais OPENAI_API_KEY est absente cote serveur.`,
    recommendations: [
      "Creer un fichier .env.local avec OPENAI_API_KEY pour activer l'analyse OpenAI.",
      "Revenir a AI_3D_PROVIDER=local_mock pour utiliser le diagnostic mock sans appel externe."
    ],
    warningMessage: "Aucun appel OpenAI n'a ete effectue. La cle API ne doit jamais etre exposee cote client."
  };
}

function buildRecommendations(analysis: AI3DImageAnalysis): string[] {
  const recommendations = [
    `Mode recommande : ${analysis.recommendedMode}.`,
    `Contour image : ${analysis.useImageContour ? "oui" : "non"}.`,
    `Style de relief recommande : ${analysis.recommendedReliefStyle}.`,
    `Dimensions suggerees : diametre ${analysis.recommendedDiameterMm} mm, base ${analysis.recommendedBaseThicknessMm} mm, relief ${analysis.recommendedReliefDepthMm} mm.`,
    `Nettoyage du bruit : ${analysis.noiseCleanup}, details minimum : ${analysis.minimumDetailSize}.`
  ];

  if (analysis.holeDetected) {
    recommendations.push(`Trou detecte : position ${analysis.holePosition}.`);
  }

  if (analysis.hasText) {
    recommendations.push(`Texte detecte : risque FDM ${analysis.textRiskForFDM}.`);
  }

  return recommendations;
}

function extractOutputText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  if ("output_text" in payload && typeof payload.output_text === "string") {
    return payload.output_text;
  }

  const output = "output" in payload ? payload.output : null;
  if (!Array.isArray(output)) {
    return null;
  }

  for (const item of output) {
    if (!item || typeof item !== "object" || !("content" in item) || !Array.isArray(item.content)) {
      continue;
    }

    for (const content of item.content) {
      if (content && typeof content === "object" && "text" in content && typeof content.text === "string") {
        return content.text;
      }
    }
  }

  return null;
}

function parseAnalysis(text: string): AI3DImageAnalysis {
  return JSON.parse(text) as AI3DImageAnalysis;
}

export const openaiVisionProvider: AI3DProvider = {
  name: "openai_vision",
  isConfigured: Boolean(openAIAPIKey()),
  async analyze(request: AI3DGenerationRequest): Promise<AI3DGenerationResult> {
    const apiKey = openAIAPIKey();

    if (!apiKey) {
      return notConfiguredResult(request);
    }

    if (!request.imageDataUrl) {
      return {
        ...baseResult(),
        status: "error",
        diagnostic: "Aucune image exploitable n'a ete recue par la route serveur.",
        recommendations: ["Importer une image avant de lancer l'analyse OpenAI Vision."],
        warningMessage: "Aucun appel OpenAI n'a ete effectue car l'image est absente."
      };
    }

    const response = await fetch(OPENAI_RESPONSES_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_VISION_MODEL || DEFAULT_MODEL,
        input: [
          {
            role: "system",
            content: [
              {
                type: "input_text",
                text:
                  "Tu aides Print3DLab a analyser une image pour generer localement un porte-cles ou medaillon en bas-relief. Tu ne generes jamais de STL. Tu retournes uniquement un JSON valide conforme au schema."
              }
            ]
          },
          {
            role: "user",
            content: [
              {
                type: "input_text",
                text:
                  "Analyse cette image pour recommander des reglages Print3DLab. Privilegie une geometrie imprimable FDM, un fond propre, une silhouette exploitable, et signale les textes ou details trop fins."
              },
              {
                type: "input_image",
                image_url: request.imageDataUrl
              }
            ]
          }
        ],
        text: {
          format: {
            type: "json_schema",
            name: "print3dlab_image_analysis",
            strict: true,
            schema: responseSchema
          }
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();

      return {
        ...baseResult(),
        status: "error",
        diagnostic: `Analyse OpenAI indisponible (${response.status}).`,
        recommendations: [
          "Verifier OPENAI_API_KEY dans .env.local.",
          "Verifier le modele OPENAI_VISION_MODEL si une valeur personnalisee est utilisee.",
          "Revenir a AI_3D_PROVIDER=local_mock si le provider OpenAI n'est pas disponible."
        ],
        warningMessage: errorText.slice(0, 240)
      };
    }

    const payload = (await response.json()) as unknown;
    const outputText = extractOutputText(payload);

    if (!outputText) {
      return {
        ...baseResult(),
        status: "error",
        diagnostic: "OpenAI a repondu, mais aucun JSON d'analyse n'a ete trouve.",
        recommendations: ["Relancer l'analyse ou repasser en local_mock."],
        warningMessage: "Reponse OpenAI inattendue."
      };
    }

    const analysis = parseAnalysis(outputText);

    return {
      ...baseResult(),
      status: "success",
      diagnostic: `Analyse OpenAI Vision terminee pour ${request.sourceImageName}. OpenAI propose des reglages, mais Print3DLab doit encore generer le STL localement.`,
      analysis,
      recommendations: buildRecommendations(analysis),
      warningMessage:
        "Cette analyse est une aide au parametrage. Verifier le STL final dans Bambu Studio avant slicing et impression."
    };
  },
  async generate(request: AI3DGenerationRequest): Promise<AI3DGenerationResult> {
    return {
      ...baseResult(),
      status: "not_configured",
      diagnostic: `Generation STL par OpenAI non activee pour ${request.sourceImageName}. OpenAI Vision ne sert ici qu'a analyser l'image.`,
      recommendations: ["Utiliser le moteur local Print3DLab pour generer le STL apres analyse."],
      warningMessage: "Aucun modele 3D n'a ete genere par OpenAI et aucun G-code n'est produit."
    };
  }
};
