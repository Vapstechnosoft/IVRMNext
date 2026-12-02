'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { getFeeDetails, getFeeDetailsLoadData } from '../actions';
import type { AcademicYear, FeeDetailsLoadData, FeeDetailsOverallData, FeeHeadData } from '../types';

interface FeeDetailsClientProps {
    initialData?: FeeDetailsLoadData | null;
}

const COLORS = ['#3498DB', '#76D7C4', '#808B96', '#80DEEA', '#C5E1A5', '#AAB7B8'];

const getYearId = (year: AcademicYear): string => {
    const id = year.asmaY_Id ?? year.ASMAY_Id;
    return id !== undefined && id !== null ? String(id) : '';
};

const getYearLabel = (year: AcademicYear): string => {
    const yearName = year.asmaY_Year ?? year.ASMAY_Year ?? '';
    const className = year.asmcL_ClassName ?? year.ASMCL_ClassName ?? '';
    const sectionName = year.asmC_SectionName ?? year.ASMC_SectionName ?? '';
    if (className && sectionName) return `${yearName} - ${className} : ${sectionName}`;
    if (className) return `${yearName} - ${className}`;
    return yearName;
};

export default function FeeDetailsClient({ initialData }: FeeDetailsClientProps) {
    const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
    const [selectedYear, setSelectedYear] = useState<string>('');

    // Fee data state
    const [overallData, setOverallData] = useState<FeeDetailsOverallData[]>([]);
    const [detailedData, setDetailedData] = useState<FeeHeadData[]>([]);

    // UI state
    const [viewMode, setViewMode] = useState<'overall' | 'detailed'>('overall');
    const [isLoadDataLoading, setIsLoadDataLoading] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [hasData, setHasData] = useState(false);

    const applyLoadData = (loadData: FeeDetailsLoadData | null | undefined) => {
        if (!loadData || !Array.isArray(loadData.yearclsList)) return;

        setAcademicYears(loadData.yearclsList);
        if (loadData.feecurrentyear && loadData.feecurrentyear.length > 0) {
            const currentYearId = getYearId(loadData.feecurrentyear[0]);
            if (currentYearId && loadData.yearclsList.some((y) => getYearId(y) === currentYearId)) {
                setSelectedYear(currentYearId);
                fetchFees(currentYearId, viewMode);
                return;
            }
        }
        if (loadData.yearclsList.length > 0) {
            const firstYearId = getYearId(loadData.yearclsList[0]);
            if (firstYearId) {
                setSelectedYear(firstYearId);
                fetchFees(firstYearId, viewMode);
            }
        }
    };

    // Initial load: hit getFeeDetailsLoadData on page mount so academic years load fresh
    useEffect(() => {
        if (initialData && Array.isArray(initialData.yearclsList)) {
            applyLoadData(initialData);
            return;
        }

        let cancelled = false;
        const loadInitialYears = async () => {
            setIsLoadDataLoading(true);
            try {
                const loadData = await getFeeDetailsLoadData();
                if (!cancelled) {
                    applyLoadData(loadData);
                }
            } catch (error) {
                console.error('Failed to load academic years:', error);
                if (!cancelled) {
                    toast.error('Failed to load academic years.');
                }
            } finally {
                if (!cancelled) {
                    setIsLoadDataLoading(false);
                }
            }
        };

        loadInitialYears();
        return () => {
            cancelled = true;
        };
    }, [initialData]);

    const fetchFees = async (yearId: string, mode: 'overall' | 'detailed') => {
        if (!yearId) return;

        setIsLoading(true);
        setHasData(false);
        setOverallData([]);
        setDetailedData([]);

        try {
            const response = await getFeeDetails({
                ASMAY_Id: Number.parseInt(yearId),
                type: mode
            });

            if (response && Array.isArray(response.getfeedetails) && response.getfeedetails.length > 0) {
                setHasData(true);
                if (mode === 'overall') {
                    // Cast safely as we know the structure based on mode
                    setOverallData(response.getfeedetails as unknown as FeeDetailsOverallData[]);
                } else {
                    setDetailedData(response.getfeedetails as unknown as FeeHeadData[]);
                }
            } else {
                toast.info('No fee details found for the selected criteria.');
            }
        } catch (error) {
            console.error(error);
            toast.error('Failed to fetch fee details.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleYearChange = (yearId: string) => {
        setSelectedYear(yearId);
        fetchFees(yearId, viewMode);
    };

    const handleViewModeChange = (mode: 'overall' | 'detailed') => {
        setViewMode(mode);
        fetchFees(selectedYear, mode); // Refetch when mode changes as API endpoint depends on it
    };

    // --- Chart Data Preparation ---

    // Overall Charts
    // const overallBarData = overallData.map(item => [
    //     { name: "RECEIVABLE", value: item.Receivable },
    //     { name: "CONCESSION", value: item.Concession },
    //     { name: "COLLECTION", value: item.Collectionamount },
    //     { name: "ADJUSTMENT", value: item.Adjusted },
    //     { name: "BALANCE", value: item.Balance }
    // ]).flat();

    // const overallPieData = overallBarData; // Same data structure works for Pie

    // Detailed Charts
    const detailedChartData = detailedData.map((item) => ({
        name: item.fmH_FeeName,
        Receivable: item.fsS_CurrentYrCharges,
        Concession: item.fsS_ConcessionAmount,
        Collection: item.fsS_PaidAmount,
        Adjustment: 0, // Assuming no adjustment data in the current structure
        Balance: item.fsS_ToBePaid - item.fsS_PaidAmount - item.fsS_ConcessionAmount
    }));

    return (
        <div className='space-y-6'>
            <Card className='border-t-4 border-t-primary shadow-lg'>
                <CardHeader className='flex flex-row items-center justify-between border-b pb-2'>
                    <CardTitle className='font-bold text-primary text-xl uppercase'>Fee Details</CardTitle>
                </CardHeader>
                <CardContent className='pt-6'>
                    <div className='grid grid-cols-1 gap-8 md:grid-cols-2'>
                        {/* View Mode Selection - Replacing Radio Buttons with stylized choices or clean radio group */}
                        <div className='space-y-3'>
                            <Label>Analysis Type</Label>
                            <RadioGroup
                                defaultValue='overall'
                                value={viewMode}
                                onValueChange={(val) => handleViewModeChange(val as 'overall' | 'detailed')}
                                className='flex flex-row space-x-4'>
                                <div className='flex items-center space-x-2'>
                                    <RadioGroupItem value='overall' id='r1' />
                                    <Label htmlFor='r1' className='cursor-pointer'>
                                        Overall Fees Analysis
                                    </Label>
                                </div>
                                <div className='flex items-center space-x-2'>
                                    <RadioGroupItem value='detailed' id='r2' />
                                    <Label htmlFor='r2' className='cursor-pointer'>
                                        Detailed Fees Analysis
                                    </Label>
                                </div>
                            </RadioGroup>
                        </div>

                        {/* Year Selection */}
                        <div className='space-y-2'>
                            <Label>
                                Academic Year/Class <span className='text-red-500'>*</span>
                            </Label>
                            <Select value={selectedYear} onValueChange={handleYearChange} disabled={isLoadDataLoading}>
                                <SelectTrigger>
                                    <SelectValue placeholder={isLoadDataLoading ? 'Loading years...' : 'Select Year'} />
                                </SelectTrigger>
                                <SelectContent>
                                    {academicYears.map((year, index) => {
                                        const yearId = getYearId(year);
                                        if (!yearId) return null;
                                        return (
                                            <SelectItem key={`${yearId}-${index}`} value={yearId}>
                                                {getYearLabel(year)}
                                            </SelectItem>
                                        );
                                    })}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {isLoading && (
                <div className='flex justify-center p-12'>
                    <Loader2 className='h-10 w-10 animate-spin text-primary' />
                </div>
            )}

            {!isLoading && hasData && viewMode === 'overall' && (
                <div className='fade-in slide-in-from-bottom-4 animate-in space-y-6 duration-500'>
                    <Card>
                        <CardContent className='p-0'>
                            <Table>
                                <TableHeader className='bg-slate-50'>
                                    <TableRow>
                                        <TableHead className='text-center'>Sl.No.</TableHead>
                                        <TableHead className='text-center'>Net Amount</TableHead>
                                        <TableHead className='text-center'>Concession</TableHead>
                                        <TableHead className='text-center'>Collection</TableHead>
                                        <TableHead className='text-center'>Adjustment</TableHead>
                                        <TableHead className='text-center'>Balance</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {overallData.map((row, index) => (
                                        <TableRow key={index} className='hover:bg-slate-50'>
                                            <TableCell className='text-center'>{index + 1}</TableCell>
                                            <TableCell className='text-center font-semibold'>
                                                {row.concession + row.collection + row.balance}
                                            </TableCell>
                                            <TableCell className='text-center'>{row.concession}</TableCell>
                                            <TableCell className='text-center font-bold text-green-600'>{row.collection}</TableCell>
                                            <TableCell className='text-center'>{row.adjusted}</TableCell>
                                            <TableCell className='text-center font-bold text-red-600'>{row.balance}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    {/* <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card className="shadow-md">
                            <CardHeader className="border-b bg-red-50/50">
                                <CardTitle className="text-base text-red-800">Overall Fees Analysis (Bar)</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6 h-[400px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={overallBarData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="name" />
                                        <YAxis />
                                        <Tooltip />
                                        <Bar dataKey="value" name="Amount" radius={[4, 4, 0, 0]}>
                                            {overallBarData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>

                        <Card className="shadow-md">
                            <CardHeader className="border-b bg-blue-50/50">
                                <CardTitle className="text-base text-blue-800">Overall Fees Analysis (Pie)</CardTitle>
                            </CardHeader>
                            <CardContent className="pt-6 h-[400px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={overallPieData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={80}
                                            outerRadius={120}
                                            paddingAngle={2}
                                            dataKey="value"
                                        >
                                            {overallPieData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>
                    </div> */}
                </div>
            )}

            {!isLoading && hasData && viewMode === 'detailed' && (
                <div className='fade-in slide-in-from-bottom-4 animate-in space-y-6 duration-500'>
                    <Card>
                        <Tabs defaultValue='data' className='w-full'>
                            <CardHeader className='border-b pb-0'>
                                <TabsList className='grid w-full max-w-md grid-cols-3'>
                                    <TabsTrigger value='data'>Data Analysis</TabsTrigger>
                                    <TabsTrigger value='bar'>Bar Graph</TabsTrigger>
                                    <TabsTrigger value='line'>Area Graph</TabsTrigger>
                                </TabsList>
                            </CardHeader>
                            <CardContent className='pt-6'>
                                <TabsContent value='data' className='mt-0'>
                                    <Table>
                                        <TableHeader className='bg-slate-50'>
                                            <TableRow>
                                                <TableHead>Fee Head</TableHead>
                                                <TableHead className='text-center'>Receivable</TableHead>
                                                <TableHead className='text-center'>Concession</TableHead>
                                                <TableHead className='text-center'>Collection</TableHead>
                                                <TableHead className='text-center'>Adjustment</TableHead>
                                                <TableHead className='text-center'>Balance</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {detailedData.map((row, index) => (
                                                <TableRow key={index} className='hover:bg-slate-50'>
                                                    <TableCell className='font-medium'>{row.fmH_FeeName}</TableCell>
                                                    <TableCell className='text-center'>{row.fsS_CurrentYrCharges}</TableCell>
                                                    <TableCell className='text-center'>{row.fsS_ConcessionAmount}</TableCell>
                                                    <TableCell className='text-center font-bold text-green-600'>
                                                        {row.fsS_PaidAmount}
                                                    </TableCell>
                                                    <TableCell className='text-center'>{row.fsS_CurrentYrCharges}</TableCell>
                                                    <TableCell className='text-center font-bold text-red-600'>{row.fmH_FeeName}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TabsContent>
                                <TabsContent value='bar' className='mt-0 h-[500px]'>
                                    <ResponsiveContainer width='100%' height='100%'>
                                        <BarChart data={detailedChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray='3 3' vertical={false} />
                                            <XAxis dataKey='name' />
                                            <YAxis />
                                            <Tooltip />
                                            <Legend />
                                            <Bar dataKey='Receivable' fill='#3498DB' radius={[4, 4, 0, 0]} />
                                            <Bar dataKey='Concession' fill='#76D7C4' radius={[4, 4, 0, 0]} />
                                            <Bar dataKey='Collection' fill='#808B96' radius={[4, 4, 0, 0]} />
                                            <Bar dataKey='Adjustment' fill='#80DEEA' radius={[4, 4, 0, 0]} />
                                            <Bar dataKey='Balance' fill='#C5E1A5' radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </TabsContent>
                                <TabsContent value='line' className='mt-0 h-[500px]'>
                                    <ResponsiveContainer width='100%' height='100%'>
                                        <AreaChart data={detailedChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray='3 3' vertical={false} />
                                            <XAxis dataKey='name' />
                                            <YAxis />
                                            <Tooltip />
                                            <Legend />
                                            <Area type='monotone' dataKey='Receivable' stackId='1' stroke='#3498DB' fill='#3498DB' />
                                            <Area type='monotone' dataKey='Concession' stackId='1' stroke='#76D7C4' fill='#76D7C4' />
                                            <Area type='monotone' dataKey='Collection' stackId='1' stroke='#808B96' fill='#808B96' />
                                            <Area type='monotone' dataKey='Adjustment' stackId='1' stroke='#80DEEA' fill='#80DEEA' />
                                            <Area type='monotone' dataKey='Balance' stackId='1' stroke='#C5E1A5' fill='#C5E1A5' />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </TabsContent>
                            </CardContent>
                        </Tabs>
                    </Card>
                </div>
            )}
        </div>
    );
}
