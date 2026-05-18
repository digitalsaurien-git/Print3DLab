export type AI3DProviderName = "local_mock" | "meshy" | "tripo" | "custom";

export type AI3DJobStatus = "idle" | "analyzing" | "queued" | "processing" | "success" | "error" | "not_configured";

export type AI3DGenerationRequest = {
  sourceImageName: string;
  sourceImageType: string;
  sourceImageSizeBytes: number;
  targetUse: "keychain" | "medallion" | "generic";
  notes?: string;
};

export type AI3DGenerationResult = {
  provider: AI3DProviderName;
  status: AI3DJobStatus;
  diagnostic: string;
  recommendations: string[];
  generatedModelUrl: string | null;
  generatedFormat: "stl" | "glb" | "obj" | null;
  warningMessage: string;
};

export type AI3DProvider = {
  name: AI3DProviderName;
  isConfigured: boolean;
  analyze: (request: AI3DGenerationRequest) => Promise<AI3DGenerationResult>;
  generate: (request: AI3DGenerationRequest) => Promise<AI3DGenerationResult>;
};
