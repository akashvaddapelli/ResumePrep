import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Mic, MicOff, Pause, RotateCcw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { invoke } from "@/lib/api";
import toast from "react-hot-toast";

export interface VoiceRecorderHandle {
  /** Ends the recording and returns what was said, as text and as audio. */
  finish: () => Promise<{ text: string; audio: string }>;
}

interface VoiceRecorderProps {
  onHasRecording: (has: boolean) => void;
  disabled?: boolean;
}

// Keeps a recording small enough to send to the server and to store.
const MAX_SECONDS = 600;
const BITS_PER_SECOND = 32000;

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

const VoiceRecorder = forwardRef<VoiceRecorderHandle, VoiceRecorderProps>(({ onHasRecording, disabled }, ref) => {
  // "stopped" means the recording has ended but still needs to be turned into text.
  const [status, setStatus] = useState<"idle" | "recording" | "paused" | "stopped">("idle");
  const [seconds, setSeconds] = useState(0);
  const [preview, setPreview] = useState("");
  const [transcribing, setTranscribing] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const blobRef = useRef<Blob | null>(null);

  const currentBlob = () =>
    new Blob(chunksRef.current, { type: recorderRef.current?.mimeType || "audio/webm" });

  // Drops the recorder and its audio, and releases the microphone.
  const release = () => {
    const recorder = recorderRef.current;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      if (recorder.state !== "inactive") recorder.stop();
      recorder.stream.getTracks().forEach((t) => t.stop());
    }
    recorderRef.current = null;
    chunksRef.current = [];
    blobRef.current = null;
  };

  useEffect(() => release, []);

  // Frees the previous playback link when it is replaced.
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const pause = () => {
    const recorder = recorderRef.current;
    if (recorder?.state !== "recording") return;
    recorder.pause();
    recorder.requestData(); // hands over the audio so far, for playback
    setStatus("paused");
  };

  useEffect(() => {
    if (status !== "recording") return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    if (status === "recording" && seconds >= MAX_SECONDS) {
      pause();
      toast("That's the longest a recording can be. Submit it or press Retry.");
    }
  }, [seconds, status]);

  const start = async () => {
    release();
    onHasRecording(false);
    setStatus("idle");
    setSeconds(0);
    setPreview("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: BITS_PER_SECOND });
      recorderRef.current = recorder;
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
        if (recorder.state === "paused") setPreview(URL.createObjectURL(currentBlob()));
      };
      recorder.start();
      setStatus("recording");
      onHasRecording(true);
    } catch (err: any) {
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setPermissionDenied(true);
      } else {
        toast.error("Could not access microphone");
      }
    }
  };

  const resume = () => {
    if (recorderRef.current?.state !== "paused" || seconds >= MAX_SECONDS) return;
    setPreview("");
    recorderRef.current.resume();
    setStatus("recording");
  };

  const stop = () =>
    new Promise<Blob | null>((resolve) => {
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === "inactive") return resolve(blobRef.current);
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((t) => t.stop());
        blobRef.current = currentBlob();
        setPreview(URL.createObjectURL(blobRef.current));
        setStatus("stopped");
        resolve(blobRef.current);
      };
      recorder.stop();
    });

  useImperativeHandle(ref, () => ({
    finish: async () => {
      const blob = await stop();
      if (!blob?.size) throw new Error("Nothing was recorded. Press Retry.");
      setTranscribing(true);
      try {
        const audio = await toDataUrl(blob);
        const { data, error } = await invoke("transcribe-audio", {
          body: { audio: audio.slice(audio.indexOf(",") + 1), mimeType: blob.type },
        });
        if (error) throw error;
        if (!data.text) throw new Error("No speech was heard. Press Retry.");
        return { text: data.text as string, audio };
      } finally {
        setTranscribing(false);
      }
    },
  }));

  if (permissionDenied) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6 text-center">
        <MicOff className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
        <p className="text-sm text-muted-foreground">
          Microphone access needed for voice practice. You can still use text mode.
        </p>
      </motion.div>
    );
  }

  const time = `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, "0")}`;
  const sideButton = "border-border/50 text-muted-foreground hover:text-foreground";

  return (
    <div className="flex flex-col items-center gap-4">
      {status === "idle" && (
        <>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={start}
            disabled={disabled}
            aria-label="Start recording"
            className="h-20 w-20 rounded-full flex items-center justify-center bg-primary/20 border-2 border-primary"
            style={{ boxShadow: "0 0 30px hsl(var(--primary) / 0.4)" }}
          >
            <Mic className="h-8 w-8 text-primary" />
          </motion.button>
          <p className="text-xs text-muted-foreground">Tap the mic to start recording your answer</p>
        </>
      )}

      {status !== "idle" && (
        <>
          <div className="flex items-center gap-4">
            {status === "recording" && (
              <Button variant="outline" size="sm" onClick={pause} className={sideButton}>
                <Pause className="mr-2 h-4 w-4" /> Pause
              </Button>
            )}
            {status === "paused" && (
              <Button variant="outline" size="sm" onClick={resume} disabled={disabled || seconds >= MAX_SECONDS} className={sideButton}>
                <Mic className="mr-2 h-4 w-4" /> Record
              </Button>
            )}

            <span className={`min-w-14 text-center font-mono text-lg ${status === "recording" ? "text-destructive animate-pulse" : "text-foreground"}`}>
              {time}
            </span>

            <Button variant="outline" size="sm" onClick={start} disabled={disabled} className={sideButton}>
              <RotateCcw className="mr-2 h-4 w-4" /> Retry
            </Button>
          </div>

          {preview && <audio controls src={preview} className="w-full" />}

          {transcribing ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Transcribing...
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {status === "recording" && "Recording. Press Submit Answer when you have finished."}
              {status === "paused" && "Paused. Press Record to continue, or Submit Answer."}
              {status === "stopped" && "Recording finished. Press Submit Answer, or Retry."}
            </p>
          )}
        </>
      )}
    </div>
  );
});

VoiceRecorder.displayName = "VoiceRecorder";

export default VoiceRecorder;
