import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

// Speaking instead of typing, with the browser's own speech recognition. Each
// finished phrase is handed over as text.
export default function useDictation(onText) {
  const [listening, setListening] = useState(false);
  const recogniser = useRef(null);
  const handler = useRef(onText);
  handler.current = onText;

  useEffect(() => () => recogniser.current?.abort(), []);

  const toggle = () => {
    if (listening) {
      recogniser.current?.stop();
      return;
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      toast("This browser can't take dictation. Try Chrome, Edge or Safari.");
      return;
    }
    const session = new Recognition();
    session.lang = navigator.language || "en-US";
    session.continuous = true;
    session.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) handler.current(event.results[index][0].transcript.trim());
      }
    };
    session.onerror = ({ error }) => {
      if (error === "not-allowed" || error === "service-not-allowed") toast.error("Allow the microphone to dictate.");
      else if (error !== "aborted" && error !== "no-speech") toast.error("Dictation stopped. Try again.");
    };
    session.onend = () => setListening(false);
    recogniser.current = session;
    session.start();
    setListening(true);
  };

  return { listening, toggle };
}
