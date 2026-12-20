import { useState } from 'react';
import { Send } from 'lucide-react';
import { RichText } from '../components/RichText';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface HttpSimInput {
  method: HttpMethod;
  path: string;
  query: string;
  accept: 'application/json' | 'text/html';
  hasAuth: boolean;
  body: string;
}

export interface HttpSimOutput {
  rawRequest: string;
  statusCode: number;
  statusText: string;
  rawResponse: string;
  encodedUrl: string;
  note: string;
}

export function buildSimulatedHttp(input: HttpSimInput): HttpSimOutput {
  const encodedQuery = input.query.trim()
    ? `?q=${encodeURIComponent(input.query.trim())}`
    : '';
  const fullPath = `${input.path}${encodedQuery}`;
  const hasBody = input.method === 'POST' || input.method === 'PUT' || input.method === 'PATCH';

  const reqLines = [
    `${input.method} ${fullPath} HTTP/1.1`,
    `Host: api.shop.vn`,
    `Accept: ${input.accept}`,
    `Accept-Encoding: br, gzip`,
  ];
  if (input.hasAuth) {
    reqLines.push(`Authorization: Bearer eyJhbGci...demo`);
  }
  if (hasBody) {
    reqLines.push(`Content-Type: application/json; charset=utf-8`);
    reqLines.push(`Content-Length: ${new TextEncoder().encode(input.body).length}`);
  }
  reqLines.push('');
  if (hasBody) reqLines.push(input.body);

  // Determine realistic status & response
  if ((input.method === 'POST' || input.method === 'DELETE' || input.method === 'PUT' || input.method === 'PATCH') && !input.hasAuth) {
    const rawResponse = [
      `HTTP/1.1 401 Unauthorized`,
      `Content-Type: application/json; charset=utf-8`,
      `WWW-Authenticate: Bearer realm="api.shop.vn"`,
      ``,
      `{"error":"unauthorized","message":"Cần gửi kèm header Authorization để thay đổi dữ liệu"}`,
    ].join('\n');
    return {
      rawRequest: reqLines.join('\n'),
      statusCode: 401,
      statusText: 'Unauthorized',
      rawResponse,
      encodedUrl: `https://api.shop.vn${fullPath}`,
      note: 'Hành động ghi/xóa yêu cầu xác thực → Server trả về `401 Unauthorized`. Hãy bật công tắc Authorization để thử lại!',
    };
  }

  let statusCode = 200;
  let statusText = 'OK';
  let respBody = '';

  if (input.method === 'GET') {
    if (input.accept === 'text/html') {
      respBody = `<!doctype html><html><body><h1>Kết quả: ${input.query || 'Tất cả sản phẩm'}</h1></body></html>`;
    } else {
      respBody = JSON.stringify(
        {
          query: input.query || null,
          items: [{ id: 101, name: 'Áo dài đỏ', price: 450000 }],
        },
        null,
        2
      );
    }
  } else if (input.method === 'POST') {
    statusCode = 201;
    statusText = 'Created';
    respBody = JSON.stringify({ id: 205, created: true, echo: input.body }, null, 2);
  } else if (input.method === 'DELETE') {
    statusCode = 204;
    statusText = 'No Content';
    respBody = '';
  } else {
    respBody = JSON.stringify({ id: 101, updated: true, method: input.method }, null, 2);
  }

  const respHeaders = [
    `HTTP/1.1 ${statusCode} ${statusText}`,
    ...(statusCode !== 204
      ? [
          `Content-Type: ${input.accept}; charset=utf-8`,
          `Content-Length: ${new TextEncoder().encode(respBody).length}`,
        ]
      : []),
    `Cache-Control: ${input.method === 'GET' ? 'public, max-age=60' : 'no-store'}`,
    ...(statusCode === 201 ? [`Location: /products/205`] : []),
    ``,
    ...(respBody ? [respBody] : []),
  ];

  const note =
    input.method === 'GET'
      ? `Content Negotiation: Bạn gửi Accept: ${input.accept} nên Server trả đúng định dạng đó.`
      : input.method === 'POST'
        ? 'POST tạo tài nguyên mới → trả mã `201 Created` kèm header `Location` chỉ tới tài nguyên vừa tạo.'
        : input.method === 'DELETE'
          ? 'DELETE xóa xong trả `204 No Content` với phần body rỗng để tiết kiệm băng thông.'
          : `${input.method} cập nhật tài nguyên thành công (200 OK).`;

  return {
    rawRequest: reqLines.join('\n'),
    statusCode,
    statusText,
    rawResponse: respHeaders.join('\n'),
    encodedUrl: `https://api.shop.vn${fullPath}`,
    note,
  };
}

