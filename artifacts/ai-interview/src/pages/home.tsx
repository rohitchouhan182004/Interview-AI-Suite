import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Video, BrainCircuit, BarChart3, ShieldCheck, ArrowRight, CheckCircle } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Nav */}
      <header className="h-16 border-b border-border flex items-center px-8 justify-between">
        <div className="flex items-center gap-2 font-bold text-lg text-primary">
          <Video className="w-5 h-5" />
          <span>Nexus AI</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/sign-in">
            <Button variant="ghost">Sign In</Button>
          </Link>
          <Link href="/sign-up">
            <Button className="shadow-[0_0_15px_rgba(0,255,255,0.3)]">Get Started</Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-8 py-24">
        <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 text-primary text-sm font-medium">
          <BrainCircuit className="w-4 h-4" />
          AI-Powered Interview Intelligence
        </div>

        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight max-w-4xl leading-tight">
          Run smarter interviews with{" "}
          <span className="text-primary">AI co-intelligence</span>
        </h1>

        <p className="text-muted-foreground text-xl max-w-2xl leading-relaxed">
          Nexus AI generates role-specific questions, evaluates answers in real time, analyzes behavioral signals, and produces detailed candidate reports — automatically.
        </p>

        <div className="flex flex-col sm:flex-row gap-4">
          <Link href="/sign-up">
            <Button size="lg" className="shadow-[0_0_20px_rgba(0,255,255,0.4)] text-base px-8">
              Start Free <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
          <Link href="/sign-in">
            <Button size="lg" variant="outline" className="text-base px-8">
              Sign In to Dashboard
            </Button>
          </Link>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 max-w-5xl w-full text-left">
          {[
            {
              icon: BrainCircuit,
              title: "AI Question Engine",
              desc: "Generates 7 tailored interview questions per role and experience level using GPT-5.2.",
            },
            {
              icon: BarChart3,
              title: "Live Scoring",
              desc: "Real-time evaluation of relevance, completeness, and clarity — with actionable feedback.",
            },
            {
              icon: ShieldCheck,
              title: "Behavioral Analysis",
              desc: "Eye contact, confidence, speaking pace, and sentiment analyzed from video and audio.",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-card/50 border border-border rounded-xl p-6 space-y-3">
              <Icon className="w-8 h-8 text-primary" />
              <h3 className="font-semibold text-lg">{title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>

        {/* Trust badges */}
        <div className="flex flex-wrap justify-center gap-6 mt-8 text-sm text-muted-foreground">
          {["Secure sessions", "Real-time AI", "Detailed reports", "Resume-aware questions"].map((item) => (
            <div key={item} className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-primary" />
              {item}
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-border py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Nexus AI · AI Interview System
      </footer>
    </div>
  );
}
