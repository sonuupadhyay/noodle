import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';
import { HI_DICTIONARY, HI_DICTIONARY_NORMALIZED } from '../i18n/hiDictionary';

const LanguageContext = createContext(null);

const STORAGE_LANG_KEY = 'pjm_language';
const SESSION_POPUP_KEY = 'pjm_lang_popup_shown';
const LEGACY_CACHE_KEY = 'pjm_hi_dynamic_cache_v1';
const DYNAMIC_CACHE_KEY = 'pjm_hi_dynamic_cache_v2';

const SKIP_TEXT_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'SVG', 'PATH', 'TEXTAREA', 'INPUT']);
const SKIP_ATTR_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'SVG', 'PATH']);
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'label'];
const TECHNICAL_ABBREVS = new Set(['KM', 'KG', 'GM', 'GMS', 'ML', 'AM', 'PM', 'IST', 'ID', 'URL', 'API', 'GPS', 'IFSC', 'GSTIN', 'FSSAI', 'EN', 'CSV', 'PDF', 'HTML', 'JSON']);
const DEVANAGARI_RE = /[\u0900-\u097F]/;

// Persistent WeakMaps so React DOM reconciliation is never disrupted
const originalTextMap = new WeakMap();
const appliedTextMap = new WeakMap();
const originalAttrMap = new WeakMap();
const appliedAttrMap = new WeakMap();
const originalInputValueMap = new WeakMap();
const appliedInputValueMap = new WeakMap();

function isValidTranslatedHindi(orig, translated) {
  if (!translated || typeof translated !== 'string') return false;
  const cleanOrig = normalizeKey(orig);
  const cleanTrans = normalizeKey(translated);
  if (!cleanTrans || cleanTrans === cleanOrig) return false;
  if (/[A-Za-z]/.test(cleanOrig)) {
    return DEVANAGARI_RE.test(cleanTrans);
  }
  return true;
}

