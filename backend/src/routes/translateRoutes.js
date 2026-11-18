import express from 'express';

const router = express.Router();

// In-memory translation cache (max 5000 entries)
const translationCache = new Map();
const MAX_CACHE_SIZE = 5000;

function setCache(key, value) {
  if (translationCache.size >= MAX_CACHE_SIZE) {
    const firstKey = translationCache.keys().next().value;
    translationCache.delete(firstKey);
  }
  translationCache.set(key, value);
}

async function fetchGoogleTranslate(text, targetLang) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Upstream status ${response.status}`);
    }
    const data = await response.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      return data[0].map((segment) => (segment && segment[0] ? segment[0] : '')).join('');
    }
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Translate a batch of uncached strings efficiently
 */
async function translateBatch(items, targetLang) {
  const results = {};
  if (items.length === 0) return results;

  // Group into chunks under ~1000 chars using a clean numeric marker separator
  // Numeric/bracket tokens like "\n@@99@@\n" are reliably preserved by Google Translate
  const chunks = [];
  let currentChunk = [];
  let currentLen = 0;

  for (const item of items) {
    if (currentChunk.length > 0 && (currentLen + item.length > 950 || currentChunk.length >= 15)) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentLen = 0;
    }
    currentChunk.push(item);
    currentLen += item.length + 12;
  }
  if (currentChunk.length > 0) chunks.push(currentChunk);

  await Promise.all(
    chunks.map(async (chunk) => {
      if (chunk.length === 1) {
        try {
          const translated = await fetchGoogleTranslate(chunk[0], targetLang);
          results[chunk[0]] = translated || chunk[0];
        } catch {
          results[chunk[0]] = chunk[0];
        }
        return;
      }

      const SEP = '\n[[[7890]]]\n';
      const joined = chunk.join(SEP);
      try {
        const translatedJoined = await fetchGoogleTranslate(joined, targetLang);
        const parts = translatedJoined.split(/\s*\[\[\[\s*7890\s*\]\]\]\s*/);
        if (parts.length === chunk.length) {
          chunk.forEach((orig, idx) => {
            results[orig] = (parts[idx] || orig).trim();
          });
          return;
        }
      } catch {
        // Fallback to individual translation below
      }

      // Fallback: translate items individually in parallel
      await Promise.all(
        chunk.map(async (orig) => {
          try {
            const translated = await fetchGoogleTranslate(orig, targetLang);
            results[orig] = translated || orig;
          } catch {
            results[orig] = orig;
          }
        })
      );
    })
  );

  return results;
}

/**
 * POST /api/translate
 * Body: { texts: string[], targetLang: 'hi' | 'en' }
 */
router.post('/', async (req, res) => {
  try {
    const { texts, targetLang = 'hi' } = req.body || {};

    if (!['hi', 'en'].includes(targetLang)) {
      return res.status(400).json({
        success: false,
        message: 'Supported targetLang values are "hi" and "en".'
      });
    }

    if (!Array.isArray(texts)) {
      return res.status(400).json({
        success: false,
        message: 'texts must be an array of strings.'
      });
    }

    const uniqueTexts = [
      ...new Set(
        texts
          .filter((t) => typeof t === 'string')
          .map((t) => t.trim())
          .filter((t) => t.length > 0 && t.length <= 1200)
      )
    ].slice(0, 80);

    const translations = {};
    const uncached = [];

    for (const text of uniqueTexts) {
      const cacheKey = `${targetLang}::${text}`;
      if (translationCache.has(cacheKey)) {
        translations[text] = translationCache.get(cacheKey);
      } else {
        uncached.push(text);
      }
    }

    if (uncached.length > 0) {
      const fresh = await translateBatch(uncached, targetLang);
      for (const [orig, translated] of Object.entries(fresh)) {
        translations[orig] = translated;
        if (translated && translated !== orig) {
          setCache(`${targetLang}::${orig}`, translated);
        }
      }
    }

    return res.json({
      success: true,
      data: {
        targetLang,
        translations
      }
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Translation service error'
    });
  }
});

export default router;
