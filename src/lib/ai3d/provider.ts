import type { AI3DProviderName } from "./types";
import { getAI3DProvider } from "./providers";

export function configuredProviderName(): AI3DProviderName {
  const provider = process.env.AI_3D_PROVIDER;

  if (provider === "openai_vision" || provider === "meshy" || provider === "tripo" || provider === "custom") {
    return provider;
  }

  return "local_mock";
}

export function configuredAI3DProvider() {
  return getAI3DProvider(configuredProviderName());
}
