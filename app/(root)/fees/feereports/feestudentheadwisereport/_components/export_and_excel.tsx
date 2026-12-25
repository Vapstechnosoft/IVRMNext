'use client';
import * as XLSX from 'xlsx';

export interface GroupedStudentHeadRow {
    fmH_FeeName: string;
    totalCharges: number;
    paid: number;
    totalTobePaid: number;
}

export interface GroupedStudentHeadWise {
    amsT_Id: number;
    studentName: string;
    amsT_AdmNo: string;
    asmcL_ClassName: string;
    asmC_SectionName: string;
    headdetails: GroupedStudentHeadRow[];
    tot_charges: number;
    total_paid: number;
    total_balance: number;
}

function escapeHtml(value: string | number | undefined | null): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function printHeadWiseReport(
    students: GroupedStudentHeadWise[],
    grandTotals: { totalCharges: number; totalPaid: number; totalBalance: number },
    logoUrl?: string
) {
    if (!students || students.length === 0) return;

    const printWindow = window.open('', '', 'width=1200,height=800');
    if (!printWindow) return;

    const bodyRows = students
        .map((student, studentIdx) => {
            const rowSpan = student.headdetails.length;
            return student.headdetails
                .map((head, headIdx) => {
                    const isFirst = headIdx === 0;
                    return `<tr>
                        ${isFirst ? `<td class="text-center" rowspan="${rowSpan}">${studentIdx + 1}</td>` : ''}
                        ${isFirst ? `<td class="text-center" rowspan="${rowSpan}"><b>${escapeHtml(student.studentName)}</b></td>` : ''}
                        ${isFirst ? `<td class="text-center" rowspan="${rowSpan}">${escapeHtml(student.amsT_AdmNo)}</td>` : ''}
                        ${isFirst ? `<td class="text-center" rowspan="${rowSpan}">${escapeHtml(student.asmcL_ClassName)}</td>` : ''}
                        ${isFirst ? `<td class="text-center" rowspan="${rowSpan}">${escapeHtml(student.asmC_SectionName)}</td>` : ''}
                        <td class="text-left">${escapeHtml(head.fmH_FeeName)}</td>
                        <td class="text-center">${head.totalCharges.toLocaleString('en-IN')}</td>
                        <td class="text-center">${head.paid.toLocaleString('en-IN')}</td>
                        <td class="text-center">${head.totalTobePaid.toLocaleString('en-IN')}</td>
                        ${isFirst ? `<td class="text-center" rowspan="${rowSpan}">${student.tot_charges.toLocaleString('en-IN')}</td>` : ''}
                        ${isFirst ? `<td class="text-center" rowspan="${rowSpan}">${student.total_paid.toLocaleString('en-IN')}</td>` : ''}
                        ${isFirst ? `<td class="text-center" rowspan="${rowSpan}">${student.total_balance.toLocaleString('en-IN')}</td>` : ''}
                    </tr>`;
                })
                .join('');
        })
        .join('');

    const logoHtml = logoUrl ? `<div class="logo-wrap"><img src="${escapeHtml(logoUrl)}" alt="Institution Logo" class="logo" /></div>` : '';

    printWindow.document.write(`
        <html>
        <head>
            <title>Fee Student Headwise Report</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 16px; color: #111; }
                .logo-wrap { text-align: center; margin-bottom: 12px; }
                .logo { max-width: 100%; max-height: 110px; height: auto; display: inline-block; }
                .report-title { text-align: center; font-size: 18px; font-weight: bold; margin: 8px 0 14px; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #333; padding: 6px 8px; font-size: 12px; vertical-align: middle; }
                th { background: #eaeaea; text-align: center; }
                .text-center { text-align: center; }
                .text-left { text-align: left; }
                .text-right { text-align: right; }
                .total-row { font-weight: bold; background: #f3f3f3; }
                @media print {
                    @page { margin: 10mm; }
                }
            </style>
        </head>
        <body>
            ${logoHtml}
            <div class="report-title">FEE STUDENT HEADWISE REPORT</div>
            <table>
                <thead>
                    <tr>
                        <th>SL No</th>
                        <th>Student Name</th>
                        <th>Adm No</th>
                        <th>Class</th>
                        <th>Section</th>
                        <th>Head Name</th>
                        <th>Charges</th>
                        <th>Paid</th>
                        <th>Balance</th>
                        <th>Total Charges</th>
                        <th>Total Paid</th>
                        <th>Total Balance</th>
                    </tr>
                </thead>
                <tbody>
                    ${bodyRows}
                    <tr class="total-row">
                        <td colspan="9" class="text-right">Total</td>
                        <td class="text-center">${grandTotals.totalCharges.toLocaleString('en-IN')}</td>
                        <td class="text-center">${grandTotals.totalPaid.toLocaleString('en-IN')}</td>
                        <td class="text-center">${grandTotals.totalBalance.toLocaleString('en-IN')}</td>
                    </tr>
                </tbody>
            </table>
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    printWindow.onload = () => {
        printWindow.print();
    };
}

export function exportHeadWiseToExcel(
    students: GroupedStudentHeadWise[],
    grandTotals: { totalCharges: number; totalPaid: number; totalBalance: number },
    fileName = 'Fee_Student_Headwise_Report'
) {
    if (!students || students.length === 0) return;

    const sheetRows: (string | number)[][] = [
        ['FEE STUDENT HEADWISE REPORT'],
        [
            'SL No',
            'Student Name',
            'Adm No',
            'Class',
            'Section',
            'Head Name',
            'Charges',
            'Paid',
            'Balance',
            'Total Charges',
            'Total Paid',
            'Total Balance'
        ]
    ];

    const merges: XLSX.Range[] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 11 } }];

    students.forEach((student, studentIdx) => {
        const startRow = sheetRows.length;
        const count = student.headdetails.length;

        student.headdetails.forEach((head, headIdx) => {
            const isFirst = headIdx === 0;
            sheetRows.push([
                isFirst ? studentIdx + 1 : '',
                isFirst ? student.studentName : '',
                isFirst ? student.amsT_AdmNo : '',
                isFirst ? student.asmcL_ClassName : '',
                isFirst ? student.asmC_SectionName : '',
                head.fmH_FeeName,
                head.totalCharges,
                head.paid,
                head.totalTobePaid,
                isFirst ? student.tot_charges : '',
                isFirst ? student.total_paid : '',
                isFirst ? student.total_balance : ''
            ]);
        });

        if (count > 1) {
            const endRow = startRow + count - 1;
            for (const col of [0, 1, 2, 3, 4, 9, 10, 11]) {
                merges.push({ s: { r: startRow, c: col }, e: { r: endRow, c: col } });
            }
        }
    });

    const totalRowIndex = sheetRows.length;
    sheetRows.push(['Total', '', '', '', '', '', '', '', '', grandTotals.totalCharges, grandTotals.totalPaid, grandTotals.totalBalance]);
    merges.push({ s: { r: totalRowIndex, c: 0 }, e: { r: totalRowIndex, c: 8 } });

    const worksheet = XLSX.utils.aoa_to_sheet(sheetRows);
    worksheet['!merges'] = merges;
    worksheet['!cols'] = [
        { wch: 8 },
        { wch: 26 },
        { wch: 14 },
        { wch: 12 },
        { wch: 10 },
        { wch: 24 },
        { wch: 12 },
        { wch: 12 },
        { wch: 12 },
        { wch: 14 },
        { wch: 14 },
        { wch: 14 }
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Fee Student Headwise Report');
    XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

// Legacy alias kept for compatibility if imported elsewhere
export function printTable(columns: string[], rows: any[], sumRow?: any) {
    const printWindow = window.open('', '', 'width=1200,height=800');
    if (!printWindow) return;

    const tableHead = columns.map((col) => `<th>${escapeHtml(col)}</th>`).join('');
    const tableRows = rows.map((row) => `<tr>${columns.map((col) => `<td>${escapeHtml(row[col])}</td>`).join('')}</tr>`).join('');
    const totalRow = sumRow
        ? `<tr style="font-weight:bold;background:#f3f3f3">
            ${columns.map((col) => `<td>${escapeHtml(sumRow[col])}</td>`).join('')}
           </tr>`
        : '';

    printWindow.document.write(`
        <html>
        <head>
            <title>Print Report</title>
            <style>
                body { font-family: Arial; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #333; padding: 6px; font-size: 12px; }
                th { background: #eaeaea; }
            </style>
        </head>
        <body>
            <h3>Fee Student Head Wise Report</h3>
            <table>
                <thead><tr>${tableHead}</tr></thead>
                <tbody>
                    ${tableRows}
                    ${totalRow}
                </tbody>
            </table>
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.print();
}
