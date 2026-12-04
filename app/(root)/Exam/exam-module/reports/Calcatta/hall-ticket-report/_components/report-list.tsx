'use client';

import { Card, CardContent } from '@/components/ui/card';
import { format, isValid } from 'date-fns';
import type { RefObject } from 'react';

type ReportRecord = Record<string, unknown>;

interface ReportListProps {
    data: ReportRecord;
    params: ReportRecord;
    printRef: RefObject<HTMLDivElement>;
}

const isRecord = (value: unknown): value is ReportRecord => typeof value === 'object' && value !== null && !Array.isArray(value);

const getRecords = (value: unknown): ReportRecord[] => (Array.isArray(value) ? value.filter(isRecord) : []);

const getText = (...values: unknown[]): string => {
    const value = values.find((item) => item !== null && item !== undefined && item !== '');
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
};

const formatExamDate = (value: unknown, dateFormat: string): string => {
    if (typeof value !== 'string' && typeof value !== 'number' && !(value instanceof Date)) return '';
    const date = value instanceof Date ? value : new Date(value);
    if (!isValid(date)) return dateFormat === 'dd-MM-yyyy' ? String(value) : '';
    return format(date, dateFormat);
};

export const ReportList = ({ data, params, printRef }: ReportListProps) => {
    const mainList = getRecords(data.datareport ?? data.main_list ?? data.studentlist);
    const subList = getRecords(data.subarray ?? data.sublist);
    const institute = getRecords(data.institute ?? data.institute_list);
    const imgname =
        getText(institute[0]?.mI_Logo, institute[0]?.MI_Logo) ||
        'https://vapsclg.blob.core.windows.net/files/3/InstitutionLogo/0bc0182b-383b-4c80-9247-a24e5f4aa3aa.jpg';
    const examname = getText(params.examname, data.examname);
    const accyear = getText(params.selectedYear, data.accyear);

    if (mainList.length === 0) {
        return (
            <Card className='mt-6'>
                <CardContent className='flex h-40 items-center justify-center p-6'>
                    <p className='text-gray-500'>No records found for the selected criteria.</p>
                </CardContent>
            </Card>
        );
    }

    const getStudentSubjects = (student: ReportRecord) => {
        const studentId = student.amsT_Id ?? student.AMST_Id;
        return subList.filter((subject) => Number(subject.amsT_Id ?? subject.AMST_Id) === Number(studentId));
    };

    return (
        <Card className='mt-6'>
            <div className='no-print border-b px-6 py-3'>
                <h3 className='font-semibold text-lg'>Hall Ticket Report</h3>
            </div>

            <CardContent className='overflow-auto p-4 sm:p-6'>
                <div ref={printRef} className='print-container bg-white'>
                    {mainList.map((student, studentIndex) => {
                        const subjects = getStudentSubjects(student);
                        const studentName = getText(student.amsT_FirstName, student.studentName, student.AMST_FirstName);
                        const photo = getText(student.amsT_Photoname, student.AMST_Photoname);

                        return (
                            <section
                                key={getText(student.amsT_Id, student.AMST_Id) || studentIndex}
                                className='mb-8 break-inside-avoid bg-white pb-4'>
                                {imgname && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={imgname} alt='School logo' className='mb-4 max-h-40 w-full object-contain' />
                                )}

                                <div className='mb-6 text-center font-semibold'>
                                    <p className='mb-1'>{[examname, accyear].filter(Boolean).join(' - ')}</p>
                                    <p>HALL TICKET</p>
                                </div>

                                <div className='mb-3 flex items-start justify-between gap-4 text-sm'>
                                    <div className='space-y-2'>
                                        <p>
                                            <span className='inline-block w-28'>Register no.</span>:&nbsp;
                                            {getText(student.ettS_SessionName, student.ehT_HallTicketNo, student.amsT_AdmNo, student.AMST_AdmNo)}
                                        </p>
                                        <p>
                                            <span className='inline-block w-28'>Student Name</span>:&nbsp;{studentName}
                                        </p>
                                        <p>
                                            <span className='inline-block w-28'>Class/Section</span>:&nbsp;
                                            {[
                                                getText(student.asmcL_ClassName, student.ASMCL_ClassName),
                                                getText(student.asmC_SectionName, student.ASMS_SectionName)
                                            ]
                                                .filter(Boolean)
                                                .join(' ')}
                                        </p>
                                    </div>

                                    {photo ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={photo} alt={studentName || 'Student'} className='h-20 w-20 object-cover sm:h-24 sm:w-24' />
                                    ) : (
                                        <div className='flex h-20 w-20 items-center justify-center bg-gray-200 text-center text-gray-600 text-xs sm:h-24 sm:w-24'>
                                            No image available
                                        </div>
                                    )}
                                </div>

                                <table className='w-full border-collapse text-center text-sm'>
                                    <thead className='bg-blue-700 text-white'>
                                        <tr>
                                            <th className='border border-gray-300 p-2'>Subjects</th>
                                            <th className='border border-gray-300 p-2'>Date</th>
                                            <th className='border border-gray-300 p-2'>Day</th>
                                            <th className='border border-gray-300 p-2'>Timings</th>
                                            <th className='border border-gray-300 p-2'>Invigilator&apos;s Signature</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {subjects.map((subject, subjectIndex) => {
                                            const date = subject.exttS_Date ?? subject.EXTTS_Date;
                                            const startTime = getText(subject.ettS_StartTime, subject.ETTS_StartTime);
                                            const endTime = getText(subject.ettS_EndTime, subject.ETTS_EndTime);
                                            const timings =
                                                getText(subject.ettS_Session, subject.sessionName, subject.timing) ||
                                                [startTime, endTime].filter(Boolean).join(' - ');

                                            return (
                                                <tr key={getText(subject.exttS_Id, subject.EXTTS_Id) || subjectIndex}>
                                                    <td className='border border-gray-300 p-2'>
                                                        {getText(subject.ismS_SubjectName, subject.ISMS_SubjectName)}
                                                    </td>
                                                    <td className='border border-gray-300 p-2'>{formatExamDate(date, 'dd-MM-yyyy')}</td>
                                                    <td className='border border-gray-300 p-2'>{formatExamDate(date, 'EEEE')}</td>
                                                    <td className='border border-gray-300 p-2'>{timings}</td>
                                                    <td className='border border-gray-300 p-2' />
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </section>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
};
