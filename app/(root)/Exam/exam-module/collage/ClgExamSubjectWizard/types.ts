export interface IClgCourse {
    amcO_Id: number;
    amcO_CourseName: string;
    amcO_CourseCode?: string;
    amcO_Order?: number;
    amcO_ActiveFlag?: boolean;
}

export interface IClgBranch {
    amB_Id: number;
    amB_BranchName: string;
    amB_BranchCode?: string;
    amB_Order?: number;
    amB_ActiveFlag?: boolean;
}

export interface IClgSemester {
    amsE_Id: number;
    amsE_SEMName: string;
    amsE_SEMCode?: string;
    amsE_SEMOrder?: number;
    amsE_ActiveFlg?: boolean;
}

export interface IClgSubjectScheme {
    acsS_Id: number;
    acsS_SchmeName: string;
    acsT_ActiveFlg?: boolean;
}

export interface IClgSchemeType {
    acsT_Id: number;
    acsT_SchmeType: string;
    acsT_ActiveFlg?: boolean;
}

export interface IClgGrade {
    emgR_Id: number;
    emgR_GradeName: string;
    emgR_MarksPerFlag?: string;
    emgR_ActiveFlag?: boolean;
}

export interface IClgWizardExam {
    emE_Id: number;
    emE_ExamName: string;
    emE_ExamCode?: string;
    emE_ExamOrder?: number;
    emE_FinalExamFlag?: boolean;
    emE_ActiveFlag?: boolean;
    emG_Id?: number;
    emG_GroupName?: string;
}

export interface IClgWizardSubject {
    ismS_Id: number;
    ismS_SubjectName: string;
    ismS_SubjectCode?: string;
    ismS_OrderFlag?: number;
    ismS_ActiveFlag?: number | boolean;
}

export interface IClgSchemeExamRow {
    ecysE_Id: number;
    ecyS_Id?: number;
    amcO_Id: number;
    amB_Id: number;
    amsE_Id: number;
    acsS_Id: number;
    acsT_Id: number;
    emE_Id: number;
    emgR_Id: number;
    ecysE_AttendanceFromDate?: string;
    ecysE_AttendanceToDate?: string;
    ecysE_SubExamFlg?: boolean;
    ecysE_SubSubjectFlg?: boolean;
    ecysE_ActiveFlg?: boolean;
    emE_ExamName?: string;
    emE_ExamCode?: string;
    emgR_GradeName?: string;
    amcO_CourseName?: string;
    amB_BranchName?: string;
    amsE_SEMName?: string;
    schemetype?: string;
    subjectscheme?: string;
    [key: string]: any;
}

export interface IClgSubjectConfigItem {
    selected: boolean;
    ISMS_Id: number;
    subjectName: string;
    subjectCode: string;
    EMGR_Id: number;
    ECYSES_MaxMarks: number;
    ECYSES_MinMarks: number;
    ECYSES_MarksEntryMax: number;
    ECYSES_SubExamFlg: boolean;
    ECYSES_SubSubjectFlg: boolean;
    ECYSES_MarksGradeEntryFlg: boolean;
    ECYSES_MarksDisplayFlg: boolean;
    ECYSES_GradeDisplayFlg: boolean;
    ECYSES_AplResultFlg: boolean;
    ECYSES_SubjectOrder: number;
}

export interface IClgExamSubjectWizardSavePayload {
    ECYSE_Id: number;
    EME_Id: number;
    AMCO_Id: number;
    AMB_Id: number;
    AMSE_Id: number;
    ACSS_Id: number;
    ACST_Id: number;
    EMGR_Id: number;
    ECYSE_AttendanceFromDate: string;
    ECYSE_AttendanceToDate: string;
    ECYSE_SubExamFlg: boolean;
    ECYSE_SubSubjectFlg: boolean;
    exams_list: { EME_Id: number }[];
    exm_subjects_list: {
        ISMS_Id: number;
        EMGR_Id: number;
        ECYSES_MaxMarks: number;
        ECYSES_MinMarks: number;
        ECYSES_MarksEntryMax: number;
        ECYSES_SubExamFlg: boolean;
        ECYSES_SubSubjectFlg: boolean;
        ECYSES_MarksGradeEntryFlg: boolean;
        ECYSES_MarksDisplayFlg: boolean;
        ECYSES_GradeDisplayFlg: boolean;
        ECYSES_AplResultFlg: boolean;
        ECYSES_SubjectOrder: number;
    }[];
}

export interface IClgExamSubjectWizardInitialData {
    courseslist: IClgCourse[];
    branchlist: IClgBranch[];
    semisters: IClgSemester[];
    subjectshemalist: IClgSubjectScheme[];
    schmetypelist: IClgSchemeType[];
    gradelist: IClgGrade[];
    examlist: IClgWizardExam[];
    subjectlist: IClgWizardSubject[];
    scheme_exams: IClgSchemeExamRow[];
}
