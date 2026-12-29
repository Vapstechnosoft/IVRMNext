'use server';

import { api } from '@/lib/apiService';
import type {
    IClgScholarshipAcademicYear,
    IClgScholarshipBranch,
    IClgScholarshipCourse,
    IClgScholarshipHeadItem,
    IClgScholarshipRecord,
    IClgScholarshipSavePayload,
    IClgScholarshipSemester,
    IClgScholarshipStudent,
    IDeleteScholarshipRecordPayload
} from '@/types/fees/college/masters/clgstudentwiseschoolershipadd';

/**
 * 1. Fetch Academic Years list
 * Endpoint: /CommonCollegeFee/getacademicyears
 */
export async function getScholarshipAcademicYears() {
    const url = '/CommonCollegeFee/getacademicyears';
    return await api.get<{ adcyear?: IClgScholarshipAcademicYear[]; academicdrp?: IClgScholarshipAcademicYear[] }>('fees', url);
}

/**
 * 2. Fetch Courses by Academic Year
 * Endpoint: /CommonCollegeFee/getcourses/{asmayId}
 */
export async function getScholarshipCourses(asmayId: number) {
    const url = `/CommonCollegeFee/getcourses/${asmayId}`;
    return await api.get<{ courselist?: IClgScholarshipCourse[]; Fillcourse?: IClgScholarshipCourse[] }>('fees', url);
}

/**
 * 3. Fetch Branches by Selected Courses and Academic Year
 * Endpoint: /CommonCollegeFee/getbranches
 */
export async function getScholarshipBranches(payload: { AsmayId: number; AmcoIds: number[] }) {
    const url = '/CommonCollegeFee/getbranches';
    return await api.post<{ branchlist?: IClgScholarshipBranch[]; fillbranch?: IClgScholarshipBranch[] }>('fees', url, {
        AsmayId: payload.AsmayId,
        asmayId: payload.AsmayId,
        AmcoIds: payload.AmcoIds,
        amcoIds: payload.AmcoIds
    });
}

/**
 * 4. Fetch Semesters by Selected Courses, Branches and Academic Year
 * Endpoint: /CommonCollegeFee/getsemesters
 */
export async function getScholarshipSemesters(payload: { AsmaY_Id: number; AmcO_Ids: number[]; AmB_Ids: number[] }) {
    const url = '/CommonCollegeFee/getsemesters';
    return await api.post<{ semesterlist?: IClgScholarshipSemester[]; fillsemester?: IClgScholarshipSemester[] }>('fees', url, {
        AsmaY_Id: payload.AsmaY_Id,
        asmaY_Id: payload.AsmaY_Id,
        AmcO_Ids: payload.AmcO_Ids,
        amcO_Ids: payload.AmcO_Ids,
        AmB_Ids: payload.AmB_Ids,
        amB_Ids: payload.AmB_Ids
    });
}

/**
 * 5. Fetch Students by Selected Courses, Branches, Semesters and Academic Year
 * Endpoint: /CollegeStudentwiseAmtEntry/selectsem
 */
export async function getScholarshipStudents(payload: {
    asmaY_Id: number;
    amcO_Ids: number[];
    amB_Ids: number[];
    amsE_Ids: number[];
}) {
    const url = '/CollegeStudentwiseAmtEntry/selectsem';
    return await api.post<{ fillstudent?: IClgScholarshipStudent[] } | any>('fees', url, {
        ASMAY_Id: payload.asmaY_Id,
        asmaY_Id: payload.asmaY_Id,
        AMCO_Ids: payload.amcO_Ids,
        amcO_Ids: payload.amcO_Ids,
        AMB_Ids: payload.amB_Ids,
        amB_Ids: payload.amB_Ids,
        AMSE_Ids: payload.amsE_Ids,
        amsE_Ids: payload.amsE_Ids
    });
}

/**
 * 6. Fetch Mapped Concession / Scholarship Heads
 * Endpoint: /CollegeStudentwiseAmtEntry/getmappedconcessionheads
 */
export async function getMappedConcessionHeads(payload: {
    asmaY_Id: number;
    amcO_Ids: number[];
    amB_Ids: number[];
    amsE_Ids: number[];
    amcsT_Ids: number[];
}) {
    const url = '/CollegeStudentwiseAmtEntry/getmappedconcessionheads';
    return await api.post<{ allgroupheaddata?: IClgScholarshipHeadItem[] } | any>('fees', url, {
        ASMAY_Id: payload.asmaY_Id,
        asmaY_Id: payload.asmaY_Id,
        AMCO_Ids: payload.amcO_Ids,
        amcO_Ids: payload.amcO_Ids,
        AMB_Ids: payload.amB_Ids,
        amB_Ids: payload.amB_Ids,
        AMSE_Ids: payload.amsE_Ids,
        amsE_Ids: payload.amsE_Ids,
        AMCST_Ids: payload.amcsT_Ids,
        amcsT_Ids: payload.amcsT_Ids
    });
}

/**
 * 7. Save / Update Scholarship Head Amounts for Student
 * Endpoint: /CollegeStudentwiseAmtEntry/savescholershpheaddata
 */
export async function saveScholarshipHeadData(payload: IClgScholarshipSavePayload) {
    const url = '/CollegeStudentwiseAmtEntry/savescholershpheaddata';
    return await api.post<any>('fees', url, {
        ASMAY_Id: payload.ASMAY_Id,
        asmay_Id: payload.ASMAY_Id,
        AMCST_Id: payload.AMCST_Id,
        amcst_Id: payload.AMCST_Id,
        savetmpdata: payload.savetmpdata.map((item) => ({
            FMG_Id: item.FMG_Id,
            fmG_Id: item.FMG_Id,
            FMH_Id: item.FMH_Id,
            fmH_Id: item.FMH_Id,
            FTI_Id: item.FTI_Id,
            ftI_Id: item.FTI_Id,
            FCMAS_Id: item.FCMAS_Id,
            fcmaS_Id: item.FCMAS_Id,
            FCMAS_Amount: item.FCMAS_Amount,
            fcmaS_Amount: item.FCMAS_Amount
        }))
    });
}

/**
 * 8. Delete Scholarship Record
 * Endpoint: /CollegeStudentwiseAmtEntry/deleterec
 */
export async function deleteScholarshipRecord(payload: IDeleteScholarshipRecordPayload) {
    const url = '/CollegeStudentwiseAmtEntry/deleterec';
    return await api.post<any>('fees', url, {
        FCSA_Id: payload.FCSA_Id,
        fcsA_Id: payload.FCSA_Id,
        AMCST_Id: payload.AMCST_Id,
        amcsT_Id: payload.AMCST_Id,
        FCMAS_Id: payload.FCMAS_Id,
        ASMAY_Id: payload.ASMAY_Id
    });
}

/**
 * 9. Fetch Saved Scholarship Records / Fee Amount Details for Grid
 * Endpoint: /CollegeStudentwiseAmtEntry/getalldetailsOnselectiontype/{asmay_Id}
 */
export async function getScholarshipSavedRecords(asmayId: number) {
    const url = `/CollegeStudentwiseAmtEntry/getalldetailsOnselectiontype/${asmayId}`;
    return await api.post<{ alldata?: IClgScholarshipRecord[]; savedrecord?: IClgScholarshipRecord[] } | any>('fees', url, asmayId);
}
