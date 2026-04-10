import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

// Layout
import { MainLayout } from "@/components/layout/main-layout";

// Pages
import Dashboard from "@/pages/dashboard";
import InterviewsList from "@/pages/interviews/list";
import NewInterview from "@/pages/interviews/new";
import InterviewRoom from "@/pages/interviews/room";
import InterviewReport from "@/pages/interviews/report";

const queryClient = new QueryClient();

function Router() {
  return (
    <MainLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/interviews" component={InterviewsList} />
        <Route path="/interviews/new" component={NewInterview} />
        <Route path="/interviews/:id" component={InterviewRoom} />
        <Route path="/interviews/:id/report" component={InterviewReport} />
        <Route component={NotFound} />
      </Switch>
    </MainLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
