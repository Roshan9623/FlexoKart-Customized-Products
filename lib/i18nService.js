import Language from "./models/Language";
import Translation from "./models/Translation";
import { DEFAULT_LANGUAGES, DEFAULT_TRANSLATIONS } from "./i18nDefaults";

let isSeeded = false;

async function ensureSeeded() {
  if (isSeeded) return;
  const count = await Language.countDocuments();
  if (count === 0) {
    await Language.insertMany(DEFAULT_LANGUAGES);
  }
  const tCount = await Translation.countDocuments();
  if (tCount === 0) {
    await Translation.insertMany(
      DEFAULT_TRANSLATIONS.map((t) => ({
        key: t.key,
        group: t.group,
        values: { en: t.en, hi: t.hi },
      }))
    );
  }
  isSeeded = true;
}

// Returns everything the storefront needs to render in any active language:
// the list of active languages + a flat { key: { langCode: text } } map.
export async function getLanguageBundle() {
  await ensureSeeded();

  const [languages, translationDocs] = await Promise.all([
    Language.find({ active: true }).sort({ isDefault: -1, name: 1 }).lean(),
    Translation.find().lean(),
  ]);

  const translations = {};
  for (const doc of translationDocs) {
    translations[doc.key] = Object.fromEntries(
      doc.values instanceof Map ? doc.values : Object.entries(doc.values || {})
    );
  }

  const defaultLang = languages.find((l) => l.isDefault) || languages[0];

  return {
    languages: languages.map((l) => ({ code: l.code, name: l.name, nativeName: l.nativeName })),
    translations,
    defaultCode: defaultLang?.code || "en",
  };
}
