import { NextResponse } from "next/server";
import { configuredAI3DProvider } from "@/lib/ai3d/provider";
import type { AI3DGenerationRequest } from "@/lib/ai3d/types";

export async function POST(request: Request) {
  const formData = await request.formData();
  const image = formData.get("image");
  const aiRequest = await requestFromFormData(image);
  const provider = configuredAI3DProvider();
  const result = await provider.analyze(aiRequest);

  return NextResponse.json({
    ...result,
    providerConfigured: provider.isConfigured
  });
}

async function requestFromFormData(image: FormDataEntryValue | null): Promise<AI3DGenerationRequest> {
  if (image && typeof image === "object" && "name" in image && "size" in image && "type" in image) {
    const imageType = String(image.type || "unknown");
    const imageDataUrl = await fileToDataUrl(image, imageType);

    return {
      sourceImageName: String(image.name || "image"),
      sourceImageType: imageType,
      sourceImageSizeBytes: Number(image.size || 0),
      targetUse: "keychain",
      imageDataUrl
    };
  }

  return {
    sourceImageName: "image-non-fournie",
    sourceImageType: "unknown",
    sourceImageSizeBytes: 0,
    targetUse: "keychain"
  };
}

async function fileToDataUrl(image: FormDataEntryValue, imageType: string): Promise<string | undefined> {
  if (typeof image !== "object") {
    return undefined;
  }

  if (!("arrayBuffer" in image) || typeof image.arrayBuffer !== "function") {
    return undefined;
  }

  const buffer = Buffer.from(await image.arrayBuffer());
  return `data:${imageType};base64,${buffer.toString("base64")}`;
}
