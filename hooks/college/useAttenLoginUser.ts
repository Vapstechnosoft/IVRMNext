import { COLLEGE_QUERY_KEYS } from '@/constants/query-keys';
import {
    deleteAttenLoginUserDetails,
    getAttenLoginUserBranches,
    getAttenLoginUserCourses,
    getAttenLoginUserInitialData,
    getAttenLoginUserSemesters,
    saveAttenLoginUserData,
    viewAttenLoginUserSubjects
} from '@/server/college/CollegeAdmission/Transactions/atten-login-user';
import type { IAttenLoginUserSavePayload } from '@/types/college/transactions';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export const useAttenLoginUserInitialData = () => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [COLLEGE_QUERY_KEYS.ATTEN_LOGIN_USER],
            queryFn: async () => getAttenLoginUserInitialData(),
            staleTime: 0
        }),
        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: [COLLEGE_QUERY_KEYS.ATTEN_LOGIN_USER]
            })
    };
};

export const useAttenLoginUserCourses = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number }) => getAttenLoginUserCourses(data)
    });
};

export const useAttenLoginUserBranches = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number; AMCO_Id: number }) => getAttenLoginUserBranches(data)
    });
};

export const useAttenLoginUserSemesters = () => {
    return useMutation({
        mutationFn: async (data: { ASMAY_Id: number; AMCO_Id: number; AMB_Id: number }) => getAttenLoginUserSemesters(data)
    });
};

export const useSaveAttenLoginUser = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: IAttenLoginUserSavePayload) => saveAttenLoginUserData(data),
        onSuccess: (res) => {
            if (res?.returnval || res?.success) {
                queryClient.invalidateQueries({
                    queryKey: [COLLEGE_QUERY_KEYS.ATTEN_LOGIN_USER]
                });
            }
        }
    });
};

export const useViewAttenLoginUserSubjects = () => {
    return useMutation({
        mutationFn: async (data: Record<string, unknown>) => viewAttenLoginUserSubjects(data)
    });
};

export const useToggleAttenLoginUserSubject = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: Record<string, unknown>) => deleteAttenLoginUserDetails(data),
        onSuccess: (res) => {
            if (res?.returnval || res?.success) {
                queryClient.invalidateQueries({
                    queryKey: [COLLEGE_QUERY_KEYS.ATTEN_LOGIN_USER]
                });
            }
        }
    });
};
