import { eq } from "drizzle-orm";
import {
  createCalendarYearCalendar,
  createFiscalCalendar,
  monthsForCalendarYear,
  type FiscalCalendarDefinition,
  type FiscalPeriod,
} from "@eristack/primitives/fiscal-calendar";
import {
  documentLedgerPosts,
  fiscalPeriods,
  glAccounts,
} from "./schema.js";

const FISCAL_CALENDAR_ID = "company";
const FISCAL_TIMEZONE = "Asia/Jakarta";
const CLOSED_FISCAL_YEAR = 2020;
const DEFAULT_CHART = [
  { id: "1100", name: "Accounts receivable", type: "asset" },
  { id: "4000", name: "Sales revenue", type: "revenue" },
] as const;

export async function ensureAccountingSeed(db: any): Promise<void> {
  for (const account of DEFAULT_CHART) {
    const existing = await db
      .select()
      .from(glAccounts)
      .where(eq(glAccounts.id, account.id))
      .limit(1);
    if (existing[0]) continue;
    await db.insert(glAccounts).values(account);
  }

  const existingPeriods = await db.select().from(fiscalPeriods).limit(1);
  if (existingPeriods[0]) return;

  const open = createCalendarYearCalendar({
    id: FISCAL_CALENDAR_ID,
    timezone: FISCAL_TIMEZONE,
    years: [2025, 2026, 2027],
  });
  const closedPeriods: FiscalPeriod[] = monthsForCalendarYear(CLOSED_FISCAL_YEAR).map(
    (period) => ({ ...period, status: "closed" as const }),
  );
  const periods = [
    ...closedPeriods,
    ...open.years.flatMap((year) => [...year.periods]),
  ];
  for (const period of periods) {
    await db.insert(fiscalPeriods).values({
      id: period.id,
      calendarId: FISCAL_CALENDAR_ID,
      timezone: FISCAL_TIMEZONE,
      fiscalYear: period.fiscalYear,
      periodNumber: period.periodNumber,
      start: period.start,
      end: period.end,
      status: period.status,
    });
  }
}

export async function loadFiscalCalendar(db: any): Promise<FiscalCalendarDefinition> {
  const rows = await db.select().from(fiscalPeriods);
  const years = new Map<number, FiscalPeriod[]>();
  for (const row of rows as Array<{
    id: string;
    fiscalYear: number;
    periodNumber: number;
    start: string;
    end: string;
    status: "closed" | "open";
  }>) {
    const bucket = years.get(row.fiscalYear) ?? [];
    bucket.push({
      id: row.id,
      fiscalYear: row.fiscalYear,
      periodNumber: row.periodNumber,
      start: row.start,
      end: row.end,
      status: row.status,
    });
    years.set(row.fiscalYear, bucket);
  }
  return createFiscalCalendar({
    id: FISCAL_CALENDAR_ID,
    timezone: FISCAL_TIMEZONE,
    years: [...years.entries()]
      .sort(([left], [right]) => left - right)
      .map(([year, periods]) => ({ year, periods })),
  });
}

export async function findDocumentPost(db: any, documentId: string) {
  const rows = await db
    .select()
    .from(documentLedgerPosts)
    .where(eq(documentLedgerPosts.documentId, documentId))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertDocumentPost(
  db: any,
  input: { documentId: string; postingDate: string; postedAt: string },
) {
  await db.insert(documentLedgerPosts).values(input);
}

export async function listChartAccounts(db: any) {
  return db.select().from(glAccounts);
}
