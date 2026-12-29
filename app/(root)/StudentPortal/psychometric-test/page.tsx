'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';
import jsPDF from 'jspdf';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    Award,
    BookOpen,
    BrainCircuit,
    Briefcase,
    CheckCircle2,
    Compass,
    Download,
    Lightbulb,
    Loader2,
    RefreshCw,
    Sparkles,
    Target,
    TrendingUp
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    PolarAngleAxis,
    PolarGrid,
    PolarRadiusAxis,
    Radar,
    RadarChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts';
import { toast } from 'sonner';

interface PsychometricOption {
    id: string;
    text: string;
    traitTag: string;
}

interface PsychometricQuestion {
    id: number;
    dimension: string;
    scenario: string;
    options: PsychometricOption[];
}

interface DimensionScore {
    dimension: string;
    score: number;
    level: string;
    insight: string;
}

interface PsychometricReport {
    archetypeTitle: string;
    archetypeTagline: string;
    overallSummary: string;
    dimensionScores: DimensionScore[];
    learningStyle: {
        primary: string;
        secondary: string;
        description: string;
        studyTips: string[];
    };
    topStrengths: { title: string; description: string }[];
    growthOpportunities: { area: string; actionableStep: string }[];
    careerRecommendations: {
        role: string;
        streamOrField: string;
        matchPercentage: number;
        reason: string;
    }[];
    recommendedSubjects: string[];
}

const GRADE_LEVELS = [
    'Middle School (Grades 6-8)',
    'High School (Grades 9-10)',
    'Senior Secondary (Grades 11-12)',
    'College / Undergraduate'
];

const FOCUS_AREAS = [
    'Holistic Aptitude & Personality Profile',
    'Career & Academic Stream Discovery',
    'Learning Style & Study Habits',
    'Logical & Analytical Problem Solving',
    'Emotional Intelligence & Teamwork'
];

