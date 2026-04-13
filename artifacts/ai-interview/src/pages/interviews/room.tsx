import { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useParams } from "wouter";
import { 
  useGetInterview, 
  useGetInterviewQuestions, 
  useGenerateInterviewQuestions,
  useSubmitAnswer,
  useCompleteInterview,
  getGetInterviewQueryKey,
  getGetInterviewQuestionsQueryKey,
  getGetInterviewAnswersQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Mic, Video, VideoOff, MicOff, BrainCircuit, CheckCircle, Activity, Send, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function InterviewRoom() {
  const { id } = useParams<{ id: string }>();
  const interviewId = parseInt(id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answerText, setAnswerText] = useState("");
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState(120); // 2 mins per question
  const [timerActive, setTimerActive] = useState(false);
  const [evalResult, setEvalResult] = useState<any>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { data: interview, isLoading: interviewLoading } = useGetInterview(interviewId, {
    query: { enabled: !!interviewId, queryKey: getGetInterviewQueryKey(interviewId) }
  });

  const { data: questions, isLoading: questionsLoading } = useGetInterviewQuestions(interviewId, {
    query: { enabled: !!interviewId, queryKey: getGetInterviewQuestionsQueryKey(interviewId) }
  });

  const generateQuestions = useGenerateInterviewQuestions();
  const submitAnswer = useSubmitAnswer();
  const completeInterview = useCompleteInterview();

  // Setup WebRTC
  useEffect(() => {
    async function setupMedia() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setVideoStream(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Failed to get media devices", err);
        toast({
          title: "Media Error",
          description: "Could not access camera or microphone.",
          variant: "destructive"
        });
      }
    }
    setupMedia();
    return () => {
      if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Handle Video/Audio toggles
  useEffect(() => {
    if (videoStream) {
      videoStream.getVideoTracks().forEach(track => track.enabled = videoEnabled);
      videoStream.getAudioTracks().forEach(track => track.enabled = audioEnabled);
    }
  }, [videoEnabled, audioEnabled, videoStream]);

  // Timer logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerActive && timeRemaining > 0 && !evalResult) {
      interval = setInterval(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
    } else if (timeRemaining === 0 && timerActive && !evalResult) {
      handleSubmitAnswer(); // Auto-submit when time is up
    }
    return () => clearInterval(interval);
  }, [timerActive, timeRemaining, evalResult]);

  const handleGenerateQuestions = () => {
    generateQuestions.mutate({ id: interviewId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetInterviewQuestionsQueryKey(interviewId) });
        setTimerActive(true);
        toast({ title: "Questions Generated", description: "AI has prepared the interview script." });
      }
    });
  };

  const captureVideoFrame = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        return canvasRef.current.toDataURL('image/jpeg').split(',')[1]; // base64 without prefix
      }
    }
    return null;
  };

  const handleSubmitAnswer = () => {
    if (!questions || !questions[currentQuestionIndex]) return;

    setTimerActive(false);
    const videoData = captureVideoFrame();

    submitAnswer.mutate({
      data: {
        interviewId,
        questionId: questions[currentQuestionIndex].id,
        answerText: answerText || "No answer provided.",
        videoData,
        // Mock audio data/metrics for now as full Web Audio API processing is complex
        speakingDuration: 120 - timeRemaining,
        wordsPerMinute: 110,
        confidenceScore: 85
      }
    }, {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getGetInterviewAnswersQueryKey(interviewId) });
        setEvalResult(data.aiEvaluation);
      }
    });
  };

  const handleNextQuestion = () => {
    if (!questions) return;
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setAnswerText("");
      setEvalResult(null);
      setTimeRemaining(120);
      setTimerActive(true);
    } else {
      handleComplete();
    }
  };

  const handleComplete = () => {
    completeInterview.mutate({ id: interviewId }, {
      onSuccess: () => {
        toast({ title: "Interview Completed", description: "Navigating to report..." });
        setLocation(`/interviews/${interviewId}/report`);
      }
    });
  };

  if (interviewLoading || questionsLoading) {
    return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!interview) {
    return <div>Interview not found.</div>;
  }

  const hasQuestions = questions && questions.length > 0;
  const currentQuestion = hasQuestions ? questions[currentQuestionIndex] : null;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col lg:flex-row gap-6 max-w-screen-2xl mx-auto">
      {/* Left Column: Video & Controls */}
      <div className="w-full lg:w-1/3 flex flex-col gap-4">
        <Card className="bg-card/50 border-border overflow-hidden">
          <div className="relative aspect-video bg-black rounded-t-xl overflow-hidden group">
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className={`w-full h-full object-cover ${!videoEnabled ? 'hidden' : ''}`}
            />
            {!videoEnabled && (
              <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                <VideoOff className="w-12 h-12 text-zinc-600" />
              </div>
            )}
            
            {/* Overlay indicators */}
            <div className="absolute top-4 right-4 flex gap-2">
              <Badge variant="secondary" className="bg-black/50 backdrop-blur-sm text-white border-none">
                <Activity className="w-3 h-3 mr-1 text-green-400" />
                Live
              </Badge>
            </div>

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 p-2 rounded-full backdrop-blur-sm">
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-white hover:bg-white/20" onClick={() => setAudioEnabled(!audioEnabled)}>
                {audioEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4 text-destructive" />}
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-white hover:bg-white/20" onClick={() => setVideoEnabled(!videoEnabled)}>
                {videoEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4 text-destructive" />}
              </Button>
            </div>
          </div>
          <CardContent className="p-4 border-t border-border">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-foreground">{interview.candidateName}</div>
                <div className="text-sm text-muted-foreground">{interview.jobRole}</div>
              </div>
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                {interview.experienceLevel}
              </Badge>
            </div>
          </CardContent>
        </Card>
        
        {/* Hidden canvas for capturing video frames */}
        <canvas ref={canvasRef} className="hidden" />

        {!hasQuestions && (
          <Card className="bg-card/50 border-primary/30 shadow-[0_0_15px_rgba(0,255,255,0.1)]">
            <CardContent className="p-6 text-center space-y-4">
              <BrainCircuit className="w-12 h-12 text-primary mx-auto opacity-80" />
              <div>
                <h3 className="font-semibold">AI System Ready</h3>
                <p className="text-sm text-muted-foreground mt-1">Generate context-aware questions to begin the session.</p>
              </div>
              <Button 
                onClick={handleGenerateQuestions} 
                disabled={generateQuestions.isPending}
                className="w-full shadow-[0_0_10px_rgba(0,255,255,0.2)]"
              >
                {generateQuestions.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Initialize Questions"}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Right Column: Q&A Interface */}
      <div className="flex-1 flex flex-col gap-4 min-h-0">
        {hasQuestions && currentQuestion ? (
          <>
            <div className="flex items-center justify-between bg-card/50 p-4 rounded-lg border border-border backdrop-blur-sm shrink-0">
              <div className="flex items-center gap-3">
                <Badge className="bg-primary text-primary-foreground">Q {currentQuestionIndex + 1}/{questions.length}</Badge>
                <span className="text-sm font-medium text-muted-foreground">{currentQuestion.category}</span>
                <Badge variant="outline">{currentQuestion.difficulty}</Badge>
              </div>
              <div className={`font-mono text-lg font-bold flex items-center gap-2 ${timeRemaining < 30 ? 'text-destructive animate-pulse' : 'text-primary'}`}>
                <Activity className="w-4 h-4" />
                {formatTime(timeRemaining)}
              </div>
            </div>

            <Card className="flex-1 flex flex-col bg-card/50 border-border overflow-hidden">
              <CardHeader className="shrink-0 bg-accent/20 border-b border-border">
                <CardTitle className="text-xl leading-relaxed">
                  "{currentQuestion.questionText}"
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 p-0 flex flex-col relative overflow-hidden">
                {evalResult ? (
                  <div className="absolute inset-0 z-10 bg-card/95 backdrop-blur-sm p-6 overflow-y-auto animate-in fade-in zoom-in duration-300">
                    <div className="flex items-center gap-3 mb-6">
                      <BrainCircuit className="w-8 h-8 text-primary" />
                      <div>
                        <h3 className="text-xl font-bold">AI Evaluation</h3>
                        <p className="text-sm text-muted-foreground">Real-time analysis complete.</p>
                      </div>
                      <div className="ml-auto text-3xl font-bold text-primary">{evalResult.score}/100</div>
                    </div>

                    <div className="space-y-6">
                      <div className="bg-accent/30 p-4 rounded-lg border border-border">
                        <h4 className="font-semibold mb-2">Feedback</h4>
                        <p className="text-sm leading-relaxed">{evalResult.feedback}</p>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <h4 className="font-semibold text-green-500 flex items-center gap-2">
                            <CheckCircle className="w-4 h-4" /> Strengths
                          </h4>
                          <ul className="text-sm space-y-1">
                            {evalResult.strengths?.map((s: string, i: number) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="text-green-500 mt-1">•</span> {s}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="space-y-2">
                          <h4 className="font-semibold text-yellow-500 flex items-center gap-2">
                            <Activity className="w-4 h-4" /> Areas to Improve
                          </h4>
                          <ul className="text-sm space-y-1">
                            {evalResult.improvements?.map((s: string, i: number) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="text-yellow-500 mt-1">•</span> {s}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 p-6 flex flex-col">
                    <Textarea 
                      placeholder="Type the candidate's response here, or let speech-to-text transcribe..." 
                      className="flex-1 resize-none bg-background/50 border-primary/20 focus-visible:ring-primary/50 text-base leading-relaxed"
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                    />
                  </div>
                )}
              </CardContent>
              
              <div className="shrink-0 p-4 border-t border-border bg-card flex justify-between items-center z-20">
                {!evalResult ? (
                  <>
                    <div className="text-sm text-muted-foreground flex items-center gap-2">
                       <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                      </span>
                      Listening & Recording
                    </div>
                    <Button 
                      onClick={handleSubmitAnswer}
                      disabled={submitAnswer.isPending || !answerText.trim()}
                      className="shadow-[0_0_10px_rgba(0,255,255,0.2)]"
                    >
                      {submitAnswer.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                      Submit Answer
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="text-sm font-medium text-primary">Evaluation Saved</div>
                    <Button onClick={handleNextQuestion}>
                      {currentQuestionIndex < questions.length - 1 ? "Next Question" : "Complete Interview"}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </>
                )}
              </div>
            </Card>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-card/30 border border-border border-dashed rounded-xl">
            <div className="text-center text-muted-foreground">
              Waiting for interview initialization...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
