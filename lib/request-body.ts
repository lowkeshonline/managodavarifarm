/** Bound the actual bytes read, including when Content-Length is absent. */
export async function readJsonObject(request: Request, maxBytes: number) {
  const tooLarge = { status: 413, error: "Request is too large." } as const;
  const invalid = { status: 400, error: "Invalid request." } as const;
  if (Number(request.headers.get("content-length")) > maxBytes) return tooLarge;
  const reader = request.body?.getReader();
  if (!reader) return invalid;

  try {
    const bytes = new Uint8Array(maxBytes);
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > maxBytes) {
        void reader.cancel().catch(() => {});
        return tooLarge;
      }
      bytes.set(value, size);
      size += value.length;
    }
    const body: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, size)));
    if (!body || typeof body !== "object" || Array.isArray(body)) return invalid;
    return { status: 200, body: body as Record<string, unknown> } as const;
  } catch {
    return invalid;
  } finally {
    reader.releaseLock();
  }
}
