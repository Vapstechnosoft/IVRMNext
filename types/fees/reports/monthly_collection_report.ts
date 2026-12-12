export interface IMonthlyCollectionDetailsRequest {
    reporttype: string;
}

export interface IMonthlyCollectionStudentItem {
    amsT_Id: number;
    amsT_FirstName?: string;
    amsT_MiddleName?: string;
    amsT_LastName?: string;
    studentName?: string;
    amsT_StudentName?: string;
    amsT_AdmNo?: string;
    amsT_RegistrationNo?: string;
    [key: string]: any;
}

export interface IMonthlyCollectionCustomGroupItem {
    fmgG_Id: number;
    fmg_groupname?: string;
    fmgG_GroupName?: string;
    [key: string]: any;
}

export interface IMonthlyCollectionFeeGroupItem {
    fmG_Id: number;
    fmG_GroupName: string;
    fmgG_Id?: number;
    [key: string]: any;
}

export interface IMonthlyCollectionTermItem {
    fmT_Id: number;
    fmT_Name: string;
    [key: string]: any;
}

export interface IMonthlyCollectionDetailsResponse {
    studentlist?: IMonthlyCollectionStudentItem[];
    fillmastergroup?: IMonthlyCollectionTermItem[];
    customlist?: IMonthlyCollectionCustomGroupItem[];
    grouplist?: IMonthlyCollectionFeeGroupItem[];
    [key: string]: any;
}

export interface IMonthlyCollectionGetRegNoNameRequest {
    regornamedetails: 'admno' | 'name';
}

export interface IMonthlyCollectionGetRegNoNameResponse {
    studentlist?: IMonthlyCollectionStudentItem[];
    [key: string]: any;
}

export interface IMonthlyCollectionGetGroupsRequest {
    reporttype: string;
    FMGG_Ids: number[];
}

export interface IMonthlyCollectionGetGroupsResponse {
    grouplist?: IMonthlyCollectionFeeGroupItem[];
    [key: string]: any;
}

export interface IMonthlyCollectionReportRequest {
    Fromdate: string;
    Todate: string;
    allorindivflag: 'all' | 'indi';
    idamstid: number | string;
    flagleft: number;
    customflag: string;
    groupflag: string;
    studenttype: 'act' | 'lft';
    FMG_Ids: number[];
    FMT_Ids: number[];
    term_group: string;
    chequedate: number;
}

export interface IMonthlyCollectionReportHead {
    monthyear: string;
    [key: string]: any;
}

export interface IMonthlyCollectionReportRow {
    AdmNo?: string;
    admNo?: string;
    StudentName?: string;
    studentName?: string;
    ReceiptDetails?: string;
    receiptDetails?: string;
    Total?: number;
    total?: number;
    [key: string]: any;
}

export interface IMonthlyCollectionReportResponse {
    alldatagridreport?: IMonthlyCollectionReportRow[];
    alldatagridreportheads?: IMonthlyCollectionReportHead[];
    [key: string]: any;
}
