import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile, chmod } from "node:fs/promises";
import { hash } from "bcryptjs";

const file = ".env.local";
const previous = await readFile(file, "utf8").catch(() => "");
if (/^ADMIN_PASSWORD_HASH=.+/m.test(previous) && !process.argv.includes("--rotate")) {
  console.log("Admin is already configured. Local login details: .data/admin-login.txt. Use --rotate to generate a new password.");
  process.exit(0);
}
const password = randomBytes(24).toString("base64url");
const passwordHash = await hash(password, 12);
const cleaned = previous.split("\n").filter((line) => !/^ADMIN_(USERNAME|PASSWORD_HASH)=/.test(line)).join("\n").trim();
await writeFile(file, `${cleaned}\nADMIN_USERNAME=admin\nADMIN_PASSWORD_HASH=${passwordHash.replace(/\$/g, "\\$")}\n`, { mode: 0o600 });
await chmod(file, 0o600);
await mkdir(".data", { recursive: true, mode: 0o700 });
await writeFile(".data/admin-login.txt", `Ye Htet — local admin login\n\nURL: http://127.0.0.1:3005/admin\nUsername: admin\nPassword: ${password}\n\nKeep this file private. It is excluded from Git.\nTo rotate: node scripts/create-admin.mjs --rotate, then restart the server.\n`, { mode: 0o600 });
await chmod(".data/admin-login.txt", 0o600);
console.log("Admin configured. Your private login details are in .data/admin-login.txt. Restart the server to apply.");
