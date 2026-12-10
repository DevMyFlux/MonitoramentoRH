import { pbkdf2Sync, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

const iterations = 210_000;
const keyLength = 64;
const digest = "sha512";

// Sem os caracteres que se confundem ao copiar à mão (0/O, 1/l/I).
const MAIUSCULAS = "ABCDEFGHJKMNPQRSTUVWXYZ";
const MINUSCULAS = "abcdefghijkmnpqrstuvwxyz";
const NUMEROS = "23456789";

/** Senha provisória aleatória, no formato XXXX-XXXX-XXXX (maiúscula, minúscula e número). */
export function gerarSenhaProvisoria(): string {
  const todos = MAIUSCULAS + MINUSCULAS + NUMEROS;
  const sortear = (de: string) => de[randomInt(de.length)]!;
  const letras = [sortear(MAIUSCULAS), sortear(MINUSCULAS), sortear(NUMEROS)];
  while (letras.length < 12) letras.push(sortear(todos));
  for (let i = letras.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [letras[i], letras[j]] = [letras[j]!, letras[i]!];
  }
  return letras.join("").replace(/(.{4})(?=.)/g, "$1-");
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, iterations, keyLength, digest).toString("hex");

  return `pbkdf2:${iterations}:${digest}:${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [algorithm, iterationValue, storedDigest, salt, hash] = storedHash.split(":");

  if (algorithm !== "pbkdf2" || !iterationValue || !storedDigest || !salt || !hash) {
    return false;
  }

  const computed = pbkdf2Sync(
    password,
    salt,
    Number(iterationValue),
    Buffer.from(hash, "hex").length,
    storedDigest
  );

  const stored = Buffer.from(hash, "hex");

  return stored.length === computed.length && timingSafeEqual(stored, computed);
}
