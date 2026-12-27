import { UploadPage } from '../documents/UploadPage';

export const Component = () => (
  <UploadPage
    title="Upload purchase orders"
    description="Each file becomes one draft. Its details are read automatically, and you check them before you submit it."
    dropLabel="Drop purchase orders here"
    linkLabel="View order"
    baseUrl="/purchase-orders"
    back={{ to: '/purchase-orders', label: 'Purchase orders' }}
    tag="PurchaseOrder"
  />
);
