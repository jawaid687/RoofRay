/**
 * A share link carries the whole plan in its #fragment, so it never reaches a server: the project
 * document (the same one autosave writes), deflate-compressed and base64url-encoded.
 */
export const SHARE_HASH_KEY = 'plan';

const toBase64Url = (bytes: Uint8Array) => {
  let text = '';
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (code: string): Uint8Array<ArrayBuffer> => {
  const text = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(text, (c) => c.charCodeAt(0));
};

async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodePlan(json: string): Promise<string> {
  return toBase64Url(await pipe(new TextEncoder().encode(json) as Uint8Array<ArrayBuffer>, new CompressionStream('deflate-raw')));
}

/** The plan's JSON text, or null when the code is not one of ours. */
export async function decodePlan(code: string): Promise<string | null> {
  if (!code || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(await pipe(fromBase64Url(code), new DecompressionStream('deflate-raw')));
  } catch {
    return null;
  }
}

/** The code after #plan= in a location hash, or null. */
export function readPlanFromHash(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, '')).get(SHARE_HASH_KEY) || null;
}
