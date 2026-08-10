import { useState, useEffect, useRef, useId } from 'react';
import './AutocompleteInput.css';

// Highlights the matched portion of a suggestion so fuzzy hits are readable.
function Highlight({ text, query }) {
  const at = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (at === -1) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

// Generic search-with-suggestions input, used for both herb and drug pickers.
export default function AutocompleteInput({ label, placeholder, onSearch, onSelect, selected, idKey, nameKey, icon, language = 'en' }) {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const timeoutRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();

  useEffect(() => {
    if (!term.trim()) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(async () => {
      try {
        const items = await onSearch(term);
        setResults(items);
        setCursor(-1);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timeoutRef.current);
  }, [term]);

  // Keep the keyboard-highlighted option scrolled into view.
  useEffect(() => {
    if (cursor < 0 || !listRef.current) return;
    listRef.current.children[cursor]?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  function handleSelect(item) {
    onSelect(item);
    setTerm('');
    setResults([]);
    setOpen(false);
    setCursor(-1);
  }

  function handleKeyDown(e) {
    if (!open || results.length === 0) {
      if (e.key === 'ArrowDown' && results.length > 0) setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => (c + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => (c <= 0 ? results.length - 1 : c - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSelect(results[cursor >= 0 ? cursor : 0]);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setCursor(-1);
    }
  }

  function getSecondaryText(item) {
    if (item.local_name && item.local_name !== item[nameKey]) return item.local_name;
    if (item.generic_name && item.generic_name !== item[nameKey]) return item.generic_name;
    return item[idKey];
  }

  const showEmpty = open && !loading && term.trim().length > 0 && results.length === 0;

  return (
    <div className="ac">
      <span className="ac__label">{label}</span>

      {selected ? (
        <div className="ac__selected">
          <span className="ac__selected-icon" aria-hidden="true">{icon}</span>
          <span className="ac__selected-text">
            <strong>{selected[nameKey]}</strong>
            <small>{getSecondaryText(selected)}</small>
          </span>
          <button
            type="button"
            className="ac__clear"
            onClick={() => onSelect(null)}
            aria-label={language === 'tw' ? `Popa ${label}` : `Clear ${label}`}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      ) : (
        <div className={`ac__field${open && results.length > 0 ? ' is-open' : ''}`}>
          <span className="ac__field-icon" aria-hidden="true">{icon}</span>
          <input
            type="text"
            value={term}
            placeholder={placeholder}
            role="combobox"
            aria-expanded={open && results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-label={label}
            autoComplete="off"
            onChange={(e) => setTerm(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => results.length > 0 && setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
          />
          {loading && <span className="ac__spinner" aria-hidden="true" />}

          {open && results.length > 0 && (
            <ul className="ac__list" id={listId} role="listbox" ref={listRef}>
              {results.map((item, i) => (
                <li
                  key={item[idKey]}
                  role="option"
                  aria-selected={i === cursor}
                  className={i === cursor ? 'is-cursor' : ''}
                  style={{ '--i': i }}
                >
                  <button type="button" onMouseDown={() => handleSelect(item)} onMouseEnter={() => setCursor(i)}>
                    <span className="ac__primary">
                      <Highlight text={item[nameKey]} query={term} />
                    </span>
                    <span className="ac__secondary">{getSecondaryText(item)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {showEmpty && (
            <div className="ac__empty">
              {language === 'tw' ? <>Biara nni hɔ ma &ldquo;{term}&rdquo;</> : <>No match for &ldquo;{term}&rdquo;</>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
