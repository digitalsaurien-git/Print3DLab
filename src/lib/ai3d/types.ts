export type AI3DProviderName = "local_mock" | "openai_vision" | "meshy" | "tripo" | "custom";

export type AI3DJobStatus = "idle" | "analyzing" | "queued" | "processing" | "success" | "error" | "not_configured";

export type AI3DImageAnalysis = {
  objectType: string;
  recommendedMode: "round_keychain" | "relief" | "logo_plate" | "lithophane";
  useImageContour: boolean;
  holeDetected: boolean;
  holePosition: "external_top" | "inside_medallion" | "none" | "unclear";
  hasText: boolean;
  textRiskForFDM: "low" | "medium" | "high";
  smoothBackground: boolean;
  recommendedReliefStyle: "progressive" | "antique_medal";
  recommendedDiameterMm: number;
  recommendedBaseThicknessMm: number;
  recommendedReliefDepthMm: number;
  noiseCleanup: "off" | "light" | "medium" | "strong";
  minimumDetailSize: "small" | "medium" | "large";
  warnings: string[];
  suggestedExternalPromptFor3DProvider: string;
};

export type AI3DGenerationRequest = {
  sourceImageName: string;
  sourceImageType: string;
  sourceImageSizeBytes: number;
  targetUse: "keychain" | "medallion" | "generic";
  notes?: string;
  imageDataUrl?: string;
};

export type AI3DGenerationResult = {
  provider: AI3DProviderName;
  status: AI3DJobStatus;
  diagnostic: string;
  analysis: AI3DImageAnalysis | null;
  recommendations: string[];
  generatedModelUrl: string | null;
  generatedFormat: "stl" | "glb" | "obj" | "3mf" | null;
  warningMessage: string;
};

export type AI3DProvider = {
  name: AI3DProviderName;
  isConfigured: boolean;
  analyze: (request: AI3DGenerationRequest) => Promise<AI3DGenerationResult>;
  generate: (request: AI3DGenerationRequest) => Promise<AI3DGenerationResult>;
};
