"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Copy, Sparkles, Wand2, Scissors, FileCode2, Settings, Search, GitBranch, Bug, Layers, ChevronRight, Circle } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { detectLanguage, formatCode, languageOptions, removeComments, type FormatterLanguage } from "@/lib/formatter";

type EditorPaneProps = {
  value: string;
  onChange?: (value: string) => void;
  placeholder: string;
  readOnly?: boolean;
  title?: string;
  language?: string;
};

function EditorPane({ value, onChange, placeholder, readOnly = false, title = "untitled", language = "ts" }: EditorPaneProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const lineCount = Math.max(1, value.split("\n").length);
  const [isFocused, setIsFocused] = useState(false);

  function onScroll() {
    if (!textareaRef.current || !gutterRef.current) return;
    gutterRef.current.scrollTop = textareaRef.current.scrollTop;
  }

  const langColors: Record<string, string> = {
    typescript: "#3178C6",
    javascript: "#F7DF1E",
    json: "#8BC34A",
    html: "#E44D26",
    css: "#264DE4",
    python: "#3572A5",
    go: "#00ADD8",
    java: "#B07219",
    php: "#777BB4",
    cpp: "#f34b7d",
    csharp: "#178600",
    sql: "#e38c00",
    auto: "#858585",
  };

  const dotColor = langColors[language] || "#858585";

  return (
    <div className={`editor-shell ${isFocused ? "editor-shell--focused" : ""}`}>
      {/* Tab bar */}
      <div className="editor-tabs">
        <div className="editor-tab editor-tab--active">
          <span className="editor-tab-dot" style={{ background: dotColor }} />
          <span className="editor-tab-name">{title}</span>
          <span className="editor-tab-close">×</span>
        </div>
        <div className="editor-tabs-spacer" />
        <div className="editor-tab-actions">
          <span className="editor-tab-icon"><Search size={12} /></span>
          <span className="editor-tab-icon"><Layers size={12} /></span>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="editor-breadcrumb">
        <span>workspace</span>
        <ChevronRight size={10} className="editor-breadcrumb-sep" />
        <span>src</span>
        <ChevronRight size={10} className="editor-breadcrumb-sep" />
        <span className="editor-breadcrumb-active">{title}</span>
      </div>

      {/* Code body */}
      <div className="editor-body">
        <div ref={gutterRef} className="editor-gutter" aria-hidden="true">
          {Array.from({ length: lineCount }, (_, i) => (
            <div key={i + 1} className="editor-gutter-line">
              {i + 1}
            </div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          onScroll={onScroll}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          readOnly={readOnly}
          spellCheck={false}
          placeholder={placeholder}
          className="editor-textarea"
        />
      </div>

      {/* Mini status */}
      <div className="editor-mini-status">
        <span>{lineCount} lines</span>
        <span>·</span>
        <span>UTF-8</span>
        <span>·</span>
        <span style={{ color: dotColor }}>{language.toUpperCase()}</span>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [language, setLanguage] = useState<FormatterLanguage>("auto");
  const [input, setInput] = useState("function hello(name:string){console.log('Hello '+name)}");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [isFormatting, setIsFormatting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lastUsedLanguage, setLastUsedLanguage] = useState<Exclude<FormatterLanguage, "auto"> | null>(null);
  const [activeActivity, setActiveActivity] = useState("explorer");

  const currentLanguage = useMemo(
    () => languageOptions.find((option) => option.value === language)?.label ?? language,
    [language],
  );

  const detectedLanguage = useMemo(() => detectLanguage(input), [input]);
  const resolvedLang = language === "auto" ? detectedLanguage : language;

  async function onFormat() {
    if (!input.trim()) {
      setError("Paste some code first.");
      setOutput("");
      return;
    }

    setIsFormatting(true);
    setError("");

    try {
      const { formatted, usedLanguage } = await formatCode(input, language);
      setOutput(formatted);
      setLastUsedLanguage(usedLanguage);
    } catch (err) {
      setOutput("");
      setError(err instanceof Error ? err.message : "Formatting failed.");
    } finally {
      setIsFormatting(false);
    }
  }

  function onRemoveComments() {
    if (!input.trim()) return;
    const cleaned = removeComments(input, language);
    setInput(cleaned);
    setOutput("");
    setError("");
  }

  async function onCopy() {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  }

  const activityIcons = [
    { id: "explorer", icon: <FileCode2 size={22} />, label: "Explorer" },
    { id: "search", icon: <Search size={22} />, label: "Search" },
    { id: "git", icon: <GitBranch size={22} />, label: "Source Control" },
    { id: "debug", icon: <Bug size={22} />, label: "Debug" },
    { id: "extensions", icon: <Layers size={22} />, label: "Extensions" },
  ];

  return (
    <div className="vscode-root">
      {/* Title bar */}
      <div className="vscode-titlebar">
        <div className="titlebar-dots">
          <span className="titlebar-dot bg-[#ff5f57]" />
          <span className="titlebar-dot bg-[#febc2e]" />
          <span className="titlebar-dot bg-[#28c840]" />
        </div>
        <div className="titlebar-menus">
          {["File", "Edit", "Selection", "View", "Go", "Run", "Terminal", "Help"].map((m) => (
            <span key={m} className="titlebar-menu-item">{m}</span>
          ))}
        </div>
        <div className="titlebar-center">
          <div className="titlebar-search">
            <Search size={12} className="opacity-50" />
            <span>Codify — IDE Style Formatter</span>
          </div>
        </div>
        <div className="titlebar-right">
          <ThemeToggle />
        </div>
      </div>

      <div className="vscode-body">
        {/* Activity bar */}
        <div className="vscode-activity-bar">
          <div className="activity-top">
            {activityIcons.map(({ id, icon, label }) => (
              <button
                key={id}
                title={label}
                onClick={() => setActiveActivity(id)}
                className={`activity-icon ${activeActivity === id ? "activity-icon--active" : ""}`}
              >
                {icon}
              </button>
            ))}
          </div>
          <div className="activity-bottom">
            <button className="activity-icon" title="Settings">
              <Settings size={22} />
            </button>
          </div>
        </div>

        {/* Side panel */}
        <div className="vscode-sidebar">
          <div className="sidebar-header">
            <span>{activityIcons.find(a => a.id === activeActivity)?.label?.toUpperCase()}</span>
          </div>
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <ChevronRight size={12} />
              <span>CODIFY</span>
            </div>
            <div className="sidebar-file sidebar-file--active">
              <FileCode2 size={13} className="text-blue-400" />
              <span>input.{resolvedLang === "typescript" ? "ts" : resolvedLang === "javascript" ? "js" : resolvedLang}</span>
            </div>
            <div className={`sidebar-file ${output ? "" : "opacity-40"}`}>
              <FileCode2 size={13} className="text-green-400" />
              <span>output.{lastUsedLanguage ?? resolvedLang}</span>
            </div>
          </div>
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <ChevronRight size={12} />
              <span>FORMAT OPTIONS</span>
            </div>
            <div className="sidebar-controls">
              <Select value={language} onValueChange={(value: FormatterLanguage) => setLanguage(value)}>
                <SelectTrigger className="sidebar-select">
                  <SelectValue placeholder="Language" />
                </SelectTrigger>
                <SelectContent>
                  {languageOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <button onClick={onFormat} disabled={isFormatting} className="sidebar-action-btn sidebar-action-btn--primary">
                <Wand2 size={13} />
                {isFormatting ? "Formatting…" : `Beautify ${currentLanguage}`}
              </button>

              <button onClick={onRemoveComments} className="sidebar-action-btn">
                <Scissors size={13} />
                Strip Comments
              </button>

              <button onClick={onCopy} disabled={!output} className="sidebar-action-btn">
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? "Copied!" : "Copy Output"}
              </button>
            </div>
          </div>

          <div className="sidebar-section sidebar-section--info">
            <div className="sidebar-info-row">
              <Circle size={8} className={`${output ? "text-green-400" : "text-yellow-400"} fill-current`} />
              <span>{output ? "Formatted" : "Awaiting input"}</span>
            </div>
            {lastUsedLanguage && (
              <div className="sidebar-info-row">
                <Sparkles size={10} className="text-accent" />
                <span>Last: {languageOptions.find(o => o.value === lastUsedLanguage)?.label}</span>
              </div>
            )}
            <div className="sidebar-info-row">
              <FileCode2 size={10} className="text-blue-400" />
              <span>Detected: {languageOptions.find(o => o.value === detectedLanguage)?.label ?? detectedLanguage}</span>
            </div>
          </div>
        </div>

        {/* Main editor area */}
        <div className="vscode-main">
          {/* Editor group */}
          <div className="editor-group">
            <div className="editor-pane-wrapper">
              <EditorPane
                value={input}
                onChange={setInput}
                placeholder="// Paste your code here…"
                title={`input.${resolvedLang === "typescript" ? "ts" : resolvedLang}`}
                language={resolvedLang}
              />
            </div>
            <div className="editor-divider" />
            <div className="editor-pane-wrapper">
              {error ? (
                <div className="error-pane">
                  <div className="editor-tabs">
                    <div className="editor-tab editor-tab--active editor-tab--error">
                      <span className="editor-tab-dot bg-red-500" />
                      <span className="editor-tab-name">output — error</span>
                      <span className="editor-tab-close">×</span>
                    </div>
                  </div>
                  <div className="error-content">
                    <div className="error-icon">⚠</div>
                    <pre className="error-message">{error}</pre>
                    <p className="error-hint">Fix the issue above and run Beautify again.</p>
                  </div>
                </div>
              ) : (
                <EditorPane
                  value={output}
                  readOnly
                  placeholder="// Formatted output will appear here…"
                  title={`output.${lastUsedLanguage ?? resolvedLang}`}
                  language={lastUsedLanguage ?? resolvedLang}
                />
              )}
            </div>
          </div>

          {/* Terminal panel */}
          <div className="vscode-terminal">
            <div className="terminal-tabs">
              <span className="terminal-tab terminal-tab--active">TERMINAL</span>
              <span className="terminal-tab">PROBLEMS</span>
              <span className="terminal-tab">OUTPUT</span>
            </div>
            <div className="terminal-body">
              <span className="terminal-prompt">codify@workspace:~$</span>
              <span className="terminal-text">
                {isFormatting
                  ? " running prettier… ⠙"
                  : output
                  ? ` ✓ formatted ${output.split("\n").length} lines with ${lastUsedLanguage ?? resolvedLang} parser`
                  : " ready — paste code and click Beautify"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Status bar */}
      <div className="vscode-statusbar">
        <div className="statusbar-left">
          <span className="statusbar-item statusbar-item--branch">
            <GitBranch size={11} />
            main
          </span>
          <span className="statusbar-item">
            <Sparkles size={11} />
            Codify v1.0
          </span>
        </div>
        <div className="statusbar-right">
          <span className="statusbar-item">{(input.split("\n").length)} lines</span>
          <span className="statusbar-item">UTF-8</span>
          <span className="statusbar-item">LF</span>
          <span className="statusbar-item statusbar-item--lang">
            {languageOptions.find(o => o.value === (language === "auto" ? detectedLanguage : language))?.label ?? "TypeScript"}
          </span>
        </div>
      </div>
    </div>
  );
}