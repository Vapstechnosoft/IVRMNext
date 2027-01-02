'use client';

import { Button } from '@/components/ui/button';
import { DataTableColumnHeader } from '@/components/ui/data-table-column-header';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { useStudentPrintData } from '@/hooks/admission/preadmission/useTransactions';
import type { IPreadmissionDocumentView } from '@/types/admission/preadmission/transactions';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, Eye, FileText } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useReactToPrint } from 'react-to-print';
import ApplicationPrintView from './application-print-view';

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'];

function getUrlExtension(rawUrl: string): string {
    try {
        const pathname = new URL(rawUrl).pathname;
        return pathname.split('.').pop()?.toLowerCase() || '';
    } catch {
        const clean = rawUrl.split('?')[0].split('#')[0];
        return clean.split('.').pop()?.toLowerCase() || '';
    }
}

function detectMimeFromBytes(buffer: ArrayBuffer): string | null {
    const bytes = new Uint8Array(buffer);
    if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
        return 'application/pdf';
    }
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return 'image/jpeg';
    }
    if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
        return 'image/png';
    }
    if (bytes.length >= 4 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
        return 'image/gif';
    }
    if (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
    ) {
        return 'image/webp';
    }
    if (bytes.length >= 2 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
        return 'image/bmp';
    }
    return null;
}

function resolveDocumentMime(buffer: ArrayBuffer, contentTypeHeader: string | null, url: string): string {
    const sniffed = detectMimeFromBytes(buffer);
    if (sniffed) return sniffed;

    const normalizedHeader = contentTypeHeader?.split(';')[0]?.trim().toLowerCase() || '';
    if (normalizedHeader === 'application/pdf' || (normalizedHeader.startsWith('image/') && normalizedHeader !== 'image/svg+xml')) {
        return normalizedHeader;
    }

    const ext = getUrlExtension(url);
    if (ext === 'pdf') return 'application/pdf';
    if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
    if (ext === 'png') return 'image/png';
    if (ext === 'gif') return 'image/gif';
    if (ext === 'webp') return 'image/webp';
    if (ext === 'bmp') return 'image/bmp';
    return 'application/octet-stream';
}

