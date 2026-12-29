'use client';

import { Button } from '@/components/ui/button';
import { FileSpreadsheet, Printer } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';

interface MultipleExamCumulativeReportCalcuttaListProps {
    data: any;
}

const MultipleExamCumulativeReportCalcuttaList = ({ data }: MultipleExamCumulativeReportCalcuttaListProps) => {
    const { getinstitution = [], examColumns = [], studentlistd = [], yr, cla, sec, colnspan } = data;
    const reportColumnCount = colnspan ?? 6 + examColumns.length;

    const inst = getinstitution[0] || {};

    const handlePrint = () => {
        const printContent = document.getElementById('printidnew');
        if (!printContent) {
            toast.error('Report content not found');
            return;
        }

        const printWindow = window.open('about:blank', `CumulativeReport${Date.now()}`, 'width=1200,height=800');
        if (!printWindow) {
            toast.error('Please allow pop-ups to print the report');
            return;
        }

        printWindow.document.write(`
            <html>
                <head>
                    <title>Cumulative Report</title>
                    <style>
                        @page { size: landscape; margin: 10mm; }
                        body { font-family: Arial, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                        .report-toolbar, .no-print { display: none !important; }
                        table { width: 100%; border-collapse: collapse; margin-bottom: 1rem; color: #212529; }
                        th, td { border: 1px solid #d1d5db; padding: 5px; font-size: 10px; }
                        th { background: #a21caf; color: #fff; }
                        tbody tr:nth-child(even) { background: #f8fafc; }
                        .text-center { text-align: center; }
                        .text-left { text-align: left; }
                        .font-bold { font-weight: bold; }
                        .uppercase { text-transform: uppercase; }
                    </style>
                </head>
                <body>${printContent.innerHTML}</body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
    };

    const handleExport = () => {
        const table = document.getElementById('table1');
        if (!table) {
            toast.error('Report table not found');
            return;
        }

        const workbook = XLSX.utils.table_to_book(table);
        XLSX.writeFile(workbook, 'CUMULATIVE_REPORT.xlsx');
    };

    if (!studentlistd || studentlistd.length === 0) return null;

    return (
        <div className='mt-6 space-y-4'>
            <div className='overflow-x-auto rounded-lg border border-slate-200 bg-white p-4 shadow-sm' id='printidnew'>
                <div className='report-toolbar no-print mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3'>
                    <h2 className='font-semibold text-purple-700 uppercase'>REPORT FOR {cla}</h2>
                    <div className='flex gap-2'>
                        <Button
                            onClick={handleExport}
                            size='sm'
                            className='w-auto bg-orange-500 text-white hover:bg-orange-600'>
                            <FileSpreadsheet className='mr-2 h-4 w-4' /> Export Excel
                        </Button>
                        <Button onClick={handlePrint} size='sm' variant='outline' className='w-auto border-slate-300 bg-white'>
                            <Printer className='mr-2 h-4 w-4' /> Export PDF
                        </Button>
                    </div>
                </div>
                <table className='report-table w-full border-collapse border border-slate-300 text-[12px]' id='table1'>
                    <thead>
                        <tr>
                            <th colSpan={reportColumnCount} className='border border-slate-300 bg-white p-4 text-black'>
                                <div className='space-y-1 text-center'>
                                    <h1 className='font-bold text-2xl text-purple-700 uppercase'>{inst.mI_Name}</h1>
                                    <p className='font-bold text-gray-700 text-sm'>
                                        {inst.mI_Address1}, {inst.ivrmmcT_Name}-{inst.mI_Pincode}
                                    </p>
                                    <div className='border-slate-300 border-b py-1'>
                                        <h2 className='font-bold text-lg text-purple-700'>CUMULATIVE REPORT</h2>
                                    </div>
                                    <div className='mt-2 flex justify-center gap-12 font-bold text-purple-800 text-sm'>
                                        <span>ACADEMIC YEAR : {yr}</span>
                                        <span>
                                            CLASS & SEC : {cla} - {sec}
                                        </span>
                                    </div>
                                </div>
                            </th>
                        </tr>
                        <tr>
                            <th className='border border-slate-300 bg-purple-600 p-2 text-white'>Sl No</th>
                            <th className='border border-slate-300 bg-purple-600 p-2 text-white'>Roll No</th>
                            <th className='min-w-[200px] border border-slate-300 bg-purple-600 p-2 text-white'>Student Name</th>
                            {examColumns.map((exam: any) => (
                                <th key={exam.EME_Id} className='border border-slate-300 bg-purple-600 p-2 text-center text-white'>
                                    {exam.EME_ExamName}
                                </th>
                            ))}
                            <th className='border border-slate-300 bg-purple-600 p-2 text-center text-white'>
                                Total
                            </th>
                            <th className='border border-slate-300 bg-purple-600 p-2 text-center text-white'>
                                Percentage
                            </th>
                            <th className='border border-slate-300 bg-purple-600 p-2 text-center text-white'>Attendance</th>
                        </tr>
                    </thead>
                    <tbody>
                        {studentlistd.map((stu: any, sIdx: number) => {
                            const overallTotal = stu.totallist?.find(
                                (item: any) => item.ISMS_Id === 1000000 || item.SUBJECTNAME?.toUpperCase() === 'TOTALFINALMARKS'
                            );

                            return (
                                <tr
                                    key={stu.AMST_Id ?? sIdx}
                                    className='transition-colors odd:bg-white even:bg-slate-50 hover:bg-purple-50'>
                                    <td className='border border-slate-300 p-2 text-center'>{sIdx + 1}</td>
                                    <td className='border border-slate-300 p-2 text-center'>{stu.AMAY_RollNo}</td>
                                    <td className='border border-slate-300 p-2 text-left font-medium'>{stu.AMST_FirstName}</td>
                                    {examColumns.map((exam: any) => {
                                        const examTotal = stu.examwisetotals?.find((item: any) => item.EME_Id === exam.EME_Id);
                                        return (
                                            <td key={exam.EME_Id} className='border border-slate-300 p-2 text-center'>
                                                {examTotal?.MARKSOBTAINED ?? ''}
                                            </td>
                                        );
                                    })}
                                    <td className='border border-slate-300 p-2 text-center font-bold'>
                                        {overallTotal?.MARKSOBTAINED ?? ''}
                                    </td>
                                    <td className='border border-slate-300 p-2 text-center font-bold'>
                                        {overallTotal?.PERCENTAGE == null || overallTotal.PERCENTAGE === ''
                                            ? ''
                                            : Math.round(Number(overallTotal.PERCENTAGE))}
                                    </td>
                                    <td className='border border-slate-300 p-2 text-center'>
                                        {stu.ATTENDANCEPERCENTAGE ?? ''}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <style jsx global>{`
                .vertical-text {
                    writing-mode: vertical-rl;
                    transform: rotate(180deg);
                    display: inline-block;
                    white-space: nowrap;
                }
                @media print {
                    .no-print {
                        display: none !important;
                    }
                }
            `}</style>
        </div>
    );
};

export default MultipleExamCumulativeReportCalcuttaList;
