'use server';

import { api } from '@/lib/apiService';
import { auth } from '@/lib/auth';

interface MESProgressCardReportRequest {
    mI_Id?: number;
    asmaY_Id: number;
    asmcL_Id: number;
    asmS_Id: number;
    emE_Id: number;
    amsT_Ids: string;
    fromDate: string;
    toDate: string;
}

/**
 * MES Progress Card Report Server Actions
 */

export async function getInitialData() {
    const url = '/BaldwinAllReport/Getdetails';
    return await api.get<any>('exam', url);
}

export async function getStudents(data: any) {
    const url = '/Baldwin_Final_P_Report/get_students';
    return await api.post<any>('exam', url, data);
}

export async function getExamReport(data: MESProgressCardReportRequest) {
    const session = await auth();
    const mI_Id = Number(data.mI_Id || session?.mi_id || session?.user?.mi_id || (session as any)?.user?.mI_Id || 0);

    if (!mI_Id) {
        throw new Error('Institution ID is required to generate the progress card');
    }

    const payload: MESProgressCardReportRequest = {
        mI_Id,
        asmaY_Id: data.asmaY_Id,
        asmcL_Id: data.asmcL_Id,
        asmS_Id: data.asmS_Id,
        emE_Id: data.emE_Id,
        amsT_Ids: data.amsT_Ids,
        fromDate: data.fromDate,
        toDate: data.toDate
    };

    return await api.post<any>('exam', '/individual_exam_report_card/exam_report_card', payload);
}

export async function onchangeYear(data: any) {
    const url = '/CumulativeReport/onchangeyear';
    return await api.post<any>('exam', url, data);
}

export async function onchangeClass(data: any) {
    const url = '/CumulativeReport/onchangeclass';
    return await api.post<any>('exam', url, data);
}

export async function onchangeSection(data: any) {
    const url = '/CumulativeReport/onchangesection';
    return await api.post<any>('exam', url, data);
}
