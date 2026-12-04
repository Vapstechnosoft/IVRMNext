'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import jsPDF from 'jspdf';
import {
    AlertCircle,
    Award,
    BookOpen,
    Briefcase,
    CheckCircle2,
    Compass,
    Download,
    GraduationCap,
    Lightbulb,
    Loader2,
    MapPin,
    RefreshCw,
    Sparkles,
    Target
} from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';

interface StreamRecommendation {
    stream: string;
    fitScore: number;
    whyItFits: string;
    keySubjects: string[];
}

interface CareerPath {
    title: string;
    industry: string;
    matchPercentage: number;
    description: string;
    degreePathways: string[];
    entranceExams: string[];
    keySkillsToBuild: string[];
    growthOutlook: string;
}

interface RoadmapPhase {
    phase: string;
    timeline: string;
    milestones: string[];
}

interface CareerGuidanceResult {
    profileHeadline: string;
    counselorOverview: string;
    recommendedStreams: StreamRecommendation[];
    careerPaths: CareerPath[];
    actionRoadmap: RoadmapPhase[];
    counselorTips: string[];
}

const INTEREST_OPTIONS = [
    'Technology & AI',
    'Medicine & Healthcare',
    'Finance & Business',
    'Design & Creative Arts',
    'Pure Sciences & Research',
    'Law & Public Policy',
    'Teaching & Education',
    'Media & Communication'
];

const PRESETS: Record<string, { label: string; interests: string[]; subjects: string; skills: string; question: string }> = {
    tech: {
        label: 'Tech & Engineering',
        interests: ['Technology & AI', 'Pure Sciences & Research'],
        subjects: 'Mathematics, Computer Science, Physics',
        skills: 'Coding, logical puzzles, building apps, robotics',
        question: 'Which engineering/tech specializations and entrance exams should I target after school?'
    },
    medical: {
        label: 'Medical & Healthcare',
        interests: ['Medicine & Healthcare', 'Pure Sciences & Research'],
        subjects: 'Biology, Chemistry, Psychology',
        skills: 'Attention to detail, empathy, laboratory experiments',
        question: 'What career options exist in medicine, biotech, and allied healthcare?'
    },
    business: {
        label: 'Commerce & FinTech',
        interests: ['Finance & Business', 'Technology & AI'],
        subjects: 'Economics, Accountancy, Mathematics, Business Studies',
        skills: 'Data analysis, leadership, communication, financial planning',
        question: 'Compare CA, FinTech, Management, and Economics pathways for high-growth careers.'
    },
    creative: {
        label: 'Design, Law & Humanities',
        interests: ['Design & Creative Arts', 'Law & Public Policy', 'Media & Communication'],
        subjects: 'English, History, Political Science, Fine Arts',
        skills: 'Debating, storytelling, UI/visual design, critical writing',
        question: 'What modern careers combine creativity, law, or communication with strong growth?'
    }
};

