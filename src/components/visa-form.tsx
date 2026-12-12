"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDownToLine,
  Check,
  ChevronDown,
  FileCheck2,
  FileText,
  Globe2,
  LockKeyhole,
  MapPin,
  Moon,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sun,
  UserRound,
} from "lucide-react";
import { Button } from "./ui/button";
import { PdfPreview } from "./pdf-preview";
import { SiteFooter } from "./site-footer";
import { countries } from "@/lib/countries";
import { nationalities } from "@/lib/nationalities";
import {
  defaults,
  filename,
  purposes,
  requiredKeys,
  schema,
  today,
  formatDate,
  type FormValues,
} from "@/lib/validation";
import { generatePdf } from "@/lib/pdf-generator";
import { mappingSchema, type Mapping } from "@/lib/pdf-coordinates";

export function VisaForm() {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onChange",
  });
  const values = useWatch({ control: form.control }) as FormValues;
  const [dark, setDark] = useState(false);
  const [tab, setTab] = useState("form");
  const [template, setTemplate] = useState<Uint8Array | null>(null);
  const [mapping, setMapping] = useState<Mapping | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);
  const [fitErrors, setFitErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const resetDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (resetOpen) resetDialog.current?.showModal();
    else resetDialog.current?.close();
  }, [resetOpen]);
  const revision = useRef(0);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    let live = true;
    void (async () => {
      const response = await fetch("/templates/visa-undertaking-form.pdf");
      if (!response.ok) return;
      const data = new Uint8Array(await response.arrayBuffer());
      await generatePdf(data, defaults, null);
      if (live) setTemplate(data);
      const map = await fetch("/templates/coordinates.json");
      if (map.ok) {
        const parsed = mappingSchema.safeParse(await map.json());
        if (parsed.success && live) setMapping(parsed.data);
      }
    })().catch(() => {
      if (live)
        setNotice(
          "Template setup is incomplete. Supply the original single-page US Letter PDF.",
        );
    });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    const saved = urls.current;
    return () => {
      saved.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);
  useEffect(() => {
    const id = ++revision.current;
    if (!template) return;
    const timer = setTimeout(() => {
      setBusy(true);
      void generatePdf(template, values, mapping)
        .then((result) => {
          if (id === revision.current) {
            setBytes(result.bytes);
            setFitErrors(result.errors);
            setNotice("");
          }
        })
        .catch(() => {
          if (id === revision.current) {
            setBytes(null);
            setNotice(
              "PDF generation failed. Check that the coordinate mapping matches the original template.",
            );
          }
        })
        .finally(() => {
          if (id === revision.current) setBusy(false);
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [template, mapping, values]);
  const validation = schema.safeParse(values);
  const invalid = new Set(
    validation.success
      ? []
      : validation.error.issues.map((i) => String(i.path[0])),
  );
  const completed = requiredKeys.filter(
    (k) =>
      values[k] &&
      !invalid.has(k) &&
      !(k === "purpose" && invalid.has("customPurpose")),
  ).length;
  const percent = Math.round((completed / 9) * 100);
  const ready =
    validation.success &&
    !!template &&
    !!mapping &&
    !!bytes &&
    !busy &&
    !Object.keys(fitErrors).length;
  const getUrl = useCallback((data: Uint8Array) => {
    const url = URL.createObjectURL(
      new Blob([Uint8Array.from(data).buffer], { type: "application/pdf" }),
    );
    urls.current.add(url);
    return url;
  }, []);
  async function output(print: boolean) {
    if (!ready || !template || !mapping) return;
    const parsed = schema.safeParse(form.getValues());
    if (!parsed.success) return;
    const win = print ? window.open("about:blank", "_blank") : null;
    if (win) win.opener = null;
    if (print && !win) {
      setNotice("Allow a new tab to open the PDF for printing.");
      return;
    }
    try {
      const result = await generatePdf(template, parsed.data, mapping);
      if (Object.keys(result.errors).length) {
        setFitErrors(result.errors);
        win?.close();
        return;
      }
      const url = getUrl(result.bytes);
      if (print && win) {
        win.location.href = url;
        setNotice(
          "PDF opened. Use the PDF viewer’s Print button (or Ctrl/Cmd+P) to open the browser print dialog.",
        );
      } else {
        const a = document.createElement("a");
        a.href = url;
        a.download = filename(parsed.data.fullName);
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => {
          URL.revokeObjectURL(url);
          urls.current.delete(url);
        }, 60000);
      }
    } catch {
      win?.close();
      setNotice(
        "Unable to prepare the document. Please check the template setup.",
      );
    }
  }
  function field(
    name: keyof FormValues,
    label: string,
    placeholder: string,
    type = "text",
    hint?: string,
  ) {
    const alias =
      name === "place" || name === "signingDate" ? "placeDate" : name;
    const error =
      form.formState.errors[name]?.message ||
      fitErrors[alias] ||
      (name === "fullName" ? fitErrors.introName : undefined);
    return (
      <div className="field" key={name}>
        <label htmlFor={name}>
          {label} <span>*</span>
        </label>
        {name === "address" ? (
          <textarea
            id={name}
            placeholder={placeholder}
            {...form.register(name)}
            aria-invalid={!!error}
            aria-describedby={`${name}-help`}
            rows={2}
          />
        ) : (
          <input
            id={name}
            type={type}
            lang={type === "date" ? "en-GB" : undefined}
            placeholder={placeholder}
            max={name === "dob" ? today() : undefined}
            {...form.register(name)}
            onClick={
              type === "date"
                ? (event) => {
                    try {
                      event.currentTarget.showPicker?.();
                    } catch {
                      /* Native calendar control remains available. */
                    }
                  }
                : undefined
            }
            list={
              name === "nationality"
                ? "nationality-list"
                : name === "returnCountry"
                  ? "country-list"
                  : undefined
            }
            autoComplete="off"
            aria-invalid={!!error}
            aria-describedby={`${name}-help`}
          />
        )}
        <small id={`${name}-help`} className={error ? "error" : ""}>
          {error ||
            (type === "date"
              ? `PDF: ${formatDate(values[name]) || "DD/MM/YYYY"}`
              : hint)}
        </small>
      </div>
    );
  }
  return (
    <div className={dark ? "app dark" : "app"}>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" href="/" aria-label="Visa Undertaking home">
            <span className="brand-icon">
              <FileCheck2 size={25} />
            </span>
            <span>
              <strong>Visa Undertaking Form</strong>
              <small>Fill, Preview, Download &amp; Print</small>
            </span>
          </Link>
          <nav className="header-nav" aria-label="Main navigation">
            <a
              className="nav-current"
              href="#applicant-form"
              onClick={() => setTab("form")}
            >
              Prepare form
            </a>
            <a
              href="/templates/visa-undertaking-form.pdf"
              download="Visa_Undertaking_Form_Original.pdf"
            >
              Original PDF
            </a>
            <a href="#visa-resources">Visa resources</a>
          </nav>
          <div className="header-actions">
            <span className="privacy-badge">
              <ShieldCheck size={14} />
              100% Client-Side
            </span>
            <Button
              variant="ghost"
              aria-label={dark ? "Use light theme" : "Use dark theme"}
              title="Toggle theme"
              onClick={() => setDark((v) => !v)}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </Button>
          </div>
        </div>
      </header>
      <main>
        <div className="intro">
          <div>
            <span className="eyebrow">DOCUMENT PREPARATION</span>
            <h1>Prepare your visa undertaking.</h1>
            <p>
              Fill in your details, review the original form, and download a
              copy to sign.
            </p>
          </div>
          <a
            className="document-meta"
            href="/templates/visa-undertaking-form.pdf"
            download="Visa_Undertaking_Form_Original.pdf"
          >
            <FileText size={20} />
            <span>
              Original blank PDF<small>Download the unfilled template</small>
            </span>
            <ArrowDownToLine size={16} />
          </a>
        </div>
        <div className="mobile-tabs">
          <button
            className={tab === "form" ? "selected" : ""}
            aria-pressed={tab === "form"}
            onClick={() => setTab("form")}
          >
            Applicant form
          </button>
          <button
            className={tab === "preview" ? "selected" : ""}
            aria-pressed={tab === "preview"}
            onClick={() => setTab("preview")}
          >
            Document preview
          </button>
        </div>
        <div className="workspace">
          <section
            id="applicant-form"
            className={`form-panel ${tab === "preview" ? "mobile-hidden" : ""}`}
          >
            <div className="panel-heading">
              <div>
                <h2>Applicant information</h2>
                <p>Use your details exactly as shown on your passport.</p>
              </div>
              <span className="required-note">* Required</span>
            </div>
            <div className="progress-area">
              <div>
                <span>{completed} of 9 details complete</span>
                <strong>{percent}%</strong>
              </div>
              <div
                className="progress-track"
                role="progressbar"
                aria-label="Form completion"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <i style={{ width: `${percent}%` }} />
              </div>
            </div>
            <form onSubmit={(e) => e.preventDefault()} autoComplete="off">
              <datalist id="country-list">
                {countries.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <datalist id="nationality-list">
                {nationalities.map((nationality) => (
                  <option key={nationality} value={nationality} />
                ))}
              </datalist>
              <fieldset>
                <legend>
                  <span className="section-icon">
                    <UserRound size={17} />
                  </span>
                  <span>Personal details</span>
                  <span className="section-number">01</span>
                </legend>
                <div className="field-grid">
                  {field("fullName", "Full name", "As in passport", "text")}
                  {field("passport", "Passport number", "e.g. A12345678")}
                </div>
                <div className="field-grid">
                  {field("nationality", "Nationality", "Bangladeshi")}
                  {field("dob", "Date of birth", "", "date")}
                </div>
                {field(
                  "address",
                  "Address in Bangladesh",
                  "House, road, area, city and postal code",
                )}
              </fieldset>
              <fieldset>
                <legend>
                  <span className="section-icon">
                    <Globe2 size={17} />
                  </span>
                  <span>Travel information</span>
                  <span className="section-number">02</span>
                </legend>
                <div className="field-grid">
                  <div className="field">
                    <label htmlFor="purpose">
                      Purpose of visit <span>*</span>
                    </label>
                    <div className="select-wrap">
                      <select id="purpose" {...form.register("purpose")}>
                        {purposes.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                      <ChevronDown size={15} />
                    </div>
                  </div>
                  {field(
                    "returnCountry",
                    "Return country",
                    "Select country",
                    "text",
                  )}
                </div>
                {values.purpose === "Other" &&
                  field(
                    "customPurpose",
                    "Custom purpose",
                    "Describe the purpose of your visit",
                  )}
              </fieldset>
              <fieldset>
                <legend>
                  <span className="section-icon">
                    <MapPin size={17} />
                  </span>
                  <span>Signing information</span>
                  <span className="section-number">03</span>
                </legend>
                <div className="field-grid">
                  {field("place", "Place of signing", "e.g. Dhaka")}
                  {field("signingDate", "Date of signing", "", "date")}
                </div>
                <div className="signature-note">
                  <FileText size={17} />
                  <p>
                    <strong>Sign by hand after printing</strong>The signature
                    space is left blank. For minor applicants, both parents must
                    sign.
                  </p>
                </div>
              </fieldset>
              <div className="form-bottom">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    if (
                      Object.entries(form.getValues()).some(
                        ([key, value]) =>
                          value !== defaults[key as keyof FormValues],
                      )
                    )
                      setResetOpen(true);
                    else form.reset(defaults);
                  }}
                >
                  <RotateCcw size={15} /> Reset form
                </Button>
                <span>
                  <LockKeyhole size={12} /> Never saved or uploaded
                </span>
              </div>
            </form>
            <div className="action-card">
              <div className="ready-label">
                <span className={ready ? "status-ready" : "status-pending"} />
                <span>
                  {ready
                    ? "Your document is ready"
                    : !template || !mapping
                      ? "Original template setup required to download"
                      : "Complete your details to download"}
                </span>
              </div>
              <div className="action-buttons">
                <Button
                  variant="outline"
                  onClick={() => {
                    setTab("preview");
                    document
                      .querySelector(".preview-shell")
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                >
                  <FileText size={16} /> Preview
                </Button>
                <Button
                  disabled={!ready}
                  onClick={() => {
                    void output(false);
                  }}
                >
                  <ArrowDownToLine size={16} />
                  Download PDF
                </Button>
              </div>
              <Button
                className="print-button"
                variant="ghost"
                disabled={!ready}
                onClick={() => {
                  void output(true);
                }}
              >
                <Printer size={15} /> Print document
              </Button>
              <p>
                US Letter (8.5 × 11 in) <span>·</span> Single page{" "}
                <span>·</span> No watermark
              </p>
            </div>
          </section>
          <aside
            className={`preview-panel ${tab === "form" ? "mobile-hidden" : ""}`}
          >
            <div className="preview-top">
              <div>
                <h2>Live document preview</h2>
                <p>Your details, in the original undertaking form.</p>
              </div>
              <span className="original-badge">
                {template ? (
                  <>
                    <Check size={13} /> Original format
                  </>
                ) : (
                  "Template pending"
                )}
              </span>
            </div>
            <PdfPreview bytes={bytes} busy={busy} />
            <div className="privacy-note">
              <ShieldCheck size={21} />
              <p>
                <strong>Your privacy comes first.</strong>Your information is
                processed entirely in your browser. We do not collect, transmit
                or store your personal information.
              </p>
            </div>
          </aside>
        </div>
        {notice && (
          <div role="status" className="notice">
            {notice}
          </div>
        )}
      </main>
      <SiteFooter />
      <div className="mobile-actions">
        <Button
          variant="outline"
          onClick={() => setTab(tab === "form" ? "preview" : "form")}
        >
          {tab === "form" ? "Preview" : "Edit form"}
        </Button>
        <Button
          disabled={!ready}
          onClick={() => {
            void output(false);
          }}
        >
          <ArrowDownToLine size={16} /> Download PDF
        </Button>
        <Button
          aria-label="Print document"
          variant="outline"
          disabled={!ready}
          onClick={() => {
            void output(true);
          }}
        >
          <Printer size={16} />
        </Button>
      </div>
      <dialog
        ref={resetDialog}
        onCancel={() => setResetOpen(false)}
        aria-modal="true"
        aria-labelledby="reset-title"
        className="modal"
      >
        <h2 id="reset-title">Reset your form?</h2>
        <p>This clears all applicant information from this page.</p>
        <div>
          <Button
            variant="outline"
            autoFocus
            onClick={() => setResetOpen(false)}
          >
            Keep editing
          </Button>
          <Button
            onClick={() => {
              form.reset(defaults);
              setFitErrors({});
              setResetOpen(false);
            }}
          >
            Reset form
          </Button>
        </div>
      </dialog>
    </div>
  );
}
