'use client';

import { Button } from '@/components/ui/button';
import { useFeeMasterConfiguration } from '@/hooks/fees/useTrasactions';
import { getStudentPrintDetails } from '@/server/fees/trasactions/fee_student_transaction';
import { getPrintdetails } from '@/server/fees/trasactions/feepreadmissiontrasaction';
import type { CurrentPaymentDetails, Ifeetransaction, StudentPrintDetails } from '@/types/fees/transactions/transactions';
import { useEffect, useMemo, useRef, useState } from 'react';
import Portal from './portal';

interface IInstituteDetails {
    institute_logo?: string;
}

interface ReceiptViewPageProps {
    rowData: Ifeetransaction;
    onClose: () => void;
    asmayId: number;
    asmayYear: string;
}

function getCaseInsensitiveProp(obj: Record<string, any> | null | undefined, key: string): any {
    if (!obj || typeof obj !== 'object') return undefined;
    if (key in obj) return obj[key];
    const norm = key.toLowerCase();
    for (const [k, v] of Object.entries(obj)) {
        if (k.toLowerCase() === norm) return v;
    }
    return undefined;
}

/** Return the first non-empty string found across candidate objects and property names (case-insensitive). */
function pickFirstNonEmptyString(sources: Array<Record<string, any> | null | undefined>, keys: string[]): string {
    for (const src of sources) {
        if (!src || typeof src !== 'object') continue;
        for (const key of keys) {
            const val = getCaseInsensitiveProp(src, key);
            if (typeof val === 'string' && val.trim() !== '') {
                return val.trim();
            }
        }
    }
    return '';
}

function getRowFeeAmount(item: Record<string, any>): number {
    return Number(
        item.fmA_Amount ||
            item.fma_amount ||
            item.fsS_CurrentYrCharges ||
            item.fss_currentyrcharges ||
            item.feeAmount ||
            item.totalcharges ||
            item.totalCharges ||
            0
    );
}

function getRowTotalCharges(item: Record<string, any>): number {
    return Number(
        item.totalcharges ||
            item.totalCharges ||
            item.fsS_CurrentYrCharges ||
            item.fss_currentyrcharges ||
            item.feeAmount ||
            item.fmA_Amount ||
            item.fma_amount ||
            0
    );
}

function getRowPaidAmount(item: Record<string, any>): number {
    return Number(
        item.ftP_Paid_Amt || item.ftp_paid_amt || item.paid_amount || item.paidamount || item.paidAmount || item.fyppM_TotalPaidAmount || 0
    );
}

function getRowConcessionAmount(item: Record<string, any>): number {
    return Number(
        item.ftP_Concession_Amt ||
            item.ftp_concession_amt ||
            item.concession_amount ||
            item.concessionAmount ||
            item.fsS_ConcessionAmount ||
            item.fss_concessionamount ||
            0
    );
}

function pickNonZeroOrFallback(val: any, fallback: number): any {
    if (val === undefined || val === null || val === '') return fallback;
    const num = Number(val);
    if (!Number.isNaN(num) && num === 0 && fallback > 0) return fallback;
    return val;
}

const ITEM_FIELD_SYNONYMS: Record<string, (item: Record<string, any>) => any> = {
    fmh_feename: (i) => i.fmH_FeeName || i.fmh_feename || i.feeName || i.fmh_name || i.feeHeadName || 'Fee Amount',
    feename: (i) => i.fmH_FeeName || i.fmh_feename || i.feeName || i.fmh_name || i.feeHeadName || 'Fee Amount',
    ftp_paid_amt: (i) => getRowPaidAmount(i),
    paidamount: (i) => getRowPaidAmount(i),
    paid_amount: (i) => getRowPaidAmount(i),
    totalcharges: (i) => getRowTotalCharges(i),
    fma_amount: (i) => getRowFeeAmount(i),
    feeamount: (i) =>
        i.feeAmount ||
        i.fsS_CurrentYrCharges ||
        i.fss_currentyrcharges ||
        i.fmA_Amount ||
        i.fma_amount ||
        i.totalcharges ||
        i.totalCharges ||
        0,
    rebate_amount: (i) => i.Rebate_Amount ?? i.rebate_amount ?? i.rebateAmount ?? 0,
    ftp_concession_amt: (i) => getRowConcessionAmount(i),
    concession: (i) => getRowConcessionAmount(i),
    ftp_fine_amt: (i) => i.ftP_Fine_Amt ?? i.ftp_fine_amt ?? i.fine_amount ?? i.fineAmount ?? 0,
    ftp_waived_amt: (i) => i.ftP_Waived_Amt ?? i.ftp_waived_amt ?? i.waived_amount ?? i.waivedAmount ?? 0,
    fss_tobepaid: (i) => i.fsS_ToBePaid ?? i.fss_tobepaid ?? i.to_be_paid ?? i.tobepaid ?? 0,
    fti_name: (i) => i.ftI_Name || i.fti_name || i.fmt_name || '--',
    installment: (i) => i.ftI_Name || i.fti_name || i.fmt_name || '--',
    fyp_bank_or_cash: (i) => i.fyP_Bank_Or_Cash ?? i.ivrmmoD_Flag ?? 'C',
    fyppm_totalpaidamount: (i) => i.fyppM_TotalPaidAmount ?? i.ftP_Paid_Amt ?? i.paidamount ?? 0,
    fyppm_ddchequeno: (i) => i.fyppM_DDChequeNo ?? i.fyP_DD_Cheque_No ?? '--',
    fyppm_ddchequedate: (i) => i.fyppM_DDChequeDate ?? i.fyP_DD_Cheque_Date ?? '',
    fyp_date: (i) => i.fyP_Date ?? ''
};

function lookupScopeValue(scope: Record<string, any>, rawPath: string): any {
    const path = rawPath.trim();
    if (!path) return undefined;

    if (path.includes('.')) {
        const parts = path.split('.');
        let current: any = getCaseInsensitiveProp(scope, parts[0]);
        for (let idx = 1; idx < parts.length; idx += 1) {
            if (current === null || current === undefined) return undefined;
            const nextVal = getCaseInsensitiveProp(current, parts[idx]);
            const synonymFn = idx === 1 && parts.length === 2 ? ITEM_FIELD_SYNONYMS[parts[1].toLowerCase()] : undefined;
            if (nextVal !== undefined && nextVal !== null && nextVal !== '' && !(nextVal === 0 && synonymFn)) {
                current = nextVal;
            } else if (synonymFn) {
                current = synonymFn(current);
            } else if (nextVal !== undefined) {
                current = nextVal;
            } else {
                return undefined;
            }
        }
        return current;
    }

    const direct = getCaseInsensitiveProp(scope, path);
    if (direct !== undefined) return direct;

    const norm = path.toLowerCase();
    switch (norm) {
        case 'receiptno':
        case 'receipt_no':
        case 'fyp_receipt_no':
            return scope.receiptno;
        case 'paid_date':
        case 'fyp_date':
            return scope.Paid_Date ?? scope.FYP_Date;
        case 'amst_admno':
        case 'admno':
        case 'regno':
            return scope.AMST_AdmNo;
        case 'asmay_year':
            return scope.asmaY_Year;
        case 'amst_firstname':
        case 'studentname':
        case 'name':
            return scope.AMST_FirstName;
        case 'asmcl_classname':
        case 'classname':
        case 'class':
            return scope.ASMCL_ClassName;
        case 'asmc_sectionname':
        case 'sectionname':
        case 'section':
            return scope.ASMC_SectionName;
        case 'amst_fathername':
        case 'fathername':
        case 'father_name':
        case 'father':
            return scope.father_name ?? scope.AMST_FatherName;
        case 'amst_mothername':
        case 'mothername':
        case 'mother_name':
        case 'mother':
            return scope.mother_name ?? scope.AMST_MotherName;
        case 'amst_dob':
        case 'studentdob':
        case 'dob':
            return scope.amsT_DOB ?? scope.AMST_DOB ?? scope.studentdob;
        case 'amst_mobile':
        case 'amst_mobileno':
        case 'mobile':
        case 'mobileno':
            return scope.amst_mobile ?? scope.amsT_MobileNo;
        case 'balamnt':
            return scope.balamnt ?? scope.due_amount;
        case 'imgname':
        case 'logo':
        case 'institute_logo':
            return scope.imgname;
        case 'words':
        case 'amountinwords':
            return scope.words;
        case 'atota':
        case 'totalamount':
        case 'paidamount':
            return scope.atotA;
        case 'due_amount':
        case 'dueamount':
        case 'pendingamount':
            return scope.due_amount;
        case 'paymentmode':
        case 'modeofpayment':
            return scope.paymentmode;
        default:
            return undefined;
    }
}

