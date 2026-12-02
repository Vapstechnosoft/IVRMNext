'use server';

import { api } from '@/lib/apiService';
import { auth } from '@/lib/auth';

const toBool = (val: unknown) => (typeof val === 'string' ? val.toLowerCase() === 'true' : Boolean(val));

function extractNoticeList(res: any): any[] {
    const list =
        res?.data?.noticelist ||
        res?.noticelist ||
        res?.data?.noticelist_byid ||
        res?.noticelist_byid ||
        res?.data?.notice_list ||
        res?.notice_list ||
        res?.data?.studentList ||
        res?.studentList ||
        res?.data?.studentlist ||
        res?.studentlist ||
        (Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []);
    return Array.isArray(list) ? list : [];
}

// Notice Board Data - Fetches list of notices for the student
export async function getStudentDashboardNoticeBoard(data: any) {
    const session = await auth();
    const payload = {
        MI_Id: data?.MI_Id ?? data?.mI_Id ?? (session as any)?.mi_id,
        AMST_Id: data?.AMST_Id ?? data?.amsT_Id ?? data?.amst_id ?? (session as any)?.amst_id ?? (session as any)?.amstid,
        ASMAY_Id: data?.ASMAY_Id ?? data?.asmaY_Id ?? data?.asmay_id ?? (session as any)?.asmay_id ?? (session as any)?.asmayid,
        flag: data?.flag ?? 'O',
        OnClickOrOnChange: data?.OnClickOrOnChange ?? 'OnClick',
        Type: 'Student'
    };
    const url = '/StudentDashboardFacade/onclick_notice';

    // Note: In PortalHub backend, onclick_notice has [Route(onclick_notice)] without [HttpPost],
    // so ASP.NET Core accepts GET (with JSON body) and returns 405 on POST.
    // We send GET first, with fallback to POST, then fallback to general student notices.
    try {
        const getRes = await api.request<any>('portal', 'GET', url, undefined, payload);
        if (extractNoticeList(getRes).length > 0) return getRes;
    } catch {
        // Fallback to POST if server route was updated to POST
    }

    try {
        const postRes = await api.post<any>('portal', url, payload);
        if (extractNoticeList(postRes).length > 0) return postRes;
    } catch {
        // Fallback to notice_board/Getdetails below
    }

    try {
        const fallbackRes = await api.post<any>('portal', '/notice_board/Getdetails', {});
        const allNotices = extractNoticeList(fallbackRes);
        const allAttachments: any[] =
            fallbackRes?.data?.attachementlist ||
            fallbackRes?.attachementlist ||
            fallbackRes?.data?.attachmentlist ||
            fallbackRes?.attachmentlist ||
            [];

        const studentNotices = allNotices
            .filter((notice: any) => {
                const isActive = toBool(notice.intB_ActiveFlag ?? notice.INTB_ActiveFlag);
                const isToStudent = toBool(notice.intB_ToStudentFlg ?? notice.INTB_ToStudentFlg);
                return isActive && isToStudent;
            })
            .map((notice: any) => {
                const noticeId = notice.intB_Id ?? notice.INTB_Id;
                const rowAttachments = Array.isArray(allAttachments)
                    ? allAttachments.filter((att: any) => (att.intB_Id ?? att.INTB_Id) === noticeId)
                    : [];
                const firstPath = rowAttachments[0]?.intbfL_FilePath ?? rowAttachments[0]?.INTBFL_FilePath ?? '';
                return {
                    ...notice,
                    intB_FilePath: notice.intB_FilePath ?? notice.INTB_FilePath ?? firstPath,
                    Filecount: rowAttachments.length > 0 ? rowAttachments.length : (notice.FilesCount ?? notice.filescount ?? 0)
                };
            });

        return {
            success: true,
            message: 'Success',
            data: {
                noticelist: studentNotices
            }
        };
    } catch {
        return {
            success: false,
            message: 'Failed to load notice board data',
            data: {
                noticelist: []
            }
        };
    }
}

// Notice Attachment Data - Fetches attachments for a selected notice
export async function getStudentDashboardNoticeAttachment(data: any) {
    const session = await auth();
    const payload = {
        INTB_Id: data?.INTB_Id ?? data?.intB_Id,
        MI_Id: data?.MI_Id ?? data?.mI_Id ?? (session as any)?.mi_id,
        AMST_Id: data?.AMST_Id ?? data?.amsT_Id ?? (session as any)?.amst_id ?? (session as any)?.amstid
    };
    const url = '/StudentDashboardFacade/viewnotice';
    try {
        const getRes = await api.request<any>('portal', 'GET', url, undefined, payload);
        if (getRes) return getRes;
    } catch {
        // Fallback to POST
    }
    return await api.post<any>('portal', url, payload);
}

// Classwork Data
export async function getStudentDashboardClasswork(data: any) {
    const session = await auth();
    const payload = {
        MI_Id: data?.MI_Id ?? data?.mI_Id ?? (session as any)?.mi_id,
        AMST_Id: data?.AMST_Id ?? data?.amsT_Id ?? data?.amst_id ?? (session as any)?.amst_id ?? (session as any)?.amstid,
        ASMAY_Id: data?.ASMAY_Id ?? data?.asmaY_Id ?? data?.asmay_id ?? (session as any)?.asmay_id ?? (session as any)?.asmayid,
        flag: data?.flag ?? 'O',
        OnClickOrOnChange: data?.OnClickOrOnChange ?? 'OnClick'
    };
    const url = '/StudentDashboardFacade/onclick_Classwork';
    try {
        const getRes = await api.request<any>('portal', 'GET', url, undefined, payload);
        if (getRes) return getRes;
    } catch {
        // Fallback to POST
    }
    return await api.post<any>('portal', url, payload);
}
