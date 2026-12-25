export interface IBatchwiseYearOption {
    asmaY_Id: number;
    asmaY_Year: string;
    Selected?: boolean;
}

export interface IBatchwiseClassOption {
    asmcL_Id: number;
    asmcL_ClassName: string;
    Selected?: boolean;
}

export interface IBatchwiseSectionOption {
    asmS_Id: number;
    asmC_SectionName: string;
    Selected?: boolean;
}

export interface IBatchwiseSubjectOption {
    ismS_Id: number;
    ismS_SubjectName: string;
    Selected?: boolean;
}

export interface IBatchwiseBatchOption {
    asasB_Id: number;
    asasB_BatchName: string;
    Selected?: boolean;
}

export interface IBatchwiseStudent {
    amsT_Id: number;
    studentname?: string;
    amsT_FirstName?: string;
    amsT_MiddleName?: string | null;
    amsT_LastName?: string | null;
    amsT_AdmNo?: string;
    amsT_RegistrationNo?: string;
    Selected?: boolean;
    [key: string]: unknown;
}

export interface IBatchwiseMappedStudent {
    asasB_Id?: number;
    asasbS_Id?: number;
    asmaY_Id?: number;
    asmcL_Id?: number;
    asmS_Id?: number;
    amsU_Id?: number;
    amsT_Id?: number;
    amsT_FirstName?: string | null;
    amsT_MiddleName?: string | null;
    amsT_LastName?: string | null;
    fullname?: string;
    namme?: string;
    asmaY_Year?: string;
    asmcL_ClassName?: string;
    asmC_SectionName?: string;
    amsU_Name?: string;
    asasB_BatchName?: string;
    asasB_StudentStrenth?: number | string;
    [key: string]: unknown;
}

export interface IBatchwiseStudentRef {
    admno?: string;
    regno?: string;
    [key: string]: unknown;
}

export interface IBatchwiseInitialData {
    yearList?: IBatchwiseYearOption[];
    classList?: IBatchwiseClassOption[];
    sectionList?: IBatchwiseSectionOption[];
    subjectList?: IBatchwiseSubjectOption[];
    batchList?: IBatchwiseBatchOption[];
    subjectBatchList?: IBatchwiseMappedStudent[];
    batchcount?: number;
    [key: string]: unknown;
}

export interface IBatchwiseStudentListPayload {
    FormType: 'onselect' | 'filter' | 'deleterecord';
    ASMAY_Id?: number | string;
    ASMCL_Id?: number | string;
    ASMS_Id?: number | string;
    AMSU_Id?: number | string;
    ASASBS_Id?: number | string;
}

export interface IBatchwiseStudentListResponse {
    studentCount?: number;
    studentList?: IBatchwiseStudent[];
    [key: string]: unknown;
}

export interface IBatchwiseBatchQueryPayload {
    ASMAY_Id: number | string;
    ASMCL_Id: number | string;
    ASMS_Id: number | string;
    AMSU_Id: number | string;
    ASASB_Id?: number | string;
}

export interface IBatchwiseBatchNameResponse {
    countbatchlist?: number;
    batchList?: IBatchwiseBatchOption[];
    [key: string]: unknown;
}

export interface IBatchwiseBatchStdListResponse {
    countbatchlist?: number;
    batchwisestdlist?: IBatchwiseStudentRef[];
    [key: string]: unknown;
}

export interface IBatchwiseSavePayload {
    ASASB_Id?: number | string;
    ASMAY_Id: number | string;
    ASMCL_Id: number | string;
    ASMS_Id: number | string;
    AMSU_Id: number | string;
    ASASB_BatchName?: string;
    ASASB_Id1?: number | string;
    type12: '1' | '2';
    selectedstudents: IBatchwiseStudent[] | IBatchwiseMappedStudent[];
}

export interface IBatchwiseSaveResponse {
    returnVal?: boolean;
    message?: string | null;
    [key: string]: unknown;
}
