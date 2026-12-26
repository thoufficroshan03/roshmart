import { useState, useRef, useEffect } from 'react';
import { Search, Mic, MicOff, X } from 'lucide-react';

export default function VoiceSearchBar({
  value,
  onChange,
  placeholder = 'Search…',
  ariaLabel = 'Search',
  language = 'en',
  onNotify,
  className = 'nav-search',
}) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore abort errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    setListening(false);
  };

  const toggleVoice = () => {
    if (listening) {
      stopListening();
      return;
    }

    const SpeechRecognition =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;

    if (!SpeechRecognition) {
      onNotify?.('Voice search is not supported in this browser. Try Chrome or Edge.', true);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language === 'ta' ? 'ta-IN' : 'en-IN';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onstart = () => {
        setListening(true);
        onNotify?.(language === 'ta' ? 'Pesunga… kekkiren' : 'Listening… speak now');
      };

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i += 1) {
          transcript += event.results[i][0].transcript;
        }
        const cleaned = transcript.trim().replace(/[.!?]+$/, '');
        if (cleaned) {
          onChange(cleaned);
        }
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          onNotify?.('Microphone permission denied. Please allow mic access.', true);
        } else if (event.error === 'no-speech') {
          onNotify?.('No voice detected. Please try again.', true);
        } else if (event.error !== 'aborted') {
          onNotify?.('Could not recognize speech. Please try again.', true);
        }
      };

      recognition.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      onNotify?.('Could not start voice search. Please try again.', true);
    }
  };

  return (
    <div className={`${className} ${listening ? 'is-listening' : ''}`}>
      <Search size={17} className="vsb-search-icon" aria-hidden="true" />
      <input
        type="search"
        enterKeyHint="search"
        aria-label={ariaLabel}
        placeholder={listening ? (language === 'ta' ? 'Pesunga… listening' : 'Listening… speak now') : placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          className="vsb-clear-btn"
          aria-label="Clear search"
          onClick={() => onChange('')}
        >
          <X size={15} />
        </button>
      )}
      <button
        type="button"
        className={`vsb-mic-btn ${listening ? 'active' : ''}`}
        aria-label={listening ? 'Stop voice search' : 'Voice search'}
        aria-pressed={listening}
        title={listening ? 'Stop listening' : 'Voice search'}
        onClick={toggleVoice}
      >
        {listening ? <MicOff size={16} /> : <Mic size={16} />}
      </button>
    </div>
  );
}
