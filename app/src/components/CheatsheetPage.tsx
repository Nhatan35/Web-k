import { FileSpreadsheet, Printer } from 'lucide-react';

export function CheatsheetPage({ onOpenLesson }: { onOpenLesson: (slug: string) => void }) {
  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="card-framed p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            <FileSpreadsheet className="w-4 h-4" />
            Cheatsheet tổng hợp toàn khóa · Module 0 → 11 (69 bài)
          </div>
          <h1 className="text-2xl font-bold text-[var(--ink-primary)] mt-1">
            Bảng tra cứu nhanh: Từ Gói tin mạng đến Kiến trúc 10 Triệu người dùng
          </h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-framed px-3.5 py-2 text-xs bg-[var(--accent-mint)] inline-flex items-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5" />
          In / Lưu PDF
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Card 1: 4 layers */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">1. Mô hình TCP/IP 4 lớp</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m1-01-internet-packets')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 1.1 →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
            <tbody>
              <tr className="border-b border-[var(--border-subtle)]">
                <td className="py-1.5 font-mono-ui font-bold">4. Application</td>
                <td className="py-1.5 text-[var(--ink-secondary)]">HTTP, HTTPS, DNS, SMTP, WebSocket</td>
              </tr>
              <tr className="border-b border-[var(--border-subtle)]">
                <td className="py-1.5 font-mono-ui font-bold">3. Transport</td>
                <td className="py-1.5 text-[var(--ink-secondary)]">TCP (tin cậy), UDP (nhanh/nhẹ), Port</td>
              </tr>
              <tr className="border-b border-[var(--border-subtle)]">
                <td className="py-1.5 font-mono-ui font-bold">2. Internet</td>
                <td className="py-1.5 text-[var(--ink-secondary)]">IPv4, IPv6, ICMP (ping), Router định tuyến</td>
              </tr>
              <tr>
                <td className="py-1.5 font-mono-ui font-bold">1. Link</td>
                <td className="py-1.5 text-[var(--ink-secondary)]">Wi-Fi, Ethernet, Cáp quang (MTU ~1500B)</td>
              </tr>
            </tbody>
          </table>
          </div>
        </section>

        {/* Card 2: Private IP & CIDR */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">2. IP Private, Loopback & CIDR</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m1-02-ip-subnet-nat')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 1.2 →
            </button>
          </div>
          <ul className="text-xs space-y-1.5 font-mono-ui text-[var(--ink-secondary)] list-disc pl-4">
            <li><strong className="text-[var(--ink-primary)]">10.0.0.0/8</strong> — VPC Cloud, mạng doanh nghiệp lớn</li>
            <li><strong className="text-[var(--ink-primary)]">172.16.0.0/12</strong> — Công ty vừa, Docker bridge</li>
            <li><strong className="text-[var(--ink-primary)]">192.168.0.0/16</strong> — Router Wi-Fi gia đình</li>
            <li><strong className="text-[var(--ink-primary)]">127.0.0.1 / ::1</strong> — Loopback (localhost)</li>
            <li><strong className="text-[var(--ink-primary)]">/24 = 254 host</strong> · /16 = 65.534 · /32 = 1 IP</li>
          </ul>
        </section>

        {/* Card 3: Ports */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">3. Cổng mạng cần nhớ (0–65535)</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m1-03-port-socket')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 1.3 →
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-xs font-mono-ui">
            <div className="p-2 rounded bg-[var(--bg-surface)]"><strong>22</strong> · SSH</div>
            <div className="p-2 rounded bg-[var(--bg-surface)]"><strong>53</strong> · DNS (UDP/TCP)</div>
            <div className="p-2 rounded bg-[var(--bg-surface)]"><strong>80</strong> · HTTP</div>
            <div className="p-2 rounded bg-[var(--bg-surface)]"><strong>443</strong> · HTTPS / QUIC</div>
            <div className="p-2 rounded bg-[var(--bg-surface)]"><strong>5432</strong> · PostgreSQL</div>
            <div className="p-2 rounded bg-[var(--bg-surface)]"><strong>6379</strong> · Redis</div>
          </div>
          <p className="text-xs text-[var(--ink-secondary)]">
            Kết nối định danh bằng 4-tuple: <code>(Client IP, Client Port, Server IP, Server Port)</code>.
          </p>
        </section>

        {/* Card 4: TCP vs UDP */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">4. TCP vs UDP</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m1-04-tcp-udp')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 1.4 →
            </button>
          </div>
          <ul className="text-xs space-y-1.5 text-[var(--ink-secondary)] list-disc pl-4">
            <li><strong className="text-[var(--ink-primary)]">TCP:</strong> SYN → SYN-ACK → ACK (1 RTT), đảm bảo đủ & đúng thứ tự, tự gửi lại, có Slow Start & Head-of-Line Blocking. Dùng cho Web/API/Tài chính.</li>
            <li><strong className="text-[var(--ink-primary)]">UDP:</strong> 0 RTT, header 8 bytes, không ACK/retransmit. Dùng cho Video/Voice (WebRTC), Game, DNS, HTTP/3 (QUIC).</li>
          </ul>
        </section>

        {/* Card 5: DNS Records */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">5. Bản ghi DNS & Migration</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m1-05-dns')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 1.5 →
            </button>
          </div>
          <ul className="text-xs space-y-1 text-[var(--ink-secondary)] font-mono-ui list-disc pl-4">
            <li><strong>A / AAAA:</strong> Tên miền → IPv4 / IPv6</li>
            <li><strong>CNAME:</strong> Bí danh sang tên miền khác (tránh đặt ở Zone Apex)</li>
            <li><strong>MX:</strong> Máy chủ nhận email · <strong>TXT:</strong> Xác minh, SPF/DKIM</li>
            <li><strong>Quy tắc vàng đổi IP:</strong> Hạ TTL xuống 60s trước ≥ 24h!</li>
          </ul>
        </section>

        {/* Card 6: PowerShell Troubleshooting Toolkit */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">6. Lệnh chẩn đoán nhanh (Windows)</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m1-06-request-journey')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 1.6 →
            </button>
          </div>
          <pre className="p-3 rounded-lg bg-[var(--bg-code)] text-[11px] font-mono-ui overflow-x-auto m-0 leading-relaxed text-[var(--ink-primary)]">{`ipconfig                  # Xem IP LAN, Gateway
ping 8.8.8.8              # Đo RTT & kiểm tra ra Internet
tracert -d google.com     # Lần từng Router (hop)
nslookup shopee.vn 1.1.1.1 # Tra DNS trực tiếp
ipconfig /flushdns        # Xóa DNS cache Windows
netstat -ano -p TCP       # Xem cổng/kết nối đang mở
curl.exe -I https://...   # Xem HTTP headers & timing`}</pre>
        </section>

        {/* Card 7: HTTP Methods & Status Codes */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">7. HTTP Methods & Status Codes</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m2-03-status-codes')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 2.2–2.3 →
            </button>
          </div>
          <ul className="text-xs space-y-1 text-[var(--ink-secondary)] font-mono-ui list-disc pl-4">
            <li><strong>Safe + Idempotent:</strong> GET, HEAD, OPTIONS</li>
            <li><strong>Idempotent:</strong> PUT (ghi đè hết), DELETE · <strong>Không:</strong> POST</li>
            <li><strong>2xx:</strong> 200 OK · 201 Created · 204 No Content · 206 Partial</li>
            <li><strong>3xx:</strong> 301 Vĩnh viễn · 302/307 Tạm · 304 Dùng Cache</li>
            <li><strong>4xx:</strong> 400 · 401 Chưa login · 403 Cấm quyền · 404 · 409 Trùng · 429 Rate limit</li>
            <li><strong>5xx:</strong> 500 Crash · 502 Backend chết · 503 Quá tải · 504 Timeout</li>
          </ul>
        </section>

        {/* Card 8: Cookie, TLS 1.3 & HTTP/2-3 */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">8. Cookie, HTTPS/TLS 1.3 & HTTP/3</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m2-06-https-tls')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 2.5–2.7 →
            </button>
          </div>
          <ul className="text-xs space-y-1 text-[var(--ink-secondary)] font-mono-ui list-disc pl-4">
            <li><strong>Cookie chuẩn:</strong> <code>HttpOnly; Secure; SameSite=Lax; Path=/</code></li>
            <li><strong>TLS 1.3:</strong> 1-RTT · SNI · CA Chain of Trust · AES-256 · HSTS</li>
            <li><strong>HTTP/2:</strong> 1 TCP + Multiplexing + HPACK (còn TCP HOL)</li>
            <li><strong>HTTP/3:</strong> QUIC (UDP/443) + Connection Migration Wi-Fi ↔ 4G</li>
            <li><strong>URL:</strong> <code>#fragment</code> không gửi lên server; dùng <code>URLSearchParams</code></li>
          </ul>
        </section>

        {/* Card 9: Browser, CORS & Caching */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">9. Trình duyệt, CORS & HTTP Cache</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m3-03-cors')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 3.3–3.4 →
            </button>
          </div>
          <ul className="text-xs space-y-1 text-[var(--ink-secondary)] font-mono-ui list-disc pl-4">
            <li><strong>Same-Origin:</strong> Khớp đủ 3 phần: Scheme + Host + Port.</li>
            <li><strong>CORS + Cookie:</strong> Cấm <code>Allow-Origin: *</code>; phải ghi rõ Origin + <code>Allow-Credentials: true</code>.</li>
            <li><strong>Cache HTML:</strong> <code>no-cache</code> + <code>ETag</code> (304). <strong>JS/CSS có hash:</strong> <code>max-age=31536000, immutable</code>.</li>
            <li><strong>Rendering:</strong> CSR (SPA) vs SSR vs SSG vs ISR — cân bằng SEO & TTFB.</li>
          </ul>
        </section>

        {/* Card 10: API Styles & File Upload */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">10. REST, GraphQL, gRPC & Webhook</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m4-01-rest')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 4.1–4.7 →
            </button>
          </div>
          <ul className="text-xs space-y-1 text-[var(--ink-secondary)] font-mono-ui list-disc pl-4">
            <li><strong>REST:</strong> Phổ biến, tận dụng HTTP Cache tốt; dùng Cursor Pagination cho feed lớn.</li>
            <li><strong>GraphQL:</strong> Client chọn đúng field cần; chống lỗi N+1 bằng DataLoader.</li>
            <li><strong>gRPC:</strong> Protobuf nhị phân + HTTP/2, siêu nhanh cho Microservices nội bộ.</li>
            <li><strong>Webhook:</strong> Luôn kiểm tra chữ ký <code>HMAC-SHA256</code> + chống Replay + trả 200 sớm.</li>
            <li><strong>Upload lớn:</strong> Dùng <code>Presigned URL</code> đẩy thẳng từ Browser → S3/R2.</li>
          </ul>
        </section>

        {/* Card 11: Realtime Matrix */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">11. Ma trận chọn công nghệ Realtime</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m5-06-choose-realtime')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 5.6 →
            </button>
          </div>
          <ul className="text-xs space-y-1 text-[var(--ink-secondary)] font-mono-ui list-disc pl-4">
            <li><strong>Polling:</strong> Đơn giản nhất cho dashboard cập nhật mỗi 10–30 giây.</li>
            <li><strong>SSE (Server-Sent Events):</strong> 1 chiều Server → Client qua HTTP chuẩn (AI chat typing, giá cổ phiếu, đơn hàng).</li>
            <li><strong>WebSocket:</strong> 2 chiều Full-Duplex (Chat Zalo, game, bảng vẽ chung); nhớ Heartbeat + Backoff.</li>
            <li><strong>WebRTC:</strong> P2P UDP siêu trễ thấp cho Video/Voice Call (dùng STUN/TURN vượt NAT).</li>
          </ul>
        </section>

        {/* Card 12: Auth, JWT & OAuth 2.0 */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">12. Xác thực: Session, JWT & OAuth 2.0</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m6-02-jwt')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 6.1–6.5 →
            </button>
          </div>
          <ul className="text-xs space-y-1 text-[var(--ink-secondary)] font-mono-ui list-disc pl-4">
            <li><strong>AuthN vs AuthZ:</strong> 401 (Bạn là ai?) vs 403 (Bạn không có quyền).</li>
            <li><strong>JWT:</strong> Payload chỉ là Base64 (ai cũng đọc được!) — không bỏ mật khẩu; luôn verify chữ ký + hạn <code>exp</code> ngắn (15p).</li>
            <li><strong>Refresh Rotation:</strong> Mỗi lần đổi token mới → hủy token cũ; phát hiện tái sử dụng → khóa phiên.</li>
            <li><strong>OAuth 2.0 + OIDC:</strong> Dùng <code>Authorization Code + PKCE</code>, tuyệt đối bỏ Implicit Flow.</li>
          </ul>
        </section>

        {/* Card 13: Infra, Distributed Systems & Email */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">13. Hạ tầng: LB, CDN, Redis & Queue</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m7-02-lb')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 7.1–8.5 →
            </button>
          </div>
          <ul className="text-xs space-y-1 text-[var(--ink-secondary)] font-mono-ui list-disc pl-4">
            <li><strong>Reverse Proxy (Nginx):</strong> TLS Termination, nén Brotli/Gzip, giấu IP backend.</li>
            <li><strong>Load Balancer:</strong> Round-Robin / Least-Connections + Health Check tự loại máy chết.</li>
            <li><strong>Redis Cache:</strong> Cache-Aside + TTL có Jitter tránh Cache Stampede.</li>
            <li><strong>Message Queue + Saga:</strong> Tách tác vụ nặng, dùng Outbox Pattern + DLQ để không mất đơn.</li>
            <li><strong>Email chuẩn:</strong> Bật đủ <code>SPF + DKIM + DMARC</code> để không rơi vào Spam.</li>
          </ul>
        </section>

        {/* Card 14: Reliability & OWASP Security */}
        <section className="card-paper p-4 space-y-2.5 min-w-0 overflow-hidden break-words">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-ui text-sm font-bold">14. Độ tin cậy & Bảo mật OWASP</h2>
            <button
              type="button"
              onClick={() => onOpenLesson('m9-02-retry-idempotency')}
              className="text-xs font-mono-ui text-[var(--text-link)] hover:underline cursor-pointer"
            >
              Bài 9.1–10.5 →
            </button>
          </div>
          <ul className="text-xs space-y-1 text-[var(--ink-secondary)] font-mono-ui list-disc pl-4">
            <li><strong>Retry an toàn:</strong> Luôn có Timeout + Exponential Backoff + Jitter + <code>Idempotency-Key</code>.</li>
            <li><strong>Rate Limiting:</strong> Token Bucket / Sliding Window → trả <code>429</code> + <code>Retry-After</code>.</li>
            <li><strong>XSS / CSRF / SQLi:</strong> Escape output + <code>CSP</code> + <code>SameSite</code> + Parameterized Query.</li>
            <li><strong>Observability:</strong> 3 trụ cột Logs · Metrics (p95/p99) · Distributed Traces (<code>traceparent</code>).</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
