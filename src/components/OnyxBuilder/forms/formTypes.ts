import { generateBuilderId } from '../store/types';
import type { CmsLead } from '../cms/types';

export type FormFieldType =
  | 'text'
  | 'email'
  | 'phone'
  | 'textarea'
  | 'select'
  | 'checkbox';

export interface FormFieldConfig {
  id: string;
  name: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required: boolean;
  options?: string[];
}

export interface FormBuilderConfig {
  formName: string;
  title: string;
  subtitle: string;
  submitLabel: string;
  successMessage: string;
  webhookUrl: string;
  apiConnectionId?: string;
  apiEndpointPath?: string;
  saveToCms: boolean;
  fields: FormFieldConfig[];
}

export const FORM_FIELD_TYPE_OPTIONS: readonly {
  type: FormFieldType;
  label: string;
}[] = [
  { type: 'text', label: 'Texto' },
  { type: 'email', label: 'E-mail' },
  { type: 'phone', label: 'Telefone / WhatsApp' },
  { type: 'textarea', label: 'Mensagem (Texto longo)' },
  { type: 'select', label: 'Seleção (Dropdown)' },
  { type: 'checkbox', label: 'Checkbox (Aceite)' },
];

export function formatBrPhoneMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function createDefaultFormField(type: FormFieldType): FormFieldConfig {
  const id = generateBuilderId('ff');
  switch (type) {
    case 'email':
      return {
        id,
        name: 'email',
        label: 'Seu melhor e-mail',
        type: 'email',
        placeholder: 'voce@empresa.com.br',
        required: true,
      };
    case 'phone':
      return {
        id,
        name: 'whatsapp',
        label: 'WhatsApp / Telefone',
        type: 'phone',
        placeholder: '(11) 99999-8888',
        required: true,
      };
    case 'textarea':
      return {
        id,
        name: 'mensagem',
        label: 'Como podemos ajudar?',
        type: 'textarea',
        placeholder: 'Conte brevemente sobre sua necessidade...',
        required: false,
      };
    case 'select':
      return {
        id,
        name: 'assunto',
        label: 'Assunto de interesse',
        type: 'select',
        required: true,
        options: ['Orçamento Comercial', 'Suporte Técnico', 'Parceria'],
      };
    case 'checkbox':
      return {
        id,
        name: 'aceite_lgpd',
        label: 'Concordo em receber contato e aceito a Política de Privacidade.',
        type: 'checkbox',
        required: true,
      };
    case 'text':
    default:
      return {
        id,
        name: 'nome',
        label: 'Nome completo',
        type: 'text',
        placeholder: 'Digite seu nome...',
        required: true,
      };
  }
}

export function createDefaultFormBuilderProps(): FormBuilderConfig {
  return {
    formName: 'Contato Comercial',
    title: 'Fale com nossa equipe',
    subtitle:
      'Preencha seus dados abaixo e responderemos em poucos minutos.',
    submitLabel: 'Enviar Solicitação',
    successMessage:
      'Recebemos seus dados com sucesso! Em breve nossa equipe entrará em contato.',
    webhookUrl: '',
    saveToCms: true,
    fields: [
      {
        id: 'ff_nome',
        name: 'nome',
        label: 'Nome completo',
        type: 'text',
        placeholder: 'Seu nome...',
        required: true,
      },
      {
        id: 'ff_email',
        name: 'email',
        label: 'E-mail corporativo',
        type: 'email',
        placeholder: 'nome@empresa.com.br',
        required: true,
      },
      {
        id: 'ff_whats',
        name: 'whatsapp',
        label: 'WhatsApp',
        type: 'phone',
        placeholder: '(11) 99999-8888',
        required: true,
      },
      {
        id: 'ff_msg',
        name: 'mensagem',
        label: 'Mensagem',
        type: 'textarea',
        placeholder: 'Conte o que você procura...',
        required: false,
      },
      {
        id: 'ff_lgpd',
        name: 'aceite_lgpd',
        label: 'Aceito receber contato conforme a Política de Privacidade.',
        type: 'checkbox',
        required: true,
      },
    ],
  };
}

