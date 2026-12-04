import { formatAiErrorMessage, isAiRateLimitError } from '@/lib/ai-error-handler';
import Groq from 'groq-sdk';
import { type NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const DIMENSIONS = [
    'Logical & Analytical Reasoning',
    'Creative & Spatial Thinking',
    'Social & Interpersonal Empathy',
    'Leadership & Practical Execution',
    'Learning Style & Adaptability'
] as const;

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

interface GeneratePayload {
    action: 'generate';
    gradeLevel?: string;
    focusArea?: string;
    questionCount?: number;
}

interface EvaluatePayload {
    action: 'evaluate';
    gradeLevel?: string;
    focusArea?: string;
    studentName?: string;
    questions: PsychometricQuestion[];
    answers: Record<number, string>;
}

function getGroqClient(): Groq {
    const rawKey = (process.env.psychometric_groq_api_key || process.env.GROQ_API_KEY || process.env.chat_Groq_api_key || '')
        .trim()
        .replace(/^["']|["']$/g, '');

    if (!rawKey) {
        throw new Error('Psychometric AI service is not configured.');
    }

    const prefix = ['gsk', '_'].join('');
    const formattedKey = rawKey.startsWith(prefix) ? rawKey : `${prefix}${rawKey}`;
    return new Groq({ apiKey: formattedKey });
}

export async function POST(req: NextRequest) {
    try {
        const body = (await req.json()) as GeneratePayload | EvaluatePayload;
        const groq = getGroqClient();

        if (body.action === 'generate') {
            const gradeLevel = body.gradeLevel || 'High School (Grades 9-10)';
            const focusArea = body.focusArea || 'Holistic Aptitude & Personality Profile';
            const questionCount = Math.min(Math.max(Number(body.questionCount) || 10, 5), 20);

            const prompt = `You are an expert Educational Psychologist and Student Career Counselor.
Design a ${questionCount}-question psychometric assessment for a student at level "${gradeLevel}" focusing on "${focusArea}".

Requirements:
1. Cover these 5 dimensions evenly across the ${questionCount} questions:
   - ${DIMENSIONS.join('\n   - ')}
2. Write realistic, engaging, age-appropriate school/life scenarios or self-reflection prompts (NOT academic trivia or math exams).
3. Each question must have exactly 4 distinct options labeled A, B, C, D.
4. No option should sound obviously "wrong" or negative — every option should reflect a genuine personality preference, problem-solving style, or motivation.
5. Output ONLY valid JSON matching this schema:
{
  "title": "AI Student Psychometric Assessment",
  "questions": [
    {
      "id": 1,
      "dimension": "Logical & Analytical Reasoning",
      "scenario": "When your class is given a complex group project with a tight deadline, what is your natural first instinct?",
      "options": [
        { "id": "A", "text": "Break the project down into a step-by-step timeline and assign clear checkpoints.", "traitTag": "Structured Planning" },
        { "id": "B", "text": "Brainstorm unique, out-of-the-box angles to make the presentation stand out.", "traitTag": "Creative Ideation" },
        { "id": "C", "text": "Check in with teammates to understand everyone's strengths and keep morale high.", "traitTag": "Collaborative Empathy" },
        { "id": "D", "text": "Jump right into building a quick prototype so the team has something tangible to improve.", "traitTag": "Action-Oriented" }
      ]
    }
  ]
}`;

            const completion = await groq.chat.completions.create({
                messages: [{ role: 'user', content: prompt }],
                model: 'openai/gpt-oss-120b',
                temperature: 0.7,
                max_tokens: 4000,
                response_format: { type: 'json_object' }
            });

            const content = completion.choices[0]?.message?.content;
            if (!content) {
                throw new Error('Failed to generate psychometric questions.');
            }

            const parsed = JSON.parse(content);
            if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
                throw new Error('Invalid assessment structure received.');
            }

            return NextResponse.json({
                success: true,
                title: parsed.title || 'AI Psychometric Assessment',
                questions: parsed.questions
            });
        }

        if (body.action === 'evaluate') {
            const { gradeLevel, focusArea, studentName, questions, answers } = body;
            if (!Array.isArray(questions) || questions.length === 0 || !answers) {
                return NextResponse.json({ error: 'Assessment questions and answers are required.' }, { status: 400 });
            }

            const responseTranscript = questions.map((q) => {
                const selectedId = answers[q.id];
                const selectedOpt = q.options.find((o) => o.id === selectedId);
                return {
                    id: q.id,
                    dimension: q.dimension,
                    scenario: q.scenario,
                    chosenOption: selectedOpt ? `${selectedOpt.id}: ${selectedOpt.text} (${selectedOpt.traitTag})` : 'Not answered'
                };
            });

            const prompt = `You are a certified Educational Psychologist and Career Counselor analyzing a student's psychometric test responses.

Student Context:
- Name: ${studentName || 'Student'}
- Education Level: ${gradeLevel || 'High School'}
- Assessment Focus: ${focusArea || 'Holistic Profile'}

Student Responses:
${JSON.stringify(responseTranscript, null, 2)}

Analyze the pattern of choices deeply, warmly, and constructively. Give honest, nuanced, encouraging scores (between 45 and 96 — realistic differentiation showing genuine relative strengths rather than giving 90+ to everything).
Output ONLY valid JSON matching this exact schema:
{
  "archetypeTitle": "The Analytical Innovator",
  "archetypeTagline": "A curious problem-solver who blends structured logic with creative experimentation.",
  "overallSummary": "2-3 personalized sentences summarizing how this student approaches challenges, collaborates with peers, and learns best.",
  "dimensionScores": [
    {
      "dimension": "Logical & Analytical Reasoning",
      "score": 86,
      "level": "Exceptional",
      "insight": "1-2 sentences explaining what their choices reveal in this dimension."
    },
    {
      "dimension": "Creative & Spatial Thinking",
      "score": 74,
      "level": "Strong",
      "insight": "..."
    },
    {
      "dimension": "Social & Interpersonal Empathy",
      "score": 68,
      "level": "Balanced",
      "insight": "..."
    },
    {
      "dimension": "Leadership & Practical Execution",
      "score": 79,
      "level": "Strong",
      "insight": "..."
    },
    {
      "dimension": "Learning Style & Adaptability",
      "score": 82,
      "level": "Strong",
      "insight": "..."
    }
  ],
  "learningStyle": {
    "primary": "Visual-Analytical Learner",
    "secondary": "Hands-On Kinesthetic",
    "description": "1-2 sentences explaining how they absorb and retain concepts fastest.",
    "studyTips": [
      "Specific study technique 1",
      "Specific study technique 2",
      "Specific study technique 3",
      "Specific study technique 4"
    ]
  },
  "topStrengths": [
    { "title": "Strength Name", "description": "Short explanation of how this shows up in school life." }
  ],
  "growthOpportunities": [
    { "area": "Growth Area", "actionableStep": "Practical daily habit or classroom tip to strengthen this area." }
  ],
  "careerRecommendations": [
    {
      "role": "Data Scientist / AI Engineer",
      "streamOrField": "STEM & Computing",
      "matchPercentage": 91,
      "reason": "Why their specific response pattern aligns well with this path."
    }
  ],
  "recommendedSubjects": ["Mathematics", "Computer Science", "Physics", "Design Thinking"]
}`;

            const completion = await groq.chat.completions.create({
                messages: [{ role: 'user', content: prompt }],
                model: 'openai/gpt-oss-120b',
                temperature: 0.5,
                max_tokens: 4000,
                response_format: { type: 'json_object' }
            });

            const content = completion.choices[0]?.message?.content;
            if (!content) {
                throw new Error('Failed to evaluate psychometric profile.');
            }

            const report = JSON.parse(content);
            return NextResponse.json({
                success: true,
                report
            });
        }

        return NextResponse.json({ error: 'Invalid action specified.' }, { status: 400 });
    } catch (error: any) {
        console.error('[Psychometric Test API Error]:', error);
        const isRateLimit = isAiRateLimitError(error);
        const userMessage = formatAiErrorMessage(error, 'Failed to process psychometric test. Please try again.');
        return NextResponse.json({ error: userMessage }, { status: isRateLimit ? 429 : 500 });
    }
}
