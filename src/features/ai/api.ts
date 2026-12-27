import { baseApi } from '../../app/baseApi';
import type { Confidence } from '../documents/api';
import type { Invoice } from '../invoices/api';

export type ExpenseCategory =
  | 'IT_EQUIPMENT'
  | 'OFFICE_SUPPLIES'
  | 'SOFTWARE_SUBSCRIPTIONS'
  | 'MARKETING'
  | 'TRANSPORTATION'
  | 'UTILITIES'
  | 'PROFESSIONAL_SERVICES'
  | 'CLOUD_INFRASTRUCTURE'
  | 'OTHER';

export const CATEGORY_NAMES: Record<ExpenseCategory, string> = {
  IT_EQUIPMENT: 'IT Equipment',
  OFFICE_SUPPLIES: 'Office Supplies',
  SOFTWARE_SUBSCRIPTIONS: 'Software Subscriptions',
  MARKETING: 'Marketing',
  TRANSPORTATION: 'Transportation',
  UTILITIES: 'Utilities',
  PROFESSIONAL_SERVICES: 'Professional Services',
  CLOUD_INFRASTRUCTURE: 'Cloud Infrastructure',
  OTHER: 'Other',
};

export interface CategoryState {
  category: ExpenseCategory | null;
  categorySource: 'AI' | 'PERSON' | null;
  categoryConfidence: Confidence | null;
}

/** A text that the AI wrote earlier. Null until somebody asks for it. */
interface TextState {
  createdAt: string | null;
  /** The facts have changed since it was written. */
  isOutdated: boolean;
  isAvailable: boolean;
}
export interface AiText extends TextState {
  content: { summary?: string; explanation?: string; nextSteps?: string[] } | null;
}
/** Path below /ai, such as "invoices/<id>/summary" */
export type AiTextPath = `${'invoices' | 'purchase-orders'}/${string}/${'summary' | 'explanation'}`;

export interface Signal {
  key: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  detail: string;
  invoices: { id: string; label: string }[];
  recommendation: string | null;
}

export interface Spending {
  currency: string;
  total: string;
  count: number;
  groups: { key: string; name: string | null; total: string; count: number; share: number }[];
  groupCount: number;
}

export interface Insights {
  period: { from: string; to: string };
  vendors: Spending[];
  categories: Spending[];
  uncategorized: number;
  signals: Signal[];
  commentary: TextState & { overview: string | null; vendorInsight: string | null };
}

export interface Question {
  question: string;
  previousQuestions: string[];
  invoiceId: string | null;
  purchaseOrderId: string | null;
}

export interface Answer {
  text: string;
  isAiWritten: boolean;
  invoices?: Invoice[];
  spending?: {
    by: 'VENDOR' | 'CATEGORY' | 'MONTH';
    currencies: { currency: string; total: string; groups: { name: string; total: string; share: number; count: number }[] }[];
  };
  invoiceId?: string;
  purchaseOrderId?: string;
}

export interface AiSettings {
  isEnabled: boolean;
  autoCategorize: boolean;
  dailyRequests: number;
  monthlyTokens: number;
  isConfigured: boolean;
}
export interface AiUsage {
  since: string;
  requestsToday: number;
  dailyRequests: number;
  tokensThisMonth: number;
  monthlyTokens: number;
  features: { feature: string; requests: number; failed: number; tokens: number }[];
  failures: { code: string; count: number }[];
}

export const aiApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAiText: build.query<AiText, AiTextPath>({
      query: (path) => `/ai/${path}`,
      providesTags: ['Invoice', 'PurchaseOrder', 'AiText'],
    }),
    writeAiText: build.mutation<AiText, AiTextPath>({
      query: (path) => ({ url: `/ai/${path}`, method: 'post' }),
      invalidatesTags: ['AiText'],
    }),
    chooseCategory: build.mutation<unknown, { invoiceId: string; category: ExpenseCategory | null }>({
      query: ({ invoiceId, category }) => ({ url: `/invoices/${invoiceId}/category`, method: 'put', data: { category } }),
      invalidatesTags: ['Invoice', 'Insight', 'Report'],
    }),
    suggestCategory: build.mutation<unknown, string>({
      query: (invoiceId) => ({ url: `/ai/invoices/${invoiceId}/category`, method: 'post' }),
      invalidatesTags: ['Invoice', 'Insight', 'Report'],
    }),
    categorizeNext: build.mutation<{ categorized: number; remaining: number }, void>({
      query: () => ({ url: '/ai/categories', method: 'post' }),
      invalidatesTags: ['Invoice', 'Insight', 'Report'],
    }),
    getInsights: build.query<Insights, void>({
      query: () => '/ai/insights',
      providesTags: ['Insight', 'Invoice', 'PurchaseOrder'],
    }),
    writeInsights: build.mutation<Insights, void>({
      query: () => ({ url: '/ai/insights', method: 'post' }),
      invalidatesTags: ['Insight'],
    }),
    getAssistant: build.query<{ isAvailable: boolean }, void>({ query: () => '/ai/assistant', providesTags: ['AiText'] }),
    ask: build.mutation<Answer, Question>({ query: (data) => ({ url: '/ai/assistant', method: 'post', data }) }),
    getAiSettings: build.query<AiSettings, void>({ query: () => '/organizations/current/ai' }),
    saveAiSettings: build.mutation<AiSettings, object>({
      query: (data) => ({ url: '/organizations/current/ai', method: 'put', data }),
      invalidatesTags: ['AiText', 'AiUsage', 'Insight'],
    }),
    getAiUsage: build.query<AiUsage, void>({ query: () => '/organizations/current/ai/usage', providesTags: ['AiUsage'] }),
  }),
});

export const {
  useGetAiTextQuery,
  useWriteAiTextMutation,
  useChooseCategoryMutation,
  useSuggestCategoryMutation,
  useCategorizeNextMutation,
  useGetInsightsQuery,
  useWriteInsightsMutation,
  useGetAssistantQuery,
  useAskMutation,
  useGetAiSettingsQuery,
  useSaveAiSettingsMutation,
  useGetAiUsageQuery,
} = aiApi;
