import {
  runInTransaction,
  type PrismaClientLike,
  type PrismaTransactionClient,
} from "@eristack/prisma";
import type { ModifierKind } from "../core/modifier.js";
import type { QupsTruthMode } from "../core/qups.js";
import type {
  PricingField,
  PricingFieldKind,
  PricingFieldRole,
  PricingProfile,
  PricingProfileStore,
} from "../core/stores/types.js";

export type EristackQupsPricingProfileRow = {
  id: string;
  entityKey: string;
  defaultTruth: string;
  defaultCurrencyCode: string;
  defaultTaxRatePercent: string | null;
  defaultTaxMode: string | null;
  active: boolean;
  createdAt: bigint;
  updatedAt: bigint;
};

export type EristackQupsPricingFieldRow = {
  id: string;
  profileId: string;
  key: string;
  label: string | null;
  kind: string;
  role: string;
  enabled: boolean;
  required: boolean | null;
  position: number;
};

export type EristackQupsPricingProfileModifierKindRow = {
  profileId: string;
  kind: string;
};

export type QupsProfilePrismaClient = PrismaClientLike & {
  eristackQupsPricingProfile: {
    findUnique(args: {
      where: { id: string };
    }): Promise<EristackQupsPricingProfileRow | null>;
    findMany(args: { where: { entityKey?: string; active?: boolean } }): Promise<
      EristackQupsPricingProfileRow[]
    >;
    create(args: { data: EristackQupsPricingProfileRow }): Promise<unknown>;
    update(args: {
      where: { id: string };
      data: Omit<EristackQupsPricingProfileRow, "id" | "createdAt">;
    }): Promise<unknown>;
  };
  eristackQupsPricingField: {
    findMany(args: { where: { profileId: string } }): Promise<
      EristackQupsPricingFieldRow[]
    >;
    deleteMany(args: { where: { profileId: string } }): Promise<{ count: number }>;
    createMany(args: { data: EristackQupsPricingFieldRow[] }): Promise<unknown>;
  };
  eristackQupsPricingProfileModifierKind: {
    findMany(args: { where: { profileId: string } }): Promise<
      EristackQupsPricingProfileModifierKindRow[]
    >;
    deleteMany(args: { where: { profileId: string } }): Promise<{ count: number }>;
    createMany(args: {
      data: EristackQupsPricingProfileModifierKindRow[];
    }): Promise<unknown>;
  };
};

function toMs(value: Date): number {
  return value.getTime();
}

function toField(row: EristackQupsPricingFieldRow): PricingField {
  return {
    id: row.id,
    profileId: row.profileId,
    key: row.key,
    label: row.label ?? undefined,
    kind: row.kind as PricingFieldKind,
    role: row.role as PricingFieldRole,
    enabled: row.enabled,
    required: row.required ?? undefined,
    position: row.position,
  };
}

export function createPrismaPricingProfileStore(
  prisma: QupsProfilePrismaClient,
): PricingProfileStore {
  async function loadProfile(
    row: EristackQupsPricingProfileRow,
  ): Promise<PricingProfile> {
    const id = row.id;
    const fieldRows = await prisma.eristackQupsPricingField.findMany({
      where: { profileId: id },
    });
    const kindRows = await prisma.eristackQupsPricingProfileModifierKind.findMany(
      { where: { profileId: id } },
    );

    const fields = fieldRows
      .map(toField)
      .sort((a, b) => a.position - b.position);

    const allowedModifierKinds = kindRows.map(
      (k) => k.kind as ModifierKind,
    );

    return {
      id,
      entityKey: row.entityKey,
      defaultTruth: row.defaultTruth as QupsTruthMode,
      defaultCurrencyCode: row.defaultCurrencyCode,
      fields,
      defaultTaxRatePercent:
        row.defaultTaxRatePercent == null
          ? undefined
          : row.defaultTaxRatePercent,
      defaultTaxMode:
        row.defaultTaxMode == null
          ? undefined
          : (row.defaultTaxMode as "exclusive" | "inclusive"),
      allowedModifierKinds:
        allowedModifierKinds.length > 0 ? allowedModifierKinds : undefined,
      active: row.active,
      createdAt: new Date(Number(row.createdAt)),
      updatedAt: new Date(Number(row.updatedAt)),
    };
  }

  return {
    async save(record) {
      await runInTransaction(prisma, async (tx: PrismaTransactionClient) => {
        const client = tx as QupsProfilePrismaClient;
        const existing = await client.eristackQupsPricingProfile.findUnique({
          where: { id: record.id },
        });

        const profileRow: EristackQupsPricingProfileRow = {
          id: record.id,
          entityKey: record.entityKey,
          defaultTruth: record.defaultTruth,
          defaultCurrencyCode: record.defaultCurrencyCode,
          defaultTaxRatePercent: record.defaultTaxRatePercent ?? null,
          defaultTaxMode: record.defaultTaxMode ?? null,
          active: record.active,
          createdAt: BigInt(toMs(record.createdAt)),
          updatedAt: BigInt(toMs(record.updatedAt)),
        };

        if (existing) {
          await client.eristackQupsPricingProfile.update({
            where: { id: record.id },
            data: {
              entityKey: profileRow.entityKey,
              defaultTruth: profileRow.defaultTruth,
              defaultCurrencyCode: profileRow.defaultCurrencyCode,
              defaultTaxRatePercent: profileRow.defaultTaxRatePercent,
              defaultTaxMode: profileRow.defaultTaxMode,
              active: profileRow.active,
              updatedAt: profileRow.updatedAt,
            },
          });
        } else {
          await client.eristackQupsPricingProfile.create({ data: profileRow });
        }

        await client.eristackQupsPricingField.deleteMany({
          where: { profileId: record.id },
        });
        await client.eristackQupsPricingProfileModifierKind.deleteMany({
          where: { profileId: record.id },
        });

        if (record.fields.length) {
          await client.eristackQupsPricingField.createMany({
            data: record.fields.map((f) => ({
              id: f.id,
              profileId: record.id,
              key: f.key,
              label: f.label ?? null,
              kind: f.kind,
              role: f.role,
              enabled: f.enabled,
              required: f.required ?? null,
              position: f.position,
            })),
          });
        }

        if (record.allowedModifierKinds?.length) {
          await client.eristackQupsPricingProfileModifierKind.createMany({
            data: record.allowedModifierKinds.map((kind) => ({
              profileId: record.id,
              kind,
            })),
          });
        }
      });
    },

    async findById(id) {
      const row = await prisma.eristackQupsPricingProfile.findUnique({
        where: { id },
      });
      return row ? loadProfile(row) : null;
    },

    async findActiveByEntityKey(entityKey) {
      const rows = await prisma.eristackQupsPricingProfile.findMany({
        where: { entityKey, active: true },
      });
      const sorted = [...rows].sort(
        (a, b) => Number(b.updatedAt) - Number(a.updatedAt),
      );
      return sorted[0] ? loadProfile(sorted[0]) : null;
    },

    async listByEntityKey(entityKey) {
      const rows = await prisma.eristackQupsPricingProfile.findMany({
        where: { entityKey },
      });
      const profiles = await Promise.all(rows.map(loadProfile));
      return profiles.sort(
        (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
      );
    },
  };
}