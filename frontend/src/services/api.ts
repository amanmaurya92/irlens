import type { CompileRequest, CompileResponse, ExecutionMode } from "../types";
import { compileWithSnapshotEngine } from "./demoEngine";

const CONFIGURED_API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, "");

function apiEndpoint(path: string): string {
  if (CONFIGURED_API_URL) {
    return `${CONFIGURED_API_URL}${path}`;
  }
  return path;
}

export async function probeLiveBackend(): Promise<{ available: boolean; version?: string }> {
  // On GitHub Pages without VITE_API_URL, skip unnecessary 404 probe.
  if (
    !CONFIGURED_API_URL &&
    typeof window !== "undefined" &&
    window.location.hostname.endsWith("github.io")
  ) {
    return { available: false };
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1500);
    const res = await fetch(apiEndpoint("/api/health"), { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return { available: false };
    const data = (await res.json()) as {
      status?: string;
      compiler?: { available?: boolean; version?: string };
    };
    if (data.status === "ok" && data.compiler?.available) {
      return { available: true, version: data.compiler.version };
    }
    return { available: false };
  } catch {
    return { available: false };
  }
}

export async function compileCode(
  req: CompileRequest,
  mode: ExecutionMode
): Promise<CompileResponse> {
  if (mode === "snapshot") {
    return compileWithSnapshotEngine(req);
  }

  const res = await fetch(apiEndpoint("/api/compile"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(payload.error ?? `Compile API returned HTTP ${res.status}`);
  }

  return (await res.json()) as CompileResponse;
}
