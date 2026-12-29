export interface IClgPreadmissionStatusFilter {
    asmaY_Id: number;
    amcO_Id: number;
    pamsT_Id: number;
    status_type: 'Appsts' | 'admsts';
}

export interface IClgPreadmissionStudent {
    pacA_Id: number;
    name: string;
    pacA_RegistrationNo: string;
    pacA_ApplStatus?: number;
    pacA_AdmStatus?: number;
    statusName?: string;
    pamsT_Id?: number;
    pacA_Statusremark?: string;
    remarkcount?: number;
    amcO_CourseName?: string;
    pacA_Sex?: string;
    fee_status?: string;
    ispaC_ApplFeeFlag?: number;
    selected?: boolean;
}

export interface IClgPreadmissionStatusUpdate {
    studentlist: IClgPreadmissionStudent[];
    Student_status: number | string;
    email?: boolean;
    sms?: boolean;
    default?: boolean;
    MailSubject?: string;
    MailHeader?: string;
    Parameter_email?: string;
    MailFooter?: string;
    smscontent?: string;
    otptype?: string;
    forgetEmailOTP?: string;
}

export interface IClgSectionAllotmentStudent {
    amsT_Id?: number;
    amcsT_Id?: number;
    acysT_Id?: number;
    AMST_Id?: number;
    amcsT_FirstName?: string;
    amcsT_MiddleName?: string;
    amcsT_LastName?: string;
    amcsT_AdmNo?: string;
    studentName?: string;
    amcO_CourseName?: string;
    amB_BranchName?: string;
    amsE_SEMName?: string;
    acmS_SectionName?: string;
    acysT_RollNo?: string | number;
    pdays?: string | number;
    Selected?: boolean;
    Selected1?: boolean;
    Selected_CS?: boolean;
    Selected1_CS?: boolean;
    Selected_PS?: boolean;
    Selected1_PS?: boolean;
    Selected_YS?: boolean;
    selectedAll1_YS?: boolean;
}

export interface IChangedCourseBranchItem {
    years?: string;
    asmaY_Year?: string;
    old_CourseName?: string;
    old_BranchName?: string;
    old_SEMName?: string;
    New_CourseName?: string;
    New_BranchName?: string;
    new_SEMName?: string;
    Student_Name?: string;
    studentName?: string;
    amcsT_AdmNo?: string;
    amcsT_FirstName?: string;
    amcsT_LastName?: string;
    amcsT_MiddleName?: string;
}

export interface ISaveCourseBranchChangePayload {
    ASMAY_Id: number;
    AMCO_Id_Old: number;
    AMB_Id_Old: number;
    ASME_Id_Old: number;
    AMCO_Id_New: number;
    AMB_Id_New: number;
    AMCST_Id: number;
    asmaY_Id?: number;
    amcO_Id_Old?: number;
    amB_Id_Old?: number;
    amsE_Id_Old?: number;
    amcO_Id_New?: number;
    amB_Id_New?: number;
    amcsT_Id?: number;
}

export interface IAttenLoginUserYear {
    asmaY_Id: number;
    asmaY_Year: string;
    Selected?: boolean;
    selected?: boolean;
}

export interface IAttenLoginUserStaff {
    hrmE_Id: number;
    hrmE_EmployeeFirstName: string;
    Selected?: boolean;
    selected?: boolean;
}

export interface IAttenLoginUserCourse {
    amcO_Id: number;
    amcO_CourseName: string;
}

export interface IAttenLoginUserBranch {
    amB_Id: number;
    amB_BranchName: string;
}

export interface IAttenLoginUserSemester {
    amsE_Id: number;
    amsE_SEMName: string;
}

export interface IAttenLoginUserSection {
    acmS_Id: number;
    acmS_SectionName: string;
}

export interface IAttenLoginUserSubject {
    ismS_Id: number;
    ismS_SubjectName: string;
}

export interface IAttenLoginUserMappedSubject {
    ismS_Id?: number;
    ismS_SubjectName: string;
    acalD_ActiveFlag: boolean;
    [key: string]: unknown;
}

export interface IAttenLoginUserSavedRecord {
    acalU_Id: number;
    asmaY_Id: number;
    asmaY_Year: string;
    hrmE_Id: number;
    hrmE_EmployeeFirstName: string;
    amcO_Id: number;
    amcO_CourseName: string;
    amB_Id: number;
    amB_BranchName: string;
    amsE_Id: number;
    amsE_SEMName: string;
    acmS_Id: number;
    acmS_SectionName: string;
    ismS_SubjectName?: string;
    [key: string]: unknown;
}

export interface IAttenLoginUserTempSubject {
    ISMS_Id: number;
    ISMS_SubjectName: string;
}

