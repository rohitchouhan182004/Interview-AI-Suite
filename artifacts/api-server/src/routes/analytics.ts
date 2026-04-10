import { Router, type IRouter } from "express";
import { eq, desc, avg, count, sql } from "drizzle-orm";
import { db, interviewsTable, questionsTable, answersTable } from "@workspace/db";
import { GetInterviewReportParams } from "@workspace/api-zod";
import { generateOverallFeedback } from "../lib/ai-service";

const router: IRouter = Router();

router.get("/analytics/summary", async (_req, res): Promise<void> => {
  const allInterviews = await db.select().from(interviewsTable);
  const completedInterviews = allInterviews.filter((i) => i.status === "completed");
  
  const scores = completedInterviews
    .map((i) => i.overallScore ?? 0)
    .filter((s) => s > 0);
  const averageScore =
    scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

  const roleCounts: Record<string, number> = {};
  for (const interview of allInterviews) {
    roleCounts[interview.jobRole] = (roleCounts[interview.jobRole] ?? 0) + 1;
  }

  const topJobRoles = Object.entries(roleCounts)
    .map(([role, count]) => ({ role, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const scoreDistribution = {
    excellent: scores.filter((s) => s >= 85).length,
    good: scores.filter((s) => s >= 70 && s < 85).length,
    average: scores.filter((s) => s >= 55 && s < 70).length,
    poor: scores.filter((s) => s < 55).length,
  };

  res.json({
    totalInterviews: allInterviews.length,
    completedInterviews: completedInterviews.length,
    averageScore: Math.round(averageScore * 10) / 10,
    topJobRoles,
    scoreDistribution,
  });
});

router.get("/analytics/interviews/:id/report", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetInterviewReportParams.safeParse({ id: parseInt(rawId ?? "0", 10) });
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

  const answerSummaries = answers.map((a) => {
    const q = questions.find((q) => q.id === a.questionId);
    const eval_ = a.aiEvaluation as { score?: number; feedback?: string } | null;
    return {
      questionText: q?.questionText ?? "",
      score: a.score ?? 0,
      feedback: eval_?.feedback ?? "",
    };
  });

  const overallScore = interview.overallScore ?? 0;
  
  const { feedback, recommendationLevel } = await generateOverallFeedback(
    interview.candidateName,
    interview.jobRole,
    overallScore,
    answerSummaries
  );

  const categoryScores: Record<string, number> = {};
  for (const answer of answers) {
    const q = questions.find((q) => q.id === answer.questionId);
    if (q?.category && answer.score != null) {
      const existing = categoryScores[q.category];
      if (existing == null) {
        categoryScores[q.category] = answer.score;
      } else {
        categoryScores[q.category] = (existing + answer.score) / 2;
      }
    }
  }

  for (const key of Object.keys(categoryScores)) {
    const val = categoryScores[key];
    if (val !== undefined) {
      categoryScores[key] = Math.round(val * 10) / 10;
    }
  }

  res.json({
    interview,
    questions,
    answers,
    overallFeedback: feedback,
    recommendationLevel,
    categoryScores,
  });
});

router.get("/analytics/recent", async (_req, res): Promise<void> => {
  const recent = await db
    .select()
    .from(interviewsTable)
    .orderBy(desc(interviewsTable.createdAt))
    .limit(10);

  res.json(recent);
});

export default router;
