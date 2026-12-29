import { useEffect, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Reads the text out with the browser's own voice. */
const ReadAloudButton = ({ text }: { text: string }) => {
  const [speaking, setSpeaking] = useState(false);
  const supported = "speechSynthesis" in window;

  useEffect(() => () => {
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  if (!supported) return null;

  const toggle = () => {
    window.speechSynthesis.cancel();
    if (speaking) return setSpeaking(false);
    // One sentence at a time: some browsers cut off a long passage.
    const sentences = text.match(/[^.!?]+[.!?]*/g) ?? [text];
    sentences.forEach((sentence, i) => {
      const speech = new SpeechSynthesisUtterance(sentence.trim());
      speech.lang = "en-US";
      speech.rate = 0.95;
      if (i === sentences.length - 1) speech.onend = () => setSpeaking(false);
      window.speechSynthesis.speak(speech);
    });
    setSpeaking(true);
  };

  return (
    <Button variant="outline" size="sm" onClick={toggle} className="ml-auto border-border/50 text-foreground">
      {speaking ? <Square className="mr-2 h-3 w-3" /> : <Volume2 className="mr-2 h-4 w-4" />}
      {speaking ? "Stop" : "Listen"}
    </Button>
  );
};

export default ReadAloudButton;
