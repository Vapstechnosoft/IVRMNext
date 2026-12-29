'use client';

import { Label } from '@/components/ui/extension/field';
import type { IClgScholarshipStudent } from '@/types/fees/college/masters/clgstudentwiseschoolershipadd';
import { Search, UserCheck } from 'lucide-react';
import type React from 'react';
import { useMemo, useState } from 'react';

interface StudentSingleSelectProps {
    students: IClgScholarshipStudent[];
    selectedStudentId: number | null;
    onSelectStudent: (student: IClgScholarshipStudent) => void;
    label?: string;
    isRequired?: boolean;
    disabled?: boolean;
    isLoading?: boolean;
    error?: string;
    height?: string;
}

export const StudentSingleSelectBox: React.FC<StudentSingleSelectProps> = ({
    students,
    selectedStudentId,
    onSelectStudent,
    label = 'Students',
    isRequired = true,
    disabled = false,
    isLoading = false,
    error,
    height = '200px'
}) => {
    const [search, setSearch] = useState('');

    const filteredStudents = useMemo(() => {
        if (!search.trim()) return students;
        const q = search.toLowerCase();
        return students.filter((st) => {
            const fullName = `${st.amcsT_FirstName || ''} ${st.amcsT_MiddleName || ''} ${st.amcsT_LastName || ''}`.toLowerCase();
            const course = (st.amcO_CourseName || '').toLowerCase();
            const branch = (st.amB_BranchName || '').toLowerCase();
            const sem = (st.amsE_SEMName || '').toLowerCase();
            const adm = (st.amcsT_AdmNo || '').toLowerCase();
            const reg = (st.amcsT_RegistrationNo || '').toLowerCase();
            return (
                fullName.includes(q) || course.includes(q) || branch.includes(q) || sem.includes(q) || adm.includes(q) || reg.includes(q)
            );
        });
    }, [students, search]);

    return (
        <div className={`flex flex-col gap-1 ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}>
            {label && (
                <Label className='font-semibold text-gray-700 text-xs'>
                    {label} {isRequired && <span className='text-destructive'>*</span>}
                </Label>
            )}

            <div className='relative overflow-hidden rounded-md border bg-white shadow-xs' style={{ height }}>
                {/* Search Header */}
                <div className='sticky top-0 z-10 border-b bg-gray-50/80 p-1.5 backdrop-blur-xs'>
                    <div className='relative flex items-center'>
                        <Search className='absolute left-2.5 h-3.5 w-3.5 text-muted-foreground' />
                        <input
                            type='text'
                            placeholder='Search student...'
                            value={search}
                            onChange={(e) => !disabled && setSearch(e.target.value)}
                            disabled={disabled || isLoading}
                            className='w-full rounded-md border bg-white py-1 pr-2 pl-8 text-xs focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed'
                        />
                    </div>
                </div>

                {/* Students List */}
                <div className='overflow-y-auto p-1.5 text-xs' style={{ height: `calc(${height} - 42px)` }}>
                    {isLoading ? (
                        <div className='flex h-full items-center justify-center p-4 text-muted-foreground text-xs'>Loading students...</div>
                    ) : filteredStudents.length === 0 ? (
                        <div className='flex h-full items-center justify-center p-4 text-center text-muted-foreground text-xs'>
                            {students.length === 0
                                ? 'No students available. Select course, branch & semester first.'
                                : 'No matching students found.'}
                        </div>
                    ) : (
                        <div className='space-y-1'>
                            {filteredStudents.map((st) => {
                                const isSelected = selectedStudentId === st.amcsT_Id;
                                const fullName = [st.amcsT_FirstName, st.amcsT_MiddleName, st.amcsT_LastName].filter(Boolean).join(' ');

                                return (
                                    <label
                                        key={st.amcsT_Id}
                                        onClick={() => !disabled && onSelectStudent(st)}
                                        className={`flex cursor-pointer items-start gap-2 rounded-md p-1.5 transition-colors ${
                                            isSelected
                                                ? 'border border-primary/20 bg-primary/10 font-medium text-primary'
                                                : 'text-gray-700 hover:bg-gray-100'
                                        }`}>
                                        <input
                                            type='radio'
                                            name='selectedStudent'
                                            checked={isSelected}
                                            onChange={() => !disabled && onSelectStudent(st)}
                                            disabled={disabled}
                                            className='mt-0.5 h-3.5 w-3.5 cursor-pointer text-primary accent-primary'
                                        />
                                        <div className='flex-1 leading-tight'>
                                            <span className='font-semibold text-gray-900'>{fullName}</span>
                                            <span className='block text-[11px] text-muted-foreground'>
                                                {[st.amcO_CourseName, st.amB_BranchName, st.amsE_SEMName].filter(Boolean).join(' - ')}
                                            </span>
                                        </div>
                                        {isSelected && <UserCheck className='mt-0.5 h-3.5 w-3.5 shrink-0 text-primary' />}
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {error && <span className='text-[11px] text-destructive'>{error}</span>}
        </div>
    );
};
