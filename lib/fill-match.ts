/**
 * Lenient checking of written ("нөхөх") answers.
 *
 * Accepts an answer when, after normalising, it contains every word of one accepted
 * answer (or of a known synonym), where a word may be:
 *  - spelled in Cyrillic or Latin ("хард" = "hard", "диск" = "disk"),
 *  - followed by a Mongolian suffix ("хангамжийн" for "хангамж"),
 *  - off by one letter (two for long words),
 *  - an acronym of the other side ("CPU" = "Central Processing Unit").
 * Numbers must match exactly.
 */

// Groups of IT terms that mean the same thing. Each entry is matched as a whole phrase.
const SYNONYM_GROUPS: string[][] = [
  ["hdd", "hard disk", "hard drive", "hard disk drive", "хатуу диск", "хард диск", "хард", "hard"],
  ["ssd", "solid state drive", "solid state disk", "хатуу төлөвт диск"],
  ["cpu", "central processing unit", "процессор", "төв процессор", "төв боловсруулах төхөөрөмж", "processor"],
  ["ram", "random access memory", "шуурхай санах ой", "түр санах ой", "үндсэн санах ой"],
  ["rom", "read only memory", "байнгын санах ой"],
  ["usb", "флаш", "флаш диск", "flash", "flash drive", "usb флаш"],
  ["дэлгэц", "монитор", "monitor", "display", "screen"],
  ["гар", "keyboard", "товчлуурын самбар"],
  ["хулгана", "mouse"],
  ["хэвлэгч", "принтер", "printer"],
  ["сканнер", "scanner"],
  ["чанга яригч", "спикер", "speaker", "колонк"],
  ["техник хангамж", "hardware", "хардвэр"],
  ["програм хангамж", "software", "софтвэр"],
  ["интернет", "интернэт", "internet"],
  ["бит", "bit"],
  ["байт", "byte"],
  ["массив", "array"],
  ["оролтын", "оруулах", "input"],
  ["гаралтын", "гаргах", "output"],
  ["алгоритм", "algorithm"],
  ["өгөгдөл", "data"],
  ["файл", "file"],
  ["хавтас", "фолдер", "folder"],
  ["герц", "гц", "hz", "hertz"],
];

const STOPWORDS = new Set(["нь", "юм", "бол", "гэж", "гэдэг", "буюу", "the", "a", "an", "of", "is"]);

const CYR_TO_LAT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m",
  н: "n", о: "o", ө: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ү: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh",
  щ: "sh", ъ: "", ы: "i", ь: "i", э: "e", ю: "yu", я: "ya",
};

/** One spelling-independent key per word: Cyrillic → Latin, common Latin variants merged, double letters collapsed. */
export function wordKey(word: string): string {
  let s = word.toLowerCase();
  s = [...s].map((ch) => CYR_TO_LAT[ch] ?? ch).join("");
  s = s
    .replace(/kh/g, "h")
    .replace(/w/g, "v")
    .replace(/y/g, "i")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c/g, "k")
    .replace(/q/g, "k")
    .replace(/x/g, "ks");
  return s.replace(/(.)\1+/g, "$1");
}

export function tokenize(text: string): string[] {
  return String(text || "")
    .toLowerCase()
    .replace(/(\d)[,](\d)/g, "$1.$2")
    .split(/[^\p{L}\p{N}.]+/u)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);
}

const isNumber = (t: string) => /^-?\d+(\.\d+)?$/.test(t);

function levenshtein(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Does the student's word `u` count as the accepted word `a`? Both are already keys. */
function wordMatches(a: string, u: string): boolean {
  if (a === u) return true;
  if (isNumber(a) || isNumber(u)) return isNumber(a) && isNumber(u) && Math.abs(Number(a) - Number(u)) < 1e-9;
  // Mongolian suffixes: хангамж → хангамжийн, давталт → давталттай
  if (a.length >= 4 && u.startsWith(a) && u.length - a.length <= 5) return true;
  const minLen = Math.min(a.length, u.length);
  if (minLen >= 9) return levenshtein(a, u, 2) <= 2;
  if (minLen >= 5) return levenshtein(a, u, 1) <= 1;
  return false;
}

const keysOf = (text: string) => tokenize(text).filter((t) => !STOPWORDS.has(t)).map(wordKey).filter(Boolean);

function phraseFound(acceptedKeys: string[], userKeys: string[]): boolean {
  if (acceptedKeys.length === 0) return false;
  if (acceptedKeys.every((a) => userKeys.some((u) => wordMatches(a, u)))) return true;
  // Written without spaces: "harddisk" for "hard disk"
  const compactA = acceptedKeys.join("");
  if (acceptedKeys.length > 1 && compactA.length >= 6 && userKeys.join("").includes(compactA)) return true;
  // Acronyms in either direction
  const initials = (keys: string[]) => keys.map((k) => k[0]).join("");
  if (acceptedKeys.length === 1 && /^[a-z]{2,5}$/.test(acceptedKeys[0])) {
    const acr = acceptedKeys[0];
    for (let i = 0; i + acr.length <= userKeys.length; i++) {
      if (initials(userKeys.slice(i, i + acr.length)) === acr) return true;
    }
  }
  if (acceptedKeys.length >= 2 && userKeys.some((u) => u === initials(acceptedKeys))) return true;
  return false;
}

/** Accepted answers plus every synonym group any of them belongs to. */
export function expandWithSynonyms(accepted: string[]): string[] {
  const out = new Set(accepted);
  const acceptedKeys = accepted.map((a) => keysOf(a).join(" "));
  for (const group of SYNONYM_GROUPS) {
    const groupKeys = group.map((g) => keysOf(g).join(" "));
    if (groupKeys.some((g) => acceptedKeys.includes(g))) group.forEach((g) => out.add(g));
  }
  return [...out];
}

export function lenientFillMatch(userAnswer: string, accepted: string[]): boolean {
  const userTokens = tokenize(userAnswer).filter((t) => !STOPWORDS.has(t));
  if (userTokens.length === 0) return false;
  const userKeys = userTokens.map(wordKey);

  // Purely numeric answers: every number written must be one of the accepted numbers.
  const acceptedNums = new Set(accepted.flatMap((a) => tokenize(a).filter(isNumber).map(Number)));
  const allAcceptedNumeric = accepted.every((a) => {
    const t = tokenize(a).filter((x) => !STOPWORDS.has(x));
    return t.length > 0 && t.every(isNumber);
  });
  if (allAcceptedNumeric) {
    const nums = userTokens.filter(isNumber).map(Number);
    return nums.length > 0 && nums.every((n) => acceptedNums.has(n));
  }

  return expandWithSynonyms(accepted).some((acc) => {
    const accKeys = keysOf(acc);
    // A numeric accepted answer inside a mixed list ("8", "найм", "8 бит") still needs an exact number.
    if (accKeys.every(isNumber)) {
      const nums = userTokens.filter(isNumber).map(Number);
      return nums.length > 0 && nums.every((n) => acceptedNums.has(n));
    }
    return phraseFound(accKeys, userKeys);
  });
}
