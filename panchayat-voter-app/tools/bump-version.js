/**
 * Bump Android versionCode (and sync names) before each APK build.
 * Usage: node tools/bump-version.js [--patch]
 * Prints JSON: { "version": "1.0.1", "versionCode": 2 }
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const appPath = path.join(root, "app.json");
const pkgPath = path.join(root, "package.json");
const gradlePath = path.join(root, "android", "app", "build.gradle");
const bumpPatch = process.argv.includes("--patch");

const app = JSON.parse(fs.readFileSync(appPath, "utf8"));
if (!app.expo.android) app.expo.android = {};

let version = app.expo.version;
const prevCode = Number(app.expo.android.versionCode ?? 1);
const versionCode = prevCode + 1;

if (bumpPatch) {
  const parts = version.split(".").map((p) => parseInt(p, 10) || 0);
  while (parts.length < 3) parts.push(0);
  parts[2] += 1;
  version = parts.join(".");
  app.expo.version = version;
}

app.expo.android.versionCode = versionCode;
fs.writeFileSync(appPath, `${JSON.stringify(app, null, 2)}\n`);

const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
pkg.version = version;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, "utf8");
  gradle = gradle.replace(/versionCode \d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName "[^"]+"/, `versionName "${version}"`);
  fs.writeFileSync(gradlePath, gradle);
}

process.stdout.write(JSON.stringify({ version, versionCode }));
