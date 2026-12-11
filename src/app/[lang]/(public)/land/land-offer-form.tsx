"use client";

/* eslint-disable @next/next/no-img-element -- small generated illustrations, drawn at one size */

import { useRef, useState, useTransition, type ReactNode } from "react";

import { Icon, type IconName } from "@/components/site/icon";
import Link from "@/components/site/link";
import { readVisitSource } from "@/components/site/source-capture";
import { FormField } from "@/components/ui";
import { toWesternDigits } from "@/lib/digits";
import { focusFirstError } from "@/lib/focus-first-error";
import { useT } from "@/lib/i18n/client";
import { CAPACITY_TEXT_KEYS, IRRIGATION_TEXT_KEYS, type ContactCapacity, type IrrigationType } from "@/lib/land";
import { getStorageUploadClient, LAND_OFFER_BUCKET } from "@/lib/supabase/storage-upload";

import { finalizeLandOfferFiles, submitLandOffer } from "./actions";

import "@/app/auth.css";
import "@/app/topo.css";

type Option = { id: string; code: string | null; label: string };
import { PrefillNote, SignInHint } from "@/components/site/prefill-note";
import type { IntakePrefill } from "@/lib/intake-prefill";
import { PhoneField } from "@/components/site/phone-field";

type LandOfferFormProps = {
  /**
   * The reader's own details when he is signed in, null otherwise (0147). A landowner offering a field is
   * not usually the same person as a buyer — but he may be, and when he is there is no reason to make him
   * type his name and number again. It fills the two contact fields in and nothing else.
   */
  prefill: IntakePrefill | null;
  governorates: { id: number; name: string }[];
  delegations: { id: number; governorate_id: number; name: string }[];
  propertyTypes: Option[];
  treeAges: Option[];
  documents: Option[];
  intro: string;
  notice: string;
  consentText: string;
  allowInternationalPhone: boolean;
  maxFiles: number;
  maxFileSizeMb: number;
};

type Capacity = ContactCapacity;
type Irrigation = IrrigationType;

const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;

type Errors = Record<string, string | undefined>;

type Done = { referenceNo: string; failedUploads: number };

