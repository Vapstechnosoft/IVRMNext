'use server';

import { api } from '@/lib/apiService';
import type { FeeDetailsLoadData, FeeDetailsRequest, FeeDetailsResponse } from './types';

// Mock data fallbacks
// const mockLoadData: FeeDetailsLoadData = {
//     yearclsList: [
//         { ASMAY_Id: 2024, ASMAY_Year: '2024-2025', ASMCL_ClassName: 'X', ASMC_SectionName: 'A' },
//         { ASMAY_Id: 2023, ASMAY_Year: '2023-2024', ASMCL_ClassName: 'IX', ASMC_SectionName: 'A' }
//     ],
//     feecurrentyear: [{ ASMAY_Id: 2024, ASMAY_Year: '2024-2025', ASMCL_ClassName: 'X', ASMC_SectionName: 'A' }]
// };

// const mockOverallData: any[] = [
//     {
//         Receivable: 50000,
//         Concession: 2000,
//         Collectionamount: 35000,
//         Adjusted: 0,
//         Balance: 13000
//     }
// ];

// const mockDetailedData: any[] = [
//     { FEE_HEAD: 'Tuition Fee', RECEIVABLE: 30000, CONCESSION: 1000, COLLECTION: 20000, ADJUSTMENT: 0, BALANCE: 9000 },
//     { FEE_HEAD: 'Transport Fee', RECEIVABLE: 10000, CONCESSION: 500, COLLECTION: 8000, ADJUSTMENT: 0, BALANCE: 1500 },
//     { FEE_HEAD: 'Library Fee', RECEIVABLE: 5000, CONCESSION: 0, COLLECTION: 5000, ADJUSTMENT: 0, BALANCE: 0 },
//     { FEE_HEAD: 'Sports Fee', RECEIVABLE: 5000, CONCESSION: 500, COLLECTION: 2000, ADJUSTMENT: 0, BALANCE: 2500 },
// ];

function extractArray<T>(value: unknown): T[] {
    if (Array.isArray(value)) return value as T[];
    if (value && typeof value === 'object' && Array.isArray((value as { $values?: unknown[] }).$values)) {
        return (value as { $values: T[] }).$values;
    }
    return [];
}

function getCaseInsensitiveValue(obj: Record<string, any>, keys: string[]): any {
    for (const key of keys) {
        if (key in obj && obj[key] !== undefined && obj[key] !== null) return obj[key];
    }
    const lowerMap = new Map<string, any>();
    for (const [k, v] of Object.entries(obj)) {
        lowerMap.set(k.toLowerCase(), v);
    }
    for (const key of keys) {
        const val = lowerMap.get(key.toLowerCase());
        if (val !== undefined && val !== null) return val;
    }
    return undefined;
}

function toSafeNumber(value: unknown, fallback = 0): number {
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
}

/** Unwrap arrays, `$values`, or stringified JSON `result` wrappers returned by the portal fee details API. */
function extractFeeDetailsRows(value: unknown): Record<string, any>[] {
    if (!value) return [];

    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return [];
        try {
            return extractFeeDetailsRows(JSON.parse(trimmed));
        } catch {
            return [];
        }
    }

    if (Array.isArray(value)) {
        return value.flatMap((item) => {
            if (typeof item === 'string' || (item && typeof item === 'object' && 'result' in item)) {
                return extractFeeDetailsRows(item);
            }
            return item && typeof item === 'object' ? [item as Record<string, any>] : [];
        });
    }

    if (typeof value === 'object') {
        const obj = value as Record<string, any>;
        if ('result' in obj && obj.result !== undefined) {
            return extractFeeDetailsRows(obj.result);
        }
        if (Array.isArray(obj.$values)) {
            return extractFeeDetailsRows(obj.$values);
        }
        if (Object.keys(obj).length > 0) {
            return [obj];
        }
    }

    return [];
}

