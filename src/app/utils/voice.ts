// Voice typing utilities for uneducated people

export interface VoiceRecognition {
  start: () => void;
  stop: () => void;
  isSupported: boolean;
  isListening: boolean;
}

// Check if Speech Recognition is supported
export const isSpeechRecognitionSupported = (): boolean => {
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
};

// Create voice recognition instance
export const createVoiceRecognition = (
  onResult: (transcript: string) => void,
  onError?: (error: string) => void,
  language: string = 'ta-IN' // Tamil by default
): VoiceRecognition => {
  if (!isSpeechRecognitionSupported()) {
    return {
      start: () => {},
      stop: () => {},
      isSupported: false,
      isListening: false
    };
  }

  const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
  const recognition = new SpeechRecognition();

  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = language;
  recognition.maxAlternatives = 1;

  let isListening = false;

  recognition.onresult = (event: any) => {
    const transcript = event.results[0][0].transcript;
    onResult(transcript);
  };

  recognition.onerror = (event: any) => {
    isListening = false;
    if (onError) {
      onError(event.error);
    }
  };

  recognition.onend = () => {
    isListening = false;
  };

  return {
    start: () => {
      if (!isListening) {
        recognition.start();
        isListening = true;
      }
    },
    stop: () => {
      if (isListening) {
        recognition.stop();
        isListening = false;
      }
    },
    isSupported: true,
    isListening
  };
};

// Available languages
export const availableLanguages = [
  { code: 'ta-IN', name: 'Tamil', native: 'தமிழ்' },
  { code: 'en-IN', name: 'English', native: 'English' },
  { code: 'hi-IN', name: 'Hindi', native: 'हिन्दी' },
  { code: 'te-IN', name: 'Telugu', native: 'తెలుగు' },
  { code: 'ml-IN', name: 'Malayalam', native: 'മലയാളം' },
  { code: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ' }
];
