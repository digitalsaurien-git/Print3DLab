import type { AI3DGenerationRequest, AI3DGenerationResult, AI3DProvider } from "../types";

function baseResult(request: AI3DGenerationRequest): Omit<AI3DGenerationResult, "status" | "diagnostic"> {
  return {
    provider: "local_mock",
    analysis: null,
    recommendations: [
      "Preparer une image avec silhouette transparente, contours nets et fond peu texture.",
      "Separer idealement le sujet principal, le texte et les contours avant une future generation IA.",
      "Verifier tout modele 3D dans Bambu Studio avant slicing."
    ],
    generatedModelUrl: null,
    generatedFormat: null,
    warningMessage:
      "Provider IA mock local uniquement. Aucun fichier n'est envoye a un service externe et aucun modele 3D IA n'est genere."
  };
}

export const localMockProvider: AI3DProvider = {
  name: "local_mock",
  isConfigured: false,
  async analyze(request: AI3DGenerationRequest): Promise<AI3DGenerationResult> {
    return {
      ...baseResult(request),
      status: "success",
      diagnostic: `Analyse mock de ${request.sourceImageName} : image recue pour un futur flux IA 3D. Taille ${(request.sourceImageSizeBytes / 1024 / 1024).toFixed(
        2
      )} Mo, type ${request.sourceImageType}. Le mode local reste recommande tant qu'un provider reel n'est pas configure.`
    };
  },
  async generate(request: AI3DGenerationRequest): Promise<AI3DGenerationResult> {
    return {
      ...baseResult(request),
      status: "not_configured",
      diagnostic: `Generation IA 3D non disponible pour ${request.sourceImageName}. Configurez plus tard un provider reel cote serveur pour activer cette etape.`
    };
  }
};
