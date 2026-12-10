'use client';

import { format } from 'date-fns';

import { getStatusBadge } from '@/components/extras/helpers/helper';
import { Button } from '@/components/ui/button';
import { DataTableColumnHeader } from '@/components/ui/data-table-column-header';
import { useFormContext } from '@/components/ui/form/form-provider';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, Edit } from 'lucide-react';

import { ROLES } from '@/constants';

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';

import { useStudentAdmissionFormById } from '@/hooks/admission/admissionForm';
import type { IadmissionStudentApplicationList } from '@/types/admission/admission';
import { toast } from 'sonner';
import { firstNonEmptyArray } from './application-form-helper';
import StudentProfileDialog from './student-profile-dialog';
import DeleteMasterClassForm from './toggle-form';

const StudentProfileCell = ({ row }: { row: any }) => {
    const [isOpen, setIsOpen] = useState(false);
    const rowData = row.original as any;
    const amstId = rowData?.amsT_Id || rowData?.AMST_Id || rowData?.amst_id || rowData?.id || 0;
    const asmclId = rowData?.asmcL_Id || rowData?.ASMCL_Id || rowData?.asmcl_id || rowData?.classId || 0;
    const asmsId = rowData?.asmS_Id || rowData?.ASMS_Id || rowData?.asms_id || rowData?.sectionId || 0;

    return (
        <>
            <div className='cursor-pointer font-medium text-blue-600 hover:underline' onClick={() => setIsOpen(true)}>
                {row.getValue('studentName') ?? 'N.A'}
            </div>
            {isOpen && (
                <StudentProfileDialog
                    amstId={amstId}
                    asmclId={asmclId}
                    asmsId={asmsId}
                    studentData={rowData}
                    isOpen={isOpen}
                    onClose={() => setIsOpen(false)}
                />
            )}
        </>
    );
};

