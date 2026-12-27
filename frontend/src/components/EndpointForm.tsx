import { useState, type FormEvent } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
} from '@fluentui/react-components';
import { AddRegular } from '@fluentui/react-icons';
import type { CreateEndpointRequest } from '../api/types';

interface EndpointFormProps {
  onCreate: (payload: CreateEndpointRequest) => Promise<void>;
}

export function EndpointForm({ onCreate }: EndpointFormProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [timeout, setTimeout] = useState('5');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onCreate({ name: name.trim(), url: url.trim(), timeout_seconds: Number(timeout) });
      setName('');
      setUrl('');
      setTimeout('5');
      setOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not register the endpoint.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(_, data) => setOpen(data.open)}>
      <DialogTrigger disableButtonEnhancement>
        <Button appearance="primary" icon={<AddRegular />}>Register endpoint</Button>
      </DialogTrigger>
      <DialogSurface>
        <form onSubmit={handleSubmit}>
          <DialogBody>
            <DialogTitle>Register an endpoint</DialogTitle>
            <DialogContent className="dialog-form">
              <p className="dialog-intro">Add a health URL and APIWatch will include it in your next check.</p>
              <Field label="Endpoint name" required>
                <Input value={name} onChange={(_, data) => setName(data.value)} placeholder="e.g. Billing API" required />
              </Field>
              <Field
                label="Health URL"
                required
                validationState="warning"
                validationMessage="HTTPS endpoints are recommended for production."
              >
                <Input
                  type="url"
                  value={url}
                  onChange={(_, data) => setUrl(data.value)}
                  placeholder="https://api.example.com/health"
                  required
                />
              </Field>
              <Field label="Timeout (seconds)" required>
                <Input
                  type="number"
                  min={1}
                  max={60}
                  value={timeout}
                  onChange={(_, data) => setTimeout(data.value)}
                  required
                />
              </Field>
              {error && <p className="form-error" role="alert">{error}</p>}
            </DialogContent>
            <DialogActions>
              <DialogTrigger disableButtonEnhancement>
                <Button appearance="secondary" disabled={saving}>Cancel</Button>
              </DialogTrigger>
              <Button appearance="primary" type="submit" disabled={saving}>
                {saving ? 'Registering…' : 'Register endpoint'}
              </Button>
            </DialogActions>
          </DialogBody>
        </form>
      </DialogSurface>
    </Dialog>
  );
}
