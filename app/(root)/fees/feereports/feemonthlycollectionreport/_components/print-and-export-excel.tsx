import type { IMonthlyCollectionReportRow } from '@/types/fees/reports/monthly_collection_report';
import * as XLSX from 'xlsx';
import { formatCurrencyValue, getRowAdmNo, getRowMonthAmount, getRowReceiptDetails, getRowStudentName, getRowTotal } from './columns';

export interface MonthlyCollectionPrintOptions {
    rows: IMonthlyCollectionReportRow[];
    monthColumns: string[];
    logoUrl?: string;
    userName?: string;
    copyrightText?: string;
    fromDate?: string;
    toDate?: string;
}

function escapeHtml(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function exportMonthlyCollectionToExcel(
    rows: IMonthlyCollectionReportRow[],
    monthColumns: string[],
    fileName = 'Monthly_Collection_Report'
) {
    if (!rows || rows.length === 0) return;

    const dataForExcel = rows.map((row, index) => {
        const record: Record<string, string | number> = {
            SLNO: index + 1,
            'Adm.No': getRowAdmNo(row),
            'Student Name': getRowStudentName(row),
            'ReceiptNo/Date': getRowReceiptDetails(row)
        };

        for (const month of monthColumns) {
            record[month] = getRowMonthAmount(row, month);
        }

        record.Total = getRowTotal(row);
        return record;
    });

    const totalRow: Record<string, string | number> = {
        SLNO: '',
        'Adm.No': '',
        'Student Name': '',
        'ReceiptNo/Date': 'Total'
    };

    for (const month of monthColumns) {
        totalRow[month] = rows.reduce((sum, row) => sum + getRowMonthAmount(row, month), 0);
    }
    totalRow.Total = rows.reduce((sum, row) => sum + getRowTotal(row), 0);

    dataForExcel.push(totalRow);

    const worksheet = XLSX.utils.json_to_sheet(dataForExcel);
    worksheet['!cols'] = [{ wch: 8 }, { wch: 16 }, { wch: 28 }, { wch: 26 }, ...monthColumns.map(() => ({ wch: 16 })), { wch: 16 }];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Monthly Collection');
    XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

export function printMonthlyCollectionTable({
    rows,
    monthColumns,
    logoUrl,
    userName,
    copyrightText,
    fromDate,
    toDate
}: MonthlyCollectionPrintOptions) {
    if (!rows || rows.length === 0) return;

    const printWindow = window.open('', '', 'width=1200,height=800');
    if (!printWindow) return;

    const monthHeadersHtml = monthColumns.map((col) => `<th>${escapeHtml(col)}</th>`).join('');

    const bodyRowsHtml = rows
        .map((row, index) => {
            const monthCells = monthColumns
                .map((col) => `<td class="num">${formatCurrencyValue(getRowMonthAmount(row, col))}</td>`)
                .join('');

            return `<tr>
                <td class="center">${index + 1}</td>
                <td>${escapeHtml(getRowAdmNo(row))}</td>
                <td>${escapeHtml(getRowStudentName(row))}</td>
                <td>${escapeHtml(getRowReceiptDetails(row))}</td>
                ${monthCells}
                <td class="num"><strong>${formatCurrencyValue(getRowTotal(row))}</strong></td>
            </tr>`;
        })
        .join('');

    const monthTotalsHtml = monthColumns
        .map((col) => {
            const colSum = rows.reduce((sum, row) => sum + getRowMonthAmount(row, col), 0);
            return `<td class="num"><strong>${formatCurrencyValue(colSum)}</strong></td>`;
        })
        .join('');

    const grandTotal = rows.reduce((sum, row) => sum + getRowTotal(row), 0);
    const currentDate = new Date().toLocaleDateString('en-GB');
    const colSpan = 5 + monthColumns.length;

    const subtitleHtml =
        fromDate && toDate ? `<div class="subtitle">From: ${escapeHtml(fromDate)} &nbsp; To: ${escapeHtml(toDate)}</div>` : '';

    const logoHtml = logoUrl ? `<div class="logo-wrap"><img src="${escapeHtml(logoUrl)}" alt="Institution Logo" class="logo" /></div>` : '';

    const footerMeta = [
        `Date: ${escapeHtml(currentDate)}`,
        userName ? `UserName: ${escapeHtml(userName)}` : '',
        copyrightText ? escapeHtml(copyrightText) : ''
    ]
        .filter(Boolean)
        .join(' &nbsp;|&nbsp; ');

    printWindow.document.write(`
        <html>
        <head>
            <title>Fee Monthly Collection Report</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 16px; color: #111; }
                .logo-wrap { text-align: center; margin-bottom: 8px; }
                .logo { max-height: 72px; object-fit: contain; }
                h3 { text-align: center; margin: 4px 0 6px; text-decoration: underline; }
                .subtitle { text-align: center; font-size: 12px; color: #444; margin-bottom: 12px; }
                table { width: 100%; border-collapse: collapse; margin-top: 8px; }
                th, td { border: 1px solid #333; padding: 6px 8px; font-size: 11px; }
                th { background: #eaeaea; text-align: center; font-weight: bold; }
                td.center { text-align: center; }
                td.num { text-align: right; }
                tr.total-row { background: #f3f3f3; font-weight: bold; }
                tfoot td { border: none; padding-top: 12px; text-align: center; font-size: 11px; color: #444; }
            </style>
        </head>
        <body>
            ${logoHtml}
            <h3>Fee Monthly Collection Report</h3>
            ${subtitleHtml}
            <table>
                <thead>
                    <tr>
                        <th>SLNO</th>
                        <th>Adm.No</th>
                        <th>Student Name</th>
                        <th>ReceiptNo/Date</th>
                        ${monthHeadersHtml}
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${bodyRowsHtml}
                    <tr class="total-row">
                        <td colspan="4" class="num">Total</td>
                        ${monthTotalsHtml}
                        <td class="num">${formatCurrencyValue(grandTotal)}</td>
                    </tr>
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="${colSpan}">${footerMeta}</td>
                    </tr>
                </tfoot>
            </table>
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
        printWindow.print();
    }, 150);
}
