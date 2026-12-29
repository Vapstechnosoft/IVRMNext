'use server';

import { api } from '@/lib/apiService';

export async function feeClassWiseDueListreportSophia(payload: any) {
    const url = '/FeeCollectionReport/FeesReportsSophia';
    return await api.post<any[]>('fees', url, payload);
}

export async function feeCollectionStatementReportNPUC(asmayId: number, reportType: string) {
    const url = `/FeeMonthEndReport/CLG_Fee_Collection_Statement_Report?asmay_id=${asmayId}&reporttype=${reportType}`;
    return await api.get<any[]>('fees', url);
}
