import { COLLEGE_QUERY_KEYS } from '@/constants/query-keys';
import {
    deleteAttenSubjectMaxPeriodRecord,
    getAttenSubjectMaxPeriodBranches,
    getAttenSubjectMaxPeriodCourses,
    getAttenSubjectMaxPeriodInitialData,
    getAttenSubjectMaxPeriodModalDetails,
    getAttenSubjectMaxPeriodSemesters,
    getAttenSubjectMaxPeriodSubjects,
    saveAttenSubjectMaxPeriodData,
    toggleAttenSubjectMaxPeriodStatus
} from '@/server/college/CollegeAdmission/Transactions/atten-subject-max-period';
import type { IAttenSubjectMaxPeriodSavePayload } from '@/types/college/transactions';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const useAttenSubjectMaxPeriodInitialData = () => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [COLLEGE_QUERY_KEYS.ATTEN_SUBJECT_MAX_PERIOD],
            queryFn: async () => getAttenSubjectMaxPeriodInitialData(),
            staleTime: 0
        }),
        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: [COLLEGE_QUERY_KEYS.ATTEN_SUBJECT_MAX_PERIOD]
            })
    };
};

export const useAttenSubjectMaxPeriodCourses = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number }) => getAttenSubjectMaxPeriodCourses(data)
    });
};

export const useAttenSubjectMaxPeriodBranches = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number; AMCO_Id: number }) => getAttenSubjectMaxPeriodBranches(data)
    });
};

export const useAttenSubjectMaxPeriodSemesters = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number; AMCO_Id: number; AMB_Id: number }) => getAttenSubjectMaxPeriodSemesters(data)
    });
};

export const useAttenSubjectMaxPeriodSubjects = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number; AMCO_Id: number; AMB_Id: number; AMSE_Id: number; ACMS_Id: number }) =>
            getAttenSubjectMaxPeriodSubjects(data)
    });
};

export const useSaveAttenSubjectMaxPeriod = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: IAttenSubjectMaxPeriodSavePayload) => saveAttenSubjectMaxPeriodData(data),
        onSuccess: (res) => {
            if (res?.returnval || res?.success) {
                queryClient.invalidateQueries({
                    queryKey: [COLLEGE_QUERY_KEYS.ATTEN_SUBJECT_MAX_PERIOD]
                });
            }
        }
    });
};

export const useAttenSubjectMaxPeriodModalDetails = () => {
    return useMutation({
        mutationFn: async (data: Record<string, unknown>) => getAttenSubjectMaxPeriodModalDetails(data)
    });
};

export const useToggleAttenSubjectMaxPeriodStatus = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: Record<string, unknown>) => toggleAttenSubjectMaxPeriodStatus(data),
        onSuccess: (res) => {
            if (res?.returnval || res?.success) {
                queryClient.invalidateQueries({
                    queryKey: [COLLEGE_QUERY_KEYS.ATTEN_SUBJECT_MAX_PERIOD]
                });
            }
        }
    });
};

export const useDeleteAttenSubjectMaxPeriodRecord = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: Record<string, unknown>) => deleteAttenSubjectMaxPeriodRecord(data),
        onSuccess: (res) => {
            if (res?.returnval || res?.success) {
                queryClient.invalidateQueries({
                    queryKey: [COLLEGE_QUERY_KEYS.ATTEN_SUBJECT_MAX_PERIOD]
                });
            }
        }
    });
};
