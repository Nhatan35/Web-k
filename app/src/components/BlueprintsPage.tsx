import { useState } from 'react';
import { Award, CheckCircle2, Compass, Layers, Pause, Play, Rocket, RotateCcw, Server } from 'lucide-react';
import type { DiagramEdge, DiagramNode, Packet } from '../types';
import { DiagramCanvas } from '../diagram/DiagramCanvas';

interface StageMetric {
  label: string;
  value: string;
}

interface ScaleStage {
  users: string;
  title: string;
  tagline: string;
  budget: string;
  bottleneck: string;
  solution: string;
  metrics: StageMetric[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  visibleNodes: string[];
  highlight: string[];
  packets: Packet[];
  lessons: { slug: string; label: string }[];
}

const SCALE_STAGES: ScaleStage[] = [
  {
    users: '100',
    title: 'Giai đoạn 1: 100 người dùng (MVP / Single Server)',
    tagline: '1 VPS duy nhất chứa cả Nginx, Backend Node.js và PostgreSQL.',
    budget: '~150.000đ / tháng',
    bottleneck: 'Chưa có nghẽn cổ chai; mục tiêu số 1 là ra mắt nhanh & chạy HTTPS chuẩn.',
    solution:
      'Đặt Nginx làm Reverse Proxy tự gia hạn TLS Let’s Encrypt phía trước Node.js, DB chạy ngay trên cùng máy qua localhost:5432.',
    metrics: [
      { label: 'QPS', value: '~2 req/s' },
      { label: 'Latency p95', value: '45 ms' },
      { label: 'Điểm lỗi đơn (SPOF)', value: 'Có (1 VPS)' },
    ],
    nodes: [
      { id: 'user', kind: 'browser', label: 'Trình duyệt', sublabel: 'HTTPS :443', x: 240, y: 260 },
      { id: 'vps', kind: 'server', label: '1 VPS All-in-One', sublabel: 'Nginx + App + DB', x: 740, y: 260 },
    ],
    edges: [{ from: 'user', to: 'vps', label: 'HTTPS / HTTP2' }],
    visibleNodes: ['user', 'vps'],
    highlight: ['user', 'vps'],
    packets: [
      { from: 'user', to: 'vps', type: 'request', label: 'GET /api/products' },
      { from: 'vps', to: 'user', type: 'response', label: '200 OK (45ms)' },
    ],
    lessons: [
      { slug: 'm2-06-https-tls', label: 'Bài 2.6: HTTPS & TLS' },
      { slug: 'm7-06-deploy-vps', label: 'Bài 7.6: Deploy thực chiến' },
    ],
  },
  {
    users: '1K',
    title: 'Giai đoạn 2: 1.000 người dùng (Tách Database + CDN ảnh)',
    tagline: 'Tách Database ra máy riêng & đẩy ảnh/JS/CSS lên CDN để giảm 70% tải VPS.',
    budget: '~800.000đ / tháng',
    bottleneck: 'App và PostgreSQL tranh nhau RAM/CPU trên cùng 1 VPS; ảnh nặng chiếm băng thông.',
    solution:
      'Tách Managed Database riêng trong mạng Private VPC; upload ảnh qua Presigned URL lên Object Storage + CDN (Cloudflare).',
    metrics: [
      { label: 'QPS', value: '~25 req/s' },
      { label: 'CDN Hit Ratio', value: '82%' },
      { label: 'App CPU', value: '35%' },
    ],
    nodes: [
      { id: 'user', kind: 'browser', label: 'Người dùng', sublabel: 'VN 4G / Wi-Fi', x: 160, y: 260 },
      { id: 'cdn', kind: 'cdn', label: 'CDN Edge', sublabel: 'Ảnh & Static JS', x: 470, y: 120 },
      { id: 'app', kind: 'server', label: 'App Server', sublabel: 'Nginx + API', x: 470, y: 355 },
      { id: 'db', kind: 'db', label: 'Managed DB', sublabel: 'PostgreSQL riêng', x: 820, y: 355 },
    ],
    edges: [
      { from: 'user', to: 'cdn', label: 'Static 12ms' },
      { from: 'user', to: 'app', label: 'API JSON' },
      { from: 'app', to: 'db', label: 'SQL :5432' },
    ],
    visibleNodes: ['user', 'cdn', 'app', 'db'],
    highlight: ['cdn', 'db'],
    packets: [
      { from: 'user', to: 'cdn', type: 'response', label: 'IMG Cache HIT' },
      { from: 'user', to: 'app', type: 'request', label: 'GET /orders' },
      { from: 'app', to: 'db', type: 'request', label: 'SELECT' },
    ],
    lessons: [
      { slug: 'm4-07-presigned-upload', label: 'Bài 4.7: Presigned URL' },
      { slug: 'm7-03-cdn', label: 'Bài 7.3: CDN' },
    ],
  },
  {
    users: '10K',
    title: 'Giai đoạn 3: 10.000 người dùng (Load Balancer + Stateless + Redis)',
    tagline: 'Chạy nhiều App Server song song không giữ Session cục bộ, thêm Redis Cache.',
    budget: '~3–5 triệu / tháng',
    bottleneck: '1 App Server sập là mất toàn bộ web; Database bị hỏi lặp lại cùng 1 trang chủ hàng nghìn lần/giây.',
    solution:
      'Đặt Load Balancer chia tải qua 2–3 App Server Stateless; chuyển Session & Cache sản phẩm nóng sang Redis.',
    metrics: [
      { label: 'QPS', value: '~300 req/s' },
      { label: 'Redis Hit', value: '91%' },
      { label: 'Uptime SLA', value: '99.9%' },
    ],
    nodes: [
      { id: 'user', kind: 'browser', label: '10K Users', sublabel: 'Web + Mobile', x: 130, y: 255 },
      { id: 'lb', kind: 'lb', label: 'Load Balancer', sublabel: 'Health Check L7', x: 350, y: 255 },
      { id: 'app1', kind: 'server', label: 'App Node #1', sublabel: 'Stateless', x: 590, y: 140 },
      { id: 'app2', kind: 'server', label: 'App Node #2', sublabel: 'Stateless', x: 590, y: 365 },
      { id: 'redis', kind: 'cache', label: 'Redis Cache', sublabel: '0.8ms RAM', x: 845, y: 140 },
      { id: 'db', kind: 'db', label: 'PostgreSQL', sublabel: 'Primary DB', x: 845, y: 365 },
    ],
    edges: [
      { from: 'user', to: 'lb' },
      { from: 'lb', to: 'app1' },
      { from: 'lb', to: 'app2' },
      { from: 'app1', to: 'redis' },
      { from: 'app2', to: 'db' },
    ],
    visibleNodes: ['user', 'lb', 'app1', 'app2', 'redis', 'db'],
    highlight: ['lb', 'redis'],
    packets: [
      { from: 'user', to: 'lb', type: 'request', label: 'HTTPS' },
      { from: 'lb', to: 'app1', type: 'request', label: 'RR #1' },
      { from: 'app1', to: 'redis', type: 'response', label: 'GET hot:item' },
      { from: 'lb', to: 'app2', type: 'request', label: 'RR #2' },
      { from: 'app2', to: 'db', type: 'event', label: 'INSERT order' },
    ],
    lessons: [
      { slug: 'm7-02-lb', label: 'Bài 7.2: Load Balancer' },
      { slug: 'm7-05-redis-cache', label: 'Bài 7.5: Redis Cache' },
    ],
  },
  {
    users: '100K',
    title: 'Giai đoạn 4: 100.000 người dùng (Read Replicas + Message Queue)',
    tagline: 'Tách luồng Đọc/Ghi DB và xử lý tác vụ nặng bất đồng bộ qua Queue.',
    budget: '~20–40 triệu / tháng',
    bottleneck: 'Đặt đơn hàng phải chờ gửi email, xuất hóa đơn, bắn push → request treo 4 giây; query báo cáo khóa bảng DB.',
    solution:
      'Bổ sung Read Replica cho truy vấn đọc; đẩy Email/Hóa đơn/Webhook vào Message Queue (RabbitMQ/Kafka) cho Worker xử lý nền kèm Idempotency-Key.',
    metrics: [
      { label: 'QPS', value: '~2.500 req/s' },
      { label: 'Checkout p95', value: '140 ms' },
      { label: 'Queue Lag', value: '< 200 ms' },
    ],
    nodes: [
      { id: 'lb', kind: 'lb', label: 'API Gateway + LB', sublabel: 'Rate Limit 429', x: 150, y: 255 },
      { id: 'app', kind: 'server', label: 'Auto-Scale App', sublabel: '4–12 Pods', x: 400, y: 255 },
      { id: 'mq', kind: 'queue', label: 'Message Queue', sublabel: 'Kafka / RabbitMQ', x: 640, y: 135 },
      { id: 'worker', kind: 'docker', label: 'Async Workers', sublabel: 'Mail / Push / PDF', x: 865, y: 135 },
      { id: 'db', kind: 'db', label: 'DB Primary + Read', sublabel: 'Write / Read tách', x: 710, y: 365 },
    ],
    edges: [
      { from: 'lb', to: 'app' },
      { from: 'app', to: 'mq', label: 'Publish' },
      { from: 'mq', to: 'worker', label: 'Consume' },
      { from: 'app', to: 'db', label: 'Read/Write' },
    ],
    visibleNodes: ['lb', 'app', 'mq', 'worker', 'db'],
    highlight: ['mq', 'worker'],
    packets: [
      { from: 'lb', to: 'app', type: 'request', label: 'POST /checkout' },
      { from: 'app', to: 'db', type: 'response', label: 'Commit Order' },
      { from: 'app', to: 'mq', type: 'event', label: 'order.created' },
      { from: 'mq', to: 'worker', type: 'event', label: 'Gửi mail + Push' },
    ],
    lessons: [
      { slug: 'm8-02-message-queue', label: 'Bài 8.2: Message Queue' },
      { slug: 'm9-03-rate-limit', label: 'Bài 9.3: Rate Limiting' },
    ],
  },
  {
    users: '1M',
    title: 'Giai đoạn 5: 1.000.000 người dùng (Microservices + Circuit Breaker)',
    tagline: 'Chia nhóm dịch vụ độc lập (Order, Payment, Chat), bọc Circuit Breaker & OpenTelemetry.',
    budget: '~150–300 triệu / tháng',
    bottleneck: '1 lỗi ở module Gợi ý sản phẩm làm sập toàn bộ cụm Checkout; khó lần ra request chậm ở service nào.',
    solution:
      'Tách domain cốt lõi giao tiếp nội bộ bằng gRPC + Kafka Event-Driven; bật Circuit Breaker ngắt sớm khi service phụ chết; gắn Trace-ID phân tán.',
    metrics: [
      { label: 'QPS', value: '~25.000 req/s' },
      { label: 'Blast Radius', value: 'Cô lập từng Service' },
      { label: 'Tracing', value: 'OpenTelemetry 100%' },
    ],
    nodes: [
      { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Auth + WAF', x: 145, y: 255 },
      { id: 'order', kind: 'server', label: 'Order Service', sublabel: 'gRPC + Outbox', x: 420, y: 135 },
      { id: 'pay', kind: 'server', label: 'Payment Service', sublabel: 'Saga + Idempotent', x: 420, y: 365 },
      { id: 'kafka', kind: 'queue', label: 'Kafka Cluster', sublabel: 'Event Bus', x: 675, y: 255 },
      { id: 'otel', kind: 'terminal', label: 'Observability', sublabel: 'Traces & Alerts', x: 870, y: 255 },
    ],
    edges: [
      { from: 'gw', to: 'order' },
      { from: 'gw', to: 'pay' },
      { from: 'order', to: 'kafka' },
      { from: 'pay', to: 'kafka' },
      { from: 'kafka', to: 'otel', dashed: true },
    ],
    visibleNodes: ['gw', 'order', 'pay', 'kafka', 'otel'],
    highlight: ['gw', 'kafka', 'otel'],
    packets: [
      { from: 'gw', to: 'order', type: 'request', label: 'TraceID=9a2f' },
      { from: 'order', to: 'kafka', type: 'event', label: 'order.reserved' },
      { from: 'gw', to: 'pay', type: 'request', label: 'Charge Saga' },
      { from: 'kafka', to: 'otel', type: 'dns', label: 'Span 42ms' },
    ],
    lessons: [
      { slug: 'm8-05-saga', label: 'Bài 8.5: Saga & Outbox' },
      { slug: 'm9-05-observability', label: 'Bài 9.5: Observability' },
    ],
  },
  {
    users: '10M',
    title: 'Giai đoạn 6: 10.000.000 người dùng (Multi-Region + Anycast + Sharding)',
    tagline: 'Phủ đa vùng địa lý (VN / Singapore / US), định tuyến DNS Anycast & chia mảnh dữ liệu.',
    budget: 'Enterprise Scale',
    bottleneck: 'Đứt cáp quang biển APG/AAG làm người dùng Việt Nam rớt kết nối sang Singapore; 1 DB không chứa nổi hàng tỷ dòng.',
    solution:
      'Triển khai Active-Active Multi-Region với Anycast DNS + Global CDN Edge; Sharding Database theo UserID/Region; tự động Failover < 30 giây.',
    metrics: [
      { label: 'QPS đỉnh', value: '250.000+ req/s' },
      { label: 'Latency toàn cầu', value: '< 60 ms' },
      { label: 'Availability', value: '99.99% (4 số 9)' },
    ],
    nodes: [
      { id: 'anycast', kind: 'cdn', label: 'Anycast DNS + CDN', sublabel: 'Định tuyến gần nhất', x: 165, y: 255 },
      { id: 'vn', kind: 'server', label: 'Region Hà Nội / HCM', sublabel: 'LB + K8s + Redis', x: 500, y: 140 },
      { id: 'sg', kind: 'server', label: 'Region Singapore', sublabel: 'Active Failover', x: 500, y: 365 },
      { id: 'shard', kind: 'db', label: 'Sharded DB Cluster', sublabel: 'Cross-Region Sync', x: 830, y: 255 },
    ],
    edges: [
      { from: 'anycast', to: 'vn', label: 'VN Traffic (15ms)' },
      { from: 'anycast', to: 'sg', label: 'SEA / Failover' },
      { from: 'vn', to: 'shard' },
      { from: 'sg', to: 'shard' },
    ],
    visibleNodes: ['anycast', 'vn', 'sg', 'shard'],
    highlight: ['anycast', 'vn', 'shard'],
    packets: [
      { from: 'anycast', to: 'vn', type: 'request', label: 'HTTP/3 QUIC' },
      { from: 'anycast', to: 'sg', type: 'event', label: 'Backup Route' },
      { from: 'vn', to: 'shard', type: 'response', label: 'Shard #04' },
    ],
    lessons: [
      { slug: 'm11-02-payment', label: 'Bài 11.2: Thanh toán VNPay/MoMo' },
      { slug: 'm11-04-video-stream', label: 'Bài 11.4: YouTube HLS/CDN' },
    ],
  },
];

const CAPSTONES = [
  {
    id: 'cap-1',
    code: 'Dự án 1',
    title: 'Mini Shop có Đăng nhập & Upload ảnh chuẩn Production',
    level: 'Cơ bản → Trung cấp',
    skills: ['REST API', 'Cookie HttpOnly + CSRF', 'CORS chuẩn', 'Presigned URL Upload'],
    deliverables: [
      'API sản phẩm hỗ trợ Cursor Pagination & Cache ETag (trả 304 Not Modified).',
      'Luồng đăng nhập lưu Session trong Redis, bật đủ HttpOnly + Secure + SameSite=Lax.',
      'Upload ảnh trực tiếp lên Object Storage bằng Presigned URL (không đi qua RAM backend).',
    ],
    startSlug: 'm4-07-presigned-upload',
  },
  {
    id: 'cap-2',
    code: 'Dự án 2',
    title: 'Mini Zalo Chat Realtime + Offline Retry',
    level: 'Trung cấp → Nâng cao',
    skills: ['WebSocket', 'Heartbeat Ping/Pong', 'Redis Pub/Sub', 'Idempotent Message ID'],
    deliverables: [
      'Kết nối WebSocket 2 chiều, tự reconnect bằng Exponential Backoff + Jitter khi mất Wi-Fi.',
      'Gắn client_msg_id duy nhất để chống tin nhắn bị gửi trùng khi mạng chập chờn.',
      'Chạy 2 instance Backend Node.js đồng bộ tin nhắn qua Redis Pub/Sub.',
    ],
    startSlug: 'm11-01-chat',
  },
  {
    id: 'cap-3',
    code: 'Dự án 3',
    title: 'Hệ thống Thanh toán & Theo dõi đơn hàng (Webhook + SSE + Queue)',
    level: 'Nâng cao',
    skills: ['Webhook HMAC', 'Idempotency-Key', 'Message Queue', 'SSE Live Tracking'],
    deliverables: [
      'Nhận Webhook thanh toán, kiểm tra chữ ký HMAC-SHA256 & chống Replay Attack bằng timestamp.',
      'Xử lý trừ kho + tạo đơn qua Outbox/Queue bảo đảm không bao giờ trừ tiền 2 lần.',
      'Đẩy trạng thái đơn hàng theo thời gian thực xuống trình duyệt qua Server-Sent Events (SSE).',
    ],
    startSlug: 'm11-02-payment',
  },
  {
    id: 'cap-4',
    code: 'Dự án 4',
    title: 'Bác sĩ Mạng: Chẩn đoán file HAR của 1 trang web thật',
    level: 'Thực chiến SRE',
    skills: ['DevTools Waterfall', 'TLS/DNS Timing', 'HTTP/2-3 Audit', 'Security Headers'],
    deliverables: [
      'Mở DevTools Network, ghi lại file HAR của 1 website TMĐT hoặc báo điện tử Việt Nam.',
      'Phân tích 3 request chậm nhất (DNS, TCP, TLS, TTFB hay Content Download) và kiểm tra Cache-Control.',
      'Lập báo cáo tối ưu 1 trang kèm ước tính giảm bao nhiêu ms p95 Latency.',
    ],
    startSlug: 'm9-01-latency-math',
  },
];

export function BlueprintsPage({ onOpenLesson }: { onOpenLesson: (slug: string) => void }) {
  const [stageIdx, setStageIdx] = useState(2); // Default 10K users
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [replayKey, setReplayKey] = useState(0);
  const stage = SCALE_STAGES[stageIdx];

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="card-framed p-5 space-y-2">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          <Compass className="w-4 h-4" />
          Bản đồ Kiến trúc & Dự án Cuối khóa (Scale Blueprints)
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
          Kéo thanh trượt để xem hệ thống tiến hóa từ 100 → 10 Triệu người dùng
        </h1>
        <p className="text-sm text-[var(--ink-secondary)]">
          Không phải web nào cũng cần Microservices ngay từ ngày đầu. Chọn từng mức quy mô bên dưới để thấy đúng lúc nào cần thêm CDN, Load Balancer, Redis, Message Queue và Multi-Region.
        </p>
      </div>

      {/* Interactive Scale Slider */}
      <div className="card-paper p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--text-link)]" />
            Quy mô người dùng (Scale Slider)
          </div>
          <span className="font-mono-ui text-xs px-2.5 py-1 rounded-full bg-[var(--accent-peach-soft)] border border-[var(--accent-peach)] text-[var(--ink-primary)] font-bold">
            Chi phí ước tính: {stage.budget}
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {SCALE_STAGES.map((s, idx) => (
            <button
              key={s.users}
              type="button"
              onClick={() => setStageIdx(idx)}
              className={`px-2 sm:px-3 py-2 rounded-xl border-[1.5px] font-mono-ui text-[11px] sm:text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                idx === stageIdx
                  ? 'bg-[var(--accent-mint)] border-[var(--border-strong)] text-[var(--ink-primary)] shadow-sm'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {s.users} users
            </button>
          ))}
        </div>

        {/* Stage Detail + 3D Diagram */}
        <div className="grid xl:grid-cols-[1fr_340px] gap-4 items-start">
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="grid grid-cols-3 gap-2 flex-1 min-w-[260px]">
                {stage.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-xl p-2.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono-ui"
                  >
                    <div className="text-[10px] uppercase text-[var(--ink-muted)]">{m.label}</div>
                    <div className="text-xs sm:text-sm font-bold text-[var(--ink-primary)] mt-0.5">{m.value}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] overflow-hidden text-[11px] font-mono-ui">
                  {[0.5, 1, 1.5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      className={`px-2 py-1.5 cursor-pointer transition ${
                        speed === s
                          ? 'bg-[var(--accent-mint)] font-bold text-[var(--ink-primary)]'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsPaused(false);
                    setReplayKey((k) => k + 1);
                  }}
                  className="btn-framed px-2.5 py-1.5 text-xs bg-[var(--bg-card)] inline-flex items-center gap-1"
                  aria-label="Phát lại sơ đồ"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="btn-framed px-2.5 py-1.5 text-xs bg-[var(--bg-card)] inline-flex items-center gap-1"
                  aria-label={isPaused ? 'Chạy tiếp' : 'Tạm dừng'}
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <DiagramCanvas
              nodes={stage.nodes}
              edges={stage.edges}
              visibleNodes={stage.visibleNodes}
              highlight={stage.highlight}
              packets={stage.packets}
              isPaused={isPaused}
              replayKey={stageIdx * 100 + replayKey}
              speed={speed}
            />
          </div>

          <div className="card-framed p-4 space-y-3.5 bg-[var(--bg-elevated)]">
            <h2 className="text-base font-bold text-[var(--ink-primary)] leading-snug">
              {stage.title}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
              {stage.tagline}
            </p>

            <div className="rounded-xl p-3 bg-[var(--accent-rose-soft)] border border-rose-500/40 space-y-1">
              <div className="font-mono-ui text-[11px] font-bold text-[var(--text-danger)]">
                Điểm nghẽn cần giải quyết
              </div>
              <p className="text-xs text-[var(--ink-primary)] leading-relaxed">{stage.bottleneck}</p>
            </div>

            <div className="rounded-xl p-3 bg-[var(--accent-mint-soft)] border border-emerald-600/40 space-y-1">
              <div className="font-mono-ui text-[11px] font-bold text-[var(--text-success)]">
                Nâng cấp kiến trúc
              </div>
              <p className="text-xs text-[var(--ink-primary)] leading-relaxed">{stage.solution}</p>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="font-mono-ui text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                Bài học liên quan
              </div>
              <div className="flex flex-wrap gap-1.5">
                {stage.lessons.map((l) => (
                  <button
                    key={l.slug}
                    type="button"
                    onClick={() => onOpenLesson(l.slug)}
                    className="px-2.5 py-1 rounded-lg bg-[var(--accent-blue-soft)] border border-[var(--accent-blue)] font-mono-ui text-[11px] font-semibold text-[var(--ink-primary)] hover:brightness-95 cursor-pointer"
                  >
                    {l.label} →
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Capstone Projects */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 font-mono-ui text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          <Award className="w-4 h-4" />
          4 Dự án Thực chiến Cuối khóa (Capstone Projects)
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {CAPSTONES.map((cap) => (
            <div key={cap.id} className="card-paper p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-ui text-xs font-bold px-2.5 py-0.5 rounded-full bg-[var(--accent-lavender-soft)] border border-[var(--accent-lavender)] text-[var(--ink-primary)] inline-flex items-center gap-1">
                    <Rocket className="w-3.5 h-3.5" />
                    {cap.code}
                  </span>
                  <span className="font-mono-ui text-[11px] text-[var(--ink-muted)]">
                    {cap.level}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[var(--ink-primary)]">{cap.title}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {cap.skills.map((sk) => (
                    <span
                      key={sk}
                      className="font-mono-ui text-[10px] px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-secondary)]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
                <ul className="space-y-1.5 text-xs text-[var(--ink-secondary)]">
                  {cap.deliverables.map((d, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[var(--text-success)] mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-end">
                <button
                  type="button"
                  onClick={() => onOpenLesson(cap.startSlug)}
                  className="btn-framed px-3 py-1.5 text-xs bg-[var(--accent-mint)] text-[var(--ink-primary)] inline-flex items-center gap-1.5"
                >
                  <Server className="w-3.5 h-3.5" />
                  Mở bài học nền tảng →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
