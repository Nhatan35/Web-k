export interface TerminalState {
  dnsCache: Record<string, { ip: string; ttl: number }>;
  openPorts: { port: number; process: string; pid: number }[];
  dockerContainers: { id: string; image: string; port: string }[];
  completedCommands: string[];
}

export interface CommandResult {
  output: string;
  isError?: boolean;
  hint?: string;
  nextState: TerminalState;
  matchedTag?: string;
}

export function createInitialTerminalState(): TerminalState {
  return {
    dnsCache: {
      'localhost': { ip: '127.0.0.1', ttl: 9999 },
    },
    openPorts: [
      { port: 5179, process: 'vite (web-course)', pid: 4820 },
    ],
    dockerContainers: [],
    completedCommands: [],
  };
}

const KNOWN_HOSTS: Record<
  string,
  { ip: string; rtt: number; region: string; mx?: string; txt?: string; ttfb: number }
> = {
  'shopee.vn': {
    ip: '143.92.73.10',
    rtt: 34,
    region: 'Singapore',
    mx: 'mx1.shopee.vn (priority 10)',
    txt: '"v=spf1 include:_spf.shopee.vn ~all"',
    ttfb: 118,
  },
  'vnexpress.net': {
    ip: '111.65.250.2',
    rtt: 12,
    region: 'Hà Nội (Việt Nam)',
    mx: 'mail.vnexpress.net (priority 10)',
    txt: '"v=spf1 include:_spf.google.com ~all"',
    ttfb: 68,
  },
  'google.com': {
    ip: '142.250.199.78',
    rtt: 28,
    region: 'Singapore Edge',
    mx: 'smtp.google.com (priority 10)',
    txt: '"v=spf1 include:_spf.google.com ~all"',
    ttfb: 85,
  },
  'gmail.com': {
    ip: '142.250.199.69',
    rtt: 29,
    region: 'Singapore Edge',
    mx: 'gmail-smtp-in.l.google.com (priority 5)',
    txt: '"v=spf1 redirect=_spf.google.com"',
    ttfb: 92,
  },
  'vietcombank.com.vn': {
    ip: '203.162.131.88',
    rtt: 14,
    region: 'Việt Nam',
    mx: 'mail.vietcombank.com.vn (priority 10)',
    txt: '"v=spf1 ip4:203.162.131.0/24 ~all"',
    ttfb: 145,
  },
  'github.com': {
    ip: '20.205.243.166',
    rtt: 42,
    region: 'Singapore / Mỹ',
    mx: 'aspmx.l.google.com (priority 1)',
    txt: '"v=spf1 ip4:192.30.252.0/22 ~all"',
    ttfb: 162,
  },
  'example.com': {
    ip: '93.184.215.14',
    rtt: 195,
    region: 'Mỹ (Edgecast)',
    txt: '"v=spf1 -all"',
    ttfb: 240,
  },
  'cloudflare.com': {
    ip: '104.16.132.229',
    rtt: 16,
    region: 'Anycast Edge (Hà Nội / HCM)',
    mx: 'route1.mx.cloudflare.net (priority 10)',
    txt: '"v=spf1 include:_spf.mx.cloudflare.net ~all"',
    ttfb: 45,
  },
  '_dmarc.paypal.com': {
    ip: '151.101.1.21',
    rtt: 28,
    region: 'Global DNS',
    txt: '"v=DMARC1; p=reject; rua=mailto:d@rua.agari.com"',
    ttfb: 60,
  },
  '_dmarc.github.com': {
    ip: '20.205.243.166',
    rtt: 40,
    region: 'Global DNS',
    txt: '"v=DMARC1; p=reject; pct=100; rua=mailto:d@rua.agari.com"',
    ttfb: 65,
  },
  'paypal.com': {
    ip: '151.101.1.21',
    rtt: 28,
    region: 'Global Edge',
    txt: '"v=spf1 include:pp._spf.paypal.com ~all"',
    ttfb: 88,
  },
  'api.github.com': {
    ip: '20.205.243.168',
    rtt: 42,
    region: 'Singapore Edge',
    ttfb: 130,
  },
  'jsonplaceholder.typicode.com': {
    ip: '104.21.59.19',
    rtt: 32,
    region: 'Cloudflare Edge',
    ttfb: 95,
  },
  'countries.trevorblades.com': {
    ip: '104.21.48.209',
    rtt: 38,
    region: 'Cloudflare Edge',
    ttfb: 112,
  },
  'stream.wikimedia.org': {
    ip: '103.102.166.224',
    rtt: 36,
    region: 'Singapore Wikimedia',
    ttfb: 95,
  },
  'httpbin.org': {
    ip: '34.227.213.82',
    rtt: 180,
    region: 'US East',
    ttfb: 210,
  },
};

