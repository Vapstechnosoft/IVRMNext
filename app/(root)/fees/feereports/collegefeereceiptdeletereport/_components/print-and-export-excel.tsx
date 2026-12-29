import type { ICollegeFeeReceiptDeleteItem } from '@/types/fees/reports/college_fee_receipt_delete_report';
import * as XLSX from 'xlsx';

export function exportToExcel(records: ICollegeFeeReceiptDeleteItem[], fileName = 'College_Fee_Receipt_Delete_Report') {
    if (!records || records.length === 0) return;

    const formattedData = records.map((item, index) => ({
        'SL.NO': index + 1,
        'Student Name': item.Student_Name || '-',
        'Admission No': item.AMCST_AdmNo || '-',
        'Branch / Section': `${item.AMB_BranchName || '-'} : ${item.ACMS_SectionName || '-'}`,
        'Receipt No': item.FYP_ReceiptNo || '-',
        'Payment Date': item.FYP_ReceiptDate ? new Date(item.FYP_ReceiptDate).toLocaleDateString('en-GB') : '-',
        'Total Amount': item.FTCP_PaidAmount ?? 0
    }));

    const totalAmount = records.reduce((sum, item) => sum + (item.FTCP_PaidAmount || 0), 0);
    formattedData.push({
        'SL.NO': '' as any,
        'Student Name': '',
        'Admission No': '',
        'Branch / Section': '',
        'Receipt No': '',
        'Payment Date': 'Total' as any,
        'Total Amount': totalAmount
    });

    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Delete_Report');
    XLSX.writeFile(workbook, `${fileName}.xlsx`);
}

export function printTable(records: ICollegeFeeReceiptDeleteItem[], logoUrl?: string) {
    if (!records || records.length === 0) return;

    const printWindow = window.open('', '_blank', 'width=1100,height=800');
    if (!printWindow) return;

    const totalAmount = records.reduce((sum, item) => sum + (item.FTCP_PaidAmount || 0), 0);

    const rowsHtml = records
        .map(
            (item, index) => `
            <tr>
                <td style="text-align:center;">${index + 1}</td>
                <td>${item.Student_Name || '-'}</td>
                <td>${item.AMCST_AdmNo || '-'}</td>
                <td>${item.AMB_BranchName || '-'} : ${item.ACMS_SectionName || '-'}</td>
                <td>${item.FYP_ReceiptNo || '-'}</td>
                <td style="text-align:center;">${
                    item.FYP_ReceiptDate ? new Date(item.FYP_ReceiptDate).toLocaleDateString('en-GB') : '-'
                }</td>
                <td style="text-align:right;">${(item.FTCP_PaidAmount || 0).toFixed(2)}</td>
            </tr>`
        )
        .join('');

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>College Fee Receipt Delete Report</title>
            <style>
                body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; margin: 20px; color: #1f2937; }
                .header { text-align: center; margin-bottom: 20px; }
                .logo { max-height: 70px; margin-bottom: 8px; }
                h2 { margin: 4px 0; font-size: 18px; text-transform: uppercase; }
                table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
                th, td { border: 1px solid #d1d5db; padding: 7px 10px; }
                th { background-color: #f3f4f6; font-weight: 600; text-align: left; }
                .total-row { font-weight: bold; background-color: #f9fafb; }
                @media print {
                    @page { size: landscape; margin: 15mm; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                ${logoUrl ? `<img src="${logoUrl}" class="logo" alt="Logo" />` : ''}
                <h2>College Fee Receipt Delete Report</h2>
                <div style="font-size: 11px; color: #6b7280;">Generated on: ${new Date().toLocaleString('en-GB')}</div>
            </div>
            <table>
                <thead>
                    <tr>
                        <th style="width: 50px; text-align:center;">SL.NO</th>
                        <th>Student Name</th>
                        <th>Admission No</th>
                        <th>Branch / Section</th>
                        <th>Receipt No</th>
                        <th style="text-align:center;">Payment Date</th>
                        <th style="text-align:right;">Total Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                    <tr class="total-row">
                        <td colspan="6" style="text-align: right;">Total</td>
                        <td style="text-align: right;">${totalAmount.toFixed(2)}</td>
                    </tr>
                </tbody>
            </table>
        </body>
        </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
        printWindow.print();
    }, 250);
}