function loadDynamicCache() {
  try {
    const clean = {};
    const rawV2 = localStorage.getItem(DYNAMIC_CACHE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (isValidTranslatedHindi(k, v)) {
            clean[k] = v;
          }
        }
      }
      return clean;
    }

    // One-time sanitized migration from v1 cache (drops poisoned English->English entries)
    const rawV1 = localStorage.getItem(LEGACY_CACHE_KEY);
    if (rawV1) {
      const parsed = JSON.parse(rawV1);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (isValidTranslatedHindi(k, v)) {
            clean[k] = v;
          }
        }
      }
      localStorage.setItem(DYNAMIC_CACHE_KEY, JSON.stringify(clean));
      localStorage.removeItem(LEGACY_CACHE_KEY);
      return clean;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function saveDynamicCache(cacheObj) {
  try {
    const keys = Object.keys(cacheObj);
    if (keys.length > 2000) {
      const trimmed = {};
      keys.slice(keys.length - 1500).forEach((k) => {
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
  if (!str) return '';
  return String(str).trim().replace(/\s+/g, ' ');
}

function hasNormalizedHindi(key) {
  if (!HI_DICTIONARY_NORMALIZED) return false;
  if (typeof HI_DICTIONARY_NORMALIZED.has === 'function') return HI_DICTIONARY_NORMALIZED.has(key);
  return Object.prototype.hasOwnProperty.call(HI_DICTIONARY_NORMALIZED, key);
}

function getNormalizedHindi(key) {
  if (!HI_DICTIONARY_NORMALIZED) return null;
  if (typeof HI_DICTIONARY_NORMALIZED.get === 'function') return HI_DICTIONARY_NORMALIZED.get(key) || null;
  return Object.prototype.hasOwnProperty.call(HI_DICTIONARY_NORMALIZED, key)
    ? HI_DICTIONARY_NORMALIZED[key]
    : null;
}

function shouldSkipText(core) {
  if (!core || core.length < 2) return true;
  if (!/[A-Za-z]/.test(core)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(core)) return true;
  if (/^https?:\/\//i.test(core)) return true;
  if (/^(PJM|NDL)-[A-Z0-9-]+$/i.test(core)) return true;
  if (/^#[A-Za-z0-9_-]+$/.test(core)) return true;

  const normalized = normalizeKey(core);
  if (HI_DICTIONARY[normalized] || hasNormalizedHindi(normalized.toLowerCase())) {
    return false;
  }

  if (TECHNICAL_ABBREVS.has(normalized.toUpperCase())) return true;
  return false;
}

function isInsideNoTranslate(node, isAttrCheck = false) {
  let el = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  while (el) {
    if (el.nodeType === Node.ELEMENT_NODE) {
      const skipSet = isAttrCheck ? SKIP_ATTR_TAGS : SKIP_TEXT_TAGS;
      if (skipSet.has(el.tagName)) return true;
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

function isTranslatableInput(el) {
  if (!el || el.tagName !== 'INPUT') return false;
  const type = (el.type || 'text').toLowerCase();
  if (['button', 'submit', 'reset'].includes(type)) return true;
  if (el.getAttribute('data-translate-value') === 'true') return true;
  return false;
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
  const pendingQueueRef = useRef(new Map()); // normalizedCore -> Set<(translated) => void>
  const flushTimerRef = useRef(null);
  const inFlightSetRef = useRef(new Set());
  const currentLangRef = useRef(language);
  const runIdRef = useRef(0);
  const observerRef = useRef(null);
  const isMutatingSelfRef = useRef(false);
  const originalTitleRef = useRef(typeof document !== 'undefined' ? document.title : '');

  currentLangRef.current = language;

  const lookupLocalHindi = useCallback((core) => {
    const normalized = normalizeKey(core);
    if (!normalized) return null;
    if (HI_DICTIONARY[normalized]) return HI_DICTIONARY[normalized];
    const lower = normalized.toLowerCase();
    const mapped = getNormalizedHindi(lower);
    if (mapped) return mapped;
    const cached = dynamicCacheRef.current[normalized];
    if (isValidTranslatedHindi(normalized, cached)) return cached;
    return null;
  }, []);

  const scheduleFlush = useCallback((fn, delay = 40) => {
    if (flushTimerRef.current) {
      clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    flushTimerRef.current = setTimeout(fn, delay);
  }, []);

  const flushPendingTranslations = useCallback(async () => {
    flushTimerRef.current = null;
    if (currentLangRef.current !== 'hi') {
      pendingQueueRef.current.clear();
      return;
    }

    // 1. First resolve any queued callbacks whose text is already available locally/cached
    isMutatingSelfRef.current = true;
    try {
      for (const [text, cbs] of Array.from(pendingQueueRef.current.entries())) {
        const instant = lookupLocalHindi(text);
        if (instant) {
          pendingQueueRef.current.delete(text);
          cbs.forEach((applyFn) => applyFn(instant));
        }
      }
    } finally {
      isMutatingSelfRef.current = false;
    }

    // 2. Gather remaining uncached & non-in-flight entries
    const entries = Array.from(pendingQueueRef.current.entries()).filter(
      ([text]) => !inFlightSetRef.current.has(text) && !lookupLocalHindi(text)
    );
    if (entries.length === 0) return;

    const batchTexts = entries.slice(0, 45).map(([text]) => text);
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

      const translations = res?.data?.translations || res?.translations || {};
      let cacheDirty = false;

      for (const [orig, translated] of Object.entries(translations)) {
        if (isValidTranslatedHindi(orig, translated)) {
          dynamicCacheRef.current[orig] = translated;
          cacheDirty = true;
        }
      }

      if (cacheDirty) {
        saveDynamicCache(dynamicCacheRef.current);
      }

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
            const extraCbs = pendingQueueRef.current.get(text);
            if (extraCbs) {
              pendingQueueRef.current.delete(text);
              extraCbs.forEach((applyFn) => applyFn(translated));
            }
          }
        } finally {
          isMutatingSelfRef.current = false;
        }
      }
    } catch {
      // Do not poison dynamicCache on transient failure
    } finally {
      batchTexts.forEach((text) => inFlightSetRef.current.delete(text));
      setIsTranslating(inFlightSetRef.current.size > 0);
      if (pendingQueueRef.current.size > 0 && currentLangRef.current === 'hi' && !flushTimerRef.current) {
        flushTimerRef.current = setTimeout(flushPendingTranslations, 60);
      }
    }
  }, [lookupLocalHindi]);

  const queueDynamicTranslation = useCallback(
    (normalizedCore, applyFn) => {
      const instant = lookupLocalHindi(normalizedCore);
      if (instant) {
        if (applyFn) applyFn(instant);
        return;
      }

      if (!pendingQueueRef.current.has(normalizedCore)) {
        pendingQueueRef.current.set(normalizedCore, new Set());
      }
      if (applyFn) {
        pendingQueueRef.current.get(normalizedCore).add(applyFn);
      }

      if (!flushTimerRef.current) {
        scheduleFlush(flushPendingTranslations, 40);
      }
    },
    [lookupLocalHindi, flushPendingTranslations, scheduleFlush]
  );

  // Programmatic translation helper: t('English text', 'Optional Fallback')
  const t = useCallback(
    (key, fallback) => {
      if (!key) return '';
      if (language === 'en') return fallback || key;
      const str = String(key);
      const normalized = normalizeKey(str);
      const instant = lookupLocalHindi(normalized);
      if (instant) return instant;
      if (!shouldSkipText(normalized)) {
        queueDynamicTranslation(normalized, () => {});
      }
      return fallback || key;
    },
    [language, lookupLocalHindi, queueDynamicTranslation]
  );

  const translateTextNodeToHindi = useCallback(
    (textNode) => {
      if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;
      if (isInsideNoTranslate(textNode, false)) return;

      const currentVal = textNode.nodeValue || '';
      const lastApplied = appliedTextMap.get(textNode);

      if (lastApplied !== undefined && currentVal === lastApplied) {
        return;
      }

      const { leading, core, trailing } = splitWhitespace(currentVal);
      const normalized = normalizeKey(core);

      if (shouldSkipText(normalized)) {
        // Never overwrite an English original if the node now holds pure Devanagari
        if (!DEVANAGARI_RE.test(currentVal)) {
          appliedTextMap.delete(textNode);
        }
        return;
      }

      // Preserve the original English value before mutating
      originalTextMap.set(textNode, currentVal);

      const instantHindi = lookupLocalHindi(normalized);
      if (instantHindi) {
        const nextVal = `${leading}${instantHindi}${trailing}`;
        appliedTextMap.set(textNode, nextVal);
        if (textNode.nodeValue !== nextVal) {
          textNode.nodeValue = nextVal;
        }
        return;
      }

      queueDynamicTranslation(normalized, (translated) => {
        if (!textNode.isConnected) return;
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
      if (isInsideNoTranslate(el, true)) return;

      // Handle translatable attributes (including INPUT and TEXTAREA placeholders)
      for (const attr of TRANSLATABLE_ATTRS) {
        if (!el.hasAttribute(attr)) continue;
        const currentVal = el.getAttribute(attr) || '';
        let appliedForEl = appliedAttrMap.get(el);
        if (appliedForEl && appliedForEl.get(attr) === currentVal) continue;

        const normalized = normalizeKey(currentVal);
        if (shouldSkipText(normalized)) continue;

        let origForEl = originalAttrMap.get(el);
        if (!origForEl) {
          origForEl = new Map();
          originalAttrMap.set(el, origForEl);
        }
        origForEl.set(attr, currentVal);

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

      // Handle button input values or data-translate-value inputs
      if (isTranslatableInput(el)) {
        const currentVal = el.value || '';
        const lastApplied = appliedInputValueMap.get(el);
        if (lastApplied === undefined || currentVal !== lastApplied) {
          const normalized = normalizeKey(currentVal);
          if (!shouldSkipText(normalized)) {
            originalInputValueMap.set(el, currentVal);
            const instantHindi = lookupLocalHindi(normalized);
            if (instantHindi) {
              appliedInputValueMap.set(el, instantHindi);
              el.value = instantHindi;
            } else {
              queueDynamicTranslation(normalized, (translated) => {
                if (!el.isConnected) return;
                if (originalInputValueMap.get(el) !== currentVal) return;
                appliedInputValueMap.set(el, translated);
                el.value = translated;
              });
            }
          }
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
          if (isInsideNoTranslate(rootNode, false) && !['INPUT', 'TEXTAREA'].includes(rootNode.tagName)) {
            return;
          }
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
      const restoreElement = (el) => {
        const origAttrs = originalAttrMap.get(el);
        const appAttrs = appliedAttrMap.get(el);
        if (origAttrs && appAttrs) {
          for (const [attr, origVal] of origAttrs.entries()) {
            const curAttr = el.getAttribute(attr);
            const appVal = appAttrs.get(attr);
            if (appVal !== undefined && (curAttr === appVal || curAttr?.trim() === appVal?.trim())) {
              el.setAttribute(attr, origVal);
            }
          }
        }
        appliedAttrMap.delete(el);

        if (isTranslatableInput(el)) {
          const origVal = originalInputValueMap.get(el);
          const appVal = appliedInputValueMap.get(el);
          if (origVal !== undefined && appVal !== undefined && (el.value === appVal || el.value?.trim() === appVal?.trim())) {
            el.value = origVal;
          }
          appliedInputValueMap.delete(el);
        }
      };

      if (rootNode.nodeType === Node.ELEMENT_NODE) {
        restoreElement(rootNode);
      }

      const walker = document.createTreeWalker(
        rootNode,
        NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
      );

      let current = walker.nextNode();
      while (current) {
        if (current.nodeType === Node.TEXT_NODE) {
          const orig = originalTextMap.get(current);
          const applied = appliedTextMap.get(current);
          if (
            orig !== undefined &&
            applied !== undefined &&
            (current.nodeValue === applied || current.nodeValue?.trim() === applied?.trim())
          ) {
            current.nodeValue = orig;
          }
          appliedTextMap.delete(current);
        } else if (current.nodeType === Node.ELEMENT_NODE) {
          restoreElement(current);
        }
        current = walker.nextNode();
      }
    } finally {
      isMutatingSelfRef.current = false;
    }
  }, []);

  // Multi-tab and cross-app language synchronization
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === STORAGE_LANG_KEY && (e.newValue === 'en' || e.newValue === 'hi')) {
        setLanguageState(e.newValue);
      }
    };
    const handleCustomChange = (e) => {
      if (e.detail === 'en' || e.detail === 'hi') {
        setLanguageState(e.detail);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('pjm-language-change', handleCustomChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('pjm-language-change', handleCustomChange);
    };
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

    const rootEl = document.body || document.getElementById('root');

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
      if (originalTitleRef.current) {
        document.title = originalTitleRef.current;
      }
      restoreSubtreeToEnglish(rootEl);
      return;
    }

    if (!originalTitleRef.current || !DEVANAGARI_RE.test(document.title)) {
      originalTitleRef.current = document.title;
    }
    document.title = 'नूडल — तेज़ होम फ़ूड डिलीवरी';

    // Switch to Hindi immediately across entire live DOM (including portals/modals)
    translateSubtreeToHindi(rootEl);

    // Observe all dynamic DOM mutations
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
      attributeFilter: [...TRANSLATABLE_ATTRS, 'value']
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
      try {
        localStorage.setItem(STORAGE_LANG_KEY, lang);
        window.dispatchEvent(new CustomEvent('pjm-language-change', { detail: lang }));
      } catch {
        // ignore
      }
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next = prev === 'en' ? 'hi' : 'en';
      try {
        localStorage.setItem(STORAGE_LANG_KEY, next);
        window.dispatchEvent(new CustomEvent('pjm-language-change', { detail: next }));
      } catch {
        // ignore
      }
      return next;
    });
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
        t,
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
