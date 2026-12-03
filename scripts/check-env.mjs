// Fails the Vercel build early with a clear list of missing settings.
const required = ["DATABASE_URL", "SESSION_SECRET", "ENCRYPTION_KEY", "APP_URL"];
const missing = required.filter((k) => !process.env[k]);
// The app derives its AES key with SHA-256, so any secret of 32+ characters works.
if (process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.trim().length < 32) missing.push("ENCRYPTION_KEY (must be at least 32 characters)");
if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length < 32) missing.push("SESSION_SECRET (must be at least 32 characters)");
if (missing.length) {
  console.error("\n=== MADVERT Authority OS: missing environment variables ===");
  for (const m of missing) console.error(`  - ${m}`);
  console.error("Add them in Vercel > Settings > Environment Variables (connect Neon under Storage for DATABASE_URL), then redeploy.\n");
  process.exit(1);
}
if (!process.env.ADMIN_EMAIL || (process.env.ADMIN_PASSWORD ?? "").length < 10) console.warn("Warning: ADMIN_EMAIL / ADMIN_PASSWORD (10+ chars) not set, so no admin user will be created.");
console.log("Environment check passed.");