export const studentApplicationColumns: ColumnDef<IadmissionStudentApplicationList>[] = [
    {
        accessorKey: 'amsT_Id',
        header: ({ column }) => <DataTableColumnHeader className='w-full pl-6 font-bold text-blue-600' column={column} title='Sl.No' />,
        cell: ({ row, table }) => {
            const pageIndex = table.getState().pagination.pageIndex;
            const pageSize = table.getState().pagination.pageSize;
            const continuousIndex = pageIndex * pageSize + row.index + 1;
            return <div className='w-full pl-6'>{continuousIndex}</div>;
        },
        enableSorting: true,
        enableHiding: false
    },
    //   {
    //     accessorKey: 'amsT_Id',
    //     header: ({ column }) => <DataTableColumnHeader column={column} title='Name/view Profile' />,
    //     cell: ({ row }) => <div>{row.getValue('amsT_Id') ?? 'N.A'}</div>,
    //     enableSorting: true,
    //     enableHiding: true
    // },
    {
        accessorKey: 'studentName',
        header: ({ column }) => <DataTableColumnHeader className='font-bold text-blue-600' column={column} title='Name/view Profile' />,
        cell: ({ row }) => <StudentProfileCell row={row} />,
        enableSorting: true,
        enableHiding: true
    },
    {
        accessorKey: 'className',
        header: ({ column }) => <DataTableColumnHeader className='font-bold text-blue-600' column={column} title='Class' />,
        cell: ({ row }) => <div>{row.getValue('className')}</div>,
        enableSorting: true,
        enableHiding: true
    },
    {
        accessorKey: 'sectionName',
        header: ({ column }) => <DataTableColumnHeader className='font-bold text-blue-600' column={column} title='Section' />,
        cell: ({ row }) => <div>{(row.original as any).sectionName || (row.original as any).section || ''}</div>,
        enableSorting: true,
        enableHiding: true
    },

    {
        accessorKey: 'admissionDate',
        header: ({ column }) => <DataTableColumnHeader className='font-bold text-blue-600' column={column} title='Date' />,
        cell: ({ row }) => {
            const dateValue = row.getValue('admissionDate');
            if (!dateValue) return <div>N.A</div>;
            try {
                return <div>{format(new Date(dateValue as string | number | Date), 'dd-MM-yyyy')}</div>;
            } catch (e) {
                return <div>{String(dateValue)}</div>;
            }
        },
        enableSorting: true,
        enableHiding: true
    },
    {
        accessorKey: 'gender',
        header: ({ column }) => <DataTableColumnHeader className='font-bold text-blue-600' column={column} title='Gender' />,
        cell: ({ row }) => <div>{row.getValue('gender')}</div>,
        enableSorting: true,
        enableHiding: true
    },

    //  {
    //         accessorKey: 'registrationNo',
    //         header: ({ column }) => <DataTableColumnHeader className='text-nowrap font-bold text-blue-600' column={column} title='Reg.No.' />,
    //         cell: ({ row }) => <div>{row.getValue('registrationNo')}</div>,
    //         enableSorting: false,
    //         enableHiding: true
    //     },
    {
        accessorKey: 'admissionNo',
        header: ({ column }) => <DataTableColumnHeader className='text-nowrap font-bold text-blue-600' column={column} title='Adm.No.' />,
        cell: ({ row }) => <div>{row.getValue('admissionNo')}</div>,
        enableSorting: false,
        enableHiding: true
    },
    {
        accessorKey: 'emailId',
        header: ({ column }) => <DataTableColumnHeader className='text-nowrap font-bold text-blue-600' column={column} title='Email Id' />,
        cell: ({ row }) => <div>{row.getValue('emailId')}</div>,
        enableSorting: false,
        enableHiding: true
    },
    {
        accessorKey: 'status',
        header: ({ column }) => <DataTableColumnHeader className='text-nowrap font-bold text-blue-600' column={column} title='Status' />,
        cell: ({ row }) => {
            const raw = row.original as any;
            const rawStatus = raw?.status ?? raw?.Status;
            let statusText: string | null = null;

            if (typeof rawStatus === 'string' && rawStatus.trim() !== '') {
                statusText = rawStatus.trim();
            } else if (typeof raw?.isActive === 'boolean') {
                statusText = raw.isActive ? 'Active' : 'Inactive';
            } else if (typeof raw?.activeFlag === 'boolean') {
                statusText = raw.activeFlag ? 'Active' : 'Inactive';
            }

            if (!statusText) return <div>N.A</div>;
            return <div className='text-nowrap'>{getStatusBadge(statusText)}</div>;
        },
        enableSorting: false,
        enableHiding: true
    },
    {
        accessorKey: 'mobileNo',
        header: ({ column }) => <DataTableColumnHeader className='text-nowrap font-bold text-blue-600' column={column} title='Mobile No' />,
        cell: ({ row }) => <div>{row.getValue('mobileNo')}</div>,
        enableSorting: false,
        enableHiding: true
    },
    // {
    //     accessorKey: 'isActive',
    //     header: ({ column }) => <DataTableColumnHeader className='text-nowrap' column={column} title='Status.' />,
    //     cell: ({ row }) => <div>{row.getValue('isActive')}</div>,
    //     enableSorting: false,
    //     enableHiding: true
    // },
    {
        accessorKey: 'studentPhotoUrl',
        header: ({ column }) => <DataTableColumnHeader className='text-nowrap font-bold text-blue-600' column={column} title='Photo' />,
        cell: ({ row }) => {
            const photo = row.getValue('studentPhotoUrl') as string | null;

            const handleDownload = async () => {
                if (!photo) {
                    toast.error('No photo available to download');
                    return;
                }

                try {
                    const res = await fetch(photo);
                    if (!res.ok) throw new Error('Network response was not ok');
                    const blob = await res.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    const filename = photo.split('/').pop()?.split('?')[0] || 'photo.jpg';
                    a.href = url;
                    a.download = filename;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    URL.revokeObjectURL(url);
                } catch (err) {
                    // eslint-disable-next-line no-console
                    console.error('Download failed', err);
                    toast.error('Unable to download photo');
                }
            };

            return (
                <div className='flex items-center gap-2'>
                    <div className='h-10 w-10 overflow-hidden rounded-full border border-gray-200 bg-gray-100'>
                        {photo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={photo} alt='Student' className='h-full w-full object-cover' />
                        ) : (
                            <div className='flex h-full w-full items-center justify-center bg-gray-100 text-muted-foreground text-xs'>
                                N/A
                            </div>
                        )}
                    </div>
                    <div>
                        <Button type='button' variant='ghost' size='sm' onClick={handleDownload} className='p-1'>
                            <Download className='h-4 w-4' />
                        </Button>
                    </div>
                </div>
            );
        },
        enableSorting: false,
        enableHiding: true
    },

    {
        id: 'actions',
        header: ({ column }) => <DataTableColumnHeader className='text-center font-bold text-blue-600' column={column} title='Actions' />,
        accessorFn: (row: any) => {
            return row;
        },
        enableHiding: false,
        enableSorting: false,
        cell: ({ cell }: { cell: any }) => {
            const { openEditForm } = useFormContext<IadmissionStudentApplicationList>();
            const session = useSession();
            const [amstId, setAmstId] = useState<number>(0);

            const {
                data: applicationFormDetails,
                isLoading: applicationFormDetailsLoading,
                isFetching: applicationFormDetailsFetching,
                error: applicationFormError
            } = useStudentAdmissionFormById(amstId);

            useEffect(() => {
                // Avoid forcing a full page reload when session role is temporarily undefined.
                // Session lifecycle should be handled elsewhere; do nothing here.
            }, [session?.data?.role]);

            // Trigger form open when applicationFormDetails is loaded
            useEffect(() => {
                if (applicationFormError) {
                    console.error('Failed to fetch application details:', applicationFormError);
                    toast.error('Unable to fetch application details');
                    setAmstId(0);
                    return;
                }

                if (amstId && applicationFormDetails?.data && !applicationFormDetailsLoading && !applicationFormDetailsFetching) {
                    try {
                        const resp = applicationFormDetails.data;

                        // If backend returned a "full" structured object (firstTab/secondTab/thirdTab...)
                        // merge those tabs into a single student payload so the edit form can autofill.
                        const hasTabbed = Boolean(
                            (resp && (resp.firstTab || resp.secondTab || resp.thirdTab)) ||
                                (resp?.data && (resp.data.firstTab || resp.data.secondTab || resp.data.thirdTab))
                        );

                        let payload: any;

                        if (hasTabbed) {
                            // support both shapes: resp itself has tabs, or resp.data has tabs
                            const src = resp.firstTab ? resp : resp.data ? resp.data : resp;
                            const combined = {
                                ...(src.firstTab || {}),
                                ...(src.secondTab || {}),
                                ...(src.thirdTab || {}),
                                ...(src.fourthTab || {}),
                                ...(src.fifthTab || {}),
                                ...(src.lastTab || {}),
                                amsT_Id: src.firstTab?.amsT_Id ?? src.amsT_Id ?? 0
                            };

                            payload = {
                                ...combined,
                                asmaY_Id:
                                    combined.asmaY_Id ??
                                    combined.ASMAY_Id ??
                                    combined.asmay_Id ??
                                    combined.asmay_id ??
                                    src.asmaY_Id ??
                                    src.ASMAY_Id ??
                                    src.asmay_Id ??
                                    src.asmay_id ??
                                    resp.asmaY_Id ??
                                    resp.ASMAY_Id ??
                                    resp.asmay_Id ??
                                    resp.asmay_id,
                                asmaY_Year:
                                    combined.asmaY_Year ??
                                    combined.ASMAY_Year ??
                                    combined.asmay_Year ??
                                    combined.asmay_year ??
                                    combined.academic_year ??
                                    src.asmaY_Year ??
                                    src.ASMAY_Year ??
                                    src.asmay_year ??
                                    src.academic_year ??
                                    resp.asmaY_Year ??
                                    resp.ASMAY_Year ??
                                    resp.asmay_year ??
                                    resp.academic_year,
                                // normalized arrays expected by update-form.tsx
                                adm_M_Student_EmailIdDTO:
                                    src.firstTab?.emailIds ||
                                    src.emailIds ||
                                    src.adm_M_Student_EmailIdDTO ||
                                    combined.adm_M_Student_EmailIdDTO ||
                                    [],
                                mobileNos: firstNonEmptyArray(src.firstTab?.mobileNos, src.mobileNos, combined.mobileNos),

                                // Explicit mapping for critical fields known to have variation across endpoints
                                amsT_MobileNo:
                                    combined.amsT_MobileNo ??
                                    combined.mobileNo ??
                                    combined.mobile_No ??
                                    combined.amsT_Mobile_No ??
                                    src.firstTab?.amsT_MobileNo ??
                                    src.firstTab?.mobileNo ??
                                    '',
                                amsT_emailId:
                                    combined.amsT_emailId ??
                                    combined.emailId ??
                                    combined.email_Id ??
                                    combined.amsT_Email_Id ??
                                    src.firstTab?.amsT_emailId ??
                                    src.firstTab?.emailId ??
                                    '',
                                amsT_Sex: combined.amsT_Sex ?? combined.gender ?? combined.sex ?? '',
                                studentCategoryId: combined.studentCategoryId ?? combined.amC_Id ?? combined.imcC_Id ?? 0,
                                amC_Id: combined.amC_Id ?? combined.studentCategoryId ?? combined.imcC_Id ?? 0,
                                amsT_AadharNo:
                                    combined.amsT_AadharNo ?? combined.aadharNo ?? combined.aadhar_No ?? combined.amsT_Aadhar_No ?? '',
                                amsT_DOB: combined.amsT_DOB ?? combined.dob ?? combined.dateOfBirth ?? combined.pasR_DOB ?? null,
                                amsT_Date: combined.amsT_Date ?? combined.admissionDate ?? combined.date ?? null,

                                previousSchools: (
                                    src.fourthTab?.previousSchools ||
                                    src.previousSchools ||
                                    src.previous_schools ||
                                    src.previousSchoolDetails ||
                                    combined.previousSchools ||
                                    []
                                ).map((ps: any) => ({
                                    amstpS_Id: ps?.amstpS_Id ?? ps?.id ?? '',
                                    schoolName: ps.schoolName ?? ps.pasrpS_PrvSchoolName ?? ps.pasrS_SchoolName ?? '',
                                    schoolType: String(ps.schoolType ?? ''),
                                    class: String((ps.class || ps.classId) ?? ''),
                                    percentage: ps.percentage ?? ps.pasrpS_PreviousPer ?? '',
                                    grade: ps.grade ?? ps.pasrpS_PreviousGrade ?? '',
                                    passedYear: ps.passedYear ? Number(ps.passedYear) : 0,
                                    country: String(ps.country ?? ''),
                                    state: String(ps.state ?? ''),
                                    address: ps.address ?? ps.pasrpS_Address ?? '',
                                    leftReason: ps.leftReason ?? ps.pasrpS_LeftReason ?? '',
                                    medium: ps.medium ?? '',
                                    tcNumber: ps.tcNumber ?? ps.pasrpS_TcNo ?? '',
                                    tcDate: ps.tcDate ? (ps.tcDate instanceof Date ? ps.tcDate.toISOString() : String(ps.tcDate)) : ''
                                })),
                                siblings: (
                                    src.fourthTab?.siblings ||
                                    src.siblings ||
                                    src.student_siblings ||
                                    src.siblingsDetails ||
                                    combined.siblings ||
                                    []
                                ).map((s: any) => ({
                                    ...s,
                                    amsts_Id: s?.amstS_Id ?? s?.amsts_Id ?? s?.id ?? 0
                                })),
                                guardian: (src.guardians || src.guardian || src.guardiansDetails || combined.guardian || []).map(
                                    (g: any) => ({
                                        ...g,
                                        guardian_Id: g?.guardian_Id ?? g?.guardianId ?? g?.id ?? null
                                    })
                                ),
                                selectedSourceDetails: (
                                    src.fourthTab?.selectedSourceDetails ||
                                    src.selectedSource ||
                                    src.student_sources ||
                                    combined.selectedSourceDetails ||
                                    []
                                )
                                    .filter(Boolean)
                                    .map((s: any) => ({
                                        pamS_Id: String(s?.pamS_Id),
                                        pamS_SourceName: s.pamS_SourceName || s.name || ''
                                    })),
                                selectedRefrenceDetails: (
                                    src.selectedRefrenceDetails ||
                                    src.selectedReference ||
                                    src.student_refrences ||
                                    combined.selectedRefrenceDetails ||
                                    []
                                )
                                    .filter(Boolean)
                                    .map((r: any) => ({
                                        pamR_Id: String(r?.pamR_Id),
                                        pamR_ReferenceName: r.pamR_ReferenceName || r.name || ''
                                    })),
                                selectedDocuments: (() => {
                                    const rawList = firstNonEmptyArray(
                                        src.lastTab?.student_Documents,
                                        src.lastTab?.Student_Documents,
                                        src.lastTab?.student_documents,
                                        src.lastTab?.studentDocuments,
                                        src.lastTab?.selectedDocuments,
                                        src.student_Documents,
                                        src.Student_Documents,
                                        src.student_documents,
                                        src.studentDocuments,
                                        src.selectedDocuments,
                                        combined.student_Documents,
                                        combined.Student_Documents,
                                        combined.student_documents,
                                        combined.studentDocuments,
                                        combined.selectedDocuments,
                                        resp.student_Documents,
                                        resp.Student_Documents,
                                        resp.student_documents,
                                        resp.studentDocuments,
                                        resp.selectedDocuments,
                                        src.lastTab?.documentList,
                                        src.lastTab?.DocumentList,
                                        src.documentList,
                                        src.DocumentList,
                                        combined.documentList,
                                        combined.DocumentList,
                                        resp.documentList,
                                        resp.DocumentList
                                    );
                                    return rawList.filter(Boolean).map((d: any) => ({
                                            pasrD_Id: d?.pasrD_Id ?? d?.amstD_Id ?? d?.AMSTD_Id ?? 0,
                                            pasR_Id: d?.pasR_Id ?? d?.amsT_Id ?? d?.AMST_Id ?? 0,
                                            amsmD_Id: Number(d?.amsmD_Id ?? d?.AMSMD_Id ?? d?.id ?? 0),
                                            document_Path:
                                                d?.document_Path ??
                                                d?.Document_Path ??
                                                d?.amstD_DOC_Path ??
                                                d?.AMSTD_DOC_Path ??
                                                d?.documentPath ??
                                                d?.path ??
                                                '',
                                            documentName:
                                                d?.documentName ??
                                                d?.AMSMD_DocumentName ??
                                                d?.amsmD_DocumentName ??
                                                d?.amstD_DOC_Name ??
                                                d?.AMSTD_DOC_Name ??
                                                ''
                                        }));
                                })(),
                                documentList: (() => {
                                    const rawList = firstNonEmptyArray(
                                        src.lastTab?.student_Documents,
                                        src.lastTab?.Student_Documents,
                                        src.lastTab?.student_documents,
                                        src.lastTab?.studentDocuments,
                                        src.lastTab?.selectedDocuments,
                                        src.student_Documents,
                                        src.Student_Documents,
                                        src.student_documents,
                                        src.studentDocuments,
                                        src.selectedDocuments,
                                        resp.student_Documents,
                                        resp.Student_Documents,
                                        resp.student_documents,
                                        resp.studentDocuments,
                                        resp.selectedDocuments,
                                        src.lastTab?.documentList,
                                        src.lastTab?.DocumentList,
                                        src.documentList,
                                        src.DocumentList,
                                        resp.documentList,
                                        resp.DocumentList
                                    );
                                    return rawList.filter(Boolean).map((d: any) => ({
                                            amsmD_Id: Number(d?.amsmD_Id ?? d?.AMSMD_Id ?? d?.id ?? 0),
                                            document_Path:
                                                d?.document_Path ??
                                                d?.Document_Path ??
                                                d?.amstD_DOC_Path ??
                                                d?.AMSTD_DOC_Path ??
                                                d?.documentPath ??
                                                d?.path ??
                                                '',
                                            documentName:
                                                d?.documentName ??
                                                d?.AMSMD_DocumentName ??
                                                d?.amsmD_DocumentName ??
                                                d?.amstD_DOC_Name ??
                                                d?.AMSTD_DOC_Name ??
                                                ''
                                        }));
                                })(),
                                activities: (src.fourthTab?.activities || src.activities || combined.activities || []).map((a: any) => ({
                                    activityId: a?.activityId,
                                    isSelected: a?.isSelected ?? true
                                })),
                                sourceDetails: (src.fourthTab?.sourceDetails || src.sourceDetails || combined.sourceDetails || []).map(
                                    (s: any) => ({
                                        sourceId: s?.sourceId,
                                        isSelected: s?.isSelected ?? true
                                    })
                                )
                            };
                        } else {
                            // fallback to aggressive mapping for flat shapes
                            const student = resp?.student_details || resp || {};
                            const rawDocs = firstNonEmptyArray(
                                resp?.student_Documents,
                                resp?.Student_Documents,
                                resp?.student_documents,
                                resp?.studentDocuments,
                                resp?.selectedDocuments,
                                resp?.documentList,
                                resp?.DocumentList,
                                student?.student_Documents,
                                student?.Student_Documents,
                                student?.student_documents,
                                student?.studentDocuments,
                                student?.selectedDocuments,
                                student?.documentList,
                                student?.DocumentList
                            );
                            const mappedDocs = rawDocs.filter(Boolean).map((d: any) => ({
                                    pasrD_Id: d?.pasrD_Id ?? d?.amstD_Id ?? d?.AMSTD_Id ?? 0,
                                    pasR_Id: d?.pasR_Id ?? d?.amsT_Id ?? d?.AMST_Id ?? 0,
                                    amsmD_Id: Number(d?.amsmD_Id ?? d?.AMSMD_Id ?? d?.id ?? 0),
                                    document_Path:
                                        d?.document_Path ??
                                        d?.Document_Path ??
                                        d?.amstD_DOC_Path ??
                                        d?.AMSTD_DOC_Path ??
                                        d?.documentPath ??
                                        d?.path ??
                                        '',
                                    documentName:
                                        d?.documentName ??
                                        d?.AMSMD_DocumentName ??
                                        d?.amsmD_DocumentName ??
                                        d?.amstD_DOC_Name ??
                                        d?.AMSTD_DOC_Name ??
                                        ''
                                }));
                            payload = {
                                ...student,
                                amsT_MobileNo: student.amsT_MobileNo ?? student.mobileNo ?? student.mobile_No ?? '',
                                amsT_emailId: student.amsT_emailId ?? student.emailId ?? student.email_Id ?? '',
                                amsT_Sex: student.amsT_Sex ?? student.gender ?? student.sex ?? '',
                                studentCategoryId: student.studentCategoryId ?? student.amC_Id ?? student.imcC_Id ?? 0,
                                amC_Id: student.amC_Id ?? student.studentCategoryId ?? student.imcC_Id ?? 0,
                                adm_M_Student_EmailIdDTO:
                                    resp?.emailIds ||
                                    resp?.adm_M_Student_EmailIdDTO ||
                                    (student.amsT_emailId ? [{ amsT_emailId: student.amsT_emailId }] : []),
                                mobileNos: (() => {
                                    const savedMobiles = firstNonEmptyArray(
                                        resp?.mobileNos,
                                        resp?.adm_M_Student_MobileNoDTO,
                                        student?.mobileNos,
                                        student?.adm_M_Student_MobileNoDTO
                                    );
                                    if (savedMobiles.length > 0) return savedMobiles;

                                    const mobileNumber =
                                        student?.amsT_MobileNo ??
                                        student?.MobileNumber ??
                                        student?.mobileNo ??
                                        student?.mobileNumber;
                                    const countryCode =
                                        student?.MobileCountryCode ??
                                        student?.mobileCountryCode ??
                                        student?.amstsmS_CountryCode ??
                                        student?.AMSTSMS_CountryCode;
                                    return mobileNumber
                                        ? [
                                              {
                                                  amsT_MobileNo: mobileNumber,
                                                  ...(countryCode ? { amstsmS_CountryCode: countryCode } : {})
                                              }
                                          ]
                                        : [];
                                })(),
                                selectedDocuments: mappedDocs,
                                documentList: mappedDocs
                            };
                        }

                        // Open edit form with the flattened payload (matches update-form expectations)
                        openEditForm(payload);
                        setAmstId(0); // Reset after opening
                    } catch (error) {
                        // eslint-disable-next-line no-console
                        console.error('Error processing application details:', error);
                        toast.error('Unable to process application details');
                        setAmstId(0); // Reset on error
                    }
                }
            }, [applicationFormDetails, applicationFormDetailsLoading, applicationFormDetailsFetching, applicationFormError]);

            return (
                <div className='flex items-start justify-start gap-2'>
                    <Button
                        type='button'
                        variant='ghost'
                        size='sm'
                        disabled={applicationFormDetailsLoading || applicationFormDetailsFetching}
                        onClick={() => {
                            const rowData = cell.row.original as any;
                            // Prefer the admission's amsT_Id; fall back to common id shapes
                            const id = rowData?.amsT_Id ?? rowData?.amsTId ?? rowData?.id ?? 0;
                            if (id) {
                                setAmstId(Number(id));
                            } else {
                                toast.error('Unable to determine admission id for edit');
                            }
                        }}
                        className='w-fit p-1'>
                        {applicationFormDetailsLoading ? (
                            <span className='inline-block h-4 w-4 animate-spin rounded-full border-2 border-gray-400 border-t-transparent' />
                        ) : (
                            <Edit className='h-4 w-4' />
                        )}
                    </Button>
                    <div className='flex w-full justify-between gap-2'>
                        {session?.data?.role?.toUpperCase() === ROLES.ADMIN && <DeleteMasterClassForm row={cell.row.original} />}
                    </div>
                </div>
            );
        }
    }
];
