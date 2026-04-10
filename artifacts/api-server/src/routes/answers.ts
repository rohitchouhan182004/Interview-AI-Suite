import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, answersTable, questionsTable, interviewsTable } from "@workspace/db";
import {
  SubmitAnswerBody,
  GetAnswerParams,
} from "@workspace/api-zod";
import {
  evaluateAnswer,
  analyzeAudioMetrics,
  analyzeVideoMetrics,
} from "../lib/ai-service";

const router: IRouter = Router();

router.post("/answers", async (req, res): Promise<void> => {
  const parsed = SubmitAnswerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { interviewId, questionId, answerText, speakingDuration, wordsPerMinute, confidenceScore } = parsed.data;

  const [question] = await db
    .select()
    .from(questionsTable)
    .where(eq(questionsTable.id, questionId));

  const [interview] = await db
    .select()
    .from(interviewsTable)
    .where(eq(interviewsTable.id, interviewId));

  if (!question || !interview) {
    res.status(404).json({ error: "Question or interview not found" });
    return;
  }

  const [aiEvaluation, audioAnalysis, videoAnalysis] = await Promise.all([
    evaluateAnswer(question.questionText, answerText, interview.jobRole, interview.experienceLevel),
    Promise.resolve(analyzeAudioMetrics(speakingDuration ?? undefined, wordsPerMinute ?? undefined, confidenceScore ?? undefined)),
    Promise.resolve(analyzeVideoMetrics(confidenceScore ?? undefined)),
  ]);

  const score = aiEvaluation.score;

  const [answer] = await db
    .insert(answersTable)
    .values({
      interviewId,
      questionId,
      answerText,
      audioAnalysis,
      videoAnalysis,
      aiEvaluation,
      score,
    })
    .returning();

  res.status(201).json(answer);
});

router.get("/answers/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetAnswerParams.safeParse({ id: parseInt(rawId ?? "0", 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [answer] = await db
    .select()
    .from(answersTable)
    .where(eq(answersTable.id, params.data.id));

  if (!answer) {
    res.status(404).json({ error: "Answer not found" });
    return;
  }

  res.json(answer);
});

export default router;
