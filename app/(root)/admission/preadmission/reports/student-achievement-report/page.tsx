'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CollapsibleSection } from '@/components/ui/form/collapsible-section';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    useGetStudentAchievementDetails,
    useGetStudentNamesByYear,
    useStudentAchievementInitialData
} from '@/hooks/admission/preadmission/useStudentAchievementReport';

import { useAcademicYearDropdown, useMasterClassDropdown, useMasterSectionDropdown } from '@/hooks/admission/preadmission/useMasters';
import { cn } from '@/lib/utils';
import type {
    IAchievementClassOption,
    IAchievementSectionOption,
    IAchievementStudentOption,
    IAchievementYearOption,
    IStudentAchievementRow
} from '@/types/admission/preadmission/student_achievement_report';
import { format } from 'date-fns';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    ExternalLink,
    FileSpreadsheet,
    Loader2,
    Search,
    X
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

type SortDirection = 'asc' | 'desc';

interface AchievementRowWithKey extends IStudentAchievementRow {
    _rowId: number;
}

const MAX_VISIBLE_PAGES = 5;
const DEFAULT_PAGE_SIZE = 10;

function unwrapPayload<T = any>(response: any): T {
    if (!response) return {} as T;
    if (response?.data && typeof response.data === 'object' && !Array.isArray(response.data)) {
        if (response.data?.data && typeof response.data.data === 'object' && !Array.isArray(response.data.data)) {
            return response.data.data as T;
        }
        return response.data as T;
    }
    return response as T;
}

function toArray<T>(value: unknown): T[] {
    if (Array.isArray(value)) return value as T[];
    if (value && typeof value === 'object' && '$values' in value && Array.isArray((value as { $values?: unknown[] }).$values)) {
        return (value as { $values: T[] }).$values;
    }
    return [];
}

function buildStudentFullName(item: IStudentAchievementRow): string {
    const parts: string[] = [];
    if (item.stuFN) parts.push(String(item.stuFN));
    if (item.stuMN !== null && item.stuMN !== undefined && String(item.stuMN).trim() !== '') {
        parts.push(String(item.stuMN));
    }
    if (item.stuLN !== null && item.stuLN !== undefined && String(item.stuLN).trim() !== '') {
        parts.push(String(item.stuLN));
    }
    return parts.join(' ').replace(/ {2,}/g, ' ').trim();
}

function compareValues(a: unknown, b: unknown, direction: SortDirection): number {
    const multiplier = direction === 'asc' ? 1 : -1;
    if (a === b) return 0;
    if (a === null || a === undefined) return 1 * multiplier;
    if (b === null || b === undefined) return -1 * multiplier;
    if (typeof a === 'number' && typeof b === 'number') {
        return (a - b) * multiplier;
    }
    const numA = Number(a);
    const numB = Number(b);
    if (!Number.isNaN(numA) && !Number.isNaN(numB) && String(a).trim() !== '' && String(b).trim() !== '') {
        return (numA - numB) * multiplier;
    }
    return String(a).toLowerCase().localeCompare(String(b).toLowerCase()) * multiplier;
}

function getVisiblePageNumbers(currentPage: number, totalPages: number): number[] {
    if (totalPages <= MAX_VISIBLE_PAGES) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    let start = Math.max(1, currentPage - Math.floor(MAX_VISIBLE_PAGES / 2));
    const end = Math.min(totalPages, start + MAX_VISIBLE_PAGES - 1);
    if (end - start + 1 < MAX_VISIBLE_PAGES) {
        start = Math.max(1, end - MAX_VISIBLE_PAGES + 1);
    }
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

interface SortHeaderProps {
    label: string;
    field: string;
    activeField: string;
    direction: SortDirection;
    onSort: (field: string) => void;
    className?: string;
}

function SortHeader({ label, field, activeField, direction, onSort, className }: SortHeaderProps) {
    const isActive = activeField === field;
    return (
        <button
            type='button'
            onClick={() => onSort(field)}
            className={cn(
                'inline-flex items-center justify-center gap-1.5 font-bold text-[11px] text-inherit uppercase tracking-widest transition-colors hover:text-orange-600 dark:hover:text-orange-400',
                className
            )}>
            <span>{label}</span>
            {isActive ? (
                direction === 'asc' ? (
                    <ArrowUp className='h-3.5 w-3.5 text-orange-600 dark:text-orange-400' />
                ) : (
                    <ArrowDown className='h-3.5 w-3.5 text-orange-600 dark:text-orange-400' />
                )
            ) : (
                <ArrowUpDown className='h-3.5 w-3.5 opacity-40' />
            )}
        </button>
    );
}

interface PaginationBarProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    onPageChange: (page: number) => void;
}