export default function StudentPsychometricTestPage() {
    const { data: session } = useSession();
    const studentName = session?.name || (session as any)?.user?.name || 'Student';

    const [step, setStep] = useState<'setup' | 'testing' | 'results'>('setup');
    const [gradeLevel, setGradeLevel] = useState(GRADE_LEVELS[1]);
    const [focusArea, setFocusArea] = useState(FOCUS_AREAS[0]);
    const [questionCount, setQuestionCount] = useState('10');

    const [isGenerating, setIsGenerating] = useState(false);
    const [isEvaluating, setIsEvaluating] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const [questions, setQuestions] = useState<PsychometricQuestion[]>([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState<Record<number, string>>({});
    const [report, setReport] = useState<PsychometricReport | null>(null);

    const answeredCount = Object.keys(answers).length;
    const progressPercent = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;
    const currentQuestion = questions[currentIdx];

    const handleStartTest = async () => {
        setIsGenerating(true);
        setErrorMessage(null);
        try {
            const res = await fetch('/api/student/psychometric-test', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'generate',
                    gradeLevel,
                    focusArea,
                    questionCount: Number(questionCount)
                })
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Failed to generate psychometric assessment.');
            }

            setQuestions(data.questions || []);
            setAnswers({});
            setCurrentIdx(0);
            setReport(null);
            setStep('testing');
            toast.success('Your personalized assessment is ready!');
        } catch (err: any) {
            const msg = err?.message || 'Unable to start assessment. Please try again.';
            setErrorMessage(msg);
            toast.error(msg);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSelectOption = (questionId: number, optionId: string) => {
        setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
    };

    const handleSubmitTest = async () => {
        if (answeredCount < questions.length) {
            const firstUnanswered = questions.findIndex((q) => !answers[q.id]);
            if (firstUnanswered !== -1) setCurrentIdx(firstUnanswered);
            toast.error(`Please answer all questions (${answeredCount}/${questions.length} completed).`);
            return;
        }

        setIsEvaluating(true);
        setErrorMessage(null);
        try {
            const res = await fetch('/api/student/psychometric-test', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'evaluate',
                    gradeLevel,
                    focusArea,
                    studentName,
                    questions,
                    answers
                })
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Failed to evaluate assessment.');
            }

            setReport(data.report);
            setStep('results');
            toast.success('Psychometric profile generated!');
        } catch (err: any) {
            const msg = err?.message || 'Failed to analyze your responses.';
            setErrorMessage(msg);
            toast.error(msg);
        } finally {
            setIsEvaluating(false);
        }
    };

    const handleDownloadPdf = () => {
        if (!report) return;
        const doc = new jsPDF();
        let y = 18;
        const pageHeight = doc.internal.pageSize.height;

        const addLine = (text: string, fontSize = 11, bold = false, spacing = 6) => {
            doc.setFontSize(fontSize);
            doc.setFont('helvetica', bold ? 'bold' : 'normal');
            const lines = doc.splitTextToSize(text, 178);
            for (const line of lines) {
                if (y > pageHeight - 16) {
                    doc.addPage();
                    y = 18;
                }
                doc.text(line, 16, y);
                y += spacing;
            }
        };

        addLine('AI Psychometric Assessment Report', 18, true, 8);
        addLine(`Student: ${studentName}  |  Level: ${gradeLevel}`, 10, false, 6);
        addLine(`Focus: ${focusArea}`, 10, false, 8);

        addLine(`Archetype: ${report.archetypeTitle}`, 14, true, 7);
        addLine(report.archetypeTagline, 11, false, 6);
        addLine(report.overallSummary, 10, false, 8);

        addLine('Dimension Scores', 13, true, 7);
        for (const d of report.dimensionScores || []) {
            addLine(`• ${d.dimension}: ${d.score}% (${d.level}) — ${d.insight}`, 10, false, 5);
        }
        y += 4;

        if (report.learningStyle) {
            addLine(`Learning Style: ${report.learningStyle.primary} / ${report.learningStyle.secondary}`, 13, true, 7);
            addLine(report.learningStyle.description, 10, false, 5);
            for (const tip of report.learningStyle.studyTips || []) {
                addLine(`  - ${tip}`, 10, false, 5);
            }
            y += 4;
        }

        addLine('Top Career & Stream Alignments', 13, true, 7);
        for (const c of report.careerRecommendations || []) {
            addLine(`• ${c.role} (${c.streamOrField}) — ${c.matchPercentage}% Match: ${c.reason}`, 10, false, 5);
        }

        doc.save('Psychometric_Assessment_Report.pdf');
        toast.success('Report downloaded as PDF');
    };

    const handleRetake = () => {
        setStep('setup');
        setQuestions([]);
        setAnswers({});
        setCurrentIdx(0);
        setReport(null);
        setErrorMessage(null);
    };

    const radarData = (report?.dimensionScores || []).map((d) => ({
        subject: d.dimension.split('&')[0].trim(),
        fullDimension: d.dimension,
        score: d.score,
        fullMark: 100
    }));

    return (
        <div className='mx-auto max-w-5xl space-y-6 p-4 md:p-8'>
            {/* Header Banner */}
            <div className='relative overflow-hidden rounded-3xl border border-purple-100 bg-gradient-to-r from-indigo-600 via-purple-600 to-violet-600 p-6 text-white shadow-xl md:p-8'>
                <div className='relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center'>
                    <div className='space-y-2'>
                        <div className='inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 font-semibold text-xs backdrop-blur-sm'>
                            <Sparkles className='h-3.5 w-3.5' />
                            AI Edge • Student Discovery
                        </div>
                        <h1 className='flex items-center gap-3 font-bold text-2xl tracking-tight md:text-3xl'>
                            <BrainCircuit className='h-8 w-8 text-purple-200' />
                            AI Psychometric Test
                        </h1>
                        <p className='max-w-2xl text-sm text-white/85 md:text-base'>
                            Discover your natural strengths, cognitive aptitude, preferred learning style, and best-fit academic streams or
                            career paths.
                        </p>
                    </div>
                    {step === 'results' && report && (
                        <div className='flex flex-wrap gap-2'>
                            <Button
                                variant='secondary'
                                onClick={handleDownloadPdf}
                                className='gap-2 bg-white text-purple-700 hover:bg-purple-50'>
                                <Download className='h-4 w-4' />
                                Download PDF
                            </Button>
                            <Button
                                variant='outline'
                                onClick={handleRetake}
                                className='gap-2 border-white/30 bg-white/10 text-white hover:bg-white/20'>
                                <RefreshCw className='h-4 w-4' />
                                Retake Test
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {errorMessage && (
                <Alert variant='destructive'>
                    <AlertCircle className='h-4 w-4' />
                    <AlertTitle>Notice</AlertTitle>
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}

            {/* STEP 1: SETUP */}
            {step === 'setup' && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className='grid gap-6 md:grid-cols-3'>
                    <Card className='md:col-span-2'>
                        <CardHeader>
                            <CardTitle className='flex items-center gap-2 text-xl'>
                                <Compass className='h-5 w-5 text-purple-600' />
                                Configure Your Assessment
                            </CardTitle>
                            <CardDescription>
                                Every question is scenario-based with no right or wrong answers. Choose what genuinely fits you best.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className='space-y-5'>
                            <div className='space-y-2'>
                                <Label>Education Level</Label>
                                <Select value={gradeLevel} onValueChange={setGradeLevel}>
                                    <SelectTrigger>
                                        <SelectValue placeholder='Select grade level' />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {GRADE_LEVELS.map((level) => (
                                            <SelectItem key={level} value={level}>
                                                {level}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className='space-y-2'>
                                <Label>Assessment Focus</Label>
                                <Select value={focusArea} onValueChange={setFocusArea}>
                                    <SelectTrigger>
                                        <SelectValue placeholder='Select focus area' />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {FOCUS_AREAS.map((area) => (
                                            <SelectItem key={area} value={area}>
                                                {area}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className='space-y-2'>
                                <Label>Test Length</Label>
                                <Select value={questionCount} onValueChange={setQuestionCount}>
                                    <SelectTrigger>
                                        <SelectValue placeholder='Select test length' />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value='10'>Quick Assessment — 10 Questions (~3 mins)</SelectItem>
                                        <SelectItem value='15'>Comprehensive Assessment — 15 Questions (~5 mins)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button
                                size='lg'
                                onClick={handleStartTest}
                                disabled={isGenerating}
                                className='w-full gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700'>
                                {isGenerating ? (
                                    <>
                                        <Loader2 className='h-4 w-4 animate-spin' />
                                        Generating Personalized Questions...
                                    </>
                                ) : (
                                    <>
                                        Start Psychometric Test
                                        <ArrowRight className='h-4 w-4' />
                                    </>
                                )}
                            </Button>
                        </CardFooter>
                    </Card>

                    <Card className='border-purple-100 bg-purple-50/40 dark:bg-zinc-900'>
                        <CardHeader>
                            <CardTitle className='text-base'>5 Dimensions Measured</CardTitle>
                        </CardHeader>
                        <CardContent className='space-y-3 text-sm'>
                            {[
                                { label: 'Logical & Analytical Reasoning', icon: Target },
                                { label: 'Creative & Spatial Thinking', icon: Lightbulb },
                                { label: 'Social & Interpersonal Empathy', icon: Award },
                                { label: 'Leadership & Execution', icon: TrendingUp },
                                { label: 'Learning Style & Adaptability', icon: BookOpen }
                            ].map((item) => (
                                <div
                                    key={item.label}
                                    className='flex items-center gap-2.5 rounded-xl bg-white p-2.5 shadow-sm dark:bg-zinc-800'>
                                    <item.icon className='h-4 w-4 shrink-0 text-purple-600' />
                                    <span className='font-medium text-xs'>{item.label}</span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </motion.div>
            )}

            {/* STEP 2: INTERACTIVE TEST */}
            {step === 'testing' && currentQuestion && (
                <div className='space-y-6'>
                    <Card>
                        <CardContent className='space-y-4 pt-6'>
                            <div className='flex flex-wrap items-center justify-between gap-2'>
                                <span className='font-semibold text-sm'>
                                    Question {currentIdx + 1} of {questions.length}
                                </span>
                                <Badge
                                    variant='secondary'
                                    className='bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-200'>
                                    {currentQuestion.dimension}
                                </Badge>
                                <span className='text-muted-foreground text-xs'>
                                    {answeredCount}/{questions.length} answered ({progressPercent}%)
                                </span>
                            </div>
                            <Progress value={progressPercent} className='h-2' />

                            {/* Quick Question Pills */}
                            <div className='flex flex-wrap gap-1.5 pt-1'>
                                {questions.map((q, idx) => {
                                    const isAnswered = Boolean(answers[q.id]);
                                    const isCurrent = idx === currentIdx;
                                    return (
                                        <button
                                            key={q.id}
                                            type='button'
                                            onClick={() => setCurrentIdx(idx)}
                                            className={cn(
                                                'flex h-7 w-7 items-center justify-center rounded-lg font-medium text-xs transition-all',
                                                isCurrent
                                                    ? 'bg-purple-600 text-white shadow-sm ring-2 ring-purple-300'
                                                    : isAnswered
                                                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-zinc-800 dark:text-zinc-400'
                                            )}>
                                            {idx + 1}
                                        </button>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>

                    <AnimatePresence mode='wait'>
                        <motion.div
                            key={currentQuestion.id}
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.2 }}>
                            <Card className='border-purple-100 shadow-md'>
                                <CardHeader>
                                    <CardTitle className='text-lg leading-relaxed md:text-xl'>{currentQuestion.scenario}</CardTitle>
                                    <CardDescription>Select the option that feels most natural to you.</CardDescription>
                                </CardHeader>
                                <CardContent className='grid gap-3'>
                                    {currentQuestion.options.map((option) => {
                                        const isSelected = answers[currentQuestion.id] === option.id;
                                        return (
                                            <button
                                                key={option.id}
                                                type='button'
                                                onClick={() => handleSelectOption(currentQuestion.id, option.id)}
                                                className={cn(
                                                    'flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all',
                                                    isSelected
                                                        ? 'border-purple-600 bg-purple-50/70 shadow-sm ring-1 ring-purple-600 dark:bg-purple-950/30'
                                                        : 'border-border hover:border-purple-300 hover:bg-slate-50 dark:hover:bg-zinc-800/60'
                                                )}>
                                                <div
                                                    className={cn(
                                                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-bold text-xs',
                                                        isSelected
                                                            ? 'bg-purple-600 text-white'
                                                            : 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300'
                                                    )}>
                                                    {option.id}
                                                </div>
                                                <div className='flex-1 space-y-1'>
                                                    <p className='font-medium text-sm leading-snug md:text-base'>{option.text}</p>
                                                </div>
                                                {isSelected && <CheckCircle2 className='h-5 w-5 shrink-0 text-purple-600' />}
                                            </button>
                                        );
                                    })}
                                </CardContent>
                                <CardFooter className='flex items-center justify-between border-t pt-4'>
                                    <Button
                                        variant='outline'
                                        onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                                        disabled={currentIdx === 0}
                                        className='gap-1.5'>
                                        <ArrowLeft className='h-4 w-4' />
                                        Previous
                                    </Button>

                                    {currentIdx < questions.length - 1 ? (
                                        <Button
                                            onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                                            className='gap-1.5 bg-purple-600 hover:bg-purple-700'>
                                            Next
                                            <ArrowRight className='h-4 w-4' />
                                        </Button>
                                    ) : (
                                        <Button
                                            onClick={handleSubmitTest}
                                            disabled={isEvaluating}
                                            className='gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700'>
                                            {isEvaluating ? (
                                                <>
                                                    <Loader2 className='h-4 w-4 animate-spin' />
                                                    Analyzing Profile...
                                                </>
                                            ) : (
                                                <>
                                                    <Sparkles className='h-4 w-4' />
                                                    Generate AI Report
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </CardFooter>
                            </Card>
                        </motion.div>
                    </AnimatePresence>
                </div>
            )}

            {/* STEP 3: RESULTS DASHBOARD */}
            {step === 'results' && report && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className='space-y-6'>
                    {/* Archetype Card */}
                    <Card className='border-purple-200 bg-gradient-to-br from-purple-50 via-white to-indigo-50/50 dark:from-purple-950/30 dark:via-zinc-900 dark:to-zinc-900'>
                        <CardContent className='space-y-3 pt-6'>
                            <Badge className='bg-purple-600 text-white hover:bg-purple-600'>Your Psychometric Archetype</Badge>
                            <h2 className='font-bold text-2xl text-purple-950 md:text-3xl dark:text-white'>{report.archetypeTitle}</h2>
                            <p className='font-medium text-purple-700 text-sm md:text-base dark:text-purple-300'>
                                {report.archetypeTagline}
                            </p>
                            <p className='text-muted-foreground text-sm leading-relaxed md:text-base'>{report.overallSummary}</p>
                        </CardContent>
                    </Card>

                    <Tabs defaultValue='overview' className='w-full'>
                        <TabsList className='grid w-full grid-cols-2 md:grid-cols-4'>
                            <TabsTrigger value='overview'>Trait Radar & Scores</TabsTrigger>
                            <TabsTrigger value='learning'>Learning Style</TabsTrigger>
                            <TabsTrigger value='careers'>Career & Streams</TabsTrigger>
                            <TabsTrigger value='strengths'>Strengths & Growth</TabsTrigger>
                        </TabsList>

                        {/* Tab 1: Radar & Dimension Scores */}
                        <TabsContent value='overview' className='mt-4 space-y-6'>
                            <div className='grid gap-6 md:grid-cols-2'>
                                <Card>
                                    <CardHeader>
                                        <CardTitle className='text-base'>Aptitude & Trait Radar</CardTitle>
                                    </CardHeader>
                                    <CardContent className='h-[320px]'>
                                        <ResponsiveContainer width='100%' height='100%'>
                                            <RadarChart cx='50%' cy='50%' outerRadius='72%' data={radarData}>
                                                <PolarGrid />
                                                <PolarAngleAxis dataKey='subject' tick={{ fontSize: 11 }} />
                                                <PolarRadiusAxis angle={30} domain={[0, 100]} />
                                                <Radar name='Score' dataKey='score' stroke='#7c3aed' fill='#8b5cf6' fillOpacity={0.35} />
                                                <Tooltip />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className='text-base'>Dimension Comparison</CardTitle>
                                    </CardHeader>
                                    <CardContent className='h-[320px]'>
                                        <ResponsiveContainer width='100%' height='100%'>
                                            <BarChart data={radarData} layout='vertical' margin={{ left: 10, right: 20 }}>
                                                <CartesianGrid strokeDasharray='3 3' />
                                                <XAxis type='number' domain={[0, 100]} />
                                                <YAxis type='category' dataKey='subject' width={110} tick={{ fontSize: 11 }} />
                                                <Tooltip />
                                                <Bar dataKey='score' fill='#6366f1' radius={[0, 6, 6, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </CardContent>
                                </Card>
                            </div>

                            <div className='grid gap-4 md:grid-cols-2'>
                                {report.dimensionScores?.map((dim) => (
                                    <Card key={dim.dimension}>
                                        <CardContent className='space-y-2.5 pt-5'>
                                            <div className='flex items-center justify-between gap-2'>
                                                <h4 className='font-semibold text-sm'>{dim.dimension}</h4>
                                                <Badge variant='outline'>
                                                    {dim.score}% • {dim.level}
                                                </Badge>
                                            </div>
                                            <Progress value={dim.score} className='h-2' />
                                            <p className='text-muted-foreground text-xs leading-relaxed'>{dim.insight}</p>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </TabsContent>

                        {/* Tab 2: Learning Style */}
                        <TabsContent value='learning' className='mt-4'>
                            <Card>
                                <CardHeader>
                                    <div className='flex flex-wrap items-center gap-2'>
                                        <Badge className='bg-indigo-600 text-white'>Primary: {report.learningStyle?.primary}</Badge>
                                        <Badge variant='secondary'>Secondary: {report.learningStyle?.secondary}</Badge>
                                    </div>
                                    <CardTitle className='pt-2 text-xl'>How You Learn Best</CardTitle>
                                    <CardDescription className='text-sm leading-relaxed'>
                                        {report.learningStyle?.description}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className='space-y-3'>
                                    <h4 className='font-semibold text-sm'>Personalized Study Techniques</h4>
                                    <div className='grid gap-3 md:grid-cols-2'>
                                        {report.learningStyle?.studyTips?.map((tip, idx) => (
                                            <div
                                                key={idx}
                                                className='flex items-start gap-2.5 rounded-xl border bg-slate-50/70 p-3.5 dark:bg-zinc-800/60'>
                                                <BookOpen className='mt-0.5 h-4 w-4 shrink-0 text-indigo-600' />
                                                <p className='text-sm'>{tip}</p>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Tab 3: Career & Stream Alignment */}
                        <TabsContent value='careers' className='mt-4 space-y-4'>
                            <div className='grid gap-4 md:grid-cols-2'>
                                {report.careerRecommendations?.map((career) => (
                                    <Card key={career.role} className='border-indigo-100'>
                                        <CardHeader className='pb-3'>
                                            <div className='flex items-start justify-between gap-2'>
                                                <div>
                                                    <CardTitle className='flex items-center gap-2 text-base'>
                                                        <Briefcase className='h-4 w-4 text-indigo-600' />
                                                        {career.role}
                                                    </CardTitle>
                                                    <CardDescription>{career.streamOrField}</CardDescription>
                                                </div>
                                                <Badge className='bg-emerald-100 text-emerald-800 hover:bg-emerald-100'>
                                                    {career.matchPercentage}% Match
                                                </Badge>
                                            </div>
                                        </CardHeader>
                                        <CardContent>
                                            <p className='text-muted-foreground text-sm leading-relaxed'>{career.reason}</p>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>

                            {report.recommendedSubjects?.length > 0 && (
                                <Card>
                                    <CardHeader className='pb-3'>
                                        <CardTitle className='text-base'>Recommended Focus Subjects & Electives</CardTitle>
                                    </CardHeader>
                                    <CardContent className='flex flex-wrap gap-2'>
                                        {report.recommendedSubjects.map((sub) => (
                                            <Badge key={sub} variant='secondary' className='px-3 py-1 text-sm'>
                                                {sub}
                                            </Badge>
                                        ))}
                                    </CardContent>
                                </Card>
                            )}
                        </TabsContent>

                        {/* Tab 4: Strengths & Growth */}
                        <TabsContent value='strengths' className='mt-4 grid gap-6 md:grid-cols-2'>
                            <Card className='border-emerald-100'>
                                <CardHeader>
                                    <CardTitle className='flex items-center gap-2 text-base text-emerald-700 dark:text-emerald-400'>
                                        <Award className='h-5 w-5' />
                                        Core Strengths
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className='space-y-3'>
                                    {report.topStrengths?.map((s) => (
                                        <div key={s.title} className='rounded-xl bg-emerald-50/70 p-3.5 dark:bg-emerald-950/30'>
                                            <h4 className='font-semibold text-sm'>{s.title}</h4>
                                            <p className='mt-1 text-muted-foreground text-xs leading-relaxed'>{s.description}</p>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>

                            <Card className='border-amber-100'>
                                <CardHeader>
                                    <CardTitle className='flex items-center gap-2 text-amber-700 text-base dark:text-amber-400'>
                                        <TrendingUp className='h-5 w-5' />
                                        Growth Opportunities
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className='space-y-3'>
                                    {report.growthOpportunities?.map((g) => (
                                        <div key={g.area} className='rounded-xl bg-amber-50/70 p-3.5 dark:bg-amber-950/30'>
                                            <h4 className='font-semibold text-sm'>{g.area}</h4>
                                            <p className='mt-1 text-muted-foreground text-xs leading-relaxed'>{g.actionableStep}</p>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </motion.div>
            )}
        </div>
    );
}
