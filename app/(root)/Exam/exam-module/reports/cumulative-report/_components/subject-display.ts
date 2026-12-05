import type { ISubject } from '@/types/exam/exam-module/report';

interface ReportDisplayFlags {
    marksdisplay: boolean;
    grdaeDisply: boolean;
}

export function getSubjectDisplayFlags(subject: ISubject, reportFlags: ReportDisplayFlags) {
    const hasWizardFlags = subject.eyceS_MarksDisplayFlg !== undefined || subject.eyceS_GradeDisplayFlg !== undefined;

    if (hasWizardFlags) {
        return {
            showMarks: subject.eyceS_MarksDisplayFlg === true,
            showGrade: subject.eyceS_GradeDisplayFlg === true
        };
    }

    if (!reportFlags.marksdisplay && !reportFlags.grdaeDisply) {
        return { showMarks: true, showGrade: false };
    }

    return {
        showMarks: reportFlags.marksdisplay,
        showGrade: reportFlags.grdaeDisply
    };
}
