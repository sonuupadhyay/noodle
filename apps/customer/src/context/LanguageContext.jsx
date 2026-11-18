import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';
import { HI_DICTIONARY, HI_DICTIONARY_NORMALIZED } from '../i18n/hiDictionary';

const LanguageContext = createContext(null);

const STORAGE_LANG_KEY = 'pjm_language';
const SESSION_POPUP_KEY = 'pjm_lang_popup_shown';
const DYNAMIC_CACHE_KEY = 'pjm_hi_dynamic_cache_v1';

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'SVG', 'PATH', 'TEXTAREA']);
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'];

// Persistent WeakMaps so React DOM reconciliation is never disrupted
const originalTextMap = new WeakMap();
const appliedTextMap = new WeakMap();
const originalAttrMap = new WeakMap();
const appliedAttrMap = new WeakMap();

function loadDynamicCache() {
  try {
    const raw = localStorage.getItem(DYNAMIC_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function saveDynamicCache(cacheObj) {
  try {
    const keys = Object.keys(cacheObj);
    // Keep cache bounded at 1500 entries
    if (keys.length > 1500) {
      const trimmed = {};
      keys.slice(keys.length - 1200).forEach((k) => {
        trimmed[k] = cacheObj[k];
      });
      localStorage.setItem(DYNAMIC_CACHE_KEY, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(DYNAMIC_CACHE_KEY, JSON.stringify(cacheObj));
  } catch {
    // ignore quota errors
  }
}

function normalizeKey(str) {
  return str.trim().replace(/\s+/g, ' ');
}

function shouldSkipText(core) {
  if (!core || core.length < 2) return true;
  if (!/[A-Za-z]/.test(core)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(core)) return true;
  if (/^https?:\/\//i.test(core)) return true;
  if (/^PJM-[A-Z0-9-]+$/i.test(core)) return true;
  if (/^[A-Z0-9#/_-]{1,6}$/.test(core) && !HI_DICTIONARY[core]) return true;
  return false;
}

function isInsideNoTranslate(node) {
  let el = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  while (el) {
    if (el.nodeType === Node.ELEMENT_NODE) {
      if (SKIP_TAGS.has(el.tagName)) return true;
      if (el.getAttribute && el.getAttribute('data-no-translate') === 'true') return true;
    }
    el = el.parentElement;
  }
  return false;
}

function splitWhitespace(str) {
  const match = str.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!match) return { leading: '', core: str, trailing: '' };
  return { leading: match[1], core: match[2], trailing: match[3] };
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      return saved === 'hi' || saved === 'en' ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const [showLanguageModal, setShowLanguageModal] = useState(() => {
    try {
      return !sessionStorage.getItem(SESSION_POPUP_KEY);
    } catch {
      return true;
    }
  });

  const [isTranslating, setIsTranslating] = useState(false);

  const dynamicCacheRef = useRef(loadDynamicCache());
  const pendingQueueRef = useRef(new Map()); // coreText -> Set<() => void>
  const flushTimerRef = useRef(null);
  const inFlightSetRef = useRef(new Set());
  const currentLangRef = useRef(language);
  const runIdRef = useRef(0);
  const observerRef = useRef(null);
  const isMutatingSelfRef = useRef(false);

  currentLangRef.current = language;

  const lookupLocalHindi = useCallback((core) => {
    const normalized = normalizeKey(core);
    if (HI_DICTIONARY[normalized]) return HI_DICTIONARY[normalized];
    const lower = normalized.toLowerCase();
    if (HI_DICTIONARY_NORMALIZED.has(lower)) return HI_DICTIONARY_NORMALIZED.get(lower);
    if (dynamicCacheRef.current[normalized]) return dynamicCacheRef.current[normalized];
    return null;
  }, []);

  const flushPendingTranslations = useCallback(async () => {
    flushTimerRef.current = null;
    if (currentLangRef.current !== 'hi') {
      pendingQueueRef.current.clear();
      return;
    }

    const entries = Array.from(pendingQueueRef.current.entries()).filter(
      ([text]) => !inFlightSetRef.current.has(text) && !lookupLocalHindi(text)
    );
    if (entries.length === 0) return;

    const batchTexts = entries.slice(0, 60).map(([text]) => text);
    const callbacksByText = new Map();

    for (const text of batchTexts) {
      inFlightSetRef.current.add(text);
      callbacksByText.set(text, pendingQueueRef.current.get(text) || new Set());
      pendingQueueRef.current.delete(text);
    }

    const activeRunId = runIdRef.current;
    setIsTranslating(true);

    try {
      const res = await api.post('/translate', {
        texts: batchTexts,
        targetLang: 'hi'
      });

      const translations = res?.data?.translations || {};
      let cacheDirty = false;

      for (const [orig, translated] of Object.entries(translations)) {
        if (translated && typeof translated === 'string') {
          dynamicCacheRef.current[orig] = translated;
          cacheDirty = true;
        }
      }

      if (cacheDirty) {
        saveDynamicCache(dynamicCacheRef.current);
      }

      // Only apply to DOM if still in Hindi mode and same run
      if (activeRunId === runIdRef.current && currentLangRef.current === 'hi') {
        isMutatingSelfRef.current = true;
        try {
          for (const text of batchTexts) {
            const translated = dynamicCacheRef.current[text];
            if (!translated) continue;
            const cbs = callbacksByText.get(text);
            if (cbs) {
              cbs.forEach((applyFn) => applyFn(translated));
            }
          }
        } finally {
          isMutatingSelfRef.current = false;
        }
      }
    } catch {
      // Silently keep English fallback if offline or API unavailable
    } finally {
      batchTexts.forEach((text) => inFlightSetRef.current.delete(text));
      setIsTranslating(inFlightSetRef.current.size > 0);
      if (pendingQueueRef.current.size > 0 && currentLangRef.current === 'hi') {
        flushTimerRef.current = setTimeout(flushPendingTranslations, 80);
      }
    }
  }, [lookupLocalHindi]);

  const queueDynamicTranslation = useCallback(
    (normalizedCore, applyFn) => {
      if (!pendingQueueRef.current.has(normalizedCore)) {
        pendingQueueRef.current.set(normalizedCore, new Set());
      }
      pendingQueueRef.current.get(normalizedCore).add(applyFn);

      if (!flushTimerRef.current) {
        flushTimerRef.current = setTimeout(flushPendingTranslations, 50);
      }
    },
    [flushPendingTranslations]
  );

  const translateTextNodeToHindi = useCallback(
    (textNode) => {
      if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;
      if (isInsideNoTranslate(textNode)) return;

      const currentVal = textNode.nodeValue || '';
      const lastApplied = appliedTextMap.get(textNode);

      // If this text node currently matches what we applied, keep it as-is
      if (lastApplied !== undefined && currentVal === lastApplied) {
        return;
      }

      // Otherwise, React or initial render wrote a fresh source string
      originalTextMap.set(textNode, currentVal);

      const { leading, core, trailing } = splitWhitespace(currentVal);
      const normalized = normalizeKey(core);
      if (shouldSkipText(normalized)) {
        appliedTextMap.delete(textNode);
        return;
      }

      const instantHindi = lookupLocalHindi(normalized);
      if (instantHindi) {
        const nextVal = `${leading}${instantHindi}${trailing}`;
        appliedTextMap.set(textNode, nextVal);
        if (textNode.nodeValue !== nextVal) {
          textNode.nodeValue = nextVal;
        }
        return;
      }

      // Queue for real-time dynamic translation via /api/translate
      queueDynamicTranslation(normalized, (translated) => {
        if (!textNode.isConnected) return;
        // Ensure React hasn't changed the node since we queued it
        if (originalTextMap.get(textNode) !== currentVal) return;
        const nextVal = `${leading}${translated}${trailing}`;
        appliedTextMap.set(textNode, nextVal);
        if (textNode.nodeValue !== nextVal) {
          textNode.nodeValue = nextVal;
        }
      });
    },
    [lookupLocalHindi, queueDynamicTranslation]
  );

  const translateElementAttrsToHindi = useCallback(
    (el) => {
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
      if (isInsideNoTranslate(el)) return;

      for (const attr of TRANSLATABLE_ATTRS) {
        if (!el.hasAttribute(attr)) continue;
        const currentVal = el.getAttribute(attr) || '';
        let appliedForEl = appliedAttrMap.get(el);
        if (appliedForEl && appliedForEl.get(attr) === currentVal) continue;

        let origForEl = originalAttrMap.get(el);
        if (!origForEl) {
          origForEl = new Map();
          originalAttrMap.set(el, origForEl);
        }
        origForEl.set(attr, currentVal);

        const normalized = normalizeKey(currentVal);
        if (shouldSkipText(normalized)) continue;

        const instantHindi = lookupLocalHindi(normalized);
        if (instantHindi) {
          if (!appliedForEl) {
            appliedForEl = new Map();
            appliedAttrMap.set(el, appliedForEl);
          }
          appliedForEl.set(attr, instantHindi);
          el.setAttribute(attr, instantHindi);
        } else {
          queueDynamicTranslation(normalized, (translated) => {
            if (!el.isConnected) return;
            const origMap = originalAttrMap.get(el);
            if (!origMap || origMap.get(attr) !== currentVal) return;
            let appMap = appliedAttrMap.get(el);
            if (!appMap) {
              appMap = new Map();
              appliedAttrMap.set(el, appMap);
            }
            appMap.set(attr, translated);
            el.setAttribute(attr, translated);
          });
        }
      }
    },
    [lookupLocalHindi, queueDynamicTranslation]
  );

  const translateSubtreeToHindi = useCallback(
    (rootNode) => {
      if (!rootNode) return;
      isMutatingSelfRef.current = true;
      try {
        if (rootNode.nodeType === Node.TEXT_NODE) {
          translateTextNodeToHindi(rootNode);
          return;
        }
        if (rootNode.nodeType !== Node.ELEMENT_NODE && rootNode.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) {
          return;
        }

        if (rootNode.nodeType === Node.ELEMENT_NODE) {
          if (isInsideNoTranslate(rootNode)) return;
          translateElementAttrsToHindi(rootNode);
        }

        const walker = document.createTreeWalker(
          rootNode,
          NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
        );

        let current = walker.nextNode();
        while (current) {
          if (current.nodeType === Node.TEXT_NODE) {
            translateTextNodeToHindi(current);
          } else if (current.nodeType === Node.ELEMENT_NODE) {
            translateElementAttrsToHindi(current);
          }
          current = walker.nextNode();
        }
      } finally {
        isMutatingSelfRef.current = false;
      }
    },
    [translateTextNodeToHindi, translateElementAttrsToHindi]
  );

  const restoreSubtreeToEnglish = useCallback((rootNode) => {
    if (!rootNode) return;
    isMutatingSelfRef.current = true;
    try {
      const walker = document.createTreeWalker(
        rootNode,
        NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
      );

      let current = walker.nextNode();
      while (current) {
        if (current.nodeType === Node.TEXT_NODE) {
          const orig = originalTextMap.get(current);
          const applied = appliedTextMap.get(current);
          if (orig !== undefined && applied !== undefined && current.nodeValue === applied) {
            current.nodeValue = orig;
          }
          appliedTextMap.delete(current);
        } else if (current.nodeType === Node.ELEMENT_NODE) {
          const origAttrs = originalAttrMap.get(current);
          const appAttrs = appliedAttrMap.get(current);
          if (origAttrs && appAttrs) {
            for (const [attr, origVal] of origAttrs.entries()) {
              if (appAttrs.get(attr) === current.getAttribute(attr)) {
                current.setAttribute(attr, origVal);
              }
            }
          }
          appliedAttrMap.delete(current);
        }
        current = walker.nextNode();
      }
    } finally {
      isMutatingSelfRef.current = false;
    }
  }, []);

  // Main real-time translation effect
  useEffect(() => {
    runIdRef.current += 1;
    document.documentElement.lang = language;

    try {
      localStorage.setItem(STORAGE_LANG_KEY, language);
    } catch {
      // ignore
    }

    const rootEl = document.getElementById('root') || document.body;

    // Disconnect previous observer
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }

    if (flushTimerRef.current) {
      clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    pendingQueueRef.current.clear();

    if (language === 'en') {
      setIsTranslating(false);
      restoreSubtreeToEnglish(rootEl);
      return;
    }

    // Switch to Hindi immediately across the entire live DOM
    translateSubtreeToHindi(rootEl);

    // Observe all live React DOM updates (route changes, API data, modals, state changes)
    const observer = new MutationObserver((mutations) => {
      if (isMutatingSelfRef.current || currentLangRef.current !== 'hi') return;

      for (const mutation of mutations) {
        if (mutation.type === 'characterData') {
          translateSubtreeToHindi(mutation.target);
        } else if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            translateSubtreeToHindi(node);
          });
        } else if (mutation.type === 'attributes') {
          isMutatingSelfRef.current = true;
          try {
            translateElementAttrsToHindi(mutation.target);
          } finally {
            isMutatingSelfRef.current = false;
          }
        }
      }
    });

    observer.observe(rootEl, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: TRANSLATABLE_ATTRS
    });

    observerRef.current = observer;

    return () => {
      observer.disconnect();
      observerRef.current = null;
    };
  }, [language, translateSubtreeToHindi, restoreSubtreeToEnglish, translateElementAttrsToHindi]);

  const setLanguage = useCallback((lang) => {
    if (lang === 'en' || lang === 'hi') {
      setLanguageState(lang);
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'hi' : 'en'));
  }, []);

  const openLanguageModal = useCallback(() => {
    setShowLanguageModal(true);
  }, []);

  const closeLanguageModal = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_POPUP_KEY, '1');
    } catch {
      // ignore
    }
    setShowLanguageModal(false);
  }, []);

  const selectLanguageFromModal = useCallback(
    (lang) => {
      setLanguage(lang);
      closeLanguageModal();
    },
    [setLanguage, closeLanguageModal]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        isTranslating,
        showLanguageModal,
        openLanguageModal,
        closeLanguageModal,
        selectLanguageFromModal
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
