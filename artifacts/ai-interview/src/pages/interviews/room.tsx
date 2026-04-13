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
  getGetInterviewAnswersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Mic, Video, VideoOff, MicOff, BrainCircuit,
  CheckCircle, Activity, Send, ArrowRight, FileText, MicOff as MicOffIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

export default function InterviewRoom() {
  const { id } = useParams<{ id: string }>();
  const interviewId = parseInt(id || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answerText, setAnswerText] = useState("");
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(120);
  const [timerActive, setTimerActive] = useState(false);
  const [evalResult, setEvalResult] = useState<any>(null);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [resumeName, setResumeName] = useState<string>("");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const answerTextRef = useRef(answerText);
  answerTextRef.current = answerText;

  const { data: interview, isLoading: interviewLoading } = useGetInterview(interviewId, {
    query: { enabled: !!interviewId, queryKey: getGetInterviewQueryKey(interviewId) },
  });

  const { data: questions, isLoading: questionsLoading } = useGetInterviewQuestions(interviewId, {
    query: { enabled: !!interviewId, queryKey: getGetInterviewQuestionsQueryKey(interviewId) },
  });

  const generateQuestions = useGenerateInterviewQuestions();
  const submitAnswer = useSubmitAnswer();
  const completeInterview = useCompleteInterview();

  // Load resume info from sessionStorage
  useEffect(() => {
    const name = sessionStorage.getItem(`resume_name_${interviewId}`);
    if (name) setResumeName(name);
  }, [interviewId]);

  // Setup camera — use streamRef for reliable cleanup
  useEffect(() => {
    let cancelled = false;

    async function setupMedia() {
      setCameraError(null);
      setCameraReady(false);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
          audio: true,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(() => {});
            setCameraReady(true);
          };
        }
      } catch (err: any) {
        if (cancelled) return;
        console.error("Media error:", err);
        const msg =
          err?.name === "NotAllowedError"
            ? "Camera/mic access denied. Please allow permissions in your browser and refresh."
            : err?.name === "NotFoundError"
            ? "No camera or microphone found on this device."
            : "Could not access camera or microphone.";
        setCameraError(msg);
        toast({ title: "Camera Error", description: msg, variant: "destructive" });
      }
    }

    setupMedia();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Sync video/audio toggle with actual tracks
  useEffect(() => {
    if (!streamRef.current) return;
    streamRef.current.getVideoTracks().forEach((t) => { t.enabled = videoEnabled; });
    streamRef.current.getAudioTracks().forEach((t) => { t.enabled = audioEnabled; });
  }, [videoEnabled, audioEnabled]);

  // Countdown timer
  useEffect(() => {
    if (!timerActive || timeRemaining <= 0 || evalResult) return;
    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitAnswer();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerActive, evalResult]);

  // Speech recognition setup
  const startListening = useCallback(() => {
    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      toast({
        title: "Voice not supported",
        description: "Your browser doesn't support speech recognition. Try Chrome.",
        variant: "destructive",
      });
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i]?.[0]?.transcript ?? "";
        if (event.results[i]?.isFinal) {
          finalText += transcript + " ";
        } else {
          interim += transcript;
        }
      }
      if (finalText) {
        setAnswerText((prev) => prev + finalText);
      }
      setInterimText(interim);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      if (event.error !== "aborted") {
        setIsListening(false);
        setInterimText("");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }, [toast]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimText("");
  }, []);

  // Stop recognition when question changes or answer is submitted
  useEffect(() => {
    stopListening();
  }, [currentQuestionIndex]);

  const handleGenerateQuestions = () => {
    generateQuestions.mutate({ id: interviewId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetInterviewQuestionsQueryKey(interviewId) });
        setTimerActive(true);
        toast({ title: "Questions Generated", description: "AI has prepared the interview script." });
      },
    });
  };

  const captureVideoFrame = () => {
    if (videoRef.current && canvasRef.current && cameraReady) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx && videoRef.current.videoWidth > 0) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        ctx.drawImage(videoRef.current, 0, 0);
        return canvasRef.current.toDataURL("image/jpeg", 0.8).split(",")[1];
      }
    }
    return null;
  };

  const handleSubmitAnswer = useCallback(() => {
    if (!questions || !questions[currentQuestionIndex]) return;
    stopListening();
    setTimerActive(false);

    const currentAnswer = answerTextRef.current;
    const videoData = captureVideoFrame();

    submitAnswer.mutate(
      {
        data: {
          interviewId,
          questionId: questions[currentQuestionIndex].id,
          answerText: currentAnswer || "No answer provided.",
          videoData,
          speakingDuration: 120 - timeRemaining,
          wordsPerMinute: currentAnswer
            ? Math.round((currentAnswer.split(/\s+/).length / Math.max(1, 120 - timeRemaining)) * 60)
            : 110,
          confidenceScore: 80,
        },
      },
      {
        onSuccess: (data) => {
          queryClient.invalidateQueries({ queryKey: getGetInterviewAnswersQueryKey(interviewId) });
          setEvalResult(data.aiEvaluation);
        },
        onError: () => {
          toast({ title: "Submission failed", description: "Could not evaluate answer. Please try again.", variant: "destructive" });
          setTimerActive(true);
        },
      }
    );
  }, [questions, currentQuestionIndex, interviewId, timeRemaining, stopListening]);

  const handleNextQuestion = () => {
    if (!questions) return;
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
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
      },
    });
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  if (interviewLoading || questionsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!interview) {
    return <div className="p-8 text-muted-foreground">Interview not found.</div>;
  }

  const hasQuestions = questions && questions.length > 0;
  const currentQuestion = hasQuestions ? questions[currentQuestionIndex] : null;

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col lg:flex-row gap-6 max-w-screen-2xl mx-auto">
      {/* Left Column: Video & Controls */}
      <div className="w-full lg:w-1/3 flex flex-col gap-4">
        <Card className="bg-card/50 border-border overflow-hidden">
          <div className="relative aspect-video bg-zinc-950 rounded-t-xl overflow-hidden group">
            {/* Video element always rendered so ref attaches */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover transition-opacity ${
                videoEnabled && cameraReady ? "opacity-100" : "opacity-0 absolute inset-0"
              }`}
            />

            {/* Camera off overlay */}
            {!videoEnabled && (
              <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                <VideoOff className="w-12 h-12 text-zinc-600" />
              </div>
            )}

            {/* Camera loading */}
            {videoEnabled && !cameraReady && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 gap-2">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-xs text-muted-foreground">Connecting camera...</p>
              </div>
            )}

            {/* Camera error */}
            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 gap-3 p-4 text-center">
                <VideoOff className="w-10 h-10 text-destructive" />
                <p className="text-sm text-muted-foreground">{cameraError}</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.location.reload()}
                  className="text-xs"
                >
                  Retry
                </Button>
              </div>
            )}

            {/* Live badge */}
            {cameraReady && (
              <div className="absolute top-4 right-4 flex gap-2">
                <Badge variant="secondary" className="bg-black/50 backdrop-blur-sm text-white border-none">
                  <Activity className="w-3 h-3 mr-1 text-green-400" />
                  Live
                </Badge>
              </div>
            )}

            {/* Controls overlay (hover) */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 p-2 rounded-full backdrop-blur-sm">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-white hover:bg-white/20"
                onClick={() => setAudioEnabled(!audioEnabled)}
              >
                {audioEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4 text-destructive" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-white hover:bg-white/20"
                onClick={() => setVideoEnabled(!videoEnabled)}
              >
                {videoEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4 text-destructive" />}
              </Button>
            </div>
          </div>

          <CardContent className="p-4 border-t border-border">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold">{interview.candidateName}</div>
                <div className="text-sm text-muted-foreground">{interview.jobRole}</div>
              </div>
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                {interview.experienceLevel}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Resume indicator */}
        {resumeName && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-border/50 bg-card/30 text-sm">
            <FileText className="w-4 h-4 text-primary shrink-0" />
            <span className="text-muted-foreground truncate">{resumeName}</span>
            <Badge variant="outline" className="ml-auto text-xs shrink-0">Resume</Badge>
          </div>
        )}

        {/* Hidden canvas for frame capture */}
        <canvas ref={canvasRef} className="hidden" />

        {!hasQuestions && (
          <Card className="bg-card/50 border-primary/30 shadow-[0_0_15px_rgba(0,255,255,0.1)]">
            <CardContent className="p-6 text-center space-y-4">
              <BrainCircuit className="w-12 h-12 text-primary mx-auto opacity-80" />
              <div>
                <h3 className="font-semibold">AI System Ready</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Generate context-aware questions to begin the session.
                </p>
              </div>
              <Button
                onClick={handleGenerateQuestions}
                disabled={generateQuestions.isPending}
                className="w-full shadow-[0_0_10px_rgba(0,255,255,0.2)]"
              >
                {generateQuestions.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
                ) : (
                  "Initialize Questions"
                )}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Right Column: Q&A Interface */}
      <div className="flex-1 flex flex-col gap-4 min-h-0">
        {hasQuestions && currentQuestion ? (
          <>
            {/* Progress bar */}
            <div className="flex items-center justify-between bg-card/50 p-4 rounded-lg border border-border backdrop-blur-sm shrink-0">
              <div className="flex items-center gap-3">
                <Badge className="bg-primary text-primary-foreground">
                  Q {currentQuestionIndex + 1}/{questions.length}
                </Badge>
                <span className="text-sm font-medium text-muted-foreground capitalize">
                  {currentQuestion.category}
                </span>
                <Badge variant="outline">{currentQuestion.difficulty}</Badge>
              </div>
              <div
                className={`font-mono text-lg font-bold flex items-center gap-2 ${
                  timeRemaining < 30 ? "text-destructive animate-pulse" : "text-primary"
                }`}
              >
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
                {/* AI Evaluation overlay */}
                {evalResult ? (
                  <div className="absolute inset-0 z-10 bg-card/95 backdrop-blur-sm p-6 overflow-y-auto animate-in fade-in zoom-in duration-300">
                    <div className="flex items-center gap-3 mb-6">
                      <BrainCircuit className="w-8 h-8 text-primary" />
                      <div>
                        <h3 className="text-xl font-bold">AI Evaluation</h3>
                        <p className="text-sm text-muted-foreground">Real-time analysis complete.</p>
                      </div>
                      <div className="ml-auto text-3xl font-bold text-primary">
                        {evalResult.score}/100
                      </div>
                    </div>

                    {/* Sub-scores */}
                    <div className="grid grid-cols-3 gap-3 mb-6">
                      {[
                        { label: "Relevance", value: evalResult.relevanceScore },
                        { label: "Completeness", value: evalResult.completenessScore },
                        { label: "Clarity", value: evalResult.clarityScore },
                      ].map(({ label, value }) => (
                        <div key={label} className="bg-accent/20 p-3 rounded-lg text-center">
                          <div className="text-xl font-bold text-primary">{value}</div>
                          <div className="text-xs text-muted-foreground">{label}</div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-4">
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
                  <div className="flex-1 p-6 flex flex-col gap-2">
                    <Textarea
                      placeholder={
                        isListening
                          ? "Listening... speak now"
                          : "Type the candidate's response here, or click the mic to record voice..."
                      }
                      className="flex-1 resize-none bg-background/50 border-primary/20 focus-visible:ring-primary/50 text-base leading-relaxed"
                      value={answerText + (interimText ? ` ${interimText}` : "")}
                      onChange={(e) => {
                        const newVal = e.target.value;
                        if (!interimText) {
                          setAnswerText(newVal);
                        } else {
                          setAnswerText(newVal.replace(interimText, "").trimEnd());
                        }
                      }}
                    />
                    {isListening && (
                      <div className="flex items-center gap-2 text-xs text-primary">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                        </span>
                        Voice recording active — speak clearly
                      </div>
                    )}
                  </div>
                )}
              </CardContent>

              {/* Bottom action bar */}
              <div className="shrink-0 p-4 border-t border-border bg-card flex justify-between items-center z-20">
                {!evalResult ? (
                  <>
                    <div className="flex items-center gap-2">
                      {/* Voice toggle button */}
                      <Button
                        variant={isListening ? "default" : "outline"}
                        size="sm"
                        onClick={isListening ? stopListening : startListening}
                        className={isListening ? "shadow-[0_0_10px_rgba(0,255,255,0.4)]" : ""}
                      >
                        {isListening ? (
                          <><MicOff className="w-4 h-4 mr-1" /> Stop Voice</>
                        ) : (
                          <><Mic className="w-4 h-4 mr-1" /> Record Voice</>
                        )}
                      </Button>
                      {!isListening && (
                        <span className="text-xs text-muted-foreground hidden sm:block">
                          or type your answer above
                        </span>
                      )}
                    </div>

                    <Button
                      onClick={handleSubmitAnswer}
                      disabled={submitAnswer.isPending || (!answerText.trim() && !interimText.trim())}
                      className="shadow-[0_0_10px_rgba(0,255,255,0.2)]"
                    >
                      {submitAnswer.isPending ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Evaluating...</>
                      ) : (
                        <><Send className="w-4 h-4 mr-2" /> Submit Answer</>
                      )}
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="text-sm font-medium text-primary flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" /> Evaluation Saved
                    </div>
                    <Button onClick={handleNextQuestion} disabled={completeInterview.isPending}>
                      {completeInterview.isPending ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        currentQuestionIndex < questions.length - 1
                          ? "Next Question"
                          : "Complete Interview"
                      )}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </>
                )}
              </div>
            </Card>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-card/30 border border-border border-dashed rounded-xl">
            <div className="text-center text-muted-foreground space-y-2">
              <BrainCircuit className="w-10 h-10 mx-auto opacity-40" />
              <p>Click "Initialize Questions" to begin the interview.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
