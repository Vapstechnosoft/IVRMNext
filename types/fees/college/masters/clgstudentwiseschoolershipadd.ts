export interface IClgScholarshipAcademicYear {
    asmaY_Id: number;
    asmaY_Year: string;
    is_Active?: boolean;
}

export interface IClgScholarshipCourse {
    amcO_Id: number;
    amcO_CourseName: string;
    amcO_Order?: number;
    selectedcourse?: boolean;
}

export interface IClgScholarshipBranch {
    amB_Id: number;
    amB_BranchName: string;
    amB_Order?: number;
    selectedbranch?: boolean;
}

export interface IClgScholarshipSemester {
    amsE_Id: number;
    amsE_SEMName: string;
    amsE_SEMOrder?: number;
    selectedsem?: boolean;
}

export interface IClgScholarshipStudent {
    amcsT_Id: number;
    amcsT_FirstName: string;
    amcsT_MiddleName?: string | null;
    amcsT_LastName: string;
    amcsT_AdmNo?: string;
    amcsT_RegistrationNo?: string;
    amcO_CourseName?: string;
    amB_BranchName?: string;
    amsE_SEMName?: string;
    selectedstd?: boolean;
}

export interface IClgScholarshipHeadItem {
    fmG_Id: number;
    fmG_GroupName: string;
    fmH_Id: number;
    fmH_FeeName: string;
    ftI_Id: number;
    fmI_Name?: string;
    fti_Name?: string;
    fcmaS_Id: number;
    fcmaS_Amount: number | string;
    fmH_Order?: number;
    isSelected?: boolean;
}

export interface IClgScholarshipSaveItem {
    FMG_Id: number;
    FMH_Id: number;
    FTI_Id: number;
    FCMAS_Id: number;
    FCMAS_Amount: number;
}

export interface IClgScholarshipSavePayload {
    ASMAY_Id: number;
    AMCST_Id: number;
    savetmpdata: IClgScholarshipSaveItem[];
}

export interface IClgScholarshipRecord {
    sno?: number;
    fcmaS_Id?: number;
    fcsA_Id: number;
    amcsT_Id: number;
    amcsT_FirstName: string;
    amcsT_MiddleName?: string | null;
    amcsT_LastName: string;
    AMCST_FirstName?: string;
    AMCST_MiddleName?: string | null;
    AMCST_LastName?: string;
    amcO_CourseName?: string;
    AMCO_CourseName?: string;
    amB_BranchName?: string;
    AMB_BranchName?: string;
    amsE_SEMName?: string;
    AMSE_SEMName?: string;
    fmH_FeeName?: string;
    FMH_FeeName?: string;
    fcsA_Amount?: number;
    FCSA_Amount?: number;
    FCSA_Id?: number;
    AMCST_Id?: number;
    FCMAS_Id?: number;
    fmG_GroupName?: string;
    ftI_Name?: string;
}

export interface IDeleteScholarshipRecordPayload {
    FCSA_Id: number;
    AMCST_Id: number;
    FCMAS_Id?: number;
    ASMAY_Id?: number;
}
