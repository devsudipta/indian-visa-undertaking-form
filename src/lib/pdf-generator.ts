import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { formatDate, type FormValues } from "./validation";
import { overlayKeys, type Mapping } from "./pdf-coordinates";
export class FitError extends Error {
  constructor(
    public field: string,
    message: string,
  ) {
    super(message);
  }
}
export async function templateHash(bytes: Uint8Array) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", Uint8Array.from(bytes).buffer),
    ),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (font.widthOfTextAtSize(word, size) > width) return null;
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
export async function generatePdf(
  template: Uint8Array,
  values: FormValues,
  mapping: Mapping | null,
) {
  const doc = await PDFDocument.load(template);
  const pages = doc.getPages();
  if (
    pages.length !== 1 ||
    Math.abs(pages[0].getWidth() - 612) > 0.1 ||
    Math.abs(pages[0].getHeight() - 792) > 0.1 ||
    pages[0].getRotation().angle !== 0
  )
    throw new Error(
      "The template must be one unrotated US Letter page (612 × 792 points).",
    );
  if (!mapping)
    return {
      bytes: Uint8Array.from(template),
      errors: {} as Record<string, string>,
    };
  if ((await templateHash(template)) !== mapping.templateSha256)
    throw new Error("The coordinate mapping does not match this template.");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const errors: Record<string, string> = {};
  const content = {
    introName: values.fullName,
    fullName: values.fullName,
    passport: values.passport,
    nationality: values.nationality,
    dob: formatDate(values.dob),
    address: values.address,
    purpose: values.purpose === "Other" ? values.customPurpose : values.purpose,
    returnCountry: values.returnCountry,
    placeDate: [values.place, formatDate(values.signingDate)]
      .filter(Boolean)
      .join(", "),
  };
  for (const key of overlayKeys) {
    const value = content[key].trim().replace(/\s+/g, " ");
    if (!value) continue;
    const b = mapping.boxes[key];
    let fit: { size: number; lines: string[] } | null = null;
    try {
      for (let size = b.fontSize; size >= 9; size -= 0.25) {
        const lines = wrap(value, font, size, b.width);
        if (lines && lines.length * size * 1.2 <= b.height) {
          fit = { size, lines };
          break;
        }
      }
    } catch {
      errors[key] =
        "This field contains characters unsupported by the template font. Use passport Latin spelling.";
      continue;
    }
    if (!fit) {
      errors[key] =
        "This value does not fit the original PDF space. Please shorten it.";
      continue;
    }
    fit.lines.forEach((line, i) =>
      pages[0].drawText(line, {
        x: b.x,
        y: b.y + b.height - fit.size - i * fit.size * 1.2,
        size: fit.size,
        font,
        color: rgb(0, 0, 0),
      }),
    );
  }
  return { bytes: await doc.save(), errors };
}
