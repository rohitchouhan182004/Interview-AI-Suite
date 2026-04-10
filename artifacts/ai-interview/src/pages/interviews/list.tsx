import { useListInterviews, getListInterviewsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Search, Filter, Plus, Calendar, Clock, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { useState } from "react";

export default function InterviewsList() {
  const { data: interviews, isLoading } = useListInterviews({
    query: { queryKey: getListInterviewsQueryKey() }
  });

  const [search, setSearch] = useState("");

  const filteredInterviews = interviews?.filter(interview => 
    interview.candidateName.toLowerCase().includes(search.toLowerCase()) ||
    interview.jobRole.toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Interviews</h1>
          <p className="text-muted-foreground mt-1">Manage and track all interview sessions.</p>
        </div>
        <Link href="/interviews/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            New Interview
          </Button>
        </Link>
      </div>

      <div className="flex items-center gap-4 bg-card/50 p-4 rounded-lg border border-border backdrop-blur-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search candidates or roles..." 
            className="pl-9 bg-background/50 border-primary/20 focus-visible:ring-primary/50"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" className="shrink-0">
          <Filter className="w-4 h-4 mr-2" />
          Filters
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {isLoading ? (
          Array(5).fill(0).map((_, i) => (
            <Card key={i} className="bg-card/50">
              <CardContent className="p-6 flex items-center justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-10 w-24" />
              </CardContent>
            </Card>
          ))
        ) : filteredInterviews.length > 0 ? (
          filteredInterviews.map((interview) => (
            <Card key={interview.id} className="bg-card/50 border-border hover:border-primary/50 transition-colors group">
              <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center shrink-0">
                    <User className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                      {interview.candidateName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mt-1">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                        {interview.jobRole}
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                        {interview.experienceLevel}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(interview.createdAt), "MMM d, yyyy")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6 sm:ml-auto">
                  <div className="flex flex-col items-end gap-2">
                    <Badge 
                      variant="outline"
                      className={
                        interview.status === 'completed' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 
                        interview.status === 'in_progress' ? 'bg-primary/10 text-primary border-primary/20' : 
                        'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                      }
                    >
                      {interview.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                    {interview.overallScore !== null && interview.overallScore !== undefined && (
                      <span className="text-sm font-medium">
                        Score: <span className={
                          interview.overallScore >= 80 ? "text-green-500" :
                          interview.overallScore >= 60 ? "text-yellow-500" : "text-destructive"
                        }>{interview.overallScore.toFixed(1)}</span>
                      </span>
                    )}
                  </div>

                  {interview.status === 'completed' ? (
                    <Link href={`/interviews/${interview.id}/report`}>
                      <Button variant="default" className="shadow-[0_0_10px_rgba(0,255,255,0.2)]">
                        View Report
                      </Button>
                    </Link>
                  ) : (
                    <Link href={`/interviews/${interview.id}`}>
                      <Button variant={interview.status === 'in_progress' ? 'default' : 'outline'} 
                        className={interview.status === 'in_progress' ? "shadow-[0_0_10px_rgba(0,255,255,0.2)]" : ""}
                      >
                        {interview.status === 'in_progress' ? 'Resume' : 'Start Session'}
                      </Button>
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-12 text-muted-foreground bg-card/30 rounded-lg border border-border border-dashed">
            No interviews found. Adjust your search or create a new one.
          </div>
        )}
      </div>
    </div>
  );
}
