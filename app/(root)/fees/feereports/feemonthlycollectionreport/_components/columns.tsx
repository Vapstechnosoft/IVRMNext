import type { IMonthlyCollectionReportHead, IMonthlyCollectionReportRow } from '@/types/fees/reports/monthly_collection_report';

export function getRowFieldValue(row: IMonthlyCollectionReportRow, key: string): unknown {
    if (!row || !key) return undefined;
    if (key in row) return row[key];
    const lowerKey = key.toLowerCase();
    const matchedKey = Object.keys(row).find((k) => k.toLowerCase() === lowerKey);
    return matchedKey ? row[matchedKey] : undefined;
}

export function getRowAdmNo(row: IMonthlyCollectionReportRow): string {
    return String(getRowFieldValue(row, 'AdmNo') ?? getRowFieldValue(row, 'admno') ?? '');
}

export function getRowStudentName(row: IMonthlyCollectionReportRow): string {
    return String(getRowFieldValue(row, 'StudentName') ?? getRowFieldValue(row, 'Name') ?? '');
}

export function getRowReceiptDetails(row: IMonthlyCollectionReportRow): string {
    return String(getRowFieldValue(row, 'ReceiptDetails') ?? getRowFieldValue(row, 'redate') ?? '');
}

export function getRowMonthAmount(row: IMonthlyCollectionReportRow, monthKey: string): number {
    const raw = getRowFieldValue(row, monthKey);
    const num = Number(raw);
    return Number.isFinite(num) ? num : 0;
}

export function getRowTotal(row: IMonthlyCollectionReportRow): number {
    const raw = getRowFieldValue(row, 'Total');
    const num = Number(raw);
    return Number.isFinite(num) ? num : 0;
}

export function getMonthColumnHeaders(heads: IMonthlyCollectionReportHead[]): string[] {
    if (!Array.isArray(heads)) return [];
    return heads.map((h) => String(h.monthyear ?? h.monthYear ?? h.MonthYear ?? '').trim()).filter((name) => name.length > 0);
}

export function formatCurrencyValue(value: number): string {
    return value.toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
}