export interface IAttenLoginUserTempRow {
    ASMAY_Id: number;
    ASMAY_Year: string;
    HRME_Id: number;
    HRME_EmployeeFirstName: string;
    AMCO_Id: number;
    AMCO_CourseName: string;
    AMB_Id: number;
    AMB_BranchName: string;
    AMSE_Id: number;
    AMSE_SEMName: string;
    ACMS_Id: number;
    ACMS_SectionName: string;
    subjects: IAttenLoginUserTempSubject[];
}

export interface IAttenLoginUserSavePayload {
    ASMAY_Id: number;
    HRME_Id: number;
    Details: {
        AMCO_Id: number;
        AMB_Id: number;
        AMSE_Id: number;
        ACMS_Id: number;
        ISMS_Ids: number[];
    }[];
}

export interface IAttenSubjectMaxPeriodYear {
    asmaY_Id: number;
    asmaY_Year: string;
    Selected?: boolean;
    selected?: boolean;
}

export interface IAttenSubjectMaxPeriodCourse {
    amcO_Id: number;
    amcO_CourseName: string;
}

export interface IAttenSubjectMaxPeriodBranch {
    amB_Id: number;
    amB_BranchName: string;
}

export interface IAttenSubjectMaxPeriodSemester {
    amsE_Id: number;
    amsE_SEMName: string;
}

export interface IAttenSubjectMaxPeriodSection {
    acmS_Id: number;
    acmS_SectionName: string;
    Selected?: boolean;
    selected?: boolean;
}

export interface IAttenSubjectMaxPeriodSubject {
    ismS_Id: number;
    ismS_SubjectName: string;
    amsT_Id?: number;
    selected: boolean;
    ACASMP_MaxPeriod: string;
}

export interface IAttenSubjectMaxPeriodSavedSubject {
    ismS_Id: number;
    acasmP_MaxPeriod?: number | string | null;
    [key: string]: unknown;
}

export interface IAttenSubjectMaxPeriodRecord {
    acasmP_Id?: number;
    asmaY_Id: number;
    asmaY_Year: string;
    amcO_Id: number;
    amcO_CourseName: string;
    amB_Id: number;
    amB_BranchName: string;
    amsE_Id: number;
    amsE_SEMName: string;
    acmS_Id: number;
    acmS_SectionName: string;
    [key: string]: unknown;
}

export interface IAttenSubjectMaxPeriodModalItem {
    acasmP_Id?: number;
    asmaY_Year: string;
    amcO_CourseName: string;
    amB_BranchName: string;
    amsE_SEMName: string;
    acmS_SectionName: string;
    ismS_SubjectName: string;
    acasmP_MaxPeriod: number | string;
    acasmP_ActiveFlag: boolean;
    [key: string]: unknown;
}

export interface IAttenSubjectMaxPeriodSavePayload {
    ASMAY_Id: number;
    AMCO_Id: number;
    AMB_Id: number;
    AMSE_Id: number;
    ACMS_Id: number;
    sub_data: {
        ISMS_Id: number;
        ACASMP_MaxPeriod: string | number;
    }[];
}
export interface IClgSeatDistributionYear {
    asmaY_Id: number;
    asmaY_Year: string;
    Selected?: boolean;
}

export interface IClgSeatDistributionCourse {
    amcO_Id: number;
    amcO_CourseName: string;
    Selected?: boolean;
}

export interface IClgSeatDistributionBranch {
    amB_Id: number;
    amB_BranchName: string;
    Selected?: boolean;
}

export interface IClgSeatDistributionBranchDetail {
    amB_Id: number;
    amB_AidedUnAided: string;
    amB_StudentCapacity: number;
    Selected?: boolean | number;
}

export interface IClgSeatDistributionSemester {
    amsE_Id: number;
    amsE_SEMName: string;
    checkedsub?: boolean;
}

export interface IClgSeatCategoryItem {
    acscD_Id?: number;
    acQ_Id: number;
    acQ_QuotaName: string;
    acqC_Id: number;
    acqC_CategoryName: string;
    acscD_SeatPer?: number | string;
    acscD_SeatNos?: number | string;
    acscD_Remarks?: string;
    xyz?: boolean;
}

export interface IClgSeatDistributionRecord {
    acscD_Id?: number;
    amcO_CourseName: string;
    amB_BranchName: string;
    amsE_SEMName: string;
    acQ_QuotaName: string;
    acqC_CategoryName: string;
    acscD_SeatPer: number;
    acscD_SeatNos: number;
    acscD_Remarks?: string;
}

export interface ISaveClgSeatDistributionPayload {
    ASMAY_Id: number | string;
    AMCO_Id: number | string;
    AMB_Id: number | string;
    AMSE_Sem: number[];
    seat_data: {
        acQ_Id: number;
        acqC_Id: number;
        acscD_SeatPer: number | string;
        acscD_SeatNos: number | string;
        acscD_Remarks: string;
    }[];
}