function PaginationBar({ currentPage, totalPages, totalItems, itemsPerPage, onPageChange }: PaginationBarProps) {
    if (totalItems === 0 || totalPages <= 1) return null;

    const pages = getVisiblePageNumbers(currentPage, totalPages);
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    return (
        <div className='mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row'>
            <div className='pagination-info'>
                Showing <span className='pagination-number'>{startItem}</span> to <span className='pagination-number'>{endItem}</span> of{' '}
                <span className='pagination-number'>{totalItems}</span> entries
            </div>
            <div className='pagination-bar'>
                <button
                    type='button'
                    onClick={() => onPageChange(1)}
                    disabled={currentPage <= 1}
                    aria-label='First page'
                    className='pagination-item disabled:pointer-events-none disabled:opacity-40'>
                    <ChevronsLeft className='h-4 w-4' />
                </button>
                <button
                    type='button'
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage <= 1}
                    aria-label='Previous page'
                    className='pagination-item disabled:pointer-events-none disabled:opacity-40'>
                    <ChevronLeft className='h-4 w-4' />
                </button>
                {pages.map((page) => (
                    <button
                        key={page}
                        type='button'
                        onClick={() => onPageChange(page)}
                        className={cn('pagination-item', page === currentPage && 'pagination-item-active')}>
                        {page}
                    </button>
                ))}
                <button
                    type='button'
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                    aria-label='Next page'
                    className='pagination-item disabled:pointer-events-none disabled:opacity-40'>
                    <ChevronRight className='h-4 w-4' />
                </button>
                <button
                    type='button'
                    onClick={() => onPageChange(totalPages)}
                    disabled={currentPage >= totalPages}
                    aria-label='Last page'
                    className='pagination-item disabled:pointer-events-none disabled:opacity-40'>
                    <ChevronsRight className='h-4 w-4' />
                </button>
            </div>
        </div>
    );
}

