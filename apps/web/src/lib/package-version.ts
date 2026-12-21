export const UNRELEASED_PACKAGE_VERSION = "0.0.0";

export function isUnreleasedPackageVersion(version: string): boolean {
  return version === UNRELEASED_PACKAGE_VERSION;
}

/** Prefix `v` for released versions only; unreleased returns null. */
export function releasedVersionPrefix(version: string): string | null {
  if (isUnreleasedPackageVersion(version)) return null;
  return `v${version}`;
}