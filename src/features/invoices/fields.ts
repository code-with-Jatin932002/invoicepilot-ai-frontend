export type InvoiceField =
  | 'invoiceNumber' | 'issueDate' | 'dueDate' | 'poNumber' | 'currency' | 'paymentTerms'
  | 'vendorName' | 'vendorAddress' | 'vendorGstin' | 'vendorPan' | 'vendorEmail' | 'vendorPhone'
  | 'buyerName' | 'buyerAddress' | 'buyerGstin'
  | 'subtotal' | 'discount' | 'taxableAmount' | 'cgst' | 'sgst' | 'igst' | 'otherTaxes' | 'taxAmount' | 'total'
  | 'bankName' | 'bankAccountName' | 'bankAccountNumber' | 'bankCode' | 'paymentInstructions'
  | 'notes' | 'additionalInfo';

interface FieldInfo {
  name: InvoiceField;
  label: string;
  kind: 'text' | 'long' | 'date' | 'money' | 'currency';
}
const text = (name: InvoiceField, label: string): FieldInfo => ({ name, label, kind: 'text' });
const long = (name: InvoiceField, label: string): FieldInfo => ({ name, label, kind: 'long' });
const date = (name: InvoiceField, label: string): FieldInfo => ({ name, label, kind: 'date' });
const money = (name: InvoiceField, label: string): FieldInfo => ({ name, label, kind: 'money' });

/** Order and labels of all details, for reading as well as for editing. */
export const SECTIONS: { title: string; fields: FieldInfo[] }[] = [
  {
    title: 'Invoice',
    fields: [
      text('invoiceNumber', 'Invoice number'),
      text('poNumber', 'Purchase order number'),
      date('issueDate', 'Invoice date'),
      date('dueDate', 'Due date'),
      text('paymentTerms', 'Payment terms'),
      { name: 'currency', label: 'Currency', kind: 'currency' },
    ],
  },
  {
    title: 'Vendor',
    fields: [
      text('vendorName', 'Vendor name'),
      long('vendorAddress', 'Vendor address'),
      text('vendorGstin', 'Vendor GSTIN'),
      text('vendorPan', 'Vendor PAN'),
      text('vendorEmail', 'Vendor email'),
      text('vendorPhone', 'Vendor phone'),
    ],
  },
  {
    title: 'Buyer',
    fields: [
      text('buyerName', 'Company name'),
      long('buyerAddress', 'Company address'),
      text('buyerGstin', 'Company GSTIN'),
    ],
  },
  {
    title: 'Amounts',
    fields: [
      money('subtotal', 'Subtotal'),
      money('discount', 'Discount'),
      money('taxableAmount', 'Taxable amount'),
      money('cgst', 'CGST'),
      money('sgst', 'SGST'),
      money('igst', 'IGST'),
      money('otherTaxes', 'Other taxes'),
      money('taxAmount', 'Total tax'),
      money('total', 'Grand total'),
    ],
  },
  {
    title: 'Payment',
    fields: [
      text('bankName', 'Bank'),
      text('bankAccountName', 'Account holder'),
      text('bankAccountNumber', 'Account number'),
      text('bankCode', 'IFSC or SWIFT code'),
      long('paymentInstructions', 'Payment instructions'),
    ],
  },
  { title: 'Notes', fields: [long('notes', 'Notes'), long('additionalInfo', 'Additional information')] },
];

export const INVOICE_FIELDS = SECTIONS.flatMap((section) => section.fields);
const LABELS = new Map<string, string>(INVOICE_FIELDS.map(({ name, label }) => [name, label]));
export const fieldLabel = (name: string) => LABELS.get(name) ?? 'Line items';
