import { UploadPage } from '../documents/UploadPage';

export const Component = () => (
  <UploadPage
    title="Upload invoices"
    description="Each file becomes one invoice. Its details are read automatically, and you check them afterwards."
    dropLabel="Drop invoices here"
    linkLabel="View invoice"
    baseUrl="/invoices"
    back={{ to: '/invoices', label: 'Invoices' }}
    tag="Invoice"
  />
);
