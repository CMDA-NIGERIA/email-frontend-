import { useState } from 'react';
import { AlertTriangle, Copy, KeyRound, Paperclip, Plus, Send, ShieldCheck, Terminal, X, Zap } from 'lucide-react';
import type { Settings } from './types';
import { go, number, useSession } from './session';
import { Badge, Button, Confirm, Input, PageHeader, SectionHeader, SegmentedControl, Stat, Textarea } from './ui';
import { type AttachmentPayload, readAttachmentFiles, serializeAttachments } from './attachments';

export function DeveloperPage({ settings }: { settings: Settings | null }) {
 const [lang, setLang] = useState<'curl' | 'node' | 'python' | 'php' | 'go' | 'dotnet' | 'laravel'>('curl');
 const [testKey, setTestKey] = useState('');
 const { notify, actor } = useSession();
 const [testTo, setTestTo] = useState(actor?.email?.includes('@') ? actor.email : '');
 const [testSubject, setTestSubject] = useState('CMDA Verification: Hello {{first_name}}');
 const [testHtml, setTestHtml] = useState('<h2>Welcome to CMDA Nigeria</h2><p>Hello {{first_name}}, your verification code is <b>{{code}}</b>.</p>');
 const [testVars, setTestVars] = useState('{\n  "first_name": "Adaeze",\n  "code": "849201"\n}');
 const [testAttachments, setTestAttachments] = useState<AttachmentPayload[]>([]);
 const [testResponse, setTestResponse] = useState<{ status: number; body: string; timeMs: number } | null>(null);
 const [testing, setTesting] = useState(false);
 const [confirmLive, setConfirmLive] = useState(false);
 const live = !settings || settings.delivery.mode === 'ses';

 const baseUrl = settings?.delivery.publicUrl ?? 'https://newsletter.cmdanigeria.org';

 const snippets: Record<'curl' | 'node' | 'python' | 'php' | 'go' | 'dotnet' | 'laravel', { title: string; code: string }> = {
  curl: {
   title: 'cURL (Terminal / Bash)',
   code: `curl -X POST '${baseUrl}/api/v1/send' \\
  -H 'Content-Type: application/json' \\
  -H 'X-API-Key: YOUR_TRANSACTIONAL_API_KEY' \\
  -d '{
    "to": "doctor@cmdanigeria.org",
    "subject": "CMDA Portal Notification: Hello {{first_name}}",
    "html": "<h2>Welcome to CMDA Nigeria</h2><p>Hello {{first_name}}, your verification code is <b>{{code}}</b>.</p>",
    "variables": {
      "first_name": "Adaeze",
      "code": "849201"
    },
    "attachments": [
      {
        "filename": "receipt.pdf",
        "contentType": "application/pdf",
        "content": "JVBERi0xLjQK..."
      }
    ],
    "idempotencyKey": "evt_reg_\${RANDOM}"
  }'`
  },

  node: {
   title: 'Node.js / TypeScript (Native Fetch or Axios)',
   code: `// Node.js 18+ / Next.js / NestJS / Express
import crypto from 'node:crypto';

async function sendEmail() {
  const apiKey = process.env.CMDA_DISPATCH_API_KEY || 'YOUR_TRANSACTIONAL_API_KEY';

  const response = await fetch('${baseUrl}/api/v1/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': apiKey,
    },
    body: JSON.stringify({
      to: 'doctor@cmdanigeria.org',
      subject: 'CMDA Portal Notification: Hello {{first_name}}',
      html: '<h2>Welcome to CMDA Nigeria</h2><p>Hello {{first_name}}, your code is <b>{{code}}</b>.</p>',
      variables: {
        first_name: 'Adaeze',
        code: '849201',
      },
      // Optional: up to 5 base64 files, 5 MB total decoded
      // attachments: [{ filename: 'receipt.pdf', contentType: 'application/pdf', content: fs.readFileSync('receipt.pdf').toString('base64') }],
      idempotencyKey: crypto.randomUUID(), // Unique per business event
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(\`Dispatch failed (\${response.status}): \${errorData.message}\`);
  }

  const result = await response.json();
  console.log('Queued message ID:', result.id); // e.g. "b7e289... status: queued"
  return result;
}

sendEmail().catch(console.error);`
  },

  python: {
   title: 'Python (requests / httpx)',
   code: `# Python 3
import os
import uuid
import requests

API_KEY = os.getenv("CMDA_DISPATCH_API_KEY", "YOUR_TRANSACTIONAL_API_KEY")
ENDPOINT = "${baseUrl}/api/v1/send"

payload = {
    "to": "doctor@cmdanigeria.org",
    "subject": "CMDA Portal Notification: Hello {{first_name}}",
    "html": "<h2>Welcome to CMDA Nigeria</h2><p>Hello {{first_name}}, your code is <b>{{code}}</b>.</p>",
    "variables": {
        "first_name": "Adaeze",
        "code": "849201"
    },
    # Optional: up to 5 base64 files, 5 MB total decoded
    # "attachments": [{"filename": "receipt.pdf", "contentType": "application/pdf", "content": base64.b64encode(open("receipt.pdf", "rb").read()).decode()}],
    "idempotencyKey": str(uuid.uuid4())
}

headers = {
    "Content-Type": "application/json",
    "X-API-Key": API_KEY
}

response = requests.post(ENDPOINT, json=payload, headers=headers, timeout=10)

if response.status_code == 200:
    print("Email successfully queued:", response.json())
else:
    print(f"Failed with HTTP {response.status_code}: {response.text}")`
  },

  php: {
   title: 'PHP (Vanilla cURL)',
   code: `<?php
// Pure PHP
$apiKey = getenv('CMDA_DISPATCH_API_KEY') ?: 'YOUR_TRANSACTIONAL_API_KEY';

$payload = [
    'to' => 'doctor@cmdanigeria.org',
    'subject' => 'CMDA Portal Notification: Hello {{first_name}}',
    'html' => '<h2>Welcome to CMDA Nigeria</h2><p>Hello {{first_name}}, your code is <b>{{code}}</b>.</p>',
    'variables' => [
        'first_name' => 'Adaeze',
        'code' => '849201'
    ],
    'idempotencyKey' => bin2hex(random_bytes(16))
];

$ch = curl_init('${baseUrl}/api/v1/send');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($payload),
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'X-API-Key: ' . $apiKey
    ],
    CURLOPT_TIMEOUT => 10
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($httpCode === 200) {
    echo "Message queued: " . $response . "\\n";
} else {
    echo "Error ($httpCode): " . $response . "\\n";
}
?>`
  },

  laravel: {
   title: 'PHP / Laravel (Http Client)',
   code: `use Illuminate\\Support\\Facades\\Http;
use Illuminate\\Support\\Str;

$response = Http::withHeaders([
    'X-API-Key' => config('services.cmda_email.key'),
])->post('${baseUrl}/api/v1/send', [
    'to' => $user->email,
    'subject' => 'CMDA Portal: Hello {{first_name}}',
    'html' => view('emails.welcome', ['code' => $code])->render(),
    'variables' => [
        'first_name' => $user->first_name,
        'code' => $code,
    ],
    'idempotencyKey' => (string) Str::uuid(),
]);

if ($response->successful()) {
    $messageId = $response->json('id');
    \\Log::info("CMDA Email queued with ID: {$messageId}");
}`
  },

  go: {
   title: 'Go (net/http)',
   code: `package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"
)

func main() {
	payload := map[string]interface{}{
		"to":             "doctor@cmdanigeria.org",
		"subject":        "CMDA Portal Notification: Hello {{first_name}}",
		"html":           "<h2>Welcome</h2><p>Your code is <b>{{code}}</b>.</p>",
		"variables":      map[string]string{"first_name": "Adaeze", "code": "849201"},
		"idempotencyKey": fmt.Sprintf("evt_%d", time.Now().UnixNano()),
	}

	body, _ := json.Marshal(payload)
	req, _ := http.NewRequest("POST", "${baseUrl}/api/v1/send", bytes.NewBuffer(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-API-Key", "YOUR_TRANSACTIONAL_API_KEY")

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		panic(err)
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(resp.Body)
	fmt.Printf("HTTP Status %s: %s\\n", resp.Status, string(respBody))
}`
  },

  dotnet: {
   title: 'C# / .NET 8 (HttpClient)',
   code: `using System.Net.Http.Json;

using var client = new HttpClient();
client.DefaultRequestHeaders.Add("X-API-Key", "YOUR_TRANSACTIONAL_API_KEY");

var payload = new {
    to = "doctor@cmdanigeria.org",
    subject = "CMDA Portal Notification: Hello {{first_name}}",
    html = "<h2>Welcome to CMDA Nigeria</h2><p>Hello {{first_name}}, code is <b>{{code}}</b>.</p>",
    variables = new { first_name = "Adaeze", code = "849201" },
    idempotencyKey = Guid.NewGuid().ToString()
};

var response = await client.PostAsJsonAsync("${baseUrl}/api/v1/send", payload);
var content = await response.Content.ReadAsStringAsync();

if (response.IsSuccessStatusCode) {
    Console.WriteLine($"Message Queued: {content}");
} else {
    Console.WriteLine($"Error ({response.StatusCode}): {content}");
}`
  }
 };

 async function runTest() {
  if (!testKey) {
   notify('Enter an API key to send a test', 'error');
   return;
  }
  setConfirmLive(false);
  setTesting(true);
  setTestResponse(null);
  const start = performance.now();
  try {
   let parsedVars = {};
   try { parsedVars = JSON.parse(testVars); } catch { throw new Error('Variables must be valid JSON'); }

   const res = await fetch(`${baseUrl}/api/v1/send`, {
    method: 'POST',
    headers: {
     'Content-Type': 'application/json',
     'X-API-Key': testKey.trim()
    },
    body: JSON.stringify({
     to: testTo.trim(),
     subject: testSubject,
     html: testHtml,
     variables: parsedVars,
     ...(testAttachments.length ? { attachments: serializeAttachments(testAttachments) } : {}),
     idempotencyKey: `sandbox_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    })
   });
   const timeMs = Math.round(performance.now() - start);
   const text = await res.text();
   setTestResponse({ status: res.status, body: text, timeMs });
   if (res.ok) notify(live ? 'Test email queued' : 'Test accepted. Dry run: nothing was sent');
   else notify(`The API returned an error (HTTP ${res.status})`, 'error');
  } catch (err) {
   setTestResponse({ status: 0, body: err instanceof Error ? err.message : 'Network error', timeMs: Math.round(performance.now() - start) });
   notify(err instanceof Error ? err.message : 'Test failed', 'error');
  } finally {
   setTesting(false);
  }
 }

 const ok = (status: number) => status >= 200 && status < 300;

 return (
  <div className="developer-hub">
   <PageHeader
    title="Developer API"
    description="Send transactional emails, like receipts and verification codes, from your website or app."
    actions={
     <Button icon={KeyRound} onClick={() => go('settings?tab=keys')}>
      Manage API keys
     </Button>
    }
   />

   <div className="metrics-grid four">
    <Stat icon={KeyRound} label="Authentication" value="X-API-Key" detail="Sent as a request header" />
    <Stat icon={Zap} label="Rate limit" value={`${number(120)} requests/min`} detail="Per API key" />
    <Stat icon={ShieldCheck} label="Duplicate protection" value="Idempotency key" detail="Retries with the same key are sent once" />
    <Stat icon={Paperclip} label="Attachments" value="Up to 5 files" detail="5 MB in total" />
   </div>

   <div className="api-reference">
    <section className="panel pad">
     <SectionHeader
      title="Single send endpoint"
      description="POST /api/v1/send · Queue one transactional email"
      action={<Badge tone="success">Production API</Badge>}
     />
     <p>
      Use this endpoint to send order confirmations, member receipts, password resets, welcome notes, or urgent notices from other platforms.
     </p>

     <SegmentedControl
      label="Code language"
      value={lang}
      onChange={setLang}
      options={[
       { id: 'curl', label: 'cURL / Shell' },
       { id: 'node', label: 'Node.js / TS' },
       { id: 'python', label: 'Python' },
       { id: 'php', label: 'PHP' },
       { id: 'laravel', label: 'Laravel' },
       { id: 'go', label: 'Go' },
       { id: 'dotnet', label: 'C# (.NET)' }
      ]}
     />

     <div className="code-toolbar">
      <span>{snippets[lang].title}</span>
      <Button
       small
       icon={Copy}
       onClick={async () => {
        try {
         await navigator.clipboard.writeText(snippets[lang].code);
         notify('Snippet copied');
        } catch {
         notify('Could not copy to clipboard', 'error');
        }
       }}
      >
       Copy snippet
      </Button>
     </div>
     <pre className="api-code">{snippets[lang].code}</pre>

     <h3>JSON request body</h3>
     <table className="product-table">
      <thead>
       <tr>
        <th>Field</th>
        <th>Type</th>
        <th>Required</th>
        <th>Description</th>
       </tr>
      </thead>
      <tbody>
       {[
        ['to', 'string', 'Yes', 'A valid recipient email address.'],
        ['subject', 'string', 'Yes', 'Subject line. Can contain merge tags such as {{first_name}} or {{invoice_no}}.'],
        ['html', 'string', 'Yes', 'HTML message content. Supports inline CSS styling and merge tags.'],
        ['variables', 'object', 'No', 'Key-value pairs that replace {{key}} tags in the subject and HTML.'],
        ['attachments', 'array', 'No', 'Up to 5 base64-encoded files (5 MB total decoded). Each item: { filename, contentType, content }.'],
        ['idempotencyKey', 'string', 'Yes', 'A unique ID for the event (8–100 characters). Retrying with the same key won’t send a second email.']
       ].map(r => (
        <tr key={r[0]}>
         <td><code>{r[0]}</code></td>
         <td><small>{r[1]}</small></td>
         <td><b>{r[2]}</b></td>
         <td>{r[3]}</td>
        </tr>
       ))}
      </tbody>
     </table>

     <h3>HTTP response codes</h3>
     <table className="product-table">
      <thead>
       <tr>
        <th>HTTP code</th>
        <th>Status</th>
        <th>Explanation</th>
       </tr>
      </thead>
      <tbody>
       {[
        ['200 OK', 'Success', 'The email was queued. Returns {"id": "uuid", "status": "queued"}.'],
        ['400 Bad Request', 'Validation error', 'Invalid email address, missing required fields, or the recipient is suppressed.'],
        ['401 Unauthorized', 'Authentication error', 'The X-API-Key header is missing, malformed, or revoked.'],
        ['409 Conflict', 'Idempotency conflict', 'This idempotencyKey was already used with a different subject, HTML, variables, or attachments.'],
        ['429 Too Many Requests', 'Rate limited', 'The key sent more than 120 requests this minute. Retry with exponential backoff.']
       ].map(r => (
        <tr key={r[0]}>
         <td><code>{r[0]}</code></td>
         <td><Badge tone={r[0].startsWith('2') ? 'success' : 'danger'}>{r[1]}</Badge></td>
         <td>{r[2]}</td>
        </tr>
       ))}
      </tbody>
     </table>
    </section>

    <aside className="panel pad api-notes">
     <Terminal size={22} />
     <h2>Try it: send a test</h2>
     <p>Check your API key from the browser without opening a terminal.</p>

     <Input
      label="API key"
      type="password"
      placeholder="Paste your api_... key"
      value={testKey}
      onChange={e => setTestKey(e.target.value)}
      required
     />
     <Input
      label="Recipient email"
      type="email"
      value={testTo}
      onChange={e => setTestTo(e.target.value)}
      hint="Defaults to your own address."
      required
     />
     <Input
      label="Subject line"
      value={testSubject}
      onChange={e => setTestSubject(e.target.value)}
      required
     />
     <Textarea
      label="HTML content"
      rows={3}
      className="code-input"
      value={testHtml}
      onChange={e => setTestHtml(e.target.value)}
      required
     />
     <Textarea
      label="Variables (JSON)"
      rows={3}
      className="code-input"
      value={testVars}
      onChange={e => setTestVars(e.target.value)}
     />
     <label className="field">
      <span>Attachments (optional, up to 5 files / 5 MB)</span>
      <input
       type="file"
       multiple
       onChange={async e => {
        const input = e.currentTarget;
        try {
         setTestAttachments(await readAttachmentFiles(input.files, testAttachments));
        } catch (err) {
         notify(err instanceof Error ? err.message : 'Could not attach file', 'error');
        } finally {
         input.value = '';
        }
       }}
      />
     </label>
     {testAttachments.length ? (
      <div className="row-actions">
       {testAttachments.map((att, idx) => (
        <span key={`${att.filename}-${idx}`} className="contact-tag">
         <Paperclip size={12} /> {att.filename} ({number(Math.max(1, Math.round(att.sizeBytes / 1024)))} KB)
         <button type="button" className="iconbtn" aria-label={`Remove ${att.filename}`} onClick={() => setTestAttachments(prev => prev.filter((_, i) => i !== idx))}>
          <X size={12} />
         </button>
        </span>
       ))}
      </div>
     ) : null}

     <div className="info-banner" role="note">
      {live ? <AlertTriangle size={17} /> : <ShieldCheck size={17} />}
      <span>{!settings ? 'Delivery mode unknown: this may send a real email.' : live ? 'Live: this sends a real email.' : 'Dry run: nothing is sent.'}</span>
     </div>

     <Button
      primary
      icon={testing ? undefined : Send}
      disabled={testing || !testKey || !testTo.trim()}
      onClick={() => live ? setConfirmLive(true) : void runTest()}
     >
      {testing ? 'Sending…' : 'Send test email'}
     </Button>

     {testResponse ? (
      <div className="sandbox-response">
       <div className="code-toolbar">
        <Badge tone={ok(testResponse.status) ? 'success' : 'danger'}>{testResponse.status ? `HTTP ${testResponse.status}` : 'Network error'}</Badge>
        <span>{number(testResponse.timeMs)} ms</span>
       </div>
       <pre className="api-code">{testResponse.body}</pre>
      </div>
     ) : null}

     <hr />

     <KeyRound size={20} />
     <h2>Need an API key?</h2>
     <p>Create a separate key for each app, such as staging and production, in Settings.</p>
     <Button icon={Plus} onClick={() => go('settings?tab=keys')}>
      Create API key
     </Button>
    </aside>
   </div>
   {confirmLive ? (
    <Confirm
     title="Send a real test email?"
     description={`Live sending is on. This sends a real email to ${testTo.trim()}.`}
     confirmLabel="Send test email"
     busy={testing}
     onClose={() => setConfirmLive(false)}
     onConfirm={() => void runTest()}
    />
   ) : null}
  </div>
 );
}
