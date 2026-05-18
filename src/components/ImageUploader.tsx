"use client";

import { ChangeEvent, KeyboardEvent, useRef } from "react";
import { MAX_IMAGE_BYTES, validateImageFile } from "@/lib/imageProcessing";

type ImageUploaderProps = {
  imageUrl: string | null;
  fileName: string | null;
  error: string | null;
  onFileAccepted: (file: File, previewUrl: string) => void;
  onError: (message: string) => void;
};

export function ImageUploader({ imageUrl, fileName, error, onFileAccepted, onError }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File | undefined) {
    if (!file) {
      return;
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      onError(validationError);
      return;
    }

    onFileAccepted(file, URL.createObjectURL(file));
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    handleFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    handleFile(event.dataTransfer.files[0]);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      inputRef.current?.click();
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Image source</h2>
          <p className="mt-1 text-sm text-slate-600">PNG, JPG, JPEG ou WEBP. Taille maximale : {(MAX_IMAGE_BYTES / 1024 / 1024).toFixed(0)} Mo.</p>
        </div>
      </div>

      <div
        role="button"
        tabIndex={0}
        onDrop={handleDrop}
        onDragOver={(event) => event.preventDefault()}
        onKeyDown={handleKeyDown}
        onClick={() => inputRef.current?.click()}
        className="flex min-h-48 cursor-pointer items-center justify-center rounded-md border border-dashed border-slate-300 bg-panel p-4 text-center transition hover:border-accent focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
      >
        {imageUrl ? (
          <div className="w-full">
            <img src={imageUrl} alt="Apercu de l'image importee" className="mx-auto max-h-64 max-w-full rounded-md object-contain" />
            <p className="mt-3 break-words text-sm font-medium text-slate-700">{fileName}</p>
          </div>
        ) : (
          <p className="max-w-sm text-sm text-slate-600">Deposez une image ici ou cliquez pour choisir un fichier local.</p>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={handleInputChange} />

      {error ? <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
    </section>
  );
}
