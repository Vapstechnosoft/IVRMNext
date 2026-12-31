import { getFeeDetails, getFeeDetailsLoadData } from '@/app/(root)/StudentPortal/student-dashboard/Fees/FeeDetails/actions';
import type { AcademicYear, FeeDetailsOverallData } from '@/app/(root)/StudentPortal/student-dashboard/Fees/FeeDetails/types';
import { PORTAL_QUERY_KEYS } from '@/constants/query-keys';
import { getAttendanceData } from '@/server/student-portal/masters/attendance-details';
import { getStudentDashboardClasswork, getStudentDashboardNoticeBoard } from '@/server/student-portal/student-dashboard';
import type { IAttendanceData } from '@/types/student-portal/masters/attendance-details';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export const useNoticeBoard = (amstId?: number, yearId?: number, miId?: number) => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [PORTAL_QUERY_KEYS.NOTICE_BOARD_LIST, amstId, yearId, miId],
            queryFn: async () => {
                const requestData = {
                    MI_Id: miId,
                    AMST_Id: amstId,
                    ASMAY_Id: yearId,
                    flag: 'O',
                    OnClickOrOnChange: 'OnClick'
                };
                const result: any = await getStudentDashboardNoticeBoard(requestData);

                // Extract notice array from any format returned by backend
                const rawList =
                    result?.data?.noticelist ||
                    result?.noticelist ||
                    result?.data?.noticelist_byid ||
                    result?.noticelist_byid ||
                    result?.data?.notice_list ||
                    result?.notice_list ||
                    result?.data?.studentList ||
                    result?.studentList ||
                    result?.data?.studentlist ||
                    result?.studentlist ||
                    (Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : []);

                if (!Array.isArray(rawList)) return [];

                return rawList.map((nt: any, index: number) => ({
                    index: index + 1,
                    INTB_Id: nt.intB_Id ?? nt.INTB_Id ?? index,
                    INTB_Title: nt.intB_Title ?? nt.INTB_Title ?? '',
                    INTB_Description: nt.intB_Description ?? nt.INTB_Description ?? '-',
                    INTB_StartDate: nt.intB_StartDate ?? nt.INTB_StartDate ?? '',
                    INTB_EndDate: nt.intB_EndDate ?? nt.INTB_EndDate ?? '',
                    Filecount: nt.Filecount ?? nt.filecount ?? nt.FilesCount ?? 0,
                    INTB_Attachment: nt.intB_Attachment ?? nt.INTB_Attachment ?? '',
                    INTB_FilePath: nt.intB_FilePath ?? nt.INTB_FilePath ?? ''
                }));
            }
        }),

        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: [PORTAL_QUERY_KEYS.NOTICE_BOARD_LIST]
            })
    };
};

export const useClasswork = (amstId?: number, yearId?: number, miId?: number) => {
    const queryClient = useQueryClient();

    return {
        ...useQuery({
            queryKey: [PORTAL_QUERY_KEYS.CLASSWORK_LIST, amstId, yearId, miId],
            queryFn: async () => {
                const requestData = {
                    MI_Id: miId,
                    AMST_Id: amstId,
                    ASMAY_Id: yearId,
                    flag: 'O',
                    OnClickOrOnChange: 'OnClick'
                };
                const result: any = await getStudentDashboardClasswork(requestData);
                const rawList =
                    result?.data?.classworklist_byid ||
                    result?.classworklist_byid ||
                    result?.data?.classworklist ||
                    result?.classworklist ||
                    (Array.isArray(result?.data) ? result.data : (Array.isArray(result) ? result : []));
                return Array.isArray(rawList) ? rawList : [];
            },
            enabled: !!amstId || !!yearId
        }),

        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: [PORTAL_QUERY_KEYS.CLASSWORK_LIST]
            })
    };
};

