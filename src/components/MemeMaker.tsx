import React, { useEffect, useRef, useState } from "react";
import "./MemeMaker.css";
import {
  loadImage,
  saveImage,
  clearImage,
  loadTemplateUrl,
  saveTemplateUrl,
  clearTemplateUrl,
  getCustomTemplateById,
} from "../lib/imageStore";
import {
  TEMPLATE_BOXES,
  DEFAULT_BOXES,
  getTemplateBoxes,
  calculateHandlePlacement,
  calculateClampedCoordinate,
  calculateEffectiveFontSize,
  isPlainBoxStyle,
  type TemplateTextBox,
  type HandlePlacement,
} from "../lib/templateBoxes";
import {
  fetchTemplates,
  saveTemplate,
  type DbTemplate,
} from "../lib/templatesDb";
import { getAdminSession } from "../lib/adminAuth";
import { matchesTemplateSearch } from "../lib/templateSearch";

export {
  TEMPLATE_BOXES,
  DEFAULT_BOXES,
  getTemplateBoxes,
  calculateHandlePlacement,
  calculateClampedCoordinate,
};
export type { TemplateTextBox };

type TextLayer = {
  id: number;
  text: string;
  color: string;
  fontSize: number;
  x: number;
  y: number;
  rotation?: number;
  width?: number;
  fontFamily?: string;
  isPlain?: boolean;
};

type ResizeHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

type TransformState =
  | {
      mode: "drag";
      id: number | string;
      isLayer: boolean;
      startX: number;
      startY: number;
      initialX: number;
      initialY: number;
    }
  | {
      mode: "rotate";
      id: number | string;
      isLayer: boolean;
      centerX: number;
      centerY: number;
      initialRotation: number;
      startAngle: number;
    }
  | {
      mode: "resize";
      id: number | string;
      isLayer: boolean;
      handle: ResizeHandle;
      startX: number;
      startY: number;
      initialWidth: number;
      initialFontSize: number;
      centerX: number;
      centerY: number;
    };

const DEFAULT_IMAGE = "/templates/cdn/1.webp";
const EDITOR_TABS = ["Text", "Style", "Media"] as const;
type EditorTab = typeof EDITOR_TABS[number];

const DO_SPACES_BASE_URL =
  "https://mememaker-templates.nyc3.cdn.digitaloceanspaces.com";

const templates = Array.from({ length: 20 }, (_, i) => ({
  id: i + 1,
  thumbnail: `/templates/cdn/${i + 1}.webp`,
  full: `/templates/cdn/${i + 1}.webp`,
}));

export const TEMPLATE_ALIAS_MAP: Record<string, number> = {
  "confused-nick": 1,
  "nick-young": 1,
  "left-exit": 2,
  "left-exit-12": 2,
  "car-swerving": 2,
  "two-buttons": 3,
  "epic-handshake": 4,
  "handshake": 4,
  "change-my-mind": 5,
  "crowder": 5,
  "distracted-boyfriend": 6,
  "distracted": 6,
  "woman-yelling-at-cat": 7,
  "yelling-cat": 7,
  "smudge": 7,
  "doge": 8,
  "buff-doge": 8,
  "cheems": 8,
  "buff-doge-vs-cheems": 8,
  "bernie": 9,
  "bernie-sanders": 9,
  "once-again-asking": 9,
  "always-has-been": 10,
  "astronaut": 10,
  "jim-halpert": 11,
  "whiteboard": 11,
  "the-office": 11,
  "leo-dicaprio": 12,
  "laughing-leo": 12,
  "anakin-and-padme": 13,
  "anakin": 13,
  "padme": 13,
  "trade-offer": 14,
  "panik-kalm-panik": 15,
  "panik": 15,
  "expanding-brain": 16,
  "brain": 16,
  "is-this-a-pigeon": 17,
  "pigeon": 17,
  "disaster-girl": 18,
  "theyre-the-same-picture": 19,
  "same-picture": 19,
  "harold": 20,
  "hide-the-pain-harold": 20,
};

export const TEMPLATE_NAMES: Record<number, string> = {
  1: "Confused Nick Young",
  2: "Left Exit 12 - Car Swerving",
  3: "Two Buttons",
  4: "Epic Handshake",
  5: "Change My Mind",
  6: "Distracted Boyfriend",
  7: "Woman Yelling at Cat",
  8: "Buff Doge vs. Cheems",
  9: "Bernie I Am Once Again Asking",
  10: "Always Has Been",
  11: "Jim Halpert Explaining to Whiteboard",
  12: "Leonardo DiCaprio Laughing",
  13: "Anakin and Padme",
  14: "Trade Offer",
  15: "Panik Kalm Panik",
  16: "Expanding Brain",
  17: "Is This a Pigeon?",
  18: "Disaster Girl",
  19: "They're the Same Picture",
  20: "Hide the Pain Harold",
};

/** Animated arrow overlay that points at the Download button after Generate is clicked */
function DownloadHint({
  x,
  y,
  onDismiss,
}: {
  x: number;
  y: number;
  onDismiss: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 4500);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <div
      className="download-hint-overlay"
      style={{ left: x, top: y + 28 }}
      onClick={onDismiss}
    >
      <svg
        className="download-hint-arrow"
        viewBox="0 0 24 24"
        width="32"
        height="32"
        fill="none"
        stroke="#19bde7"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polyline points="18 15 12 9 6 15" />
      </svg>
      <span className="download-hint-label">Save your meme!</span>
    </div>
  );
}

