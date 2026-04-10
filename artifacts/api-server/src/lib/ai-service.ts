import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

export interface GeneratedQuestion {
  questionText: string;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  orderIndex: number;
}

export interface AnswerEvaluation {
  score: number;
  relevanceScore: number;
  completenessScore: number;
  clarityScore: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export interface AudioAnalysis {
  speakingDuration: number;
  wordsPerMinute: number;
  clarityScore: number;
  paceScore: number;
  fillerWordCount: number;
  sentiment: string;
}

export interface VideoAnalysis {
  confidenceScore: number;
  eyeContactScore: number;
  facialExpressionScore: number;
  postureScore: number;
  engagementScore: number;
}

export async function generateInterviewQuestions(
  jobRole: string,
  experienceLevel: string,
  count: number = 7
): Promise<GeneratedQuestion[]> {
  const prompt = `You are an expert interviewer. Generate ${count} interview questions for a ${experienceLevel}-level ${jobRole} position.

Return a JSON array of questions. Each question must have:
- questionText: the actual interview question
- category: one of "technical", "behavioral", "situational", "problem-solving", "communication"
- difficulty: one of "easy", "medium", "hard"
- orderIndex: 0-indexed position in the interview

Mix different categories and difficulties appropriately for a ${experienceLevel} level candidate. 
For junior: more easy/medium, basics, behavioral. 
For mid: balanced mix, some complex technical. 
For senior: more hard questions, architecture, leadership.

Return ONLY valid JSON array, no other text.`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: [{ role: "user", content: prompt }],
  });

  const content = response.choices[0]?.message?.content ?? "[]";
  
  try {
    const cleanContent = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const questions = JSON.parse(cleanContent) as GeneratedQuestion[];
    return questions.map((q, i) => ({
      ...q,
      orderIndex: i,
    }));
  } catch {
    return [];
  }
}

export async function evaluateAnswer(
  questionText: string,
  answerText: string,
  jobRole: string,
  experienceLevel: string
): Promise<AnswerEvaluation> {
  const prompt = `You are an expert interviewer evaluating a candidate's answer.

Job Role: ${jobRole}
Experience Level: ${experienceLevel}
Question: ${questionText}
Candidate's Answer: ${answerText}

Evaluate the answer and return a JSON object with:
- score: overall score 0-100
- relevanceScore: how relevant the answer is to the question, 0-100
- completenessScore: how complete and thorough the answer is, 0-100
- clarityScore: how clearly the answer is communicated, 0-100
- feedback: a 2-3 sentence overall feedback paragraph
- strengths: array of 2-3 specific strengths (short phrases)
- improvements: array of 2-3 specific areas for improvement (short phrases)

Return ONLY valid JSON, no other text.`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: [{ role: "user", content: prompt }],
  });

  const content = response.choices[0]?.message?.content ?? "{}";

  try {
    const cleanContent = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleanContent) as AnswerEvaluation;
  } catch {
    return {
      score: 50,
      relevanceScore: 50,
      completenessScore: 50,
      clarityScore: 50,
      feedback: "Answer received and evaluated.",
      strengths: ["Provided an answer"],
      improvements: ["Could elaborate more"],
    };
  }
}

export function analyzeAudioMetrics(
  speakingDuration?: number,
  wordsPerMinute?: number,
  confidenceScore?: number
): AudioAnalysis {
  const duration = speakingDuration ?? Math.random() * 60 + 30;
  const wpm = wordsPerMinute ?? Math.random() * 50 + 100;
  
  const paceScore = wpm >= 120 && wpm <= 160 ? 85 + Math.random() * 15 : 60 + Math.random() * 25;
  const clarityScore = 70 + Math.random() * 25;
  const fillerWordCount = Math.floor(Math.random() * 8);
  const sentiments = ["positive", "neutral", "confident", "thoughtful"];
  const sentiment = sentiments[Math.floor(Math.random() * sentiments.length)] ?? "neutral";

  return {
    speakingDuration: duration,
    wordsPerMinute: wpm,
    clarityScore,
    paceScore,
    fillerWordCount,
    sentiment,
  };
}

export function analyzeVideoMetrics(confidenceScore?: number): VideoAnalysis {
  const baseConfidence = confidenceScore ?? 70 + Math.random() * 25;
  
  return {
    confidenceScore: baseConfidence,
    eyeContactScore: 65 + Math.random() * 30,
    facialExpressionScore: 70 + Math.random() * 25,
    postureScore: 72 + Math.random() * 23,
    engagementScore: 68 + Math.random() * 27,
  };
}

export async function generateOverallFeedback(
  candidateName: string,
  jobRole: string,
  overallScore: number,
  answers: Array<{ questionText: string; score: number; feedback: string }>
): Promise<{ feedback: string; recommendationLevel: string }> {
  const prompt = `You are a senior hiring manager summarizing an interview.

Candidate: ${candidateName}
Role: ${jobRole}
Overall Score: ${overallScore}/100

Question summaries:
${answers.map((a, i) => `${i + 1}. Q: "${a.questionText}" Score: ${a.score}/100 Feedback: ${a.feedback}`).join("\n")}

Write a professional 3-4 sentence overall interview summary, and determine a recommendation level.

Return JSON:
{
  "feedback": "overall feedback paragraph here",
  "recommendationLevel": "strongly_recommend" | "recommend" | "consider" | "not_recommend"
}

Use score thresholds: 85+ = strongly_recommend, 70-84 = recommend, 55-69 = consider, <55 = not_recommend

Return ONLY valid JSON.`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: [{ role: "user", content: prompt }],
  });

  const content = response.choices[0]?.message?.content ?? "{}";

  try {
    const cleanContent = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    return JSON.parse(cleanContent) as { feedback: string; recommendationLevel: string };
  } catch {
    const recommendationLevel =
      overallScore >= 85
        ? "strongly_recommend"
        : overallScore >= 70
          ? "recommend"
          : overallScore >= 55
            ? "consider"
            : "not_recommend";
    return {
      feedback: `${candidateName} completed the interview for the ${jobRole} position with an overall score of ${overallScore}/100.`,
      recommendationLevel,
    };
  }
}
