/**
 * Strips markdown code fences and extracts JSON from AI responses.
 */
export function extractJson(raw: string): string {
  // Remove ```json ... ``` or ``` ... ```
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) return fenced[1].trim();

  // Try to find first { ... } or [ ... ] block
  const firstBrace = raw.indexOf('{');
  const firstBracket = raw.indexOf('[');

  if (firstBrace === -1 && firstBracket === -1) return raw.trim();

  const start =
    firstBrace === -1
      ? firstBracket
      : firstBracket === -1
      ? firstBrace
      : Math.min(firstBrace, firstBracket);

  return raw.slice(start).trim();
}

/**
 * Normalises ingredient names for aggregation (lowercase, trim whitespace).
 */
export function normaliseIngredientName(name: string): string {
  return name.toLowerCase().trim().replace(/\s+/g, ' ');
}
