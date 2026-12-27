import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { InputField, SelectField, TextareaField } from '../../components/ui/Field';
import { useSubmit } from '../../hooks/useSubmit';
import { useToast } from '../../hooks/useToast';
import { useSaveVendorMutation, type Vendor, type VendorInput } from './api';

interface Props {
  /** Without a vendor, a new one is added. */
  vendor?: Vendor;
  /** Known details of a new vendor. */
  initial?: VendorInput;
  onSaved?: (vendor: Vendor) => void;
  onClose: () => void;
}

export function VendorDialog({ vendor, initial, onSaved, onClose }: Props) {
  const known: VendorInput = vendor ?? initial ?? {};
  const [save] = useSaveVendorMutation();
  const toast = useToast();
  const { onSubmit, pending, error, fieldError } = useSubmit(async (values) => {
    const data = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim() || null]));
    const saved = await save({ id: vendor?.id, data }).unwrap();
    toast(vendor ? 'Vendor saved' : 'Vendor added');
    onSaved?.(saved);
    onClose();
  });

  return (
    <Dialog title={vendor ? 'Edit vendor' : 'Add vendor'} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <Alert>{error.message}</Alert>}
        <InputField label="Name" name="name" required maxLength={200} defaultValue={known.name ?? ''} error={fieldError('name')} />
        <InputField label="Email" name="email" type="email" defaultValue={known.email ?? ''} error={fieldError('email')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Phone" name="phone" type="tel" defaultValue={known.phone ?? ''} error={fieldError('phone')} />
          <InputField label="Tax ID" name="taxId" defaultValue={known.taxId ?? ''} error={fieldError('taxId')} />
        </div>
        <TextareaField label="Address" name="address" maxLength={1000} defaultValue={known.address ?? ''} error={fieldError('address')} />
        {vendor && (
          <SelectField
            label="Status"
            name="status"
            defaultValue={vendor.status}
            options={[
              { value: 'ACTIVE', label: 'Active' },
              { value: 'INACTIVE', label: 'Inactive' },
            ]}
          />
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" pending={pending}>
            {vendor ? 'Save vendor' : 'Add vendor'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
