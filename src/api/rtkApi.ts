import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { Instrument, InstrumentList, MarketRiskLimit, MarketRiskLimitUpdate } from '../../generated-api';

const BASE_URL = '/api';

export interface PaginatedInstrumentsResponse {
  data: Instrument[];
  total: number;
  page: number;
  page_size: number;
}

export interface PaginatedMarketRiskLimitsResponse {
  data: MarketRiskLimit[];
  total: number;
  page: number;
  page_size: number;
}

export const rtkApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: BASE_URL }),
  tagTypes: ['Instrument', 'MarketRiskLimit'],
  endpoints: (builder) => ({
    getInstruments: builder.query<PaginatedInstrumentsResponse, { page?: number; page_size?: number }>({
      query: ({ page = 1, page_size = 10 } = {}) => `/instruments?page=${page}&page_size=${page_size}`,
      providesTags: (result: PaginatedInstrumentsResponse | undefined): { type: 'Instrument'; id: string }[] =>
        result
          ? [
              ...result.data.map((i: Instrument) => ({
                type: 'Instrument' as const,
                id: i.id,
              })),
              { type: 'Instrument' as const, id: 'PARTIAL-LIST' },
            ]
          : [{ type: 'Instrument' as const, id: 'PARTIAL-LIST' }],
    }),
    postInstruments: builder.mutation<InstrumentList, InstrumentList>({
      query: (body: InstrumentList) => ({
        url: '/instruments',
        method: 'POST',
        body,
      }),
      invalidatesTags: (result: InstrumentList | undefined): { type: 'Instrument'; id: string }[] =>
        result
          ? [
              ...result.data.map((i: Instrument) => ({
                type: 'Instrument' as const,
                id: i.id,
              })),
              { type: 'Instrument' as const, id: 'PARTIAL-LIST' },
            ]
          : [{ type: 'Instrument' as const, id: 'PARTIAL-LIST' }],
    }),
    deleteInstruments: builder.mutation<{ deleted_count: number }, { ids: string[] }>({
      query: (body: { ids: string[] }) => ({
        url: '/instruments',
        method: 'DELETE',
        body,
      }),
      invalidatesTags: [{ type: 'Instrument' as const, id: 'PARTIAL-LIST' }],
    }),
    getMarketRiskLimits: builder.query<PaginatedMarketRiskLimitsResponse, { page?: number; page_size?: number }>({
      query: ({ page = 1, page_size = 10 } = {}) => `/market-risk-limits?page=${page}&page_size=${page_size}`,
      providesTags: (
        result: PaginatedMarketRiskLimitsResponse | undefined
      ): { type: 'MarketRiskLimit'; id: string }[] =>
        result
          ? [
              ...result.data.map((m: MarketRiskLimit) => ({
                type: 'MarketRiskLimit' as const,
                id: m.instrumentId,
              })),
              { type: 'MarketRiskLimit' as const, id: 'PARTIAL-LIST' },
            ]
          : [{ type: 'MarketRiskLimit' as const, id: 'PARTIAL-LIST' }],
    }),
    postMarketRiskLimit: builder.mutation<MarketRiskLimit, MarketRiskLimitUpdate>({
      query: (body: MarketRiskLimitUpdate) => ({
        url: '/market-risk-limits',
        method: 'POST',
        body,
      }),
      invalidatesTags: (result: MarketRiskLimit | undefined): { type: 'MarketRiskLimit'; id: string }[] =>
        result
          ? [
              { type: 'MarketRiskLimit' as const, id: result.instrumentId },
              { type: 'MarketRiskLimit' as const, id: 'PARTIAL-LIST' },
            ]
          : [{ type: 'MarketRiskLimit' as const, id: 'PARTIAL-LIST' }],
    }),
    getMarketRiskLimitByInstrumentId: builder.query<MarketRiskLimit, string>({
      query: (instrumentId: string) => `/market-risk-limits/${instrumentId}`,
      providesTags: (result: MarketRiskLimit | undefined): { type: 'MarketRiskLimit'; id: string }[] =>
        result ? [{ type: 'MarketRiskLimit' as const, id: result.instrumentId }] : [],
    }),
    deleteMarketRiskLimit: builder.mutation<{ message: string }, string>({
      query: (instrumentId: string) => ({
        url: `/market-risk-limits/${instrumentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (
        _result: { message: string } | undefined,
        _error: unknown,
        instrumentId: string
      ): { type: 'MarketRiskLimit'; id: string }[] => [
        { type: 'MarketRiskLimit' as const, id: instrumentId },
        { type: 'MarketRiskLimit' as const, id: 'PARTIAL-LIST' },
      ],
    }),
  }),
});

export const {
  useGetInstrumentsQuery,
  usePostInstrumentsMutation,
  useDeleteInstrumentsMutation,
  useGetMarketRiskLimitsQuery,
  usePostMarketRiskLimitMutation,
  useGetMarketRiskLimitByInstrumentIdQuery,
  useDeleteMarketRiskLimitMutation,
} = rtkApi;
