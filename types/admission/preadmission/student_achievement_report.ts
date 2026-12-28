export interface IAchievementYearOption {
    asmaY_Id: number;
    asmaY_Year: string;
    Selected?: boolean;
}

export interface IAchievementClassOption {
    asmcL_Id: number;
    asmcL_ClassName: string;
    Selected?: boolean;
}

export interface IAchievementSectionOption {
    asmS_Id: number;
    asmC_SectionName: string;
    Selected?: boolean;
}

export interface IAchievementStudentOption {
    amsT_Id: number;
    name: string;
    Selected?: boolean;
}

export interface IStudentAchievementRow {
    amsT_Id?: number;
    regno?: string | null;
    admno?: string | null;
    stuFN?: string | null;
    stuMN?: string | null;
    stuLN?: string | null;
    achivement?: string | null;
    description?: string | null;
    fullname?: string;
    namme?: string;
    selected?: boolean;
    [key: string]: unknown;
}

export interface IStudentAchievementInitialData {
    allAcademicYear?: IAchievementYearOption[];
    allClass?: IAchievementClassOption[];
    allSection?: IAchievementSectionOption[];
    [key: string]: unknown;
}

export interface IStudentNamesYearPayload {
    ASMAY_Id: number;
    ASMCL_Id: number;
    asms_id: number;
    flag123?: string;
    AMST_Id?: number;
}

export interface IStudentNamesYearResponse {
    studentlist123?: IAchievementStudentOption[] | null;
    [key: string]: unknown;
}

export interface IStudentAchievementReportPayload {
    ASMAY_Id: number;
    ASMCL_Id: number;
    ASMC_Id: number;
    AMST_Id: number;
}

export interface IStudentAchievementReportResponse {
    studentlist?: IStudentAchievementRow[] | null;
    [key: string]: unknown;
}
