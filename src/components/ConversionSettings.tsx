"use client";

import type { ConversionMode, ConversionSettings as ConversionSettingsType } from "@/lib/types";

type ConversionSettingsProps = {
  settings: ConversionSettingsType;
  disabled?: boolean;
  onChange: (settings: ConversionSettingsType) => void;
};

const modes: Array<{ value: ConversionMode; label: string; description: string }> = [
  { value: "relief", label: "Relief", description: "Niveaux de gris transformes en hauteurs simples." },
  { value: "logo_plate", label: "Plaque logo", description: "Base plate avec zones contrastees extrudees." },
  { value: "lithophane", label: "Lithophane", description: "Epaisseur variable selon la luminosite." },
  { value: "round_keychain", label: "Porte-cles rond / medaillon", description: "Base circulaire avec rebord, trou simple et relief simplifie." },
  { value: "composite_medallion", label: "Medaillon compose", description: "Base propre, texte reconstruit et image centrale simplifiee." }
];

const holePositions = [
  { value: "external_top", label: "Exterieur haut" },
  { value: "inside_medallion", label: "Dans le medaillon" }
] as const;

const reliefDetails = [
  { value: "low", label: "Faible" },
  { value: "medium", label: "Moyen" },
  { value: "high", label: "Eleve" }
] as const;

const reliefStyles = [
  { value: "progressive", label: "Relief progressif" },
  { value: "antique_medal", label: "Medaille ancienne / multicouche" }
] as const;

const layerCounts = [
  { value: "3", label: "3 niveaux" },
  { value: "4", label: "4 niveaux" }
] as const;

const noiseCleanupLevels = [
  { value: "off", label: "Desactive" },
  { value: "light", label: "Leger" },
  { value: "medium", label: "Moyen" },
  { value: "strong", label: "Fort" }
] as const;

const minimumDetailSizes = [
  { value: "small", label: "Petit" },
  { value: "medium", label: "Moyen" },
  { value: "large", label: "Grand" }
] as const;