function parseValueLiteral(token: string, scope: Record<string, any>): any {
    const trimmed = token.trim();
    if (trimmed === 'null') return null;
    if (trimmed === 'undefined') return undefined;
    if (trimmed === 'true') return true;
    if (trimmed === 'false') return false;
    if ((trimmed.startsWith("'") && trimmed.endsWith("'")) || (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
        return trimmed.slice(1, -1);
    }
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
    return lookupScopeValue(scope, trimmed);
}

function looseAngularEqual(left: any, right: any): boolean {
    if (left === right) return true;
    if ((left === null || left === undefined) && (right === null || right === undefined)) return true;
    if (left === null || left === undefined || right === null || right === undefined) return false;
    if (typeof left === 'number' && right === '') return false;
    if (left === '' && typeof right === 'number') return false;
    if ((typeof left === 'number' || typeof right === 'number') && String(left).trim() !== '' && String(right).trim() !== '') {
        const lNum = Number(left);
        const rNum = Number(right);
        if (!Number.isNaN(lNum) && !Number.isNaN(rNum)) return lNum === rNum;
    }
    return String(left) === String(right);
}

function evaluateNgAtom(expr: string, scope: Record<string, any>): boolean {
    let trimmed = expr.trim();
    while (trimmed.startsWith('(') && trimmed.endsWith(')')) {
        trimmed = trimmed.slice(1, -1).trim();
    }
    if (!trimmed) return false;
    if (trimmed.startsWith('!')) {
        return !evaluateNgAtom(trimmed.slice(1), scope);
    }

    const opMatch = trimmed.match(/^(.*?)\s*(===|!==|==|!=|>=|<=|>|<)\s*(.*?)$/);
    if (opMatch) {
        const left = parseValueLiteral(opMatch[1], scope);
        const op = opMatch[2];
        const right = parseValueLiteral(opMatch[3], scope);
        switch (op) {
            case '===':
                return left === right;
            case '!==':
                return left !== right;
            case '==':
                return looseAngularEqual(left, right);
            case '!=':
                return !looseAngularEqual(left, right);
            case '>':
                return Number(left ?? 0) > Number(right ?? 0);
            case '<':
                return Number(left ?? 0) < Number(right ?? 0);
            case '>=':
                return Number(left ?? 0) >= Number(right ?? 0);
            case '<=':
                return Number(left ?? 0) <= Number(right ?? 0);
            default:
                return false;
        }
    }

    const val = parseValueLiteral(trimmed, scope);
    return Boolean(val);
}

function evaluateNgCondition(expr: string, scope: Record<string, any>): boolean {
    if (!expr || !expr.trim()) return true;
    const orParts = expr.split('||');
    return orParts.some((orPart) => {
        const andParts = orPart.split('&&');
        return andParts.every((andPart) => evaluateNgAtom(andPart, scope));
    });
}

function formatAngularDate(value: any, formatPattern?: string): string {
    if (!value && value !== 0) return '';
    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) return '';
        const dd = String(value.getDate()).padStart(2, '0');
        const mm = String(value.getMonth() + 1).padStart(2, '0');
        const yyyy = String(value.getFullYear());
        const pattern = formatPattern || 'dd-MM-yyyy';
        return pattern.replace('yyyy', yyyy).replace('yy', yyyy.slice(-2)).replace('MM', mm).replace('dd', dd);
    }

    const str = String(value).trim();
    if (!str) return '';
    let parsed: Date | null = null;
    const ddmmyyyy = str.match(/^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/);
    if (ddmmyyyy) {
        parsed = new Date(Number(ddmmyyyy[3]), Number(ddmmyyyy[2]) - 1, Number(ddmmyyyy[1]));
    } else {
        const candidate = new Date(str);
        if (!Number.isNaN(candidate.getTime())) parsed = candidate;
    }

    if (!parsed || Number.isNaN(parsed.getTime())) return str;
    const dd = String(parsed.getDate()).padStart(2, '0');
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const yyyy = String(parsed.getFullYear());
    const pattern = formatPattern || 'dd-MM-yyyy';
    return pattern.replace('yyyy', yyyy).replace('yy', yyyy.slice(-2)).replace('MM', mm).replace('dd', dd);
}

function interpolateTemplateString(input: string, scope: Record<string, any>): string {
    if (!input || !input.includes('{{')) return input;
    return input.replace(/\{\{([\s\S]*?)\}\}/g, (_match, rawExpr: string) => {
        const expr = rawExpr.trim();
        if (expr === '$index+1' || expr === '$index + 1') {
            return String((Number(scope.$index) || 0) + 1);
        }
        if (expr === '$index') {
            return String(Number(scope.$index) || 0);
        }

        const dateMatch = expr.match(/^([a-zA-Z0-9_.]+)\s*\|\s*date(?:\s*:\s*['"]([^'"]*)['"])?$/i);
        if (dateMatch) {
            const key = dateMatch[1].trim();
            const rawVal = key.toLowerCase() === 'to_day' ? new Date() : lookupScopeValue(scope, key);
            return formatAngularDate(rawVal, dateMatch[2]);
        }

        const pipeParts = expr.split('|');
        const varExpr = pipeParts[0].trim();
        const val = lookupScopeValue(scope, varExpr);
        return val !== null && val !== undefined ? String(val) : '';
    });
}

function interpolateElementTree(node: Element, scope: Record<string, any>): void {
    const walker = node.ownerDocument.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    let current = walker.nextNode();
    while (current) {
        textNodes.push(current as Text);
        current = walker.nextNode();
    }
    for (const textNode of textNodes) {
        if (textNode.nodeValue?.includes('{{')) {
            textNode.nodeValue = interpolateTemplateString(textNode.nodeValue, scope);
        }
    }

    const elements = [node, ...Array.from(node.querySelectorAll('*'))];
    for (const el of elements) {
        for (const attr of Array.from(el.attributes)) {
            if (attr.value.includes('{{')) {
                attr.value = interpolateTemplateString(attr.value, scope);
            }
        }
    }
}

function stripAngularAttributes(root: Element): void {
    const elements = [root, ...Array.from(root.querySelectorAll('*'))];
    for (const el of elements) {
        for (const attr of Array.from(el.attributes)) {
            if (attr.name.toLowerCase().startsWith('ng-') || attr.name.toLowerCase() === 'current-page') {
                el.removeAttribute(attr.name);
            }
        }
    }
}

function processDomDirectives(container: Element, scope: Record<string, any>): void {
    let repeatEl = container.querySelector('[ng-repeat]');
    while (repeatEl) {
        const repeatExpr = repeatEl.getAttribute('ng-repeat') || '';
        const match = repeatExpr.match(/^\s*(?:\(\s*\w+\s*,\s*)?(\w+)\s*\)?\s+in\s+([a-zA-Z0-9_.]+)/i);
        if (!match) {
            repeatEl.removeAttribute('ng-repeat');
            repeatEl = container.querySelector('[ng-repeat]');
            continue;
        }

        const itemVar = match[1];
        const listKey = match[2];
        const list = lookupScopeValue(scope, listKey);

        if (Array.isArray(list) && list.length > 0 && repeatEl.parentNode) {
            const parent = repeatEl.parentNode;
            for (let idx = 0; idx < list.length; idx += 1) {
                const clone = repeatEl.cloneNode(true) as Element;
                clone.removeAttribute('ng-repeat');
                const rowScope = { ...scope, [itemVar]: list[idx], $index: idx };
                processDomDirectives(clone, rowScope);
                interpolateElementTree(clone, rowScope);
                stripAngularAttributes(clone);
                parent.insertBefore(clone, repeatEl);
            }
        }

        repeatEl.remove();
        repeatEl = container.querySelector('[ng-repeat]');
    }

    const applyConditional = (attrName: 'ng-if' | 'ng-show' | 'ng-hide', removeWhenTrue: boolean) => {
        let el = container.querySelector(`[${attrName}]`);
        while (el) {
            const expr = el.getAttribute(attrName) || '';
            const passed = evaluateNgCondition(expr, scope);
            if ((removeWhenTrue && passed) || (!removeWhenTrue && !passed)) {
                el.remove();
            } else {
                el.removeAttribute(attrName);
            }
            el = container.querySelector(`[${attrName}]`);
        }
    };

    applyConditional('ng-if', false);
    applyConditional('ng-show', false);
    applyConditional('ng-hide', true);
}

/**
 * Compile AngularJS-style backend fee receipt HTML using a real DOM parser so HTML comments,
 * nested tables, ng-repeat loops, ng-if/ng-show/ng-hide, and filters render safely across all templates.
 */
