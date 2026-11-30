import {
  autoFixSpec,
  createSpecStreamCompiler,
  isNonEmptySpec,
  nestedToFlat,
  parseSpecStreamLine,
  type Spec,
} from "@json-render/core";

export type ParsedSpecResult = {
  readonly spec: Spec | null;
  readonly error?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Parses either JSONL RFC 6902 patch lines (Streamdown `spec` fence) or a single
 * flat/nested JSON Spec object into a validated, auto-fixed `Spec`.
 */
export function parseJsonRenderSpec(raw: string, isIncomplete: boolean): ParsedSpecResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { spec: null };
  }

  // 1. Try JSONL patch stream (standard json-render inline mode)
  const compiler = createSpecStreamCompiler<Spec>();
  const lines = trimmed.split(/\r?\n/);
  let appliedPatchCount = 0;

  for (const line of lines) {
    const cleanLine = line.trim();
    if (!cleanLine) continue;
    const patch = parseSpecStreamLine(cleanLine);
    if (patch) {
      compiler.push(`${cleanLine}\n`);
      appliedPatchCount += 1;
    }
  }

  if (appliedPatchCount > 0) {
    const compiled = compiler.getResult();
    if (isRecord(compiled) && typeof compiled.root === "string" && isRecord(compiled.elements)) {
      const { spec: fixed } = autoFixSpec(compiled, { lossy: !isIncomplete });
      if (isNonEmptySpec(fixed)) {
        return { spec: fixed };
      }
      return { spec: compiled };
    }
    return { spec: null };
  }

  // 2. Fallback: try parsing as a complete JSON object (flat or nested)
  if (!trimmed.startsWith("{")) {
    return isIncomplete ? { spec: null } : { spec: null, error: "Invalid UI spec format." };
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!isRecord(parsed)) {
      return { spec: null, error: "UI spec must be a JSON object." };
    }

    let candidate: Spec | null = null;
    if (typeof parsed.root === "string" && isRecord(parsed.elements)) {
      candidate = parsed as unknown as Spec;
    } else if (typeof parsed.type === "string" || isRecord(parsed.root)) {
      candidate = nestedToFlat(parsed);
    }

    if (!candidate) {
      return { spec: null, error: "Missing root or elements in UI spec." };
    }

    const { spec: fixed } = autoFixSpec(candidate, { lossy: !isIncomplete });
    return { spec: fixed };
  } catch (cause) {
    if (isIncomplete) {
      return { spec: null };
    }
    return {
      spec: null,
      error: cause instanceof Error ? cause.message : "Failed to parse UI spec.",
    };
  }
}

/**
 * Wraps bare RFC 6902 JSONL patch lines (outside code fences) in a ```spec fence
 * so Streamdown always routes them to SpecStreamdownRenderer.
 */
export function normalizeSpecMarkdown(markdown: string): string {
  // Strip accidental empty code fences emitted by the model.
  const cleaned = markdown.replace(/(^|\n)```[a-zA-Z0-9_-]*[ \t]*\n[ \t]*```(?=\n|$)/g, "$1");

  if (!cleaned.includes('{"op"') && !cleaned.includes('{"op":')) {
    return cleaned;
  }

  const lines = cleaned.split(/\r?\n/);
  const output: string[] = [];
  let inFence = false;
  let inBareSpec = false;

  const closeBareSpec = () => {
    if (inBareSpec) {
      output.push("```");
      inBareSpec = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      closeBareSpec();
      inFence = !inFence;
      output.push(line);
      continue;
    }

    if (!inFence && trimmed.startsWith("{") && parseSpecStreamLine(trimmed) !== null) {
      if (!inBareSpec) {
        output.push("```spec");
        inBareSpec = true;
      }
      output.push(trimmed);
      continue;
    }

    closeBareSpec();
    output.push(line);
  }

  closeBareSpec();
  return output.join("\n");
}
