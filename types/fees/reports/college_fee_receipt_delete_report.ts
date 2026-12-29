export interface ICollegeFeeReceiptDeleteReportRequest {
    ASMAY_Id: number;
    Fromdate: string;
    Todate: string;
}

export interface ICollegeFeeReceiptDeleteItem {
    Student_Name: string;
    AMCST_AdmNo: string;
    AMB_BranchName: string;
    ACMS_SectionName: string;
    FYP_ReceiptNo: string;
    FYP_ReceiptDate: string;
    FTCP_PaidAmount: number;
    selected?: boolean;
}

export interface ICollegeFeeReceiptDeleteReportResponse {
    reportdatelist: ICollegeFeeReceiptDeleteItem[];
}
