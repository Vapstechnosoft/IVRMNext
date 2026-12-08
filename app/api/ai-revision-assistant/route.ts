import { formatAiErrorMessage, isAiRateLimitError } from '@/lib/ai-error-handler';
import Groq from 'groq-sdk';
import { type NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const ALLOWED_CARD_COUNTS = new Set([5, 10, 15]);

function getGroqClient(): Groq {
    const rawKey = (
        process.env.revision_groq_api_key ||
        process.env.note_Groq_api_key ||
        process.env.paper_Groq_api_key ||
        process.env.chat_Groq_api_key ||
        process.env.GROQ_API_KEY ||
        ''
    )
        .trim()
        .replace(/^["']|["']$/g, '');

    if (!rawKey) {
        throw new Error('AI Revision Assistant service is not configured.');
    }

    const prefix = ['gsk', '_'].join('');
    const formattedKey = rawKey.startsWith(prefix) ? rawKey : `${prefix}${rawKey}`;
    return new Groq({ apiKey: formattedKey });
}

async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
    // 1. Primary extractor (used across existing Next.js 15 routes)
    try {
        // @ts-expect-error pdf-parse lacks proper TypeScript declarations for this subpath
        const pdfModule = await import('pdf-parse/lib/pdf-parse.js');
        const pdfParse = pdfModule.default || pdfModule;
        const parsed = await pdfParse(buffer);
        if (parsed?.text?.trim()) {
            return parsed.text.trim();
        }
    } catch (err) {
        console.warn('[AI Revision Assistant] pdf-parse fallback triggered:', err);
    }

    // 2. Fallback extractor using pdfjs-dist for modern PDF encodings
    try {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        const loadingTask = pdfjs.getDocument({
            data: new Uint8Array(buffer),
            useWorkerFetch: false,
            isEvalSupported: false,
            disableFontFace: true
        });
        const pdfDoc = await loadingTask.promise;
        const pagesText: string[] = [];
        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
            const page = await pdfDoc.getPage(pageNum);
            const textContent = await page.getTextContent();
            const pageStr = textContent.items
                .map((item: any) => (typeof item?.str === 'string' ? item.str : ''))
                .join(' ')
                .trim();
            if (pageStr) pagesText.push(pageStr);
        }
        return pagesText.join('\n').trim();
    } catch (err) {
        console.warn('[AI Revision Assistant] pdfjs-dist extraction failed:', err);
        return '';
    }
}

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const uploadedFile = formData.get('file');
        const parsedCount = Number(formData.get('cardCount'));
        const cardCount = ALLOWED_CARD_COUNTS.has(parsedCount) ? parsedCount : 5;
        const notesText = String(formData.get('notesText') || '').trim();
        const topicFocus = String(formData.get('topicFocus') || '').trim();

        let extractedText = '';
        let uploadedFileName = '';

        if (uploadedFile && typeof uploadedFile !== 'string' && uploadedFile.size > 0) {
            uploadedFileName = uploadedFile.name || 'uploaded-document';
            const lowerName = uploadedFileName.toLowerCase();
            const buffer = Buffer.from(await uploadedFile.arrayBuffer());

            if (lowerName.endsWith('.pdf')) {
                extractedText = await extractTextFromPdfBuffer(buffer);
            } else if (lowerName.endsWith('.txt') || lowerName.endsWith('.md') || lowerName.endsWith('.csv')) {
                extractedText = buffer.toString('utf-8').trim();
            } else {
                return NextResponse.json(
                    { error: 'Unsupported file format. Please upload a PDF (.pdf) or Text (.txt, .md) file.' },
                    { status: 400 }
                );
            }
        }

        const combinedMaterial = [extractedText, notesText].filter(Boolean).join('\n\n');

        if (!combinedMaterial) {
            if (uploadedFileName) {
                return NextResponse.json(
                    {
                        error: `No readable text could be extracted from "${uploadedFileName}". If this is a scanned or image-based PDF, please upload a text-selectable PDF/TXT or paste the study text below.`
                    },
                    { status: 400 }
                );
            }
            return NextResponse.json({ error: 'Please upload learning material (PDF/TXT) or paste study notes.' }, { status: 400 });
        }

        const groq = getGroqClient();

        const prompt = `You are an expert Academic Revision Coach and Memory Specialist.
Analyze the uploaded learning material carefully, identify the most important exam-worthy topics, and create EXACTLY ${cardCount} high-impact active-recall flashcards.

${topicFocus ? `Optional Focus Area / Chapter: ${topicFocus}\n` : ''}Learning Material:
"""
${combinedMaterial.slice(0, 40000)}
"""

Requirements:
1. Extract 3 to 6 "importantTopics" directly from the uploaded material with a concise key takeaway for each.
2. Generate EXACTLY ${cardCount} flashcards covering those important topics evenly.
3. Each flashcard must have:
   - "id": sequential integer 1..${cardCount}
   - "topic": the matching topic name from importantTopics
   - "difficulty": "Easy" | "Medium" | "Hard"
   - "front": a crisp, focused active-recall question or concept prompt
   - "back": a clear, accurate, memorable explanation or answer directly grounded in the material
   - "hint": a short memory cue, formula clue, or mnemonic (1 sentence)
4. Output ONLY valid JSON matching this exact schema:
{
  "deckTitle": "Concise Title of Study Material",
  "summary": "2-sentence overview of what key concepts this revision deck covers.",
  "importantTopics": [
    {
      "topic": "Topic Name",
      "importance": "Must Know",
      "keyTakeaway": "1 concise sentence summarizing why this topic matters."
    }
  ],
  "flashcards": [
    {
      "id": 1,
      "topic": "Topic Name",
      "difficulty": "Medium",
      "front": "What is ...?",
      "back": "Clear explanation...",
      "hint": "Think about..."
    }
  ]
}`;

        const completion = await groq.chat.completions.create({
            messages: [{ role: 'user', content: prompt }],
            model: 'openai/gpt-oss-120b',
            temperature: 0.4,
            max_tokens: 4000,
            response_format: { type: 'json_object' }
        });

        const content = completion.choices[0]?.message?.content;
        if (!content) {
            throw new Error('No revision content generated.');
        }

        const parsed = JSON.parse(content);
        if (!Array.isArray(parsed.flashcards) || parsed.flashcards.length === 0) {
            throw new Error('Failed to generate flashcards from this material.');
        }

        const trimmedFlashcards = parsed.flashcards.slice(0, cardCount);

        return NextResponse.json({
            success: true,
            deck: {
                deckTitle: parsed.deckTitle || 'AI Revision Deck',
                summary: parsed.summary || '',
                importantTopics: Array.isArray(parsed.importantTopics) ? parsed.importantTopics : [],
                flashcards: trimmedFlashcards
            }
        });
    } catch (error: any) {
        console.error('[AI Revision Assistant Error]:', error);
        const isRateLimit = isAiRateLimitError(error);
        const userMessage = formatAiErrorMessage(error, 'Failed to generate revision flashcards. Please try again.');
        return NextResponse.json({ error: userMessage }, { status: isRateLimit ? 429 : 500 });
    }
}
