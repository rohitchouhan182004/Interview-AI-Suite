import { Router, type IRouter } from "express";
import { eq, desc, avg } from "drizzle-orm";
import {
  db,
  interviewsTable,
  questionsTable,
  answersTable,
} from "@workspace/db";
import {
  CreateInterviewBody,
  GetInterviewParams,
  CompleteInterviewParams,
  GetInterviewQuestionsParams,
  GenerateInterviewQuestionsParams,
  GetInterviewAnswersParams,
} from "@workspace/api-zod";
import {
  generateInterviewQuestions,
  evaluateAnswer,
  analyzeAudioMetrics,
  analyzeVideoMetrics,
  generateOverallFeedback,
} from "../lib/ai-service";

const router: IRouter = Router();

router.get("/interviews", async (_req, res): Promise<void> => {
  const interviews = await db
    .select()
    .from(interviewsTable)
    .orderBy(desc(interviewsTable.createdAt));
  res.json(interviews);
});

router.post("/interviews", async (req, res): Promise<void> => {
  const parsed = CreateInterviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [interview] = await db
    .insert(interviewsTable)
    .values({
      candidateName: parsed.data.candidateName,
      candidateEmail: parsed.data.candidateEmail,
      jobRole: parsed.data.jobRole,
      experienceLevel: parsed.data.experienceLevel,
      status: "pending",
    })
    .returning();

  res.status(201).json(interview);
});

router.get("/interviews/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetInterviewParams.safeParse({
    id: parseInt(rawId ?? "0", 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [interview] = await db
    .select()
    .from(interviewsTable)
    .where(eq(interviewsTable.id, params.data.id));

  if (!interview) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }

  const questions = await db
    .select()
    .from(questionsTable)
    .where(eq(questionsTable.interviewId, params.data.id))
    .orderBy(questionsTable.orderIndex);

  const answers = await db
    .select()
    .from(answersTable)
    .where(eq(answersTable.interviewId, params.data.id));

  res.json({ ...interview, questions, answers });
});

router.post("/interviews/:id/complete", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = CompleteInterviewParams.safeParse({
    id: parseInt(rawId ?? "0", 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const answers = await db
    .select()
    .from(answersTable)
    .where(eq(answersTable.interviewId, params.data.id));

  const scores = answers.map((a) => a.score ?? 0).filter((s) => s > 0);
  const overallScore =
    scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

  const [updated] = await db
    .update(interviewsTable)
    .set({
      status: "completed",
      completedAt: new Date(),
      overallScore: Math.round(overallScore * 10) / 10,
    })
    .where(eq(interviewsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }

  res.json(updated);
});

router.get("/interviews/:id/questions", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetInterviewQuestionsParams.safeParse({
    id: parseInt(rawId ?? "0", 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const questions = await db
    .select()
    .from(questionsTable)
    .where(eq(questionsTable.interviewId, params.data.id))
    .orderBy(questionsTable.orderIndex);

  res.json(questions);
});

router.post(
  "/interviews/:id/generate-questions",
  async (req, res): Promise<void> => {
    const rawId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;
    const params = GenerateInterviewQuestionsParams.safeParse({
      id: parseInt(rawId ?? "0", 10),
    });
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const [interview] = await db
      .select()
      .from(interviewsTable)
      .where(eq(interviewsTable.id, params.data.id));

    if (!interview) {
      res.status(404).json({ error: "Interview not found" });
      return;
    }

    await db
      .delete(questionsTable)
      .where(eq(questionsTable.interviewId, params.data.id));

    const generatedQuestions = await generateInterviewQuestions(
      interview.jobRole,
      interview.experienceLevel,
    );

    if (generatedQuestions.length === 0) {
      res.status(500).json({ error: "Failed to generate questions" });
      return;
    }

    const inserted = await db
      .insert(questionsTable)
      .values(
        generatedQuestions.map((q) => ({
          interviewId: params.data.id,
          questionText: q.questionText,
          category: q.category,
          difficulty: q.difficulty,
          orderIndex: q.orderIndex,
        })),
      )
      .returning();

    await db
      .update(interviewsTable)
      .set({ status: "in_progress" })
      .where(eq(interviewsTable.id, params.data.id));

    res.json(inserted);
  },
);

router.get("/interviews/:id/answers", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetInterviewAnswersParams.safeParse({
    id: parseInt(rawId ?? "0", 10),
  });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const answers = await db
    .select()
    .from(answersTable)
    .where(eq(answersTable.interviewId, params.data.id))
    .orderBy(answersTable.createdAt);

  res.json(answers);
});

export default router;
