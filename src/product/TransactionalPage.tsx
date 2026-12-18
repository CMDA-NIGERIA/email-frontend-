import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Code, KeyRound, Paperclip, Send, Timer, X } from 'lucide-react';
import type { Message, Settings, Template } from './types';
import { date, dateOnly, getWorkspaceTimezone, go, number, rate, usePolling, useResource, useSession } from './session';
import { Badge,Button,Empty,Input,Modal,NoResults,PageHeader,Resource,SaveForm,Select,Stat,Textarea,statusLabel,MESSAGE_STATUSES } from './ui';
import { type AttachmentPayload, readAttachmentFiles, serializeAttachments } from './attachments';

function fmtDuration(ms: number) {
 if (ms < 1000) return `${Math.round(ms)}ms`;
 if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
 const m = Math.floor(ms / 60000);
 const s = Math.round((ms % 60000) / 1000);
 return s ? `${m}m ${s}s` : `${m}m`;
}

export function TransactionalPage({ settings }: { settings: Settings | null }) {
 const messages = useResource<Message[]>('transactional');
 const templates = useResource<Template[]>('templates');
 const [sending, setSending] = useState(false);
 const [filter, setFilter] = useState('all');
 const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
 usePolling(messages.reload, (messages.data ?? []).some(m => m.status === 'queued' || m.status === 'sending') ? 5000 : 20000);
 useEffect(() => {
  if (messages.data) setUpdatedAt(new Date());
 }, [messages.data]);

 const rows = (messages.data ?? []).filter(m => filter === 'all' || m.status === filter);
 const all = messages.data ?? [];
 // "Today" is the workspace's day, not the viewer's.
 const todayKey = dateOnly(new Date().toISOString());
 const sentToday = all.filter(m => dateOnly(m.created_at) === todayKey).length;
 const finished = all.filter(m => m.status === 'sent' || m.status === 'failed');
 const deliveredCount = finished.filter(m => m.status === 'sent').length;
 const dryRunCount = all.filter(m => m.status === 'dry_run').length;
 const failedCount = finished.length - deliveredCount;
 const durations = all
  .filter(m => m.sent_at)
  .map(m => new Date(m.sent_at!).getTime() - new Date(m.created_at).getTime())
  .filter(n => n >= 0)
  .sort((a, b) => a - b);
 const mid = Math.floor(durations.length / 2);
 const medianMs = durations.length
  ? durations.length % 2
    ? durations[mid]!
    : (durations[mid - 1]! + durations[mid]!) / 2
  : null;

 return (
  <>
   <PageHeader
    title="Transactional email"
    description="Real-time delivery status and logs for app notifications and automated messages."
    actions={
     <>
      <Button icon={Code} onClick={() => go('developer')}>
       Developer API
      </Button>
      <Button icon={KeyRound} onClick={() => go('settings?tab=keys')}>
       Manage API keys
      </Button>
      <Button primary icon={Send} onClick={() => setSending(true)}>
       Send a message
      </Button>
     </>
    }
   />

   <div className="metrics-grid four">
    <Stat label="Emails today" value={number(sentToday)} detail={`Workspace day (${getWorkspaceTimezone()}), latest 100 only`} icon={Send} />
    <Stat
     label="Sent"
     value={rate(deliveredCount, finished.length)}
     detail={finished.length ? `${number(deliveredCount)} of ${number(finished.length)} finished${dryRunCount ? ` · ${number(dryRunCount)} dry run` : ''}` : dryRunCount ? `${number(dryRunCount)} dry run recorded` : 'No finished emails yet'}
     icon={CheckCircle2}
    />
    <Stat
     label="Failed"
     value={rate(failedCount, finished.length)}
     detail={finished.length ? `${number(failedCount)} of ${number(finished.length)} finished` : 'No finished emails yet'}
     icon={AlertTriangle}
    />
    <Stat
     label="Median time to send"
     value={medianMs === null ? '—' : fmtDuration(medianMs)}
     detail="From queued to accepted by SES"
     icon={Timer}
    />
   </div>

   <div className="panel">
    <div className="filter-bar">
     <span className="muted">Latest 100 transactional, test and confirmation emails. Figures above cover these 100.</span>
     <select aria-label="Status" value={filter} onChange={e => setFilter(e.target.value)}>
      <option value="all">All statuses</option>
      {MESSAGE_STATUSES.map(v => (
       <option key={v} value={v}>
        {statusLabel(v)}
       </option>
      ))}
     </select>
     {updatedAt ? (
      <span className="updated-stamp" aria-live="polite">
       {messages.refreshing ? 'Updating…' : `Updated ${updatedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: getWorkspaceTimezone() })}`}{' · updates automatically'}
      </span>
     ) : null}
    </div>

    <Resource label="Loading emails…" loading={messages.loading} error={messages.error} retry={messages.reload}>
     {rows.length ? (
      <div className="table-scroll">
       <table className="product-table">
        <thead>
         <tr>
          <th>Recipient</th>
          <th>Subject line</th>
          <th>Status</th>
          <th>Queued</th>
          <th>Sent at</th>
         </tr>
        </thead>
        <tbody>
         {rows.map(m => (
          <tr key={m.id}>
           <td>
            <b>{m.email}</b>
            <small className="cell-subtitle monospace">{m.id.slice(0, 8)}</small>
           </td>
           <td>
            {m.subject}
            {m.error ? (
             <small className={`cell-subtitle${m.status === 'suppressed' ? '' : ' inline-error'}`}>
              {m.status === 'suppressed' ? 'Skipped because: ' : m.status === 'failed' ? 'Failed because: ' : 'Note: '}
              {m.error}
             </small>
            ) : null}
           </td>
           <td>
            <Badge>{m.status}</Badge>
           </td>
           <td>{date(m.created_at)}</td>
           <td>{date(m.sent_at)}</td>
          </tr>
         ))}
        </tbody>
       </table>
      </div>
     ) : all.length ? (
      <NoResults what="emails" onClear={() => setFilter('all')} />
     ) : (
      <Empty
       title="Ready for your first message"
       description="Connect your app or portal using a scoped transactional API key."
       action={
        <Button primary icon={Code} onClick={() => go('developer')}>
         Developer API
        </Button>
       }
      />
     )}
    </Resource>
   </div>

   {sending ? (
    <SendMessage
     templates={templates.data ?? []}
     mode={settings?.delivery.mode ?? 'dry-run'}
     onClose={() => setSending(false)}
    />
   ) : null}
  </>
 );
}