export default function MemeMaker() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadedImageRef = useRef<{ src: string; img: HTMLImageElement } | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const selectionRevisionRef = useRef(0);
  const drawRevisionRef = useRef(0);
  const pointerEventRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const pendingDragCoordsRef = useRef<{
    id: string | number;
    isLayer: boolean;
    x: number;
    y: number;
  } | null>(null);

  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(1);
  const [image, setImage] = useState(DEFAULT_IMAGE);
  const [imageStatus, setImageStatus] = useState<{ src: string; state: "loading" | "ready" | "error" }>({
    src: DEFAULT_IMAGE, state: "loading",
  });
  const [exportError, setExportError] = useState<string | null>(null);
  const imageReady = imageStatus.src === image && imageStatus.state === "ready";
  const [templateTitle, setTemplateTitle] = useState(TEMPLATE_NAMES[1]);
  const [topText, setTopText] = useState("");
  const [bottomText, setBottomText] = useState("");
  const [boxTexts, setBoxTexts] = useState<Record<string, string>>({});
  const [boxColors, setBoxColors] = useState<Record<string, string>>({});
  const [boxPositions, setBoxPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [boxRotations, setBoxRotations] = useState<Record<string, number>>({});
  const [boxWidths, setBoxWidths] = useState<Record<string, number>>({});
  const [boxFontSizes, setBoxFontSizes] = useState<Record<string, number>>({});
  const [transformState, setTransformState] = useState<TransformState | null>(null);

  const [isAdmin, setIsAdmin] = useState(false);
  const [dbTemplates, setDbTemplates] = useState<DbTemplate[]>([]);
  const [adminSaveMessage, setAdminSaveMessage] = useState<string | null>(null);

  const [globalFontStyle, setGlobalFontStyle] = useState<"classic" | "slim-black">("classic");
  const [boxPlainOverrides, setBoxPlainOverrides] = useState<Record<string, boolean>>({});

  const [textColor, setTextColor] = useState("#ffffff");
  const [fontSize, setFontSize] = useState(52);

  const [watermark, setWatermark] = useState(false);
  const [privateMeme, setPrivateMeme] = useState(false);
  const [anonymous, setAnonymous] = useState(false);

  const [layers, setLayers] = useState<TextLayer[]>([]);

  const [generated, setGenerated] = useState<string | null>(null);
  const [showOptions, setShowOptions] = useState(false);

  const [controlTab, setControlTab] = useState<EditorTab>("Text");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 150);
    return () => clearTimeout(timer);
  }, [search]);

  const [focusedBoxId, setFocusedBoxId] = useState<string | null>(null);
  const [hoveredBoxId, setHoveredBoxId] = useState<string | null>(null);

  const downloadBtnRef = useRef<HTMLButtonElement>(null);
  const [showHint, setShowHint] = useState(false);
  const [hintPos, setHintPos] = useState<{ x: number; y: number } | null>(null);


  const currentDbTemplate = dbTemplates.find((t) => t.id === selectedTemplateId);
  const baseBoxes = currentDbTemplate?.boxes || getTemplateBoxes(selectedTemplateId);

  const activeBoxes = baseBoxes.map((box) => ({
    ...box,
    x: boxPositions[box.id]?.x ?? box.x,
    y: boxPositions[box.id]?.y ?? box.y,
  }));

  const drawMeme = (includeLayers = false) => {
    const revision = ++drawRevisionRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const renderOnImage = (img: HTMLImageElement) => {
      const targetWidth = Math.min(1600, Math.max(1000, img.width));
      const targetHeight = Math.round(img.height * (targetWidth / img.width));

      // Only reallocate canvas buffer if dimensions actually changed
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const drawText = (
        text: string,
        x: number,
        y: number,
        size: number = fontSize,
        color: string = textColor,
        align: CanvasTextAlign = "center",
        maxWidthPx?: number,
        rotationDeg: number = 0,
        fontFamily: string = "Impact, Arial Black, sans-serif",
        isPlain: boolean = false
      ) => {
        if (!text || !text.trim()) return;

        const renderedText = isPlain ? text : text.toUpperCase();

        const px = canvas.width * x;
        const py = canvas.height * y;

        ctx.save();
        ctx.translate(px, py);
        if (rotationDeg) {
          ctx.rotate((rotationDeg * Math.PI) / 180);
        }

        ctx.textAlign = align;
        ctx.textBaseline = "middle";

        if (isPlain) {
          ctx.font = `600 ${size}px ${fontFamily}`;
          ctx.fillStyle = color;
        } else {
          ctx.font = `900 ${size}px ${fontFamily}`;
          ctx.fillStyle = color;
          ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
          ctx.shadowBlur = Math.max(2, Math.round(size / 15));
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = Math.max(1, Math.round(size / 30));
        }

        // Word-wrap and newline handling relative to local (0, 0)
        const lines: string[] = [];
        const rawLines = renderedText.split("\n");

        if (maxWidthPx) {
          for (const rawLine of rawLines) {
            const words = rawLine.split(" ");
            let currentLine = "";
            for (const word of words) {
              const testLine = currentLine ? `${currentLine} ${word}` : word;
              const testWidth = ctx.measureText(testLine).width;
              if (testWidth > maxWidthPx && currentLine) {
                lines.push(currentLine);
                currentLine = word;
              } else {
                currentLine = testLine;
              }
            }
            if (currentLine) lines.push(currentLine);
          }
        } else {
          lines.push(...rawLines);
        }

        const lineHeight = size * 1.15;
        const startY = -((lines.length - 1) * lineHeight) / 2;

        lines.forEach((line, idx) => {
          const lineY = startY + idx * lineHeight;
          ctx.fillText(line, 0, lineY);
        });

        ctx.restore();
      };

      if (includeLayers) {
        const displayWidth = canvasRef.current?.getBoundingClientRect().width ?? canvas.width;
        const exportScale = displayWidth > 0 ? canvas.width / displayWidth : 1;

        // Draw template specific boxes
        activeBoxes.forEach((box) => {
          const text =
            boxTexts[box.id] ??
            (box.id === "top" ? topText : box.id === "bottom" ? bottomText : "");
          if (!text || !text.trim()) return;

          const isPlain = boxPlainOverrides[box.id] !== undefined
            ? boxPlainOverrides[box.id]
            : (box.isPlain ?? (globalFontStyle === "slim-black" || isPlainBoxStyle(box)));
          const defaultColor = isPlain ? "#000000" : textColor;
          const color = boxColors[box.id] || (box.color ? box.color : defaultColor);
          const customFont = boxFontSizes[box.id];
          const size = customFont
            ? Math.max(12, Math.round(customFont * exportScale))
            : calculateEffectiveFontSize({
                box,
                baseFontSize: fontSize,
                scaleFactor: 1,
              });
          const customW = boxWidths[box.id];
          const maxW = customW
            ? customW * exportScale
            : box.maxWidthRatio
            ? canvas.width * box.maxWidthRatio
            : undefined;
          const rot = boxRotations[box.id] ?? box.rotation ?? 0;
          const fontFam = box.fontFamily || (isPlain ? "Inter, system-ui, -apple-system, sans-serif" : "Impact, Arial Black, sans-serif");
          drawText(text, box.x, box.y, size, color, box.textAlign || "center", maxW, rot, fontFam, isPlain);
        });

        layers.forEach((layer) => {
          if (!layer.text || !layer.text.trim()) return;
          const isPlain = Boolean(layer.isPlain ?? (globalFontStyle === "slim-black"));
          const fontFam = layer.fontFamily || (isPlain ? "Inter, system-ui, -apple-system, sans-serif" : "Impact, Arial Black, sans-serif");
          const maxW = layer.width ? layer.width * exportScale : undefined;
          drawText(
            layer.text,
            layer.x,
            layer.y,
            layer.fontSize,
            layer.color,
            "center",
            maxW,
            layer.rotation || 0,
            fontFam,
            isPlain
          );
        });
      }

      if (watermark) {
        ctx.font = "bold 14px Arial";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";

        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.fillText("MemeMaker", 12, canvas.height - 12);
      }
    };

    // Fast synchronous path: reuse already decoded image without re-allocation
    if (loadedImageRef.current && loadedImageRef.current.src === image) {
      renderOnImage(loadedImageRef.current.img);
      if (!imageReady) setImageStatus({ src: image, state: "ready" });
      return;
    }

    setImageStatus({ src: image, state: "loading" });
    const img = new Image();
    const isDataOrBlob = image.startsWith("data:") || image.startsWith("blob:");
    const isLocal = image.startsWith("/") || (typeof window !== "undefined" && image.startsWith(window.location.origin));
    if (!isDataOrBlob && !isLocal) {
      img.crossOrigin = "anonymous";
    }

    img.onload = () => {
      if (revision !== drawRevisionRef.current) return;
      loadedImageRef.current = { src: image, img };
      renderOnImage(img);
      setImageStatus({ src: image, state: "ready" });
    };

    img.onerror = () => {
      if (revision !== drawRevisionRef.current) return;
      // Retrying without CORS could taint the canvas and prevent PNG export.
      setImageStatus({ src: image, state: "error" });
    };

    img.src = image;
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const templateId = urlParams.get("template");
    const customId = urlParams.get("custom");
    const isUpload = urlParams.get("upload");
    const initialRevision = selectionRevisionRef.current;
    let active = true;
    const canApply = () => active && selectionRevisionRef.current === initialRevision;

    const catalog = fetchTemplates();
    catalog.then((tpls) => {
      if (active) setDbTemplates(tpls);
    });
    const applyTemplate = (id: number, url: string, title: string) => {
      if (!canApply()) return;
      setSelectedTemplateId(id);
      setImage(url);
      setTemplateTitle(title);
      void saveTemplateUrl(url);
      void saveImage(url);
    };
    const applyCustom = (url: string, title: string) => {
      if (!canApply()) return;
      setSelectedTemplateId(null);
      setImage(url);
      setTemplateTitle(title);
    };

    let uploadTimer: ReturnType<typeof setTimeout> | undefined;
    if (isUpload) {
      uploadTimer = setTimeout(() => fileInputRef.current?.click(), 150);
    }

    if (customId) {
      getCustomTemplateById(customId).then(async (tpl) => {
        const url = tpl?.dataUrl ?? await loadImage();
        if (!url || !canApply()) return;
        applyCustom(url, tpl?.name || "Custom Template");
        void saveImage(url);
        void clearTemplateUrl();
      });
      window.history.replaceState({}, "", "/edit");
    } else if (templateId) {
      const normalized = templateId.toLowerCase();
      const id = TEMPLATE_ALIAS_MAP[normalized] ??
        (/^[1-9]\d*$/.test(normalized) ? Number(normalized) : null);
      // Only bundled IDs have a corresponding static image.
      if (id !== null && Object.hasOwn(TEMPLATE_NAMES, id)) {
        applyTemplate(id, `/templates/cdn/${id}.webp`, TEMPLATE_NAMES[id]);
      }
      catalog.then((tpls) => {
        const matched = tpls.find((t) => t.id === id || t.slug === normalized);
        if (matched) {
          applyTemplate(matched.id, matched.image_url, matched.name);
        } else if (id === null || !Object.hasOwn(TEMPLATE_NAMES, id)) {
          applyTemplate(1, DEFAULT_IMAGE, TEMPLATE_NAMES[1]);
        }
      });
      window.history.replaceState({}, "", "/edit");
    } else {
      // A catalog URL may itself be a data URL. The saved template identity
      // takes precedence only if it agrees with the saved image.
      Promise.all([loadImage(), loadTemplateUrl()]).then(async ([pendingImage, pendingTemplate]) => {
        if (!canApply()) return;
        if (pendingTemplate && (!pendingImage || pendingImage === pendingTemplate)) {
          const match = pendingTemplate.match(/^\/templates\/cdn\/(\d+)\.webp$/);
          const id = match ? Number(match[1]) : null;
          if (id !== null && Object.hasOwn(TEMPLATE_NAMES, id)) {
            applyTemplate(id, pendingTemplate, TEMPLATE_NAMES[id]);
          } else {
            applyCustom(pendingTemplate, "Template");
          }
          const tpls = await catalog;
          const matched = tpls.find((t) => t.image_url === pendingTemplate);
          if (matched) applyTemplate(matched.id, matched.image_url, matched.name);
        } else if (pendingImage) {
          applyCustom(pendingImage, "Custom Template");
        }
      });
    }

    getAdminSession().then((session) => {
      if (active) setIsAdmin(Boolean(session));
    });

    return () => {
      active = false;
      if (uploadTimer !== undefined) clearTimeout(uploadTimer);
    };
  }, []);

  // Only redraw canvas background when image source or watermark changes
  // Text layers are rendered via hardware-accelerated DOM overlay during editing
  useEffect(() => {
    setExportError(null);
    drawMeme();
    return () => { ++drawRevisionRef.current; };
  }, [image, watermark]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    // Validate MIME type — reject anything that isn't a known safe image format
    const ALLOWED_MIME_TYPES = /^image\/(png|jpe?g|webp|gif|x-png)$/i;
    if (!ALLOWED_MIME_TYPES.test(file.type)) {
      alert("Only PNG, JPEG, WEBP, and GIF images are supported.");
      e.target.value = "";
      return;
    }

    // Cap file size at 20 MB to prevent memory exhaustion from huge base64 data URLs
    const MAX_SIZE_BYTES = 20 * 1024 * 1024;
    if (file.size > MAX_SIZE_BYTES) {
      alert("Image file is too large. Please use a file under 20 MB.");
      e.target.value = "";
      return;
    }

    const revision = ++selectionRevisionRef.current;
    const reader = new FileReader();
    reader.onload = () => {
      if (revision === selectionRevisionRef.current && typeof reader.result === "string") {
        setSelectedTemplateId(null);
        setImage(reader.result);
        setTemplateTitle(file.name.replace(/\.[^/.]+$/, "") || "Custom Upload");
        setControlTab("Text");
        saveImage(reader.result);
        clearTemplateUrl();
        setGenerated(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const generateMeme = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageReady || loadedImageRef.current?.src !== image) return;

    setExportError(null);
    setShowHint(false);
    const selection = selectionRevisionRef.current;
    try {
      // The image is already decoded: compose and export in the same task.
      drawMeme(true);
      setGenerated(canvas.toDataURL("image/png"));
    } catch {
      setGenerated(null);
      setExportError("Couldn’t export this image. Choose another template or upload an image.");
      return;
    } finally {
      drawMeme(false);
    }

    // Wait only for the Download button to paint, never for the canvas export.
    setTimeout(() => {
      if (selection !== selectionRevisionRef.current) return;
      if (downloadBtnRef.current) {
        const rect = downloadBtnRef.current.getBoundingClientRect();
        setHintPos({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        });
        setShowHint(true);
      }
    }, 150);
  };


  const downloadMeme = () => {
    setShowHint(false);
    if (!generated) return;

    const link = document.createElement("a");
    link.download = "mememaker-meme.png";
    link.href = generated;
    link.click();
  };


  const shareMeme = async () => {
    if (!generated) return;

    try {
      const response = await fetch(generated);
      const blob = await response.blob();

      const file = new File([blob], "mememaker.png", {
        type: "image/png",
      });

      if (
        navigator.share &&
        navigator.canShare?.({
          files: [file],
        })
      ) {
        await navigator.share({
          title: "My Meme",
          text: "Created with MemeMaker",
          files: [file],
        });
      } else {
        await navigator.clipboard.writeText("My Meme created with MemeMaker");
        alert("Share is not supported. Meme link copied.");
      }
    } catch {
      console.log("Share cancelled");
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const reset = () => {
    ++selectionRevisionRef.current;
    setSelectedTemplateId(1);
    setControlTab("Text");
    setBoxPositions({});
    setBoxRotations({});
    setBoxWidths({});
    setBoxFontSizes({});
    setBoxTexts({});
    setBoxColors({});
    setBoxPlainOverrides({});
    setGlobalFontStyle("classic");
    setTopText("");
    setBottomText("");
    setTextColor("#ffffff");
    setFontSize(52);
    setWatermark(false);
    setPrivateMeme(false);
    setAnonymous(false);
    setLayers([]);
    setGenerated(null);
    setShowHint(false);
    setImage(DEFAULT_IMAGE);
    setTemplateTitle(TEMPLATE_NAMES[1]);
    clearImage();
    clearTemplateUrl();
  };


  const addTextLayer = (isPlain?: boolean) => {
    const usePlain = isPlain !== undefined ? isPlain : (globalFontStyle === "slim-black");
    setLayers((current) => [
      ...current,
      {
        id: Date.now(),
        text: usePlain ? "Caption text" : "New Text",
        color: usePlain ? "#000000" : "#ffffff",
        fontSize: usePlain ? 34 : 40,
        x: 0.5,
        y: 0.5,
        fontFamily: usePlain ? "Inter, system-ui, -apple-system, sans-serif" : undefined,
        isPlain: usePlain,
      },
    ]);
  };

  const updateLayer = (
    id: number,
    field: keyof TextLayer,
    value: string | number
  ) => {
    setLayers((current) =>
      current.map((layer) =>
        layer.id === id
          ? {
              ...layer,
              [field]:
                field === "fontSize" || field === "y" || field === "x" || field === "rotation" || field === "width"
                  ? Number(value)
                  : value,
            }
          : layer
      )
    );
  };

  const removeLayer = (id: number) => {
    setLayers((current) => current.filter((layer) => layer.id !== id));
  };

  const handlePointerDown = (
    e: React.PointerEvent,
    layer: TextLayer
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setFocusedBoxId(`layer-${layer.id}`);
    setTransformState({
      mode: "drag",
      id: layer.id,
      isLayer: true,
      startX: e.clientX,
      startY: e.clientY,
      initialX: layer.x,
      initialY: layer.y,
    });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleBoxPointerDown = (
    e: React.PointerEvent,
    box: { id: string; x: number; y: number }
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setFocusedBoxId(box.id);
    document.getElementById(`input-box-${box.id}`)?.focus();
    setTransformState({
      mode: "drag",
      id: box.id,
      isLayer: false,
      startX: e.clientX,
      startY: e.clientY,
      initialX: box.x,
      initialY: box.y,
    });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleRotatePointerDown = (
    e: React.PointerEvent,
    id: string | number,
    isLayer: boolean,
    currentRotation: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const parentBox = (e.currentTarget as HTMLElement).closest(".transform-box");
    if (!parentBox) return;
    const rect = parentBox.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);

    setTransformState({
      mode: "rotate",
      id,
      isLayer,
      centerX,
      centerY,
      initialRotation: currentRotation,
      startAngle,
    });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleResizePointerDown = (
    e: React.PointerEvent,
    id: string | number,
    isLayer: boolean,
    handle: ResizeHandle,
    currentWidth: number,
    currentFontSize: number
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const parentBox = (e.currentTarget as HTMLElement).closest(".transform-box");
    if (!parentBox) return;
    const rect = parentBox.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    setTransformState({
      mode: "resize",
      id,
      isLayer,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      initialWidth: currentWidth || rect.width,
      initialFontSize: currentFontSize,
      centerX,
      centerY,
    });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const resetBoxPosition = (boxId: string) => {
    setBoxPositions((prev) => {
      const next = { ...prev };
      delete next[boxId];
      return next;
    });
    setBoxRotations((prev) => {
      const next = { ...prev };
      delete next[boxId];
      return next;
    });
    setBoxWidths((prev) => {
      const next = { ...prev };
      delete next[boxId];
      return next;
    });
    setBoxFontSizes((prev) => {
      const next = { ...prev };
      delete next[boxId];
      return next;
    });
  };

  const handleAdminSavePositions = async () => {
    if (!selectedTemplateId) return;
    const canvas = canvasRef.current;
    const displayWidth = canvas?.getBoundingClientRect().width ?? 1000;

    const updatedBoxes = activeBoxes.map((b) => {
      const customW = boxWidths[b.id];
      const customFont = boxFontSizes[b.id];
      const widthRatio = customW && displayWidth > 0
        ? Math.round((customW / displayWidth) * 100) / 100
        : b.maxWidthRatio;
      const fontRatio = customFont
        ? Math.round((customFont / (36 * (displayWidth / 1000))) * 100) / 100
        : b.fontSizeRatio;

      return {
        id: b.id,
        label: b.label,
        placeholder: b.placeholder,
        x: Math.round(b.x * 100) / 100,
        y: Math.round(b.y * 100) / 100,
        textAlign: b.textAlign,
        maxWidthRatio: widthRatio,
        fontSizeRatio: fontRatio,
        fontSize: b.fontSize,
        fontFamily: b.fontFamily,
        rotation: boxRotations[b.id] ?? b.rotation ?? 0,
      };
    });

    const res = await saveTemplate({
      id: selectedTemplateId,
      name: templateTitle,
      image_url: image,
      boxes: updatedBoxes,
    });

    if (res.success) {
      setAdminSaveMessage("✅ Positions saved to database for all users!");
      setDbTemplates((prev) =>
        prev.map((t) => (t.id === selectedTemplateId ? { ...t, boxes: updatedBoxes } : t))
      );
      setTimeout(() => setAdminSaveMessage(null), 4000);
    } else if (res.savedLocally) {
      setAdminSaveMessage("💾 Saved to your browser! (Run Supabase SQL to sync globally)");
      setDbTemplates((prev) =>
        prev.map((t) => (t.id === selectedTemplateId ? { ...t, boxes: updatedBoxes } : t))
      );
      setTimeout(() => setAdminSaveMessage(null), 5000);
    } else {
      setAdminSaveMessage("❌ Error: " + (res.error || "Save failed"));
      setTimeout(() => setAdminSaveMessage(null), 5000);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!transformState) return;

    pointerEventRef.current = { clientX: e.clientX, clientY: e.clientY };
    if (rafIdRef.current !== null) return;

    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      const coords = pointerEventRef.current;
      if (!coords || !transformState) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      const canvasRect = canvas.getBoundingClientRect();
      if (!canvasRect.width || !canvasRect.height) return;

      if (transformState.mode === "drag") {
        const deltaX = coords.clientX - transformState.startX;
        const deltaY = coords.clientY - transformState.startY;

        const clampedX = calculateClampedCoordinate(
          transformState.initialX,
          deltaX,
          canvasRect.width
        );
        const clampedY = calculateClampedCoordinate(
          transformState.initialY,
          deltaY,
          canvasRect.height
        );

        if (transformState.isLayer) {
          setLayers((current) =>
            current.map((layer) =>
              layer.id === transformState.id ? { ...layer, x: clampedX, y: clampedY } : layer
            )
          );
        } else {
          setBoxPositions((prev) => ({
            ...prev,
            [transformState.id]: { x: clampedX, y: clampedY },
          }));
        }
      } else if (transformState.mode === "rotate") {
        const currentAngle =
          Math.atan2(coords.clientY - transformState.centerY, coords.clientX - transformState.centerX) *
          (180 / Math.PI);
        const diff = currentAngle - transformState.startAngle;
        let angle = Math.round((transformState.initialRotation + diff) % 360);
        if (angle < 0) angle += 360;

        // Snap assist within ±4 degrees of cardinal angles
        if (Math.abs(angle) < 4 || Math.abs(angle - 360) < 4) angle = 0;
        else if (Math.abs(angle - 90) < 4) angle = 90;
        else if (Math.abs(angle - 180) < 4) angle = 180;
        else if (Math.abs(angle - 270) < 4) angle = 270;

        if (transformState.isLayer) {
          setLayers((current) =>
            current.map((layer) =>
              layer.id === transformState.id ? { ...layer, rotation: angle } : layer
            )
          );
        } else {
          setBoxRotations((prev) => ({
            ...prev,
            [transformState.id]: angle,
          }));
        }
      } else if (transformState.mode === "resize") {
        const { handle, centerX, centerY, initialWidth, initialFontSize } = transformState;
        const displayWidth = canvasRect.width;

        if (handle === "e" || handle === "w") {
          const distX = Math.abs(coords.clientX - centerX);
          const newWidth = Math.max(60, Math.min(displayWidth * 0.95, Math.round(distX * 2)));
          if (transformState.isLayer) {
            setLayers((current) =>
              current.map((l) => (l.id === transformState.id ? { ...l, width: newWidth } : l))
            );
          } else {
            setBoxWidths((prev) => ({ ...prev, [transformState.id]: newWidth }));
          }
        } else if (handle === "n" || handle === "s") {
          const distY = Math.abs(coords.clientY - centerY);
          const ratio = distY / Math.max(15, initialFontSize * 0.65);
          const newFontSize = Math.max(14, Math.min(130, Math.round(initialFontSize * ratio)));
          if (transformState.isLayer) {
            const canvasWidth = canvas?.width ?? 1000;
            const canvasExportScale = displayWidth > 0 ? canvasWidth / displayWidth : 1;
            const canvasLayerFontSize = Math.round(newFontSize * canvasExportScale);
            setLayers((current) =>
              current.map((l) => (l.id === transformState.id ? { ...l, fontSize: canvasLayerFontSize } : l))
            );
          } else {
            setBoxFontSizes((prev) => ({ ...prev, [transformState.id]: newFontSize }));
          }
        } else {
          const dist = Math.hypot(coords.clientX - centerX, coords.clientY - centerY);
          const initialDist = Math.hypot(
            transformState.startX - centerX,
            transformState.startY - centerY
          );
          const ratio = dist / Math.max(10, initialDist);
          const newWidth = Math.max(60, Math.min(displayWidth * 0.95, Math.round(initialWidth * ratio)));
          const newFontSize = Math.max(14, Math.min(130, Math.round(initialFontSize * ratio)));

          if (transformState.isLayer) {
            const canvasWidth = canvas?.width ?? 1000;
            const canvasExportScale = displayWidth > 0 ? canvasWidth / displayWidth : 1;
            const canvasLayerFontSize = Math.round(newFontSize * canvasExportScale);
            setLayers((current) =>
              current.map((l) =>
                l.id === transformState.id ? { ...l, width: newWidth, fontSize: canvasLayerFontSize } : l
              )
            );
          } else {
            setBoxWidths((prev) => ({ ...prev, [transformState.id]: newWidth }));
            setBoxFontSizes((prev) => ({ ...prev, [transformState.id]: newFontSize }));
          }
        }
      }
    });
  };

  const handlePointerUp = () => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    pointerEventRef.current = null;
    setTransformState(null);
  };

  const matchesSearch = (id: number) =>
    matchesTemplateSearch(id, debouncedSearch, TEMPLATE_NAMES, TEMPLATE_ALIAS_MAP);

  return (
    <div className="meme-app">
      <main className="page">
        {/* PAGE TITLE */}
        <section className="page-heading">
          <h1>{templateTitle} Meme Generator</h1>
          <p>
            The fastest meme generator. Easily add text to images or memes.
          </p>
        </section>

        {/* EDITOR */}
        <section className="editor">
          {/* PREVIEW */}
          <div className="preview-section">
            <div className="preview-toolbar">
              <button type="button" title="Reset" onClick={reset}>↶</button>
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.min(100, f + 4))}
                title="Increase Font Size"
              >
                Size +
              </button>
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.max(20, f - 4))}
                title="Decrease Font Size"
              >
                Size -
              </button>

              <button type="button" onClick={triggerUpload}>
                + Add Image
              </button>
            </div>

            <div
              className="canvas-wrapper"
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onClick={() => setFocusedBoxId(null)}
            >
              <div className="canvas-stage">
                <div className="canvas-frame">
                  <canvas ref={canvasRef} />

                  {layers.map((layer) => {
                    if (!layer.text || !layer.text.trim()) return null;
                    const canvas = canvasRef.current;
                    const canvasWidth = canvas?.width ?? 1000;

                    const displayWidth =
                      canvas?.getBoundingClientRect().width ?? canvasWidth;

                    const scaleFactor = displayWidth / canvasWidth;
                    const displayFontSize = Math.round(layer.fontSize * scaleFactor);
                    const isTransformingThis = transformState?.id === layer.id;
                    const isFocused = focusedBoxId === `layer-${layer.id}`;
                    const isHovered = hoveredBoxId === `layer-${layer.id}`;
                    const isSelected = isFocused || isTransformingThis;
                    const rotation = layer.rotation || 0;
                    const width = layer.width;

                    return (
                      <div
                        key={layer.id}
                        className={`transform-box ${isSelected ? "is-selected" : ""} ${isHovered ? "is-hovered" : ""} ${isTransformingThis ? "is-transforming" : ""}`}
                        style={{
                          left: `${layer.x * 100}%`,
                          top: `${layer.y * 100}%`,
                          width: width ? `${width}px` : "max-content",
                          maxWidth: "96%",
                          transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
                        }}
                      onPointerDown={(e) => handlePointerDown(e, layer)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setFocusedBoxId(`layer-${layer.id}`);
                      }}
                      onMouseEnter={() => setHoveredBoxId(`layer-${layer.id}`)}
                      onMouseLeave={() => setHoveredBoxId(null)}
                    >
                      {(() => {
                        const isPlain = Boolean(layer.isPlain ?? (globalFontStyle === "slim-black"));
                        return (
                          <div
                            className={`box-text-content ${isPlain ? "is-slim-black" : ""}`}
                            style={{
                              color: layer.color,
                              fontSize: `${displayFontSize}px`,
                              textAlign: "center",
                              fontFamily: layer.fontFamily || (isPlain ? "Inter, system-ui, -apple-system, sans-serif" : undefined),
                              cursor: isTransformingThis ? "grabbing" : "grab",
                            }}
                          >
                            {layer.text}
                          </div>
                        );
                      })()}

                      {(isSelected || isHovered) && (
                        <>
                          <div className="rotate-stem" />
                          <button
                            type="button"
                            className="rotate-handle"
                            title="Drag to rotate"
                            onPointerDown={(e) => handleRotatePointerDown(e, layer.id, true, rotation)}
                          >
                            ↺
                          </button>

                          <div
                            className="resize-handle handle-nw"
                            title="Resize corner"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, layer.id, true, "nw", width || 120, displayFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-n"
                            title="Resize font size"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, layer.id, true, "n", width || 120, displayFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-ne"
                            title="Resize corner"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, layer.id, true, "ne", width || 120, displayFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-e"
                            title="Resize width"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, layer.id, true, "e", width || 120, displayFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-se"
                            title="Resize corner"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, layer.id, true, "se", width || 120, displayFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-s"
                            title="Resize font size"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, layer.id, true, "s", width || 120, displayFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-sw"
                            title="Resize corner"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, layer.id, true, "sw", width || 120, displayFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-w"
                            title="Resize width"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, layer.id, true, "w", width || 120, displayFontSize)
                            }
                          />
                        </>
                      )}
                    </div>
                  );
                })}

                {/* TEMPLATE BOXES: DIRECT DRAGGABLE & RESIZABLE/ROTATABLE TEXT OVERLAYS */}
                {activeBoxes.map((box, index) => {
                  const canvas = canvasRef.current;
                  const canvasWidth = canvas?.width ?? 1000;

                  const displayWidth =
                    canvas?.getBoundingClientRect().width ?? canvasWidth;

                  const text =
                    boxTexts[box.id] ??
                    (box.id === "top" ? topText : box.id === "bottom" ? bottomText : "");

                  const hasText = Boolean(text && text.trim());
                  const isTransformingThis = transformState?.id === box.id;
                  const isFocused = focusedBoxId === box.id;
                  const isHovered = hoveredBoxId === box.id;
                  const isSelected = isFocused || isTransformingThis;

                  // Render if text is typed, or if user is focusing/hovering this text zone
                  if (!hasText && !isSelected && !isHovered) return null;

                  const scaleFactor = canvasWidth > 0 ? displayWidth / canvasWidth : 1;
                  const customFontSize = boxFontSizes[box.id];
                  const effectiveFontSize = customFontSize
                    ? Math.max(12, Math.round(customFontSize))
                    : calculateEffectiveFontSize({
                        box,
                        baseFontSize: fontSize,
                        scaleFactor,
                      });
                  const isPlain = boxPlainOverrides[box.id] !== undefined
                    ? boxPlainOverrides[box.id]
                    : (box.isPlain ?? (globalFontStyle === "slim-black" || isPlainBoxStyle(box)));
                  const defaultColor = isPlain ? "#000000" : textColor;
                  const color = boxColors[box.id] || (box.color ? box.color : defaultColor);
                  const customWidth = boxWidths[box.id];
                  const maxWidthPx = customWidth ?? (box.maxWidthRatio ? displayWidth * box.maxWidthRatio : undefined);
                  const rotation = boxRotations[box.id] ?? box.rotation ?? 0;

                  return (
                    <div
                      key={`box-overlay-${box.id}`}
                      className={`transform-box ${isSelected ? "is-selected" : ""} ${isHovered ? "is-hovered" : ""} ${isTransformingThis ? "is-transforming" : ""}`}
                      style={{
                        left: `${box.x * 100}%`,
                        top: `${box.y * 100}%`,
                        width: customWidth
                          ? `${customWidth}px`
                          : box.maxWidthRatio
                          ? `${box.maxWidthRatio * 100}%`
                          : "max-content",
                        maxWidth: "96%",
                        transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
                      }}
                      title={`${box.label || `Text #${index + 1}`} (Touch & hold to drag, use handles to resize or rotate)`}
                      onPointerDown={(e) => handleBoxPointerDown(e, box)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setFocusedBoxId(box.id);
                        document.getElementById(`input-box-${box.id}`)?.focus();
                      }}
                      onMouseEnter={() => setHoveredBoxId(box.id)}
                      onMouseLeave={() => setHoveredBoxId(null)}
                    >
                      <div
                        className={`box-text-content ${isPlain ? "is-slim-black" : ""} ${!hasText ? "opacity-70 italic" : ""}`}
                        style={{
                          color: hasText ? color : (isPlain ? "rgba(0, 0, 0, 0.6)" : "rgba(255, 255, 255, 0.75)"),
                          fontSize: `${effectiveFontSize}px`,
                          textAlign: box.textAlign || "center",
                          fontFamily: box.fontFamily || (isPlain ? "Inter, system-ui, -apple-system, sans-serif" : "Impact, 'Arial Black', sans-serif"),
                          cursor: isTransformingThis ? "grabbing" : "grab",
                        }}
                      >
                        {hasText ? text : (box.placeholder || box.label || `Text #${index + 1}`)}
                      </div>

                      {(isSelected || isHovered) && (
                        <>
                          <div className="rotate-stem" />
                          <button
                            type="button"
                            className="rotate-handle"
                            title="Drag to rotate"
                            onPointerDown={(e) => handleRotatePointerDown(e, box.id, false, rotation)}
                          >
                            ↺
                          </button>

                          <div
                            className="resize-handle handle-nw"
                            title="Resize corner"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, box.id, false, "nw", maxWidthPx || 120, effectiveFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-n"
                            title="Resize font size"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, box.id, false, "n", maxWidthPx || 120, effectiveFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-ne"
                            title="Resize corner"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, box.id, false, "ne", maxWidthPx || 120, effectiveFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-e"
                            title="Resize width"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, box.id, false, "e", maxWidthPx || 120, effectiveFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-se"
                            title="Resize corner"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, box.id, false, "se", maxWidthPx || 120, effectiveFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-s"
                            title="Resize font size"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, box.id, false, "s", maxWidthPx || 120, effectiveFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-sw"
                            title="Resize corner"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, box.id, false, "sw", maxWidthPx || 120, effectiveFontSize)
                            }
                          />
                          <div
                            className="resize-handle handle-w"
                            title="Resize width"
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, box.id, false, "w", maxWidthPx || 120, effectiveFontSize)
                            }
                          />
                        </>
                      )}
                    </div>
                  );
                })}
                </div>
              </div>
            </div>

            {!imageReady && (
              imageStatus.src === image && imageStatus.state === "error" ? (
                <p className="image-load-status" role="alert">
                  We couldn’t load this template for editing. Try another template or upload an image.
                </p>
              ) : (
                <p className="image-load-status" role="status">Loading template…</p>
              )
            )}
            {exportError && <p className="image-load-status" role="alert">{exportError}</p>}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handleUpload}
            />

          </div>

          {/* CONTROLS */}
          <aside className="controls">
            {/* ADMIN BAR (Visible if Admin logged in) */}
            {isAdmin && selectedTemplateId && (
              <div className="admin-editor-bar">
                <div className="admin-bar-header">
                  <span className="admin-badge">⚡ Admin Mode Active</span>
                  <a href="/admin/templates" className="admin-link">Open Studio ↗</a>
                </div>
                <button
                  type="button"
                  className="admin-save-pos-btn"
                  onClick={handleAdminSavePositions}
                >
                  💾 Save Current Positions as Default
                </button>
                {adminSaveMessage && (
                  <span className="admin-save-msg">{adminSaveMessage}</span>
                )}
              </div>
            )}

            <div className="editor-tablist" role="tablist" aria-label="Editor controls">
              {EDITOR_TABS.map((tab, index) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  id={`editor-tab-${tab.toLowerCase()}`}
                  aria-controls={`editor-panel-${tab.toLowerCase()}`}
                  aria-selected={controlTab === tab}
                  tabIndex={controlTab === tab ? 0 : -1}
                  onClick={() => setControlTab(tab)}
                  onKeyDown={(event) => {
                    const next = event.key === "ArrowRight" ? (index + 1) % EDITOR_TABS.length
                      : event.key === "ArrowLeft" ? (index + EDITOR_TABS.length - 1) % EDITOR_TABS.length
                      : event.key === "Home" ? 0
                      : event.key === "End" ? EDITOR_TABS.length - 1 : null;
                    if (next === null) return;
                    event.preventDefault();
                    const nextTab = EDITOR_TABS[next];
                    setControlTab(nextTab);
                    document.getElementById(`editor-tab-${nextTab.toLowerCase()}`)?.focus();
                  }}
                >
                  {tab}
                </button>
              ))}
            </div>
            <section className="editor-control-panel" id="editor-panel-text" role="tabpanel" aria-labelledby="editor-tab-text" hidden={controlTab !== "Text"}>
            {/* TEXT INPUTS */}
            <div className="template-text-boxes">
              {activeBoxes.map((box, index) => {
                const val =
                  boxTexts[box.id] ??
                  (box.id === "top" ? topText : box.id === "bottom" ? bottomText : "");
                const col = boxColors[box.id] || textColor;
                const genericLabel = box.label || box.placeholder || `Text #${index + 1}`;
                const hasCustomTransform = Boolean(
                  boxPositions[box.id] ||
                    boxRotations[box.id] ||
                    boxWidths[box.id] ||
                    boxFontSizes[box.id]
                );

                return (
                  <TextInput
                    key={box.id}
                    id={`input-box-${box.id}`}
                    label={genericLabel}
                    placeholder={box.placeholder || genericLabel}
                    value={val}
                    onChange={(text) => {
                      setBoxTexts((prev) => ({ ...prev, [box.id]: text }));
                      if (box.id === "top") setTopText(text);
                      if (box.id === "bottom") setBottomText(text);
                    }}
                    color={col}
                    setColor={(newColor) => {
                      setBoxColors((prev) => ({ ...prev, [box.id]: newColor }));
                    }}
                    onResetPosition={
                      hasCustomTransform ? () => resetBoxPosition(box.id) : undefined
                    }
                    onFocus={() => setFocusedBoxId(box.id)}
                    onBlur={() => setFocusedBoxId(null)}
                    onMouseEnter={() => setHoveredBoxId(box.id)}
                    onMouseLeave={() => setHoveredBoxId(null)}
                  />
                );
              })}
            </div>


            {/* EXTRA LAYERS */}
            {layers.map((layer) => (
              <div className="extra-layer" key={layer.id}>
                <input
                  value={layer.text}
                  onChange={(e) =>
                    updateLayer(layer.id, "text", e.target.value)
                  }
                />

                <input
                  type="color"
                  value={layer.color}
                  onChange={(e) =>
                    updateLayer(layer.id, "color", e.target.value)
                  }
                />

                <button
                  type="button"
                  className={`layer-style-toggle-btn ${layer.isPlain ? "is-slim" : ""}`}
                  title={layer.isPlain ? "Switch to Bold White Meme Font" : "Switch to Slim Black Font"}
                  onClick={() => {
                    const nextPlain = !layer.isPlain;
                    updateLayer(layer.id, "isPlain" as any, nextPlain as any);
                    if (nextPlain) {
                      updateLayer(layer.id, "color", "#000000");
                      updateLayer(layer.id, "fontFamily" as any, "Inter, system-ui, -apple-system, sans-serif");
                    } else {
                      updateLayer(layer.id, "color", "#ffffff");
                      updateLayer(layer.id, "fontFamily" as any, "Impact, Arial Black, sans-serif");
                    }
                  }}
                >
                  {layer.isPlain ? "Slim Black" : "Bold White"}
                </button>

                <button onClick={() => removeLayer(layer.id)}>×</button>
              </div>
            ))}

            {/* MOBILE COLLAPSE */}
            <button
              className="options-toggle"
              onClick={() => setShowOptions(!showOptions)}
            >
              Advanced Options {showOptions ? "▲" : "▼"}
            </button>

            {showOptions && (
              <div className="advanced-options">
                <button type="button" onClick={() => addTextLayer(false)}>+ Add Bold White</button>
                <button type="button" onClick={() => addTextLayer(true)}>+ Add Slim Black</button>
              </div>
            )}

            {/* DESKTOP ADD TEXT */}
            <div className="add-text-btn-group">
              <button className="add-text-btn" type="button" onClick={() => addTextLayer(false)} title="Add classic bold white meme text">
                + Add Bold White Text
              </button>
              <button className="add-text-btn add-plain-btn" type="button" onClick={() => addTextLayer(true)} title="Add modern slim black text">
                + Add Slim Black Text
              </button>
            </div>

            </section>
            <section className="editor-control-panel" id="editor-panel-style" role="tabpanel" aria-labelledby="editor-tab-style" hidden={controlTab !== "Style"}>
            {/* FONT CONTROLS */}
            <div className="font-controls">
              <label>
                Font size
                <input
                  type="range"
                  min="20"
                  max="100"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                />
              </label>

              <span>{fontSize}px</span>
            </div>

            {/* OPTIONS */}
            <div className="options">
              <label>
                <input
                  type="checkbox"
                  checked={watermark}
                  onChange={(e) => setWatermark(e.target.checked)}
                />
                Use watermark
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={privateMeme}
                  onChange={(e) => setPrivateMeme(e.target.checked)}
                />
                Private
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={anonymous}
                  onChange={(e) => setAnonymous(e.target.checked)}
                />
                Create Anonymously
              </label>
            </div>

            </section>
            <section className="editor-control-panel" id="editor-panel-media" role="tabpanel" aria-labelledby="editor-tab-media" hidden={controlTab !== "Media"}>
            <div className="control-top">
              <button
                onClick={triggerUpload}
                className="upload-btn"
              >
                Upload new template
              </button>

              <input
                className="template-search"
                placeholder="Search templates (e.g. harold, drake)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="template-title">
              <span>{templateTitle}</span>

              <div className="template-tabs">
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = "/templates";
                  }}
                >
                  Templates →
                </button>
              </div>
            </div>

            {/* TEMPLATES */}
            <div className="template-list">
              <button
                className="blank-template"
                onClick={() => {
                  ++selectionRevisionRef.current;
                  setSelectedTemplateId(null);
                  setBoxPositions({});
                  setBoxRotations({});
                  setBoxWidths({});
                  setBoxFontSizes({});
                  setBoxTexts({});
                  setTopText("");
                  setBottomText("");
                  setGenerated(null);
                  setImage(DEFAULT_IMAGE);
                  setTemplateTitle("Blank Template");
                  setControlTab("Text");
                  saveImage(DEFAULT_IMAGE);
                  clearTemplateUrl();
                }}
              >
                Blank
              </button>

              {(dbTemplates.length > 0
                ? dbTemplates
                : templates.map((t) => ({
                    id: t.id,
                    name: TEMPLATE_NAMES[t.id] || `Template ${t.id}`,
                    image_url: t.full,
                  }))
              )
                .filter((item) => matchesSearch(item.id))
                .map((template) => (
                  <button
                    className="template"
                    key={template.id}
                    title={template.name}
                    onClick={() => {
                      ++selectionRevisionRef.current;
                      setSelectedTemplateId(template.id);
                      setBoxPositions({});
                      setBoxRotations({});
                      setBoxWidths({});
                      setBoxFontSizes({});
                      setBoxTexts({});
                      setTopText("");
                      setBottomText("");
                      setGenerated(null);
                      setImage(template.image_url);
                      setTemplateTitle(template.name);
                      setControlTab("Text");
                      saveTemplateUrl(template.image_url);
                      saveImage(template.image_url);
                    }}
                  >
                    <img
                      src={template.image_url}
                      alt={template.name}
                      loading="lazy"
                      decoding="async"
                      width="50"
                      height="50"
                    />
                  </button>
                ))}
            </div>

            </section>
            <div className="editor-control-footer">
            {/* ACTIONS */}
            <div className="main-actions">
              <button className="generate-btn" onClick={generateMeme} disabled={!imageReady}>
                Generate
              </button>

              <button className="reset-btn" onClick={reset}>
                Reset
              </button>
            </div>

              <div className="generated-actions">
                <button ref={downloadBtnRef} className="download-btn" onClick={downloadMeme} disabled={!generated}>
                  Download
                </button>
                <button className="share-btn" onClick={shareMeme} disabled={!generated}>
                  Share
                </button>
              </div>
            </div>
          </aside>
        </section>

        {/* DOWNLOAD HINT OVERLAY */}
        {showHint && hintPos && (
          <DownloadHint
            x={hintPos.x}
            y={hintPos.y}
            onDismiss={() => setShowHint(false)}
          />
        )}

        {/* AI BANNER */}
        <section className="ai-banner">
          Instant memes with one prompt:
          <strong>MemeMaker AI</strong>
        </section>

        {/* FEATURED */}
        <section className="featured">
          <div className="featured-header">
            <h2>Featured Meme Templates</h2>
            <button
              type="button"
              onClick={() => {
                window.location.href = "/templates";
              }}
            >
              See All →
            </button>
          </div>

          <div className="featured-grid">
            {(dbTemplates.length > 0
              ? dbTemplates
              : templates.map((t) => ({
                  id: t.id,
                  name: TEMPLATE_NAMES[t.id] || `Template ${t.id}`,
                  image_url: t.full,
                }))
            ).slice(0, 20).map((template) => (
              <div
                className="featured-card"
                key={template.id}
                onClick={() => {
                  ++selectionRevisionRef.current;
                  setSelectedTemplateId(template.id);
                  setBoxPositions({});
                  setBoxRotations({});
                  setBoxWidths({});
                  setBoxFontSizes({});
                  setBoxTexts({});
                  setTopText("");
                  setBottomText("");
                  setGenerated(null);
                  setImage(template.image_url);
                  setTemplateTitle(template.name);
                  setControlTab("Text");
                  saveTemplateUrl(template.image_url);
                  saveImage(template.image_url);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                style={{ cursor: "pointer" }}
              >
                <img
                  src={template.image_url}
                  alt={template.name}
                />

                <div className="featured-info">
                  <span>{template.name}</span>
                  <small>🔥 Trending</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

/* TEXT INPUT COMPONENT */

const TextInput = React.memo(function TextInput({
  id,
  label,
  placeholder,
  value,
  onChange,
  color,
  setColor,
  onResetPosition,
  onFocus,
  onBlur,
  onMouseEnter,
  onMouseLeave,
}: {
  id?: string;
  label?: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  color: string;
  setColor: (value: string) => void;
  onResetPosition?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  return (
    <div
      className="box-input-wrapper"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="box-label-row">
        {label && <label className="box-label" htmlFor={id}>{label}</label>}
        {onResetPosition && (
          <button
            type="button"
            className="box-reset-pos-btn"
            onClick={onResetPosition}
            title="Reset to default position"
          >
            Reset pos
          </button>
        )}
      </div>
      <div className="text-row">
        <input
          id={id}
          className="text-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
        />

        <input
          className="color-picker"
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
        />

        <button className="settings-btn" type="button" title="Text settings">⚙</button>
      </div>
    </div>
  );
});
