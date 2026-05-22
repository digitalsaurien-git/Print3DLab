import type { AI3DProvider, AI3DProviderName } from "../types";
import { localMockProvider } from "./localMockProvider";
import { openaiVisionProvider } from "./openaiVisionProvider";

function notConfiguredProvider(name: AI3DProviderName): AI3DProvider {
  return {
    name,
    isConfigured: false,
    async analyze(request) {
      return {
        provider: name,
        status: "not_configured",
        diagnostic: `Provider ${name} declare mais non implemente dans cette version. Aucun appel externe n'a ete effectue pour ${request.sourceImageName}.`,
        analysis: null,
        recommendations: ["Revenir a AI_3D_PROVIDER=local_mock ou implementer ce provider cote serveur avec validation humaine."],
        generatedModelUrl: null,
        generatedFormat: null,
        warningMessage: "Provider non configure. Aucune cle API n'est exposee au navigateur."
      };
    },
    async generate(request) {
      return {
        provider: name,
        status: "not_configured",
        diagnostic: `Generation IA via ${name} non disponible. Aucun appel externe n'a ete effectue pour ${request.sourceImageName}.`,
        analysis: null,
        recommendations: ["Configurer un provider reel cote serveur avant d'activer cette fonction."],
        generatedModelUrl: null,
        generatedFormat: null,
        warningMessage: "Provider non configure. Aucun modele IA n'a ete genere."
      };
    }
  };
}

export function getAI3DProvider(name: AI3DProviderName): AI3DProvider {
  if (name === "local_mock") {
    return localMockProvider;
  }

  if (name === "openai_vision") {
    return openaiVisionProvider;
  }

  return notConfiguredProvider(name);
}
