'use client';

import { CollapsibleSection } from '@/components/ui/form/collapsible-section';

import { getExamReport } from '@/server/exam/exam-module/reports/MES/mes-progresscardreport';
import { getMasterInstitution } from '@/server/exam/exam-module/reports/vvehpc_exam-report-card';
import type { IMasterInstitution, Institution } from '@/types/exam/exam-module/report';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import MESProgressCardForm from './_components/add-form';
import MESProgressCardReport from './_components/mes-progresscard-report';

export default function MESProgressCardReportPage() {
    const [reportData, setReportData] = useState<any[]>([]);
    const [saveList, setSaveList] = useState<any[]>([]);
    const [workAttendance, setWorkAttendance] = useState<any[]>([]);
    const [presentAttendance, setPresentAttendance] = useState<any[]>([]);
    const [promotionRemarks, setPromotionRemarks] = useState<any[]>([]);
    const [examName, setExamName] = useState<string>('');
    const [examCode, setExamCode] = useState<string>('');
    const [year, setYear] = useState<string>('');
    const [isReportVisible, setIsReportVisible] = useState(false);
    const [institution, setInstitution] = useState<IMasterInstitution | Institution | null>();
    const printRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const fetchInstitution = async () => {
            try {
                const institution_res = await getMasterInstitution();
                const { data: institution_data } = institution_res;
                setInstitution(institution_data);
            } catch (error) {
                console.error('Error fetching institution:', error);
            }
        };
        fetchInstitution();
    }, []);

    useEffect(() => {
        if (isReportVisible && printRef.current) {
            printRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, [isReportVisible]);

    const handleReportSuccess = async (payload: any) => {
        try {
            console.log('MES Report Payload', payload);

            const res = await getExamReport(payload).catch((err) => {
                console.warn('getExamReport error:', err);
                return null;
            });
            

            console.log('MES Report Response:', res);

            const rawData = res?.data;
            const allRows: any[] = Array.isArray(rawData?.list)
                ? rawData.list
                : Array.isArray(rawData)
                    ? rawData
                    : [];

            if (!allRows.length) {
                setReportData([]);
                setSaveList([]);
                setWorkAttendance([]);
                setPresentAttendance([]);
                setPromotionRemarks([]);
                toast.error(res?.message || 'No records found for the selected criteria');
                setIsReportVisible(false);
                return;
            }

            // Map unique students and subject marks from data.list
            const studentMap = new Map<number, any>();
            const validSaveList: any[] = [];

            allRows.forEach((row: any) => {
                const studentId = Number(row.amsT_Id ?? row.AMST_Id);
                if (!studentId) return;

                const isScholastic = row.eyceS_AplResultFlg === true || row.eyceS_AplResultFlg === 'true';

                if (!studentMap.has(studentId)) {
                    studentMap.set(studentId, {
                        ...row,
                        amsT_Id: studentId,
                        amsT_FirstName: row.amsT_FirstName || row.AMST_FirstName || '',
                        amsT_FatherName: row.amsT_FatherName || row.AMST_FatherName || '',
                        amsT_DOB: row.amsT_DOB || row.AMST_DOB || null,
                        amsT_RegistrationNo: row.amsT_RegistrationNo || row.AMST_RegistrationNo || '',
                        amsT_Photoname: row.amsT_Photoname || row.AMST_Photoname || '',
                        asmcL_ClassName: row.asmcL_ClassName || row.ASMCL_ClassName || payload?.selectedClassName || '',
                        amaY_RollNo: row.amaY_RollNo ?? row.AMAY_RollNo ?? '',
                        amsT_AdmNo: String(row.amsT_AdmNo ?? row.AMST_AdmNo ?? ''),
                        asmC_SectionName: row.asmC_SectionName || row.ASMC_SectionName || payload?.selectedSectionName || '',
                        asA_ClassHeld: row.asA_ClassHeld ?? row.ASA_ClassHeld ?? null,
                        asA_Class_Attended: row.asA_Class_Attended ?? row.ASA_Class_Attended ?? null,
                        stu_grandmin_marks: row.stu_grandmin_marks ?? null,
                        estmP_TotalMaxMarks: row.estmP_TotalMaxMarks ?? row.ESTMP_TotalMaxMarks ?? 0,
                        estmP_TotalObtMarks: row.estmP_TotalObtMarks ?? row.ESTMP_TotalObtMarks ?? 0,
                        estmP_TotalGrade: row.estmP_TotalGrade || row.ESTMP_TotalGrade || '',
                        estmP_Percentage: row.estmP_Percentage ?? row.ESTMP_Percentage ?? 0,
                        estmP_Result: row.estmP_Result || row.ESTMP_Result || '',
                        estmP_ClassRank: row.estmP_ClassRank ?? null,
                        estmP_SectionRank: row.estmP_SectionRank ?? null,
                        emE_ExamName: row.emE_ExamName || row.EME_ExamName || payload?.selectedExamName || '',
                        asmaY_Year: row.asmaY_Year || row.ASMAY_Year || payload?.selectedYearName || ''
                    });
                }

                // Add unique subject marks for this student
                const subjectId = row.ismS_Id ?? row.ISMS_Id;
                const subjectName = row.ismS_SubjectName || row.ISMS_SubjectName || row.subjectName;

                if (subjectName) {
                    const isDuplicate = validSaveList.some(
                        (existing: any) =>
                            existing.amsT_Id === studentId &&
                            (subjectId ? existing.ismS_Id === subjectId : existing.ismS_SubjectName === subjectName)
                    );

                    if (!isDuplicate) {
                        validSaveList.push({
                            ...row,
                            amsT_Id: studentId,
                            ismS_Id: subjectId,
                            ismS_SubjectName: subjectName,
                            ismS_SubjectCode: row.ismS_SubjectCode || '',
                            eyceS_AplResultFlg: isScholastic,
                            eyceS_MarksDisplayFlg: row.eyceS_MarksDisplayFlg === true || row.eyceS_MarksDisplayFlg === 'true',
                            eyceS_GradeDisplayFlg: row.eyceS_GradeDisplayFlg === true || row.eyceS_GradeDisplayFlg === 'true',
                            eyceS_SubjectOrder: Number(row.eyceS_SubjectOrder ?? row.EYCES_SubjectOrder ?? 9999),
                            eyceS_MinMarks: row.eyceS_MinMarks ?? row.EYCES_MinMarks ?? 0,
                            eyceS_MaxMarks: row.eyceS_MaxMarks ?? row.EYCES_MaxMarks ?? row.estmpS_MaxMarks ?? 0,
                            estmpS_MaxMarks: row.estmpS_MaxMarks ?? row.ESTMPS_MaxMarks ?? 0,
                            estmpS_ObtainedMarks: row.estmpS_ObtainedMarks ?? row.ESTMPS_ObtainedMarks ?? null,
                            estmpS_ObtainedGrade: row.estmpS_ObtainedGrade ?? row.ESTMPS_ObtainedGrade ?? '',
                            estmpS_PassFailFlg: row.estmpS_PassFailFlg ?? row.ESTMPS_PassFailFlg ?? ''
                        });
                    }
                }
            });

            // Sort subjects in ascending subject order (API returns descending)
            validSaveList.sort((a, b) => (a.eyceS_SubjectOrder ?? 9999) - (b.eyceS_SubjectOrder ?? 9999));

            const selectedStudentIds: number[] = (payload?.selectedStudents || payload?.studentList || [])
                .map((s: any) => Number(s.amsT_Id ?? s.AMST_Id))
                .filter(Boolean);

            const sortedReportList = selectedStudentIds.length
                ? selectedStudentIds
                    .map((id) => studentMap.get(id))
                    .filter((s): s is any => s !== undefined)
                : Array.from(studentMap.values());

            const reportList = sortedReportList.length > 0 ? sortedReportList : Array.from(studentMap.values());

            if (reportList.length === 0) {
                setReportData([]);
                setSaveList([]);
                setWorkAttendance([]);
                setPresentAttendance([]);
                setPromotionRemarks([]);
                toast.error('No records found for the selected criteria');
                setIsReportVisible(false);
                return;
            }

            // Use API stu_grandmin_marks when available; otherwise sum scholastic min marks
            reportList.forEach((stu: any) => {
                if (stu.stu_grandmin_marks !== null && stu.stu_grandmin_marks !== undefined) {
                    stu.estmP_MinMarks = stu.stu_grandmin_marks;
                } else {
                    let estmpS_MinMarks = 0;
                    validSaveList.forEach((dev: any) => {
                        if (stu.amsT_Id === dev.amsT_Id && dev.eyceS_AplResultFlg === true) {
                            estmpS_MinMarks += Number(dev.eyceS_MinMarks || 0);
                        }
                    });
                    stu.estmP_MinMarks = estmpS_MinMarks;
                }
            });

            setSaveList(validSaveList);
            setReportData(reportList);

            const workAtt = Array.isArray(rawData?.stud_work_attendence) ? rawData.stud_work_attendence : [];
            const presAtt = Array.isArray(rawData?.stud_present_attendence) ? rawData.stud_present_attendence : [];
            const promRem = Array.isArray(rawData?.promotion_remarks) ? rawData.promotion_remarks : [];

            setWorkAttendance(workAtt);
            setPresentAttendance(presAtt);
            setPromotionRemarks(promRem);

            if (reportList.length > 0) {
                const first = reportList[0];
                setExamName(first.emE_ExamName || payload?.selectedExamName || 'Progress Card');
                setYear(first.asmaY_Year || payload?.selectedYearName || new Date().getFullYear().toString());
                setExamCode(payload.examCode || '');
            }

            setIsReportVisible(true);
            toast.success(res?.message || `${reportList.length} progress card(s) generated successfully!`);
        } catch (e: any) {
            console.error('Error generating MES report:', e);
            toast.error(e?.message || 'Error generating report');
            setIsReportVisible(false);
        }
    };

    return (
        <div className='container mx-auto space-y-6 p-4'>
            <CollapsibleSection title='Progress Card Report' defaultOpen>
                <MESProgressCardForm onSuccess={handleReportSuccess} />
            </CollapsibleSection>

            {isReportVisible && (
                <div ref={printRef}>
                    <CollapsibleSection title='Progress Cards Report' defaultOpen>
                        <MESProgressCardReport
                            reportData={reportData}
                            saveList={saveList}
                            workAttendance={workAttendance}
                            presentAttendance={presentAttendance}
                            promotionRemarks={promotionRemarks}
                            examName={examName}
                            examCode={examCode}
                            year={year}
                            institution={institution}
                        />
                    </CollapsibleSection>
                </div>
            )}
        </div>
    );
}