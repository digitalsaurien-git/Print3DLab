import { NextResponse } from "next/server";
import { configuredAI3DProvider } from "@/lib/ai3d/provider";
import type { AI3DGenerationRequest } from "@/lib/ai3d/types";

export async function POST(request: Request) {
  const formData = await request.formData();
  const image = formData.get("image");
  const aiRequest = requestFromFormData(image);
  const provider = configuredAI3DProvider();
  const result = await provider.generate(aiRequest);

  return NextResponse.json({
    ...result,
    providerConfigured: provider.isConfigured
  });
}

function requestFromFormData(image: FormDataEntryValue | null): AI3DGenerationRequest {
  if (image && typeof image === "object" && "name" in image && "size" in image && "type" in image) {
    return {
      sourceImageName: String(image.name || "image"),
      sourceImageType: String(image.type || "unknown"),
      sourceImageSizeBytes: Number(image.size || 0),
      targetUse: "keychain"
    };
  }

  return {
    sourceImageName: "image-non-fournie",
    sourceImageType: "unknown",
    sourceImageSizeBytes: 0,
    targetUse: "keychain"
  };
}
