import type { InputKind } from "@/lib/registry/types";
import { textEntry, type ManifestEntry } from "../manifest-helpers";

const TEST = "security/security.test.ts";

const sec = (description: string, extra: Partial<ManifestEntry> = {}): ManifestEntry => ({
  ...textEntry(TEST, description, extra),
});

const fileSec = (description: string, extra: Partial<ManifestEntry> = {}): ManifestEntry => ({
  test: TEST,
  description,
  accepts: ["any"] satisfies InputKind[],
  outputs: ["text"],
  processing: "main",
  privacy: "local",
  preview: true,
  download: true,
  steps: ["Choose a file.", "Set options and run.", "Download the result."],
  ...extra,
});

export const SECURITY_MANIFEST: Record<string, ManifestEntry> = {
  "encrypt-text": sec("Turn a message into password-protected Base64.", { keywords: ["aes", "password"] }),
  "decrypt-text": sec("Read a message encrypted with Encrypt Text.", { keywords: ["aes", "password"] }),
  "encrypt-file": fileSec("Lock any file with a password (AES-256-GCM)."),
  "decrypt-file": fileSec("Open a .enc file encrypted with Encrypt File."),
  "file-hash": fileSec("SHA-256, SHA-384, SHA-512 and SHA-1 of any file, verify downloads.", { download: false, outputs: ["text"] }),
  "totp-generator": sec("Live authenticator codes from a secret or otpauth:// link, plus setup QR codes.", {
    accepts: ["text"],
    download: false,
    keywords: ["2fa", "authenticator"],
  }),
  "text-redactor": sec("Black out emails, phone numbers, cards and names.", { keywords: ["redact", "privacy"] }),
  "jwt-inspect": sec("Check a JWT’s claims and expiry before using it.", { download: false, accepts: ["text"] }),
  "rsa-key-generator": sec("2048–4096-bit RSA keys in PEM (SPKI / PKCS#8).", { download: true }),
  "key-pair-generator": sec("Ed25519, RSA and ECDSA keys as OpenSSH, PEM and JWK.", { download: true }),
  "ssh-key-generator": sec("id_ed25519 / id_rsa key pairs ready for ~/.ssh and GitHub.", { download: true }),
  "exif-viewer": fileSec("See exactly what your photos reveal.", {
    accepts: ["image"],
    download: false,
    outputs: ["text"],
  }),
  "exif-remover": fileSec("Remove location and camera data from photos.", { accepts: ["image"], outputs: ["png", "jpg", "webp"] }),
};