import { useGetAnalyticsSummary, useGetRecentInterviews, getGetAnalyticsSummaryQueryKey, getGetRecentInterviewsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, CheckCircle2, TrendingUp, BarChart3, ArrowRight, Play } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: analytics, isLoading: analyticsLoading } = useGetAnalyticsSummary({
    query: { queryKey: getGetAnalyticsSummaryQueryKey() }
  });

  const { data: recentInterviews, isLoading: recentLoading } = useGetRecentInterviews({
    query: { queryKey: getGetRecentInterviewsQueryKey() }
  });

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mission Control</h1>
          <p className="text-muted-foreground mt-1">Overview of your AI interview pipeline.</p>
        </div>
        <Link href="/interviews/new">
          <Button className="shadow-[0_0_15px_rgba(0,255,255,0.3)]">
            <Play className="w-4 h-4 mr-2" />
            Start New Session
          </Button>
        </Link>
      </div>

      {/* Analytics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card/50 backdrop-blur-sm border-primary/20 shadow-lg shadow-primary/5">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Interviews</CardTitle>
            <Users className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            {analyticsLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-3xl font-bold text-foreground">{analytics?.totalInterviews || 0}</div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
            <CheckCircle2 className="w-4 h-4 text-green-500" />
          </CardHeader>
          <CardContent>
            {analyticsLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-3xl font-bold text-foreground">{analytics?.completedInterviews || 0}</div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Average Score</CardTitle>
            <TrendingUp className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            {analyticsLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-3xl font-bold text-foreground">{analytics?.averageScore?.toFixed(1) || "0.0"}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Score Distribution */}
        <Card className="col-span-1 border-border bg-card/50">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Score Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analyticsLoading ? (
              <div className="space-y-4"><Skeleton className="h-4 w-full"/><Skeleton className="h-4 w-full"/></div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Excellent (90-100)</span>
                    <span className="font-medium">{analytics?.scoreDistribution?.excellent || 0}</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary" style={{ width: `${((analytics?.scoreDistribution?.excellent || 0) / (analytics?.completedInterviews || 1)) * 100}%` }} />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Good (75-89)</span>
                    <span className="font-medium">{analytics?.scoreDistribution?.good || 0}</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-blue-400" style={{ width: `${((analytics?.scoreDistribution?.good || 0) / (analytics?.completedInterviews || 1)) * 100}%` }} />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Average (60-74)</span>
                    <span className="font-medium">{analytics?.scoreDistribution?.average || 0}</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-yellow-500" style={{ width: `${((analytics?.scoreDistribution?.average || 0) / (analytics?.completedInterviews || 1)) * 100}%` }} />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Poor (&lt;60)</span>
                    <span className="font-medium">{analytics?.scoreDistribution?.poor || 0}</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-destructive" style={{ width: `${((analytics?.scoreDistribution?.poor || 0) / (analytics?.completedInterviews || 1)) * 100}%` }} />
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="col-span-1 lg:col-span-2 border-border bg-card/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Recent Interviews</CardTitle>
            <Link href="/interviews">
              <Button variant="ghost" size="sm" className="text-primary">
                View All <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {recentLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : recentInterviews && recentInterviews.length > 0 ? (
              <div className="space-y-4">
                {recentInterviews.map((interview) => (
                  <div key={interview.id} className="flex items-center justify-between p-4 rounded-lg border border-border/50 bg-card hover:bg-accent/50 transition-colors">
                    <div>
                      <div className="font-medium text-foreground">{interview.candidateName}</div>
                      <div className="text-sm text-muted-foreground">{interview.jobRole} • {interview.experienceLevel}</div>
                    </div>
                    <div className="flex items-center gap-4">
                      <Badge variant={
                        interview.status === 'completed' ? 'default' : 
                        interview.status === 'in_progress' ? 'secondary' : 'outline'
                      } className={interview.status === 'completed' ? 'bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20' : ''}>
                        {interview.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                      {interview.status === 'completed' ? (
                        <Link href={`/interviews/${interview.id}/report`}>
                          <Button size="sm" variant="outline">Report</Button>
                        </Link>
                      ) : (
                        <Link href={`/interviews/${interview.id}`}>
                          <Button size="sm" variant="default">Resume</Button>
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No recent interviews found.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
