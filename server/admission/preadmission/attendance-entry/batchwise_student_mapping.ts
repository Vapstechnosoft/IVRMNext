'use server';

import { api } from '@/lib/apiService';
import type {
    IBatchwiseBatchNameResponse,
    IBatchwiseBatchQueryPayload,
    IBatchwiseBatchStdListResponse,
    IBatchwiseInitialData,
    IBatchwiseSavePayload,
    IBatchwiseSaveResponse,
    IBatchwiseStudentListPayload,
    IBatchwiseStudentListResponse
} from '@/types/admission/preadmission/batchwise_student_mapping';

export async function getBatchwiseInitialData(id = 2) {
    const url = `/BatchwiseStudentMapping/GetstudentdetailsbyYearandInstitute1/${id}`;
    return await api.get<IBatchwiseInitialData>('admission', url);
}

export async function getStudentDetailsByYearAndInstitute(payload: IBatchwiseStudentListPayload) {
    const url = '/BatchwiseStudentMapping/GetstudentdetailsbyYearandInstitute';
    return await api.post<IBatchwiseStudentListResponse>('admission', url, payload);
}

export async function getBatchNameList(payload: IBatchwiseBatchQueryPayload) {
    const url = '/BatchwiseStudentMapping/getbatchname';
    return await api.post<IBatchwiseBatchNameResponse>('admission', url, payload);
}

export async function getBatchwiseStudentList(payload: IBatchwiseBatchQueryPayload) {
    const url = '/BatchwiseStudentMapping/getbatchwisestdlist';
    return await api.post<IBatchwiseBatchStdListResponse>('admission', url, payload);
}

export async function saveBatchwiseStudentMapping(payload: IBatchwiseSavePayload) {
    const url = '/BatchwiseStudentMapping/';
    return await api.post<IBatchwiseSaveResponse>('admission', url, payload);
}

export async function deleteBatchwiseStudentMapping(asasbsId: number | string) {
    const url = '/BatchwiseStudentMapping/GetstudentdetailsbyYearandInstitute';
    return await api.post<IBatchwiseSaveResponse>('admission', url, {
        FormType: 'deleterecord',
        ASASBS_Id: asasbsId
    });
}
