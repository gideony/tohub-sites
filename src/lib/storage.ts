import { createHash, createHmac } from "node:crypto";

/**
 * Abstracao de storage de midia (S3 compativel: MinIO local ou S3).
 *
 * - Com S3_ENDPOINT + S3_BUCKET + credenciais: PUT assinado (SigV4) direto
 *   via fetch, sem SDK. Funciona com MinIO (path-style) e S3.
 * - Sem configuracao: modo demo/mock — nada e gravado de verdade e a URL
 *   retornada e `/uploads/<key>` (apenas para a UI funcionar). Deixe claro
 *   na interface quando `demo: true`.
 */
export interface StorageConfig {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl: string;
  forcePathStyle: boolean;
}

export function getStorageConfig(): StorageConfig | null {
  const endpoint = process.env.S3_ENDPOINT;
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  const cleanEndpoint = endpoint.replace(/\/$/, "");
  return {
    endpoint: cleanEndpoint,
    region: process.env.S3_REGION ?? "us-east-1",
    bucket,
    accessKeyId,
    secretAccessKey,
    publicUrl: (process.env.S3_PUBLIC_URL ?? `${cleanEndpoint}/${bucket}`).replace(/\/$/, ""),
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
  };
}

export function isStorageConfigured(): boolean {
  return getStorageConfig() !== null;
}

/** URL publica de um objeto a partir da chave. */
export function getPublicUrl(key: string): string {
  const config = getStorageConfig();
  const cleanKey = key.replace(/^\//, "");
  if (!config) return `/uploads/${cleanKey}`;
  return `${config.publicUrl}/${cleanKey}`;
}

export interface UploadInput {
  /** Chave do objeto, ex.: "cust-provedor/site-provedor/logo.png" */
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}

export interface UploadResult {
  key: string;
  url: string;
  sizeBytes: number;
  /** true quando nada foi gravado (sem S3 configurado). */
  demo: boolean;
}

function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

/** Assinatura AWS Signature V4 minima para PUT/DELETE de objeto. */
async function signedRequest(
  config: StorageConfig,
  method: "PUT" | "DELETE",
  key: string,
  body: Buffer | undefined,
  contentType: string | undefined,
): Promise<Response> {
  const cleanKey = key.replace(/^\//, "");
  const encodedKey = cleanKey.split("/").map(encodeURIComponent).join("/");
  const url = config.forcePathStyle
    ? `${config.endpoint}/${config.bucket}/${encodedKey}`
    : `${config.endpoint.replace("://", `://${config.bucket}.`)}/${encodedKey}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body ?? "");
  const host = new URL(url).host;

  const headers: Record<string, string> = {
    host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (contentType) headers["content-type"] = contentType;

  const signedHeaderNames = Object.keys(headers).sort();
  const canonicalHeaders = signedHeaderNames.map((name) => `${name}:${headers[name]}\n`).join("");
  const canonicalRequest = [
    method,
    new URL(url).pathname,
    "",
    canonicalHeaders,
    signedHeaderNames.join(";"),
    payloadHash,
  ].join("\n");

  const scope = `${dateStamp}/${config.region}/s3/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256Hex(canonicalRequest)].join("\n");
  const kDate = hmac(`AWS4${config.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, config.region);
  const kService = hmac(kRegion, "s3");
  const kSigning = hmac(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${scope}, ` +
    `SignedHeaders=${signedHeaderNames.join(";")}, Signature=${signature}`;

  return fetch(url, {
    method,
    headers: { ...headers, authorization },
    body: body ? new Uint8Array(body) : undefined,
  });
}

export async function uploadFile(input: UploadInput): Promise<UploadResult> {
  const body = Buffer.from(input.body);
  const config = getStorageConfig();
  if (!config) {
    return { key: input.key, url: getPublicUrl(input.key), sizeBytes: body.byteLength, demo: true };
  }
  const response = await signedRequest(config, "PUT", input.key, body, input.contentType);
  if (!response.ok) {
    throw new Error(`Falha no upload para o storage (HTTP ${response.status}).`);
  }
  return { key: input.key, url: getPublicUrl(input.key), sizeBytes: body.byteLength, demo: false };
}

export async function deleteFile(key: string): Promise<{ demo: boolean }> {
  const config = getStorageConfig();
  if (!config) return { demo: true };
  const response = await signedRequest(config, "DELETE", key, undefined, undefined);
  if (!response.ok && response.status !== 404) {
    throw new Error(`Falha ao remover arquivo do storage (HTTP ${response.status}).`);
  }
  return { demo: false };
}
