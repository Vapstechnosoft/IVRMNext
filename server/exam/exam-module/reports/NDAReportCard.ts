'use server';

import { api } from '@/lib/apiService';

const REPORT_COLLECTIONS = [
    'examwisedetailsnew',
    'student_list',
    'examwisedetails',
    'getstudentdetails',
    'studentdetails',
    'getstudentmarksdetails',
    'studentmarksdetails'
];

const toArray = (value: any): any[] => {
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.$values)) return value.$values;
    return [];
};

const hasReportRecords = (data: any) =>
    Array.isArray(data) ? data.length > 0 : REPORT_COLLECTIONS.some((key) => toArray(data?.[key]).length > 0);

export async function getNDAReportCard(data: any) {
    const studentIds = (data.studentList || data.temp_AmstIds || data.Temp_AmstIds || []).map((student: any) =>
        Number(student.amsT_Id ?? student.AMST_Id ?? student)
    );

    const payload = {
        ASMAY_Id: Number(data.asmaY_Id || data.ASMAY_Id),
        ASMCL_Id: Number(data.asmcL_Id || data.ASMCL_Id),
        ASMS_Id: Number(data.asmS_Id || data.ASMS_Id),
        EME_Ids: String(data.emE_Id || data.EME_Ids),
        Temp_AmstIds: studentIds.map((AMST_Id: number) => ({ AMST_Id }))
    };

    try {
        // const response = await api.post<any>('exam', '/JSHSExamReports_/nds_6_8_report', payload);
        const response = await api.post<any>('exam', '/JSHSExamReports_/NDA_ItoIV_ReportCard', payload);
        let reportData = response?.data ?? response;

        while (reportData?.data && !hasReportRecords(reportData)) {
            reportData = reportData.data;
        }

        if (Array.isArray(reportData)) {
            reportData = { examwisedetailsnew: reportData };
        }

        if (response?.success === false) {
            return {
                success: false,
                message: response.message || 'Failed to fetch report data',
                data: null,
                hasRecords: false
            };
        }

        return {
            success: true,
            data: reportData,
            hasRecords: hasReportRecords(reportData)
        };
    } catch (error: any) {
        console.error('getNDAReportCard error:', error);
        return {
            success: false,
            message: error?.response?.data?.message || error?.message || 'Failed to fetch report data',
            data: null,
            hasRecords: false
        };
    }
}
