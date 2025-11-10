import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import Gemini from "./api/Gemini";
 
function useDebouncedCallback(callback, delay = 600) {
  const timeoutRef = useRef(null);
 
  const debounced = (...args) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      callback(...args);
    }, delay);
  };
 
  const cancel = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  };
 
  return useMemo(() => ({ run: debounced, cancel }), [delay, callback]);
}
 
function App() {
  const [input, setInput] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const geminiRef = useRef(null);
 
  useEffect(() => {
    geminiRef.current = new Gemini();
  }, []);
 
  const fetchCompletion = async (text) => {
    if (!text || !geminiRef.current) return;
    setLoading(true);
    setError("");
    try {
      const prompt = `Complete this sentence briefly (max ~15 words), continue from where it stopped. Do NOT repeat the given part, only write the continuation without quotes.\n\nGiven: "${text}"\nContinuation:`;
      const out = await geminiRef.current.generateContent({ message: prompt });
      const clean = (out || "")
        .replace(/^["'\s]+|["'\s]+$/g, "")
        .replace(/^Continuation:\s*/i, "")
        .replace(/^Given:.*\n?/i, "");
      let cont = clean;
      if (clean.toLowerCase().startsWith(text.toLowerCase())) {
        cont = clean.slice(text.length);
      }
      const match = cont.match(/(.+?[.!?])(?:\s|$)/);
      const finalCont = (match ? match[1] : cont).trim();
      setSuggestion(finalCont);
    } catch (e) {
      console.error(e);
      setError("Couldn't get a suggestion. Check your API key or try again.");
      setSuggestion("");
    } finally {
      setLoading(false);
    }
  };
 
  const debounced = useDebouncedCallback(fetchCompletion, 700);
 
  const onChange = (e) => {
    const val = e.target.value;
    setInput(val);
    setSuggestion("");
    debounced.run(val);
  };
 
  const acceptSuggestion = () => {
    if (!suggestion) return;
    setInput((prev) => (prev.endsWith(" ") ? prev + suggestion : prev + suggestion));
    setSuggestion("");
  };
 
  const onKeyDown = (e) => {
    if ((e.key === "Tab" || (e.key === "ArrowRight" && e.ctrlKey)) && suggestion) {
      e.preventDefault();
      acceptSuggestion();
    }
  };
 
  return (
    <div className="page">
      <h1>AI Fill the Blanks</h1>
      <p className="hint">
        Pause typing to see a smart completion. Press <kbd>Tab</kbd> (or <kbd>Ctrl</kbd> + <kbd>→</kbd>) to accept.
      </p>
 
      <div className="ghost-wrapper">
        <div className="ghost-suggestion" aria-hidden>
          <span className="ghost-typed">{input}</span>
          <span className={`ghost-rest ${suggestion ? "" : "ghost-hidden"}`}>{suggestion || ""}</span>
        </div>
 
        <textarea
          className="ghost-input"
          placeholder="Start a sentence…"
          value={input}
          onChange={onChange}
          onKeyDown={onKeyDown}
          rows={5}
          spellCheck={true}
        />
      </div>
 
      <div className="toolbar">
        <button className="btn" onClick={acceptSuggestion} disabled={!suggestion}>
          Accept suggestion
        </button>
        {loading && <span className="status">Thinking…</span>}
        {error && <span className="error">{error}</span>}
      </div>
    </div>
  );
}
 
export default App;