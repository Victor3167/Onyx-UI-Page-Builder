import React, { useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import type { ApiConnection } from '../cms/types';
import { buildApiConnectionRequest } from '../cms/apiConnectionUtils';
import {
  formatBrPhoneMask,
  normalizeFormBuilderProps,
} from './formTypes';

export interface FormBuilderSubmitPayload {
  formName: string;
  fields: Record<string, string>;
  webhookStatus?: 'sent' | 'failed' | 'skipped';
}

export interface FormBuilderBlockProps {
  rawProps: Record<string, unknown>;
  isPreviewMode?: boolean;
  apiConnections?: readonly ApiConnection[];
  onSubmitLead?: (payload: FormBuilderSubmitPayload) => void | Promise<void>;
}

export const FormBuilderBlock = ({
  rawProps,
  isPreviewMode = false,
  apiConnections = [],
  onSubmitLead,
}: FormBuilderBlockProps) => {
  const config = normalizeFormBuilderProps(rawProps);
  const [values, setValues] = useState<Record<string, string>>({});
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const setFieldValue = (name: string, nextVal: string) => {
    setValues((prev) => ({ ...prev, [name]: nextVal }));
    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPreviewMode || submitting) return;

    const nextErrors: Record<string, string> = {};
    const collectedFields: Record<string, string> = {};

    for (const field of config.fields) {
      if (field.type === 'checkbox') {
        const checked = Boolean(checks[field.name]);
        if (field.required && !checked) {
          nextErrors[field.name] = 'Confirme este campo obrigatório.';
        }
        collectedFields[field.label] = checked ? 'Sim' : 'Não';
        continue;
      }

      const rawVal = (
        values[field.name] ??
        (field.type === 'select' ? field.options?.[0] ?? '' : '')
      ).trim();

      if (field.required && !rawVal) {
        nextErrors[field.name] = 'Campo obrigatório.';
      } else if (
        field.type === 'email' &&
        rawVal &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawVal)
      ) {
        nextErrors[field.name] = 'Informe um e-mail válido.';
      }
      collectedFields[field.label] = rawVal;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    let webhookStatus: 'sent' | 'failed' | 'skipped' = 'skipped';

    const payloadBody = JSON.stringify({
      formName: config.formName,
      submittedAt: new Date().toISOString(),
      fields: collectedFields,
    });

    const linkedConnection = config.apiConnectionId
      ? apiConnections.find((c) => c.id === config.apiConnectionId)
      : undefined;

    if (linkedConnection && typeof fetch === 'function') {
      try {
        const built = buildApiConnectionRequest(
          linkedConnection,
          config.apiEndpointPath,
          {
            method: 'POST',
            body: payloadBody,
            extraHeaders: { 'Content-Type': 'application/json' },
          }
        );
        if (/^https?:\/\//i.test(built.url)) {
          const res = await fetch(built.url, built.init);
          webhookStatus = res.ok ? 'sent' : 'failed';
        }
      } catch {
        webhookStatus = 'failed';
      }
    } else {
      const webhook = config.webhookUrl.trim();
      if (/^https?:\/\//i.test(webhook) && typeof fetch === 'function') {
        try {
          const res = await fetch(webhook, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payloadBody,
          });
          webhookStatus = res.ok ? 'sent' : 'failed';
        } catch {
          // Fallback silently on CORS block or network offline
          webhookStatus = 'failed';
        }
      }
    }

    if (config.saveToCms && onSubmitLead) {
      await onSubmitLead({
        formName: config.formName,
        fields: collectedFields,
        webhookStatus,
      });
    }

    setSubmitting(false);
    setSubmitted(true);
    setValues({});
    setChecks({});
  };

  return (
    <section className="w-full py-10 max-w-2xl mx-auto flex flex-col gap-6">
      {(config.title || config.subtitle) && (
        <div className="text-center flex flex-col gap-2">
          {config.title && (
            <h2 className="text-3xl font-extrabold tracking-tight">
              {config.title}
            </h2>
          )}
          {config.subtitle && (
            <p className="text-sm sm:text-base opacity-75">{config.subtitle}</p>
          )}
        </div>
      )}

      <div
        className="p-6 sm:p-8 rounded-2xl border border-white/10 bg-zinc-900/30"
        style={{ borderRadius: 'var(--effective-radius-card, var(--site-radius-card, 16px))' }}
      >
        {submitted ? (
          <div className="py-8 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold max-w-md leading-relaxed">
              {config.successMessage}
            </p>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="mt-2 px-4 py-2 rounded-xl border border-white/15 text-xs font-semibold cursor-pointer hover:opacity-80"
            >
              Enviar outra resposta
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
            {config.fields.map((field) => {
              const err = errors[field.name];
              if (field.type === 'checkbox') {
                return (
                  <div key={field.id} className="flex flex-col gap-1">
                    <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(checks[field.name])}
                        onChange={(e) => {
                          setChecks((prev) => ({
                            ...prev,
                            [field.name]: e.target.checked,
                          }));
                          if (errors[field.name]) {
                            setErrors((prev) => {
                              const copy = { ...prev };
                              delete copy[field.name];
                              return copy;
                            });
                          }
                        }}
                        className="mt-0.5 accent-[#16A34A]"
                      />
                      <span className="leading-snug opacity-90">
                        {field.label}
                        {field.required ? ' *' : ''}
                      </span>
                    </label>
                    {err && <span className="text-[11px] text-rose-500">{err}</span>}
                  </div>
                );
              }

              return (
                <div key={field.id} className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold opacity-90">
                    {field.label}
                    {field.required ? ' *' : ''}
                  </label>

                  {field.type === 'textarea' ? (
                    <textarea
                      rows={4}
                      value={values[field.name] ?? ''}
                      onChange={(e) => setFieldValue(field.name, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-black/20 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  ) : field.type === 'select' ? (
                    <select
                      value={values[field.name] ?? field.options?.[0] ?? ''}
                      onChange={(e) => setFieldValue(field.name, e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-black/20 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    >
                      {(field.options ?? []).map((opt) => (
                        <option key={opt} value={opt} className="text-zinc-900">
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'text'}
                      value={values[field.name] ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setFieldValue(
                          field.name,
                          field.type === 'phone' ? formatBrPhoneMask(raw) : raw
                        );
                      }}
                      placeholder={field.placeholder}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-black/20 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  )}
                  {err && <span className="text-[11px] text-rose-500">{err}</span>}
                </div>
              );
            })}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full py-3 px-5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{
                backgroundColor: 'var(--site-primary, #16A34A)',
                color: 'var(--site-primary-contrast, #FFFFFF)',
                borderRadius:
                  'var(--effective-radius-button, var(--site-radius-button, 10px))',
              }}
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{submitting ? 'Enviando...' : config.submitLabel}</span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
