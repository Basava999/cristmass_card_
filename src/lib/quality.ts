"use client";

export type QualityTier = "high" | "medium" | "low" | "fallback2d";

export interface DeviceInfo {
  webgl: boolean;
  renderer: string;
  cores: number;
  memory: number;
  inAppBrowser: string | null;
  saveData: boolean;
}

export function detectDevice(): DeviceInfo {
  if (typeof window === "undefined") {
    return { webgl: true, renderer: "", cores: 4, memory: 4, inAppBrowser: null, saveData: false };
  }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const ua = navigator.userAgent || "";
  const inAppMatch = /(WhatsApp|Instagram|FBAN|FBAV|Line\/)/i.exec(ua);

  const info: DeviceInfo = {
    webgl: false,
    renderer: "",
    cores: nav.hardwareConcurrency || 4,
    memory: nav.deviceMemory || 4,
    inAppBrowser: inAppMatch ? inAppMatch[1] : null,
    saveData: Boolean(nav.connection?.saveData),
  };

  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (gl) {
      info.webgl = true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      info.renderer = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {
    info.webgl = false;
  }
  return info;
}

const WEAK_GPU = /(Mali-(2|3|4|T6|T7)|Adreno \(TM\) ?[2-5]\d\d|PowerVR|SwiftShader|llvmpipe|Software)/i;

export function resolveQualityTier(liteOnly = false): { tier: QualityTier; info: DeviceInfo } {
  const info = detectDevice();
  if (typeof window !== "undefined") {
    const forced = new URL(window.location.href).searchParams.get("tier") as QualityTier | null;
    if (forced && ["high", "medium", "low", "fallback2d"].includes(forced)) {
      return { tier: forced, info };
    }
  }
  if (!info.webgl) return { tier: "fallback2d", info };
  if (liteOnly) return { tier: "low", info };
  if (WEAK_GPU.test(info.renderer) || info.memory <= 2 || info.cores <= 2) return { tier: "low", info };
  if (info.saveData || info.memory <= 4 || info.cores <= 4 || info.inAppBrowser) return { tier: "medium", info };
  return { tier: "high", info };
}

export function stepDownTier(current: QualityTier): QualityTier {
  const order: QualityTier[] = ["high", "medium", "low", "fallback2d"];
  const idx = order.indexOf(current);
  return order[Math.min(order.length - 1, idx + 1)];
}