function parseNumber(value: string): number | null {
  const normalized = toWesternDigits(value).replace(/\s/g, "").replace(",", ".");
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function LandOfferForm(props: LandOfferFormProps) {
  const t = useT();
  const [governorateId, setGovernorateId] = useState<number | null>(null);
  const [delegationId, setDelegationId] = useState<number | null>(null);
  const [locationDescription, setLocationDescription] = useState("");
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [area, setArea] = useState("");
  const [areaUnit, setAreaUnit] = useState<"ha" | "m2">("ha");
  const [propertyTypeId, setPropertyTypeId] = useState<string | null>(null);
  const [treeCount, setTreeCount] = useState("");
  const [treeAgeId, setTreeAgeId] = useState("");
  const [irrigation, setIrrigation] = useState<Irrigation | null>(null);
  const [waterSource, setWaterSource] = useState("");
  const [price, setPrice] = useState("");
  const [negotiable, setNegotiable] = useState(false);
  const [documentIds, setDocumentIds] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [contactName, setContactName] = useState(props.prefill?.fullName ?? "");
  const [contactPhone, setContactPhone] = useState(props.prefill?.phone ?? "");
  const [capacity, setCapacity] = useState<Capacity | null>(null);
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const selectedType = props.propertyTypes.find((type) => type.id === propertyTypeId);
  const hasTrees = selectedType ? selectedType.code !== "bare_land" : true;
  const delegationOptions = props.delegations.filter((d) => d.governorate_id === governorateId);

  function clearError(key: string) {
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const maxBytes = props.maxFileSizeMb * 1024 * 1024;
    const incoming = Array.from(list);
    const rejected = incoming.filter(
      (file) => !ACCEPTED_TYPES.includes(file.type as (typeof ACCEPTED_TYPES)[number]) || file.size > maxBytes,
    );
    const accepted = incoming.filter((file) => !rejected.includes(file));
    const next = [...files, ...accepted].slice(0, props.maxFiles);
    setFiles(next);
    if (rejected.length > 0) {
      setErrors((current) => ({
        ...current,
        files: t("ui.land.error_files_rejected", { max_mb: props.maxFileSizeMb }),
      }));
    } else if (files.length + accepted.length > props.maxFiles) {
      setErrors((current) => ({ ...current, files: t("ui.land.error_too_many_files", { max_files: props.maxFiles }) }));
    } else {
      clearError("files");
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  function locate() {
    if (!("geolocation" in navigator)) {
      setErrors((current) => ({ ...current, coords: t("ui.land.error_geolocation_unsupported") }));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });
        setLocating(false);
        clearError("coords");
      },
      () => {
        setLocating(false);
        setErrors((current) => ({ ...current, coords: t("ui.land.error_geolocation_failed") }));
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!governorateId) next.governorate = t("ui.land.error_governorate");
    if (!delegationId) next.delegation = t("ui.land.error_delegation");
    const areaValue = parseNumber(area);
    if (areaValue === null || Number.isNaN(areaValue) || areaValue <= 0) next.area = t("ui.land.error_area");
    if (!propertyTypeId) next.propertyType = t("ui.land.error_property_type");
    const trees = parseNumber(treeCount);
    if (trees !== null && (Number.isNaN(trees) || trees < 0 || !Number.isInteger(trees))) next.treeCount = t("ui.land.error_tree_count");
    if (!irrigation) next.irrigation = t("ui.land.error_irrigation");
    const priceValue = parseNumber(price);
    if (priceValue !== null && (Number.isNaN(priceValue) || priceValue < 0)) next.price = t("ui.land.error_price");
    if (contactName.trim().length < 3) next.contactName = t("ui.land.error_contact_name");
    const compactPhone = toWesternDigits(contactPhone).replace(/[\s.\-()]/g, "");
    const local = compactPhone.replace(/^(\+216|00216)/, "");
    const phoneOk =
      /^[2-9]\d{7}$/.test(local) || (props.allowInternationalPhone && /^(\+|00)[1-9]\d{6,14}$/.test(compactPhone));
    if (!phoneOk) next.contactPhone = t("ui.land.error_phone");
    if (!capacity) next.capacity = t("ui.land.error_capacity");
    if (!consent) next.consent = t("ui.land.error_consent");
    return next;
  }

  function submit() {
    const found = validate();
    if (Object.values(found).some(Boolean)) {
      setErrors(found);
      focusFirstError();
      return;
    }

    setSubmitError(null);
    startTransition(async () => {
      try {
        setProgress(t("ui.land.progress_sending"));
        const areaValue = parseNumber(area) ?? 0;
        const trees = hasTrees ? parseNumber(treeCount) : null;
        const result = await submitLandOffer({
          governorateId: governorateId ?? 0,
          delegationId: delegationId ?? 0,
          locationDescription,
          latitude: coords?.latitude ?? null,
          longitude: coords?.longitude ?? null,
          areaValue,
          areaUnit,
          propertyTypeOptionId: propertyTypeId ?? "",
          oliveTreeCount: trees,
          treeAgeOptionId: hasTrees && treeAgeId ? treeAgeId : null,
          irrigation: irrigation ?? "rainfed",
          waterSource,
          askingPriceDinars: parseNumber(price),
          priceNegotiable: negotiable,
          documentOptionIds: documentIds,
          contactName,
          contactPhone,
          contactCapacity: capacity ?? "owner",
          consent: true,
          website: honeypot,
          source: readVisitSource() as Record<string, string>,
          files: files.map((file) => ({ name: file.name, size: file.size, type: file.type as (typeof ACCEPTED_TYPES)[number] })),
        });

        if (!result.ok) {
          setProgress(null);
          setSubmitError(result.message);
          return;
        }

        const storage = getStorageUploadClient().storage.from(LAND_OFFER_BUCKET);
        const uploaded: { path: string; name: string }[] = [];
        for (const [position, upload] of result.uploads.entries()) {
          const file = files[upload.index];
          if (!file) continue;
          setProgress(t("ui.land.progress_uploading", { current: position + 1, total: result.uploads.length }));
          const { error } = await storage.uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
          if (!error) uploaded.push({ path: upload.path, name: file.name });
        }

        let saved = 0;
        if (uploaded.length > 0) {
          saved = (await finalizeLandOfferFiles({ offerId: result.offerId, files: uploaded })).saved;
        }
        setProgress(null);
        setDone({ referenceNo: result.referenceNo, failedUploads: files.length - saved });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {
        setProgress(null);
        setSubmitError(t("ui.land.error_network"));
      }
    });
  }

  if (done) {
    return (
      <div className="au au-land topo">
        <div className="ld-shell ld-done">
          <img className="au-done__medal" src="/auth/i-medal.webp" alt="" />
          <h1 className="au-title">{t("ui.land.done_title")}</h1>
          <p className="ld-done__ref">
            <span>{t("ui.land.done_reference_label")}</span>
            <b dir="ltr">{done.referenceNo}</b>
          </p>
          <p className="au-note">{t("ui.land.done_text")}</p>
          {done.failedUploads > 0 ? (
            <p className="ld-warn">{t("ui.land.done_failed_uploads", { count: done.failedUploads })}</p>
          ) : null}
          {props.notice ? <p className="ld-fine">{props.notice}</p> : null}
          <Link href="/" className="btn btn-secondary">
            <Icon name="home" className="size-4" />
            {t("ui.land.done_home")}
          </Link>
        </div>
      </div>
    );
  }

  /*
   * COMPACT IS THE FIRST RULE (owner, 2026-12-11: «redesign this page completely to match our landing
   * page styling … the most important thing is the compact … it doesn't take so much space»). The same
   * questions, the same order, the same checks — on one panel instead of a column three screens long:
   * a head that is one row, five small cards (two columns of them from a laptop up), a choice that was a
   * full-width box per answer is a chip, a hint that repeated the label is the field's placeholder, and
   * the consent and the send button close the panel. Nothing was removed from what is asked or sent.
   */
  return (
    <div className="au au-land topo">
      <form
        noValidate
        className="ld-shell"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <header className="ld-head">
          <img className="ld-head__pic" src="/icons/i-land.webp" alt="" width={88} height={71} />
          <div>
            <h1 className="au-title">{t("ui.land.title")}</h1>
            {props.intro ? <p className="au-note">{props.intro}</p> : null}
          </div>
        </header>

        {submitError ? (
          <div role="alert" className="ld-alert">
            {submitError}
          </div>
        ) : null}

        <div className="ld-grid">
          <div className="ld-col">
            <Section icon="pin" title={t("ui.land.section_location")}>
              <div className="ld-two">
                <FormField id="governorate" label={t("ui.land.governorate_label")} error={errors.governorate}>
                  <select
                    id="governorate"
                    className="field"
                    value={governorateId ?? ""}
                    onChange={(event) => {
                      setGovernorateId(event.target.value ? Number(event.target.value) : null);
                      setDelegationId(null);
                      clearError("governorate");
                    }}
                    aria-invalid={Boolean(errors.governorate)}
                  >
                    <option value="">{t("ui.land.governorate_placeholder")}</option>
                    {props.governorates.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField id="delegation" label={t("ui.land.delegation_label")} error={errors.delegation}>
                  <select
                    id="delegation"
                    className="field disabled:opacity-60"
                    value={delegationId ?? ""}
                    disabled={!governorateId}
                    onChange={(event) => {
                      setDelegationId(event.target.value ? Number(event.target.value) : null);
                      clearError("delegation");
                    }}
                    aria-invalid={Boolean(errors.delegation)}
                  >
                    <option value="">
                      {governorateId ? t("ui.land.delegation_placeholder") : t("ui.land.delegation_pick_governorate_first")}
                    </option>
                    {delegationOptions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              {/* The example that used to stand under the box is its placeholder: same help, one line less. */}
              <FormField id="locationDescription" label={t("ui.land.location_description_label")}>
                <textarea
                  id="locationDescription"
                  rows={2}
                  maxLength={1000}
                  className="field"
                  placeholder={t("ui.land.location_description_hint")}
                  value={locationDescription}
                  onChange={(event) => setLocationDescription(event.target.value)}
                />
              </FormField>

              <div>
                {coords ? (
                  <p className="ld-located">
                    <span className="ld-chip ld-chip--on">
                      <Icon name="check" />
                      {t("ui.land.location_set")}
                    </span>
                    <span dir="ltr" className="tabular-nums">
                      {coords.latitude}, {coords.longitude}
                    </span>
                    <button type="button" className="ld-textbtn" onClick={() => setCoords(null)}>
                      {t("ui.land.location_remove")}
                    </button>
                  </p>
                ) : (
                  <button type="button" onClick={locate} disabled={locating} className="ld-chip ld-chip--gold">
                    <Icon name="locate" />
                    {locating ? t("ui.land.locating") : t("ui.land.locate_button")}
                  </button>
                )}
                {errors.coords ? <p className="error-text">{errors.coords}</p> : null}
              </div>
            </Section>

            <Section icon="tree" title={t("ui.land.section_property")}>
              <fieldset>
                <legend className="label">{t("ui.land.property_type_label")}</legend>
                <div className="ld-chips">
                  {props.propertyTypes.map((type) => (
                    <label key={type.id} className="ld-chip">
                      <input
                        type="radio"
                        name="propertyType"
                        className="sr-only"
                        checked={propertyTypeId === type.id}
                        onChange={() => {
                          setPropertyTypeId(type.id);
                          clearError("propertyType");
                        }}
                      />
                      {type.label}
                    </label>
                  ))}
                </div>
                <GroupError message={errors.propertyType} />
              </fieldset>

              <div className="ld-row">
                <FormField id="area" label={t("ui.land.area_label")} error={errors.area}>
                  <input
                    id="area"
                    inputMode="decimal"
                    dir="ltr"
                    className="field text-left"
                    placeholder={t("ui.land.area_placeholder")}
                    value={area}
                    onChange={(event) => {
                      setArea(event.target.value);
                      clearError("area");
                    }}
                    aria-invalid={Boolean(errors.area)}
                  />
                </FormField>
                <fieldset>
                  <legend className="label">{t("ui.land.unit_label")}</legend>
                  <div className="ld-seg">
                    {(["ha", "m2"] as const).map((unit) => (
                      <label key={unit} className="ld-chip">
                        <input
                          type="radio"
                          name="areaUnit"
                          className="sr-only"
                          checked={areaUnit === unit}
                          onChange={() => setAreaUnit(unit)}
                        />
                        {unit === "ha" ? t("ui.land.unit_ha") : t("ui.format.m2")}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>

              {hasTrees ? (
                <div className="ld-two">
                  <FormField id="treeCount" label={t("ui.land.tree_count_label")} error={errors.treeCount}>
                    <input
                      id="treeCount"
                      inputMode="numeric"
                      dir="ltr"
                      className="field text-left"
                      value={treeCount}
                      onChange={(event) => {
                        setTreeCount(event.target.value);
                        clearError("treeCount");
                      }}
                      aria-invalid={Boolean(errors.treeCount)}
                    />
                  </FormField>
                  <FormField id="treeAge" label={t("ui.land.tree_age_label")}>
                    <select id="treeAge" className="field" value={treeAgeId} onChange={(event) => setTreeAgeId(event.target.value)}>
                      <option value="">{t("ui.land.tree_age_unknown")}</option>
                      {props.treeAges.map((age) => (
                        <option key={age.id} value={age.id}>
                          {age.label}
                        </option>
                      ))}
                    </select>
                  </FormField>
                </div>
              ) : null}

              <fieldset>
                <legend className="label">{t("ui.land.irrigation_label")}</legend>
                <div className="ld-chips">
                  {(["rainfed", "irrigated"] as const).map((value) => (
                    <label key={value} className="ld-chip">
                      <input
                        type="radio"
                        name="irrigation"
                        className="sr-only"
                        checked={irrigation === value}
                        onChange={() => {
                          setIrrigation(value);
                          clearError("irrigation");
                        }}
                      />
                      <Icon name={value === "irrigated" ? "drop" : "sprout"} />
                      {t(IRRIGATION_TEXT_KEYS[value])}
                    </label>
                  ))}
                </div>
                <GroupError message={errors.irrigation} />
              </fieldset>

              {irrigation === "irrigated" ? (
                <FormField id="waterSource" label={t("ui.land.water_source_label")}>
                  <input
                    id="waterSource"
                    className="field"
                    maxLength={200}
                    placeholder={t("ui.land.water_source_hint")}
                    value={waterSource}
                    onChange={(event) => setWaterSource(event.target.value)}
                  />
                </FormField>
              ) : null}
            </Section>
          </div>

          <div className="ld-col">
            <Section icon="tag" title={t("ui.land.section_price")}>
              <div className="ld-row">
                <FormField id="price" label={t("ui.land.price_label")} error={errors.price}>
                  <input
                    id="price"
                    inputMode="decimal"
                    dir="ltr"
                    className="field text-left"
                    value={price}
                    onChange={(event) => {
                      setPrice(event.target.value);
                      clearError("price");
                    }}
                    aria-invalid={Boolean(errors.price)}
                  />
                </FormField>
                <label className="ld-chip">
                  <input type="checkbox" className="sr-only" checked={negotiable} onChange={(event) => setNegotiable(event.target.checked)} />
                  <Icon name="handshake" />
                  {t("ui.land.price_negotiable")}
                </label>
              </div>
            </Section>

            <Section icon="doc" title={t("ui.land.section_documents")}>
              {props.documents.length > 0 ? (
                <fieldset>
                  <legend className="label">{t("ui.land.documents_label")}</legend>
                  <div className="ld-chips">
                    {props.documents.map((doc) => (
                      <label key={doc.id} className="ld-chip">
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={documentIds.includes(doc.id)}
                          onChange={(event) =>
                            setDocumentIds((current) => (event.target.checked ? [...current, doc.id] : current.filter((id) => id !== doc.id)))
                          }
                        />
                        <Icon name="check" className="ld-chip__tick" />
                        {doc.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              <div>
                <input
                  ref={fileInput}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  className="sr-only"
                  id="files"
                  onChange={(event) => addFiles(event.target.files)}
                />
                <label htmlFor="files" className="ld-drop">
                  <span className="ld-drop__mark">
                    <Icon name="upload" />
                  </span>
                  <span>
                    <b>
                      {t("ui.land.files_label")} · {t("ui.land.files_add")}
                    </b>
                    <small>{t("ui.land.files_hint", { max_files: props.maxFiles, max_mb: props.maxFileSizeMb })}</small>
                  </span>
                </label>
                {files.length > 0 ? (
                  <ul className="ld-files">
                    {files.map((file, index) => (
                      <li key={`${file.name}-${index}`}>
                        <Icon name="doc" />
                        <span dir="auto" className="min-w-0 flex-1 truncate">
                          {file.name}
                        </span>
                        <span dir="ltr" className="tabular-nums">
                          {t("ui.land.file_size", { size: Math.round((file.size / (1024 * 1024)) * 10) / 10 })}
                        </span>
                        <button
                          type="button"
                          aria-label={t("ui.land.file_remove")}
                          title={t("ui.land.file_remove")}
                          onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                        >
                          <Icon name="close" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {errors.files ? <p className="error-text">{errors.files}</p> : null}
              </div>
            </Section>

            <Section icon="person" title={t("ui.land.section_contact")}>
              {/* Said once, in the section that asks who to call — not at the top of a long form. */}
              {props.prefill ? (
                <PrefillNote name={props.prefill.fullName} returning={props.prefill.requests > 0} />
              ) : (
                <SignInHint />
              )}

              <div className="ld-two">
                <FormField id="contactName" label={t("ui.land.contact_name_label")} error={errors.contactName}>
                  <input
                    id="contactName"
                    className="field"
                    autoComplete="name"
                    value={contactName}
                    onChange={(event) => {
                      setContactName(event.target.value);
                      clearError("contactName");
                    }}
                    aria-invalid={Boolean(errors.contactName)}
                  />
                </FormField>
                <FormField id="contactPhone" label={t("ui.land.contact_phone_label")} error={errors.contactPhone}>
                  <PhoneField
                    id="contactPhone"
                    placeholder="98 123 456"
                    international={props.allowInternationalPhone}
                    value={contactPhone}
                    onChange={(value) => {
                      setContactPhone(value);
                      clearError("contactPhone");
                    }}
                    aria-invalid={Boolean(errors.contactPhone)}
                  />
                </FormField>
              </div>
              <fieldset>
                <legend className="label">{t("ui.land.capacity_label")}</legend>
                <div className="ld-chips">
                  {(Object.keys(CAPACITY_TEXT_KEYS) as Capacity[]).map((value) => (
                    <label key={value} className="ld-chip">
                      <input
                        type="radio"
                        name="capacity"
                        className="sr-only"
                        checked={capacity === value}
                        onChange={() => {
                          setCapacity(value);
                          clearError("capacity");
                        }}
                      />
                      {t(CAPACITY_TEXT_KEYS[value])}
                    </label>
                  ))}
                </div>
                <GroupError message={errors.capacity} />
              </fieldset>
            </Section>
          </div>
        </div>

        {/* Not shown: catches automated submissions (LEAD-09). */}
        <div aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap", border: 0 }}>
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} />
          </label>
        </div>

        <footer className="ld-foot">
          <div className="ld-foot__words">
            <label className="ld-consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => {
                  setConsent(event.target.checked);
                  clearError("consent");
                }}
                aria-invalid={Boolean(errors.consent)}
              />
              <span>{props.consentText}</span>
            </label>
            {errors.consent ? <p className="error-text">{errors.consent}</p> : null}
            {props.notice ? <p className="ld-fine">{props.notice}</p> : null}
          </div>

          <div data-floating-cta="" className="ld-send">
            <button type="submit" disabled={pending} className="btn btn-primary">
              <Icon name="plane" className="size-4" />
              {pending ? (progress ?? t("ui.land.sending")) : t("ui.land.submit")}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}

function Section({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <section className="ld-sec">
      <h2 className="ld-sec__head">
        <span className="ld-sec__mark">
          <Icon name={icon} />
        </span>
        {title}
      </h2>
      <div className="ld-sec__body">{children}</div>
    </section>
  );
}

/** Radio groups have no single field to describe, so their message is focusable itself. */
function GroupError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" tabIndex={-1} data-error-anchor className="error-text outline-none">
      {message}
    </p>
  );
}
