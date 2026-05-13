import sharp from "sharp";

export const IMAGE_OVERLAY_ENGINE_VERSION = "overlay-v4-container-fonts";

const DEFAULT_JPEG_QUALITY = 92;
const DEFAULT_MARGIN_RATIO = 0.11;
const DEFAULT_MAX_TEXT_HEIGHT_RATIO = 0.3;
const DEFAULT_MAX_TEXT_WIDTH_RATIO = 0.78;
const DEFAULT_FONT_FAMILY = "Arial Black, Impact, DejaVu Sans, Arial, sans-serif";
const DEFAULT_OUTPUT_MIME_TYPE = "image/jpeg";
const FALLBACK_OVERLAY_TEXT = "NYC UPDATE";
const MAX_OVERLAY_WORDS = 8;
const MAX_OVERLAY_CHARS = 54;
const MIN_READABLE_FONT_RATIO = 0.064;
const VALID_LAYOUT_HINTS = new Set(["top", "center", "bottom", "auto"]);

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function normalizeOverlayText(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeOverlayText(value) {
  const normalized = normalizeOverlayText(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
  const ascii = normalized
    .replace(/&/g, " AND ")
    .replace(/[^A-Za-z0-9!?.,:'"$%#\- ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();

  return ascii;
}

function isUsableOverlayText(value) {
  const text = sanitizeOverlayText(value);
  if (!text) return false;

  const lettersAndNumbers = text.match(/[A-Z0-9]/g)?.length ?? 0;
  return lettersAndNumbers >= 3;
}

function fitOverlayText(value) {
  const words = sanitizeOverlayText(value).split(" ").filter(Boolean);
  if (words.length <= MAX_OVERLAY_WORDS && words.join(" ").length <= MAX_OVERLAY_CHARS) {
    return words.join(" ");
  }

  const fitted = [];
  for (const word of words) {
    const next = [...fitted, word].join(" ");
    if (fitted.length >= MAX_OVERLAY_WORDS || next.length > MAX_OVERLAY_CHARS) break;
    fitted.push(word);
  }

  return fitted.join(" ");
}

function resolveOverlayText(primaryText, fallbackText) {
  const primary = isUsableOverlayText(primaryText) ? fitOverlayText(primaryText) : "";
  if (primary) return primary;

  const fallback = isUsableOverlayText(fallbackText) ? fitOverlayText(fallbackText) : "";
  if (fallback) return fallback;

  return FALLBACK_OVERLAY_TEXT;
}

function estimateTextWidth(text, fontSize) {
  return [...text].reduce((width, char) => {
    if (char === " ") return width + fontSize * 0.34;
    if ("MW@#%&".includes(char)) return width + fontSize * 0.88;
    if ("I1!|".includes(char)) return width + fontSize * 0.36;
    if (/[A-Z0-9]/.test(char)) return width + fontSize * 0.72;
    return width + fontSize * 0.62;
  }, 0);
}

function breakLongWord(word, fontSize, maxWidth) {
  const chunks = [];
  let current = "";

  for (const char of word) {
    const next = `${current}${char}`;
    if (current && estimateTextWidth(next, fontSize) > maxWidth) {
      chunks.push(current);
      current = char;
    } else {
      current = next;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

function wrapText(text, fontSize, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let current = "";

  for (const word of words) {
    if (estimateTextWidth(word, fontSize) > maxWidth) {
      if (current) {
        lines.push(current);
        current = "";
      }
      lines.push(...breakLongWord(word, fontSize, maxWidth));
      continue;
    }

    const next = current ? `${current} ${word}` : word;
    if (current && estimateTextWidth(next, fontSize) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }

  if (current) lines.push(current);
  return lines;
}

function chooseTextLayout(text, width, height, options = {}) {
  const margin = Math.round(width * (options.marginRatio ?? DEFAULT_MARGIN_RATIO));
  const maxWidth = Math.min(
    width - margin * 2,
    Math.round(width * (options.maxTextWidthRatio ?? DEFAULT_MAX_TEXT_WIDTH_RATIO)),
  );
  const maxTextHeight = Math.round(
    height * (options.maxTextHeightRatio ?? DEFAULT_MAX_TEXT_HEIGHT_RATIO),
  );
  const maxFontSize = Math.round(Math.min(width * 0.14, 150));
  const minFontSize = Math.min(
    maxFontSize,
    Math.round(Math.max(width * MIN_READABLE_FONT_RATIO, 58)),
  );
  const maxLines = options.maxLines ?? 3;

  for (let fontSize = maxFontSize; fontSize >= minFontSize; fontSize -= 4) {
    const strokeWidth = Math.max(5, Math.round(fontSize * 0.095));
    const safeLineWidth = maxWidth - strokeWidth * 2;
    const lines = wrapText(text, fontSize, safeLineWidth);
    const lineHeight = Math.round(fontSize * 1.02);
    const totalTextHeight = lineHeight * lines.length;
    const longestLineWidth = Math.max(
      ...lines.map((line) => estimateTextWidth(line, fontSize)),
    );

    if (
      lines.length <= maxLines &&
      totalTextHeight <= maxTextHeight &&
      longestLineWidth <= safeLineWidth
    ) {
      return {
        lines,
        fontSize,
        lineHeight,
        margin,
        maxWidth,
        strokeWidth,
        longestLineWidth,
        totalTextHeight,
      };
    }
  }

  const fontSize = minFontSize;
  const strokeWidth = Math.max(5, Math.round(fontSize * 0.095));
  const safeLineWidth = maxWidth - strokeWidth * 2;
  const lines = wrapText(text, fontSize, safeLineWidth).slice(0, maxLines);
  const lineHeight = Math.round(fontSize * 1.02);
  return {
    lines,
    fontSize,
    lineHeight,
    margin,
    maxWidth,
    strokeWidth,
    longestLineWidth: Math.max(...lines.map((line) => estimateTextWidth(line, fontSize))),
    totalTextHeight: lineHeight * lines.length,
  };
}

function resolveLayoutHint(
  layoutHint,
  { subjectPlacement, avoidSubjectWithText, lineCount = 1 } = {},
) {
  const normalizedLayout = VALID_LAYOUT_HINTS.has(layoutHint) ? layoutHint : "auto";
  const normalizedSubject = ["top", "center", "bottom", "full_frame"].includes(
    subjectPlacement,
  )
    ? subjectPlacement
    : "unknown";

  if (!avoidSubjectWithText) return normalizedLayout;

  if (normalizedSubject === "center") {
    if (normalizedLayout === "center" || normalizedLayout === "auto") {
      return lineCount >= 3 ? "top" : "bottom";
    }
  }

  if (normalizedSubject === "bottom" && normalizedLayout === "bottom") return "top";
  if (normalizedSubject === "top" && normalizedLayout === "top") return "bottom";

  return normalizedLayout;
}

function getBlockTop(layoutHint, height, margin, totalTextHeight, textLineCount) {
  const safeTop = margin;
  const safeBottom = height - margin - totalTextHeight;

  if (layoutHint === "top") return safeTop;
  if (layoutHint === "bottom") return Math.max(safeTop, safeBottom);
  if (layoutHint === "auto" && textLineCount >= 3) {
    return safeTop;
  }
  return Math.max(safeTop, Math.round((height - totalTextHeight) / 2));
}

export function createOverlaySvg({
  text,
  fallbackText,
  width,
  height,
  layoutHint = "auto",
  subjectPlacement,
  avoidSubjectWithText = false,
}) {
  const overlayText = resolveOverlayText(text, fallbackText);
  const layout = chooseTextLayout(overlayText, width, height);
  const normalizedLayout = resolveLayoutHint(layoutHint, {
    subjectPlacement,
    avoidSubjectWithText,
    lineCount: layout.lines.length,
  });
  const blockTop = getBlockTop(
    normalizedLayout,
    height,
    layout.margin,
    layout.totalTextHeight,
    layout.lines.length,
  );
  const blockPaddingX = Math.round(layout.fontSize * 0.28);
  const blockPaddingY = Math.round(layout.fontSize * 0.26);
  const textAnchorX = Math.round(width / 2);
  const firstBaseline = blockTop + layout.fontSize;
  const scrimWidth = Math.min(
    width - layout.margin * 2,
    Math.ceil(layout.longestLineWidth + layout.strokeWidth * 2 + blockPaddingX * 2),
  );
  const scrimX = Math.round((width - scrimWidth) / 2);
  const scrimY = blockTop - blockPaddingY;
  const scrimHeight = layout.totalTextHeight + blockPaddingY * 2;

  const textRows = layout.lines
    .map((line, index) => {
      const y = firstBaseline + index * layout.lineHeight;
      return `<text x="${textAnchorX}" y="${y}" text-anchor="middle">${escapeXml(line)}</text>`;
    })
    .join("");

  // A tight translucent scrim plus stroked duplicate text preserves contrast
  // without turning the overlay into a full-width gray panel.
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <filter id="text-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="${Math.round(layout.fontSize * 0.08)}" stdDeviation="${Math.round(layout.fontSize * 0.07)}" flood-color="#000000" flood-opacity="0.75"/>
    </filter>
  </defs>
  <rect x="${scrimX}" y="${scrimY}" width="${scrimWidth}" height="${scrimHeight}" rx="${Math.round(layout.fontSize * 0.18)}" fill="#000000" opacity="0.24"/>
  <g font-family="${DEFAULT_FONT_FAMILY}" font-size="${layout.fontSize}" font-weight="900" letter-spacing="0" dominant-baseline="alphabetic" filter="url(#text-shadow)">
    <g fill="none" stroke="#000000" stroke-width="${layout.strokeWidth}" stroke-linejoin="round" paint-order="stroke">${textRows}</g>
    <g fill="#ffffff">${textRows}</g>
  </g>
</svg>`;
}

export async function composeCaptionOverlay(baseImage, options = {}) {
  const input = Buffer.from(baseImage.base64, "base64");
  const base = sharp(input, { limitInputPixels: false }).rotate();
  const metadata = await base.metadata();
  const width = baseImage.width ?? metadata.width;
  const height = baseImage.height ?? metadata.height;

  if (!width || !height) {
    throw new Error("Unable to determine base image dimensions for composition");
  }

  const svg = createOverlaySvg({
    text: options.overlayText,
    fallbackText: options.fallbackText,
    width,
    height,
    layoutHint: options.layoutHint ?? "auto",
    subjectPlacement: options.subjectPlacement,
    avoidSubjectWithText: options.avoidSubjectWithText,
  });
  const svgBuffer = Buffer.from(svg);
  const output = await base
    .resize(width, height, { fit: "cover" })
    .composite([{ input: svgBuffer, top: 0, left: 0, blend: "over" }])
    .jpeg({ quality: options.quality ?? DEFAULT_JPEG_QUALITY, mozjpeg: true })
    .toBuffer();
  const base64 = output.toString("base64");

  return {
    base64,
    mimeType: DEFAULT_OUTPUT_MIME_TYPE,
    width,
    height,
    overlayText: resolveOverlayText(options.overlayText, options.fallbackText),
    layoutHint: options.layoutHint ?? "auto",
    svg,
    finalCompositedJpegUrl: `data:${DEFAULT_OUTPUT_MIME_TYPE};base64,${base64}`,
  };
}