function DocumentViewCell({ docs }: { docs: any[] }) {
    const [selectedDoc, setSelectedDoc] = useState<{ name: string; url: string } | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [previewType, setPreviewType] = useState<'image' | 'pdf' | 'unsupported' | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    useEffect(() => {
        if (!selectedDoc) {
            setPreviewUrl(null);
            setPreviewType(null);
            setErrorMessage(null);
            setIsLoading(false);
            return;
        }

        let cancelled = false;
        let createdBlobUrl: string | null = null;

        const loadPreview = async () => {
            setIsLoading(true);
            setErrorMessage(null);
            setPreviewUrl(null);
            setPreviewType(null);

            const applyBlobPreview = async (response: Response) => {
                const buffer = await response.arrayBuffer();
                const mimeType = resolveDocumentMime(buffer, response.headers.get('content-type'), selectedDoc.url);

                if (mimeType.startsWith('image/')) {
                    createdBlobUrl = URL.createObjectURL(new Blob([buffer], { type: mimeType }));
                    if (!cancelled) {
                        setPreviewUrl(createdBlobUrl);
                        setPreviewType('image');
                    }
                    return true;
                }

                if (mimeType === 'application/pdf') {
                    createdBlobUrl = URL.createObjectURL(new Blob([buffer], { type: 'application/pdf' }));
                    if (!cancelled) {
                        setPreviewUrl(`${createdBlobUrl}#toolbar=0&navpanes=0`);
                        setPreviewType('pdf');
                    }
                    return true;
                }

                if (!cancelled) {
                    setPreviewType('unsupported');
                    setErrorMessage('Preview is not available for this file type.');
                }
                return true;
            };

            try {
                // Try direct fetch first so we can render via a local blob URL (bypassing Content-Disposition: attachment)
                const directRes = await fetch(selectedDoc.url);
                if (!directRes.ok) throw new Error('Direct fetch failed');
                await applyBlobPreview(directRes);
            } catch {
                // Fallback to authenticated inline server proxy (handles CORS-blocked Azure Blob URLs)
                try {
                    const proxyRes = await fetch(`/api/document-preview?url=${encodeURIComponent(selectedDoc.url)}`);
                    if (!proxyRes.ok) throw new Error('Proxy preview failed');
                    await applyBlobPreview(proxyRes);
                } catch {
                    // Images can still render directly via <img> even without CORS
                    const ext = getUrlExtension(selectedDoc.url);
                    if (IMAGE_EXTENSIONS.includes(ext)) {
                        if (!cancelled) {
                            setPreviewUrl(selectedDoc.url);
                            setPreviewType('image');
                        }
                    } else if (!cancelled) {
                        setPreviewType('unsupported');
                        setErrorMessage('Unable to load document preview.');
                    }
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        void loadPreview();

        return () => {
            cancelled = true;
            if (createdBlobUrl) {
                URL.revokeObjectURL(createdBlobUrl);
            }
        };
    }, [selectedDoc]);

    return (
        <>
            <div className='flex flex-col gap-1'>
                {docs.map((doc: any, index: number) => {
                    const docPath = typeof doc.document_Path === 'string' ? doc.document_Path.trim() : '';
                    if (!docPath) return null;
                    const docName = doc.amsmD_DocumentName || 'Document';
                    return (
                        <button
                            key={index}
                            type='button'
                            onClick={() => setSelectedDoc({ name: docName, url: docPath })}
                            className='flex cursor-pointer items-center gap-1 text-left text-blue-600 text-xs hover:underline'>
                            <FileText className='h-3 w-3 shrink-0' /> {docName}
                        </button>
                    );
                })}
            </div>

            <Dialog open={!!selectedDoc} onOpenChange={(open) => !open && setSelectedDoc(null)}>
                <DialogContent className='flex h-[90vh] max-w-5xl flex-col overflow-hidden p-4'>
                    <DialogHeader>
                        <DialogTitle className='text-center font-bold text-lg'>{selectedDoc?.name}</DialogTitle>
                    </DialogHeader>
                    <div className='relative mt-2 flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-md border bg-gray-50'>
                        {isLoading && (
                            <div className='flex flex-col items-center gap-3'>
                                <Spinner className='bg-primary' size='lg' />
                                <p className='font-medium text-muted-foreground text-sm'>Loading document...</p>
                            </div>
                        )}
                        {!isLoading && previewType === 'image' && previewUrl && (
                            <img src={previewUrl} alt={selectedDoc?.name || 'Document'} className='max-h-full max-w-full object-contain' />
                        )}
                        {!isLoading && previewType === 'pdf' && previewUrl && (
                            <iframe src={previewUrl} title={selectedDoc?.name || 'Document'} className='h-full w-full border-0 bg-white' />
                        )}
                        {!isLoading && previewType === 'unsupported' && (
                            <p className='p-6 text-center text-muted-foreground text-sm'>{errorMessage || 'Unable to preview this document.'}</p>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}

export const documentViewReportColumns: ColumnDef<IPreadmissionDocumentView>[] = [
    {
        accessorKey: 'slNo',
        header: ({ column }) => <DataTableColumnHeader column={column} title='SL.NO' className='font-bold text-black' />,
        cell: ({ row, table }) => {
            const pageIndex = table.getState().pagination.pageIndex;
            const pageSize = table.getState().pagination.pageSize;
            return pageIndex * pageSize + row.index + 1;
        }
    },
    {
        accessorKey: 'student_photo',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Photo' className='font-bold text-black' />,
        cell: ({ row }) => {
            const photoPath = row.original.student_photo || row.original.pasR_Student_Pic_Path;
            return (
                <div className='h-10 w-10 overflow-hidden rounded-full border'>
                    <img
                        src={photoPath || '/placeholder-user.png'}
                        alt='Student'
                        className='h-full w-full object-cover'
                        onError={(e) => {
                            (e.target as HTMLImageElement).src = '/placeholder-user.png';
                        }}
                    />
                </div>
            );
        }
    },
    {
        accessorKey: 'student_name',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Name' className='font-bold text-black' />,
        cell: ({ row }) => <span className='uppercase'>{row.original.student_name}</span>
    },
    {
        accessorKey: 'pasR_RegistrationNo',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Registration No' className='font-bold text-black' />
    },
    {
        accessorKey: 'applied_class_name',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Class' className='font-bold text-black' />
    },
    {
        id: 'application_form',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Application Form' className='font-bold text-black' />,
        cell: ({ row }) => {
            const [open, setOpen] = useState(false);
            const printRef = React.useRef<HTMLDivElement>(null);

            const { data: studentDetails, isLoading } = useStudentPrintData(
                row.original.pasr_id || (row.original as any).pasR_Id,
                (row.original as any).selected_asmcL_Id || row.original.asmcl_id || 0,
                (row.original as any).selected_asmaY_Id || row.original.asmaY_Id || 0,
                (row.original as any).asmst_Id || (row.original as any).ASMST_Id || 0, // Pass ASMST_Id if available
                open // Fetch data only when the dialog is opened
            );

            const handlePrint = useReactToPrint({
                contentRef: printRef,
                documentTitle: 'Pre-Admission_Registration_Form'
            });

            return (
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogTrigger asChild>
                        <Button variant='link' className='h-auto p-0 text-blue-600 hover:underline'>
                            <Eye className='mr-1 h-4 w-4' /> View Application
                        </Button>
                    </DialogTrigger>
                    <DialogContent className='flex max-h-[90vh] max-w-4xl flex-col overflow-hidden'>
                        <DialogHeader>
                            <DialogTitle>Pre-Admission Registration Form</DialogTitle>
                        </DialogHeader>
                        <div className='flex-1 overflow-auto'>
                            {isLoading ? (
                                <div className='flex flex-col items-center justify-center p-10 space-y-4'>
                                    <Spinner className='bg-primary' size='lg' />
                                    <p className='text-sm text-muted-foreground font-medium'>Loading student details...</p>
                                </div>
                            ) : (
                                <ApplicationPrintView
                                    printRef={printRef}
                                    data={{
                                        ...studentDetails,
                                        ...(studentDetails?.data || {}),
                                        academic_year: studentDetails?.data?.academic_year || studentDetails?.academic_year || row.original.academic_year || '',
                                        asmcL_ClassName: studentDetails?.data?.asmcL_ClassName || studentDetails?.asmcL_ClassName || row.original.applied_class_name || ''
                                    }}
                                />
                            )}
                        </div>
                        <div className='flex justify-end border-t p-4'>
                            <Button onClick={() => handlePrint()} variant='outline'>
                                Print
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>
            );
        }
    },
    {
        id: 'view',
        header: ({ column }) => <DataTableColumnHeader column={column} title='View' className='font-bold text-black' />,
        cell: ({ row }) => <DocumentViewCell docs={row.original.doclist || []} />
    },
    {
        id: 'download',
        header: ({ column }) => <DataTableColumnHeader column={column} title='Download' className='font-bold text-black' />,
        cell: ({ row }) => {
            const docs = row.original.doclist || [];
            
            const handleDownload = async (url: string, fileName: string) => {
                try {
                    const response = await fetch(url);
                    if (!response.ok) throw new Error('Network response was not ok');
                    const blob = await response.blob();
                    const blobUrl = window.URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = blobUrl;
                    const extension = url.split('.').pop() || '';
                    const hasExtension = fileName.includes('.');
                    link.download = hasExtension ? fileName : `${fileName}.${extension}`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    window.URL.revokeObjectURL(blobUrl);
                } catch (error) {
                    console.error("Error downloading the file:", error);
                    window.open(url, '_blank');
                }
            };

            return (
                <div className='flex flex-col gap-1'>
                    {docs.map((doc: any, index: number) => (
                        <span
                            key={index}
                            onClick={() => handleDownload(doc.document_Path, doc.amsmD_DocumentName || 'download')}
                            className='flex items-center gap-1 text-blue-600 text-xs hover:underline cursor-pointer'>
                            <Download className='h-3 w-3' /> {doc.amsmD_DocumentName}
                        </span>
                    ))}
                </div>
            );
        }
    }
];