export function ConversionSettings({ settings, disabled = false, onChange }: ConversionSettingsProps) {
  function patchSettings(patch: Partial<ConversionSettingsType>) {
    onChange({ ...settings, ...patch });
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-ink">Parametres de conversion</h2>
      <p className="mt-1 text-sm text-slate-600">Reglages simples pour produire une geometrie STL de base.</p>

      <fieldset className="mt-5 grid gap-3" disabled={disabled}>
        <legend className="sr-only">Mode de conversion</legend>
        {modes.map((mode) => (
          <label
            key={mode.value}
            className={`block rounded-md border p-3 ${
              settings.conversionMode === mode.value ? "border-accent bg-emerald-50" : "border-slate-200 bg-white"
            }`}
          >
            <input
              type="radio"
              name="conversionMode"
              value={mode.value}
              checked={settings.conversionMode === mode.value}
              onChange={() => patchSettings({ conversionMode: mode.value })}
              className="mr-2"
            />
            <span className="font-medium text-ink">{mode.label}</span>
            <span className="mt-1 block text-sm text-slate-600">{mode.description}</span>
          </label>
        ))}
      </fieldset>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <NumberField
          label={settings.conversionMode === "round_keychain" || settings.conversionMode === "composite_medallion" ? "Diametre du medaillon (mm)" : "Largeur cible (mm)"}
          min={20}
          max={160}
          value={settings.conversionMode === "round_keychain" || settings.conversionMode === "composite_medallion" ? settings.keychainDiameterMm : settings.targetWidthMm}
          disabled={disabled}
          onChange={(value) =>
            patchSettings(settings.conversionMode === "round_keychain" || settings.conversionMode === "composite_medallion" ? { keychainDiameterMm: value, targetWidthMm: value } : { targetWidthMm: value })
          }
        />
        {settings.conversionMode === "round_keychain" || settings.conversionMode === "composite_medallion" ? (
          <NumberField
            label="Epaisseur de base (mm)"
            min={1}
            max={6}
            step={0.2}
            value={settings.keychainBaseThicknessMm}
            disabled={disabled}
            onChange={(keychainBaseThicknessMm) => patchSettings({ keychainBaseThicknessMm, maxHeightMm: keychainBaseThicknessMm + settings.reliefDepthMm })}
          />
        ) : (
          <NumberField
            label="Hauteur / epaisseur max (mm)"
            min={1}
            max={12}
            step={0.2}
            value={settings.maxHeightMm}
            disabled={disabled}
            onChange={(maxHeightMm) => patchSettings({ maxHeightMm })}
          />
        )}
        <NumberField
          label={settings.conversionMode === "round_keychain" || settings.conversionMode === "composite_medallion" ? "Relief maximum (mm)" : "Profondeur de relief (mm)"}
          min={0.2}
          max={8}
          step={0.2}
          value={settings.reliefDepthMm}
          disabled={disabled}
          onChange={(reliefDepthMm) =>
            patchSettings(settings.conversionMode === "round_keychain" || settings.conversionMode === "composite_medallion" ? { reliefDepthMm, maxHeightMm: settings.keychainBaseThicknessMm + reliefDepthMm } : { reliefDepthMm })
          }
        />
      </div>

      {settings.conversionMode === "composite_medallion" ? (
        <div className="mt-5 rounded-md border border-slate-200 bg-panel p-4">
          <h3 className="text-sm font-semibold text-ink">Options medaillon compose</h3>
          <p className="mt-2 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Le texte est reconstruit localement en relief propre. L&apos;image importee sert uniquement au motif central simplifie.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <TextField label="Texte haut" value={settings.compositeTopText} disabled={disabled} onChange={(compositeTopText) => patchSettings({ compositeTopText })} />
            <TextField label="Texte bas" value={settings.compositeBottomText} disabled={disabled} onChange={(compositeBottomText) => patchSettings({ compositeBottomText })} />
            <NumberField label="Taille du texte (mm)" min={3} max={12} step={0.5} value={settings.compositeTextSizeMm} disabled={disabled} onChange={(compositeTextSizeMm) => patchSettings({ compositeTextSizeMm })} />
            <NumberField label="Relief texte (mm)" min={0.5} max={3} step={0.1} value={settings.compositeTextReliefDepthMm} disabled={disabled} onChange={(compositeTextReliefDepthMm) => patchSettings({ compositeTextReliefDepthMm })} />
            <NumberField label="Position texte haut (%)" min={55} max={90} step={1} value={settings.compositeTopTextRadiusPercent} disabled={disabled} onChange={(compositeTopTextRadiusPercent) => patchSettings({ compositeTopTextRadiusPercent })} />
            <NumberField label="Position texte bas (%)" min={55} max={90} step={1} value={settings.compositeBottomTextRadiusPercent} disabled={disabled} onChange={(compositeBottomTextRadiusPercent) => patchSettings({ compositeBottomTextRadiusPercent })} />
          </div>
          <label className="mt-4 flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
            <input type="checkbox" checked={settings.compositeSmoothBackground} disabled={disabled} onChange={(event) => patchSettings({ compositeSmoothBackground: event.target.checked })} />
            <span>Fond lisse</span>
          </label>
          <label className="mt-4 flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
            <input type="checkbox" checked={settings.compositeUseCenterImage} disabled={disabled} onChange={(event) => patchSettings({ compositeUseCenterImage: event.target.checked })} />
            <span>Utiliser l&apos;image centrale simplifiee</span>
          </label>
          <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            V2.4 pragmatique : le texte canvas est plus propre que le texte extrait de l&apos;image, mais ce n&apos;est pas une typographie vectorielle 3D professionnelle.
          </p>
        </div>
      ) : null}

      {settings.conversionMode === "round_keychain" ? (
        <div className="mt-5 rounded-md border border-slate-200 bg-panel p-4">
          <h3 className="text-sm font-semibold text-ink">Options porte-cles rond</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
              <input
                type="checkbox"
                checked={settings.useImageContour}
                disabled={disabled}
                onChange={(event) => patchSettings({ useImageContour: event.target.checked })}
              />
              <span>Utiliser le contour de l&apos;image</span>
            </label>
            <label className="flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
              <input
                type="checkbox"
                checked={settings.forceKeychainHole}
                disabled={disabled || !settings.useImageContour}
                onChange={(event) => patchSettings({ forceKeychainHole: event.target.checked })}
              />
              <span>Forcer trou d&apos;accroche</span>
            </label>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Position du trou"
              value={settings.holePosition}
              disabled={disabled || !settings.enableKeychainHole || (settings.useImageContour && !settings.forceKeychainHole)}
              options={holePositions}
              onChange={(holePosition) => patchSettings({ holePosition })}
            />
            <SelectField
              label="Detail du relief"
              value={settings.reliefDetail}
              disabled={disabled}
              options={reliefDetails}
              onChange={(reliefDetail) => patchSettings({ reliefDetail })}
            />
            <SelectField
              label="Style de relief"
              value={settings.reliefStyle}
              disabled={disabled}
              options={reliefStyles}
              onChange={(reliefStyle) => patchSettings({ reliefStyle })}
            />
            <SelectField
              label="Nettoyage du bruit"
              value={settings.noiseCleanup}
              disabled={disabled}
              options={noiseCleanupLevels}
              onChange={(noiseCleanup) => patchSettings({ noiseCleanup })}
            />
            <SelectField
              label="Taille minimale des details"
              value={settings.minimumDetailSize}
              disabled={disabled}
              options={minimumDetailSizes}
              onChange={(minimumDetailSize) => patchSettings({ minimumDetailSize })}
            />
            <NumberField
              label="Hauteur du rebord (mm)"
              min={0.4}
              max={2}
              step={0.1}
              value={settings.outerRimHeightMm}
              disabled={disabled || !settings.enableOuterRim || settings.useImageContour}
              onChange={(outerRimHeightMm) => patchSettings({ outerRimHeightMm })}
            />
            <NumberField
              label="Marge interieure du relief (%)"
              min={0}
              max={12}
              step={1}
              value={settings.reliefInsetPercent}
              disabled={disabled}
              onChange={(reliefInsetPercent) => patchSettings({ reliefInsetPercent })}
            />
            <NumberField
              label="Seuil de contraste"
              min={0.1}
              max={0.9}
              step={0.05}
              value={settings.contrastThreshold}
              disabled={disabled}
              onChange={(contrastThreshold) => patchSettings({ contrastThreshold })}
            />
            <NumberField
              label="Intensite du relief"
              min={0.5}
              max={2.5}
              step={0.05}
              value={settings.reliefIntensity}
              disabled={disabled}
              onChange={(reliefIntensity) => patchSettings({ reliefIntensity })}
            />
            <NumberField
              label="Contraste du relief"
              min={0.6}
              max={2.2}
              step={0.05}
              value={settings.reliefContrast}
              disabled={disabled}
              onChange={(reliefContrast) => patchSettings({ reliefContrast })}
            />
            <NumberField
              label="Accentuation des contours"
              min={0}
              max={0.8}
              step={0.05}
              value={settings.edgeBoost}
              disabled={disabled}
              onChange={(edgeBoost) => patchSettings({ edgeBoost })}
            />
            {settings.reliefStyle === "antique_medal" ? (
              <>
                <SelectField
                  label="Nombre de niveaux"
                  value={String(settings.layerCount)}
                  disabled={disabled}
                  options={layerCounts}
                  onChange={(layerCount) => patchSettings({ layerCount: Number(layerCount) as 3 | 4 })}
                />
                <NumberField
                  label="Hauteur fond (mm)"
                  min={-1}
                  max={2}
                  step={0.1}
                  value={settings.backgroundHeightMm}
                  disabled={disabled}
                  onChange={(backgroundHeightMm) => patchSettings({ backgroundHeightMm })}
                />
                <NumberField
                  label="Hauteur details (mm)"
                  min={0}
                  max={4}
                  step={0.1}
                  value={settings.detailHeightMm}
                  disabled={disabled}
                  onChange={(detailHeightMm) => patchSettings({ detailHeightMm })}
                />
                <NumberField
                  label="Hauteur relief principal (mm)"
                  min={0}
                  max={5}
                  step={0.1}
                  value={settings.mainReliefHeightMm}
                  disabled={disabled}
                  onChange={(mainReliefHeightMm) => patchSettings({ mainReliefHeightMm })}
                />
                <NumberField
                  label="Hauteur texte / contours (mm)"
                  min={0}
                  max={6}
                  step={0.1}
                  value={settings.textContourHeightMm}
                  disabled={disabled}
                  onChange={(textContourHeightMm) => patchSettings({ textContourHeightMm })}
                />
                <NumberField
                  label="Separation des niveaux"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.layerSeparationStrength}
                  disabled={disabled}
                  onChange={(layerSeparationStrength) => patchSettings({ layerSeparationStrength })}
                />
              </>
            ) : null}
            <NumberField
              label="Lissage"
              min={0}
              max={3}
              step={1}
              value={settings.smoothingPasses}
              disabled={disabled}
              onChange={(smoothingPasses) => patchSettings({ smoothingPasses })}
            />
            <NumberField
              label="Diametre zone renforcee (mm)"
              min={6}
              max={24}
              step={0.5}
              value={settings.outerRingDiameterMm}
              disabled={disabled || !settings.enableKeychainHole || (settings.useImageContour && !settings.forceKeychainHole)}
              onChange={(outerRingDiameterMm) => patchSettings({ outerRingDiameterMm })}
            />
            <NumberField
              label="Diametre du trou (mm)"
              min={2}
              max={12}
              step={0.5}
              value={settings.innerHoleDiameterMm}
              disabled={disabled || !settings.enableKeychainHole || (settings.useImageContour && !settings.forceKeychainHole)}
              onChange={(innerHoleDiameterMm) => patchSettings({ innerHoleDiameterMm })}
            />
          </div>
          <label className="mt-4 flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
            <input
              type="checkbox"
              checked={settings.enableOuterRim}
              disabled={disabled || settings.useImageContour}
              onChange={(event) => patchSettings({ enableOuterRim: event.target.checked })}
            />
            <span>Activer le rebord exterieur du medaillon genere</span>
          </label>
          <label className="mt-4 flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
            <input
              type="checkbox"
              checked={settings.enableKeychainHole}
              disabled={disabled || (settings.useImageContour && !settings.forceKeychainHole)}
              onChange={(event) => patchSettings({ enableKeychainHole: event.target.checked })}
            />
            <span>Creer un trou simple dans la partie haute</span>
          </label>
          {settings.useImageContour ? (
            <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              Le contour image utilise la transparence comme gabarit et n&apos;ajoute pas de second medaillon.
            </p>
          ) : null}
          <label className="mt-4 flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
            <input
              type="checkbox"
              checked={settings.flipReliefVertically}
              disabled={disabled}
              onChange={(event) => patchSettings({ flipReliefVertically: event.target.checked })}
            />
            <span>Inverser verticalement le relief</span>
          </label>
          <label className="mt-4 flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
            <input
              type="checkbox"
              checked={settings.strongBasRelief}
              disabled={disabled}
              onChange={(event) => patchSettings({ strongBasRelief: event.target.checked })}
            />
            <span>Mode bas-relief fort</span>
          </label>
          {settings.reliefStyle === "antique_medal" ? (
            <>
              <label className="mt-4 flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
                <input
                  type="checkbox"
                  checked={settings.carvedBackground}
                  disabled={disabled}
                  onChange={(event) => patchSettings({ carvedBackground: event.target.checked })}
                />
                <span>Fond creuse</span>
              </label>
              <label className="mt-4 flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
                <input
                  type="checkbox"
                  checked={settings.reinforceHighReliefs}
                  disabled={disabled}
                  onChange={(event) => patchSettings({ reinforceHighReliefs: event.target.checked })}
                />
                <span>Reliefs hauts renforces</span>
              </label>
              <label className="mt-4 flex items-center gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
                <input
                  type="checkbox"
                  checked={settings.smoothBackground}
                  disabled={disabled}
                  onChange={(event) => patchSettings({ smoothBackground: event.target.checked })}
                />
                <span>Fond lisse</span>
              </label>
              <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
                Le style medaille ancienne simplifie l&apos;image en niveaux de hauteur et ne reproduit pas parfaitement tous les degrades.
              </p>
            </>
          ) : null}
          {settings.noiseCleanup === "strong" ? (
            <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">Un nettoyage trop fort peut supprimer des petits details utiles.</p>
          ) : null}
          {settings.strongBasRelief || settings.reliefIntensity > 1.7 || settings.edgeBoost > 0.35 ? (
            <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">Un relief trop fort peut rendre le STL plus rugueux et moins fidele aux details fins.</p>
          ) : null}
          {settings.reliefDetail === "high" ? (
            <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">Le detail eleve genere un STL plus lourd et peut ralentir la generation.</p>
          ) : null}
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <label className="flex items-center gap-3 rounded-md border border-slate-200 p-3 text-sm">
          <input
            type="checkbox"
            checked={settings.grayscaleMode}
            disabled={disabled}
            onChange={(event) => patchSettings({ grayscaleMode: event.target.checked })}
          />
          <span>Utiliser les niveaux de gris</span>
        </label>
        <label className="flex items-center gap-3 rounded-md border border-slate-200 p-3 text-sm">
          <input
            type="checkbox"
            checked={settings.invertRelief}
            disabled={disabled}
            onChange={(event) => patchSettings({ invertRelief: event.target.checked })}
          />
          <span>Inverser le relief</span>
        </label>
      </div>
    </section>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  disabled,
  onChange
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as T)}
        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-slate-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextField({
  label,
  value,
  disabled,
  onChange
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input
        type="text"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-slate-100"
      />
    </label>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  disabled,
  onChange
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:bg-slate-100"
      />
    </label>
  );
}
