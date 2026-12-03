'use server';

import { api } from '@/lib/apiService';

/** Fetch third-party fee report data for the given academic year and date range. */
export async function getFeeThirdPartyReportData(asmayId: number, fromDate: string, toDate: string) {
    const params = new URLSearchParams({
        asmay_id: String(asmayId),
        fromdate: fromDate,
        todate: toDate
    });
    const url = `/FeeThirdPartyReportFacade/ThirdpartyReportData?${params.toString()}`;
    return await api.get<any>('fees', url);
}
