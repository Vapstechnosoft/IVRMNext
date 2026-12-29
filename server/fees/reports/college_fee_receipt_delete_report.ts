'use server';

import { api } from '@/lib/apiService';
import type {
    ICollegeFeeReceiptDeleteReportRequest,
    ICollegeFeeReceiptDeleteReportResponse
} from '@/types/fees/reports/college_fee_receipt_delete_report';

export async function getCollegeFeeReceiptDeleteReport(payload: ICollegeFeeReceiptDeleteReportRequest) {
    const url = '/CLGFeeRefundableFacade/DeleteReceiptReport';
    return await api.post<ICollegeFeeReceiptDeleteReportResponse>('fees', url, payload);
}
