'use server';

import { api } from '@/lib/apiService';
import type {
    IFeeAcademicYearDropdownList,
    IFeeAuditReport,
    IFeeBusRouteDropdownList,
    IFeeClassDropdownList,
    IFeeCustomGroupDropdownList,
    IFeeGroupDropdownList,
    IFeeSectionDropdownList,
    IFeeTermDropdownList
} from '@/types/fees/reports/reports';

export async function getAcademicYeardropdown() {
    const url = '/FeesCommon/academic-year-list';
    return await api.get<IFeeAcademicYearDropdownList[]>('fees', url);
}

export async function getFeesGroupDropDown() {
    const url = '/FeesCommon/fee-group-details';
    return await api.get<IFeeGroupDropdownList[]>('fees', url);
}

export async function getFeesTermDropDown() {
    const url = '/FeesCommon/fee-term-details';
    return await api.get<IFeeTermDropdownList[]>('fees', url);
}

export async function FeesTermDropDownForReports() {
    const url = '/FeeMasterTerms/fee_term_Dropdown';
    return await api.get<IFeeTermDropdownList[]>('fees', url);
}

export async function getFeesBusRoutesDropDown() {
    const url = '/FeesCommon/fee-bus-route';
    return await api.get<IFeeBusRouteDropdownList[]>('fees', url);
}

export async function getFeesCustomGroupDropDown() {
    const url = '/FeesCommon/fee-Custom-setting';
    return await api.get<IFeeCustomGroupDropdownList[]>('fees', url);
}

export async function getFeesDefaulterReportClassList() {
    const url = '/FeesCommon/class-details';
    return await api.get<IFeeClassDropdownList[]>('fees', url);
}

export async function getFeesDefaulterReportSectionList() {
    const url = '/FeesCommon/section-details';
    return await api.get<IFeeSectionDropdownList[]>('fees', url);
}

export async function getFeesSectionListByClassId(asmaY_Id: number, asmcl_Id: number) {
    const url = `/FeesCommon/section-dropdown-by-class?asmay_Id=${asmaY_Id}&asmcl_Id=${asmcl_Id}`;

    console.info('getFeesSectionListByClassId url:', url);
    return await api.get<IFeeSectionDropdownList[]>('fees', url);
}

export async function feedefaluerreportdata(asmaY_Id: number, asmcl_Id: number) {
    const url = `/FeesCommon/section-dropdown-by-class?asmay_Id=${asmaY_Id}&asmcl_Id=${asmcl_Id}`;
    return await api.get<IFeeAuditReport[]>('fees', url);
}

export async function getfeedefaluerreport(payload: any) {
    const url = '/FeeDefaulterReportFacade/fee-defaulter-report';
    console.info('getfeedefaluerreport url:', url);
    return await api.post<any[]>('fees', url, payload);
}

export interface FeeDefaulterReportStthomasRequestDTO {
    ASMAY_Id: number;
    fillclasflg?: number | null;
    fillseccls?: number | null;
    FMT_Ids: number[];
    typeofrpt?: string | null;
    Amst_Id: number;
}

export async function getFeeDefaulterReportStthomas(payload: FeeDefaulterReportStthomasRequestDTO) {
    const url = '/FeeDefaulterReportStthomas/getreport';
    console.info('getFeeDefaulterReportStthomas url:', url);
    return await api.post<any>('fees', url, payload);
}

export async function mastersettinglist() {
    const url = '/FeesCommon/master-setting-list';
    return await api.get<any[]>('fees', url);
}

export async function getMonthlyFeeCollectionReport(payload: any) {
    const url = '/MonthlyCollectionReportFacade/getreport';
    console.info('MonthlyCollectionReportFacade url:', url);
    return await api.post<any[]>('fees', url, payload);
}

export interface FeeDefaulterEmailStudentDTO {
    Amst_Id: number;
    AMST_emailId: string;
    totalbalance: string;
}

export interface TriggerFeeDefaulterEmailRequestDTO {
    ASMAY_Id: number;
    TemplateName: string;
    category: boolean;
    selectedStudentListforemail: FeeDefaulterEmailStudentDTO[];
}

export async function sendFeeDefaulterEmail(payload: TriggerFeeDefaulterEmailRequestDTO) {
    const url = '/FeeDefaulterReportFacade/sendemail';
    return await api.post<any>('fees', url, payload);
}

export interface IFeeDefaulterTemplate {
    iseS_Id: number;
    mI_Id?: number;
    iseS_Template_Name: string;
    iseS_SMSMessage?: string | null;
    iseS_SMSActiveFlag?: boolean;
    iseS_MailSubject?: string | null;
    iseS_MailBody?: string | null;
    iseS_MailFooter?: string | null;
    iseS_MailActiveFlag?: boolean;
    iseS_Mail_Message?: string | null;
    iseS_MailHTMLTemplate?: string | null;
    iseS_PNMessage?: string | null;
    iseS_TemplateId?: string | null;
}

export interface IFeeDefaulterDetailsResponse {
    accountdetails?: any[];
    getfeedefaultertemplate?: IFeeDefaulterTemplate[];
}

export async function getFeeDefaulterDetails() {
    const url = '/FeeDefaulterReportFacade/getdetails';
    return await api.get<IFeeDefaulterDetailsResponse>('fees', url);
}

export interface WhatsAppStudentDTO {
    Amst_Id: number;
    AMST_MobileNo: number;
}

export interface WhatsAppRequestDTO {
    ASMAY_Id: number;
    selectedStudentListforemail: WhatsAppStudentDTO[];
}

export async function sendFeeDefaulterWhatsApp(payload: WhatsAppRequestDTO) {
    const url = '/FeeDefaulterReportFacade/whatsapp';
    return await api.post<any>('fees', url, payload);
}

export interface FeeTransactionSmsStudentDTO {
    AMCST_MobileNo: number;
    totalbalance?: string;
    paid?: string;
}

export interface SendFeeTransactionSmsRequestDTO {
    selectedStudentList: FeeTransactionSmsStudentDTO[];
}

export async function sendFeeDefaulterSms(payload: SendFeeTransactionSmsRequestDTO) {
    const url = '/FeeDefaulterReportFacade/sendsms';
    return await api.post<any>('fees', url, payload);
}
