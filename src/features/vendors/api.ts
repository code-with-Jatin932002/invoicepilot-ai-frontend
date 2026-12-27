import { baseApi, type ListQuery, type Page } from '../../app/baseApi';

export interface Vendor {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  taxId: string | null;
  address: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  purchaseOrderCount: number;
}

export type VendorInput = Partial<Record<'name' | 'email' | 'phone' | 'taxId' | 'address' | 'status', string | null>>;

export const vendorsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listVendors: build.query<Page<Vendor>, ListQuery>({
      query: (params) => ({ url: '/vendors', params }),
      providesTags: ['Vendor'],
    }),
    vendorOptions: build.query<Pick<Vendor, 'id' | 'name'>[], void>({
      query: () => '/vendors/options',
      providesTags: ['Vendor'],
    }),
    saveVendor: build.mutation<Vendor, { id?: string; data: VendorInput }>({
      query: ({ id, data }) => ({ url: id ? `/vendors/${id}` : '/vendors', method: id ? 'patch' : 'post', data }),
      invalidatesTags: ['Vendor', 'Invoice', 'PurchaseOrder', 'Report'],
    }),
  }),
});

export const { useListVendorsQuery, useVendorOptionsQuery, useSaveVendorMutation } = vendorsApi;
