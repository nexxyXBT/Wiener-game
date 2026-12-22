import crypto from "node:crypto";

/**
 * Verifies Telegram WebApp initData using HMAC-SHA256 per official Telegram Bot API spec.
 * Returns the parsed Telegram user object if valid, or throws an error with statusCode.
 */
export function verifyTelegramInitData(initDataRaw) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const allowDevBypass = process.env.ALLOW_DEV_BYPASS === "true";

  if (!initDataRaw || typeof initDataRaw !== "string") {
    if (allowDevBypass) {
      return {
        id: 999000111,
        username: "dev_wiener",
        first_name: "Dev Runner",
        last_name: "",
        photo_url: null,
        isDevBypass: true
      };
    }
    const err = new Error("Missing Telegram initData.");
    err.statusCode = 401;
    throw err;
  }

  if (!botToken) {
    const err = new Error("Server missing TELEGRAM_BOT_TOKEN configuration.");
    err.statusCode = 500;
    throw err;
  }

  const params = new URLSearchParams(initDataRaw);
  const providedHash = params.get("hash");

  if (!providedHash || !/^[0-9a-f]{64}$/i.test(providedHash)) {
    const err = new Error("Invalid Telegram initData signature format.");
    err.statusCode = 401;
    throw err;
  }

  // Optional replay-window check (default 24 hours)
  const maxAge = Number(process.env.INIT_DATA_MAX_AGE_SECONDS || 86400);
  const authDate = Number(params.get("auth_date") || 0);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!authDate || (maxAge > 0 && nowSec - authDate > maxAge)) {
    const err = new Error("Telegram session expired. Please reopen the Mini App.");
    err.statusCode = 401;
    throw err;
  }

  // Build sorted data_check_string excluding "hash"
  const pairs = [];
  for (const [key, value] of params.entries()) {
    if (key === "hash") continue;
    pairs.push([key, value]);
  }
  pairs.sort((a, b) => a[0].localeCompare(b[0]));
  const dataCheckString = pairs.map(([k, v]) => `${k}=${v}`).join("\n");

  // secret_key = HMAC_SHA256("WebAppData", bot_token)
  const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const expectedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");

  const aBuf = Buffer.from(providedHash, "hex");
  const bBuf = Buffer.from(expectedHash, "hex");
  if (aBuf.length !== bBuf.length || !crypto.timingSafeEqual(aBuf, bBuf)) {
    const err = new Error("Telegram initData signature verification failed.");
    err.statusCode = 401;
    throw err;
  }

  const userStr = params.get("user");
  if (!userStr) {
    const err = new Error("No Telegram user payload found in initData.");
    err.statusCode = 400;
    throw err;
  }

  let user;
  try {
    user = JSON.parse(userStr);
  } catch {
    const err = new Error("Malformed Telegram user JSON.");
    err.statusCode = 400;
    throw err;
  }

  if (!user?.id) {
    const err = new Error("Telegram user ID missing.");
    err.statusCode = 400;
    throw err;
  }

  return {
    id: Number(user.id),
    username: user.username ? String(user.username).slice(0, 64) : null,
    first_name: user.first_name ? String(user.first_name).slice(0, 64) : "Runner",
    last_name: user.last_name ? String(user.last_name).slice(0, 64) : null,
    photo_url: user.photo_url ? String(user.photo_url).slice(0, 512) : null
  };
}

export function extractInitData(req) {
  const headerVal = req.headers["x-telegram-init-data"];
  if (typeof headerVal === "string" && headerVal.length > 0) return headerVal;
  if (req.body && typeof req.body.initData === "string" && req.body.initData.length > 0) {
    return req.body.initData;
  }
  return "";
}
