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
        return {
            ...payload,
            getfeedetails: extractArray(payload.getfeedetails ?? payload.getFeeDetails)
        } as FeeDetailsResponse;
    } catch (e) {
        console.error('Failed to fetch fee details:', e);
        throw e;
    }
}