const VALID_FIELD_TYPES = new Set<FormFieldType>([
  'text',
  'email',
  'phone',
  'textarea',
  'select',
  'checkbox',
]);

export function normalizeFormBuilderProps(
  raw?: Record<string, unknown> | null
): FormBuilderConfig {
  const defaults = createDefaultFormBuilderProps();
  const rec = raw && typeof raw === 'object' ? raw : {};

  const fields: FormFieldConfig[] = Array.isArray(rec.fields)
    ? rec.fields
        .filter(
          (f): f is Record<string, unknown> =>
            typeof f === 'object' && f !== null
        )
        .map((f, idx) => {
          const typeRaw = String(f.type ?? 'text');
          const type: FormFieldType = VALID_FIELD_TYPES.has(
            typeRaw as FormFieldType
          )
            ? (typeRaw as FormFieldType)
            : 'text';
          const options = Array.isArray(f.options)
            ? f.options.map(String).filter(Boolean)
            : typeof f.options === 'string'
            ? f.options
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : undefined;
          return {
            id: typeof f.id === 'string' && f.id ? f.id : `ff_${idx + 1}`,
            name:
              typeof f.name === 'string' && f.name.trim()
                ? f.name.trim()
                : `campo_${idx + 1}`,
            label:
              typeof f.label === 'string' && f.label.trim()
                ? f.label
                : `Campo ${idx + 1}`,
            type,
            placeholder:
              typeof f.placeholder === 'string' ? f.placeholder : undefined,
            required: Boolean(f.required),
            ...(type === 'select'
              ? { options: options && options.length > 0 ? options : ['Opção 1', 'Opção 2'] }
              : {}),
          };
        })
    : defaults.fields;

  return {
    formName:
      typeof rec.formName === 'string' && rec.formName.trim()
        ? rec.formName
        : defaults.formName,
    title: typeof rec.title === 'string' ? rec.title : defaults.title,
    subtitle:
      typeof rec.subtitle === 'string' ? rec.subtitle : defaults.subtitle,
    submitLabel:
      typeof rec.submitLabel === 'string' && rec.submitLabel.trim()
        ? rec.submitLabel
        : defaults.submitLabel,
    successMessage:
      typeof rec.successMessage === 'string' && rec.successMessage.trim()
        ? rec.successMessage
        : defaults.successMessage,
    webhookUrl: typeof rec.webhookUrl === 'string' ? rec.webhookUrl.trim() : '',
    apiConnectionId:
      typeof rec.apiConnectionId === 'string' && rec.apiConnectionId.trim()
        ? rec.apiConnectionId.trim()
        : undefined,
    apiEndpointPath:
      typeof rec.apiEndpointPath === 'string' ? rec.apiEndpointPath.trim() : '',
    saveToCms: typeof rec.saveToCms === 'boolean' ? rec.saveToCms : true,
    fields,
  };
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r\n/g, '\n');
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Generates an RFC 4180 CSV string prefixed with UTF-8 BOM for clean Excel/Sheets import.
 */
export function leadsToCsv(leads: readonly CmsLead[]): string {
  const dynamicKeys: string[] = [];
  const seenKeys = new Set<string>();
  for (const lead of leads) {
    for (const k of Object.keys(lead.fields)) {
      if (!seenKeys.has(k)) {
        seenKeys.add(k);
        dynamicKeys.push(k);
      }
    }
  }

  const headerRow = [
    'Data/Hora',
    'Formulário',
    'Página Origem',
    'Rota',
    'Webhook',
    ...dynamicKeys,
  ].map(escapeCsvCell);

  const dataRows = leads.map((lead) => {
    const formattedDate = (() => {
      const parsed = new Date(lead.createdAt);
      return Number.isNaN(parsed.getTime())
        ? lead.createdAt
        : parsed.toLocaleString('pt-BR');
    })();
    return [
      formattedDate,
      lead.formName,
      lead.sourcePageTitle,
      lead.sourcePageSlug,
      lead.webhookStatus ?? 'skipped',
      ...dynamicKeys.map((k) => lead.fields[k] ?? ''),
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return `\uFEFF${[headerRow.join(','), ...dataRows].join('\r\n')}`;
}
