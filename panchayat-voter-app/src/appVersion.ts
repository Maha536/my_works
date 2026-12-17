import appConfig from "../app.json";

export function appVersionLabel(): string {
  const version = appConfig.expo.version;
  const code = appConfig.expo.android?.versionCode;
  return typeof code === "number" ? `v${version} (${code})` : `v${version}`;
}
