'use client';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { IFeeDefaulterTemplate } from '@/server/fees/reports/fee_DefaulterReport';
import { useMemo, useRef, useState } from 'react';

export interface PrintableDefaulterStudent {
    studentName: string;
    regNo: string;
    class: string;
    section: string;
    fatherName?: string;
    mobileNo?: string;
    address?: string;
    totalAmount: number;
}

interface DataTablePrintProps {
    onClose: () => void;
    student?: PrintableDefaulterStudent | null;
    templates?: IFeeDefaulterTemplate[];
    termNames?: string[];
}

function amountInWords(amount: number): string {
    const words: string[] = [];
    words[0] = '';
    words[1] = 'One';
    words[2] = 'Two';
    words[3] = 'Three';
    words[4] = 'Four';
    words[5] = 'Five';
    words[6] = 'Six';
    words[7] = 'Seven';
    words[8] = 'Eight';
    words[9] = 'Nine';
    words[10] = 'Ten';
    words[11] = 'Eleven';
    words[12] = 'Twelve';
    words[13] = 'Thirteen';
    words[14] = 'Fourteen';
    words[15] = 'Fifteen';
    words[16] = 'Sixteen';
    words[17] = 'Seventeen';
    words[18] = 'Eighteen';
    words[19] = 'Nineteen';
    words[20] = 'Twenty';
    words[30] = 'Thirty';
    words[40] = 'Forty';
    words[50] = 'Fifty';
    words[60] = 'Sixty';
    words[70] = 'Seventy';
    words[80] = 'Eighty';
    words[90] = 'Ninety';

    const numStr = Math.floor(Number(amount) || 0).toString();
    const digits = numStr.replace(/,/g, '');
    if (digits.length > 9) return '';

    const nArray = new Array(9).fill(0);
    for (let i = 9 - digits.length, j = 0; i < 9; i++, j++) {
        nArray[i] = Number(digits[j]);
    }
    for (let i = 0, j = 1; i < 9; i++, j++) {
        if ((i === 0 || i === 2 || i === 4 || i === 7) && nArray[i] === 1) {
            nArray[j] = 10 + nArray[j];
            nArray[i] = 0;
        }
    }

    let result = '';
    for (let i = 0; i < 9; i++) {
        const value = i === 0 || i === 2 || i === 4 || i === 7 ? nArray[i] * 10 : nArray[i];
        if (value !== 0) {
            result += `${words[value]} `;
        }
        if ((i === 1 && value !== 0) || (i === 0 && value !== 0 && nArray[i + 1] === 0)) {
            result += 'Crores ';
        }
        if ((i === 3 && value !== 0) || (i === 2 && value !== 0 && nArray[i + 1] === 0)) {
            result += 'Lakhs ';
        }
        if ((i === 5 && value !== 0) || (i === 4 && value !== 0 && nArray[i + 1] === 0)) {
            result += 'Thousand ';
        }
        if (i === 6 && value !== 0 && nArray[i + 1] !== 0 && nArray[i + 2] !== 0) {
            result += 'Hundred and ';
        } else if (i === 6 && value !== 0) {
            result += 'Hundred ';
        }
    }

    return result.replace(/\s+/g, ' ').trim();
}

export default function DataTablePrint({ onClose, student, templates = [], termNames = [] }: DataTablePrintProps) {
    const printRef = useRef<HTMLDivElement>(null);
    const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');

    const selectedTemplate = useMemo(
        () => templates.find((tpl) => String(tpl.iseS_Id) === selectedTemplateId),
        [templates, selectedTemplateId]
    );

    const compiledTemplateHtml = useMemo(() => {
        if (!selectedTemplate || !student) return '';
        const rawBody = selectedTemplate.iseS_MailBody || selectedTemplate.iseS_MailHTMLTemplate || '';
        const words = amountInWords(Number(student.totalAmount || 0));
        const termsText = termNames.join(' ,');

        return rawBody
            .replace(/\[FATHERNAME\]/gi, student.fatherName || '')
            .replace(/\[ADDRESS\]/gi, student.address || '')
            .replace(/\[ADMNO\]/gi, student.regNo || '')
            .replace(/\[NAME\]/gi, student.studentName || '')
            .replace(/\[CLASS\]/gi, student.class || '')
            .replace(/\[AMOUNT\]/gi, String(student.totalAmount ?? 0))
            .replace(/\[CONTACTNO\]/gi, student.mobileNo || '')
            .replace(/\[AMOUNTINWORDS\]/gi, words)
            .replace(/\[TERMNAME\]/gi, termsText);
    }, [selectedTemplate, student, termNames]);

    const handlePrint = () => {
        if (!printRef.current) return;

        const printWindow = window.open('', '_blank', 'width=900,height=700');
        if (!printWindow) {
            alert('Please allow popups to print');
            return;
        }

        const contentToPrint = printRef.current.innerHTML;
        printWindow.document.open();
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
                <head>
                    <title>Fee Defaulter Notice</title>
                    <style>
                        body { font-family: 'Times New Roman', Times, serif; margin: 20px; }
                        table { width: 100%; border-collapse: collapse; }
                        @page { margin: 15mm; }
                    </style>
                </head>
                <body>
                    ${contentToPrint}
                    <script>
                        window.onload = function() {
                            setTimeout(function() {
                                window.focus();
                                window.print();
                            }, 200);
                        };
                        window.onafterprint = function() {
                            window.close();
                        };
                    </script>
                </body>
            </html>
        `);
        printWindow.document.close();
    };

    return (
        <div className='fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/30 pt-[10vh]'>
            <div className='relative mx-auto my-8 w-[75%] max-w-4xl rounded-2xl bg-white p-6 shadow-xl'>
                {/* Header Section */}
                <div className='mb-6 flex items-center justify-between'>
                    <Button
                        type='button'
                        variant='outline'
                        onClick={handlePrint}
                        disabled={!compiledTemplateHtml}
                        className='w-fit shadow-md transition-all duration-200 hover:scale-105 hover:shadow-lg'>
                        Print
                    </Button>
                    <Button
                        type='button'
                        variant='secondary'
                        onClick={onClose}
                        className='w-fit shadow-md transition-all duration-200 hover:scale-105 hover:shadow-lg'>
                        Close
                    </Button>
                </div>

                {/* Email Template Selector */}
                <div className='mb-8'>
                    <div className='flex items-center justify-center gap-4'>
                        <Label className='w-48 text-right font-medium'>
                            Email Template: <span className='text-red-500'>*</span>
                        </Label>
                        <div className='w-48 flex-1'>
                            <Select value={selectedTemplateId} onValueChange={setSelectedTemplateId}>
                                <SelectTrigger className='w-full'>
                                    <SelectValue placeholder={templates.length > 0 ? 'Select Email Template' : 'No templates available'} />
                                </SelectTrigger>
                                <SelectContent>
                                    {templates.map((item) => (
                                        <SelectItem key={item.iseS_Id} value={String(item.iseS_Id)}>
                                            {item.iseS_Template_Name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* Template Preview */}
                <div className='rounded-lg border border-gray-200 bg-gray-50 p-8'>
                    {compiledTemplateHtml ? (
                        <div
                            ref={printRef}
                            className='bg-white p-6 text-gray-800'
                            // biome-ignore lint/security/noDangerouslySetInnerHtml: Backend email template HTML bound for print preview
                            dangerouslySetInnerHTML={{ __html: compiledTemplateHtml }}
                        />
                    ) : (
                        <div className='py-8 text-center text-gray-500 text-sm'>
                            {templates.length > 0
                                ? 'Select an email template above to preview and print.'
                                : 'No email templates returned from the server.'}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
