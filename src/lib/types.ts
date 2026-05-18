export type ConversionMode = "relief" | "logo_plate" | "lithophane" | "round_keychain";
export type PrintJobStatus = "idle" | "processing" | "success" | "error";
export type KeychainHolePosition = "external_top" | "inside_medallion";
export type ReliefDetail = "low" | "medium" | "high";
export type ReliefStyle = "progressive" | "antique_medal";
export type NoiseCleanup = "off" | "light" | "medium" | "strong";
export type MinimumDetailSize = "small" | "medium" | "large";

export type PrintJob = {
  id: string;
  sourceImageName: string;
  sourceImageType: "png" | "jpg" | "jpeg" | "webp";
  conversionMode: ConversionMode;
  targetWidthMm: number;
  maxHeightMm: number;
  reliefDepthMm: number;
  invertRelief: boolean;
  grayscaleMode: boolean;
  generatedFileName: string;
  generatedFormat: "stl";
  status: PrintJobStatus;
  errorMessage: string | null;
  createdAt: Date;
};

export type PrintRecommendation = {
  id: string;
  printJobId: string;
  suggestedSlicer: string;
  suggestedMaterial: string;
  suggestedLayerHeight: string;
  suggestedOrientation: string;
  warningMessage: string;
  createdAt: Date;
};

export type ConversionSettings = {
  conversionMode: ConversionMode;
  targetWidthMm: number;
  maxHeightMm: number;
  reliefDepthMm: number;
  invertRelief: boolean;
  grayscaleMode: boolean;
  keychainDiameterMm: number;
  keychainBaseThicknessMm: number;
  useImageContour: boolean;
  enableOuterRim: boolean;
  outerRimHeightMm: number;
  enableKeychainHole: boolean;
  forceKeychainHole: boolean;
  holePosition: KeychainHolePosition;
  outerRingDiameterMm: number;
  innerHoleDiameterMm: number;
  reliefInsetPercent: number;
  contrastThreshold: number;
  reliefIntensity: number;
  reliefContrast: number;
  edgeBoost: number;
  strongBasRelief: boolean;
  reliefStyle: ReliefStyle;
  layerCount: 3 | 4;
  backgroundHeightMm: number;
  detailHeightMm: number;
  mainReliefHeightMm: number;
  textContourHeightMm: number;
  layerSeparationStrength: number;
  carvedBackground: boolean;
  reinforceHighReliefs: boolean;
  noiseCleanup: NoiseCleanup;
  smoothBackground: boolean;
  minimumDetailSize: MinimumDetailSize;
  smoothingPasses: number;
  flipReliefVertically: boolean;
  reliefDetail: ReliefDetail;
};

export type HeightField = {
  widthSegments: number;
  heightSegments: number;
  widthMm: number;
  heightMm: number;
  minZ: number;
  maxZ: number;
  values: number[][];
  mask?: boolean[][];
  lowContrast: boolean;
  highDetail: boolean;
  warnings: string[];
};
