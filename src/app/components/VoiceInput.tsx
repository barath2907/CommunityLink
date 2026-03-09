import { useState, useEffect } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "./ui/button";
import { createVoiceRecognition, isSpeechRecognitionSupported } from "../utils/voice";
import { toast } from "sonner";

interface VoiceInputProps {
  onTranscript: (text: string) => void;
  language?: string;
  className?: string;
}

export default function VoiceInput({ onTranscript, language = "ta-IN", className = "" }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported] = useState(isSpeechRecognitionSupported());
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    if (isSupported) {
      const voiceRecognition = createVoiceRecognition(
        (transcript) => {
          onTranscript(transcript);
          setIsListening(false);
          toast.success("Voice recorded successfully");
        },
        (error) => {
          setIsListening(false);
          toast.error(`Voice error: ${error}`);
        },
        language
      );
      setRecognition(voiceRecognition);
    }
  }, [isSupported, language, onTranscript]);

  const toggleListening = () => {
    if (!recognition) return;

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      recognition.start();
      setIsListening(true);
      toast.info("Listening... Speak now");
    }
  };

  if (!isSupported) {
    return null;
  }

  return (
    <Button
      type="button"
      variant={isListening ? "destructive" : "outline"}
      size="icon"
      onClick={toggleListening}
      className={className}
      title={isListening ? "Stop listening" : "Start voice input"}
    >
      {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
    </Button>
  );
}
