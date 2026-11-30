import {
  canonicalSkyToolPackage,
  skyToolPackageKey,
  skyToolPackageSha256,
  type SkyToolPackage,
} from './sky-tool-package.ts';

type Database = Pick<D1Database, 'prepare'>;

export type SkyToolPackageStatus =
  | 'submitted'
  | 'published_declared'
  | 'verified'
  | 'rejected'
  | 'revoked';

export type StoredSkyToolPackage = {
  packageKey: string;
  manifest: SkyToolPackage;
  manifestSha256: string;
  status: SkyToolPackageStatus;
  installable: boolean;
  createdAt: number;
  publishedAt: number | null;
};

function stored(row: {
  packageKey: string;
  manifest: string;
  manifestSha256: string;
  status: SkyToolPackageStatus;
  createdAt: number;
  publishedAt: number | null;
  reviewValid?: number;
}): StoredSkyToolPackage {
  return {
    packageKey: row.packageKey,
    manifest: JSON.parse(row.manifest) as SkyToolPackage,
    manifestSha256: row.manifestSha256,
    status: row.status,
    installable: row.status === 'verified' && row.reviewValid === 1,
    createdAt: row.createdAt,
    publishedAt: row.publishedAt,
  };
}

export function skyToolPackageStore(db: Database) {
  return {
    async create(
      userId: string,
      manifest: SkyToolPackage,
    ): Promise<StoredSkyToolPackage | null> {
      const packageKey = skyToolPackageKey(manifest);
      const manifestSha256 = await skyToolPackageSha256(manifest);
      const createdAt = Date.now();
      const artifact = manifest.source.artifact;
      const result = await db
        .prepare(
          `INSERT OR IGNORE INTO sky_tool_packages
          (package_key, tool_id, version, user_id, manifest, manifest_sha256, status, created_at, updated_at, published_at)
          SELECT ?, ?, ?, ?, ?, ?, 'submitted', ?, ?, NULL
          WHERE NOT EXISTS (SELECT 1 FROM sky_tool_packages WHERE tool_id = ? AND user_id <> ?)
          ${artifact ? `AND EXISTS (SELECT 1 FROM noah_agent_uploads WHERE id=? AND owner_id=? AND deleted_at IS NULL
            AND upload_state='ready' AND manifest_sha256=? AND source_sha256=? AND source_name=? AND source_bytes=?
            AND COALESCE(original_sha256,source_sha256)=?
            ${artifact.runtime ? `AND json_valid(manifest)
              AND json_extract(manifest,'$.runtime.schema')=? AND json_extract(manifest,'$.runtime.language')=?
              AND json_extract(manifest,'$.runtime.entrypoint')=? AND json_extract(manifest,'$.runtime.model')=?` : ''})` : ''}
          RETURNING package_key`,
        )
        .bind(
          packageKey,
          manifest.id,
          manifest.version,
          userId,
          canonicalSkyToolPackage(manifest),
          manifestSha256,
          createdAt,
          createdAt,
          manifest.id,
          userId,
          ...(artifact ? [artifact.uploadId, userId, artifact.uploadManifestSha256, artifact.sha256, artifact.name, artifact.bytes, artifact.originalSha256] : []),
          ...(artifact?.runtime ? [artifact.runtime.schema, artifact.runtime.language, artifact.runtime.entrypoint, artifact.runtime.model] : []),
        )
        .all();
      return result.results.length
        ? {
            packageKey,
            manifest,
            manifestSha256,
            status: 'submitted',
            installable: false,
            createdAt,
            publishedAt: null,
          }
        : null;
    },

    async getOwner(userId: string, packageKey: string): Promise<StoredSkyToolPackage | null> {
      const row = await db.prepare(`SELECT package_key AS packageKey, manifest, manifest_sha256 AS manifestSha256,
        status, created_at AS createdAt, published_at AS publishedAt,
        EXISTS (SELECT 1 FROM sky_tool_package_reviews r WHERE r.package_key=sky_tool_packages.package_key
          AND r.manifest_sha256=sky_tool_packages.manifest_sha256 AND r.decision='verified'
          AND (r.expires_at IS NULL OR r.expires_at>?)) AS reviewValid
        FROM sky_tool_packages WHERE package_key=? AND user_id=?`).bind(Date.now(), packageKey, userId)
        .first<{ packageKey: string; manifest: string; manifestSha256: string; status: SkyToolPackageStatus; createdAt: number; publishedAt: number | null; reviewValid: number }>();
      return row ? stored(row) : null;
    },

    async withdraw(userId: string, packageKey: string, expectedSha256: string, expectedStatus: SkyToolPackageStatus): Promise<boolean> {
      // Compare the displayed status as well as the immutable version. A concurrent review must be re-read.
      const result = await db.prepare(`UPDATE sky_tool_packages SET status='revoked',updated_at=?
        WHERE user_id=? AND package_key=? AND manifest_sha256=? AND status=? AND status<>'revoked' RETURNING package_key`)
        .bind(Date.now(),userId,packageKey,expectedSha256,expectedStatus).all();
      return result.results.length === 1;
    },

    async listOwner(userId: string): Promise<StoredSkyToolPackage[]> {
      const now = Date.now();
      const rows = await db
        .prepare(
          `SELECT package_key AS packageKey, manifest, manifest_sha256 AS manifestSha256,
                  status, created_at AS createdAt, published_at AS publishedAt,
                  EXISTS (
                    SELECT 1 FROM sky_tool_package_reviews r
                    WHERE r.package_key = sky_tool_packages.package_key
                      AND r.manifest_sha256 = sky_tool_packages.manifest_sha256
                      AND r.decision = 'verified'
                      AND (r.expires_at IS NULL OR r.expires_at > ?)
                  ) AS reviewValid
           FROM sky_tool_packages WHERE user_id = ?
           ORDER BY created_at DESC LIMIT 100`,
        )
        .bind(now, userId)
        .all<{
          packageKey: string;
          manifest: string;
          manifestSha256: string;
          status: SkyToolPackageStatus;
          createdAt: number;
          publishedAt: number | null;
          reviewValid: number;
        }>();
      return rows.results.map(stored);
    },

    async publishDeclared(
      userId: string,
      packageKey: string,
      expectedSha256: string,
    ): Promise<StoredSkyToolPackage | null> {
      const publishedAt = Date.now();
      const result = await db
        .prepare(
          `UPDATE sky_tool_packages
           SET status = 'published_declared', updated_at = ?, published_at = ?
           WHERE package_key = ? AND user_id = ? AND manifest_sha256 = ? AND status = 'submitted'
           RETURNING package_key AS packageKey, manifest, manifest_sha256 AS manifestSha256,
                     status, created_at AS createdAt, published_at AS publishedAt`,
        )
        .bind(
          publishedAt,
          publishedAt,
          packageKey,
          userId,
          expectedSha256,
        )
        .all<{
          packageKey: string;
          manifest: string;
          manifestSha256: string;
          status: SkyToolPackageStatus;
          createdAt: number;
          publishedAt: number | null;
        }>();
      const row = result.results[0];
      return row ? stored(row) : null;
    },

    async listRegistry({ packageKey, forTimeline = false }: { packageKey?: string; forTimeline?: boolean } = {}): Promise<StoredSkyToolPackage[]> {
      const now = Date.now();
      const rows = await db
        .prepare(
          `SELECT package_key AS packageKey, manifest, manifest_sha256 AS manifestSha256,
                  status, created_at AS createdAt, published_at AS publishedAt,
                  1 AS reviewValid
           FROM sky_tool_packages
           WHERE status = 'verified'
             AND EXISTS (
               SELECT 1 FROM sky_tool_package_reviews r
               WHERE r.package_key = sky_tool_packages.package_key
                 AND r.manifest_sha256 = sky_tool_packages.manifest_sha256
                 AND r.decision = 'verified'
                 AND (r.expires_at IS NULL OR r.expires_at > ?)
             )
             ${packageKey ? 'AND package_key = ?' : ''}
           ORDER BY published_at DESC ${forTimeline ? '' : 'LIMIT 200'}`,
        )
        .bind(...(packageKey ? [now, packageKey] : [now]))
        .all<{
          packageKey: string;
          manifest: string;
          manifestSha256: string;
          status: SkyToolPackageStatus;
          createdAt: number;
          publishedAt: number | null;
          reviewValid: number;
        }>();
      return rows.results.map(stored);
    },

    async verifiedRegistryPackages(references: Array<{ packageKey: string; manifestSha256: string }>): Promise<StoredSkyToolPackage[]> {
      // Authorization follows purchased pins, never a page of recent publications.
      // Keep each query below D1's bound-parameter limit, including review time.
      const pins = [...new Map(references.map((reference) => [
        `${reference.packageKey}:${reference.manifestSha256}`, reference,
      ])).values()];
      const packages: StoredSkyToolPackage[] = [];
      const now = Date.now();
      for (let offset = 0; offset < pins.length; offset += 40) {
        const batch = pins.slice(offset, offset + 40);
        const matches = batch.map(() => '(p.package_key = ? AND p.manifest_sha256 = ?)').join(' OR ');
        const rows = await db.prepare(`SELECT p.package_key AS packageKey, p.manifest,
            p.manifest_sha256 AS manifestSha256, p.status, p.created_at AS createdAt,
            p.published_at AS publishedAt, 1 AS reviewValid
          FROM sky_tool_packages p WHERE p.status = 'verified' AND (${matches})
            AND EXISTS (SELECT 1 FROM sky_tool_package_reviews r
              WHERE r.package_key = p.package_key AND r.manifest_sha256 = p.manifest_sha256
                AND r.decision = 'verified' AND (r.expires_at IS NULL OR r.expires_at > ?))`)
          .bind(...batch.flatMap((reference) => [reference.packageKey, reference.manifestSha256]), now)
          .all<{ packageKey: string; manifest: string; manifestSha256: string; status: SkyToolPackageStatus;
            createdAt: number; publishedAt: number | null; reviewValid: number }>();
        packages.push(...rows.results.map(stored));
      }
      return packages;
    },

    async verifiedRegistryPackage(packageKey: string, manifestSha256: string): Promise<StoredSkyToolPackage | null> {
      const row = await db.prepare(`SELECT package_key AS packageKey, manifest,
          manifest_sha256 AS manifestSha256, status, created_at AS createdAt,
          published_at AS publishedAt, 1 AS reviewValid
        FROM sky_tool_packages
        WHERE package_key = ? AND manifest_sha256 = ? AND status = 'verified'
          AND EXISTS (
            SELECT 1 FROM sky_tool_package_reviews r
            WHERE r.package_key = sky_tool_packages.package_key
              AND r.manifest_sha256 = sky_tool_packages.manifest_sha256
              AND r.decision = 'verified' AND (r.expires_at IS NULL OR r.expires_at > ?)
          ) LIMIT 1`)
        .bind(packageKey, manifestSha256, Date.now())
        .first<{
          packageKey: string; manifest: string; manifestSha256: string;
          status: SkyToolPackageStatus; createdAt: number; publishedAt: number | null;
          reviewValid: number;
        }>();
      return row ? stored(row) : null;
    },
  };
}
