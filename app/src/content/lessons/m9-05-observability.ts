import type { Lesson } from '../../types';

export const m9_05_observability: Lesson = {
  slug: 'm9-05-observability',
  module: 9,
  order: 5,
  code: '9.5',
  title: 'Observability: Logs, Metrics & Traces',
  subtitle: 'Làm chủ 3 trụ cột quan sát hệ thống, ghi Structured Logging (JSON), gắn `X-Request-ID` và dùng Distributed Tracing (OpenTelemetry / Jaeger) truy vết 1 request thanh toán bị chậm xuyên 5 service.',
  minutes: 18,
  level: 'intermediate',
  outcomes: [
    'Phân biệt rõ vai trò và điểm mù của 3 trụ cột Observability: Metrics, Logs và Distributed Traces',
    'Biết cách viết Structured Logging (JSON) kèm `trace_id` / `request_id` và tuyệt đối không log lộ mật khẩu/PII',
    'Hiểu cách truyền ngữ cảnh `traceparent` (W3C Trace Context) / `X-Request-ID` xuyên qua nhiều microservices',
    'Đọc được biểu đồ Waterfall của một Distributed Trace (Spans) để tìm ra đúng nút thắt cổ chai trong 30 giây',
  ],
  nodes: [
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Sinh trace_id: tr_7f2a', x: 130, y: 220 },
    { id: 'order', kind: 'server', label: 'Order Service', sublabel: 'Span 1 (15ms)', x: 350, y: 120 },
    { id: 'pay', kind: 'server', label: 'Payment Service', sublabel: 'Span 2 (1.850ms!)', x: 580, y: 120 },
    { id: 'bank', kind: 'server', label: 'Bank Adapter', sublabel: 'Span 3 (1.800ms!)', x: 830, y: 120 },
    { id: 'otel', kind: 'cache', label: 'OpenTelemetry / Jaeger', sublabel: 'Thu thập Logs • Metrics • Traces', x: 580, y: 350 },
  ],
  edges: [
    { from: 'gw', to: 'order', label: 'traceparent: tr_7f2a' },
    { from: 'order', to: 'pay', label: 'traceparent: tr_7f2a' },
    { from: 'pay', to: 'bank', label: 'traceparent: tr_7f2a' },
    { from: 'gw', to: 'otel', label: 'Export Telemetry', dashed: true },
    { from: 'order', to: 'otel', dashed: true },
    { from: 'pay', to: 'otel', dashed: true },
    { from: 'bank', to: 'otel', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: "Thanh toán bị chậm 2 giây!" — nhưng chậm ở service nào trong 5 service?',
      shortTitle: 'Mù thông tin',
      phase: 'problem',
      body: 'Khách báo bấm thanh toán chờ 2 giây. Hệ thống có 5 microservices chạy trên 30 container. Nếu chỉ có dòng log `console.log("error")` rời rạc trên từng máy, kỹ sư phải SSH vào 30 server lục tìm giữa hàng triệu dòng chữ như mò kim đáy biển!',
      visibleNodes: ['gw', 'order', 'pay', 'bank'],
      highlight: ['order', 'pay', 'bank'],
      packets: [
        { from: 'gw', to: 'order', type: 'request', label: 'POST /checkout' },
        { from: 'order', to: 'pay', type: 'request', label: 'Gọi Payment' },
        { from: 'pay', to: 'bank', type: 'error', label: 'Chậm 1.800ms ở đâu đó?!' },
      ],
      metrics: { 'Tổng thời gian': '1.920ms', 'Thủ phạm': 'Chưa xác định được!' },
    },
    {
      title: 'Trụ cột 1 — Metrics: "Còi báo động" phát hiện p99 vừa vọt lên 1.9s!',
      shortTitle: '1. Metrics',
      phase: 'setup',
      body: '**Metrics** (Prometheus / Grafana) là các con số tổng hợp siêu nhẹ theo thời gian (QPS, tỷ lệ lỗi 5xx, độ trễ p95/p99 — bộ **RED Metrics**). Nó báo động ngay trong vài giây: *"Ê! p99 của `/checkout` vừa nhảy từ 150ms lên 1.900ms!"* — cho biết **CÓ chuyện gì đang xảy ra**.',
      visibleNodes: ['gw', 'order', 'pay', 'bank', 'otel'],
      highlight: ['otel'],
      packets: [
        { from: 'gw', to: 'otel', type: 'event', label: 'Metric: checkout_p99 = 1920ms!' },
        { from: 'pay', to: 'otel', type: 'event', label: 'Metric: payment_p99 = 1850ms!' },
      ],
      metrics: { 'RED Metrics': 'Rate • Errors • Duration', 'Cho biết': 'HỆ THỐNG ĐANG CHẬM' },
    },
    {
      title: 'Trụ cột 2 — Distributed Traces: Gắn thẻ `traceparent` lần dấu xuyên 5 service',
      shortTitle: '2. Traces',
      phase: 'solution',
      body: 'Ngay tại Gateway, **OpenTelemetry** sinh mã `trace_id = tr_7f2a` và truyền qua HTTP header chuẩn W3C `traceparent` tới mọi service con. Mỗi bước xử lý ghi lại 1 **Span** (giờ bắt đầu, giờ kết thúc, span cha). Biểu đồ Waterfall trên Jaeger chỉ đích danh **Bank Adapter tốn 1.800ms** (94% tổng thời gian)!',
      visibleNodes: ['gw', 'order', 'pay', 'bank', 'otel'],
      highlight: ['bank', 'otel'],
      packets: [
        { from: 'gw', to: 'order', type: 'request', label: 'traceparent: tr_7f2a' },
        { from: 'order', to: 'pay', type: 'request', label: 'traceparent: tr_7f2a' },
        { from: 'pay', to: 'bank', type: 'request', label: 'Span 3: 1.800ms!' },
        { from: 'bank', to: 'otel', type: 'event', label: 'Gửi Span về Jaeger' },
      ],
      metrics: { 'Cho biết': 'CHẬM Ở ĐÂU (Bank Adapter)', 'Thời gian tìm ra': '15 giây!' },
    },
    {
      title: 'Trụ cột 3 — Structured Logs (JSON): Zoom vào đúng nguyên nhân gốc rễ',
      shortTitle: '3. Logs JSON',
      phase: 'solution',
      body: 'Từ `trace_id: tr_7f2a`, ta bấm 1 cú chuột lọc ra đúng các dòng **Structured Log (JSON)** của giao dịch đó trên `Bank Adapter` → thấy ngay dòng log: `{"level":"warn","trace_id":"tr_7f2a","msg":"TLS pool exhausted, reconnecting","wait_ms":1780}`! Bắt đúng bệnh 100%!',
      visibleNodes: ['bank', 'otel'],
      highlight: ['bank', 'otel'],
      packets: [
        { from: 'bank', to: 'otel', type: 'event', label: 'JSON Log (trace_id=tr_7f2a)' },
        { from: 'otel', to: 'bank', type: 'response', label: 'Thủ phạm: Hết Connection Pool!' },
      ],
      metrics: { 'Cho biết': 'TẠI SAO CHẬM', 'Định dạng chuẩn': 'JSON có trace_id' },
    },
    {
      title: 'Tóm tắt: 3 trụ cột phối hợp khép kín — Metrics → Traces → Logs',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Quy trình điều tra sự cố chuẩn SRE: **(1) Metrics** bật cảnh báo có bất thường → **(2) Traces** chỉ đích danh service & câu query chậm trong chuỗi gọi → **(3) Structured Logs** gắn cùng `trace_id` giải thích chi tiết lý do kỹ thuật bên trong.',
      visibleNodes: ['gw', 'order', 'pay', 'bank', 'otel'],
      highlight: ['gw', 'otel'],
      packets: [
        { from: 'gw', to: 'otel', type: 'event', label: 'Metrics (Cái gì?)' },
        { from: 'pay', to: 'otel', type: 'event', label: 'Traces (Ở đâu?)' },
        { from: 'bank', to: 'otel', type: 'event', label: 'Logs (Tại sao?)' },
      ],
      metrics: { 'Chuẩn mở': 'OpenTelemetry (OTel)', 'MTTR': 'Giảm từ 2 giờ → 5 phút' },
    },
  ],
  theory: {
    intro:
      'Monitoring truyền thống chỉ cho biết hệ thống "sống hay chết" (đèn xanh/đỏ). **Observability (Khả năng quan sát)** cho phép bạn đặt bất kỳ câu hỏi mới nào về hành vi bên trong hệ thống sản xuất chỉ từ dữ liệu nó phát ra — mà không cần phải sửa code hay deploy lại để thêm `console.log`.',
    beginnerAnalogy: {
      headline: 'Metrics, Traces và Logs giống hệt quy trình khám bệnh trong bệnh viện hiện đại!',
      story:
        '- **Metrics** là chiếc **nhiệt kế & máy đo nhịp tim**: nhìn liếc qua bảng điều khiển thấy ngay *"Bệnh nhân đang sốt 39.5°C, nhịp tim 120!"* (phát hiện có vấn đề ngay lập tức, nhưng chưa biết đau ở đâu).\n- **Distributed Traces** là tấm **phim chụp CT toàn thân**: cho thấy hành trình dòng máu đi qua từng cơ quan và chỉ rõ *"Tắc nghẽn đúng ở van tim số 3 mất 1.8 giây!"*.\n- **Structured Logs** là **bệnh án xét nghiệm chi tiết** gắn cùng **mã hồ sơ bệnh nhân (`trace_id`)**: mở đúng mã hồ sơ đó ra là biết chính xác nguyên nhân do vi khuẩn nào, lúc mấy giờ!',
      mapping: [
        { realLife: 'Nhiệt kế & màn hình đo nhịp tim liên tục', techConcept: 'Metrics (Prometheus / Grafana)', meaning: 'Số liệu tổng hợp siêu rẻ theo thời gian (QPS, Error Rate, Latency p99) dùng để dựng biểu đồ và báo động.' },
        { realLife: 'Phim chụp CT theo dõi dòng chảy qua từng cơ quan', techConcept: 'Distributed Tracing (OpenTelemetry / Jaeger)', meaning: 'Tập hợp các Span nối nhau bằng `trace_id` vẽ ra hành trình 1 request xuyên qua nhiều service.' },
        { realLife: 'Tờ bệnh án xét nghiệm chi tiết có mã hồ sơ', techConcept: 'Structured Logging (JSON + `trace_id`)', meaning: 'Bản ghi sự kiện chi tiết dạng JSON để máy tính tìm kiếm, lọc và tương quan ngay với Trace.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh 3 trụ cột & Chuẩn truyền ngữ cảnh W3C `traceparent`',
        paragraphs: [
          'Để 3 trụ cột không bị tách rời thành 3 hòn đảo cô lập, chìa khóa vàng là **Correlation (Liên kết ngữ cảnh)** thông qua `trace_id` và `X-Request-ID`:',
        ],
        table: {
          headers: ['Trụ cột', 'Câu hỏi trả lời', 'Chi phí lưu trữ', 'Công cụ phổ biến'],
          rows: [
            ['**Metrics**', 'Hệ thống có đang ổn không? (What)', 'Rất rẻ (chỉ lưu số)', 'Prometheus, Datadog, VictoriaMetrics, Grafana'],
            ['**Traces**', 'Request chậm/lỗi ở bước nào, service nào? (Where)', 'Trung bình (dùng Sampling 1–10%)', 'OpenTelemetry, Jaeger, Grafana Tempo, Zipkin'],
            ['**Logs**', 'Chính xác biến số/lỗi gì xảy ra trong hàm đó? (Why)', 'Đắt nhất (tốn ổ đĩa nếu log bừa)', 'ELK Stack (Elasticsearch), Grafana Loki, Pino/Zap'],
          ],
        },
      },
      {
        heading: 'Log chuỗi thường vs Structured Logging (JSON) chuẩn Production',
        paragraphs: [
          'Không bao giờ ghi log kiểu văn xuôi khó lọc; luôn ghi JSON phẳng có `trace_id`, `service`, `latency_ms` và tuyệt đối **che giấu (mask)** mật khẩu, token, số thẻ:',
        ],
        code: {
          language: 'json',
          caption: 'So sánh Bad Log vs Structured JSON Log chuẩn OpenTelemetry',
          content: `// ❌ XẤU: Không tìm theo trường được, thiếu trace_id, LỘ MẬT KHẨU!
[ERROR] 2026-05-10 Payment failed for user an@gmail.com card=4111-1111-1111 timeout!

// ✅ CHUẨN PRODUCTION: Structured JSON, có trace_id, che PII, lọc bằng 1 câu query!
{
  "timestamp": "2026-05-10T08:15:22.412Z",
  "level": "error",
  "service": "bank-adapter",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "00f067aa0ba902b7",
  "request_id": "req_9a81f2",
  "order_id": "ord_5512",
  "card_last4": "1111",
  "duration_ms": 1820,
  "error_code": "BANK_READ_TIMEOUT",
  "msg": "Upstream bank gateway timed out"
}`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'High-Cardinality Explosion trong Metrics làm sập Prometheus!',
        scenario: 'Kỹ sư gắn `user_id` hoặc `order_id` (hàng triệu giá trị khác nhau) làm **label/tag** cho một Prometheus Metric `http_requests_total{user_id="..."}`.',
        impact: 'Prometheus tạo ra hàng triệu chuỗi thời gian (time series) trong RAM → tràn bộ nhớ (OOM) và sập luôn hệ thống giám sát!',
        mitigation: 'Metrics label chỉ dùng giá trị có **số lượng hữu hạn nhỏ (low cardinality)** như `method`, `status_code`, `route_template` (`/orders/:id`). Mọi ID chi tiết (`user_id`, `order_id`) phải đặt trong **Logs** và **Trace attributes**!',
      },
      {
        title: 'Lộ dữ liệu nhạy cảm (PII / Secret) trong Logs & Traces',
        scenario: 'Middleware tự động log nguyên toàn bộ HTTP headers và Request Body khi có lỗi 500.',
        impact: 'Header `Authorization: Bearer ...`, `Cookie`, mật khẩu đăng nhập và số CCCD bị đẩy thẳng lên Elasticsearch — bất kỳ ai xem được log đều chiếm được tài khoản khách!',
        mitigation: 'Cài bộ lọc **Redaction / Scrubbing** ngay ở tầng Logger và OpenTelemetry Collector để tự động thay `authorization`, `password`, `otp`, `cvv` thành `[REDACTED]`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thu thập Trace khi hệ thống có 10.000 req/s',
        junior: 'Lưu 100% mọi Trace vào Jaeger → hóa đơn lưu trữ Cloud vọt lên hàng chục nghìn USD/tháng và làm chậm API.',
        senior: 'Áp dụng **Tail-based Sampling**: chỉ giữ 1–5% các request bình thường (nhanh, 200 OK), nhưng **giữ 100% các request bị lỗi (5xx) hoặc chậm vượt ngưỡng p99**!',
      },
    ],
    myths: [
      {
        myth: 'Ghi log càng nhiều (`level: debug` trên production) thì càng dễ sửa lỗi.',
        truth: 'Ghi log tràn lan trên production vừa làm chậm I/O ứng dụng, vừa tốn chi phí lưu trữ khổng lồ, vừa tạo ra "biển nhiễu" nhấn chìm đúng dòng lỗi quan trọng. Production nên để mặc định mức `INFO`/`WARN` với Structured JSON chất lượng cao.',
      },
    ],
    references: [
      { label: 'W3C Trace Context Specification (traceparent header)', url: 'https://www.w3.org/TR/trace-context/' },
      { label: 'OpenTelemetry Documentation — Observability Primer', url: 'https://opentelemetry.io/docs/concepts/observability-primer/' },
    ],
  },
  realWorld: [
    {
      app: 'Grab / MoMo / ShopeePay',
      tag: 'X-Request-ID & Tracing',
      title: 'Cách kỹ sư trực sự cố (On-call) truy ra 1 giao dịch lỗi trong 30 giây giữa 100 triệu giao dịch/ngày',
      story:
        'Khi một khách hàng báo lỗi thanh toán và gửi ảnh chụp màn hình có dòng mã nhỏ `Ref: req_9a81f2` ở góc dưới, kỹ sư trực sự cố chỉ cần dán mã đó vào Grafana/Jaeger. Toàn bộ cây Waterfall xuyên qua Gateway → Wallet → Risk Engine → Bank Connector hiện ra rõ mồn một từng mili-giây kèm đúng log lỗi của giao dịch đó!',
      takeaway: 'Luôn trả về `X-Request-ID` (hoặc `trace_id`) trong response lỗi để người dùng/CSKH có thể cung cấp cho kỹ sư tra cứu tức thì.',
    },
  ],
  lab: {
    summary: 'Thực hành quan sát `X-Request-ID` / `traceparent` trên các dịch vụ thật và tự viết một logger JSON có gắn `trace_id` trong Node.js.',
    tools: ['Terminal', 'curl', 'Node.js'],
    steps: [
      {
        title: 'Soi Request ID mà các nền tảng lớn trả về trong HTTP Header',
        instruction: 'Gọi `curl -I` tới GitHub hoặc Cloudflare để xem các header truy vết (`x-github-request-id`, `cf-ray`).',
        command: 'curl.exe -sI https://api.github.com | findstr /i "request-id"',
        expectedOutput: 'x-github-request-id: C4F2:1A2B:9E81... (mỗi request có 1 mã duy nhất!)',
        tip: 'Trên macOS/Linux thay `findstr /i` bằng `grep -i`.',
      },
      {
        title: 'Thử sinh Structured JSON Log chuẩn kèm `traceparent` trong Node.js',
        instruction: 'Chạy đoạn lệnh sau để xem định dạng header W3C `traceparent` và JSON log đi kèm.',
        command: 'node -e "const crypto=require(\'crypto\');const traceId=crypto.randomBytes(16).toString(\'hex\');const spanId=crypto.randomBytes(8).toString(\'hex\');console.log(\'Header traceparent: 00-\'+traceId+\'-\'+spanId+\'-01\');console.log(JSON.stringify({ts:new Date().toISOString(),level:\'info\',service:\'checkout\',trace_id:traceId,span_id:spanId,duration_ms:42,msg:\'order_paid\'}));"',
        expectedOutput: 'In ra chuẩn header `00-<32hex>-<16hex>-01` và 1 dòng JSON log phẳng gọn gàng.',
      },
    ],
    reflectionQuestions: [
      'Tại sao chuẩn W3C `traceparent` dùng cả `trace_id` (32 ký tự hex) lẫn `span_id` (16 ký tự hex)?',
      'Nếu bạn chỉ có Metrics mà không có Traces/Logs, điều gì sẽ xảy ra khi p99 bỗng tăng gấp 10 lần lúc 2 giờ sáng?',
    ],
  },
  quiz: [
    {
      id: 'm9-05-q1',
      kind: 'single',
      prompt: '3 trụ cột cốt lõi của Observability hiện đại gồm những gì?',
      options: [
        'HTML, CSS và JavaScript',
        'Metrics, Logs và Distributed Traces',
        'DNS, TCP và HTTP',
        'Firewall, VPN và Antivirus',
      ],
      correctIndex: 1,
      explanation: 'Metrics (cảnh báo tổng quan), Traces (lần dấu đường đi qua nhiều service) và Logs (chi tiết sự kiện) tạo thành 3 trụ cột bổ trợ lẫn nhau.',
    },
    {
      id: 'm9-05-q2',
      kind: 'single',
      prompt: 'Bộ chỉ số **RED Metrics** thường dùng để giám sát các dịch vụ web (request-driven) viết tắt của 3 yếu tố nào?',
      options: [
        'RAM, Ethernet, Disk',
        'Rate (tốc độ request), Errors (tỷ lệ lỗi), Duration (độ trễ)',
        'Retry, Encryption, Database',
        'Redis, Elasticsearch, Docker',
      ],
      correctIndex: 1,
      explanation: 'RED (Rate, Errors, Duration) phản ánh trực tiếp trải nghiệm người dùng trên từng API endpoint.',
    },
    {
      id: 'm9-05-q3',
      kind: 'incident',
      context: 'Kỹ sư mới thêm nhãn `label: { user_id, order_id }` vào bộ đếm Prometheus `checkout_requests_total` cho một sàn TMĐT 2 triệu khách/ngày. Sau 30 phút, toàn bộ server Prometheus tràn RAM (OOM) và sập!',
      prompt: 'Nguyên nhân trực tiếp làm sập Prometheus là gì?',
      options: [
        'Prometheus không hỗ trợ định dạng JSON',
        'Lỗi High-Cardinality Explosion: gắn giá trị gần như vô hạn (`user_id`, `order_id`) làm label metric tạo ra hàng triệu chuỗi thời gian làm nổ RAM',
        'Thiếu chứng chỉ TLS cho Prometheus',
        'Do bật Sampling 5%',
      ],
      correctIndex: 1,
      explanation: 'Metric labels chỉ được chứa tập giá trị hữu hạn nhỏ (method, status, route). Mọi ID có độ phân tán cao phải đặt trong Logs hoặc Trace attributes.',
    },
    {
      id: 'm9-05-q4',
      kind: 'single',
      prompt: 'Làm cách nào để Jaeger / OpenTelemetry nối được 5 bước xử lý ở 5 microservice khác nhau thành một sơ đồ Waterfall duy nhất cho 1 lượt thanh toán?',
      options: [
        'Đoán dựa theo đồng hồ máy tính của 5 server',
        'Truyền cùng một mã `trace_id` (qua HTTP header chuẩn `traceparent`) xuyên suốt mọi lời gọi giữa các service',
        'Gộp cả 5 service thành 1 file code duy nhất',
        'Dựa vào địa chỉ IP của người dùng',
      ],
      correctIndex: 1,
      explanation: 'Context Propagation (truyền `traceparent` chứa `trace_id` và `parent_span_id` qua HTTP/gRPC/Queue headers) giúp ghép chính xác cây gọi phân tán.',
    },
    {
      id: 'm9-05-q5',
      kind: 'single',
      prompt: 'Kỹ thuật **Tail-based Sampling** trong Distributed Tracing mang lại lợi ích gì lớn nhất?',
      options: [
        'Bỏ qua toàn bộ các request bị lỗi 500 để tiết kiệm ổ đĩa',
        'Giữ lại 100% các trace bị lỗi hoặc chạy chậm bất thường, trong khi chỉ lấy mẫu 1–5% các trace bình thường để tối ưu chi phí',
        'Tăng tốc độ CPU của Database lên gấp đôi',
        'Tự động sửa lỗi code khi phát hiện timeout',
      ],
      correctIndex: 1,
      explanation: 'Head-based sampling quyết định giữ/bỏ ngay đầu request nên dễ bỏ lỡ lỗi hiếm gặp; Tail-based đợi request xong mới quyết định, đảm bảo giữ trọn 100% sự cố.',
    },
  ],
  interview: [
    {
      question: 'Tại sao đồng hồ hệ thống giữa các server có thể lệch nhau vài mili-giây (Clock Skew) lại ảnh hưởng tới biểu đồ Distributed Trace?',
      answer:
        'Trong hệ thống phân tán, mỗi server dùng đồng hồ NTP riêng có thể lệch nhau 1–20ms. Nếu Span con bắt đầu trên server B có đồng hồ chạy chậm hơn server A, biểu đồ Trace có thể hiển thị Span con bắt đầu "trước" cả lúc Span cha gọi nó! Các hệ thống như Jaeger vẫn hiển thị quan hệ cha-con chính xác nhờ **`parent_span_id`**, và SRE cần đồng bộ đồng hồ chặt bằng Chrony/NTP hoặc PTP.',
    },
  ],
  deliverable: {
    title: 'Thiết kế hệ thống Observability cho luồng `POST /checkout` (4 microservices)',
    brief: `Cho luồng thanh toán đi qua: API Gateway → Order Service → Inventory Service → Payment Service.
Hãy trình bày:
1) Danh sách 3 RED Metrics cần gắn trên mỗi service (chỉ rõ các label hợp lệ, tránh high cardinality).
2) Cách truyền ngữ cảnh Tracing (header nào, từ đâu tới đâu, chiến lược sampling).
3) Mẫu 1 dòng Structured JSON Log chuẩn khi Payment Service bị lỗi timeout và danh sách 3 trường nhạy cảm bắt buộc phải che (redact).`,
    rubric: [
      '30% Định nghĩa đúng bộ RED Metrics với low-cardinality labels (route, method, status_code)',
      '35% Mô tả chuẩn truyền `traceparent` + `X-Request-ID` xuyên 4 service và đề xuất Tail-based Sampling',
      '35% Mẫu JSON log đầy đủ `trace_id`, `span_id`, `duration_ms`, `error_code` và che sạch `Authorization`, `card_number/cvv`, `otp/password`',
    ],
    sampleSolution: `- **1) RED Metrics:** \`http_requests_total{service,route,method,status}\`, \`http_request_duration_seconds_bucket{service,route}\` (Histogram để tính p95/p99). Không gắn \`user_id\` hay \`order_id\` vào label!\n- **2) Tracing:** Gateway sinh W3C \`traceparent\` + \`X-Request-ID\`, truyền qua HTTP/Kafka header xuống Order → Inventory → Payment. Dùng **Tail-based Sampling**: giữ 2% traffic bình thường, giữ **100%** trace lỗi 5xx hoặc latency > 1s.\n- **3) Structured Log & Redaction:** \`{"ts":"...","level":"error","service":"payment","trace_id":"...","order_id":"ord_99","duration_ms":3005,"error":"UPSTREAM_TIMEOUT"}\`. Redact bắt buộc: \`Authorization\` header, \`password/otp\`, \`card_number/cvv\`.`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Bạn sẽ đặt cảnh báo (Alert) đánh thức kỹ sư trực đêm dựa trên chỉ số CPU 85% hay dựa trên tỷ lệ lỗi 5xx & p99 của người dùng? Vì sao?',
      expectedPoints: 'Đánh thức kỹ sư (Paging Alert) phải dựa trên **triệu chứng ảnh hưởng trực tiếp tới người dùng** (Error Rate, p99 Latency vi phạm SLO — Symptom-based alerting), KHÔNG báo động đánh thức chỉ vì CPU 85% (có thể hệ thống đang chạy batch job ban đêm hoàn toàn bình thường, gây "nhờn cảnh báo" / Alert Fatigue).',
    },
    {
      role: 'Security Lead',
      question: 'Một lập trình viên đề xuất in toàn bộ request payload ra log ở môi trường production để "nếu lỗi còn dễ tái hiện". Bạn phản biện thế nào?',
      expectedPoints: 'Phản đối dứt khoát! Payload chứa PII (tên, SĐT, địa chỉ), mật khẩu, OTP, thông tin thẻ — đẩy vào log tập trung vi phạm nghiêm trọng tiêu chuẩn bảo mật (PCI-DSS, Nghị định 13 bảo vệ dữ liệu cá nhân) và mở rộng bề mặt rò rỉ dữ liệu. Chỉ log các mã định danh không nhạy cảm (`order_id`, `error_code`, `trace_id`) và luôn có allow-list/redaction.',
    },
  ],
};
