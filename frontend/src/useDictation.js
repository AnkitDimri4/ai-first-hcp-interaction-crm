import { useRef, useState } from "react";

const ERRORS = {
  "not-allowed": "The microphone is blocked. Allow it in the browser's settings for this site.",
  "service-not-allowed": "Speech recognition is not allowed. Allow it for this browser in your device's settings.",
  "no-speech": "I didn't hear anything. Try again a little louder.",
  network: "Dictation needs an internet connection.",
};

// Speech to text by the browser. `onText` gets everything that was understood so far
export default function useDictation(onText) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState("");
  const recognition = useRef(null);

  const toggle = () => {
    if (isListening) {
      recognition.current.stop();
      return;
    }

    const session = new Recognition();
    session.lang = "en-IN";
    session.interimResults = true; // show the words while the user is speaking
    session.onresult = (event) => onText(Array.from(event.results, (result) => result[0].transcript).join(" "));
    session.onerror = (event) => {
      setError(ERRORS[event.error] || "Dictation stopped. Please try again.");
      setIsListening(false); // Safari doesn't always send "end" after an error
    };
    session.onend = () => setIsListening(false);

    recognition.current = session;
    setError("");
    setIsListening(true);
    session.start();
  };

  return { isSupported: Boolean(Recognition), isListening, error, toggle };
}
