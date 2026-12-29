import {
    deleteBatchwiseStudentMapping,
    getBatchNameList,
    getBatchwiseInitialData,
    getBatchwiseStudentList,
    getStudentDetailsByYearAndInstitute,
    saveBatchwiseStudentMapping
} from '@/server/admission/preadmission/attendance-entry/batchwise_student_mapping';
import type {
    IBatchwiseBatchQueryPayload,
    IBatchwiseSavePayload,
    IBatchwiseStudentListPayload
} from '@/types/admission/preadmission/batchwise_student_mapping';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const BATCHWISE_STUDENT_MAPPING_QUERY_KEY = ['BATCHWISE_STUDENT_MAPPING_INITIAL'] as const;

export const useBatchwiseInitialData = (id = 2) => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [...BATCHWISE_STUDENT_MAPPING_QUERY_KEY, id],
            queryFn: () => getBatchwiseInitialData(id),
            staleTime: 0
        }),
        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: BATCHWISE_STUDENT_MAPPING_QUERY_KEY
            })
    };
};

export const useGetBatchwiseStudents = () =>
    useMutation({
        mutationFn: (payload: IBatchwiseStudentListPayload) => getStudentDetailsByYearAndInstitute(payload)
    });

export const useGetBatchNameList = () =>
    useMutation({
        mutationFn: (payload: IBatchwiseBatchQueryPayload) => getBatchNameList(payload)
    });

export const useGetBatchwiseStdList = () =>
    useMutation({
        mutationFn: (payload: IBatchwiseBatchQueryPayload) => getBatchwiseStudentList(payload)
    });

export const useSaveBatchwiseStudentMapping = () =>
    useMutation({
        mutationFn: (payload: IBatchwiseSavePayload) => saveBatchwiseStudentMapping(payload)
    });

export const useDeleteBatchwiseStudentMapping = () =>
    useMutation({
        mutationFn: (asasbsId: number | string) => deleteBatchwiseStudentMapping(asasbsId)
    });
