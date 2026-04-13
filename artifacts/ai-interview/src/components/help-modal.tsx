import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BrainCircuit, Video, Mic, FileUp, BarChart3, ShieldCheck, CheckCircle } from "lucide-react";

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

const sections = [
  {
    icon: BrainCircuit,
    title: "Starting an Interview",
    steps: [
      'Click "New Interview" in the sidebar.',
      "Fill in the candidate name, email, job role, and experience level.",
      "Optionally upload the candidate's resume (PDF or TXT) to personalize questions.",
      'Click "Create & Enter Room" to begin.',
    ],
  },
  {
    icon: Video,
    title: "Camera & Microphone",
    steps: [
      "Allow browser camera and microphone permissions when prompted.",
      "Toggle video on/off using the camera icon on the video feed (hover to reveal controls).",
      "Toggle audio on/off using the mic icon.",
      "If the camera doesn't appear, refresh the page and allow permissions.",
    ],
  },
  {
    icon: Mic,
    title: "Voice Recording",
    steps: [
      'Click the mic button next to "Submit Answer" to start voice recognition.',
      "Speak clearly — your speech is transcribed live into the answer box.",
      "Click the mic button again to stop recording.",
      "You can also type answers manually at any time.",
    ],
  },
  {
    icon: FileUp,
    title: "Resume Upload",
    steps: [
      "On the New Interview form, click the resume upload field.",
      "Select a PDF or TXT file from your computer.",
      "The resume content is used to generate more relevant interview questions.",
      "The candidate's name and role are shown in the interview room.",
    ],
  },
  {
    icon: BarChart3,
    title: "AI Scoring",
    steps: [
      "After each answer is submitted, the AI evaluates relevance, completeness, and clarity.",
      "A score from 0–100 is shown immediately with strengths and improvement areas.",
      "Proceed to the next question after reviewing the evaluation.",
      "At the end, complete the interview to generate the full report.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "Interview Reports",
    steps: [
      "After completing an interview, click \"View Report\" from the Interviews list.",
      "The report shows the overall score, recommendation level, and executive summary.",
      "Per-question breakdowns include behavioral and audio/video analysis.",
      "Category scores (technical, behavioral, etc.) are shown as progress bars.",
    ],
  },
];

export function HelpModal({ open, onClose }: HelpModalProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-card border-border">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-primary" />
            Nexus AI — Help Guide
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-2">
          {sections.map(({ icon: Icon, title, steps }) => (
            <div key={title} className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2 text-primary">
                <Icon className="w-4 h-4" />
                {title}
              </h3>
              <ul className="space-y-2">
                {steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-muted-foreground">
                    <CheckCircle className="w-4 h-4 text-primary/60 mt-0.5 shrink-0" />
                    {step}
                  </li>
                ))}
              </ul>
              <div className="border-b border-border" />
            </div>
          ))}

          <p className="text-xs text-muted-foreground text-center pb-2">
            For account and login settings, use the Auth pane in the workspace toolbar.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
