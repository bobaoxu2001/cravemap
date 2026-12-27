function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function textParts(value: unknown) {
  if (!record(value) || !Array.isArray(value.parts) || !value.parts.length) return null;
  const parts: { text: string }[] = [];
  for (const part of value.parts) {
    if (!record(part) || typeof part.text !== 'string' || !part.text.trim()) return null;
    parts.push({ text: part.text });
  }
  return parts;
}

// Only forward the structured text protocol used by Studio. The proxy owns
// the token budget, candidate count and provider-specific configuration.
export function studioRequest(payload: unknown) {
  if (!record(payload) || !Array.isArray(payload.contents) || !payload.contents.length) return null;
  const config = payload.generationConfig;
  if (!record(config) || config.responseMimeType !== 'application/json' || !record(config.responseSchema)) return null;
  const { temperature } = config;
  if (temperature !== undefined && (typeof temperature !== 'number' || !Number.isFinite(temperature) ||
      temperature < 0 || temperature > 2)) return null;

  const contents = [];
  for (const message of payload.contents) {
    const parts = textParts(message);
    if (!parts || message.role !== 'user') return null;
    contents.push({ role: 'user', parts });
  }
  const instruction = textParts(payload.system_instruction);
  if (payload.system_instruction !== undefined && !instruction) return null;
  return {
    contents,
    ...(instruction ? { system_instruction: { parts: instruction } } : {}),
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: config.responseSchema,
      temperature,
      maxOutputTokens: 4096,
      candidateCount: 1,
    },
  };
}