export function HttpBuilderSim() {
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [path, setPath] = useState('/products');
  const [query, setQuery] = useState('áo dài đỏ');
  const [accept, setAccept] = useState<'application/json' | 'text/html'>('application/json');
  const [hasAuth, setHasAuth] = useState(true);
  const [body, setBody] = useState('{"name":"Tai nghe Bluetooth","price":490000}');

  const result = buildSimulatedHttp({ method, path, query, accept, hasAuth, body });

  return (
    <div className="card-framed p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
          <Send className="w-4 h-4 text-blue-500" />
          Mô phỏng trực quan: Bộ lắp ráp HTTP Request & Response thật (RFC 9110)
        </div>
        <span
          className={`font-mono-ui text-xs font-bold px-2.5 py-0.5 rounded-full border ${
            result.statusCode >= 400
              ? 'bg-[var(--accent-rose-soft)] border-rose-500 text-[var(--text-danger)]'
              : 'bg-[var(--accent-mint-soft)] border-emerald-500 text-[var(--text-success)]'
          }`}
        >
          {result.statusCode} {result.statusText}
        </span>
      </div>

      {/* Controls */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
            HTTP Method
          </label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as HttpMethod)}
            className="w-full px-3 py-1.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-ui text-xs text-[var(--ink-primary)]"
          >
            {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as HttpMethod[]).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
            Đường dẫn (Path)
          </label>
          <input
            type="text"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-ui text-xs text-[var(--ink-primary)]"
          />
        </div>

        <div>
          <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
            Từ khóa Query (tự mã hóa URL)
          </label>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="áo dài đỏ"
            className="w-full px-3 py-1.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-ui text-xs text-[var(--ink-primary)]"
          />
        </div>

        <div>
          <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
            Header Accept (Định dạng muốn nhận)
          </label>
          <select
            value={accept}
            onChange={(e) => setAccept(e.target.value as 'application/json' | 'text/html')}
            className="w-full px-3 py-1.5 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-ui text-xs text-[var(--ink-primary)]"
          >
            <option value="application/json">application/json (API)</option>
            <option value="text/html">text/html (Trang web)</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-ui">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={hasAuth}
            onChange={(e) => setHasAuth(e.target.checked)}
          />
          Đính kèm header <strong>Authorization: Bearer ...</strong>
        </label>
        <span className="text-[11px] text-[var(--ink-muted)] truncate max-w-full">
          URL sau mã hóa: <strong className="text-[var(--ink-primary)]">{result.encodedUrl}</strong>
        </span>
      </div>

      {(method === 'POST' || method === 'PUT' || method === 'PATCH') && (
        <div>
          <label className="block font-mono-ui text-[11px] text-[var(--ink-muted)] mb-1">
            Request Body (JSON gửi lên Server)
          </label>
          <input
            type="text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] font-mono-ui text-xs text-[var(--ink-primary)]"
          />
        </div>
      )}

      {/* Side-by-side raw HTTP wire frames */}
      <div className="grid md:grid-cols-2 gap-3">
        <div className="rounded-xl overflow-hidden border border-[var(--border-strong)]">
          <div className="px-3 py-1.5 bg-[var(--accent-blue-soft)] border-b border-[var(--border-subtle)] font-mono-ui text-[11px] font-bold text-[var(--ink-primary)]">
            ↗ RAW HTTP REQUEST (Client gửi đi)
          </div>
          <pre className="p-3 bg-[#0d1117] text-[#c9d1d9] font-mono-ui text-xs overflow-x-auto m-0 leading-relaxed min-h-[165px]">
            {result.rawRequest}
          </pre>
        </div>

        <div className="rounded-xl overflow-hidden border border-[var(--border-strong)]">
          <div className="px-3 py-1.5 bg-[var(--accent-mint-soft)] border-b border-[var(--border-subtle)] font-mono-ui text-[11px] font-bold text-[var(--ink-primary)]">
            ↙ RAW HTTP RESPONSE (Server trả về)
          </div>
          <pre className="p-3 bg-[#0d1117] text-[#c9d1d9] font-mono-ui text-xs overflow-x-auto m-0 leading-relaxed min-h-[165px]">
            {result.rawResponse}
          </pre>
        </div>
      </div>

      <div className="rounded-lg px-3.5 py-2 bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)] text-xs text-[var(--ink-primary)]">
        💡 <RichText text={result.note} />
      </div>
    </div>
  );
}
