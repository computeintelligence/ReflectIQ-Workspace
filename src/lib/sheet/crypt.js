// Passwords. A file locked with one is encrypted in this browser before it is
// saved, so without the password nobody can read it, and nobody can reset it.
const text = new TextEncoder();
const pack = (bytes) => { let out = ""; for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(out); };
const unpack = (value) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
const ROUNDS = 310000;
const base = (password) => crypto.subtle.importKey("raw", text.encode(password), "PBKDF2", false, ["deriveKey", "deriveBits"]);
const keyFrom = async (password, salt, rounds) => crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds }, await base(password), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);

export async function seal(doc, password) {
  const { share, collabKey, ...inner } = doc;
  const [salt, iv] = [crypto.getRandomValues(new Uint8Array(16)), crypto.getRandomValues(new Uint8Array(12))];
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFrom(password, salt, ROUNDS), text.encode(JSON.stringify(inner)));
  return { version: 2, sealed: { salt: pack(salt), iv: pack(iv), rounds: ROUNDS, data: pack(new Uint8Array(data)) }, ...(share ? { share } : {}), ...(collabKey ? { collabKey } : {}) };
}
export async function unseal(saved, password) {
  const { salt, iv, rounds, data } = saved.sealed;
  let plain;
  try { plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unpack(iv) }, await keyFrom(password, unpack(salt), rounds), unpack(data)); } catch { throw new Error("That password doesn't open this file."); }
  const { sealed: _sealed, ...outer } = saved;
  return { ...JSON.parse(new TextDecoder().decode(plain)), ...outer };
}

// Sheet and range passwords stop changes by accident. They are kept as a hash.
export async function hashPass(password, salt = pack(crypto.getRandomValues(new Uint8Array(12)))) {
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unpack(salt), iterations: 120000 }, await base(password), 256);
  return `${salt}.${pack(new Uint8Array(bits))}`;
}
export const passFits = async (password, saved) => (await hashPass(password, saved.split(".")[0])) === saved;
