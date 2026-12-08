'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';
import jsPDF from 'jspdf';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Download,
    Eye,
    FileText,
    Layers,
    Lightbulb,
    Loader2,
    RotateCcw,
    RotateCw,
    Shuffle,
    Sparkles,
    Upload,
    X
} from 'lucide-react';
import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

interface ImportantTopic {
    topic: string;
    importance: string;
    keyTakeaway: string;
}

interface Flashcard {
    id: number;
    topic: string;
    difficulty: string;
    front: string;
    back: string;
    hint?: string;
}

interface RevisionDeck {
    deckTitle: string;
    summary: string;
    importantTopics: ImportantTopic[];
    flashcards: Flashcard[];
}

type NavDirection = 'next' | 'prev';

const STACK_CARD_VARIANTS = {
    enter: (direction: NavDirection) =>
        direction === 'next'
            ? { x: 0, y: 18, scale: 0.94, rotate: 1.5, rotateY: 0, opacity: 0.75 }
            : { x: -340, y: 80, scale: 0.85, rotate: -18, rotateY: -10, opacity: 0 },
    center: {
        x: 0,
        y: 0,
        scale: 1,
        rotate: 0,
        rotateY: 0,
        opacity: 1,
        transition: { type: 'spring' as const, stiffness: 280, damping: 24, mass: 0.9 }
    },
    exit: (direction: NavDirection) =>
        direction === 'next'
            ? {
                  x: -420,
                  y: 115,
                  scale: 0.82,
                  rotate: -22,
                  rotateY: -12,
                  opacity: 0,
                  transition: { duration: 0.34, ease: [0.32, 0.72, 0, 1] as const }
              }
            : {
                  x: 24,
                  y: 18,
                  scale: 0.94,
                  rotate: 2,
                  rotateY: 0,
                  opacity: 0,
                  transition: { duration: 0.22, ease: 'easeOut' as const }
              }
};

function getDifficultyBadgeClass(difficulty: string) {
    const normalized = difficulty.toLowerCase();
    if (normalized === 'easy') return 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300';
    if (normalized === 'hard') return 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300';
    return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300';
}

