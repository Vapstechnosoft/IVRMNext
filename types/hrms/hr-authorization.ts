export interface HRAuthorizationEditDetails {
    HRPA_Id?: number;
    hrpA_Id?: number;
    HRMG_Id?: number;
    hrmG_Id?: number;
    IVRMUL_Id?: number;
    ivrmuL_Id?: number;
    HRPAON_SanctionLevelNo?: number;
    hrpaoN_SanctionLevelNo?: number;
    HRMGT_Id?: number;
    hrmgT_Id?: number;
    HRMD_Id?: number;
    hrmD_Id?: number;
    HRMDES_Id?: number;
    hrmdeS_Id?: number;
    HRLP_EmailTo?: string | null;
    hrlP_EmailTo?: string | null;
    HRLP_EmailCC?: string | null;
    hrlP_EmailCC?: string | null;
    HRPA_TypeFlag?: string;
    hrpA_TypeFlag?: string;
    HRPAON_FinalFlg?: boolean;
    hrpaoN_FinalFlg?: boolean;
    IVRMUL_UserName?: string;
    ivrmuL_UserName?: string;
    IVRMSTAUL_Id?: number;
    ivrmstauL_Id?: number;
}

export interface HRAuthorizationApprovalUser {
    ApprovalEmpName: string;
    hR_PR_NAME: string;
    hR_PR_ID: number;
    Approval_HRME_Id: number;
    ApprovalLevelNo: number;
    ApprovalFinalFlag: boolean;
}

export interface HRAuthorizationSaveRequest {
    HRPA_Id: number;
    HRPAON_Id: number;
    HRMD_Id: number;
    HRMDES_Id: number;
    HRMG_Id: number;
    HRMGT_Id: number;
    HRLP_EmailTo: string;
    HRLP_EmailCC: string;
    approvaluser_array: HRAuthorizationApprovalUser[];
}

export interface HRAuthorizationDeleteRequest {
    hrpA_Id: number;
    hrpaoN_Id: number;
}
