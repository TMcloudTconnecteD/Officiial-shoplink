import { createHash, randomBytes, timingSafeEqual } from "crypto";

const hashGuestOrderToken = (token) => createHash("sha256").update(token).digest("hex");

export const createGuestOrderAccess = () => {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashGuestOrderToken(token) };
};

export const verifyGuestOrderAccess = (token, expectedHash) => {
  if (typeof token !== "string" || typeof expectedHash !== "string") return false;
  const providedHash = Buffer.from(hashGuestOrderToken(token), "hex");
  const storedHash = Buffer.from(expectedHash, "hex");
  return providedHash.length === storedHash.length && timingSafeEqual(providedHash, storedHash);
};