export default function StudentAchievementReportPage() {
    // Initial data query (StudentAchievementReport/getdata/1)
    const { isLoading: isInitialLoading, refetchAll } = useStudentAchievementInitialData(1);
    const { data: academicYearResponse, isLoading: isAcademicYearLoading, refetchAll: refetchAcademicYear } = useAcademicYearDropdown();
    const { data: masterClassResponse, isLoading: isClassLoading, refetchAll: refetchMasterClass } = useMasterClassDropdown();
    const { data: masterSectionResponse, isLoading: isSectionLoading, refetchAll: refetchMasterSection } = useMasterSectionDropdown();

    // Mutations
    const getStudentNamesMutation = useGetStudentNamesByYear();
    const getReportMutation = useGetStudentAchievementDetails();

    // Dropdown lists
    const [yearList, setYearList] = useState<IAchievementYearOption[]>([]);
    const [classList, setClassList] = useState<IAchievementClassOption[]>([]);
    const [sectionList, setSectionList] = useState<IAchievementSectionOption[]>([]);
    const [studList, setStudList] = useState<IAchievementStudentOption[]>([]);

    // Form states matching legacy controller
    const [admnoAllInd, setAdmnoAllInd] = useState<'All' | 'Indi'>('All');
    const [asmaYId, setAsmaYId] = useState<string>('');
    const [asmcLId, setAsmcLId] = useState<string>('');
    const [asmCId, setAsmCId] = useState<string>('');
    const [amsTId, setAmsTId] = useState<string>('');

    // Flags
    const [studNameVisible, setStudNameVisible] = useState<boolean>(false);
    const [reportFlag, setReportFlag] = useState<boolean>(false);
    const [excelFlag, setExcelFlag] = useState<boolean>(true);
    const [reportVisible, setReportVisible] = useState<boolean>(false);
    const [submitted, setSubmitted] = useState<boolean>(false);

    // Table states
    const [students, setStudents] = useState<AchievementRowWithKey[]>([]);
    const [presentCountGrid, setPresentCountGrid] = useState<number>(0);
    const [searchValue, setSearchValue] = useState<string>('');
    const [sortField, setSortField] = useState<string>('');
    const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [itemsPerPage, setItemsPerPage] = useState<number>(DEFAULT_PAGE_SIZE);

    // Legacy config metadata from localStorage (ivrmgeneralconfiglist, username)
    const [userName, setUserName] = useState<string>('');
    const [copyrightText, setCopyrightText] = useState<string>('');

    useEffect(() => {
        try {
            setUserName(localStorage.getItem('username') ?? '');
            const rawConfig = localStorage.getItem('ivrmgeneralconfiglist');
            if (rawConfig) {
                const parsed = JSON.parse(rawConfig);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    if (Number(parsed[0]?.ivrmgC_ReportPagination) > 0) {
                        setItemsPerPage(Number(parsed[0].ivrmgC_ReportPagination));
                    }
                    if (parsed[0]?.ivrmgC_Disclaimer) {
                        setCopyrightText(String(parsed[0].ivrmgC_Disclaimer));
                    }
                }
            }
        } catch {
            // Keep default config values if localStorage is unavailable
        }
    }, []);

    // Populate Academic Year dropdown from master academic year data source
    useEffect(() => {
        if (!academicYearResponse) return;

        setYearList(toArray<IAchievementYearOption>(academicYearResponse.data));
    }, [academicYearResponse]);

    // Populate Class dropdown from master class data source
    useEffect(() => {
        if (!masterClassResponse) return;

        setClassList(toArray<IAchievementClassOption>(masterClassResponse.data));
    }, [masterClassResponse]);

    // Populate Section dropdown from master section data source
    useEffect(() => {
        if (!masterSectionResponse) return;

        setSectionList(toArray<IAchievementSectionOption>(masterSectionResponse.data));
    }, [masterSectionResponse]);

    // Filtered & sorted rows
    const filteredStudents = useMemo(() => {
        const query = searchValue.trim().toLowerCase();
        const filtered = query
            ? students.filter((obj) => {
                  return (
                      String(obj.regno ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.admno ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.stuFN ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.namme ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.achivement ?? '')
                          .toLowerCase()
                          .includes(query)
                  );
              })
            : [...students];

        if (!sortField) return filtered;

        return [...filtered].sort((a, b) => {
            if (sortField === 'sno') {
                return compareValues(a._rowId, b._rowId, sortDirection);
            }
            const valA = sortField === 'stuFN' ? (a.stuFN ?? a.namme) : a[sortField];
            const valB = sortField === 'stuFN' ? (b.stuFN ?? b.namme) : b[sortField];
            return compareValues(valA, valB, sortDirection);
        });
    }, [students, searchValue, sortField, sortDirection]);

    const totalPages = Math.max(1, Math.ceil(filteredStudents.length / itemsPerPage));
    const paginatedStudents = useMemo(() => {
        const start = (currentPage - 1) * itemsPerPage;
        return filteredStudents.slice(start, start + itemsPerPage);
    }, [filteredStudents, currentPage, itemsPerPage]);

    // Selected rows for export (printdatatable)
    const selectedRows = useMemo(() => students.filter((row) => Boolean(row.selected)), [students]);
    const allFilteredSelected = useMemo(
        () => filteredStudents.length > 0 && filteredStudents.every((row) => Boolean(row.selected)),
        [filteredStudents]
    );

    const handleSort = (field: string) => {
        if (sortField === field) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDirection('asc');
        }
    };

    // Toggle All checkbox (applies to currently filtered rows, matching legacy filterValue1)
    const handleToggleAll = (checked: boolean) => {
        const filteredIds = new Set(filteredStudents.map((item) => item._rowId));
        setStudents((prev) => prev.map((item) => (filteredIds.has(item._rowId) ? { ...item, selected: checked } : item)));
    };

    // Individual row checkbox toggle
    const handleOptionToggled = (rowId: number, checked: boolean) => {
        setStudents((prev) => prev.map((item) => (item._rowId === rowId ? { ...item, selected: checked } : item)));
    };

    // Radio switch (All / Individual)
    const handleAllIndividualChange = (value: string) => {
        const mode: 'All' | 'Indi' = value === 'Indi' ? 'Indi' : 'All';
        setAdmnoAllInd(mode);
        setAsmaYId('');
        setAsmcLId('');
        setAsmCId('');
        setAmsTId('');
        setStudList([]);
        setStudNameVisible(mode === 'Indi');
        setReportFlag(false);
        setSubmitted(false);
        setReportVisible(false);
        setExcelFlag(true);
        setStudents([]);
        setPresentCountGrid(0);
        setSearchValue('');
        setCurrentPage(1);
    };

    // Load student names for Individual mode (stdnamesyear)
    const fetchStudentNames = (academicId: string, classId: string, sectionId: string) => {
        if (admnoAllInd !== 'Indi') return;

        setAmsTId('');
        setStudList([]);

        const payload = {
            ASMAY_Id: Number(academicId) || 0,
            ASMCL_Id: Number(classId) || 0,
            asms_id: Number(sectionId) || 0
        };

        getStudentNamesMutation.mutate(payload, {
            onSuccess: (response) => {
                const resPayload = unwrapPayload<Record<string, unknown>>(response);
                const list = toArray<IAchievementStudentOption>(resPayload.studentlist123);

                if (list.length > 0) {
                    setStudList(list);
                    setReportFlag(false);
                } else {
                    toast.error('Student is Not Available For This Selection');
                    setReportFlag(true);
                }
            },
            onError: (err) => {
                toast.error(typeof err === 'string' ? err : 'Failed to load students');
                setReportFlag(true);
            }
        });
    };

    // Report submit handler
    const handleReport = () => {
        setSubmitted(true);

        const isValid = Boolean(asmaYId) && Boolean(asmcLId) && Boolean(asmCId) && (admnoAllInd !== 'Indi' || Boolean(amsTId));
        if (!isValid) {
            return;
        }

        setStudents([]);
        setSearchValue('');
        setCurrentPage(1);

        const payload = {
            ASMAY_Id: Number(asmaYId) || 0,
            ASMCL_Id: Number(asmcLId) || 0,
            ASMC_Id: Number(asmCId) || 0,
            AMST_Id: admnoAllInd === 'Indi' ? Number(amsTId) || 0 : 0
        };

        getReportMutation.mutate(payload, {
            onSuccess: (response) => {
                const resPayload = unwrapPayload<Record<string, unknown>>(response);
                const list = toArray<IStudentAchievementRow>(resPayload.studentlist);

                if (list.length === 0) {
                    toast.error('Record Not Found !');
                    setReportVisible(false);
                    setExcelFlag(true);
                    setPresentCountGrid(0);
                    return;
                }

                const enriched: AchievementRowWithKey[] = list.map((item, idx) => {
                    const fullname = buildStudentFullName(item);
                    return {
                        ...item,
                        _rowId: idx + 1,
                        fullname,
                        namme: fullname.length > 0 ? fullname.replace(/ {2,}/g, ' ') : String(item.namme ?? ''),
                        selected: false
                    };
                });

                setStudents(enriched);
                setPresentCountGrid(enriched.length);
                setReportVisible(true);
                setExcelFlag(false);
            },
            onError: (err) => {
                toast.error(typeof err === 'string' ? err : 'Failed to fetch achievement report');
                setReportVisible(false);
                setExcelFlag(true);
            }
        });
    };

    // Cancel / Clear handler (matching Clearid / $state.reload())
    const handleClear = async () => {
        setAdmnoAllInd('All');
        setAsmaYId('');
        setAsmcLId('');
        setAsmCId('');
        setAmsTId('');
        setStudList([]);
        setStudNameVisible(false);
        setReportFlag(false);
        setExcelFlag(true);
        setReportVisible(false);
        setSubmitted(false);
        setStudents([]);
        setPresentCountGrid(0);
        setSearchValue('');
        setSortField('');
        setSortDirection('asc');
        setCurrentPage(1);
        await Promise.all([refetchAll(), refetchAcademicYear(), refetchMasterClass(), refetchMasterSection()]);
    };

    // Export selected rows to Excel (matching exportToExcel)
    const handleExportToExcel = () => {
        if (selectedRows.length === 0) {
            toast.warning('Please select Records to be Exported');
            return;
        }

        const todayStr = format(new Date(), 'dd/MM/yyyy');
        const query = searchValue.trim().toLowerCase();
        const rowsToExport = query
            ? selectedRows.filter((obj) => {
                  return (
                      String(obj.regno ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.admno ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.stuFN ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.namme ?? '')
                          .toLowerCase()
                          .includes(query) ||
                      String(obj.achivement ?? '')
                          .toLowerCase()
                          .includes(query)
                  );
              })
            : selectedRows;

        if (rowsToExport.length === 0) {
            toast.warning('Please select Records to be Exported');
            return;
        }

        const sheetRows = rowsToExport.map((user, index) => ({
            'SL. No.': index + 1,
            'Reg. No.': user.regno ?? '',
            'Adm. No.': user.admno ?? '',
            'Student Name': user.namme ?? buildStudentFullName(user),
            Achievement: user.achivement ?? ''
        }));

        // Sanjoy code
        // const worksheet = XLSX.utils.json_to_sheet(sheetRows, { origin: 'A2' });

        // Student Achievement code
        const worksheet = XLSX.utils.aoa_to_sheet([[]]);

        XLSX.utils.sheet_add_json(worksheet, sheetRows, {
            origin: 'A2',
            skipHeader: true
        });

        XLSX.utils.sheet_add_aoa(worksheet, [['Student Achievement Report']], { origin: 'A1' });
        XLSX.utils.sheet_add_aoa(worksheet, [[`Date:${todayStr} UserName: ${userName} ${copyrightText}`.trim()]], {
            origin: `A${sheetRows.length + 3}`
        });

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'StudentAchievementReport');
        XLSX.writeFile(workbook, `StudentAchievementReport_${format(new Date(), 'ddMMyyyy')}.xlsx`);
    };

    const isFormBusy =
        isInitialLoading ||
        isAcademicYearLoading ||
        isClassLoading ||
        isSectionLoading ||
        getStudentNamesMutation.isPending ||
        getReportMutation.isPending;

    return (
        <div className='min-h-screen'>
            <div className='container space-y-4 p-1'>
                {/* Filter Card */}
                <CollapsibleSection
                    title='Student Achievement Report'
                    defaultOpen={true}
                    variant='default'
                    size='lg'
                    className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                    <div className='space-y-6'>
                        <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                            {/* Left Column: Radio + Academic Year */}
                            <div className='space-y-4'>
                                <div className='rounded-md border border-border bg-muted/40 p-4'>
                                    <RadioGroup
                                        value={admnoAllInd}
                                        onValueChange={handleAllIndividualChange}
                                        className='flex flex-wrap items-center justify-center gap-8'>
                                        <div className='flex items-center space-x-2'>
                                            <RadioGroupItem value='All' id='ach-mode-all' />
                                            <Label htmlFor='ach-mode-all' className='cursor-pointer font-medium text-sm'>
                                                All
                                            </Label>
                                        </div>
                                        <div className='flex items-center space-x-2'>
                                            <RadioGroupItem value='Indi' id='ach-mode-indi' />
                                            <Label htmlFor='ach-mode-indi' className='cursor-pointer font-medium text-sm'>
                                                Individual
                                            </Label>
                                        </div>
                                    </RadioGroup>
                                </div>

                                <div className='grid grid-cols-1 items-start gap-2 md:grid-cols-[150px_1fr] md:gap-4'>
                                    <Label className='text-left font-medium text-sm md:pt-2 md:text-right'>
                                        Academic Year:<span className='text-red-500'>*</span>
                                    </Label>
                                    <div className='space-y-1'>
                                        <Select
                                            value={asmaYId}
                                            onValueChange={(value) => {
                                                setAsmaYId(value);
                                                if (admnoAllInd === 'Indi' && asmcLId && asmCId) {
                                                    fetchStudentNames(value, asmcLId, asmCId);
                                                }
                                            }}
                                            disabled={isAcademicYearLoading}>
                                            <SelectTrigger>
                                                <SelectValue placeholder='--Select--' />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {yearList.map((option) => (
                                                    <SelectItem key={option.asmaY_Id} value={String(option.asmaY_Id)}>
                                                        {option.asmaY_Year}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {submitted && !asmaYId && <p className='font-medium text-destructive text-xs'>Academic Year</p>}
                                    </div>
                                </div>
                            </div>

                            {/* Right Column: Class + Section + Student */}
                            <div className='space-y-4'>
                                <div className='grid grid-cols-1 items-start gap-2 md:grid-cols-[150px_1fr] md:gap-4'>
                                    <Label className='text-left font-medium text-sm md:pt-2 md:text-right'>
                                        Class:<span className='text-red-500'>*</span>
                                    </Label>
                                    <div className='space-y-1'>
                                        <Select
                                            value={asmcLId}
                                            onValueChange={(value) => {
                                                setAsmcLId(value);
                                                if (admnoAllInd === 'Indi' && asmaYId && asmCId) {
                                                    fetchStudentNames(asmaYId, value, asmCId);
                                                }
                                            }}
                                            disabled={isClassLoading}>
                                            <SelectTrigger>
                                                <SelectValue placeholder='--Select--' />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {classList.map((option) => (
                                                    <SelectItem key={option.asmcL_Id} value={String(option.asmcL_Id)}>
                                                        {option.asmcL_ClassName}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {submitted && !asmcLId && <p className='font-medium text-destructive text-xs'>Select Class</p>}
                                    </div>
                                </div>

                                <div className='grid grid-cols-1 items-start gap-2 md:grid-cols-[150px_1fr] md:gap-4'>
                                    <Label className='text-left font-medium text-sm md:pt-2 md:text-right'>
                                        Section:<span className='text-red-500'>*</span>
                                    </Label>
                                    <div className='space-y-1'>
                                        <Select
                                            value={asmCId}
                                            onValueChange={(value) => {
                                                setAsmCId(value);
                                                fetchStudentNames(asmaYId, asmcLId, value);
                                            }}
                                            disabled={isSectionLoading}>
                                            <SelectTrigger>
                                                <SelectValue placeholder='--Select--' />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {sectionList.map((option) => (
                                                    <SelectItem key={option.asmS_Id} value={String(option.asmS_Id)}>
                                                        {option.asmC_SectionName}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {submitted && !asmCId && <p className='font-medium text-destructive text-xs'>Select Section</p>}
                                    </div>
                                </div>

                                {studNameVisible && (
                                    <div className='grid grid-cols-1 items-start gap-2 md:grid-cols-[150px_1fr] md:gap-4'>
                                        <Label className='text-left font-medium text-sm md:pt-2 md:text-right'>
                                            Student:<span className='text-red-500'>*</span>
                                        </Label>
                                        <div className='space-y-1'>
                                            <Select value={amsTId} onValueChange={setAmsTId} disabled={getStudentNamesMutation.isPending}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder='--Select--' />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {studList.map((option) => (
                                                        <SelectItem key={option.amsT_Id} value={String(option.amsT_Id)}>
                                                            {option.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            {submitted && admnoAllInd === 'Indi' && !amsTId && (
                                                <p className='font-medium text-destructive text-xs'>Select Student</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {isFormBusy && (
                            <div className='flex items-center justify-center gap-2 text-muted-foreground text-sm'>
                                <Loader2 className='h-4 w-4 animate-spin text-primary' />
                                <span>Loading...</span>
                            </div>
                        )}

                        <hr />

                        <div className='flex flex-wrap justify-center gap-4'>
                            <Button
                                type='button'
                                className='w-32 bg-[#3b82f6] text-white hover:bg-[#2563eb]'
                                onClick={handleReport}
                                disabled={reportFlag || getReportMutation.isPending}>
                                {getReportMutation.isPending ? (
                                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                ) : (
                                    <FileSpreadsheet className='mr-2 h-4 w-4' />
                                )}
                                Report
                            </Button>
                            <Button
                                type='button'
                                variant='destructive'
                                className='w-32 bg-[#f97316] text-white hover:bg-[#ea580c]'
                                onClick={handleClear}
                                disabled={getReportMutation.isPending}>
                                <X className='mr-2 h-4 w-4' />
                                Cancel
                            </Button>
                            <Button
                                type='button'
                                className='w-32 bg-[#3b82f6] text-white hover:bg-[#2563eb]'
                                onClick={handleExportToExcel}
                                disabled={excelFlag}>
                                <ExternalLink className='mr-2 h-4 w-4' />
                                Export
                            </Button>
                        </div>
                    </div>
                </CollapsibleSection>

                {/* Report Results Grid */}
                {reportVisible && (
                    <CollapsibleSection
                        title='Student Achievement Report'
                        defaultOpen={true}
                        variant='default'
                        size='lg'
                        className='shadow-lg transition-shadow duration-300 hover:shadow-xl'>
                        <div className='mb-4 grid grid-cols-1 items-center gap-4 md:grid-cols-3'>
                            <div className='flex items-center gap-2'>
                                <span className='font-semibold text-sm'>Total Grid Records :</span>
                                <Badge variant='secondary' shape='pill'>
                                    {presentCountGrid}
                                </Badge>
                            </div>
                            <div className='flex items-center gap-2'>
                                {searchValue.trim() !== '' && (
                                    <>
                                        <span className='font-semibold text-sm'>Total Records Searched :</span>
                                        <Badge variant='purple' shape='pill'>
                                            {filteredStudents.length}
                                        </Badge>
                                    </>
                                )}
                            </div>
                            <div className='flex justify-end'>
                                <div className='relative w-full md:w-80'>
                                    <Input
                                        type='text'
                                        placeholder='search here...'
                                        value={searchValue}
                                        onChange={(e) => {
                                            setSearchValue(e.target.value);
                                            setCurrentPage(1);
                                        }}
                                        className='pr-9'
                                    />
                                    <Search className='-translate-y-1/2 pointer-events-none absolute top-1/2 right-3 h-4 w-4 text-muted-foreground' />
                                </div>
                            </div>
                        </div>

                        <div className='overflow-hidden rounded-md border border-border'>
                            <Table>
                                <TableHeader>
                                    <TableRow className='grid-header-row'>
                                        <TableHead className='grid-header-cell w-14 text-center'>
                                            <div className='flex items-center justify-center'>
                                                <Checkbox
                                                    checked={allFilteredSelected}
                                                    onCheckedChange={(checked) => handleToggleAll(checked === true)}
                                                    aria-label='Select all records'
                                                />
                                            </div>
                                        </TableHead>
                                        <TableHead className='grid-header-cell w-24 text-center'>
                                            <SortHeader
                                                label='SL. No.'
                                                field='sno'
                                                activeField={sortField}
                                                direction={sortDirection}
                                                onSort={handleSort}
                                                className='mx-auto'
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell text-center'>
                                            <SortHeader
                                                label='Reg. No.'
                                                field='regno'
                                                activeField={sortField}
                                                direction={sortDirection}
                                                onSort={handleSort}
                                                className='mx-auto'
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell text-center'>
                                            <SortHeader
                                                label='Adm. No.'
                                                field='admno'
                                                activeField={sortField}
                                                direction={sortDirection}
                                                onSort={handleSort}
                                                className='mx-auto'
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell text-center'>
                                            <SortHeader
                                                label='Student Name'
                                                field='stuFN'
                                                activeField={sortField}
                                                direction={sortDirection}
                                                onSort={handleSort}
                                                className='mx-auto'
                                            />
                                        </TableHead>
                                        <TableHead className='grid-header-cell text-center'>
                                            <SortHeader
                                                label='Achievement'
                                                field='achivement'
                                                activeField={sortField}
                                                direction={sortDirection}
                                                onSort={handleSort}
                                                className='mx-auto'
                                            />
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedStudents.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className='py-8 text-center text-muted-foreground'>
                                                No records found
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        paginatedStudents.map((user, index) => (
                                            <TableRow key={user._rowId} className='text-center odd:bg-muted/20'>
                                                <TableCell className='text-center'>
                                                    <div className='flex items-center justify-center'>
                                                        <Checkbox
                                                            checked={Boolean(user.selected)}
                                                            onCheckedChange={(checked) =>
                                                                handleOptionToggled(user._rowId, checked === true)
                                                            }
                                                            aria-label={`Select ${user.namme ?? 'student'}`}
                                                        />
                                                    </div>
                                                </TableCell>
                                                <TableCell className='font-medium'>
                                                    {itemsPerPage * (currentPage - 1) + index + 1}
                                                </TableCell>
                                                <TableCell>{user.regno}</TableCell>
                                                <TableCell>{user.admno}</TableCell>
                                                <TableCell>{user.namme}</TableCell>
                                                <TableCell>{user.achivement}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        <PaginationBar
                            currentPage={currentPage}
                            totalPages={totalPages}
                            totalItems={filteredStudents.length}
                            itemsPerPage={itemsPerPage}
                            onPageChange={setCurrentPage}
                        />
                    </CollapsibleSection>
                )}
            </div>
        </div>
    );
}
