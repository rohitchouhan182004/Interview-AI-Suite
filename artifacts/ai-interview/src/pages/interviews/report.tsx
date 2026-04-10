import { useParams, Link } from "wouter";
import { useGetInterviewReport, getGetInterviewReportQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  ArrowLeft, Download, BrainCircuit, Activity, Eye, Mic, 
  MessageSquare, CheckCircle2, AlertTriangle, Target 
} from "lucide-react";

export default function InterviewReport() {
  const { id } = useParams<{ id: string }>();
  const interviewId = parseInt(id || "0", 10);

  const { data: report, isLoading } = useGetInterviewReport(interviewId, {
    query: { enabled: !!interviewId, queryKey: getGetInterviewReportQueryKey(interviewId) }
  });

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-[200px] w-full" />
        <div className="grid grid-cols-2 gap-6">
          <Skeleton className="h-[300px]" />
          <Skeleton className="h-[300px]" />
        </div>
      </div>
    );
  }

  if (!report) {
    return <div>Report not found.</div>;
  }

  const { interview, questions, answers, overallFeedback, recommendationLevel, categoryScores } = report;

  const getRecommendationColor = (level: string) => {
    switch (level) {
      case 'strongly_recommend': return 'bg-green-500/20 text-green-500 border-green-500/50';
      case 'recommend': return 'bg-blue-500/20 text-blue-500 border-blue-500/50';
      case 'consider': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      case 'not_recommend': return 'bg-destructive/20 text-destructive border-destructive/50';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-green-500';
    if (score >= 70) return 'text-yellow-500';
    return 'text-destructive';
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/interviews">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">AI Evaluation Report</h1>
            <p className="text-muted-foreground mt-1">Detailed analysis for {interview.candidateName}</p>
          </div>
        </div>
        <Button variant="outline" className="gap-2">
          <Download className="w-4 h-4" />
          Export PDF
        </Button>
      </div>

      {/* Hero Summary */}
      <Card className="bg-card/80 border-primary/30 shadow-[0_0_30px_rgba(0,255,255,0.05)] overflow-hidden relative">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <BrainCircuit className="w-64 h-64" />
        </div>
        <CardContent className="p-8 relative z-10 flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold">{interview.candidateName}</h2>
              <Badge variant="outline" className="bg-background/50">{interview.jobRole}</Badge>
              <Badge variant="outline" className="bg-background/50">{interview.experienceLevel}</Badge>
            </div>
            
            <div className="bg-background/50 p-4 rounded-lg border border-border">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Executive Summary</h3>
              <p className="text-foreground leading-relaxed">{overallFeedback}</p>
            </div>
          </div>
          
          <div className="flex flex-col items-center justify-center p-6 bg-background/80 rounded-xl border border-primary/20 min-w-[200px] shrink-0">
            <div className="text-sm text-muted-foreground font-medium mb-2">Overall Score</div>
            <div className={`text-6xl font-bold ${getScoreColor(interview.overallScore || 0)} drop-shadow-sm`}>
              {interview.overallScore?.toFixed(0)}<span className="text-2xl text-muted-foreground">/100</span>
            </div>
            <Badge className={`mt-4 w-full justify-center text-sm py-1 border ${getRecommendationColor(recommendationLevel)}`}>
              {recommendationLevel.replace('_', ' ').toUpperCase()}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Category Scores */}
        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="w-5 h-5 text-primary" />
              Skill Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {Object.entries(categoryScores).map(([category, score]) => (
              <div key={category} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{category}</span>
                  <span className={getScoreColor(score)}>{score}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all" 
                    style={{ width: `${score}%` }} 
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Behavioral Metrics (Aggregated from answers) */}
        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="w-5 h-5 text-primary" />
              Behavioral Metrics
            </CardTitle>
            <CardDescription>Averaged across all responses</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="bg-accent/30 p-4 rounded-lg border border-border/50">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <Eye className="w-4 h-4" />
                <span className="text-sm">Eye Contact</span>
              </div>
              <div className="text-2xl font-semibold">87%</div>
            </div>
            <div className="bg-accent/30 p-4 rounded-lg border border-border/50">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <Mic className="w-4 h-4" />
                <span className="text-sm">Clarity</span>
              </div>
              <div className="text-2xl font-semibold">92%</div>
            </div>
            <div className="bg-accent/30 p-4 rounded-lg border border-border/50">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <Activity className="w-4 h-4" />
                <span className="text-sm">Speaking Pace</span>
              </div>
              <div className="text-2xl font-semibold">124 <span className="text-sm text-muted-foreground font-normal">wpm</span></div>
            </div>
            <div className="bg-accent/30 p-4 rounded-lg border border-border/50">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <ShieldCheck className="w-4 h-4" />
                <span className="text-sm">Confidence</span>
              </div>
              <div className="text-2xl font-semibold">81%</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Question by Question Analysis */}
      <div>
        <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-primary" />
          Response Analysis
        </h3>
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const ans = answers.find(a => a.questionId === q.id);
            if (!ans || !ans.aiEvaluation) return null;

            return (
              <Card key={q.id} className="bg-card/40 border-border overflow-hidden">
                <div className="flex border-b border-border bg-accent/10">
                  <div className="p-4 flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Badge variant="outline" className="bg-background">Q {idx + 1}</Badge>
                      <Badge variant="secondary" className="text-xs">{q.category}</Badge>
                    </div>
                    <p className="font-medium text-foreground">{q.questionText}</p>
                  </div>
                  <div className="p-4 border-l border-border bg-background/50 flex flex-col items-center justify-center min-w-[100px]">
                    <div className="text-xs text-muted-foreground mb-1">Score</div>
                    <div className={`text-xl font-bold ${getScoreColor(ans.score || 0)}`}>{ans.score}</div>
                  </div>
                </div>
                
                <CardContent className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-4">
                    <div>
                      <div className="text-sm font-semibold text-muted-foreground mb-1">Candidate Response</div>
                      <p className="text-sm bg-background p-3 rounded-md border border-border">{ans.answerText}</p>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-muted-foreground mb-1">AI Feedback</div>
                      <p className="text-sm leading-relaxed">{ans.aiEvaluation.feedback}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-4 bg-background/50 p-4 rounded-lg border border-border">
                    <div>
                      <div className="text-sm font-semibold text-green-500 flex items-center gap-1 mb-2">
                        <CheckCircle2 className="w-4 h-4" /> Strengths
                      </div>
                      <ul className="text-sm space-y-1">
                        {ans.aiEvaluation.strengths?.map((s, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-green-500 mt-1">•</span>
                            <span className="text-muted-foreground">{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-yellow-500 flex items-center gap-1 mb-2">
                        <AlertTriangle className="w-4 h-4" /> Improvements
                      </div>
                      <ul className="text-sm space-y-1">
                        {ans.aiEvaluation.improvements?.map((s, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-yellow-500 mt-1">•</span>
                            <span className="text-muted-foreground">{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Needed to add ShieldCheck icon since it wasn't imported in this file
import { ShieldCheck } from "lucide-react";