function normalizeOverallRow(row: Record<string, any>) {
    const concession = toSafeNumber(getCaseInsensitiveValue(row, ['concession', 'Concession']));
    const collection = toSafeNumber(getCaseInsensitiveValue(row, ['collection', 'collectionamount', 'Collectionamount', 'Collection']));
    const adjusted = toSafeNumber(getCaseInsensitiveValue(row, ['adjusted', 'Adjusted', 'adjustment', 'Adjustment']));
    const balance = toSafeNumber(getCaseInsensitiveValue(row, ['balance', 'Balance', 'netBalance']));
    const rawReceivable = getCaseInsensitiveValue(row, ['receivable', 'Receivable', 'netReceivable']);
    const receivable = rawReceivable !== undefined ? toSafeNumber(rawReceivable) : concession + collection + balance;

    return {
        ...row,
        asmaY_Id: toSafeNumber(getCaseInsensitiveValue(row, ['asmaY_Id', 'ASMAY_Id'])),
        asmaY_Year: String(getCaseInsensitiveValue(row, ['asmaY_Year', 'ASMAY_Year']) ?? ''),
        receivable,
        concession,
        collection,
        adjusted,
        balance,
        netReceivable: receivable,
        netBalance: balance
    };
}

function normalizeDetailedRow(row: Record<string, any>) {
    const receivable = toSafeNumber(getCaseInsensitiveValue(row, ['fsS_CurrentYrCharges', 'receivable', 'RECEIVABLE']));
    const concession = toSafeNumber(getCaseInsensitiveValue(row, ['fsS_ConcessionAmount', 'concession', 'CONCESSION']));
    const collection = toSafeNumber(getCaseInsensitiveValue(row, ['fsS_PaidAmount', 'collection', 'collectionamount', 'COLLECTION']));
    const adjusted = toSafeNumber(getCaseInsensitiveValue(row, ['fsS_AdjustedAmount', 'adjusted', 'adjustment', 'ADJUSTMENT']));
    const rawBalance = getCaseInsensitiveValue(row, ['fsS_ToBePaid', 'balance', 'BALANCE']);
    const balance = rawBalance !== undefined ? toSafeNumber(rawBalance) : Math.max(0, receivable - concession - collection);

    return {
        ...row,
        fmH_FeeName: String(getCaseInsensitiveValue(row, ['fmH_FeeName', 'FEE_HEAD', 'feeHead', 'fee_head']) ?? ''),
        ftI_Name: String(getCaseInsensitiveValue(row, ['ftI_Name', 'FTI_Name']) ?? ''),
        fsS_CurrentYrCharges: receivable,
        fsS_ConcessionAmount: concession,
        fsS_PaidAmount: collection,
        fsS_AdjustedAmount: adjusted,
        fsS_ToBePaid: balance
    };
}

export async function getFeeDetailsLoadData(): Promise<FeeDetailsLoadData | null> {
    const url = '/FeeDetailsFacade/getloaddata';
    try {
        const response = await api.get<any>('fees', url);
        const payload = response?.data ?? response;
        if (!payload || typeof payload !== 'object') {
            return null;
        }
        return {
            yearclsList: extractArray(payload.yearclsList ?? payload.yearclslist),
            feecurrentyear: extractArray(payload.feecurrentyear ?? payload.feeCurrentYear)
        };
    } catch (e) {
        console.error('Failed to fetch fee details load data:', e);
        throw e;
    }
}

export async function getFeeDetails(data: FeeDetailsRequest) {
    const url = '/FeeDetailsFacade/Getdetails';
    try {
        const response = await api.post<any>('fees', url, data);
        const payload = response?.data ?? response;
        if (!payload || typeof payload !== 'object') {
            return undefined;
        }
        const target = payload.getfeedetails ?? payload.getFeeDetails;
        const rawRows = extractFeeDetailsRows(
            target !== undefined ? target : Array.isArray(payload) || 'result' in payload ? payload : null
        );
        const normalizedRows = rawRows.map((row) => (data.type === 'overall' ? normalizeOverallRow(row) : normalizeDetailedRow(row)));
        return {
            ...payload,
            getfeedetails: normalizedRows
        } as FeeDetailsResponse;
    } catch (e) {
        console.error('Failed to fetch fee details:', e);
        throw e;
    }
}