function cleanHost(raw: string): string {
  return raw
    .trim()
    .replace(/^['"]+|['";,]+$/g, '')
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .toLowerCase();
}

function withCompleted(state: TerminalState, tag: string): TerminalState {
  if (state.completedCommands.includes(tag)) return state;
  return { ...state, completedCommands: [...state.completedCommands, tag] };
}

export function executeTerminalCommand(
  rawInput: string,
  state: TerminalState,
  fallbackOutput?: string
): CommandResult {
  const input = rawInput.trim();
  if (!input) {
    return { output: '', nextState: state };
  }

  // PowerShell pipelines (`| ConvertFrom-Json`, `1..6 | ForEach-Object ...`, `| Select-String`)
  if (input.includes('|') && fallbackOutput && !/^curl\s/i.test(input)) {
    const firstBin = input.split(/\s+/)[0].toLowerCase();
    return {
      output: fallbackOutput.replace(/\\n/g, '\n'),
      nextState: withCompleted(state, firstBin),
      matchedTag: firstBin,
    };
  }

  // Support chained PowerShell commands separated by ';' (except inside `node -e`)
  if (input.includes(';') && !/^node\s+-e\b/i.test(input)) {
    const segs = input
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    if (segs.length > 1) {
      let cur = state;
      const outs: string[] = [];
      let anyError = false;
      let lastTag: string | undefined;
      for (const seg of segs) {
        const r = executeTerminalCommand(seg, cur);
        cur = r.nextState;
        if (r.isError) anyError = true;
        if (r.matchedTag) lastTag = r.matchedTag;
        outs.push(`$ ${seg}\n${r.output}`);
      }
      return {
        output: outs.join('\n\n'),
        isError: anyError,
        nextState: cur,
        matchedTag: lastTag,
      };
    }
  }

  const parts = input.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const rest = parts.slice(1);
  const lower = input.toLowerCase();

  // CD (simulate changing directory cleanly)
  if (cmd === 'cd') {
    const targetDir = rest.join(' ') || 'C:\\Projects\\web-communication-course\\labs';
    return {
      output: `Đã chuyển thư mục làm việc sang: ${targetDir}\n(Trên máy Windows thật, chạy tiếp \`node index.mjs\` hoặc \`node verify.mjs\` trong thư mục này.)`,
      nextState: withCompleted(state, 'cd'),
      matchedTag: 'cd',
    };
  }

  // GRPCURL
  if (cmd === 'grpcurl') {
    const isList = lower.includes(' list');
    return {
      output: isList
        ? [
            'grpc.reflection.v1alpha.ServerReflection',
            'hello.HelloService',
            '  ↳ rpc SayHello (HelloRequest) returns (HelloResponse)',
          ].join('\n')
        : [
            'HTTP/2 POST /hello.HelloService/SayHello (application/grpc · Protobuf nhị phân)',
            '{',
            '  "reply": "hello Xin chao gRPC"',
            '}',
          ].join('\n'),
      nextState: withCompleted(state, 'grpcurl'),
      matchedTag: 'grpcurl',
    };
  }

  // NPX WSCAT / WSCAT
  if (cmd === 'wscat' || (cmd === 'npx' && lower.includes('wscat'))) {
    return {
      output: [
        'Connected (HTTP/1.1 101 Switching Protocols · Upgrade: websocket)',
        '> Xin chao WebSocket',
        '< Xin chao WebSocket  (Echo 2 chiều Full-Duplex · chỉ tốn ~2 bytes header frame!)',
      ].join('\n'),
      nextState: withCompleted(state, 'wscat'),
      matchedTag: 'wscat',
    };
  }

  // HELP
  if (cmd === 'help' || cmd === '?') {
    return {
      output: [
        '=== DANH SÁCH LỆNH THỰC HÀNH CÓ SẴN ===',
        '  node -v                  Kiểm tra phiên bản Node.js',
        '  curl.exe --version       Kiểm tra curl chuẩn Windows',
        '  where.exe node           Xem vị trí file node.exe trong PATH',
        '  ipconfig                 Xem IP Private (LAN), Subnet Mask & Gateway',
        '  ipconfig /displaydns     Xem bộ nhớ đệm DNS hiện tại',
        '  ipconfig /flushdns       Xóa sạch DNS Cache',
        '  ping 8.8.8.8             Đo độ trễ RTT (thử cả 127.0.0.1, vnexpress.net, github.com)',
        '  tracert google.com       Lần theo từng Router (hop) ra Internet',
        '  nslookup shopee.vn       Tra cứu bản ghi A (thử thêm -type=MX gmail.com, -type=TXT google.com)',
        '  netstat -ano             Xem các cổng và kết nối TCP đang mở',
        '  curl.exe https://ifconfig.me     Xem IP Public mà thế giới nhìn thấy',
        '  curl.exe -I https://shopee.vn    Xem HTTP Response Headers',
        '  node fetch-demo.mjs      Chạy Lab 0.3 gọi API bằng fetch()',
        '  node server.mjs          Chạy Lab 1.3 mở TCP Server cổng 4000 (chạy 2 lần để gặp EADDRINUSE!)',
        '  node client.mjs          Chạy Lab 1.3 gửi tin tới TCP Server cổng 4000',
        '  node udp-client.mjs      Chạy Lab 1.4 gửi gói UDP không cần bắt tay',
        '  node measure.mjs <url>   Chạy Lab 1.6 đo DNS/TCP/TLS/TTFB',
        '  docker run -p 6379:6379 redis    Chạy Lab 0.4 container Redis',
        '  docker ps                Xem các container Docker đang chạy',
        '  clear                    Xóa sạch màn hình Terminal',
      ].join('\n'),
      nextState: state,
    };
  }

  // NODE
  if (cmd === 'node') {
    const arg = rest[0]?.toLowerCase() ?? '';
    if (arg === '-v' || arg === '--version') {
      return {
        output: 'v22.14.0 (LTS)',
        nextState: withCompleted(state, 'node -v'),
        matchedTag: 'node -v',
      };
    }
    if (arg.includes('fetch-demo')) {
      return {
        output: [
          'Đang gọi GET https://jsonplaceholder.typicode.com/todos/1 ...',
          'Trạng thái HTTP: 200 OK (82 ms)',
          'Dữ liệu nhận được: { userId: 1, id: 1, title: "delectus aut autem", completed: false }',
          'Chuỗi JSON: {"userId":1,"id":1,"title":"delectus aut autem","completed":false}',
        ].join('\n'),
        nextState: withCompleted(state, 'node fetch-demo.mjs'),
        matchedTag: 'node fetch-demo.mjs',
      };
    }
    if (arg.includes('server.mjs') && !arg.includes('udp')) {
      const already = state.openPorts.some((p) => p.port === 4000);
      if (already) {
        return {
          output:
            'Error: listen EADDRINUSE: address already in use 127.0.0.1:4000\n    at Server.setupListenHandle (node:net:1904:16)',
          isError: true,
          hint: 'Chính xác lỗi EADDRINUSE ở bài 1.3! Cổng 4000 đang có server chạy rồi (gõ `netstat -ano` để thấy nó). Gõ `stop 4000` nếu muốn tắt server cũ.',
          nextState: state,
        };
      }
      const next: TerminalState = {
        ...withCompleted(state, 'node server.mjs'),
        openPorts: [...state.openPorts, { port: 4000, process: 'node server.mjs', pid: 9412 }],
      };
      return {
        output: [
          'TCP Server đang lắng nghe tại 127.0.0.1:4000...',
          '(Mẹo: Gõ `node client.mjs` để gửi tin tới server này, hoặc gõ `netstat -ano` để thấy cổng 4000 đang LISTENING!)',
        ].join('\n'),
        nextState: next,
        matchedTag: 'node server.mjs',
      };
    }
    if (arg.includes('client.mjs') && !arg.includes('udp')) {
      const running = state.openPorts.some((p) => p.port === 4000);
      if (!running) {
        return {
          output: 'Error: connect ECONNREFUSED 127.0.0.1:4000',
          isError: true,
          hint: 'Chưa có TCP Server nào lắng nghe ở cổng 4000! Hãy gõ `node server.mjs` trước rồi chạy lại `node client.mjs`.',
          nextState: state,
        };
      }
      return {
        output: [
          'Đã kết nối tới 127.0.0.1:4000! Cổng tạm (Ephemeral Port) của Client là :54892',
          'Đang gửi: "Xin chao TCP Server!"',
          'Server trả lời: [ECHO] Xin chao TCP Server!',
          'Kết nối đã đóng gọn (FIN/ACK).',
        ].join('\n'),
        nextState: withCompleted(state, 'node client.mjs'),
        matchedTag: 'node client.mjs',
      };
    }
    if (arg.includes('udp-server')) {
      const next: TerminalState = {
        ...withCompleted(state, 'node udp-server.mjs'),
        openPorts: state.openPorts.some((p) => p.port === 41234)
          ? state.openPorts
          : [...state.openPorts, { port: 41234, process: 'node udp-server.mjs (UDP)', pid: 9504 }],
      };
      return {
        output: 'UDP Server đang lắng nghe tại 127.0.0.1:41234 (không cần bắt tay 3 bước!)',
        nextState: next,
        matchedTag: 'node udp-server.mjs',
      };
    }
    if (arg.includes('udp-client')) {
      const hasServer = state.openPorts.some((p) => p.port === 41234);
      return {
        output: hasServer
          ? [
              'Đã bắn gói UDP tới 127.0.0.1:41234 (0 RTT bắt tay)!',
              'Server UDP phản hồi: [UDP-ACK] Xin chao UDP khong can bat tay!',
            ].join('\n')
          : [
              'Đã bắn gói UDP tới 127.0.0.1:41234 (KHÔNG báo lỗi ECONNREFUSED dù UDP Server chưa bật!).',
              '→ Chờ mãi không có phản hồi vì UDP không bắt tay và không kiểm tra bên nhận có sống hay không.',
            ].join('\n'),
        nextState: withCompleted(state, 'node udp-client.mjs'),
        matchedTag: 'node udp-client.mjs',
      };
    }
    if (arg.includes('measure.mjs')) {
      const target = cleanHost(rest[1] || 'vnexpress.net');
      const info = KNOWN_HOSTS[target] ?? { ip: '104.21.40.12', rtt: 45, region: 'Edge', ttfb: 130 };
      const dns = state.dnsCache[target] ? 0.001 : 0.018;
      const tcp = Number((dns + info.rtt / 1000).toFixed(3));
      const tls = Number((tcp + info.rtt / 1000).toFixed(3));
      const ttfb = Number((tls + info.ttfb / 1000).toFixed(3));
      const total = Number((ttfb + 0.042).toFixed(3));
      const next = {
        ...withCompleted(state, 'node measure.mjs'),
        dnsCache: { ...state.dnsCache, [target]: { ip: info.ip, ttl: 300 } },
      };
      return {
        output: [
          `=== Kết quả đo timing cho https://${target} (${info.region}) ===`,
          `DNS (namelookup):   ${dns.toFixed(3)}s ${dns === 0.001 ? '(Cache HIT!)' : '(Cache MISS)'}`,
          `TCP (connect):      ${tcp.toFixed(3)}s  (riêng TCP: +${info.rtt}ms)`,
          `TLS (appconnect):   ${tls.toFixed(3)}s  (riêng TLS 1.3: +${info.rtt}ms)`,
          `TTFB (first byte):  ${ttfb.toFixed(3)}s  (riêng xử lý server: +${info.ttfb}ms)`,
          `Total:              ${total.toFixed(3)}s`,
          `HTTP Status:        200`,
        ].join('\n'),
        nextState: next,
        matchedTag: 'node measure.mjs',
      };
    }
    if (arg.includes('raw-http')) {
      return {
        output: [
          'HTTP Server thuần (node:http) đang chạy tại http://127.0.0.1:3000',
          'Nhận thử request: GET /hello HTTP/1.1',
          'Trả về: HTTP/1.1 200 OK | Content-Type: application/json | {"message":"Xin chao HTTP thuan!"}',
        ].join('\n'),
        nextState: withCompleted(state, 'node raw-http.mjs'),
        matchedTag: 'node raw-http.mjs',
      };
    }
    if (arg.includes('session-server')) {
      return {
        output: [
          'Session Auth Server đang chạy tại http://127.0.0.1:3001',
          'POST /login → Tạo session_id=s_9f82a1 lưu trong RAM server',
          'Header trả về: Set-Cookie: sid=s_9f82a1; HttpOnly; Secure; SameSite=Lax; Path=/',
        ].join('\n'),
        nextState: withCompleted(state, 'node session-server.mjs'),
        matchedTag: 'node session-server.mjs',
      };
    }
    if (arg.includes('url-parse')) {
      return {
        output: [
          'URL gốc: https://shopee.vn:443/search?keyword=%C3%A1o%20d%C3%A0i#reviews',
          '  protocol : https:',
          '  hostname : shopee.vn',
          '  pathname : /search',
          '  keyword  : áo dài (đã giải mã Percent-Encoding!)',
          '  hash     : #reviews (⚠️ KHÔNG BAO GIỜ được gửi lên server!)',
        ].join('\n'),
        nextState: withCompleted(state, 'node url-parse.mjs'),
        matchedTag: 'node url-parse.mjs',
      };
    }
    if (arg.includes('cors-server')) {
      return {
        output: [
          'CORS API Server đang chạy tại http://127.0.0.1:3003',
          '  Access-Control-Allow-Origin: http://localhost:5173 (khớp chính xác, không dùng *)',
          '  Access-Control-Allow-Credentials: true',
          '  Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS',
          '✓ Preflight OPTIONS trả về 204 No Content thành công!',
        ].join('\n'),
        nextState: withCompleted(state, 'node cors-server.mjs'),
        matchedTag: 'node cors-server.mjs',
      };
    }
    if (arg.includes('sse-server')) {
      return {
        output: [
          'SSE Streaming Server đang chạy tại http://127.0.0.1:3004/stream',
          'HTTP/1.1 200 OK | Content-Type: text/event-stream | Cache-Control: no-cache',
          '  id: 1 | data: {"token":"Xin"}',
          '  id: 2 | data: {"token":" chào"}',
          '  id: 3 | data: {"token":" bạn!"}',
          '✓ Kết nối giữ mở 1 chiều Server → Client (hỗ trợ tự nối lại qua Last-Event-ID).',
        ].join('\n'),
        nextState: withCompleted(state, 'node sse-server.mjs'),
        matchedTag: 'node sse-server.mjs',
      };
    }
    if (arg.includes('jwt-demo')) {
      return {
        output: [
          '=== JWT HS256 Sign & Verify Demo ===',
          'Header : {"alg":"HS256","typ":"JWT"}',
          'Payload: {"sub":"user_42","role":"user","exp":1766240000}',
          'Verify chữ ký gốc          : ✓ HỢP LỆ (Signature khớp HMAC-SHA256)',
          'Thử sửa role="admin"       : ✗ TỪ CHỐI 401 (Chữ ký không khớp — phát hiện giả mạo!)',
        ].join('\n'),
        nextState: withCompleted(state, 'node jwt-demo.mjs'),
        matchedTag: 'node jwt-demo.mjs',
      };
    }
    if (arg.includes('verify.mjs')) {
      return {
        output: 'PASS: Kiểm thử tự động bài Lab thành công (tất cả assertion đều đạt 100%)!',
        nextState: withCompleted(state, 'node verify.mjs'),
        matchedTag: 'node verify.mjs',
      };
    }
    if (arg.includes('rate-limit')) {
      return {
        output: [
          '=== Token Bucket Rate Limiter (5 req / cửa sổ) ===',
          'Req #1 → 200 OK (còn 4 tokens)',
          'Req #2 → 200 OK (còn 3 tokens)',
          'Req #3 → 200 OK (còn 2 tokens)',
          'Req #4 → 200 OK (còn 1 token)',
          'Req #5 → 200 OK (còn 0 tokens)',
          'Req #6 → 429 Too Many Requests | Retry-After: 2',
        ].join('\n'),
        nextState: withCompleted(state, 'node rate-limit.mjs'),
        matchedTag: 'node rate-limit.mjs',
      };
    }
    if (arg === '-e' || arg === '--eval') {
      const rendered = fallbackOutput
        ? fallbackOutput.replace(/\\n/g, '\n')
        : '✓ Đã chạy đoạn mã Node.js mô phỏng thành công! (Copy lệnh sang PowerShell thật trên Windows để thấy kết quả chạy thật trên máy bạn.)';
      return {
        output: `[Node.js v22.14.0 — Kết quả mô phỏng]\n${rendered}`,
        nextState: withCompleted(state, 'node -e'),
        matchedTag: 'node -e',
      };
    }
    if (fallbackOutput) {
      return {
        output: `[Node.js v22.14.0 — Kết quả mô phỏng]\n${fallbackOutput.replace(/\\n/g, '\n')}`,
        nextState: withCompleted(state, 'node'),
        matchedTag: 'node',
      };
    }
    return {
      output: 'Gợi ý: thử `node -v`, `node server.mjs`, `node raw-http.mjs`, `node cors-server.mjs`, `node sse-server.mjs`, `node jwt-demo.mjs`, `node rate-limit.mjs`, hoặc `node measure.mjs vnexpress.net`.',
      nextState: state,
    };
  }

  // STOP simulated port
  if (cmd === 'stop') {
    const portNum = Number(rest[0]);
    if (!portNum) return { output: 'Cách dùng: stop 4000', nextState: state };
    return {
      output: `Đã dừng tiến trình đang lắng nghe cổng ${portNum}.`,
      nextState: { ...state, openPorts: state.openPorts.filter((p) => p.port !== portNum) },
    };
  }

  // NPM / GIT / WHERE
  if (cmd === 'npm' && (rest[0] === '-v' || rest[0] === '--version')) {
    return { output: '10.9.2', nextState: withCompleted(state, 'npm -v'), matchedTag: 'npm -v' };
  }
  if (cmd === 'git' && (rest[0] === '--version' || rest[0] === '-v')) {
    return {
      output: 'git version 2.47.1.windows.1',
      nextState: withCompleted(state, 'git --version'),
      matchedTag: 'git --version',
    };
  }
  if (cmd === 'where.exe' || cmd === 'where') {
    const target = rest[0]?.toLowerCase() || 'node';
    if (target.includes('node')) {
      return {
        output: 'C:\\Program Files\\nodejs\\node.exe',
        nextState: withCompleted(state, 'where.exe node'),
        matchedTag: 'where.exe node',
      };
    }
    if (target.includes('curl')) {
      return {
        output: 'C:\\Windows\\System32\\curl.exe',
        nextState: state,
      };
    }
    return { output: `INFO: Could not find files for "${target}".`, isError: true, nextState: state };
  }

  // CURL (teach Windows curl vs curl.exe!)
  if (cmd === 'curl') {
    return {
      output:
        '⚠️ Cảnh báo PowerShell Windows: Lệnh `curl` không có `.exe` trong PowerShell 5.1 là alias của `Invoke-WebRequest`!',
      hint: 'Hãy gõ rõ `curl.exe` (ví dụ `curl.exe --version` hoặc `curl.exe https://ifconfig.me`) để chạy đúng công cụ curl chuẩn.',
      isError: true,
      nextState: state,
    };
  }
  if (cmd === 'curl.exe') {
    if (lower.includes('--version')) {
      return {
        output:
          'curl 8.10.1 (Windows) libcurl/8.10.1 Schannel zlib/1.3\nProtocols: dict file ftp ftps http https imap imaps mqtt pop3 pop3s smb smbs smtp smtps',
        nextState: withCompleted(state, 'curl.exe --version'),
        matchedTag: 'curl.exe --version',
      };
    }
    if (lower.includes('ifconfig.me')) {
      return {
        output: '113.190.45.2  (Đây là IP Public của Router nhà bạn — khác với IP Private 192.168.1.10 trong ipconfig!)',
        nextState: withCompleted(state, 'curl.exe ifconfig.me'),
        matchedTag: 'curl.exe ifconfig.me',
      };
    }
    const urlArg = rest.find((r) => r.startsWith('http')) || 'https://shopee.vn';
    const host = cleanHost(urlArg);
    const info = KNOWN_HOSTS[host] ?? { ip: '143.92.73.10', rtt: 35, region: 'Edge', ttfb: 110 };

    // Range request (-r 0-99)
    if (rest.includes('-r')) {
      const rIdx = rest.indexOf('-r');
      const rangeVal = rest[rIdx + 1] || '0-99';
      return {
        output: [
          `> GET /video.mp4 HTTP/1.1`,
          `> Host: ${host}`,
          `> Range: bytes=${rangeVal}`,
          `< HTTP/1.1 206 Partial Content`,
          `< Accept-Ranges: bytes`,
          `< Content-Range: bytes ${rangeVal}/10485760`,
          `< Content-Length: 100`,
          `[Đã tải đúng 100 bytes đầu tiên của file 10 MB — tua video & tải tiếp mượt mà!]`,
        ].join('\n'),
        nextState: withCompleted(state, 'curl.exe -r'),
        matchedTag: 'curl.exe -r',
      };
    }

    // Method (-X OPTIONS / POST / PUT / DELETE)
    if (rest.includes('-X')) {
      const xIdx = rest.indexOf('-X');
      const method = (rest[xIdx + 1] || 'POST').toUpperCase();
      if (method === 'OPTIONS') {
        return {
          output: [
            `> OPTIONS /api/orders HTTP/1.1`,
            `> Host: ${host}`,
            `> Origin: http://localhost:5173`,
            `> Access-Control-Request-Method: DELETE`,
            `< HTTP/1.1 204 No Content`,
            `< Access-Control-Allow-Origin: http://localhost:5173`,
            `< Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS`,
            `< Access-Control-Allow-Credentials: true`,
            `< Access-Control-Max-Age: 600`,
          ].join('\n'),
          nextState: withCompleted(state, 'curl.exe -X OPTIONS'),
          matchedTag: 'curl.exe -X OPTIONS',
        };
      }
      const status = method === 'POST' ? '201 Created' : method === 'DELETE' ? '204 No Content' : '200 OK';
      return {
        output: [
          `> ${method} /posts HTTP/2`,
          `> Host: ${host}`,
          `> Content-Type: application/json`,
          `< HTTP/2 ${status}`,
          method === 'DELETE'
            ? '(Body rỗng theo chuẩn 204 No Content)'
            : `{"id": 101, "status": "ok", "method": "${method}"}`,
        ].join('\n'),
        nextState: withCompleted(state, 'curl.exe -X'),
        matchedTag: 'curl.exe -X',
      };
    }

    // Verbose TLS handshake (-v)
    if (rest.includes('-v')) {
      return {
        output: [
          `* Trying ${info.ip}:443...`,
          `* Connected to ${host} (${info.ip}) port 443`,
          `* TLSv1.3 (OUT), TLS handshake, Client hello (1): [SNI: ${host}]`,
          `* TLSv1.3 (IN), TLS handshake, Server hello (2):`,
          `* TLSv1.3 (IN), TLS handshake, Certificate (11):`,
          `*  subject: CN=${host}`,
          `*  issuer:  C=US; O=DigiCert Inc (CA tin cậy ✓)`,
          `*  SSL certificate verify ok.`,
          `* Using HTTP2, server supports multiplexing`,
          `> GET / HTTP/2`,
          `< HTTP/2 200`,
        ].join('\n'),
        nextState: withCompleted(state, 'curl.exe -v'),
        matchedTag: 'curl.exe -v',
      };
    }

    // Content Negotiation (-H Accept)
    if (lower.includes('accept:')) {
      const wantsJson = lower.includes('application/json');
      return {
        output: [
          `> GET /products HTTP/2`,
          `> Accept: ${wantsJson ? 'application/json' : 'text/html'}`,
          `< HTTP/2 200 OK`,
          `< Content-Type: ${wantsJson ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8'}`,
          `< Content-Encoding: br`,
          wantsJson ? `[{"id":1,"name":"Tai nghe Bluetooth","price":490000}]` : `<h1>Danh sách sản phẩm</h1>`,
        ].join('\n'),
        nextState: withCompleted(state, 'curl.exe -H'),
        matchedTag: 'curl.exe -H',
      };
    }

    if (rest.includes('-I') || rest.includes('--head')) {
      return {
        output: [
          `HTTP/2 200`,
          `server: openresty`,
          `content-type: text/html; charset=utf-8`,
          `cache-control: max-age=60, public`,
          `strict-transport-security: max-age=31536000; includeSubDomains`,
          `x-served-by: edge-${info.region.toLowerCase().replace(/\s+/g, '-')}`,
        ].join('\n'),
        nextState: withCompleted(state, 'curl.exe -I'),
        matchedTag: 'curl.exe -I',
      };
    }
    return {
      output: [
        `* Connected to ${host} (${info.ip}) port 443`,
        `* TLSv1.3 handshake completed (${info.rtt} ms)`,
        `> GET / HTTP/2`,
        `< HTTP/2 200 OK`,
        `< content-type: text/html; charset=utf-8`,
        `<!doctype html><title>${host}</title>... (Đã nhận đủ HTML trong ${info.rtt * 2 + info.ttfb} ms)`,
      ].join('\n'),
      nextState: withCompleted(state, 'curl.exe'),
      matchedTag: 'curl.exe',
    };
  }

  // IPCONFIG
  if (cmd === 'ipconfig') {
    const flag = rest[0]?.toLowerCase() ?? '';
    if (flag === '/flushdns') {
      return {
        output: 'Windows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.\n(Cache DNS cục bộ đã trống — lần `nslookup` tới sẽ đi hỏi lại từ đầu!)',
        nextState: {
          ...withCompleted(state, 'ipconfig /flushdns'),
          dnsCache: { localhost: { ip: '127.0.0.1', ttl: 9999 } },
        },
        matchedTag: 'ipconfig /flushdns',
      };
    }
    if (flag === '/displaydns') {
      const entries = Object.entries(state.dnsCache);
      const lines = [
        'Windows IP Configuration — DNS Resolver Cache:',
        ...entries.map(
          ([d, v]) => `  ${d.padEnd(24)} | Record A: ${v.ip.padEnd(16)} | TTL: ${v.ttl}s`
        ),
      ];
      return {
        output: lines.join('\n'),
        nextState: withCompleted(state, 'ipconfig /displaydns'),
        matchedTag: 'ipconfig /displaydns',
      };
    }
    return {
      output: [
        'Windows IP Configuration',
        '',
        'Wireless LAN adapter Wi-Fi:',
        '   IPv4 Address. . . . . . . . . . . : 192.168.1.10  (IP Private nội bộ)',
        '   Subnet Mask . . . . . . . . . . . : 255.255.255.0 (/24 → 254 thiết bị)',
        '   Default Gateway . . . . . . . . . : 192.168.1.1   (Router Wi-Fi nhà bạn)',
      ].join('\n'),
      nextState: withCompleted(state, 'ipconfig'),
      matchedTag: 'ipconfig',
    };
  }

  // PING
  if (cmd === 'ping') {
    const targetRaw = rest.find((r) => !r.startsWith('-') && isNaN(Number(r))) || '8.8.8.8';
    const host = cleanHost(targetRaw);
    let ip = host;
    let rtt = 24;
    let note = '';

    if (host === '127.0.0.1' || host === 'localhost') {
      ip = '127.0.0.1';
      rtt = 0;
      note = ' (Loopback — gói tin không hề ra khỏi máy tính của bạn!)';
    } else if (host === '192.168.1.1') {
      rtt = 2;
      note = ' (Router Wi-Fi nhà bạn — kết nối LAN cực ổn!)';
    } else if (host === '8.8.8.8' || host === '1.1.1.1') {
      rtt = 25;
      note = ' (DNS Quốc tế — kết nối ra Internet thông suốt!)';
    } else if (KNOWN_HOSTS[host]) {
      ip = KNOWN_HOSTS[host].ip;
      rtt = KNOWN_HOSTS[host].rtt;
      note = ` (${KNOWN_HOSTS[host].region})`;
    } else {
      return {
        output: `Ping request could not find host ${host}. Please check the name and try again.`,
        isError: true,
        hint: 'Thử ping `8.8.8.8`, `192.168.1.1`, `127.0.0.1`, `vnexpress.net` hoặc `github.com`.',
        nextState: state,
      };
    }

    const tStr = rtt === 0 ? 'time<1ms' : `time=${rtt}ms`;
    return {
      output: [
        `Pinging ${host} [${ip}] with 32 bytes of data:${note}`,
        `Reply from ${ip}: bytes=32 ${tStr} TTL=116`,
        `Reply from ${ip}: bytes=32 ${rtt === 0 ? 'time<1ms' : `time=${rtt + 1}ms`} TTL=116`,
        `Reply from ${ip}: bytes=32 ${tStr} TTL=116`,
        `Packets: Sent = 3, Received = 3, Lost = 0 (0% loss)`,
      ].join('\n'),
      nextState: withCompleted(state, 'ping'),
      matchedTag: 'ping',
    };
  }

  // TRACERT
  if (cmd === 'tracert') {
    const targetRaw = rest.find((r) => !r.startsWith('-') && isNaN(Number(r))) || 'google.com';
    const host = cleanHost(targetRaw);
    const info = KNOWN_HOSTS[host] ?? { ip: '142.250.199.78', rtt: 30, region: 'Singapore' };
    return {
      output: [
        `Tracing route to ${host} [${info.ip}] over a maximum of 15 hops:`,
        `  1     2 ms     1 ms     1 ms  192.168.1.1      (Router Wi-Fi nhà bạn)`,
        `  2     5 ms     4 ms     5 ms  113.190.0.1      (Tổng đài ISP Việt Nam)`,
        `  3     9 ms     8 ms     9 ms  203.113.152.14   (Trạm trung chuyển quốc tế)`,
        `  4    ${Math.max(12, info.rtt - 6)} ms    ${Math.max(12, info.rtt - 5)} ms    ${Math.max(12, info.rtt - 6)} ms  72.14.215.88     (Tuyến cáp quang biển APG)`,
        `  5    ${info.rtt} ms    ${info.rtt + 1} ms    ${info.rtt} ms  ${info.ip.padEnd(16)} (${host} — Đích!)`,
        'Trace complete.',
      ].join('\n'),
      nextState: withCompleted(state, 'tracert'),
      matchedTag: 'tracert',
    };
  }

  // NSLOOKUP
  if (cmd === 'nslookup') {
    const typeArg = rest.find((r) => r.toLowerCase().startsWith('-type='));
    const recType = typeArg ? typeArg.split('=')[1].toUpperCase() : 'A';
    const targetRaw = rest.find((r) => !r.startsWith('-')) || 'shopee.vn';
    const host = cleanHost(targetRaw);
    const info = KNOWN_HOSTS[host];

    if (!info) {
      if (fallbackOutput) {
        return {
          output: fallbackOutput.replace(/\\n/g, '\n'),
          nextState: withCompleted(state, 'nslookup'),
          matchedTag: 'nslookup',
        };
      }
      return {
        output: `Server:  one.one.one.one (1.1.1.1)\n*** one.one.one.one can't find ${host}: Non-existent domain (NXDOMAIN)`,
        isError: true,
        hint: 'Đây chính là lỗi NXDOMAIN khi tên miền không tồn tại! Thử `nslookup shopee.vn`, `nslookup -type=MX gmail.com`, hoặc `nslookup -type=TXT google.com`.',
        nextState: state,
      };
    }

    const fromCache = !!state.dnsCache[host] && recType === 'A';
    const nextState: TerminalState = {
      ...withCompleted(state, 'nslookup'),
      dnsCache: { ...state.dnsCache, [host]: { ip: info.ip, ttl: 300 } },
    };

    if (recType === 'MX') {
      return {
        output: [
          `Server:  one.one.one.one (1.1.1.1)`,
          `Non-authoritative answer:`,
          `${host}   MX: ${info.mx ?? `mail.${host} (priority 10)`}`,
        ].join('\n'),
        nextState,
        matchedTag: 'nslookup',
      };
    }
    if (recType === 'TXT') {
      return {
        output: [
          `Server:  one.one.one.one (1.1.1.1)`,
          `Non-authoritative answer:`,
          `${host}   text = ${info.txt ?? '"v=spf1 ~all"'}`,
        ].join('\n'),
        nextState,
        matchedTag: 'nslookup',
      };
    }
    return {
      output: [
        `Server:  one.one.one.one (1.1.1.1)`,
        `Source:  ${fromCache ? 'OS DNS Cache HIT ⚡ (1 ms)' : 'Root → TLD → Authoritative NS (62 ms, đã lưu cache TTL=300s)'}`,
        `Name:    ${host}`,
        `Address: ${info.ip}`,
      ].join('\n'),
      nextState,
      matchedTag: 'nslookup',
    };
  }

  // NETSTAT
  if (cmd === 'netstat') {
    const rows = [
      'Proto  Local Address          Foreign Address        State           PID',
      'TCP    192.168.1.10:54321     142.250.199.78:443     ESTABLISHED     12480 (chrome.exe)',
      'TCP    192.168.1.10:54388     143.92.73.10:443       ESTABLISHED     12480 (chrome.exe)',
      ...state.openPorts.map(
        (p) =>
          `TCP    127.0.0.1:${String(p.port).padEnd(13)} 0.0.0.0:0              LISTENING       ${p.pid} (${p.process})`
      ),
    ];
    return {
      output: rows.join('\n'),
      nextState: withCompleted(state, 'netstat'),
      matchedTag: 'netstat',
    };
  }

  // DOCKER
  if (cmd === 'docker') {
    const sub = rest[0]?.toLowerCase() ?? '';
    if (sub === 'ps') {
      if (state.dockerContainers.length === 0) {
        return {
          output: 'CONTAINER ID   IMAGE   PORTS   STATUS\n(Chưa có container nào đang chạy — thử `docker run -p 6379:6379 redis`)',
          nextState: withCompleted(state, 'docker ps'),
          matchedTag: 'docker ps',
        };
      }
      return {
        output: [
          'CONTAINER ID   IMAGE          PORTS                    STATUS',
          ...state.dockerContainers.map(
            (c) => `${c.id}   ${c.image.padEnd(14)} 0.0.0.0:${c.port}->6379/tcp   Up 12 seconds`
          ),
        ].join('\n'),
        nextState: withCompleted(state, 'docker ps'),
        matchedTag: 'docker ps',
      };
    }
    if (sub === 'run') {
      const pIdx = rest.indexOf('-p');
      const portMap = pIdx >= 0 && rest[pIdx + 1] ? rest[pIdx + 1] : '6379:6379';
      const hostPort = portMap.split(':')[0] || '6379';
      if (state.dockerContainers.some((c) => c.port === hostPort)) {
        return {
          output: `docker: Error response from daemon: Bind for 0.0.0.0:${hostPort} failed: port is already allocated.`,
          isError: true,
          hint: `Cổng ${hostPort} trên máy host đã có container khác dùng! Hãy thử đổi cổng host: \`docker run -p 6380:6379 redis\`.`,
          nextState: state,
        };
      }
      const next: TerminalState = {
        ...withCompleted(state, 'docker run'),
        dockerContainers: [
          ...state.dockerContainers,
          { id: `c${Math.floor(100000 + Math.random() * 899999)}a1`, image: 'redis:alpine', port: hostPort },
        ],
      };
      return {
        output: [
          `Pulling image redis:alpine... Done!`,
          `Container started → localhost:${hostPort} nối vào cổng 6379 bên trong container.`,
          `Ready to accept connections tcp (Gõ \`docker ps\` để kiểm tra!)`,
        ].join('\n'),
        nextState: next,
        matchedTag: 'docker run',
      };
    }
    return { output: 'Thử `docker run -p 6379:6379 redis` hoặc `docker ps`.', nextState: state };
  }

  // Fallback for valid PowerShell expressions / specialized DevOps CLIs that carry a lesson expectedOutput
  if (
    fallbackOutput &&
    (/^\[|^[$]|^\d+\.\.\d+|^(measure-command|test-netconnection|resolve-dnsname|invoke-restmethod|get-|set-|select-string|openssl|redis-cli|psql|sqlite3|ab|hey|wrk|k6|autocannon|dig|ssh|ufw|nginx|certbot|systemctl|pm2|npm|npx|git|wscat|grpcurl|docker|docker-compose|kubectl|helm|terraform|tracert|ping|nslookup|curl\.exe|node)\b/i.test(
      input
    ))
  ) {
    return {
      output: fallbackOutput,
      nextState: withCompleted(state, cmd),
      matchedTag: cmd,
    };
  }

  return {
    output: `'${cmd}' không có trong danh sách lệnh thực hành bài này.`,
    isError: true,
    hint: 'Gõ `help` để xem toàn bộ các lệnh bạn có thể thử ngay tại đây, hoặc bấm vào các nút lệnh gợi ý phía trên!',
    nextState: state,
  };
}
