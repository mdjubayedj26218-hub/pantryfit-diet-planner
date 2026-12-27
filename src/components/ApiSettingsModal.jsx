import React, { useState, useEffect } from 'react';
import {
  X,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Trash2,
  Loader2,
} from 'lucide-react';
import {
  GEMINI_MODEL,
  getStoredApiKey,
  getEnvApiKey,
  testGeminiApiKey,
  isAuthorizationApiKey,
} from '../services/geminiService';

export default function ApiSettingsModal({
  isOpen,
  onClose,
  onSaveKey,
  onClearKey,
}) {
  const [inputKey, setInputKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const envKeyPresent = Boolean(getEnvApiKey());

  useEffect(() => {
    if (isOpen) {
      setInputKey(getStoredApiKey());
      setTestResult(null);
      setShowKey(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTest = async () => {
    const keyToTest = inputKey.trim() || getEnvApiKey();
    setTesting(true);
    setTestResult(null);
    const result = await testGeminiApiKey(keyToTest);
    setTestResult(result);
    setTesting(false);
  };

  const handleSave = (e) => {
    e.preventDefault();
    onSaveKey(inputKey.trim());
    onClose();
  };

  const handleClear = () => {
    setInputKey('');
    setTestResult(null);
    onClearKey();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-settings-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <KeyRound className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 id="api-settings-title" className="font-display text-base font-bold text-stone-900">
                Gemini AI Recipe Settings
              </h2>
              <p className="text-xs text-stone-500">
                Direct integration with Google AI Studio (<code className="font-mono">{GEMINI_MODEL}</code>)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-5">
          {envKeyPresent && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div>
                <p className="font-semibold">Environment key detected (.env)</p>
                <p className="mt-0.5 text-emerald-800/90">
                  A key from <code className="font-mono">VITE_GEMINI_API_KEY</code> /{' '}
                  <code className="font-mono">GEMINI_API_KEY</code> is available. Saving a key below
                  will override it in your browser&apos;s <code className="font-mono">localStorage</code>.
                </p>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="gemini-key-input" className="block text-xs font-semibold text-stone-700">
              Google AI Studio API Key (stored locally in browser)
            </label>
            <div className="relative mt-1.5">
              <input
                id="gemini-key-input"
                type={showKey ? 'text' : 'password'}
                value={inputKey}
                onChange={(e) => {
                  setInputKey(e.target.value);
                  setTestResult(null);
                }}
                placeholder="AQ.... or AIzaSy..."
                autoComplete="off"
                className="w-full rounded-xl border border-stone-300 bg-stone-50/60 py-2.5 pr-10 pl-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute inset-y-0 right-2 flex items-center px-1.5 text-stone-400 hover:text-stone-700 cursor-pointer"
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-stone-500">
              Supports Google AI Studio authorization keys (<code>AQ....</code> and{' '}
              <code>AIza...</code>) via the Gemini Interactions API (<code>{GEMINI_MODEL}</code>).
              Your key stays strictly in your browser&apos;s <code>localStorage</code>. Without a
              key, PantryFit uses its smart offline chef builder.
            </p>
            {inputKey.trim() && (
              <p className="mt-1 text-[11px] font-semibold text-emerald-800">
                Detected format:{' '}
                {isAuthorizationApiKey(inputKey)
                  ? 'Google Gemini Authorization Key (AQ.… · Interactions API)'
                  : 'Google AI Studio Key (AIza… · Interactions API)'}
              </p>
            )}
          </div>

          {testResult && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                testResult.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              )}
              <span>{testResult.message}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTest}
                disabled={testing || (!inputKey.trim() && !envKeyPresent)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                {testing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
                )}
                Test Connection
              </button>

              {getStoredApiKey() && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Saved
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 cursor-pointer"
              >
                Save Key
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
