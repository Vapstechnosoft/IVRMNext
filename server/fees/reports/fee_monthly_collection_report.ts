'use server';

import { api } from '@/lib/apiService';
import type {
    IMonthlyCollectionDetailsRequest,
    IMonthlyCollectionDetailsResponse,
    IMonthlyCollectionFeeGroupItem,
    IMonthlyCollectionGetGroupsRequest,
    IMonthlyCollectionGetGroupsResponse,
    IMonthlyCollectionGetRegNoNameRequest,
    IMonthlyCollectionGetRegNoNameResponse,
    IMonthlyCollectionReportRequest,
    IMonthlyCollectionReportResponse
} from '@/types/fees/reports/monthly_collection_report';

export async function getMonthlyCollectionDetails(payload: IMonthlyCollectionDetailsRequest) {
    const url = '/MonthlyCollectionReportFacade/getdetails';
    return await api.post<IMonthlyCollectionDetailsResponse>('fees', url, payload);
}

export async function getMonthlyCollectionRegNoName(payload: IMonthlyCollectionGetRegNoNameRequest) {
    const url = '/MonthlyCollectionReportFacade/getregnoname';
    return await api.post<IMonthlyCollectionGetRegNoNameResponse>('fees', url, payload);
}

export async function getMonthlyCollectionReport(payload: IMonthlyCollectionReportRequest) {
    const url = '/MonthlyCollectionReportFacade/getreport';
    return await api.post<IMonthlyCollectionReportResponse>('fees', url, payload);
}

export async function getGroupsByCustomGroupForMonthly(payload: IMonthlyCollectionGetGroupsRequest) {
    try {
        const res = await api.post<IMonthlyCollectionGetGroupsResponse>('fees', '/FeeCollectionReport/get_groups', payload);
        const list = res?.data?.grouplist ?? (Array.isArray(res?.data) ? res.data : null);
        if (Array.isArray(list)) {
            return {
                success: res?.success ?? true,
                message: res?.message ?? '',
                data: list as IMonthlyCollectionFeeGroupItem[]
            };
        }
    } catch {
        // Fallback to FeeAccountsPosition endpoint if FeeCollectionReport/get_groups is unavailable
    }

    const query = payload.FMGG_Ids.map((id) => `FMGG_Id=${id}`).join('&');
    return await api.get<IMonthlyCollectionFeeGroupItem[]>('fees', `/FeeAccountsPosition/get-fee-group-list?${query}`);
}