function SendMessage({ templates, mode, onClose }: { templates: Template[]; mode: string; onClose: () => void }) {
 const { api, refresh, notify } = useSession();
 const [to, setTo] = useState('');
 const [subject, setSubject] = useState('');
 const [html, setHtml] = useState('<p>Hello {{first_name}},</p><p>Your update is ready.</p>');
 const [variables, setVariables] = useState('{"first_name":"Ada"}');
 const [attachments, setAttachments] = useState<AttachmentPayload[]>([]);
 const [showPreview, setShowPreview] = useState(false);

 let renderedPreview = html;
 let varsError = '';
 try {
  const parsed: unknown = JSON.parse(variables || '{}');
  if (parsed && !Array.isArray(parsed) && typeof parsed === 'object') {
   renderedPreview = html.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (full, key: string) =>
    Object.prototype.hasOwnProperty.call(parsed, key) ? String((parsed as Record<string, unknown>)[key] ?? '') : full,
   );
  } else {
   varsError = 'Variables must be a JSON object';
  }
 } catch {
  varsError = 'Invalid JSON in merge variables';
 }

 return (
  <Modal
   title="Send a transactional message"
   description={mode === 'ses' ? 'This queues a real email through SES.' : 'Dry-run mode records the message without sending it.'}
   wide
   dirty={!!to || !!subject || attachments.length > 0}
   onClose={onClose}
  >
   <SaveForm
    label={mode === 'ses' ? 'Queue message' : 'Queue dry run'}
    onCancel={onClose}
    onSubmit={async () => {
     const parsed: unknown = JSON.parse(variables);
     if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') {
      throw new Error('Variables must be a JSON object');
     }
     await api('transactional/send', 'POST', {
      to,
      subject,
      html,
      variables: parsed,
      ...(attachments.length ? { attachments: serializeAttachments(attachments) } : {}),
      idempotencyKey: crypto.randomUUID(),
     });
     refresh();
     notify(mode === 'ses' ? 'Email queued' : 'Dry run recorded');
     onClose();
    }}
   >
    <Input label="Recipient" type="email" required value={to} onChange={e => setTo(e.target.value)} />
    <Select
     label="Use a template"
     defaultValue=""
     onChange={e => {
      const t = templates.find(t => t.id === e.target.value);
      if (t) {
       setSubject(t.subject);
       setHtml(t.html);
      }
     }}
    >
     <option value="">Write a custom message</option>
     {templates.map(t => (
      <option key={t.id} value={t.id}>
       {t.name}
      </option>
     ))}
    </Select>
    <Input label="Subject line" required value={subject} onChange={e => setSubject(e.target.value)} />
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 0 6px' }}>
     <span className="muted" style={{ fontSize: 12 }}>Render merge variables inline before sending</span>
     <Button small type="button" onClick={() => setShowPreview(v => !v)}>
      {showPreview ? 'Edit HTML' : 'Live preview'}
     </Button>
    </div>
    {showPreview ? (
     <div style={{ marginBottom: 14 }}>
      {varsError ? <p className="inline-error" role="alert">{varsError}</p> : null}
      <iframe
       title="Transactional message preview"
       sandbox=""
       srcDoc={`<!doctype html><html><body style="margin:16px;font-family:system-ui,-apple-system,sans-serif;color:#111;background:#fff">${renderedPreview}</body></html>`}
       style={{ width: '100%', height: 240, border: '1px solid var(--line)', borderRadius: 8, background: '#fff' }}
      />
     </div>
    ) : (
     <Textarea label="HTML content" rows={8} className="code-input" required value={html} onChange={e => setHtml(e.target.value)} />
    )}
    <Textarea label="Merge variables (JSON)" rows={3} className="code-input" value={variables} onChange={e => setVariables(e.target.value)} />
    <label className="field" style={{ marginTop: 10 }}>
     <span>Attachments (optional, max 5 files / 5 MB)</span>
     <input
      type="file"
      multiple
      onChange={async e => {
       const input = e.currentTarget;
       try {
        setAttachments(await readAttachmentFiles(input.files, attachments));
       } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not attach file', 'error');
       } finally {
        input.value = '';
       }
      }}
     />
    </label>
    {attachments.length ? (
     <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
      {attachments.map((att, idx) => (
       <span key={`${att.filename}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, padding: '2px 8px', borderRadius: 6, border: '1px solid var(--line)', background: 'var(--surface2)' }}>
        <Paperclip size={12} /> {att.filename} ({Math.max(1, Math.round(att.sizeBytes / 1024))} KB)
        <button type="button" aria-label={`Remove ${att.filename}`} onClick={() => setAttachments(prev => prev.filter((_, i) => i !== idx))} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0, color: 'inherit' }}>
         <X size={12} />
        </button>
       </span>
      ))}
     </div>
    ) : null}
   </SaveForm>
  </Modal>
 );
}