export default function AICareerGuidancePage() {
    const [gradeLevel, setGradeLevel] = useState('High School (Grades 9-10)');
    const [interests, setInterests] = useState<string[]>(['Technology & AI']);
    const [favoriteSubjects, setFavoriteSubjects] = useState('Mathematics, Computer Science, Science');
    const [skillsAndHobbies, setSkillsAndHobbies] = useState('Problem solving, building small projects, teamwork');
    const [regionPreference, setRegionPreference] = useState('India & Global Universities');
    const [careerQuestion, setCareerQuestion] = useState('');

    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [guidance, setGuidance] = useState<CareerGuidanceResult | null>(null);

    const toggleInterest = (item: string) => {
        setInterests((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));
    };

    const applyPreset = (key: string) => {
        const preset = PRESETS[key];
        if (!preset) return;
        setInterests(preset.interests);
        setFavoriteSubjects(preset.subjects);
        setSkillsAndHobbies(preset.skills);
        setCareerQuestion(preset.question);
        toast.success(`Loaded "${preset.label}" profile`);
    };

    const handleGenerate = async () => {
        if (!favoriteSubjects.trim() && interests.length === 0 && !skillsAndHobbies.trim() && !careerQuestion.trim()) {
            toast.error('Please enter your subjects, interests, or a career question.');
            return;
        }

        setIsLoading(true);
        setErrorMessage(null);

        try {
            const res = await fetch('/api/ai-career-guidance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    gradeLevel,
                    interests,
                    favoriteSubjects,
                    skillsAndHobbies,
                    regionPreference,
                    careerQuestion
                })
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Failed to generate career guidance.');
            }

            setGuidance(data.guidance);
            toast.success('Personalized career roadmap ready!');
        } catch (err: any) {
            const msg = err?.message || 'Unable to generate career guidance.';
            setErrorMessage(msg);
            toast.error(msg);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDownloadPdf = () => {
        if (!guidance) return;
        const doc = new jsPDF();
        let y = 18;
        const pageHeight = doc.internal.pageSize.height;

        const addLine = (text: string, size = 10, bold = false, spacing = 5.5) => {
            doc.setFontSize(size);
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

        addLine('AI Career Guidance Report', 17, true, 8);
        addLine(`Stage: ${gradeLevel}  |  Target: ${regionPreference}`, 9.5, false, 6);
        addLine(guidance.profileHeadline, 13, true, 7);
        addLine(guidance.counselorOverview, 10, false, 7);

        addLine('Recommended Academic Streams', 12, true, 6.5);
        for (const s of guidance.recommendedStreams || []) {
            addLine(`• ${s.stream} (${s.fitScore}% Fit): ${s.whyItFits}`, 9.5, false, 5);
        }
        y += 3;

        addLine('Top Career Pathways', 12, true, 6.5);
        for (const c of guidance.careerPaths || []) {
            addLine(`• ${c.title} [${c.industry}] — ${c.matchPercentage}% Match`, 10, true, 5);
            addLine(`  Degrees: ${(c.degreePathways || []).join(', ')}`, 9.5, false, 5);
            addLine(`  Exams: ${(c.entranceExams || []).join(', ')}`, 9.5, false, 5);
        }
        y += 3;

        addLine('Action Roadmap', 12, true, 6.5);
        for (const r of guidance.actionRoadmap || []) {
            addLine(`${r.phase} (${r.timeline})`, 10, true, 5);
            for (const m of r.milestones || []) {
                addLine(`  - ${m}`, 9.5, false, 5);
            }
        }

        doc.save('AI_Career_Guidance_Report.pdf');
        toast.success('Career guidance PDF downloaded');
    };

    const chartData = (guidance?.careerPaths || []).map((c) => ({
        name: c.title.length > 22 ? `${c.title.slice(0, 20)}…` : c.title,
        match: c.matchPercentage
    }));

    return (
        <div className='mx-auto max-w-6xl space-y-6 p-4 md:p-8'>
            {/* Header Banner */}
            <div className='relative overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-600 p-6 text-white shadow-xl md:p-8'>
                <div className='relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center'>
                    <div className='space-y-2'>
                        <div className='inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 font-semibold text-xs backdrop-blur-sm'>
                            <Sparkles className='h-3.5 w-3.5' />
                            AI Edge • Academic & Career Advisory
                        </div>
                        <h1 className='flex items-center gap-3 font-bold text-2xl tracking-tight md:text-3xl'>
                            <GraduationCap className='h-8 w-8 text-purple-200' />
                            AI Career Guidance
                        </h1>
                        <p className='max-w-2xl text-sm text-white/85 md:text-base'>
                            Explore tailored academic streams, high-growth career pathways, required entrance exams, and step-by-step
                            preparation roadmaps powered by AI.
                        </p>
                    </div>
                    {guidance && (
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
                                onClick={() => setGuidance(null)}
                                className='gap-2 border-white/30 bg-white/10 text-white hover:bg-white/20'>
                                <RefreshCw className='h-4 w-4' />
                                New Guidance
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {errorMessage && (
                <Alert variant='destructive'>
                    <AlertCircle className='h-4 w-4' />
                    <AlertTitle>Unable to Generate Guidance</AlertTitle>
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}

            {!guidance ? (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className='grid gap-6 lg:grid-cols-3'>
                    <Card className='lg:col-span-2'>
                        <CardHeader className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                            <div>
                                <CardTitle className='flex items-center gap-2 text-xl'>
                                    <Compass className='h-5 w-5 text-purple-600' />
                                    Student Profile & Interests
                                </CardTitle>
                                <CardDescription>
                                    Select interest domains or load a preset to explore matching streams and careers.
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent className='space-y-5'>
                            {/* Presets */}
                            <div className='space-y-2'>
                                <Label className='text-muted-foreground text-xs uppercase tracking-wider'>Quick Sample Profiles</Label>
                                <div className='flex flex-wrap gap-2'>
                                    {Object.entries(PRESETS).map(([key, item]) => (
                                        <Button key={key} type='button' variant='outline' size='sm' onClick={() => applyPreset(key)}>
                                            {item.label}
                                        </Button>
                                    ))}
                                </div>
                            </div>

                            {/* Interest Pills */}
                            <div className='space-y-2'>
                                <Label>Interest Domains</Label>
                                <div className='flex flex-wrap gap-2'>
                                    {INTEREST_OPTIONS.map((option) => {
                                        const active = interests.includes(option);
                                        return (
                                            <button
                                                key={option}
                                                type='button'
                                                onClick={() => toggleInterest(option)}
                                                className={cn(
                                                    'rounded-full border px-3.5 py-1.5 font-medium text-xs transition-all',
                                                    active
                                                        ? 'border-purple-600 bg-purple-600 text-white shadow-sm'
                                                        : 'border-border bg-white text-slate-700 hover:border-purple-300 dark:bg-zinc-900 dark:text-zinc-300'
                                                )}>
                                                {option}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className='grid gap-4 md:grid-cols-2'>
                                <div className='space-y-1.5'>
                                    <Label>Favorite / Strong Subjects</Label>
                                    <Input
                                        value={favoriteSubjects}
                                        onChange={(e) => setFavoriteSubjects(e.target.value)}
                                        placeholder='e.g. Mathematics, Biology, Economics'
                                    />
                                </div>
                                <div className='space-y-1.5'>
                                    <Label>Skills, Strengths & Hobbies</Label>
                                    <Input
                                        value={skillsAndHobbies}
                                        onChange={(e) => setSkillsAndHobbies(e.target.value)}
                                        placeholder='e.g. Coding, drawing, debating, analytics'
                                    />
                                </div>
                            </div>

                            <div className='space-y-1.5'>
                                <Label>Specific Career Question or Goal (Optional)</Label>
                                <Textarea
                                    value={careerQuestion}
                                    onChange={(e) => setCareerQuestion(e.target.value)}
                                    placeholder='e.g. Should I choose PCM or Commerce after Class 10? Which entrance exams fit AI & Data Science?'
                                    className='min-h-[85px]'
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className='flex flex-col'>
                        <CardHeader>
                            <CardTitle className='flex items-center gap-2 text-lg'>
                                <Target className='h-5 w-5 text-indigo-600' />
                                Academic Stage & Goals
                            </CardTitle>
                        </CardHeader>
                        <CardContent className='flex-1 space-y-4'>
                            <div className='space-y-1.5'>
                                <Label>Current Education Stage</Label>
                                <Select value={gradeLevel} onValueChange={setGradeLevel}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value='Middle School (Grades 6-8)'>Middle School (Grades 6-8)</SelectItem>
                                        <SelectItem value='High School (Grades 9-10)'>High School (Grades 9-10)</SelectItem>
                                        <SelectItem value='Senior Secondary (Grades 11-12)'>Senior Secondary (Grades 11-12)</SelectItem>
                                        <SelectItem value='Undergraduate / College'>Undergraduate / College</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className='space-y-1.5'>
                                <Label>Target Higher Education Region</Label>
                                <Select value={regionPreference} onValueChange={setRegionPreference}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value='India & Global Universities'>India & Global Universities</SelectItem>
                                        <SelectItem value='India (IITs, NITs, AIIMS, DU, CUET, etc.)'>India Focus</SelectItem>
                                        <SelectItem value='International (US, UK, Europe, Singapore)'>
                                            International Study Abroad
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className='space-y-2 rounded-2xl border bg-purple-50/50 p-4 text-xs dark:bg-zinc-900'>
                                <p className='font-semibold text-purple-900 dark:text-purple-200'>What You Will Receive:</p>
                                <ul className='space-y-1.5 text-muted-foreground'>
                                    <li className='flex items-center gap-2'>
                                        <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' />
                                        Recommended academic streams & subjects
                                    </li>
                                    <li className='flex items-center gap-2'>
                                        <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' />
                                        Top career matches, degrees & entrance exams
                                    </li>
                                    <li className='flex items-center gap-2'>
                                        <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600' />
                                        Multi-stage preparation roadmap & PDF report
                                    </li>
                                </ul>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button
                                size='lg'
                                onClick={handleGenerate}
                                disabled={isLoading}
                                className='w-full gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700'>
                                {isLoading ? (
                                    <>
                                        <Loader2 className='h-4 w-4 animate-spin' />
                                        Generating Career Guidance...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className='h-4 w-4' />
                                        Get AI Career Guidance
                                    </>
                                )}
                            </Button>
                        </CardFooter>
                    </Card>
                </motion.div>
            ) : (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className='space-y-6'>
                    {/* Overview Card */}
                    <Card className='border-purple-200 bg-gradient-to-br from-purple-50/70 via-white to-indigo-50/50 dark:from-purple-950/30 dark:via-zinc-900 dark:to-zinc-900'>
                        <CardContent className='space-y-2.5 pt-6'>
                            <Badge className='bg-purple-600 text-white hover:bg-purple-600'>{gradeLevel}</Badge>
                            <h2 className='font-bold text-2xl md:text-3xl'>{guidance.profileHeadline}</h2>
                            <p className='text-muted-foreground text-sm leading-relaxed md:text-base'>{guidance.counselorOverview}</p>
                        </CardContent>
                    </Card>

                    <Tabs defaultValue='careers' className='w-full'>
                        <TabsList className='grid w-full grid-cols-3'>
                            <TabsTrigger value='careers'>Career Pathways</TabsTrigger>
                            <TabsTrigger value='streams'>Streams & Subjects</TabsTrigger>
                            <TabsTrigger value='roadmap'>Action Roadmap</TabsTrigger>
                        </TabsList>

                        {/* Tab 1: Career Pathways */}
                        <TabsContent value='careers' className='mt-4 space-y-6'>
                            <Card>
                                <CardHeader>
                                    <CardTitle className='text-base'>Career Alignment Score (%)</CardTitle>
                                </CardHeader>
                                <CardContent className='h-[240px]'>
                                    <ResponsiveContainer width='100%' height='100%'>
                                        <BarChart data={chartData} layout='vertical' margin={{ left: 10, right: 20 }}>
                                            <CartesianGrid strokeDasharray='3 3' />
                                            <XAxis type='number' domain={[0, 100]} />
                                            <YAxis type='category' dataKey='name' width={150} tick={{ fontSize: 12 }} />
                                            <Tooltip />
                                            <Bar dataKey='match' name='Match %' fill='#7c3aed' radius={[0, 6, 6, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </CardContent>
                            </Card>

                            <div className='grid gap-4 md:grid-cols-2'>
                                {guidance.careerPaths?.map((career) => (
                                    <Card key={career.title} className='flex flex-col border-indigo-100'>
                                        <CardHeader className='pb-3'>
                                            <div className='flex items-start justify-between gap-2'>
                                                <div>
                                                    <CardTitle className='flex items-center gap-2 text-lg'>
                                                        <Briefcase className='h-4 w-4 text-purple-600' />
                                                        {career.title}
                                                    </CardTitle>
                                                    <CardDescription>{career.industry}</CardDescription>
                                                </div>
                                                <Badge className='bg-emerald-100 text-emerald-800 hover:bg-emerald-100'>
                                                    {career.matchPercentage}% Match
                                                </Badge>
                                            </div>
                                        </CardHeader>
                                        <CardContent className='flex-1 space-y-3 text-sm'>
                                            <p className='text-muted-foreground leading-relaxed'>{career.description}</p>
                                            <div>
                                                <span className='font-semibold text-indigo-600 text-xs uppercase tracking-wider'>
                                                    Degree Pathways:
                                                </span>
                                                <p className='mt-0.5 text-xs'>{(career.degreePathways || []).join(' • ')}</p>
                                            </div>
                                            <div>
                                                <span className='font-semibold text-purple-600 text-xs uppercase tracking-wider'>
                                                    Key Entrance Exams:
                                                </span>
                                                <div className='mt-1 flex flex-wrap gap-1.5'>
                                                    {(career.entranceExams || []).map((exam) => (
                                                        <Badge key={exam} variant='outline' className='text-xs'>
                                                            {exam}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <span className='font-semibold text-emerald-600 text-xs uppercase tracking-wider'>
                                                    Skills to Build:
                                                </span>
                                                <div className='mt-1 flex flex-wrap gap-1.5'>
                                                    {(career.keySkillsToBuild || []).map((skill) => (
                                                        <Badge key={skill} variant='secondary' className='text-xs'>
                                                            {skill}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                            <p className='rounded-xl bg-slate-50 p-2.5 text-muted-foreground text-xs dark:bg-zinc-800'>
                                                <strong>Outlook:</strong> {career.growthOutlook}
                                            </p>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </TabsContent>

                        {/* Tab 2: Streams */}
                        <TabsContent value='streams' className='mt-4 grid gap-4 md:grid-cols-2'>
                            {guidance.recommendedStreams?.map((stream) => (
                                <Card key={stream.stream}>
                                    <CardHeader>
                                        <div className='flex items-center justify-between gap-2'>
                                            <CardTitle className='flex items-center gap-2 text-lg'>
                                                <BookOpen className='h-5 w-5 text-indigo-600' />
                                                {stream.stream}
                                            </CardTitle>
                                            <Badge variant='secondary'>{stream.fitScore}% Fit</Badge>
                                        </div>
                                        <Progress value={stream.fitScore} className='mt-2 h-2' />
                                    </CardHeader>
                                    <CardContent className='space-y-3'>
                                        <p className='text-muted-foreground text-sm leading-relaxed'>{stream.whyItFits}</p>
                                        <div className='flex flex-wrap gap-1.5'>
                                            {(stream.keySubjects || []).map((sub) => (
                                                <Badge key={sub} variant='outline'>
                                                    {sub}
                                                </Badge>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </TabsContent>

                        {/* Tab 3: Roadmap */}
                        <TabsContent value='roadmap' className='mt-4 space-y-6'>
                            <div className='grid gap-4 md:grid-cols-3'>
                                {guidance.actionRoadmap?.map((phase, idx) => (
                                    <Card key={phase.phase} className='border-indigo-100'>
                                        <CardHeader className='pb-3'>
                                            <Badge variant='outline' className='w-fit gap-1 text-indigo-600'>
                                                <MapPin className='h-3 w-3' />
                                                Step {idx + 1} • {phase.timeline}
                                            </Badge>
                                            <CardTitle className='pt-1 text-base'>{phase.phase}</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <ul className='space-y-2'>
                                                {(phase.milestones || []).map((m, mIdx) => (
                                                    <li key={mIdx} className='flex items-start gap-2 text-sm'>
                                                        <CheckCircle2 className='mt-0.5 h-4 w-4 shrink-0 text-emerald-600' />
                                                        <span>{m}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>

                            <Card>
                                <CardHeader>
                                    <CardTitle className='flex items-center gap-2 text-base'>
                                        <Lightbulb className='h-5 w-5 text-amber-500' />
                                        Counselor Recommendations
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className='grid gap-3 md:grid-cols-2'>
                                    {guidance.counselorTips?.map((tip, idx) => (
                                        <div
                                            key={idx}
                                            className='flex items-start gap-2.5 rounded-xl border bg-slate-50/70 p-3.5 dark:bg-zinc-800/60'>
                                            <Award className='mt-0.5 h-4 w-4 shrink-0 text-purple-600' />
                                            <p className='text-sm'>{tip}</p>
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