export default function AIRevisionAssistantPage() {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [notesText, setNotesText] = useState('');
    const [topicFocus, setTopicFocus] = useState('');
    const [cardCount, setCardCount] = useState<'5' | '10' | '15'>('5');

    const [isGenerating, setIsGenerating] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [deck, setDeck] = useState<RevisionDeck | null>(null);

    // Interactive Study State
    const [selectedTopicFilter, setSelectedTopicFilter] = useState<string>('ALL');
    const [currentIdx, setCurrentIdx] = useState(0);
    const [navDirection, setNavDirection] = useState<NavDirection>('next');
    const [isFlipped, setIsFlipped] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [masteredIds, setMasteredIds] = useState<Record<number, boolean>>({});

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0];
        if (!selected) return;
        const lower = selected.name.toLowerCase();
        if (!lower.endsWith('.pdf') && !lower.endsWith('.txt') && !lower.endsWith('.md')) {
            toast.error('Please upload a PDF (.pdf) or Text (.txt, .md) file.');
            e.target.value = '';
            return;
        }
        setFile(selected);
        toast.success(`Loaded "${selected.name}"`);
    };

    const handleGenerate = async () => {
        if (!file && !notesText.trim()) {
            toast.error('Please upload your learning material or paste study notes first.');
            return;
        }

        setIsGenerating(true);
        setErrorMessage(null);

        try {
            const formData = new FormData();
            if (file) formData.append('file', file);
            formData.append('notesText', notesText);
            formData.append('topicFocus', topicFocus);
            formData.append('cardCount', cardCount);

            const res = await fetch('/api/ai-revision-assistant', {
                method: 'POST',
                body: formData
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Failed to generate flashcards.');
            }

            setDeck(data.deck);
            setSelectedTopicFilter('ALL');
            setNavDirection('next');
            setCurrentIdx(0);
            setIsFlipped(false);
            setShowHint(false);
            setMasteredIds({});
            toast.success(`Generated ${data.deck.flashcards.length} revision flashcards!`);
        } catch (err: any) {
            const msg = err?.message || 'Unable to process learning material.';
            setErrorMessage(msg);
            toast.error(msg);
        } finally {
            setIsGenerating(false);
        }
    };

    const filteredCards = useMemo(() => {
        if (!deck?.flashcards) return [];
        if (selectedTopicFilter === 'ALL') return deck.flashcards;
        return deck.flashcards.filter((c) => c.topic === selectedTopicFilter);
    }, [deck, selectedTopicFilter]);

    const currentCard = filteredCards[currentIdx] || null;
    const totalCards = deck?.flashcards.length || 0;
    const masteredCount = Object.values(masteredIds).filter(Boolean).length;
    const masteryPct = totalCards > 0 ? Math.round((masteredCount / totalCards) * 100) : 0;

    const resetCardView = useCallback(() => {
        setIsFlipped(false);
        setShowHint(false);
    }, []);

    const goToNextCard = useCallback(() => {
        if (currentIdx >= filteredCards.length - 1) return;
        setNavDirection('next');
        setCurrentIdx((i) => Math.min(filteredCards.length - 1, i + 1));
        resetCardView();
    }, [currentIdx, filteredCards.length, resetCardView]);

    const goToPrevCard = useCallback(() => {
        if (currentIdx <= 0) return;
        setNavDirection('prev');
        setCurrentIdx((i) => Math.max(0, i - 1));
        resetCardView();
    }, [currentIdx, resetCardView]);

    const jumpToCard = useCallback(
        (targetIdx: number) => {
            if (targetIdx === currentIdx || targetIdx < 0 || targetIdx >= filteredCards.length) return;
            setNavDirection(targetIdx > currentIdx ? 'next' : 'prev');
            setCurrentIdx(targetIdx);
            resetCardView();
        },
        [currentIdx, filteredCards.length, resetCardView]
    );

    const restartDeck = useCallback(() => {
        setNavDirection('prev');
        setCurrentIdx(0);
        resetCardView();
    }, [resetCardView]);

    useEffect(() => {
        if (!deck || filteredCards.length === 0) return;
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
            ) {
                return;
            }
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                goToNextCard();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goToPrevCard();
            } else if (e.key === ' ') {
                e.preventDefault();
                setIsFlipped((f) => !f);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [deck, filteredCards.length, goToNextCard, goToPrevCard]);

    const handleSelectTopic = (topic: string) => {
        setSelectedTopicFilter(topic);
        setNavDirection('next');
        setCurrentIdx(0);
        resetCardView();
    };

    const handleShuffle = () => {
        if (!deck) return;
        const shuffled = [...deck.flashcards].sort(() => Math.random() - 0.5);
        setDeck({ ...deck, flashcards: shuffled });
        setNavDirection('next');
        setCurrentIdx(0);
        resetCardView();
        toast.info('Flashcards shuffled!');
    };

    const toggleMastered = (id: number) => {
        setMasteredIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const handleDownloadPdf = () => {
        if (!deck) return;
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

        addLine(deck.deckTitle || 'AI Revision Flashcards', 16, true, 8);
        if (deck.summary) addLine(deck.summary, 10, false, 7);

        if (deck.importantTopics?.length > 0) {
            addLine('Key Topics Identified', 12, true, 6.5);
            for (const t of deck.importantTopics) {
                addLine(`• ${t.topic} (${t.importance}): ${t.keyTakeaway}`, 9.5, false, 5);
            }
            y += 3;
        }

        addLine(`Revision Flashcards (${deck.flashcards.length})`, 12, true, 7);
        for (const [idx, c] of deck.flashcards.entries()) {
            addLine(`${idx + 1}. [${c.topic}] Q: ${c.front}`, 10, true, 5);
            addLine(`   A: ${c.back}`, 9.5, false, 5);
            y += 2;
        }

        doc.save('AI_Revision_Flashcards.pdf');
        toast.success('Revision flashcards exported as PDF');
    };

    return (
        <div className='mx-auto max-w-7xl space-y-5 p-4 md:p-6'>
            {errorMessage && (
                <Alert variant='destructive'>
                    <AlertCircle className='h-4 w-4' />
                    <AlertTitle>Unable to Generate Flashcards</AlertTitle>
                    <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
            )}

            <div className='grid items-start gap-6 lg:grid-cols-12'>
                {/* LEFT COLUMN: Persistent Upload Material & Flashcard Settings */}
                <Card className='lg:sticky lg:top-20 lg:col-span-4'>
                    <CardHeader className='pb-4'>
                        <CardTitle className='flex items-center gap-2 text-lg'>
                            <Upload className='h-5 w-5 text-purple-600' />
                            Upload Learning Material
                        </CardTitle>
                        <CardDescription className='text-xs'>
                            Upload a PDF/TXT file or paste study notes, pick flashcard count, and generate.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className='space-y-4'>
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className={cn(
                                'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-all',
                                file
                                    ? 'border-purple-500 bg-purple-50/50 dark:bg-purple-950/20'
                                    : 'border-slate-200 hover:border-purple-400 hover:bg-slate-50/60 dark:border-zinc-700'
                            )}>
                            <input ref={fileInputRef} type='file' accept='.pdf,.txt,.md' onChange={handleFileChange} className='hidden' />
                            {file ? (
                                <div className='flex flex-col items-center gap-1.5'>
                                    <FileText className='h-8 w-8 text-purple-600' />
                                    <p className='max-w-[220px] truncate font-semibold text-xs'>{file.name}</p>
                                    <p className='text-[11px] text-muted-foreground'>{(file.size / 1024).toFixed(1)} KB • Ready</p>
                                    <Button
                                        type='button'
                                        variant='ghost'
                                        size='sm'
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setFile(null);
                                            if (fileInputRef.current) fileInputRef.current.value = '';
                                        }}
                                        className='h-7 gap-1 px-2 text-rose-500 text-xs hover:text-rose-600'>
                                        <X className='h-3 w-3' />
                                        Remove
                                    </Button>
                                </div>
                            ) : (
                                <div className='space-y-1.5'>
                                    <Upload className='mx-auto h-8 w-8 text-muted-foreground' />
                                    <p className='font-medium text-xs'>Click to upload PDF or TXT</p>
                                    <p className='text-[11px] text-muted-foreground'>Supports .pdf, .txt, .md</p>
                                </div>
                            )}
                        </div>

                        <div className='space-y-1.5'>
                            <Label className='text-xs'>Or Paste Study Notes (Optional)</Label>
                            <Textarea
                                value={notesText}
                                onChange={(e) => setNotesText(e.target.value)}
                                placeholder='Paste paragraphs, definitions, or lecture notes...'
                                className='min-h-[85px] text-xs'
                            />
                        </div>

                        <div className='space-y-1.5'>
                            <Label className='text-xs'>Number of Flashcards</Label>
                            <Select value={cardCount} onValueChange={(v) => setCardCount(v as '5' | '10' | '15')}>
                                <SelectTrigger>
                                    <SelectValue placeholder='Select count' />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value='5'>5 Flashcards</SelectItem>
                                    <SelectItem value='10'>10 Flashcards</SelectItem>
                                    <SelectItem value='15'>15 Flashcards</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className='space-y-1.5'>
                            <Label className='text-xs'>Topic / Chapter Hint (Optional)</Label>
                            <Input
                                value={topicFocus}
                                onChange={(e) => setTopicFocus(e.target.value)}
                                placeholder='e.g. Chapter 4, Photosynthesis'
                                className='text-xs'
                            />
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button
                            size='lg'
                            onClick={handleGenerate}
                            disabled={isGenerating}
                            className='w-full gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700'>
                            {isGenerating ? (
                                <>
                                    <Loader2 className='h-4 w-4 animate-spin' />
                                    Extracting Topics & Cards...
                                </>
                            ) : (
                                <>
                                    <Sparkles className='h-4 w-4' />
                                    {deck ? `Regenerate ${cardCount} Flashcards` : `Generate ${cardCount} Flashcards`}
                                </>
                            )}
                        </Button>
                    </CardFooter>
                </Card>

                {/* RIGHT COLUMN: Centered 3D Flashcard Spotlight & Important Topics */}
                <div className='space-y-6 lg:col-span-8'>
                    {!deck ? (
                        <Card className='flex min-h-[460px] flex-col items-center justify-center border-dashed bg-gradient-to-b from-purple-50/40 via-white to-indigo-50/30 p-8 text-center dark:from-purple-950/10 dark:via-zinc-900 dark:to-zinc-900'>
                            <div className='relative mb-5 flex h-24 w-24 items-center justify-center'>
                                <div className='absolute inset-0 rotate-[-8deg] rounded-2xl border border-purple-200 bg-purple-100/70 dark:border-purple-800 dark:bg-purple-950/40' />
                                <div className='absolute inset-0 rotate-[6deg] rounded-2xl border border-indigo-200 bg-indigo-50/80 dark:border-indigo-800 dark:bg-indigo-950/40' />
                                <div className='relative flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-purple-300 bg-white shadow-md dark:border-purple-700 dark:bg-zinc-900'>
                                    <Layers className='h-9 w-9 text-purple-600' />
                                </div>
                            </div>
                            <h3 className='font-bold text-xl'>Ready to Build Your 3D Revision Deck</h3>
                            <p className='mt-2 max-w-md text-muted-foreground text-sm leading-relaxed'>
                                Upload your PDF or text learning material on the left, choose <strong>5</strong>, <strong>10</strong>, or{' '}
                                <strong>15</strong> flashcards, and AI will pick key topics and build an interactive 3D card stack right
                                here.
                            </p>
                        </Card>
                    ) : (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className='space-y-6'>
                            {/* CENTER OF ATTRACTION: 3D Flashcard Spotlight Stage */}
                            <Card className='overflow-x-clip border-purple-200/80 bg-gradient-to-b from-purple-50/65 via-white to-indigo-50/40 shadow-md dark:border-purple-900/60 dark:from-purple-950/25 dark:via-zinc-900 dark:to-zinc-900'>
                                <CardContent className='space-y-5 p-5 sm:p-6'>
                                    {/* Compact Deck Title & Mastery Bar */}
                                    <div className='flex flex-col justify-between gap-3 border-purple-100/80 border-b pb-4 sm:flex-row sm:items-center dark:border-zinc-800'>
                                        <div className='min-w-0 space-y-1'>
                                            <h2 className='truncate font-bold text-lg sm:text-xl'>{deck.deckTitle}</h2>
                                            {deck.summary && (
                                                <p className='line-clamp-2 text-muted-foreground text-xs leading-relaxed'>{deck.summary}</p>
                                            )}
                                        </div>
                                        <div className='flex shrink-0 flex-wrap items-center gap-2'>
                                            <div className='flex items-center gap-2 rounded-full border bg-white px-3 py-1.5 shadow-xs dark:bg-zinc-800'>
                                                <span className='font-semibold text-[11px] text-muted-foreground'>Mastery</span>
                                                <span className='font-bold text-purple-600 text-xs'>
                                                    {masteredCount}/{totalCards} ({masteryPct}%)
                                                </span>
                                            </div>
                                            <Button
                                                variant='outline'
                                                size='sm'
                                                onClick={handleDownloadPdf}
                                                className='gap-1.5 bg-white dark:bg-zinc-900'>
                                                <Download className='h-3.5 w-3.5' />
                                                Export PDF
                                            </Button>
                                        </div>
                                    </div>

                                    <Tabs defaultValue='deck' className='w-full'>
                                        <div className='flex flex-wrap items-center justify-between gap-3'>
                                            <TabsList className='grid w-full max-w-[280px] grid-cols-2'>
                                                <TabsTrigger value='deck'>3D Card Stack</TabsTrigger>
                                                <TabsTrigger value='list'>All Cards ({filteredCards.length})</TabsTrigger>
                                            </TabsList>

                                            <div className='flex flex-wrap items-center gap-2'>
                                                {selectedTopicFilter !== 'ALL' && (
                                                    <Button
                                                        variant='outline'
                                                        size='sm'
                                                        onClick={() => handleSelectTopic('ALL')}
                                                        className='gap-1 border-purple-300 bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-950/50 dark:text-purple-200'>
                                                        <X className='h-3 w-3' />
                                                        Topic: {selectedTopicFilter}
                                                    </Button>
                                                )}
                                                <Button
                                                    variant='outline'
                                                    size='sm'
                                                    onClick={handleShuffle}
                                                    className='gap-1.5 bg-white dark:bg-zinc-900'>
                                                    <Shuffle className='h-3.5 w-3.5' />
                                                    Shuffle
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Tab 1: Centered 3D Interactive Card Stack */}
                                        <TabsContent value='deck' className='mt-5 space-y-6'>
                                            {currentCard ? (
                                                <div className='mx-auto flex max-w-2xl flex-col items-center space-y-3'>
                                                    {/* Card Meta Strip Centered Above Card */}
                                                    <div className='flex w-full items-center justify-between gap-2 px-1 text-xs'>
                                                        <div className='flex items-center gap-2'>
                                                            <span className='rounded-full bg-purple-100 px-2.5 py-0.5 font-semibold text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'>
                                                                Card {currentIdx + 1} / {filteredCards.length}
                                                            </span>
                                                            {currentIdx > 0 && (
                                                                <span className='hidden text-[11px] text-muted-foreground sm:inline'>
                                                                    • {currentIdx} passed left
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className='flex items-center gap-2'>
                                                            <Badge
                                                                variant='outline'
                                                                className='max-w-[190px] truncate bg-white/80 dark:bg-zinc-900'>
                                                                {currentCard.topic}
                                                            </Badge>
                                                            <Badge
                                                                variant='outline'
                                                                className={getDifficultyBadgeClass(currentCard.difficulty)}>
                                                                {currentCard.difficulty}
                                                            </Badge>
                                                        </div>
                                                    </div>

                                                    {/* 3D Perspective Stage */}
                                                    <div className='relative w-full pt-1 pb-4' style={{ perspective: 1400 }}>
                                                        {/* Subtle Ambient Center Spotlight Glow */}
                                                        <div className='-inset-x-6 pointer-events-none absolute top-2 bottom-4 rounded-3xl bg-radial from-purple-300/25 via-indigo-200/10 to-transparent blur-xl dark:from-purple-700/20' />

                                                        <div className='relative mx-auto h-[390px] w-full sm:h-[430px]'>
                                                            {/* Left Reviewed Pile Edge (appears after clicking Next) */}
                                                            {currentIdx > 0 && (
                                                                <button
                                                                    type='button'
                                                                    onClick={goToPrevCard}
                                                                    title='Pull previous card back from left pile'
                                                                    className='group -left-3 hover:-translate-x-1 absolute top-5 bottom-5 z-0 hidden w-8 rounded-l-2xl border border-purple-200/80 bg-white/80 shadow-md transition-transform sm:block dark:border-zinc-700 dark:bg-zinc-800/80'
                                                                    style={{ transform: 'rotate(-7deg)' }}
                                                                />
                                                            )}

                                                            {/* Underlying 3D Deck Stack Layers */}
                                                            {filteredCards
                                                                .slice(currentIdx + 1, currentIdx + 4)
                                                                .reverse()
                                                                .map((stackCard, reverseIdx, arr) => {
                                                                    const depth = arr.length - reverseIdx;
                                                                    const tilt = depth % 2 === 1 ? depth * 1.4 : -depth * 1.3;
                                                                    return (
                                                                        <div
                                                                            key={stackCard.id}
                                                                            aria-hidden='true'
                                                                            className='pointer-events-none absolute inset-0 rounded-2xl border-2 border-purple-200/75 bg-gradient-to-b from-white to-purple-50/70 shadow-md transition-all duration-300 dark:border-zinc-700/80 dark:from-zinc-900 dark:to-zinc-800'
                                                                            style={{
                                                                                transform: `translateY(${depth * 11}px) scale(${1 - depth * 0.045}) rotate(${tilt}deg)`,
                                                                                opacity: Math.max(0.45, 1 - depth * 0.18),
                                                                                zIndex: 10 - depth
                                                                            }}
                                                                        />
                                                                    );
                                                                })}

                                                            {/* Top Active Interactive Card (Animates Left on Next, Flips in 3D on Click) */}
                                                            <AnimatePresence custom={navDirection} mode='popLayout'>
                                                                <motion.div
                                                                    key={`${currentCard.id}-${selectedTopicFilter}`}
                                                                    custom={navDirection}
                                                                    variants={STACK_CARD_VARIANTS}
                                                                    initial='enter'
                                                                    animate='center'
                                                                    exit='exit'
                                                                    className='absolute inset-0 z-20'
                                                                    style={{ transformStyle: 'preserve-3d' }}>
                                                                    <motion.div
                                                                        onClick={() => setIsFlipped((f) => !f)}
                                                                        animate={{ rotateY: isFlipped ? 180 : 0 }}
                                                                        transition={{ type: 'spring', stiffness: 210, damping: 22 }}
                                                                        className='relative h-full w-full cursor-pointer select-none'
                                                                        style={{ transformStyle: 'preserve-3d' }}>
                                                                        {/* FRONT FACE (Question / Prompt) */}
                                                                        <Card
                                                                            className={cn(
                                                                                'absolute inset-0 flex h-full flex-col justify-between rounded-2xl border-2 border-purple-200 bg-white p-6 shadow-[0_22px_50px_-14px_rgba(124,58,237,0.24)] transition-colors hover:border-purple-400 sm:p-8 dark:border-purple-800/70 dark:bg-zinc-900',
                                                                                isFlipped && 'pointer-events-none'
                                                                            )}
                                                                            style={{
                                                                                backfaceVisibility: 'hidden',
                                                                                WebkitBackfaceVisibility: 'hidden'
                                                                            }}>
                                                                            <div className='flex items-center justify-between gap-2'>
                                                                                <Badge className='bg-purple-600 text-white hover:bg-purple-600'>
                                                                                    Question / Prompt
                                                                                </Badge>
                                                                                <span className='flex items-center gap-1.5 text-muted-foreground text-xs'>
                                                                                    <RotateCw className='h-3.5 w-3.5 text-purple-500' />
                                                                                    Click or Space to flip
                                                                                </span>
                                                                            </div>

                                                                            <div className='my-auto max-h-[250px] overflow-y-auto px-3 py-4 text-center sm:max-h-[275px]'>
                                                                                <p className='font-semibold text-xl leading-relaxed sm:text-2xl'>
                                                                                    {currentCard.front}
                                                                                </p>
                                                                                {showHint && currentCard.hint && (
                                                                                    <p className='mx-auto mt-4 max-w-lg rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900 text-xs sm:text-sm dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'>
                                                                                        💡 Hint: {currentCard.hint}
                                                                                    </p>
                                                                                )}
                                                                            </div>

                                                                            <div className='flex items-center justify-between border-t pt-3.5'>
                                                                                {currentCard.hint ? (
                                                                                    <Button
                                                                                        type='button'
                                                                                        variant='ghost'
                                                                                        size='sm'
                                                                                        onClick={(e) => {
                                                                                            e.stopPropagation();
                                                                                            setShowHint((h) => !h);
                                                                                        }}
                                                                                        className='w-auto gap-1.5 text-amber-600 hover:bg-amber-50'>
                                                                                        <Lightbulb className='h-4 w-4' />
                                                                                        {showHint ? 'Hide Hint' : 'Show Hint'}
                                                                                    </Button>
                                                                                ) : (
                                                                                    <span />
                                                                                )}

                                                                                <Button
                                                                                    type='button'
                                                                                    variant={
                                                                                        masteredIds[currentCard.id] ? 'default' : 'outline'
                                                                                    }
                                                                                    size='sm'
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        toggleMastered(currentCard.id);
                                                                                    }}
                                                                                    className={cn(
                                                                                        'w-auto gap-1.5',
                                                                                        masteredIds[currentCard.id] &&
                                                                                            'bg-emerald-600 text-white hover:bg-emerald-700'
                                                                                    )}>
                                                                                    <CheckCircle2 className='h-4 w-4' />
                                                                                    {masteredIds[currentCard.id]
                                                                                        ? 'Mastered'
                                                                                        : 'Mark Mastered'}
                                                                                </Button>
                                                                            </div>
                                                                        </Card>

                                                                        {/* BACK FACE (Answer / Explanation) */}
                                                                        <Card
                                                                            className={cn(
                                                                                'absolute inset-0 flex h-full flex-col justify-between rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/60 p-6 shadow-[0_22px_50px_-14px_rgba(16,185,129,0.24)] sm:p-8 dark:border-emerald-800 dark:from-emerald-950/60 dark:via-zinc-900 dark:to-emerald-950/30',
                                                                                !isFlipped && 'pointer-events-none'
                                                                            )}
                                                                            style={{
                                                                                backfaceVisibility: 'hidden',
                                                                                WebkitBackfaceVisibility: 'hidden',
                                                                                transform: 'rotateY(180deg)'
                                                                            }}>
                                                                            <div className='flex items-center justify-between gap-2'>
                                                                                <Badge className='bg-emerald-600 text-white hover:bg-emerald-600'>
                                                                                    Answer / Explanation
                                                                                </Badge>
                                                                                <span className='flex items-center gap-1.5 text-muted-foreground text-xs'>
                                                                                    <RotateCw className='h-3.5 w-3.5 text-emerald-600' />
                                                                                    Click to see question
                                                                                </span>
                                                                            </div>

                                                                            <div className='my-auto max-h-[250px] overflow-y-auto px-3 py-4 text-center sm:max-h-[275px]'>
                                                                                <p className='font-medium text-lg leading-relaxed sm:text-xl'>
                                                                                    {currentCard.back}
                                                                                </p>
                                                                            </div>

                                                                            <div className='flex items-center justify-between border-emerald-200/60 border-t pt-3.5 dark:border-emerald-800/50'>
                                                                                <span className='text-muted-foreground text-xs'>
                                                                                    Topic: <strong>{currentCard.topic}</strong>
                                                                                </span>

                                                                                <Button
                                                                                    type='button'
                                                                                    variant={
                                                                                        masteredIds[currentCard.id] ? 'default' : 'outline'
                                                                                    }
                                                                                    size='sm'
                                                                                    onClick={(e) => {
                                                                                        e.stopPropagation();
                                                                                        toggleMastered(currentCard.id);
                                                                                    }}
                                                                                    className={cn(
                                                                                        'w-auto gap-1.5',
                                                                                        masteredIds[currentCard.id] &&
                                                                                            'bg-emerald-600 text-white hover:bg-emerald-700'
                                                                                    )}>
                                                                                    <CheckCircle2 className='h-4 w-4' />
                                                                                    {masteredIds[currentCard.id]
                                                                                        ? 'Mastered'
                                                                                        : 'Mark Mastered'}
                                                                                </Button>
                                                                            </div>
                                                                        </Card>
                                                                    </motion.div>
                                                                </motion.div>
                                                            </AnimatePresence>
                                                        </div>
                                                    </div>

                                                    {/* Primary Action Row Immediately Below Card: Previous (left) • Flip Answer (center) • Next (right) */}
                                                    <div className='grid w-full grid-cols-3 items-center gap-2 pt-1'>
                                                        <Button
                                                            variant='outline'
                                                            size='lg'
                                                            onClick={goToPrevCard}
                                                            disabled={currentIdx === 0}
                                                            className='w-auto gap-1.5 justify-self-start rounded-full bg-white px-4 shadow-xs sm:px-6 dark:bg-zinc-900'>
                                                            <ArrowLeft className='h-4 w-4' />
                                                            <span>Previous</span>
                                                        </Button>

                                                        <Button
                                                            size='lg'
                                                            onClick={() => setIsFlipped((f) => !f)}
                                                            className={cn(
                                                                'w-auto gap-1.5 justify-self-center rounded-full px-4 text-white shadow-md transition-all sm:px-7',
                                                                isFlipped
                                                                    ? 'bg-emerald-600 hover:bg-emerald-700'
                                                                    : 'bg-orange-500 hover:bg-orange-600'
                                                            )}>
                                                            <Eye className='h-4 w-4' />
                                                            <span>{isFlipped ? 'Show Question' : 'Flip Answer'}</span>
                                                        </Button>

                                                        {currentIdx >= filteredCards.length - 1 ? (
                                                            <Button
                                                                size='lg'
                                                                onClick={restartDeck}
                                                                disabled={filteredCards.length <= 1}
                                                                className='w-auto gap-1.5 justify-self-end rounded-full bg-purple-600 px-4 text-white shadow-md hover:bg-purple-700 sm:px-6'>
                                                                <RotateCcw className='h-4 w-4' />
                                                                <span>Restart</span>
                                                            </Button>
                                                        ) : (
                                                            <Button
                                                                size='lg'
                                                                onClick={goToNextCard}
                                                                className='w-auto gap-1.5 justify-self-end rounded-full bg-purple-600 px-5 text-white shadow-md hover:bg-purple-700 sm:px-7'>
                                                                <span>Next</span>
                                                                <ArrowRight className='h-4 w-4' />
                                                            </Button>
                                                        )}
                                                    </div>

                                                    {/* Clickable Progress Dots */}
                                                    <div className='flex flex-wrap items-center justify-center gap-1.5 pt-1'>
                                                        {filteredCards.map((c, idx) => {
                                                            const isActive = idx === currentIdx;
                                                            const isMastered = Boolean(masteredIds[c.id]);
                                                            return (
                                                                <button
                                                                    key={c.id}
                                                                    type='button'
                                                                    onClick={() => jumpToCard(idx)}
                                                                    title={`Go to Card ${idx + 1}: ${c.topic}`}
                                                                    className={cn(
                                                                        'h-2.5 rounded-full transition-all',
                                                                        isActive
                                                                            ? 'w-7 bg-purple-600 shadow-xs'
                                                                            : isMastered
                                                                              ? 'w-2.5 bg-emerald-500 hover:bg-emerald-600'
                                                                              : 'w-2.5 bg-purple-200 hover:bg-purple-400 dark:bg-zinc-700 dark:hover:bg-zinc-500'
                                                                    )}
                                                                />
                                                            );
                                                        })}
                                                    </div>

                                                    <p className='text-[11px] text-muted-foreground'>
                                                        Shortcuts: <kbd className='rounded border bg-muted px-1.5 py-0.5'>←</kbd> Previous •{' '}
                                                        <kbd className='rounded border bg-muted px-1.5 py-0.5'>Space</kbd> Flip •{' '}
                                                        <kbd className='rounded border bg-muted px-1.5 py-0.5'>→</kbd> Next (falls left)
                                                    </p>
                                                </div>
                                            ) : null}
                                        </TabsContent>

                                        {/* Tab 2: Study Sheet List */}
                                        <TabsContent value='list' className='mt-5 grid gap-4 md:grid-cols-2'>
                                            {filteredCards.map((card, idx) => (
                                                <Card
                                                    key={card.id}
                                                    className={cn(masteredIds[card.id] && 'border-emerald-200 bg-emerald-50/30')}>
                                                    <CardHeader className='pb-2'>
                                                        <div className='flex items-center justify-between gap-2'>
                                                            <Badge variant='outline'>
                                                                #{idx + 1} • {card.topic}
                                                            </Badge>
                                                            <Badge variant='outline' className={getDifficultyBadgeClass(card.difficulty)}>
                                                                {card.difficulty}
                                                            </Badge>
                                                        </div>
                                                        <CardTitle className='pt-2 text-base leading-snug'>{card.front}</CardTitle>
                                                    </CardHeader>
                                                    <CardContent className='space-y-2 text-sm'>
                                                        <p className='text-muted-foreground leading-relaxed'>{card.back}</p>
                                                        {card.hint && (
                                                            <p className='text-amber-700 text-xs dark:text-amber-300'>💡 {card.hint}</p>
                                                        )}
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </TabsContent>
                                    </Tabs>
                                </CardContent>
                            </Card>

                            {/* BELOW CENTER STAGE: Important Topics Extracted by AI */}
                            {deck.importantTopics?.length > 0 && (
                                <Card className='border-purple-100/80 bg-white dark:bg-zinc-900'>
                                    <CardContent className='space-y-3 pt-5'>
                                        <div className='flex flex-wrap items-center justify-between gap-2'>
                                            <p className='font-semibold text-purple-700 text-xs uppercase tracking-wider dark:text-purple-300'>
                                                Important Topics Extracted by AI (Click to filter the 3D deck)
                                            </p>
                                            {selectedTopicFilter !== 'ALL' && (
                                                <Button
                                                    variant='ghost'
                                                    size='sm'
                                                    onClick={() => handleSelectTopic('ALL')}
                                                    className='h-7 text-xs'>
                                                    Show All {deck.flashcards.length} Cards
                                                </Button>
                                            )}
                                        </div>

                                        <div className='grid gap-2.5 sm:grid-cols-2'>
                                            {deck.importantTopics.map((t) => (
                                                <button
                                                    key={t.topic}
                                                    type='button'
                                                    onClick={() => handleSelectTopic(selectedTopicFilter === t.topic ? 'ALL' : t.topic)}
                                                    className={cn(
                                                        'rounded-xl border p-3 text-left transition-all',
                                                        selectedTopicFilter === t.topic
                                                            ? 'border-purple-600 bg-purple-100/70 shadow-sm dark:bg-purple-900/40'
                                                            : 'bg-white hover:border-purple-300 dark:bg-zinc-900'
                                                    )}>
                                                    <div className='flex items-center justify-between gap-2'>
                                                        <span className='font-semibold text-xs'>{t.topic}</span>
                                                        <Badge variant='secondary' className='shrink-0 text-[10px]'>
                                                            {t.importance}
                                                        </Badge>
                                                    </div>
                                                    <p className='mt-1 text-[11px] text-muted-foreground leading-relaxed'>
                                                        {t.keyTakeaway}
                                                    </p>
                                                </button>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </motion.div>
                    )}
                </div>
            </div>
        </div>
    );
}
