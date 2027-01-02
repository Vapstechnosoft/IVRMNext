'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { IAttendanceData } from '@/types/student-portal/masters/attendance-details';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface DashboardChartsProps {
    isFeeMapped?: boolean;
    isFeeLoading?: boolean;
    feeSummary?: {
        charges?: number;
        paid?: number;
        outstanding?: number;
        concession?: number;
    };
    attendanceData?: IAttendanceData[];
}

export function DashboardCharts({ isFeeMapped = false, isFeeLoading = false, feeSummary, attendanceData = [] }: DashboardChartsProps = {}) {
    const chartAttendanceData = attendanceData.map((item) => ({
        month: item.month_name,
        present: item.total_present,
        total: item.class_held
    }));
    const feesData = [
        { name: 'Total', amount: feeSummary?.charges ?? 0, fill: '#3b82f6' },
        { name: 'Paid', amount: feeSummary?.paid ?? 0, fill: '#10b981' },
        { name: 'Balance', amount: feeSummary?.outstanding ?? 0, fill: '#ef4444' }
    ];

    return (
        // Always use 2 columns on medium screens since we are always showing both cards now
        <div className='mt-6 grid grid-cols-1 gap-6 md:grid-cols-2'>
            <Card>
                <CardHeader>
                    <CardTitle>Academic Year Fees Details</CardTitle>
                </CardHeader>
                <CardContent>
                    {isFeeLoading ? (
                        <div className='flex h-[300px] items-center justify-center'>
                            <div className='h-48 w-full animate-pulse rounded bg-gray-200' />
                        </div>
                    ) : isFeeMapped ? (
                        <div className='h-[300px]'>
                            <ResponsiveContainer width='100%' height='100%'>
                                <BarChart data={feesData}>
                                    <CartesianGrid strokeDasharray='3 3' />
                                    <XAxis dataKey='name' />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <Bar dataKey='amount' radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className='flex h-[300px] items-center justify-center'>
                            <p className='text-muted-foreground italic text-sm'>No fee data available</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Academic Year Attendance Details</CardTitle>
                </CardHeader>
                <CardContent>
                    {chartAttendanceData.length > 0 ? (
                        <div className='h-[300px]'>
                            <ResponsiveContainer width='100%' height='100%'>
                                <BarChart data={chartAttendanceData}>
                                    <CartesianGrid strokeDasharray='3 3' />
                                    <XAxis dataKey='month' />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <Bar dataKey='present' name='Present' fill='#10b981' radius={[4, 4, 0, 0]} />
                                    <Bar dataKey='total' name='Total Classes' fill='#3b82f6' radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className='flex h-[300px] items-center justify-center'>
                            <p className='text-muted-foreground text-sm italic'>No attendance data available</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}