function compileReceiptTemplate(template: string, scope: Record<string, any>): string {
    if (!template || typeof template !== 'string' || template.trim() === '') return '';
    // Strip HTML comments first so commented-out ng-repeat lines never break table markup.
    const withoutComments = template.replace(/<!--[\s\S]*?-->/g, '');

    if (typeof window !== 'undefined' && typeof DOMParser !== 'undefined') {
        const doc = new DOMParser().parseFromString(withoutComments, 'text/html');
        if (doc?.body) {
            processDomDirectives(doc.body, scope);
            interpolateElementTree(doc.body, scope);
            stripAngularAttributes(doc.body);
            return doc.body.innerHTML;
        }
    }

    return interpolateTemplateString(withoutComments, scope).replace(/\s*ng-[a-zA-Z0-9_-]+(=["'][^"']*["'])?/gi, '');
}

/** Build an isolated Bootstrap 3 HTML document shared between preview iframe and print window. */
function buildBackendReceiptDocument(compiledHtml: string, receiptNo: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Receipt - ${receiptNo}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@3.4.1/dist/css/bootstrap.min.css" />
  <style>
    @page { size: A4 landscape; margin: 6mm; }
    * { box-sizing: border-box; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      padding: 8px;
      margin: 0;
      background: #fff;
      color: #111827;
      font-size: 11px;
      line-height: 1.35;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .row { margin-left: -6px; margin-right: -6px; }
    .row:before, .row:after, .clearfix:before, .clearfix:after, .form-group:before, .form-group:after {
      content: " ";
      display: table;
    }
    .row:after, .clearfix:after, .form-group:after { clear: both; }
    [class*="col-"] { position: relative; min-height: 1px; padding-left: 6px; padding-right: 6px; float: left; }
    .col-sm-1, .col-xs-1 { width: 8.33333333%; }
    .col-sm-2, .col-xs-2 { width: 16.66666667%; }
    .col-sm-3, .col-xs-3 { width: 25%; }
    .col-sm-4, .col-xs-4 { width: 33.33333333%; }
    .col-sm-5, .col-xs-5 { width: 41.66666667%; }
    .col-sm-6, .col-xs-6 { width: 50%; }
    .col-sm-7, .col-xs-7 { width: 58.33333333%; }
    .col-sm-8, .col-xs-8 { width: 66.66666667%; }
    .col-sm-9, .col-xs-9 { width: 75%; }
    .col-sm-10, .col-xs-10 { width: 83.33333333%; }
    .col-sm-11, .col-xs-11 { width: 91.66666667%; }
    .col-sm-12, .col-xs-12 { width: 100%; }
    .col-sm-offset-8 { margin-left: 66.66666667%; }
    .col-sm-offset-6 { margin-left: 50%; }
    .col-sm-offset-4 { margin-left: 33.33333333%; }
    .modal-footer, .btn, [data-dismiss="modal"] { display: none !important; }
    .modal-dialog, .modal-content, .modal-body {
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
      border: none !important;
      box-shadow: none !important;
      background: transparent !important;
    }
    .printmodal {
      border: 1px solid #e5e7eb;
      border-radius: 4px;
      padding: 10px;
      background: #fff;
    }
    .printmodal img, .baldwin img {
      max-width: 100%;
      max-height: 120px;
      width: auto;
      height: auto;
      margin: 0 auto 8px auto;
      display: block;
      object-fit: contain;
    }
    .printmodal h5 {
      color: #0056b3;
      margin: 6px 0;
      font-weight: 700;
      font-size: 13px;
    }
    .printmodal h4, .printmodal h6 {
      margin: 6px 0;
      font-weight: 700;
      font-size: 13px;
    }
    .printmodal hr {
      margin: 6px 0;
      border: 0;
      border-top: 1px solid #d1d5db;
    }
    .printmodal .form-group {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      margin-bottom: 4px;
    }
    .printmodal .form-group > [class*="col-"] {
      float: none;
      padding-left: 4px;
      padding-right: 4px;
    }
    .printmodal label.control-label {
      font-size: 11px;
      font-weight: 500;
      margin-bottom: 0;
      padding-top: 1px;
      text-align: left !important;
      display: block;
      word-break: break-word;
    }
    .printmodal table {
      width: 100% !important;
      border-collapse: collapse;
      margin-bottom: 6px;
      font-size: 10.5px;
    }
    .printmodal table.table-bordered th,
    .printmodal table.table-bordered td,
    .printmodal #modaltblr th,
    .printmodal #modaltblr td {
      border: 1px solid #d1d5db !important;
      padding: 4px 5px !important;
      vertical-align: middle !important;
    }
    .printmodal table thead th,
    .printmodal #modaltblr thead th {
      background-color: #0056b3 !important;
      color: #ffffff !important;
      border-color: #004a99 !important;
      font-weight: 700;
      text-align: center;
    }
    .text-center { text-align: center !important; }
    .text-right { text-align: right !important; }
    .text-left { text-align: left !important; }
    @media print {
      body { padding: 0; }
      .print\\:hidden, .modal-footer { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="printmodal-wrapper">${compiledHtml}</div>
</body>
</html>`;
}

export default function ReceiptViewPage({ rowData, onClose, asmayId, asmayYear }: ReceiptViewPageProps) {
    const receiptRef = useRef<HTMLDivElement>(null);
    const [institute, setInstitute] = useState<IInstituteDetails>({});
    const [loading, setLoading] = useState(true);
    const [dueAmount, setDueAmount] = useState(0);
    const [studentDetails, setStudentDetails] = useState<StudentPrintDetails[]>([]);
    const [currentPaymentDetails, setCurrentPaymentDetails] = useState<CurrentPaymentDetails[]>([]);
    const [copyTitles, setCopyTitles] = useState<string[]>(['INSTITUTION COPY', 'STUDENT COPY']);
    const [studentMeta, setStudentMeta] = useState<any>({});
    const [rawPrintResponse, setRawPrintResponse] = useState<any>({});
    const [rawBackendTemplate, setRawBackendTemplate] = useState<string | null>(null);
    const [iframeHeight, setIframeHeight] = useState<number>(650);
    const { data: masterConfiguration } = useFeeMasterConfiguration();

    useEffect(() => {
        const targetFypId = Number(rowData.fyP_Id || (rowData as any).fP_Id || 0);

        const fetchStudentPrintDetails = async () => {
            if (!targetFypId) {
                console.warn('ReceiptViewPage: fyP_Id is 0 or missing, cannot fetch print details');
                setLoading(false);
                return;
            }
            try {
                const response = await getStudentPrintDetails({
                    amst_Id: rowData.amst_Id,
                    fyP_Id: targetFypId,
                    asmaY_Id: asmayId,
                    minstall: '0'
                });

                // Normalize response: parse JSON string if needed
                let res: any = response;
                if (typeof response === 'string') {
                    const trimmed = (response as unknown as string).trim();
                    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
                        try {
                            res = JSON.parse(trimmed);
                        } catch {
                            res = response;
                        }
                    }
                }

                const pickNonEmptyArray = (...candidates: any[]): any[] => {
                    for (const candidate of candidates) {
                        if (Array.isArray(candidate) && candidate.length > 0) {
                            return candidate;
                        }
                    }
                    return [];
                };

                const printtermDTOs = res?.printtermDTOs || res?.data?.printtermDTOs || {};
                const printinstallmentDTOs = res?.printinstallmentDTOs || res?.data?.printinstallmentDTOs || {};
                const printcommonDTOs = res?.printcommonDTOs || res?.data?.printcommonDTOs || {};
                const rawFillStudentDetails =
                    res?.fillstudentviewdetails || res?.data?.fillstudentviewdetails || printcommonDTOs?.fillstudentviewdetails;
                const fillStudentHasFeeRows =
                    Array.isArray(rawFillStudentDetails) &&
                    rawFillStudentDetails.some(
                        (item: any) =>
                            item &&
                            (item.fmH_FeeName ||
                                item.fmh_feename ||
                                item.totalcharges !== undefined ||
                                item.fsS_CurrentYrCharges !== undefined ||
                                item.fss_currentyrcharges !== undefined)
                    );

                const termAndHeadDetails = pickNonEmptyArray(
                    printtermDTOs?.termand_head_fee_receipt_details,
                    res?.termand_head_fee_receipt_details,
                    res?.data?.termand_head_fee_receipt_details,
                    printinstallmentDTOs?.termand_head_fee_receipt_details,
                    printcommonDTOs?.termand_head_fee_receipt_details
                );

                const rawSelectedDetails = pickNonEmptyArray(
                    res?.showdetailsreceipt,
                    res?.data?.showdetailsreceipt,
                    res?.receiptformatheads,
                    res?.data?.receiptformatheads,
                    printtermDTOs?.receiptformatheads,
                    res?.receiptformathead,
                    res?.data?.receiptformathead,
                    res?.mergeFeeInstallments,
                    res?.data?.mergeFeeInstallments,
                    printtermDTOs?.mergeFeeInstallments,
                    printinstallmentDTOs?.mergeFeeInstallments,
                    printcommonDTOs?.mergeFeeInstallments,
                    printinstallmentDTOs?.srkvsdetails,
                    printinstallmentDTOs?.feeHeadTransactionDTOs,
                    printinstallmentDTOs?.installment_transaction_details,
                    res?.srkvsdetails,
                    res?.data?.srkvsdetails,
                    printtermDTOs?.fee_termwise_fee_receipt_details,
                    res?.data?.fee_termwise_fee_receipt_details,
                    res?.fee_termwise_fee_receipt_details,
                    termAndHeadDetails,
                    printtermDTOs?.termname_fee_receipt_details,
                    printtermDTOs?.student_fee_transaction_details,
                    printtermDTOs?.getfeeheaddetails,
                    fillStudentHasFeeRows ? rawFillStudentDetails : []
                );

                const sDetails = JSON.parse(JSON.stringify(rawSelectedDetails));

                // If another receipt list was picked without fee/charge amounts while termand_head_fee_receipt_details has them, enrich matching rows.
                if (sDetails.length > 0 && termAndHeadDetails.length > 0 && sDetails.every((item: any) => getRowFeeAmount(item) === 0)) {
                    sDetails.forEach((item: any, idx: number) => {
                        const match =
                            termAndHeadDetails.length === sDetails.length
                                ? termAndHeadDetails[idx]
                                : termAndHeadDetails.find(
                                      (t: any) =>
                                          (item.fmt_id !== undefined && t.fmt_id === item.fmt_id) ||
                                          (item.fmt_name && t.fmt_name === item.fmt_name) ||
                                          (item.ftI_Name && t.fmt_name === item.ftI_Name)
                                  );
                        if (match) {
                            if (item.fss_currentyrcharges === undefined && match.fss_currentyrcharges !== undefined) {
                                item.fss_currentyrcharges = match.fss_currentyrcharges;
                            }
                            if (item.fsS_CurrentYrCharges === undefined && match.fsS_CurrentYrCharges !== undefined) {
                                item.fsS_CurrentYrCharges = match.fsS_CurrentYrCharges;
                            }
                            if (item.fss_concessionamount === undefined && match.fss_concessionamount !== undefined) {
                                item.fss_concessionamount = match.fss_concessionamount;
                            }
                            if (item.paidamount === undefined && match.paidamount !== undefined) {
                                item.paidamount = match.paidamount;
                            }
                            if (!item.fmt_name && match.fmt_name) {
                                item.fmt_name = match.fmt_name;
                            }
                        }
                    });
                }
                const pDetails = JSON.parse(
                    JSON.stringify(
                        pickNonEmptyArray(
                            res?.paymenrgrid,
                            res?.data?.paymenrgrid,
                            res?.currpaymentdetails,
                            res?.data?.currpaymentdetails,
                            printtermDTOs?.currpaymentdetails,
                            printcommonDTOs?.currpaymentdetails,
                            printinstallmentDTOs?.paymentTransactions
                        )
                    )
                );
                const dAmount = Number(
                    printtermDTOs?.pendingamount ||
                        res?.pendingamount ||
                        res?.data?.pendingamount ||
                        printinstallmentDTOs?.pendingamount ||
                        res?.dueamount ||
                        res?.data?.dueamount ||
                        printtermDTOs?.dueamount ||
                        printinstallmentDTOs?.dueamount ||
                        printcommonDTOs?.dueamount ||
                        0
                );

                const sInfoCandidates = [
                    res?.fillstudentviewdetails?.[0],
                    res?.data?.fillstudentviewdetails?.[0],
                    printcommonDTOs?.fillstudentviewdetails?.[0],
                    printtermDTOs?.fillstudentviewdetails?.[0],
                    printinstallmentDTOs?.fillstudentviewdetails?.[0],
                    res?.mergeFeeInstallments?.[0],
                    res?.data?.mergeFeeInstallments?.[0],
                    printtermDTOs?.mergeFeeInstallments?.[0],
                    printinstallmentDTOs?.mergeFeeInstallments?.[0],
                    printcommonDTOs?.mergeFeeInstallments?.[0],
                    printinstallmentDTOs?.srkvsdetails?.[0],
                    printinstallmentDTOs?.feeHeadTransactionDTOs?.[0],
                    printinstallmentDTOs?.installment_transaction_details?.[0],
                    res?.srkvsdetails?.[0],
                    res?.data?.srkvsdetails?.[0],
                    printtermDTOs?.receiptformatheads?.[0],
                    res?.receiptformatheads?.[0],
                    res?.data?.receiptformatheads?.[0],
                    printtermDTOs?.student_fee_transaction_details?.[0],
                    printtermDTOs?.fee_termwise_fee_receipt_details?.[0],
                    printtermDTOs?.termand_head_fee_receipt_details?.[0],
                    res?.termand_head_fee_receipt_details?.[0],
                    res?.data?.termand_head_fee_receipt_details?.[0]
                ].filter((item): item is Record<string, any> => Boolean(item && typeof item === 'object'));

                const sInfo: Record<string, any> = {};
                for (const candidate of sInfoCandidates) {
                    for (const [k, v] of Object.entries(candidate)) {
                        if (v === undefined || v === null) continue;
                        if (typeof v === 'string' && v.trim() === '') continue;
                        if (sInfo[k] === undefined) {
                            sInfo[k] = v;
                        }
                    }
                }
                setRawPrintResponse(res || {});
                setStudentMeta(sInfo);
                setDueAmount(dAmount);
                setStudentDetails(sDetails);
                setCurrentPaymentDetails(pDetails);

                // Robust check for backend HTML template
                let templateString: string | null = null;
                if (typeof res === 'string' && res.trim().startsWith('<')) {
                    templateString = res;
                } else if (res?.htmldata && typeof res.htmldata === 'string') {
                    templateString = res.htmldata;
                } else if (res?.htmlData && typeof res.htmlData === 'string') {
                    templateString = res.htmlData;
                } else if (res?.data?.htmldata && typeof res.data.htmldata === 'string') {
                    templateString = res.data.htmldata;
                } else if (res?.data?.htmlData && typeof res.data.htmlData === 'string') {
                    templateString = res.data.htmlData;
                } else if (typeof res?.data === 'string' && res.data.trim().startsWith('<')) {
                    templateString = res.data;
                } else if (res?.template && typeof res.template === 'string') {
                    templateString = res.template;
                }

                if (templateString && templateString.trim() !== '') {
                    setRawBackendTemplate(templateString);

                    // Extract copy titles dynamically if present
                    const matches = [
                        ...templateString.matchAll(
                            /<(?:h[456]|span|b|strong|div)[^>]*>\s*([^<]*?COPY)\s*<\/(?:h[456]|span|b|strong|div)>/gi
                        )
                    ]
                        .map((m) => m[1].trim())
                        .filter((t) => t.length > 0);

                    if (matches.length > 0) {
                        setCopyTitles(matches);
                    }
                }
            } catch (err) {
                console.error('Failed to load student print details', err);
            } finally {
                setLoading(false);
            }
        };

        const fetchInstituteDetails = async () => {
            if (!targetFypId) return;
            try {
                const preadmissionorprospectus = 'Preadmission';
                const res = await getPrintdetails(targetFypId, asmayId, preadmissionorprospectus, 0);
                const response = typeof res === 'string' ? JSON.parse(res) : res;
                const logoUrl = response?.data?.institute_logo || response?.institute_logo || '';
                if (logoUrl) {
                    setInstitute({
                        institute_logo: `${logoUrl}?t=${Date.now()}`
                    });
                }

                // Fallback check if getPrintdetails provided the HTML template
                const instTemplate =
                    (typeof response === 'string' && response.trim().startsWith('<') ? response : null) ||
                    response?.htmldata ||
                    response?.data?.htmldata ||
                    response?.htmlData ||
                    response?.data?.htmlData;

                if (instTemplate && typeof instTemplate === 'string' && instTemplate.trim() !== '') {
                    setRawBackendTemplate((prev) => prev || instTemplate);
                }
            } catch (err) {
                console.error('Failed to load institute logo', err);
                setInstitute({ institute_logo: '' });
            }
        };

        fetchInstituteDetails();
        fetchStudentPrintDetails();
    }, [rowData, asmayId]);

    const receipt_no = studentMeta?.fyP_Receipt_No || rowData.fyP_Receipt_No || 'N/A';
    const transaction_date = studentMeta?.fyP_Date || rowData.fyP_Date || '';
    const student_name = studentMeta?.amsT_FirstName
        ? `${studentMeta.amsT_FirstName || ''} ${studentMeta.amsT_MiddleName || ''} ${studentMeta.amsT_LastName || ''}`.trim()
        : `${rowData?.amsT_FirstName || ''} ${rowData?.amsT_MiddleName || ''} ${rowData?.amsT_LastName || ''}`.trim() || 'N/A';
    const reg_no = studentMeta?.admno || studentMeta?.amsT_AdmNo || rowData.amsT_AdmNo || 'N/A';
    const class_name = studentMeta?.classname || rowData.classname || '';
    const section_name = studentMeta?.sectionname || (rowData as any).sectionname || (rowData as any).asmC_SectionName || '';
    const full_class = section_name ? `${class_name} - ${section_name}` : class_name;
    const academic_year = asmayYear || (rowData as any).asmaY_Year || studentMeta?.asmaY_Year || '';
    const targetFypIdForMeta = Number(rowData.fyP_Id || (rowData as any).fP_Id || 0);
    const asOnDateBalances =
        rawPrintResponse?.printtermDTOs?.fee_receipt_ason_date_balances ||
        rawPrintResponse?.data?.printtermDTOs?.fee_receipt_ason_date_balances ||
        rawPrintResponse?.fee_receipt_ason_date_balances ||
        rawPrintResponse?.data?.fee_receipt_ason_date_balances ||
        [];
    const matchingBalanceRow = Array.isArray(asOnDateBalances)
        ? (asOnDateBalances.find((item: any) => Number(item?.fyp_id || item?.fyP_Id || 0) === targetFypIdForMeta) ?? asOnDateBalances[0])
        : undefined;
    const parentNameSources = [
        studentMeta,
        rawPrintResponse?.printtermDTOs?.mergeFeeInstallments?.[0],
        rawPrintResponse?.data?.printtermDTOs?.mergeFeeInstallments?.[0],
        rawPrintResponse?.printcommonDTOs?.fillstudentviewdetails?.[0],
        rawPrintResponse?.data?.printcommonDTOs?.fillstudentviewdetails?.[0],
        rawPrintResponse?.fillstudentviewdetails?.[0],
        rawPrintResponse?.data?.fillstudentviewdetails?.[0],
        matchingBalanceRow,
        rawPrintResponse?.printtermDTOs,
        rawPrintResponse?.printinstallmentDTOs,
        rawPrintResponse?.printcommonDTOs,
        rawPrintResponse?.data,
        rawPrintResponse,
        rowData as any
    ];
    const father_name = pickFirstNonEmptyString(parentNameSources, [
        'father_name',
        'fathername',
        'amsT_FatherName',
        'amst_father_name',
        'father'
    ]);
    const mother_name = pickFirstNonEmptyString(parentNameSources, [
        'mother_name',
        'mothername',
        'amsT_MotherName',
        'amst_mother_name',
        'mother'
    ]);
    const raw_dob = pickFirstNonEmptyString(parentNameSources, ['amsT_DOB', 'AMST_DOB', 'amst_dob', 'studentdob', 'dob']);
    const student_dob = raw_dob ? formatAngularDate(raw_dob, 'dd-MM-yyyy') : '';
    const student_mobile = (() => {
        const fromStr = pickFirstNonEmptyString(parentNameSources, ['amsT_MobileNo', 'amst_mobile', 'AMST_MobileNo', 'mobileNo', 'mobile']);
        if (fromStr) return fromStr;
        for (const src of parentNameSources) {
            if (!src || typeof src !== 'object') continue;
            const val = getCaseInsensitiveProp(src, 'amsT_MobileNo') ?? getCaseInsensitiveProp(src, 'amst_mobile');
            if (val !== undefined && val !== null && String(val).trim() !== '') return String(val).trim();
        }
        return '';
    })();
    const concession_name = pickFirstNonEmptyString(parentNameSources, [
        'fmcC_ConcessionName',
        'FMCC_ConcessionName',
        'fmcc_concessionname',
        'concessionName'
    ]);

    const currentPaidAmount =
        currentPaymentDetails.reduce((sum, p) => {
            return sum + (p.fyppM_TotalPaidAmount ?? (p as any).ftP_Paid_Amt ?? 0);
        }, 0) || Number(rowData.fyP_Tot_Amount || 0);

    const rawModeCode =
        studentMeta?.fyP_Bank_Or_Cash ||
        currentPaymentDetails[0]?.fyP_Bank_Or_Cash ||
        currentPaymentDetails[0]?.ivrmmoD_ModeOfPayment ||
        currentPaymentDetails[0]?.ivrmmoD_Flag ||
        (rowData as any).modeOfPayment ||
        'C';
    const paymentMode =
        rawModeCode === 'B'
            ? 'Bank'
            : rawModeCode === 'C'
              ? 'Cash'
              : rawModeCode === 'O'
                ? 'Online'
                : rawModeCode === 'U'
                  ? 'UPI'
                  : rawModeCode || 'Cash';

    const noteText =
        rowData.mI_Id === 78 ? 'Fees Once Paid will not be Refunded.' : 'This receipt is valid subject to realisation of Cheque.';

    const formatDate = (dateString: string) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        if (Number.isNaN(date.getTime())) return dateString;
        return date.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const convertNumberToWords = (num: number | undefined | null): string => {
        if (num === undefined || num === null || Number.isNaN(num)) return 'Zero';
        const numberValue = typeof num === 'string' ? Number.parseFloat(num) : num;
        if (Number.isNaN(numberValue) || numberValue === 0) return 'Zero';
        if (numberValue < 0) return `Negative ${convertNumberToWords(Math.abs(numberValue))}`;

        const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
        const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

        const convertLessThanThousand = (n: number): string => {
            if (n === 0) return '';
            let result = '';
            let temp = n;
            if (temp >= 100) {
                result += `${ones[Math.floor(temp / 100)]} Hundred`;
                temp %= 100;
                if (temp > 0) result += ' ';
            }
            if (temp >= 20) {
                result += tens[Math.floor(temp / 10)];
                if (temp % 10 > 0) result += ` ${ones[temp % 10]}`;
            } else if (temp >= 10) {
                result += teens[temp - 10];
            } else if (temp > 0) {
                result += ones[temp];
            }
            return result;
        };

        const convertLessThanLakh = (n: number): string => {
            if (n < 1000) return convertLessThanThousand(n);
            const thousands = Math.floor(n / 1000);
            const remainder = n % 1000;
            const thousandPart = `${convertLessThanThousand(thousands)} Thousand`;
            return remainder === 0 ? thousandPart : `${thousandPart} ${convertLessThanThousand(remainder)}`;
        };

        if (numberValue < 100000) return convertLessThanLakh(numberValue);
        const lakhs = Math.floor(numberValue / 100000);
        const remainder = numberValue % 100000;
        const lakhPart = `${convertLessThanThousand(lakhs)} Lakh`;
        return remainder === 0 ? lakhPart : `${lakhPart} ${convertLessThanLakh(remainder)}`;
    };

    // Compile backend template with full dynamic scope data
    const compiledBackendHtml = useMemo(() => {
        if (!rawBackendTemplate || typeof rawBackendTemplate !== 'string' || rawBackendTemplate.trim() === '') {
            return null;
        }

        const dynamicScope: Record<string, any> = {};
        const mergeScopeSource = (src: any) => {
            if (!src || typeof src !== 'object' || Array.isArray(src)) return;
            for (const [k, v] of Object.entries(src)) {
                const lower = k.toLowerCase();
                if (lower === 'htmldata' || lower === 'template') continue;
                if (v === undefined || v === null) continue;
                if (Array.isArray(v) && v.length === 0 && Array.isArray(dynamicScope[k]) && dynamicScope[k].length > 0) {
                    continue;
                }
                dynamicScope[k] = v;
            }
        };

        const masterConfig = Array.isArray(masterConfiguration?.data) ? masterConfiguration.data[0] : masterConfiguration?.data;
        mergeScopeSource(masterConfig);
        mergeScopeSource(rawPrintResponse);
        mergeScopeSource(rawPrintResponse?.data);
        mergeScopeSource(rawPrintResponse?.printtermDTOs);
        mergeScopeSource(rawPrintResponse?.data?.printtermDTOs);
        mergeScopeSource(rawPrintResponse?.printinstallmentDTOs);
        mergeScopeSource(rawPrintResponse?.data?.printinstallmentDTOs);
        mergeScopeSource(rawPrintResponse?.printcommonDTOs);
        mergeScopeSource(rawPrintResponse?.data?.printcommonDTOs);
        mergeScopeSource(studentMeta);

        const totalChargesSum = studentDetails.reduce((sum, d: any) => sum + getRowTotalCharges(d), 0) || currentPaidAmount;
        const fmaChargesSum = studentDetails.reduce((sum, d: any) => sum + getRowFeeAmount(d), 0) || currentPaidAmount;
        const detailsPaidSum = studentDetails.reduce((sum, d: any) => sum + getRowPaidAmount(d), 0);
        const totalRebate = studentDetails.reduce(
            (sum, d: any) => sum + Number(d.Rebate_Amount ?? d.rebate_amount ?? d.rebateAmount ?? 0),
            0
        );
        const totalConcession = studentDetails.reduce((sum, d: any) => sum + getRowConcessionAmount(d), 0);
        const totalFine = studentDetails.reduce(
            (sum, d: any) => sum + Number(d.ftP_Fine_Amt ?? d.ftp_fine_amt ?? d.fine_amount ?? d.fineAmount ?? 0),
            0
        );
        const totalWaived = studentDetails.reduce(
            (sum, d: any) => sum + Number(d.ftP_Waived_Amt ?? d.ftp_waived_amt ?? d.waived_amount ?? d.waivedAmount ?? 0),
            0
        );
        const totalBalance = studentDetails.reduce(
            (sum, d: any) => sum + Number(d.fsS_ToBePaid ?? d.fss_tobepaid ?? d.to_be_paid ?? d.tobepaid ?? 0),
            0
        );

        const hasFmaOnly =
            studentDetails.length > 0 &&
            studentDetails.some(
                (d: any) =>
                    (d.fmA_Amount !== undefined || d.fsS_CurrentYrCharges !== undefined || d.fss_currentyrcharges !== undefined) &&
                    d.totalcharges === undefined
            );
        const rawFormat = getCaseInsensitiveProp(dynamicScope, 'receiptformattem') ?? (hasFmaOnly ? 0 : 1);

        const firstPayment: any = currentPaymentDetails[0] || {};
        const bankList =
            getCaseInsensitiveProp(dynamicScope, 'bankListDTOs') ||
            rawPrintResponse?.bankListDTOs ||
            rawPrintResponse?.data?.bankListDTOs ||
            rawPrintResponse?.printtermDTOs?.bankListDTOs ||
            [];
        const bankInfo: any = Array.isArray(bankList) && bankList.length > 0 ? bankList[0] : {};
        const bankName = studentMeta?.fyP_Bank_Name || firstPayment?.fyP_Bank_Name || firstPayment?.fyppM_BankName || null;
        const ddChequeNo = studentMeta?.fyP_DD_Cheque_No || firstPayment?.fyP_DD_Cheque_No || firstPayment?.fyppM_DDChequeNo || null;
        const ddChequeDate = studentMeta?.fyP_DD_Cheque_Date || firstPayment?.fyP_DD_Cheque_Date || firstPayment?.fyppM_DDChequeDate || '';
        const rawPaymentDate = studentMeta?.fyP_Date || firstPayment?.fyP_Date || transaction_date || '';

        const printTermDueAmt =
            rawPrintResponse?.printtermDTOs?.dueamount ??
            rawPrintResponse?.data?.printtermDTOs?.dueamount ??
            rawPrintResponse?.printtermDTOs?.pendingamount ??
            rawPrintResponse?.data?.printtermDTOs?.pendingamount;
        const rawBalAmnt = getCaseInsensitiveProp(dynamicScope, 'balamnt');
        const resolvedBalAmnt =
            rawBalAmnt !== undefined && rawBalAmnt !== null && Number(rawBalAmnt) !== 0 ? rawBalAmnt : (printTermDueAmt ?? dueAmount);

        const scopeData: Record<string, any> = {
            ...dynamicScope,
            Bank_Name: bankInfo?.bank_Name || getCaseInsensitiveProp(dynamicScope, 'Bank_Name') || '',
            Branch: bankInfo?.fyP_Bank_Name || getCaseInsensitiveProp(dynamicScope, 'Branch') || '',
            Acc_No: bankInfo?.bank_No || getCaseInsensitiveProp(dynamicScope, 'Acc_No') || '',
            IFSC_CODE: bankInfo?.fyP_Bank_Or_Cash || getCaseInsensitiveProp(dynamicScope, 'IFSC_CODE') || '',
            user1: firstPayment,
            receiptno: receipt_no,
            receiptNo: receipt_no,
            Paid_Date: formatDate(transaction_date),
            paidDate: formatDate(transaction_date),
            FYP_Date: rawPaymentDate,
            AMST_AdmNo: reg_no,
            admno: reg_no,
            asmaY_Year: academic_year,
            AMST_FirstName: student_name,
            studentName: student_name,
            ASMCL_ClassName: class_name,
            classname: class_name,
            ASMC_SectionName: section_name,
            sectionname: section_name,
            AMST_FatherName: father_name,
            fathername: father_name,
            father_name: father_name,
            AMST_MotherName: mother_name,
            mothername: mother_name,
            mother_name: mother_name,
            amsT_DOB: student_dob,
            AMST_DOB: student_dob,
            studentdob: student_dob,
            dob: student_dob,
            amst_mobile: student_mobile,
            amsT_MobileNo: student_mobile,
            FMCC_ConcessionName: concession_name,
            fmcC_ConcessionName: concession_name,
            concessionName: concession_name,
            imgname: institute.institute_logo || getCaseInsensitiveProp(dynamicScope, 'imgname') || '',
            institute_logo: institute.institute_logo || '',
            words: `${convertNumberToWords(currentPaidAmount || detailsPaidSum)} Rupees`,
            atotA: pickNonZeroOrFallback(getCaseInsensitiveProp(dynamicScope, 'atotA'), currentPaidAmount || detailsPaidSum),
            atotAfss: pickNonZeroOrFallback(getCaseInsensitiveProp(dynamicScope, 'atotAfss'), fmaChargesSum),
            totalPaidAmount: currentPaidAmount || detailsPaidSum,
            paidAmount: currentPaidAmount || detailsPaidSum,
            rtotA: getCaseInsensitiveProp(dynamicScope, 'rtota') ?? totalRebate,
            ctotA: pickNonZeroOrFallback(getCaseInsensitiveProp(dynamicScope, 'ctota'), totalConcession),
            ftotA: getCaseInsensitiveProp(dynamicScope, 'ftota') ?? totalFine,
            wtotA: getCaseInsensitiveProp(dynamicScope, 'wtota') ?? totalWaived,
            btotA: getCaseInsensitiveProp(dynamicScope, 'btota') ?? (totalBalance || dueAmount),
            totalfma: pickNonZeroOrFallback(getCaseInsensitiveProp(dynamicScope, 'totalfma'), fmaChargesSum),
            totchar: pickNonZeroOrFallback(getCaseInsensitiveProp(dynamicScope, 'totchar'), totalChargesSum),
            totalchargessss: pickNonZeroOrFallback(getCaseInsensitiveProp(dynamicScope, 'totalchargessss'), fmaChargesSum),
            totbal: dueAmount,
            balamnt: resolvedBalAmnt,
            due_amount: dueAmount,
            dueamount: dueAmount,
            pendingamount: dueAmount,
            receiptformattem: rawFormat,
            FYP_Bank_Name: bankName,
            FYP_DD_Cheque_No: ddChequeNo,
            FYP_DD_Cheque_Date: ddChequeDate,
            feeremarks: studentMeta?.fyP_Remarks || 'Remarks Not Given',
            period: studentMeta?.duration || (rowData as any).duration || getCaseInsensitiveProp(dynamicScope, 'period') || '',
            paymentmode: paymentMode,
            modeofpayment: paymentMode,
            fyppM_TransactionId: firstPayment?.fyppM_TransactionId || '',
            fyppM_PaymentReferenceId: firstPayment?.fyppM_PaymentReferenceId || '',
            FYP_PaymentReference_Id:
                getCaseInsensitiveProp(dynamicScope, 'FYP_PaymentReference_Id') ||
                firstPayment?.fyppM_PaymentReferenceId ||
                firstPayment?.fyppM_TransactionId ||
                '',
            Refund_amount: getCaseInsensitiveProp(dynamicScope, 'refund_amount') ?? studentMeta?.fsS_RefundAmount ?? 0,
            groupwisebal: getCaseInsensitiveProp(dynamicScope, 'groupwisebal') ?? 0,
            fynP_QRCode: studentMeta?.fyP_QRCode || '',
            MI_Name: studentMeta?.mI_Name || (rowData as any).mI_Name || '',
            MI_Address1: studentMeta?.mI_Address1 || '',
            MI_Address2: studentMeta?.mI_Address2 || '',
            MI_Address3: studentMeta?.mI_Address3 || '',
            MI_Pincode: studentMeta?.mI_Pincode || '',
            showdetailsreceipt: studentDetails,
            paymenrgrid: currentPaymentDetails,
            currpaymentdetails: currentPaymentDetails
        };

        return compileReceiptTemplate(rawBackendTemplate, scopeData);
    }, [
        rawBackendTemplate,
        rawPrintResponse,
        receipt_no,
        transaction_date,
        reg_no,
        academic_year,
        student_name,
        class_name,
        section_name,
        father_name,
        mother_name,
        student_dob,
        student_mobile,
        concession_name,
        institute.institute_logo,
        currentPaidAmount,
        dueAmount,
        paymentMode,
        studentDetails,
        currentPaymentDetails,
        studentMeta,
        rowData,
        masterConfiguration
    ]);

    const backendReceiptDoc = useMemo(() => {
        if (!compiledBackendHtml) return null;
        return buildBackendReceiptDocument(compiledBackendHtml, receipt_no);
    }, [compiledBackendHtml, receipt_no]);

    // Show backend HTML template if available, else default
    const isShowingBackendTemplate = !!compiledBackendHtml && !!backendReceiptDoc;

    const handlePrint = () => {
        if (!isShowingBackendTemplate && !receiptRef.current) return;
        const printWindow = window.open('', '_blank', 'width=1300,height=900');
        if (printWindow) {
            if (isShowingBackendTemplate && backendReceiptDoc) {
                printWindow.document.write(backendReceiptDoc);
            } else if (receiptRef.current) {
                const content = receiptRef.current.innerHTML;
                printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
          <title>Receipt - ${receipt_no}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @page {
              size: A4 landscape;
              margin: 6mm;
            }
            body {
              font-family: system-ui, -apple-system, sans-serif;
              padding: 0;
              margin: 0;
              background: #fff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .receipt-grid {
              display: grid !important;
              grid-template-columns: repeat(${copyTitles.length}, minmax(0, 1fr)) !important;
              gap: 12px !important;
              width: 100% !important;
            }
            .receipt-card {
              border: 1px solid #000 !important;
              padding: 8px !important;
              font-size: 10px !important;
              box-shadow: none !important;
            }
            table th, table td {
              border: 1px solid #000 !important;
              padding: 2px 4px !important;
              font-size: 9.5px !important;
            }
            @media print {
              .print\\:hidden { display: none !important; }
            }
          </style>
        </head>
        <body>
          <div class="receipt-grid">
            ${content}
          </div>
        </body>
        </html>
      `);
            }

            printWindow.document.close();
            printWindow.focus();
            printWindow.onload = () => {
                setTimeout(() => {
                    printWindow.print();
                    printWindow.close();
                }, 600);
            };
        }
    };

    if (loading) {
        return (
            <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50'>
                <div className='rounded-lg bg-white p-8 font-medium shadow-xl'>Loading receipt details...</div>
            </div>
        );
    }

    const gridColsClass =
        copyTitles.length >= 3
            ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
            : copyTitles.length === 2
              ? 'grid-cols-1 lg:grid-cols-2'
              : 'grid-cols-1';

    return (
        <Portal>
            <div className='fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-3 sm:p-5'>
                <div className='relative flex max-h-[95vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl'>
                    {/* Header bar */}
                    <div className='flex items-center justify-between border-b bg-gray-50 px-6 py-3 print:hidden'>
                        <h3 className='font-bold text-gray-800 text-sm uppercase tracking-wide'>Fee Receipt Preview</h3>
                        <Button onClick={onClose} variant='ghost' size='sm' className='h-8 w-8 p-0 text-gray-500 hover:text-black'>
                            ✕
                        </Button>
                    </div>

                    {/* Scrollable Receipt Area */}
                    <div className='flex-1 overflow-auto p-4 sm:p-6'>
                        {/* 1. BACKEND HTML TEMPLATE (if sent by backend and active) */}
                        {isShowingBackendTemplate && backendReceiptDoc ? (
                            <div className='backend-receipt-container w-full'>
                                <iframe
                                    title='Fee Receipt Preview'
                                    srcDoc={backendReceiptDoc}
                                    className='w-full rounded border border-gray-200 bg-white'
                                    style={{ height: `${iframeHeight}px`, minHeight: '520px' }}
                                    onLoad={(e) => {
                                        const doc = e.currentTarget.contentDocument;
                                        if (doc?.body) {
                                            const updateHeight = () => {
                                                const measured = Math.max(
                                                    doc.documentElement?.scrollHeight || 0,
                                                    doc.body?.scrollHeight || 0
                                                );
                                                if (measured > 100) {
                                                    setIframeHeight(measured + 24);
                                                }
                                            };
                                            updateHeight();
                                            setTimeout(updateHeight, 300);
                                        }
                                    }}
                                />
                            </div>
                        ) : (
                            /* 2. DEFAULT TEMPLATE (shown if backend does not send template, or user toggled to default) */
                            <div ref={receiptRef} className={`receipt-grid grid gap-6 ${gridColsClass}`}>
                                {copyTitles.map((title, copyIndex) => (
                                    <div
                                        key={copyIndex}
                                        className='receipt-card flex flex-col rounded-lg border-2 border-gray-300 bg-white p-5 shadow-sm transition-all hover:shadow-md'>
                                        {/* Logo Header */}
                                        <div className='mb-3 text-center'>
                                            {institute.institute_logo ? (
                                                <div className='flex justify-center'>
                                                    <img
                                                        src={institute.institute_logo}
                                                        alt='Institute Logo'
                                                        className='max-h-16 w-auto object-contain'
                                                    />
                                                </div>
                                            ) : (
                                                <div className='py-2 text-center font-bold text-base text-gray-800 uppercase tracking-wider'>
                                                    Payment Receipt
                                                </div>
                                            )}
                                        </div>

                                        {/* Copy Title */}
                                        <div className='mb-3 border-violet-100 border-b-2 pb-2 text-center'>
                                            <h4 className='font-extrabold text-sm text-violet-700 uppercase tracking-wider'>{title}</h4>
                                        </div>

                                        {/* Student & Receipt Meta Grid */}
                                        <div className='mb-4 grid grid-cols-12 gap-x-2 gap-y-1.5 text-xs'>
                                            <div className='col-span-7 flex justify-between'>
                                                <span className='font-bold text-gray-600'>Receipt No</span>
                                                <span className='font-semibold text-gray-900'>: {receipt_no}</span>
                                            </div>
                                            <div className='col-span-5 flex justify-between'>
                                                <span className='font-bold text-gray-600'>Date</span>
                                                <span className='font-semibold text-gray-900'>: {formatDate(transaction_date)}</span>
                                            </div>

                                            <div className='col-span-7 flex justify-between'>
                                                <span className='font-bold text-gray-600'>Adm No</span>
                                                <span className='font-semibold text-gray-900'>: {reg_no}</span>
                                            </div>
                                            <div className='col-span-5 flex justify-between'>
                                                <span className='font-bold text-gray-600'>Aca Year</span>
                                                <span className='font-semibold text-gray-900'>: {academic_year}</span>
                                            </div>

                                            <div className='col-span-7 flex justify-between'>
                                                <span className='font-bold text-gray-600'>Name</span>
                                                <span className='truncate font-semibold text-gray-900' title={student_name}>
                                                    : {student_name}
                                                </span>
                                            </div>
                                            <div className='col-span-5 flex justify-between'>
                                                <span className='font-bold text-gray-600'>Class</span>
                                                <span className='truncate font-semibold text-gray-900' title={full_class}>
                                                    : {full_class}
                                                </span>
                                            </div>

                                            {father_name && (
                                                <div className='col-span-7 flex justify-between'>
                                                    <span className='font-bold text-gray-600'>Father</span>
                                                    <span className='font-semibold text-gray-900'>: {father_name}</span>
                                                </div>
                                            )}
                                            {concession_name && (
                                                <div className='col-span-5 flex justify-between'>
                                                    <span className='font-bold text-gray-600'>Type</span>
                                                    <span className='font-semibold text-gray-900'>: {concession_name}</span>
                                                </div>
                                            )}

                                            {mother_name && (
                                                <div className='col-span-7 flex justify-between'>
                                                    <span className='font-bold text-gray-600'>Mother</span>
                                                    <span className='font-semibold text-gray-900'>: {mother_name}</span>
                                                </div>
                                            )}
                                            <div className='col-span-5 flex justify-between'>
                                                <span className='font-bold text-gray-600'>Reg No.</span>
                                                <span className='font-semibold text-gray-900'>: {reg_no}</span>
                                            </div>

                                            {student_dob && (
                                                <div className='col-span-7 flex justify-between'>
                                                    <span className='font-bold text-gray-600'>DOB</span>
                                                    <span className='font-semibold text-gray-900'>: {student_dob}</span>
                                                </div>
                                            )}
                                            {student_mobile && (
                                                <div className='col-span-5 flex justify-between'>
                                                    <span className='font-bold text-gray-600'>Mobile No</span>
                                                    <span className='font-semibold text-gray-900'>: {student_mobile}</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Fee Breakdown Table */}
                                        <div className='mb-3'>
                                            <table className='w-full border-collapse border border-gray-300 text-xs'>
                                                <thead>
                                                    <tr className='bg-violet-700 text-white'>
                                                        <th className='border border-gray-300 px-2 py-1 text-center font-bold'>SLNO</th>
                                                        <th className='border border-gray-300 px-2 py-1 text-left font-bold'>Head Name</th>
                                                        <th className='border border-gray-300 px-2 py-1 text-right font-bold'>
                                                            Fee Amount
                                                        </th>
                                                        <th className='border border-gray-300 px-2 py-1 text-center font-bold'>
                                                            Installment
                                                        </th>
                                                        <th className='border border-gray-300 px-2 py-1 text-right font-bold'>
                                                            Paid Amount
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {studentDetails.length > 0 ? (
                                                        studentDetails.map((detail: any, idx: number) => (
                                                            <tr key={idx} className='odd:bg-white even:bg-gray-50'>
                                                                <td className='border border-gray-300 px-2 py-1 text-center'>{idx + 1}</td>
                                                                <td className='border border-gray-300 px-2 py-1'>
                                                                    {detail.fmH_FeeName || detail.fmh_feename || 'Fee Amount'}
                                                                </td>
                                                                <td className='border border-gray-300 px-2 py-1 text-right'>
                                                                    {getRowFeeAmount(detail) || getRowPaidAmount(detail)}
                                                                </td>
                                                                <td className='border border-gray-300 px-2 py-1 text-center'>
                                                                    {detail.ftI_Name || detail.fti_name || detail.fmt_name || '--'}
                                                                </td>
                                                                <td className='border border-gray-300 px-2 py-1 text-right font-semibold'>
                                                                    {getRowPaidAmount(detail)}
                                                                </td>
                                                            </tr>
                                                        ))
                                                    ) : (
                                                        <tr>
                                                            <td className='border border-gray-300 px-2 py-1 text-center'>1</td>
                                                            <td className='border border-gray-300 px-2 py-1'>Fee Amount</td>
                                                            <td className='border border-gray-300 px-2 py-1 text-right'>
                                                                {currentPaidAmount}
                                                            </td>
                                                            <td className='border border-gray-300 px-2 py-1 text-center'>--</td>
                                                            <td className='border border-gray-300 px-2 py-1 text-right font-semibold'>
                                                                {currentPaidAmount}
                                                            </td>
                                                        </tr>
                                                    )}
                                                    {/* Totals Row */}
                                                    <tr className='bg-gray-100 font-bold'>
                                                        <td className='border border-gray-300 px-2 py-1 text-center' />
                                                        <td className='border border-gray-300 px-2 py-1'>Total</td>
                                                        <td className='border border-gray-300 px-2 py-1 text-right'>
                                                            {studentDetails.length > 0
                                                                ? studentDetails.reduce(
                                                                      (sum: number, d: any) =>
                                                                          sum + (getRowFeeAmount(d) || getRowPaidAmount(d)),
                                                                      0
                                                                  )
                                                                : currentPaidAmount}
                                                        </td>
                                                        <td className='border border-gray-300 px-2 py-1 text-center' />
                                                        <td className='border border-gray-300 px-2 py-1 text-right text-violet-900'>
                                                            {currentPaidAmount ||
                                                                studentDetails.reduce(
                                                                    (sum: number, d: any) => sum + getRowPaidAmount(d),
                                                                    0
                                                                )}
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* Current Payment Detail Table */}
                                        <div className='mb-3'>
                                            <div className='mb-1 font-bold text-gray-800 text-xs'>Current Payment Detail</div>
                                            <table className='w-full border-collapse border border-gray-300 text-xs'>
                                                <thead>
                                                    <tr className='bg-violet-700 text-white'>
                                                        <th className='border border-gray-300 px-2 py-1 text-center font-bold'>SLNO</th>
                                                        <th className='border border-gray-300 px-2 py-1 text-right font-bold'>Amount</th>
                                                        <th className='border border-gray-300 px-2 py-1 text-center font-bold'>
                                                            Bank / Mode
                                                        </th>
                                                        <th className='border border-gray-300 px-2 py-1 text-center font-bold'>Ref No</th>
                                                        <th className='border border-gray-300 px-2 py-1 text-center font-bold'>Date</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {currentPaymentDetails.length > 0 ? (
                                                        currentPaymentDetails.map((p: any, idx: number) => {
                                                            const isBank =
                                                                p.fyP_Bank_Or_Cash === 'B' || p.ivrmmoD_Flag === 'B' || !!p.fyppM_BankName;
                                                            const bankOrMode = isBank
                                                                ? p.fyppM_BankName || p.fyP_Bank_Name || 'Bank'
                                                                : p.ivrmmoD_ModeOfPayment || p.fyP_Bank_Or_Cash || paymentMode || 'Cash';
                                                            const refNo = isBank ? p.fyppM_DDChequeNo || p.fyP_DD_Cheque_No || '--' : '--';
                                                            const dateVal = isBank
                                                                ? formatDate(p.fyppM_DDChequeDate || p.fyP_DD_Cheque_Date)
                                                                : formatDate(p.fyP_Date || transaction_date);
                                                            return (
                                                                <tr key={idx} className='odd:bg-white even:bg-gray-50'>
                                                                    <td className='border border-gray-300 px-2 py-1 text-center'>
                                                                        {idx + 1}
                                                                    </td>
                                                                    <td className='border border-gray-300 px-2 py-1 text-right font-semibold'>
                                                                        {p.fyppM_TotalPaidAmount ?? p.ftP_Paid_Amt ?? currentPaidAmount}
                                                                    </td>
                                                                    <td className='border border-gray-300 px-2 py-1 text-center'>
                                                                        {bankOrMode}
                                                                    </td>
                                                                    <td className='border border-gray-300 px-2 py-1 text-center'>
                                                                        {refNo}
                                                                    </td>
                                                                    <td className='border border-gray-300 px-2 py-1 text-center'>
                                                                        {dateVal}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })
                                                    ) : (
                                                        <tr>
                                                            <td className='border border-gray-300 px-2 py-1 text-center'>1</td>
                                                            <td className='border border-gray-300 px-2 py-1 text-right font-semibold'>
                                                                {currentPaidAmount}
                                                            </td>
                                                            <td className='border border-gray-300 px-2 py-1 text-center'>{paymentMode}</td>
                                                            <td className='border border-gray-300 px-2 py-1 text-center'>--</td>
                                                            <td className='border border-gray-300 px-2 py-1 text-center'>
                                                                {formatDate(transaction_date)}
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* Bottom Info Section */}
                                        <div className='mt-auto space-y-1 text-xs'>
                                            <div>
                                                <span className='font-bold text-gray-700'>Payment Mode:</span>{' '}
                                                <span className='font-medium text-gray-900'>{paymentMode}</span>
                                            </div>
                                            <div>
                                                <span className='font-bold text-gray-700'>Amount Received (in Words):</span>{' '}
                                                <span className='font-medium text-gray-900 italic'>
                                                    {convertNumberToWords(currentPaidAmount)} Rupees Only/-
                                                </span>
                                            </div>
                                            {dueAmount > 0 && (
                                                <div>
                                                    <span className='font-bold text-gray-700'>Next Due Amount:</span>{' '}
                                                    <span className='font-bold text-red-600'>{dueAmount}/-</span>
                                                </div>
                                            )}
                                            <div className='pt-1 text-[11px] text-gray-500'>
                                                <strong>Note:</strong> {noteText}
                                            </div>
                                            <div className='pt-6 text-right'>
                                                <p className='font-bold text-gray-800 text-xs tracking-wider'>AUTHORISED SIGNATORY</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Bottom Action Footer */}
                    <div className='sticky bottom-0 z-10 flex justify-end gap-3 border-t bg-gray-50 px-6 py-4 print:hidden'>
                        <Button onClick={handlePrint} variant='default' className='min-w-[100px] shadow-sm'>
                            Print
                        </Button>
                        <Button onClick={onClose} variant='outline' className='min-w-[100px]'>
                            Close
                        </Button>
                    </div>
                </div>
            </div>
        </Portal>
    );
}