export const useStudentAttendance = (amstId?: number, yearId?: number, miId?: number) => {
    const queryClient = useQueryClient();

    return {
        ...useQuery<IAttendanceData[]>({
            queryKey: [PORTAL_QUERY_KEYS.ATTENDANCE_DETAILS, amstId, yearId, miId],
            queryFn: async () => {
                const res = await getAttendanceData({
                    ASMAY_Id: yearId ?? 0,
                    AMST_Id: amstId ?? 0,
                    MI_Id: miId ?? 0
                });
                return Array.isArray(res?.data) ? res.data : [];
            },
            enabled: Boolean(yearId || amstId),
            staleTime: 0
        }),
        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: [PORTAL_QUERY_KEYS.ATTENDANCE_DETAILS]
            })
    };
};

const getFeeYearId = (year?: AcademicYear): number | undefined => {
    const raw = year?.asmaY_Id ?? year?.ASMAY_Id;
    const id = Number(raw);
    return Number.isFinite(id) && id > 0 ? id : undefined;
};

export const useStudentDashboardFeeDetails = (fallbackYearId?: number) => {
    const queryClient = useQueryClient();

    const loadQuery = useQuery({
        queryKey: [PORTAL_QUERY_KEYS.STUDENT_FEE_DETAILS2, 'load'],
        queryFn: async () => {
            try {
                return await getFeeDetailsLoadData();
            } catch {
                return null;
            }
        },
        staleTime: 0
    });

    const yearList = Array.isArray(loadQuery.data?.yearclsList) ? loadQuery.data.yearclsList : [];
    const currentYearId = getFeeYearId(loadQuery.data?.feecurrentyear?.[0]);
    const matchedCurrentYearId =
        currentYearId && (yearList.length === 0 || yearList.some((y) => getFeeYearId(y) === currentYearId))
            ? currentYearId
            : undefined;
    const firstYearId = getFeeYearId(yearList[0]);
    const numericFallbackYearId = Number(fallbackYearId);
    const resolvedYearId =
        matchedCurrentYearId ??
        firstYearId ??
        (Number.isFinite(numericFallbackYearId) && numericFallbackYearId > 0 ? numericFallbackYearId : undefined);

    const detailsQuery = useQuery({
        queryKey: [PORTAL_QUERY_KEYS.STUDENT_FEE_DETAILS2, 'overall', resolvedYearId],
        queryFn: async () => {
            if (!resolvedYearId) {
                return {
                    hasData: false,
                    feeSummary: { charges: 0, paid: 0, outstanding: 0, concession: 0 }
                };
            }

            const response = await getFeeDetails({
                ASMAY_Id: resolvedYearId,
                type: 'overall'
            });

            const rows = (Array.isArray(response?.getfeedetails) ? response.getfeedetails : []) as unknown as FeeDetailsOverallData[];

            if (rows.length === 0) {
                return {
                    hasData: false,
                    feeSummary: { charges: 0, paid: 0, outstanding: 0, concession: 0 }
                };
            }

            const charges = rows.reduce((sum, row) => sum + (Number(row.receivable ?? row.netReceivable) || 0), 0);
            const paid = rows.reduce((sum, row) => sum + (Number(row.collection) || 0), 0);
            const outstanding = rows.reduce((sum, row) => sum + (Number(row.balance ?? row.netBalance) || 0), 0);
            const concession = rows.reduce((sum, row) => sum + (Number(row.concession) || 0), 0);

            return {
                hasData: charges > 0 || paid > 0 || outstanding > 0 || concession > 0 || rows.length > 0,
                feeSummary: {
                    charges,
                    paid,
                    outstanding,
                    concession
                }
            };
        },
        enabled: Boolean(resolvedYearId),
        staleTime: 0
    });

    return {
        data: detailsQuery.data,
        isLoading: loadQuery.isLoading || (Boolean(resolvedYearId) && detailsQuery.isLoading),
        error: detailsQuery.error ?? loadQuery.error,
        asmayId: resolvedYearId,
        refetchAll: () =>
            queryClient.invalidateQueries({
                queryKey: [PORTAL_QUERY_KEYS.STUDENT_FEE_DETAILS2]
            })
    };
};
