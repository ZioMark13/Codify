"use client";

import { format as formatSql } from "sql-formatter";

export type FormatterLanguage =
  | "auto"
  | "typescript"
  | "javascript"
  | "json"
  | "html"
  | "css"
  | "php"
  | "sql"
  | "cpp"
  | "csharp"
  | "java"
  | "python"
  | "go";

export const languageOptions: { value: FormatterLanguage; label: string }[] = [
  { value: "auto", label: "Auto Detect" },
  { value: "typescript", label: "TypeScript" },
  { value: "javascript", label: "JavaScript" },
  { value: "json", label: "JSON" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "php", label: "PHP" },
  { value: "sql", label: "SQL" },
  { value: "cpp", label: "C++" },
  { value: "csharp", label: "C#" },
  { value: "java", label: "Java" },
  { value: "python", label: "Python" },
  { value: "go", label: "Go" },
];

const prettierLanguages = new Set<FormatterLanguage>(["typescript", "javascript", "json", "html", "css"]);
const simpleLanguages = new Set<FormatterLanguage>(["php", "cpp", "csharp", "java", "python", "go"]);

export function detectLanguage(input: string): Exclude<FormatterLanguage, "auto"> {
  const text = input.trim();
  if (!text) return "typescript";

  if (text.startsWith("<?php") || /\$\w+/.test(text) || /\b(echo|elseif|endforeach|namespace)\b/.test(text)) {
    return "php";
  }

  if (/^\s*[{[]/.test(text)) {
    try {
      JSON.parse(text);
      return "json";
    } catch {
      // Not JSON, continue with heuristics below.
    }
  }

  if (/<\/?[a-z][\s\S]*>/i.test(text)) return "html";
  if (/@media|@keyframes|--[\w-]+\s*:|[.#][\w-]+\s*\{/.test(text)) return "css";
  if (/\b(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|FROM|WHERE|JOIN)\b/i.test(text)) return "sql";
  if (/\bconsole\.log\b|=>|\b(const|let|var)\b/.test(text)) return "javascript";
  if (/\b(interface|type|enum)\b|:\s*[A-Z]?\w+[\[\]<>|]*/.test(text)) return "typescript";
  if (/#include\s*<|std::|cout\s*<</.test(text)) return "cpp";
  if (/\busing\s+System\b|\bnamespace\s+\w+\s*;|\bpublic\s+class\b/.test(text)) return "csharp";
  if (/\bpublic\s+class\b|\bstatic\s+void\s+main\b|System\.out\.println/.test(text)) return "java";
  if (/\bdef\s+\w+\s*\(|\bimport\s+\w+|print\(/.test(text)) return "python";
  if (/\bfunc\s+\w+\s*\(|\bfmt\.\w+\(/.test(text)) return "go";

  return "typescript";
}

export async function formatCode(
  input: string,
  language: FormatterLanguage,
): Promise<{ formatted: string; usedLanguage: Exclude<FormatterLanguage, "auto"> }> {
  const resolvedLanguage = language === "auto" ? detectLanguage(input) : language;

  if (resolvedLanguage === "sql") {
    return { formatted: formatSql(input, { language: "sql" }), usedLanguage: resolvedLanguage };
  }

  if (simpleLanguages.has(resolvedLanguage)) {
    // `@prettier/plugin-php` depends on Node-only modules and cannot run in the browser bundle.
    return { formatted: simpleBeautify(input), usedLanguage: resolvedLanguage };
  }

  if (prettierLanguages.has(resolvedLanguage)) {
    const prettier = await import("prettier/standalone");
    const [babel, estree, html, postcss, typescript] = await Promise.all([
      import("prettier/plugins/babel"),
      import("prettier/plugins/estree"),
      import("prettier/plugins/html"),
      import("prettier/plugins/postcss"),
      import("prettier/plugins/typescript"),
    ]);

    const parserByLanguage: Record<string, "typescript" | "babel" | "json" | "html" | "css"> = {
      typescript: "typescript",
      javascript: "babel",
      json: "json",
      html: "html",
      css: "css",
    };

    const formatted = await prettier.format(input, {
      parser: parserByLanguage[resolvedLanguage],
      plugins: [babel, estree, html, postcss, typescript],
      tabWidth: 2,
      singleQuote: true,
      trailingComma: "all",
      semi: true,
      printWidth: 100,
    });

    return { formatted, usedLanguage: resolvedLanguage };
  }

  return { formatted: simpleBeautify(input), usedLanguage: resolvedLanguage };
}

export function removeComments(input: string, language: FormatterLanguage): string {
  const resolvedLanguage = language === "auto" ? detectLanguage(input) : language;

  if (resolvedLanguage === "html") {
    return input.replace(/<!--[\s\S]*?-->/g, "");
  }

  if (resolvedLanguage === "css" || resolvedLanguage === "sql") {
    const withoutBlocks = input.replace(/\/\*[\s\S]*?\*\//g, "");
    return resolvedLanguage === "sql" ? withoutBlocks.replace(/--[^\n\r]*/g, "") : withoutBlocks;
  }

  if (resolvedLanguage === "python") {
    return input.replace(/(^|\s)#.*$/gm, "$1");
  }

  if (resolvedLanguage === "json") {
    return input;
  }

  // C-like comment syntax for JS/TS/PHP/C++/C#/Java/Go and similar.
  return input.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

function simpleBeautify(code: string): string {
  const normalized = code.replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";

  const tokens = normalized
    .replace(/\{/g, "{\n")
    .replace(/\}/g, "\n}\n")
    .replace(/;/g, ";\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  let indentLevel = 0;
  const formatted: string[] = [];

  for (const rawLine of tokens) {
    const line = rawLine.trim();

    if (line.startsWith("}")) {
      indentLevel = Math.max(0, indentLevel - 1);
    }

    formatted.push(`${"  ".repeat(indentLevel)}${line}`);

    if (line.endsWith("{")) {
      indentLevel += 1;
    }
  }

  return formatted.join("\n");
}

