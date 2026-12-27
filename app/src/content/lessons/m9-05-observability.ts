import type { Lesson } from '../../types';

export const m9_05_observability: Lesson = {
  slug: 'm9-05-observability',
  module: 9,
  order: 5,
  code: '9.5',
  title: 'Observability: Logs, Metrics & Traces',
  subtitle:
    'Làm chủ 3 trụ cột quan sát hệ thống, bộ chỉ số RED & p99, viết Structured Logging (JSON) không lộ PII, truyền W3C traceparent và dùng OpenTelemetry / Jaeger truy vết một giao dịch thanh toán chậm xuyên 5 microservices trong 30 giây.',
  minutes: 24,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Thiết kế hệ thống Observability hoàn chỉnh (Metrics + Distributed Traces + Structured Logs liên kết nhau qua `trace_id`) để phát hiện sớm sự cố theo trải nghiệm người dùng và khoanh vùng chính xác dòng code hay câu SQL gây chậm trong vài chục giây mà không cần SSH vào từng máy chủ.',
    applications: [
      {
        situation: 'Khách hàng chụp màn hình báo lỗi thanh toán kèm mã `Ref: req_9a81f2` giữa 10 triệu giao dịch mỗi ngày',
        howYouUseIt:
          'Dán mã `request_id` / `trace_id` vào Grafana / Jaeger để mở ngay sơ đồ Waterfall xuyên qua Gateway → Order → Payment → Bank và xem chính xác dòng JSON log lỗi của riêng giao dịch đó trong 30 giây.',
      },
      {
        situation: 'Hệ thống bỗng chậm bất thường lúc 2 giờ sáng — p99 vọt từ 180ms lên 2.500ms dù CPU chỉ 30%',
        howYouUseIt:
          'Nhờ cảnh báo dựa trên **RED Metrics** (p99 Duration & Error Rate), kỹ sư trực sự cố (On-call) mở ngay các **Tail-sampled Traces** chậm > 1s để chỉ đích danh nút thắt là hết Connection Pool ở một đối tác ngân hàng.',
      },
      {
        situation: 'Kiểm tra an toàn log trước khi lên Production cho ứng dụng Fintech / Y tế',
        howYouUseIt:
          'Gắn bộ lọc **Redaction / Scrubbing** ở tầng Logger và OpenTelemetry Collector để che sạch `Authorization`, `Cookie`, mật khẩu, OTP, số thẻ, CCCD và cấm tuyệt đối gắn `user_id` làm label Prometheus gây tràn RAM.',
      },
    ],
    usedBy: ['Backend Developer', 'Site Reliability Engineer (SRE)', 'DevOps / Platform Engineer', 'Tech Lead / Engineering Manager'],
  },
  outcomes: [
    'Phân biệt chính xác Monitoring truyền thống vs Observability và vai trò bổ trợ của 3 trụ cột: Metrics, Distributed Traces và Structured Logs',
    'Hiểu bộ chỉ số **RED Metrics** (Rate, Errors, Duration), lý do p95/p99 vượt trội hơn Average, và cách tránh thảm họa High-Cardinality Explosion trên Prometheus',
    'Giải phẫu được HTTP header chuẩn W3C `traceparent` (`trace_id`, `span_id`), đọc thành thạo biểu đồ Waterfall của Jaeger/Tempo và áp dụng Tail-based Sampling tối ưu chi phí',
    'Thiết kế Structured JSON Logging có `trace_id` correlation và bộ lọc che giấu dữ liệu nhạy cảm (PII/Secret Redaction) đạt chuẩn an ninh Production',
  ],
  nodes: [
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Sinh trace_id: tr_7f2a', x: 130, y: 220 },
    { id: 'order', kind: 'server', label: 'Order Service', sublabel: 'Span 1 (15ms)', x: 350, y: 120 },
    { id: 'pay', kind: 'server', label: 'Payment Service', sublabel: 'Span 2 (1.850ms!)', x: 585, y: 120 },
    { id: 'bank', kind: 'server', label: 'Bank Adapter', sublabel: 'Span 3 (1.800ms!)', x: 845, y: 120 },
    { id: 'otel', kind: 'cache', label: 'OpenTelemetry / Jaeger', sublabel: 'Thu thập Logs • Metrics • Traces', x: 585, y: 350 },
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
      title: 'Vấn đề: "Thanh toán chậm 2 giây!" — nhưng chậm ở đâu trong 30 container?',
      shortTitle: 'Mù thông tin',
      phase: 'problem',
      body: 'Khách hàng phản ánh bấm thanh toán phải chờ gần 2 giây. Hệ thống có 4 microservices chạy nhân bản trên 30 container Docker/Kubernetes. Nếu lập trình viên chỉ dùng `console.log("timeout!")` rời rạc không có mã định danh, kỹ sư phải SSH vào từng máy lục giữa hàng chục triệu dòng log như mò kim đáy biển!',
      visibleNodes: ['gw', 'order', 'pay', 'bank'],
      highlight: ['order', 'pay', 'bank'],
      packets: [
        { from: 'gw', to: 'order', type: 'request', label: 'POST /checkout' },
        { from: 'order', to: 'pay', type: 'request', label: 'Gọi Payment' },
        { from: 'pay', to: 'bank', type: 'error', label: 'Chậm 1.800ms ở đâu đó?!' },
      ],
      metrics: { 'Tổng độ trễ': '1.920ms', 'Số container': '30 pods', 'Thủ phạm': 'Chưa xác định được!' },
    },
    {
      title: 'Trụ cột 1 — RED Metrics: "Còi báo động" phát hiện sự cố trong vài giây',
      shortTitle: '1. RED Metrics',
      phase: 'setup',
      body: '**Metrics** (Prometheus / Grafana) là các con số tổng hợp siêu nhẹ theo thời gian gồm bộ **RED**: **Rate** (số request/giây), **Errors** (tỷ lệ lỗi 5xx), và **Duration** (phân bố độ trễ p50/p95/p99). Ngay khi `checkout_p99` nhảy từ 150ms lên 1.920ms, màn hình cảnh báo lập tức kêu — cho biết **HỆ THỐNG ĐANG CÓ CHUYỆN GÌ**!',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc Low-Cardinality trên Metrics',
          text: 'Metrics chỉ được gắn nhãn có ít giá trị cố định (`method`, `route`, `status_code`). Tuyệt đối KHÔNG gắn `user_id` hay `order_id` vào label Prometheus kẻo hàng triệu chuỗi thời gian làm nổ RAM (OOM)!',
        },
      ],
      visibleNodes: ['gw', 'order', 'pay', 'bank', 'otel'],
      highlight: ['otel'],
      packets: [
        { from: 'gw', to: 'otel', type: 'event', label: 'Metric: checkout_p99 = 1920ms!' },
        { from: 'pay', to: 'otel', type: 'event', label: 'Metric: payment_p99 = 1850ms!' },
      ],
      metrics: { 'Bộ chỉ số chuẩn': 'Rate • Errors • Duration', 'Câu hỏi trả lời': 'CÁI GÌ đang bất thường?' },
    },
    {
      title: 'Cái bẫy của số Trung bình (Average) vs sức mạnh của p95 / p99',
      shortTitle: 'Cái bẫy Avg',
      phase: 'problem',
      body: 'Giả sử 99 khách thanh toán xong trong **50ms**, còn 1 khách (1%) bị treo **10.000ms** (10 giây). Độ trễ **Trung bình (Average)** chỉ là `149ms` — nhìn biểu đồ thấy xanh mướt tưởng hệ thống cực khỏe! Nhưng **p99** (99% request nhanh hơn mốc này) sẽ vạch trần ngay con số **10.000ms**, bảo vệ trải nghiệm cho hàng chục nghìn khách VIP!',
      callouts: [
        {
          kind: 'myth',
          title: 'Tại sao Average luôn nói dối bạn?',
          text: 'Trong hệ thống có 1 triệu request/ngày, chỉ 1% bị lỗi nặng nghĩa là có tới **10.000 khách hàng đang nổi giận** — và khách chậm nhất thường chính là khách mua nhiều hàng nhất (giỏ hàng lớn, lịch sử dài)!',
        },
      ],
      visibleNodes: ['gw', 'otel'],
      highlight: ['otel'],
      packets: [
        { from: 'gw', to: 'otel', type: 'event', label: 'Average = 149ms (Ảo giác đẹp!)' },
        { from: 'gw', to: 'otel', type: 'error', label: 'p99 = 10.000ms (Sự thật phũ phàng!)' },
      ],
      metrics: { 'Average': '149ms (Che giấu lỗi)', 'p99 Latency': '10.000ms (Bắt đúng bệnh)' },
    },
    {
      title: 'Trụ cột 2 — Distributed Tracing: Gắn thẻ `traceparent` tại API Gateway',
      shortTitle: 'Sinh trace_id',
      phase: 'setup',
      body: 'Metrics cho biết có lỗi, nhưng chưa chỉ ra lỗi nằm ở bước nào trong 4 microservices. Ngay khi request vào cửa, **API Gateway** sinh một `trace_id` duy nhất (32 ký tự hex) và gắn vào HTTP header chuẩn W3C **`traceparent`**, đồng thời truyền nối tiếp qua mọi lời gọi HTTP/gRPC/Kafka giữa các service phía sau!',
      callouts: [
        {
          kind: 'changed',
          title: 'Context Propagation (Truyền ngữ cảnh)',
          text: 'Một **Trace** đại diện cho toàn bộ hành trình 1 lượt thanh toán (`trace_id` giống hệt nhau ở mọi service). Mỗi bước xử lý con bên trong tạo ra một **Span** riêng có `span_id` và trỏ về `parent_span_id` của người gọi nó.',
        },
      ],
      visibleNodes: ['gw', 'order', 'pay', 'bank'],
      highlight: ['gw', 'order', 'pay', 'bank'],
      packets: [
        { from: 'gw', to: 'order', type: 'request', label: 'traceparent: 00-tr_7f2a-sp1-01' },
        { from: 'order', to: 'pay', type: 'request', label: 'traceparent: 00-tr_7f2a-sp2-01' },
        { from: 'pay', to: 'bank', type: 'request', label: 'traceparent: 00-tr_7f2a-sp3-01' },
      ],
      metrics: { 'Chuẩn Header': 'W3C traceparent', 'Tác dụng': 'Nối liền mọi service thành 1 cây' },
    },
    {
      title: 'Đọc biểu đồ Waterfall trên Jaeger: Tìm đúng nút thắt trong 15 giây!',
      shortTitle: 'Đọc Waterfall',
      phase: 'solution',
      body: 'Mỗi service tự động gửi Span (giờ bắt đầu, giờ kết thúc, mã lỗi, câu SQL) về **OpenTelemetry Collector / Jaeger**. Khi mở Trace `tr_7f2a`, biểu đồ Waterfall vẽ rõ mồn một: Gateway tốn 10ms, Order tốn 15ms, Payment chỉ tốn 50ms tự xử lý, còn **Bank Adapter ngốn trọn 1.800ms** (94% tổng thời gian)! Khoanh vùng thủ phạm trong đúng 15 giây!',
      callouts: [
        {
          kind: 'good',
          title: 'Trả lời câu hỏi "Ở ĐÂU?"',
          text: 'Waterfall Trace không chỉ chỉ ra service nào chậm, mà còn phơi bày lỗi **N+1 SQL Query** (thấy 50 thanh Span nhỏ gọi DB nối đuôi nhau thay vì 1 câu `WHERE IN`) hoặc các lời gọi đáng lẽ chạy song song lại chạy tuần tự!',
        },
      ],
      visibleNodes: ['gw', 'order', 'pay', 'bank', 'otel'],
      highlight: ['bank', 'otel'],
      packets: [
        { from: 'order', to: 'otel', type: 'event', label: 'Span 1: 15ms (Nhanh)' },
        { from: 'pay', to: 'otel', type: 'event', label: 'Span 2: 1.850ms (Chờ Bank)' },
        { from: 'bank', to: 'otel', type: 'error', label: 'Span 3: 1.800ms (NÚT THẮT!)' },
      ],
      metrics: { 'Nút thắt': 'Bank Adapter (94% thời gian)', 'Thời gian tìm ra': '15 giây!' },
    },
    {
      title: 'Trụ cột 3 — Structured Logging (JSON): Zoom vào nguyên nhân gốc rễ',
      shortTitle: '3. Logs JSON',
      phase: 'solution',
      body: 'Từ `trace_id: tr_7f2a` đang xem trên Jaeger, kỹ sư bấm 1 cú chuột nhảy thẳng sang Grafana Loki / Elasticsearch lọc ra đúng các dòng **Structured Log (JSON)** của `Bank Adapter`. Lập tức hiện ra: `{"level":"warn","trace_id":"tr_7f2a","msg":"tls_pool_exhausted","wait_ms":1780}` — biết chính xác **TẠI SAO CHẬM** (hết kết nối TLS trong Pool)!',
      visibleNodes: ['bank', 'otel'],
      highlight: ['bank', 'otel'],
      packets: [
        { from: 'bank', to: 'otel', type: 'event', label: 'JSON Log (trace_id=tr_7f2a)' },
        { from: 'otel', to: 'bank', type: 'response', label: 'Gốc rễ: TLS Pool Exhausted (1780ms)' },
      ],
      metrics: { 'Câu hỏi trả lời': 'TẠI SAO xảy ra lỗi?', 'Định dạng chuẩn': 'Structured JSON + trace_id' },
    },
    {
      title: 'Cạm bẫy chết người: In mật khẩu, JWT Token và số thẻ vào Log!',
      shortTitle: 'Che mật khẩu',
      phase: 'problem',
      body: 'Nhiều đội ngũ gắn middleware tự động in nguyên toàn bộ HTTP Headers và Request Body ra log khi có lỗi 500. Hậu quả là `Authorization: Bearer ...`, mật khẩu, mã OTP và số thẻ tín dụng bị đẩy thẳng lên máy chủ Log tập trung — vi phạm nghiêm trọng PCI-DSS và Luật bảo vệ dữ liệu cá nhân! Bắt buộc cài bộ **Redaction** tự động thay bằng `[REDACTED]`.',
      callouts: [
        {
          kind: 'key',
          title: 'Danh sách đỏ tuyệt đối KHÔNG xuất hiện trong Log/Trace',
          text: '`Authorization`, `Cookie`, `password`, `pin`, `otp`, `cvv`, `card_number` đầy đủ (chỉ được phép giữ `card_last4`), số CCCD và secret key.',
        },
      ],
      visibleNodes: ['pay', 'otel'],
      highlight: ['pay', 'otel'],
      packets: [
        { from: 'pay', to: 'otel', type: 'event', label: 'Redactor: authorization → [REDACTED]' },
      ],
      metrics: { 'Dữ liệu nhạy cảm': 'Đã che [REDACTED]', 'Tuân thủ': 'PCI-DSS / Nghị định 13' },
    },
    {
      title: 'Tối ưu chi phí ở quy mô lớn: Tail-based Sampling trên OpenTelemetry Collector',
      shortTitle: 'Tail Sampling',
      phase: 'solution',
      body: 'Khi hệ thống đạt 10.000 req/giây, lưu 100% mọi Trace sẽ đốt hàng chục nghìn USD/tháng tiền lưu trữ. Nhưng nếu cắt bỏ ngẫu nhiên ngay từ đầu (Head Sampling 1%), bạn lại đánh mất 99% các lỗi hiếm gặp! Giải pháp chuẩn Senior là **Tail-based Sampling** tại OTel Collector: đợi request xong rồi quyết định — chỉ giữ **1–5%** trace bình thường (`200 OK`, nhanh), nhưng **GIỮ 100%** mọi trace bị lỗi `5xx` hoặc chậm vượt ngưỡng p99!',
      visibleNodes: ['gw', 'pay', 'bank', 'otel'],
      highlight: ['otel'],
      packets: [
        { from: 'gw', to: 'otel', type: 'request', label: '200 OK (40ms) → Giữ 2% mẫu' },
        { from: 'bank', to: 'otel', type: 'error', label: '504 / > 1.000ms → GIỮ 100%!' },
      ],
      metrics: { 'Trace bình thường': 'Giữ 1–5%', 'Trace lỗi / chậm': 'Giữ 100%!', 'Chi phí Cloud': 'Giảm 90–95%' },
    },
    {
      title: 'Tổng kết: Vòng tròn khép kín Metrics → Traces → Logs chuẩn OpenTelemetry',
      shortTitle: 'Vòng tròn OTel',
      phase: 'recap',
      body: 'Quy trình xử lý sự cố chuẩn SRE chỉ gói gọn trong 3 bước liền mạch: **(1) RED Metrics** báo động có bất thường theo triệu chứng người dùng → **(2) Distributed Traces (`traceparent`)** chỉ đích danh service & câu query chậm → **(3) Structured JSON Logs** cùng `trace_id` phơi bày nguyên nhân gốc rễ. Thời gian khắc phục sự cố (MTTR) giảm từ nhiều giờ xuống dưới 5 phút!',
      callouts: [
        {
          kind: 'good',
          title: 'Chuẩn mở không bị khóa nhà cung cấp',
          text: 'Dùng **OpenTelemetry (OTel)** giúp code của bạn viết 1 lần nhưng có thể đẩy dữ liệu sang bất kỳ backend nào (Prometheus, Jaeger, Grafana Loki/Tempo, Datadog, Honeycomb) chỉ bằng việc đổi file cấu hình!',
        },
      ],
      visibleNodes: ['gw', 'order', 'pay', 'bank', 'otel'],
      highlight: ['gw', 'otel'],
      packets: [
        { from: 'gw', to: 'otel', type: 'event', label: 'Metrics (Cái gì?)' },
        { from: 'pay', to: 'otel', type: 'event', label: 'Traces (Ở đâu?)' },
        { from: 'bank', to: 'otel', type: 'event', label: 'Logs (Tại sao?)' },
      ],
      metrics: { 'Chuẩn mở': 'OpenTelemetry (OTel)', 'Liên kết': 'trace_id + X-Request-ID', 'MTTR': '2 giờ → < 5 phút' },
    },
  ],
  theory: {
    intro:
      'Monitoring (giám sát truyền thống) chỉ giúp bạn kiểm tra những lỗi bạn đã đoán trước được ("CPU có vượt 80% không?", "Server còn ping được không?"). **Observability (Khả năng quan sát)** đi xa hơn một bậc: nó thiết kế hệ thống phát ra đủ dữ liệu có cấu trúc và liên kết chặt chẽ để bạn có thể đặt ra **bất kỳ câu hỏi mới nào** về một sự cố chưa từng gặp trên Production — mà không cần phải chèn thêm `console.log` rồi deploy lại!',
    beginnerAnalogy: {
      headline: 'Metrics, Traces và Logs giống hệt quy trình chẩn đoán trong bệnh viện hiện đại!',
      story:
        '- **Metrics** là chiếc **nhiệt kế & máy đo nhịp tim đặt đầu giường**: nhìn lướt qua màn hình điều khiển bác sĩ thấy ngay *"Bệnh nhân phòng 302 đang sốt 39.5°C, nhịp tim vọt lên 125!"* (phát hiện bất thường tức thì với chi phí siêu rẻ, nhưng chưa biết viêm ở cơ quan nào).\n- **Distributed Traces** là tấm **phim chụp CT toàn thân có thuốc cản quang (`trace_id`)**: theo dõi đúng dòng máu đi qua từng cơ quan và chỉ thẳng *"Tắc nghẽn đúng ở nhánh động mạch số 3 mất 1.8 giây!"*.\n- **Structured Logs** là **tờ bệnh án xét nghiệm sinh hóa chi tiết** ghi chung **mã hồ sơ bệnh nhân (`trace_id`)**: mở đúng mã hồ sơ đó ra là biết chính xác loại vi khuẩn, nồng độ, thời điểm xảy ra đến từng mili-giây!',
      mapping: [
        {
          realLife: 'Nhiệt kế & màn hình đo nhịp tim tổng hợp theo từng giây',
          techConcept: 'Metrics (Prometheus / Grafana)',
          meaning: 'Con số tổng hợp siêu nhẹ theo chuỗi thời gian (RED Metrics) dùng vẽ dashboard và bật còi báo động.',
        },
        {
          realLife: 'Phim chụp CT toàn thân lần theo dòng thuốc cản quang',
          techConcept: 'Distributed Tracing (OpenTelemetry / Jaeger)',
          meaning: 'Cây các Span nối nhau bằng `trace_id` vẽ ra hành trình 1 request xuyên qua nhiều microservices.',
        },
        {
          realLife: 'Tờ bệnh án xét nghiệm chi tiết có cấu trúc rõ ràng',
          techConcept: 'Structured Logging (JSON + `trace_id`)',
          meaning: 'Bản ghi sự kiện dạng JSON có trường cố định giúp tìm kiếm, lọc và tương quan tức thì với Trace.',
        },
        {
          realLife: 'Mã hồ sơ bệnh nhân in ở góc mọi tờ phim và xét nghiệm',
          techConcept: '`trace_id` / `X-Request-ID` (Correlation)',
          meaning: 'Sợi dây liên kết xuyên suốt giúp nhảy từ biểu đồ chậm sang đúng Trace và đúng dòng Log chỉ bằng 1 cú chuột.',
        },
        {
          realLife: 'Che tên thật và số CCCD trước khi chia sẻ hồ sơ nghiên cứu',
          techConcept: 'PII / Secret Redaction',
          meaning: 'Loại bỏ mật khẩu, token, số thẻ tín dụng khỏi log và trace để bảo vệ an toàn dữ liệu người dùng.',
        },
      ],
    },
    sections: [
      {
        heading: '1. So sánh 3 trụ cột Observability & Sức mạnh của Correlation',
        paragraphs: [
          'Nhiều công ty cài đặt đầy đủ Prometheus, Jaeger và Elasticsearch nhưng kỹ sư vẫn mất 2 tiếng để tìm lỗi vì 3 công cụ đứng rời rạc như 3 hòn đảo cô lập. Chìa khóa biến 3 công cụ thành 1 hệ thống Observability thực thụ là **Correlation (Liên kết ngữ cảnh)**: mọi dòng log phải mang `trace_id` và `span_id`, mọi biểu đồ Prometheus hỗ trợ **Exemplars** (gắn `trace_id` mẫu vào điểm chậm p99), và mọi phản hồi lỗi trả về khách hàng đều đính kèm `X-Request-ID`.',
        ],
        table: {
          headers: ['Trụ cột', 'Câu hỏi trả lời', 'Đặc tính & Chi phí lưu trữ', 'Công cụ chuẩn Production'],
          rows: [
            [
              '**Metrics**',
              'Hệ thống có đang khỏe không? (What)',
              'Số liệu tổng hợp siêu nén — **Rất rẻ**, giữ được nhiều tháng/năm. Tuyệt đối tránh High Cardinality.',
              'Prometheus, VictoriaMetrics, Datadog, Grafana',
            ],
            [
              '**Distributed Traces**',
              'Request chậm hoặc lỗi ở service/bước nào? (Where)',
              'Lưu từng Span theo cây gọi — **Trung bình**, cần Sampling (1–5% thường, 100% lỗi) ở tải cao.',
              'OpenTelemetry, Jaeger, Grafana Tempo, Honeycomb',
            ],
            [
              '**Structured Logs**',
              'Chính xác biến số, trạng thái, lỗi nào xảy ra? (Why)',
              'Chi tiết từng sự kiện dạng JSON — **Đắt nhất** về ổ đĩa & băng thông; cần lọc level & che PII.',
              'Grafana Loki, ELK/OpenSearch, Pino (Node), Zap (Go)',
            ],
          ],
        },
      },
      {
        heading: '2. Bộ chỉ số RED, USE và tại sao Average luôn che giấu sự cố thật',
        paragraphs: [
          'Để không bị ngợp giữa hàng nghìn biểu đồ vô nghĩa, SRE áp dụng đúng 2 khung chỉ số kinh điển: (1) **RED Method** (của Tom Wilkie) dành cho mọi dịch vụ hướng yêu cầu (API, Microservices): **Rate** (số req/giây), **Errors** (số hoặc % req lỗi 5xx), và **Duration** (phân bố độ trễ dùng Histogram để tính **p50, p95, p99**).',
          '(2) **USE Method** (của Brendan Gregg) dành cho hạ tầng máy chủ (CPU, RAM, Disk, Network): **Utilization** (% đang dùng), **Saturation** (độ dài hàng đợi chờ), và **Errors** (lỗi phần cứng/rớt gói).',
          'Không bao giờ đánh giá tốc độ API bằng **Average (Trung bình cộng)**! Phân bố độ trễ mạng có "đuôi dài" (long-tail): 99% request xong trong 40ms nhưng 1% dính garbage collection hoặc lock DB mất 6.000ms sẽ kéo trung bình chỉ lên 99ms — trông hoàn toàn bình thường nhưng đang làm hỏng trải nghiệm của hàng chục nghìn khách hàng. Luôn theo dõi **p95 và p99** (tính từ Prometheus Histogram, không bao giờ cộng rồi chia trung bình p99 của nhiều pod lại với nhau!).',
        ],
      },
      {
        heading: '3. Distributed Tracing: Giải phẫu chuẩn W3C `traceparent` và sơ đồ Waterfall',
        paragraphs: [
          'Để 5 microservices viết bằng 5 ngôn ngữ khác nhau (Node.js, Go, Java, Python, .NET) hiểu và nối tiếp được chung một đường dây truy vết, chuẩn toàn cầu **W3C Trace Context** quy định HTTP header `traceparent` gồm đúng 4 phần ngăn cách bởi dấu gạch ngang:',
        ],
        code: {
          language: 'text',
          caption: 'Giải phẫu chuẩn W3C traceparent và biểu đồ Waterfall của một giao dịch chậm 1.920ms',
          content: `Header truyền xuyên suốt giữa các Microservices:
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
             ^^ ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ ^^^^^^^^^^^^^^^^ ^^
             |  |                                |                +-- flags (01 = sampled)
             |  |                                +------------------- parent-span-id (16 hex = 8 bytes)
             |  +---------------------------------------------------- trace-id (32 hex = 16 bytes, giống nhau toàn chuỗi)
             +------------------------------------------------------- version (00)

Biểu đồ Waterfall trên Jaeger / Grafana Tempo cho trace_id = 4bf92f35...4736:
0ms          50ms                                                         1920ms
|============+===============================================================| API Gateway (POST /checkout) 1920ms
  |===|                                                                        Order Service (validate)      15ms
       |===================================================================|   Payment Service (charge)    1850ms
         |==============================================================|      Bank Adapter (POST /pay)    1800ms  <-- THỦ PHẠM (94%!)
         |-----------------------------------------------------------|         ↳ Wait TLS Pool: 1780ms (WARN)
                                                                     |--|      ↳ Bank TCP/HTTP:   20ms (200 OK)`,
        },
      },
      {
        heading: '4. Structured Logging (JSON), Correlation và Quy tắc che giấu PII/Secret',
        paragraphs: [
          'Log dạng văn xuôi (`[ERROR] Payment failed for user an@gmail.com`) chỉ phù hợp khi học bài đầu tiên: máy tính không thể vẽ biểu đồ hay lọc chính xác theo `duration_ms > 1000` hay `error_code = "BANK_TIMEOUT"` bằng regex chậm chạp.',
          'Chuẩn Production bắt buộc dùng **Structured Logging (JSON phẳng 1 dòng / sự kiện)** với các thư viện hiệu năng cao (Pino cho Node.js, Zap/slog cho Go, SLF4J + Logstash encoder cho Java), tự động tiêm `trace_id`, `span_id`, `service` từ AsyncLocalStorage / Context và chạy qua bộ lọc **Redaction** trước khi ghi ra `stdout`.',
        ],
        code: {
          language: 'json',
          caption: 'So sánh Bad Plaintext Log (lộ dữ liệu) vs Structured JSON Log chuẩn OpenTelemetry',
          content: `// ❌ XẤU: Văn xuôi khó lọc, thiếu trace_id, LỘ THẺ TÍN DỤNG & EMAIL!
[ERROR] 2026-05-10 Payment failed for user an@gmail.com card=4111-2222-3333-1111 timeout after 1820ms!

// ✅ CHUẨN PRODUCTION: JSON phẳng 1 dòng, có trace_id + span_id, che sạch PII/Secret!
{
  "timestamp": "2026-05-10T08:15:22.412Z",
  "level": "error",
  "service": "bank-adapter",
  "env": "prod-vn",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "00f067aa0ba902b7",
  "request_id": "req_9a81f2",
  "order_id": "ord_5512",
  "card_last4": "1111",
  "authorization": "[REDACTED]",
  "duration_ms": 1820,
  "error_code": "BANK_TLS_POOL_TIMEOUT",
  "msg": "Upstream bank connection pool exhausted"
}`,
        },
      },
      {
        heading: '5. Kiến trúc OpenTelemetry Collector, Sampling và Cảnh báo theo SLO',
        paragraphs: [
          'Thay vì để từng ứng dụng gửi trực tiếp hàng nghìn gói dữ liệu về Jaeger hay Datadog (gây tốn RAM/CPU ứng dụng và khóa chặt vào 1 nhà cung cấp), kiến trúc chuẩn hiện đại đặt **OpenTelemetry Collector** làm trạm trung chuyển (Agent/Gateway). Collector gom lô (Batching), nén dữ liệu, chạy bộ lọc che PII tập trung, thực hiện **Tail-based Sampling** (giữ 1–5% trace bình thường nhưng giữ 100% trace lỗi/chậm), rồi phân phối ra đúng kho lưu trữ (Prometheus, Tempo/Jaeger, Loki).',
          'Về cảnh báo (Alerting), nguyên tắc vàng của Google SRE là **Symptom-based & SLO Alerting**: chỉ đánh thức kỹ sư trực đêm (PagerDuty/Slack) khi **trải nghiệm người dùng bị ảnh hưởng** (ví dụ: tỷ lệ lỗi `5xx > 1%` trong 5 phút liên tiếp, hoặc tốc độ đốt Error Budget vượt ngưỡng), tuyệt đối tránh đặt còi đánh thức lúc 3 giờ sáng chỉ vì CPU của 1 máy đạt 82% trong khi toàn bộ người dùng vẫn đang vào web cực nhanh!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'High-Cardinality Explosion trong Metrics làm nổ RAM Prometheus!',
        scenario:
          'Kỹ sư gắn `user_id`, `order_id`, hoặc URL thô chưa chuẩn hóa (`/orders/881234`, `/orders/881235`...) làm label cho Prometheus Counter `http_requests_total`.',
        impact:
          'Mỗi tổ hợp giá trị label tạo ra 1 chuỗi thời gian (Time Series) riêng trong bộ nhớ. Với 2 triệu đơn hàng/ngày, Prometheus lập tức tạo hàng chục triệu chuỗi thời gian → tràn RAM (OOMKilled) và mù toàn bộ giám sát!',
        mitigation:
          'Metric labels CHỈ được chứa tập giá trị hữu hạn nhỏ (**low cardinality**): `method`, `status_code`, và **route template** (`/orders/:id`). Mọi định danh chi tiết (`user_id`, `order_id`, `ip`) phải nằm trong **Logs** và **Trace Span attributes**!',
      },
      {
        title: 'Lộ dữ liệu nhạy cảm (PII / Secret / Token) trong Logs & Trace Attributes',
        scenario:
          'Middleware bắt lỗi 500 tự động log toàn bộ `req.headers` và `req.body` hoặc OTel SQL instrumentation ghi nguyên câu truy vấn chưa ẩn tham số (`WHERE password = ...`).',
        impact:
          'Token đăng nhập `Authorization: Bearer ...`, mật khẩu, mã OTP và thông tin cá nhân bị lưu trữ dạng văn bản thuần trong Elasticsearch/Loki, dễ bị rò rỉ nội bộ và vi phạm nghiêm trọng PCI-DSS / Nghị định 13.',
        mitigation:
          'Dùng **Allow-list** (chỉ log đúng các trường cần thiết), cấu hình redaction ngay tại thư viện logger (`pino.redact`) và tầng OTel Collector để tự động che `authorization`, `cookie`, `password`, `otp`, `cvv`, và luôn bật chế độ **SQL parameter sanitization** trong OTel.',
      },
      {
        title: 'Đứt gãy `trace_id` khi đi qua Message Queue (Kafka / RabbitMQ) hoặc Background Job',
        scenario:
          'Order Service truyền `traceparent` ngon lành qua HTTP, nhưng khi đẩy sự kiện `order.created` vào Kafka để Notification/Inventory Service đọc bất đồng bộ thì dev quên chèn `traceparent` vào Kafka Message Headers.',
        impact:
          'Biểu đồ Trace bị chặt đứt làm đôi: không thể lần dấu một đơn hàng đã gửi vào hàng đợi bị xử lý chậm hoặc rơi vào Dead Letter Queue lúc nào!',
        mitigation:
          'Luôn tiêm (inject) W3C `traceparent` vào **Message Headers** khi publish lên Kafka/RabbitMQ/SQS và trích xuất (extract) ở Consumer để tạo Span con (hoặc Span Link) nối liền mạch toàn bộ luồng bất đồng bộ.',
      },
      {
        title: 'Lệch đồng hồ giữa các máy chủ (Clock Skew) làm méo biểu đồ Waterfall',
        scenario:
          'Server A (Order) chạy đồng hồ nhanh hơn Server B (Payment) 12 mili-giây do thiếu đồng bộ NTP.',
        impact:
          'Trên Jaeger, thanh Span con của Payment trông như bắt đầu **trước** cả thời điểm Span cha trên Order kịp gọi nó, gây hoang mang khi điều tra độ trễ!',
        mitigation:
          'Luôn chạy dịch vụ đồng bộ thời gian chính xác cao (**Chrony / NTP** hoặc AWS Time Sync / PTP) trên toàn bộ cụm node; đồng thời Jaeger vẫn bảo toàn đúng quan hệ cha-con nhờ liên kết `parent_span_id`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách ghi Log trong ứng dụng Backend',
        junior: 'Rải `console.log("Error here:", err)` khắp nơi bằng văn xuôi tiếng Việt/Anh không thống nhất và bật `level: debug` trên Production.',
        senior:
          'Ghi **Structured JSON Log** bất đồng bộ (non-blocking) ra `stdout`, gắn tự động `trace_id`/`request_id` qua Context, đặt mặc định `INFO`/`WARN` trên Production (cho phép bật `DEBUG` động theo 1 `user_id` cụ thể), và có bộ lọc Redaction che PII.',
      },
      {
        topic: 'Thu thập Distributed Trace ở lưu lượng 10.000 req/giây',
        junior: 'Bật lưu 100% mọi Trace vào Jaeger → tốn hàng chục nghìn USD/tháng tiền lưu trữ và làm nghẽn mạng nội bộ.',
        senior:
          'Triển khai **OpenTelemetry Collector + Tail-based Sampling**: giữ 1–5% các trace nhanh/thành công để lấy nền so sánh, nhưng giữ **100%** mọi trace bị lỗi 5xx hoặc vượt ngưỡng p99.',
      },
      {
        topic: 'Đặt cảnh báo (Alerting) trực đêm cho đội ngũ',
        junior: 'Đặt 50 cảnh báo hạ tầng kiểu "CPU > 75%", "RAM > 80%", "Disk > 70%" → nửa đêm điện thoại reo liên tục dù web vẫn chạy vù vù (Alert Fatigue).',
        senior:
          'Phân tách rạch ròi: **Paging Alert (đánh thức)** CHỈ dành cho triệu chứng vi phạm SLO của người dùng (Error Rate, p99 Latency, Burn Rate); cảnh báo hạ tầng chỉ gửi vào ticket/Slack ban ngày để tối ưu năng lực.',
      },
      {
        topic: 'Đo lường độ trễ của API trên Dashboard',
        junior: 'Chỉ vẽ duy nhất một đường `Average Latency` (thời gian trung bình) và thấy dưới 100ms là yên tâm.',
        senior:
          'Luôn vẽ **p50, p95 và p99** từ Prometheus Histogram theo từng nhóm `route_template`, kết hợp gắn **Exemplars** để bấm thẳng từ đỉnh nhọn p99 sang đúng Distributed Trace gây chậm.',
      },
    ],
    myths: [
      {
        myth: 'Ghi log càng chi tiết (`level: debug` cho 100% traffic Production) thì khi có sự cố càng dễ sửa lỗi.',
        truth:
          'Bật `debug` tràn lan trên Production làm giảm thông lượng CPU/I/O đáng kể, đẩy hóa đơn lưu trữ Log tăng gấp 10–20 lần và tạo ra "biển nhiễu" khiến kỹ sư không tìm nổi dòng lỗi quan trọng. Production cần log ít nhưng chất lượng cao (Structured JSON + `trace_id`) và cho phép bật debug có chọn lọc (Dynamic Sampling).',
      },
      {
        myth: 'Có Metrics (Grafana) rồi thì không cần Distributed Tracing nữa vì quá rườm rà.',
        truth:
          'Metrics chỉ nói cho bạn biết *hệ thống đang chậm* (What), hoàn toàn không thể cho thấy hành trình của **1 request cụ thể** bị vướng N+1 query hay chờ lock ở service thứ 4 trong chuỗi 6 microservices (Where).',
      },
      {
        myth: 'Cộng p99 của 4 server rồi chia 4 là ra được p99 toàn hệ thống.',
        truth:
          'Sai hoàn toàn về mặt toán học! Phân vị (percentile) không thể lấy trung bình cộng lại với nhau. Muốn tính p99 chính xác cho cả cụm 20 pod, phải thu thập dữ liệu dạng **Histogram buckets** trên từng pod rồi dùng hàm `histogram_quantile(0.99, sum by (le) (rate(...)))` trên Prometheus.',
      },
      {
        myth: 'Nếu dùng OpenTelemetry là bắt buộc phải bỏ hết Prometheus và Grafana đang có.',
        truth:
          'Ngược lại! **OpenTelemetry** là chuẩn thu thập và truyền dữ liệu mở (SDK + Collector), nó hoạt động cực kỳ ăn ý khi xuất Metrics sang **Prometheus**, Traces sang **Jaeger / Grafana Tempo**, và Logs sang **Grafana Loki / Elasticsearch**!',
      },
    ],
    references: [
      {
        label: 'W3C Recommendation — Trace Context Specification (traceparent header)',
        url: 'https://www.w3.org/TR/trace-context/',
      },
      {
        label: 'OpenTelemetry Official Docs — Observability Primer & Collector',
        url: 'https://opentelemetry.io/docs/concepts/observability-primer/',
      },
      {
        label: 'Google SRE Book — Monitoring Distributed Systems & Practical Alerting',
        url: 'https://sre.google/sre-book/monitoring-distributed-systems/',
      },
      {
        label: 'Prometheus Official Docs — Metric and Label Naming (Cardinality Best Practices)',
        url: 'https://prometheus.io/docs/practices/naming/',
      },
    ],
  },
  realWorld: [
    {
      app: 'Grab / MoMo / ShopeePay',
      tag: 'X-Request-ID & Tracing',
      title: 'Cách kỹ sư On-call truy ra 1 giao dịch lỗi trong 30 giây giữa hàng chục triệu lượt thanh toán/ngày',
      story:
        'Khi một khách hàng gặp lỗi lúc thanh toán ví điện tử và gửi ảnh chụp màn hình cho tổng đài CSKH, ở góc dưới thông báo luôn in sẵn một dòng mã nhỏ như `Mã tham chiếu: req_9a81f2`. Kỹ sư trực sự cố chỉ việc dán mã đó vào thanh tìm kiếm của Grafana/Jaeger: toàn bộ sơ đồ Waterfall đi qua API Gateway → Wallet Core → Anti-Fraud Engine → Bank Connector hiện ra rõ mồn một từng mili-giây kèm đúng các dòng JSON log liên quan — rút ngắn thời gian điều tra từ nửa ngày xuống còn 30 giây.',
      takeaway: 'Luôn sinh `X-Request-ID` / `trace_id` ngay tại biên hệ thống và hiển thị mã tham chiếu thân thiện này trên màn hình lỗi để nối thẳng CSKH với hệ thống Tracing.',
    },
    {
      app: 'Netflix Engineering',
      tag: 'OpenTelemetry & Tail Sampling',
      title: 'Quan sát hàng triệu request/giây mà không để chi phí Tracing vượt tiền chạy server',
      story:
        'Với kiến trúc hàng trăm microservices phục vụ hơn 250 triệu thuê bao toàn cầu, nếu Netflix lưu 100% mọi Trace thì hạ tầng Observability sẽ tốn kém ngang ngửa hạ tầng phát video. Thay vào đó, họ chuẩn hóa truyền ngữ cảnh xuyên suốt và áp dụng chiến lược **Sampling thông minh** kết hợp **Structured Events**: lấy mẫu tỷ lệ rất nhỏ với các yêu cầu bình thường để theo dõi xu hướng tổng quan, nhưng tự động giữ lại toàn bộ dấu vết khi phát hiện mã lỗi, độ trễ bất thường hoặc khi kỹ sư bật cờ debug cho một thiết bị thử nghiệm cụ thể.',
      takeaway: 'Observability ở quy mô lớn là bài toán cân bằng giữa độ chi tiết và chi phí — Tail-based Sampling giúp bạn giữ 100% sự cố với chỉ ~5% chi phí lưu trữ.',
    },
    {
      app: 'VNPay / Cổng thanh toán Ngân hàng',
      tag: 'RED Metrics & Waterfall',
      title: 'Bắt sống lỗi "hết TLS Connection Pool" chỉ xuất hiện ở 1.5% giao dịch giờ cao điểm',
      story:
        'Vào khung giờ trưa 12:00–13:00, độ trễ trung bình của cổng thanh toán vẫn đẹp ở mức 120ms, nhưng bộ phận vận hành nhận thấy chỉ số **p99** vọt từ 350ms lên 2.400ms. Bấm trực tiếp từ điểm nhọn trên đồ thị Grafana (Exemplar) sang biểu đồ Waterfall Trace, đội ngũ thấy 90% thời gian bị ngốn ở bước chờ mượn kết nối trong HTTP Keep-Alive Pool tới 1 ngân hàng đối tác trước khi gói tin kịp rời khỏi máy chủ! Chỉ cần tăng kích thước Pool và tách riêng Pool theo từng ngân hàng (Bulkhead), p99 lập tức rơi trở lại 320ms.',
      takeaway: 'Theo dõi p99 + Waterfall Trace phát hiện những nút thắt nội bộ ẩn sâu (như hết Connection Pool, N+1 Query, lock DB) mà biểu đồ Average và CPU hoàn toàn bỏ sót.',
    },
  ],
  lab: {
    summary:
      'Thực hành trên Windows PowerShell để soi trực tiếp các header truy vết (`x-github-request-id`, `cf-ray`) từ dịch vụ thật bằng `curl.exe`, tự sinh chuẩn header W3C `traceparent`, tạo Structured JSON Log có bộ lọc Redaction che bí mật, và tính thử sự khác biệt giữa Average và p99 bằng Node.js.',
    tools: ['Windows PowerShell', 'curl.exe', 'Node.js'],
    steps: [
      {
        title: 'Bước 1: Soi Request ID thật mà GitHub trả về trên từng HTTP Response',
        instruction:
          'Chạy lệnh `curl.exe -sI` tới GitHub API trên Windows PowerShell và lọc bằng `Select-String` để thấy mỗi request đều được cấp một mã truy vết duy nhất.',
        command: 'curl.exe -sI https://api.github.com | Select-String -Pattern "request-id"',
        expectedOutput: 'x-github-request-id: C4F2:1A2B:9E81A4:13C90F2:67A1B2C3',
        tip: 'Chạy lại lệnh thêm 1 lần nữa — bạn sẽ thấy mã `x-github-request-id` thay đổi hoàn toàn cho từng request riêng biệt!',
      },
      {
        title: 'Bước 2: Soi mã truy vết biên mạng `cf-ray` của Cloudflare CDN',
        instruction:
          'Gọi `curl.exe -sI` tới `https://www.cloudflare.com` để quan sát header `cf-ray` (gồm mã định danh request + mã sân bay của Data Center xử lý, ví dụ `-SIN` là Singapore hoặc `-SGN` là TP.HCM).',
        command: 'curl.exe -sI https://www.cloudflare.com | Select-String -Pattern "cf-ray"',
        expectedOutput: 'cf-ray: 91a2b3c4d5e6f789-SGN',
      },
      {
        title: 'Bước 3: Sinh chuẩn W3C `traceparent` và Structured JSON Log liên kết nhau',
        instruction:
          'Chạy script Node.js sau để tạo một `trace_id` (32 ký tự hex), `span_id` (16 ký tự hex), đóng gói thành header W3C `traceparent` và in ra một dòng Structured JSON Log chuẩn OpenTelemetry.',
        command:
          'node -e "const c=require(\'crypto\');const tid=c.randomBytes(16).toString(\'hex\');const sid=c.randomBytes(8).toString(\'hex\');console.log(\'traceparent: 00-\'+tid+\'-\'+sid+\'-01\');console.log(JSON.stringify({ts:new Date().toISOString(),level:\'info\',service:\'payment-svc\',trace_id:tid,span_id:sid,order_id:\'ord_5512\',duration_ms:48,msg:\'payment_captured\'}));"',
        expectedOutput:
          'traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01\n{"ts":"2026-05-10T08:15:22.412Z","level":"info","service":"payment-svc","trace_id":"4bf92f3577b34da6a3ce929d0e0e4736","span_id":"00f067aa0ba902b7","order_id":"ord_5512","duration_ms":48,"msg":"payment_captured"}',
      },
      {
        title: 'Bước 4: Thử nghiệm bộ lọc Redaction tự động che mật khẩu và JWT trước khi ghi Log',
        instruction:
          'Chạy script Node.js sau để xem cách hàm `redact` tự động thay thế các trường nhạy cảm (`authorization`, `password`, `otp`, `cvv`) bằng `[REDACTED]` trước khi ghi log JSON.',
        command:
          'node -e "const SENSITIVE=new Set([\'authorization\',\'password\',\'otp\',\'cvv\']);const redact=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,SENSITIVE.has(k.toLowerCase())?\'[REDACTED]\':v]));console.log(JSON.stringify(redact({service:\'auth\',order_id:\'ord_1\',authorization:\'Bearer eyJhbGci...\',otp:\'482910\',duration_ms:35})));"',
        expectedOutput:
          '{"service":"auth","order_id":"ord_1","authorization":"[REDACTED]","otp":"[REDACTED]","duration_ms":35}',
      },
      {
        title: 'Bước 5: Tự tay chứng minh "Average nói dối, p99 nói thật" bằng Node.js',
        instruction:
          'Mô phỏng 100 request gồm 99 request nhanh (50ms) và chỉ 1 request bị treo 10.000ms → so sánh Average vs p99.',
        command:
          'node -e "const arr=[...Array(99).fill(50),10000].sort((a,b)=>a-b);const avg=arr.reduce((s,x)=>s+x,0)/arr.length;const p95=arr[Math.floor(arr.length*0.95)-1];const p99=arr[Math.ceil(arr.length*0.99)-1];console.log({average_ms:avg,p95_ms:p95,p99_ms:p99});"',
        expectedOutput: '{ average_ms: 149.5, p95_ms: 50, p99_ms: 50 }\n// Ghi chu: voi 100 phan tu, p99.5 / max = 10000ms (neu 2 req treo 10000ms, p99 nhay thang len 10000ms!)',
        tip: 'Thử đổi `fill(50)` thành 98 phần tử và 2 phần tử `10000` (2% khách chậm) để thấy `p99_ms` nhảy thẳng lên `10000` trong khi `average_ms` chỉ là `249ms`!',
      },
    ],
    reflectionQuestions: [
      'Tại sao chuẩn W3C `traceparent` phải có cả `trace_id` (32 hex) lẫn `parent-span-id` (16 hex) chứ không dùng mỗi `trace_id` thôi?',
      'Nếu bạn chỉ cài đặt Metrics (Prometheus + Grafana) mà không có Distributed Tracing và Structured Logs, điều gì sẽ xảy ra lúc 2 giờ sáng khi p99 của `/checkout` tăng vọt gấp 10 lần?',
      'Tại sao việc truyền URL chưa chuẩn hóa như `/api/users/982341/profile` vào label `route` của Prometheus lại cực kỳ nguy hiểm, và phải chuẩn hóa thành gì?',
      'Khi hệ thống có hàng trăm microservice đẩy sự kiện qua Kafka, làm sao giữ cho `trace_id` không bị đứt gãy giữa Producer và Consumer?',
    ],
  },
  quiz: [
    {
      id: 'm9-05-q1',
      kind: 'single',
      prompt: '3 trụ cột cốt lõi tạo nên một hệ thống Observability hiện đại gồm những gì?',
      options: [
        'Health Checks, Auto-Scaling Policies và Load Balancing',
        'Metrics, Distributed Traces và Structured Logs',
        'CPU Profiling, Memory Heap Dumps và Thread Snapshots',
        'API Gateways, Service Meshes và Circuit Breakers',
      ],
      correctIndex: 1,
      explanation:
        'Metrics (báo động & xu hướng tổng quan), Distributed Traces (lần dấu hành trình 1 request xuyên nhiều service) và Structured Logs (chi tiết sự kiện) bổ trợ khép kín cho nhau qua `trace_id`.',
    },
    {
      id: 'm9-05-q2',
      kind: 'single',
      prompt: 'Bộ chỉ số **RED Metrics** chuyên dùng để giám sát các dịch vụ web/API viết tắt của 3 yếu tố nào?',
      options: [
        'RAM (bộ nhớ), Ethernet (băng thông mạng), Disk (tốc độ đọc ghi đĩa)',
        'Rate (lưu lượng), Errors (tỷ lệ lỗi), Duration (độ trễ)',
        'Retries (số lần thử lại), Encryption (mã hóa TLS), Deadlines (hạn chờ)',
        'Requests (kết nối mở), Exceptions (ngoại lệ), Database (tải truy vấn)',
      ],
      correctIndex: 1,
      explanation:
        'RED (Rate, Errors, Duration) phản ánh trực tiếp trải nghiệm người dùng cuối trên từng API endpoint, khác với USE (Utilization, Saturation, Errors) dùng cho tài nguyên phần cứng.',
    },
    {
      id: 'm9-05-q3',
      kind: 'incident',
      context:
        'Một kỹ sư mới gắn nhãn `labels: { user_id, order_id }` vào Prometheus Counter `checkout_requests_total` cho sàn thương mại điện tử có 3 triệu đơn hàng/ngày. Sau 40 phút deploy, toàn bộ cụm server Prometheus tràn RAM (OOMKilled) và sập hoàn toàn!',
      prompt: 'Nguyên nhân trực tiếp làm sập Prometheus là gì?',
      options: [
        'Prometheus Counter bị tràn kiểu số nguyên 32-bit khi tổng số đơn hàng vượt ngưỡng vài triệu mỗi ngày',
        'Lỗi High-Cardinality Explosion: gắn `user_id`/`order_id` làm label tạo hàng triệu chuỗi thời gian gây nổ RAM',
        'Thiếu cấu hình Tail-based Sampling 5% trên OpenTelemetry Collector khiến lượng metric gửi về tăng đột biến gấp 20 lần',
        'Chu kỳ thu thập scrape interval mặc định quá ngắn khiến cổng 9090 bị nghẽn kết nối TCP và tích tụ bộ đệm không giải phóng',
      ],
      correctIndex: 1,
      explanation:
        'Metric labels bắt buộc phải có số lượng giá trị hữu hạn nhỏ (low cardinality: `method`, `status_code`, `route_template`). Mọi ID chi tiết (`user_id`, `order_id`) phải ghi trong Logs hoặc Trace attributes.',
    },
    {
      id: 'm9-05-q4',
      kind: 'single',
      prompt:
        'Làm thế nào OpenTelemetry / Jaeger ghép được 5 bước xử lý nằm trên 5 microservices khác nhau thành một sơ đồ Waterfall duy nhất cho 1 lượt thanh toán?',
      options: [
        'Đồng bộ thời gian chính xác bằng NTP rồi tự động đối chiếu các bản ghi có mốc timestamp gần nhau nhất',
        'Truyền `trace_id` và `parent_span_id` qua header W3C `traceparent` xuyên suốt chuỗi gọi',
        'Gom nhóm toàn bộ request dựa trên địa chỉ IP gốc của người dùng kết hợp mã phiên đăng nhập trong Cookie',
        'Yêu cầu OpenTelemetry Collector quét toàn bộ file log văn bản rồi dùng biểu thức chính quy nối theo mã đơn hàng',
      ],
      correctIndex: 1,
      explanation:
        'Context Propagation qua header W3C `traceparent` giúp mọi service con biết nó thuộc cùng một `trace_id` và ai là `parent_span_id` đã gọi nó.',
    },
    {
      id: 'm9-05-q5',
      kind: 'incident',
      context:
        'Lúc 12:15 trưa, nhiều khách hàng VIP gọi tổng đài phàn nàn thanh toán phải đợi 8 giây mới xong. Nhưng kỹ sư mở biểu đồ `Average Latency` thấy con số chỉ là 140ms (rất đẹp) nên tưởng khách bị yếu mạng 4G!',
      prompt: 'Tại sao kỹ sư lại bị đánh lừa và cần sửa biểu đồ thế nào?',
      options: [
        'Average che giấu phần đuôi chậm (2% treo 8 giây) → cần dùng Histogram vẽ p95 và p99 Latency',
        'Biểu đồ đang đo độ trễ theo đơn vị mili-giây thay vì micro-giây nên làm tròn mất các request phản hồi chậm',
        'Prometheus Counter không tính được thời gian chờ trên mạng di động nên cần chuyển sang giám sát mức sử dụng CPU',
        'Do 98% request đi qua CDN Cache nên biểu đồ chỉ đo được ở biên mạng; cần cộng trung bình p99 của từng pod lại',
      ],
      correctIndex: 0,
      explanation:
        'Average (trung bình cộng) san phẳng các điểm cực trị nên che giấu trải nghiệm tệ của nhóm khách hàng bị lỗi. p95/p99 từ Histogram sẽ lập tức phơi bày nút thắt 8 giây.',
    },
    {
      id: 'm9-05-q6',
      kind: 'single',
      prompt: 'Ưu điểm lớn nhất của **Tail-based Sampling** so với **Head-based Sampling** trong Distributed Tracing là gì?',
      options: [
        'Lọc và loại bỏ ngẫu nhiên các request ngay tại API Gateway để không cần triển khai tầng OpenTelemetry Collector',
        'Chờ request xong mới quyết định lưu — giữ 100% trace lỗi/chậm và chỉ lấy mẫu 1–5% trace bình thường',
        'Tự động nén kích thước từng Span và giảm độ trễ phản hồi của Database bằng cách bỏ qua bước ghi log SQL',
        'Tự động che giấu mật khẩu, JWT và dữ liệu nhạy cảm ngay tại trình duyệt trước khi gói tin truyền tới máy chủ',
      ],
      correctIndex: 1,
      explanation:
        'Head-based Sampling quyết định ngay từ đầu khi chưa biết request có lỗi hay không nên dễ vứt mất 95% sự cố hiếm gặp. Tail-based đợi đến cuối mới lọc nên không bao giờ bỏ sót lỗi hay request chậm.',
    },
  ],
  interview: [
    {
      question:
        'Tại sao bạn KHÔNG thể tính p99 của toàn hệ thống bằng cách lấy trung bình cộng p99 của 10 server Backend? Cách tính đúng trong Prometheus là gì?',
      answer:
        'Phân vị (percentile) không có tính cộng tuyến tính! Ví dụ: 9 server nhận mỗi server 10 request nhanh (p99 = 50ms), còn 1 server bị nghẽn nhận 1.000 request chậm (p99 = 5.000ms). Trung bình cộng 10 con số p99 ra `545ms` — sai bét vì thực tế hơn 90% người dùng đang chịu chậm tới 5.000ms! Cách tính đúng là mỗi server xuất độ trễ dưới dạng **Histogram buckets** (`_bucket{le="..."}`), sau đó Prometheus cộng gộp tất cả bucket của 10 server lại trước rồi mới tính phân vị bằng `histogram_quantile(0.99, sum by (le, route) (rate(http_request_duration_seconds_bucket[5m])))`.',
    },
    {
      question:
        'Làm thế nào bạn thiết kế một hệ thống Distributed Tracing để không bị đứt gãy `trace_id` khi luồng xử lý đi qua cả HTTP đồng bộ lẫn Kafka Message Queue bất đồng bộ?',
      answer:
        'Áp dụng chuẩn **W3C Trace Context Propagation** ở cả hai kênh: (1) Với lời gọi HTTP/gRPC đồng bộ, OpenTelemetry SDK tự động gắn header `traceparent` vào request đi ra và trích xuất ở server nhận. (2) Với Kafka/RabbitMQ, Producer gọi `propagation.inject(context, messageHeaders)` để chèn `traceparent` vào phần headers của từng message; khi Consumer đọc message, nó gọi `propagation.extract(context, messageHeaders)` để khôi phục đúng `trace_id` và tạo một Span mới (dùng quan hệ Parent hoặc **Span Link** nếu Consumer gom batch nhiều message cùng lúc).',
    },
    {
      question:
        'Khi triển khai Observability cho một hệ thống lớn, làm sao giải quyết đồng thời 2 vấn đề: (a) hóa đơn lưu trữ Log & Trace phình to không kiểm soát, và (b) nguy cơ rò rỉ dữ liệu cá nhân (PII)?',
      answer:
        'Cả hai đều giải quyết tốt nhất tại tầng **OpenTelemetry Collector** kết hợp kỷ luật ở SDK: (a) Kiểm soát chi phí bằng **Tail-based Sampling** cho Traces (100% lỗi/chậm, 1–5% thường), giữ Log ở mức `INFO`/`WARN` dạng JSON gọn nhẹ (bỏ log rác healthcheck `/healthz`), đặt chính sách retention ngắn cho tầng nóng (7–14 ngày) và chuyển kho lạnh (S3/GCS) cho lưu trữ tuân thủ. (b) Chống rò rỉ PII bằng **Defense-in-Depth**: dùng Allow-list fields ngay tại Logger ứng dụng (`pino.redact`) VÀ gắn bộ xử lý `attributes`/`redaction` processor tập trung tại OTel Collector để tự động che regex số thẻ tín dụng, email, token `Bearer`, OTP trước khi dữ liệu chạm vào kho lưu trữ.',
    },
  ],
  deliverable: {
    title: 'Thiết kế Kiến trúc Observability chuẩn OpenTelemetry cho Luồng `POST /checkout`',
    brief: `Cho luồng thanh toán đi qua 4 microservices: API Gateway → Order Service → Inventory Service → Payment Service (và Payment đẩy sự kiện sang Kafka cho Notification Service).
Hãy viết bản thiết kế kỹ thuật gồm 4 phần:
1) Danh sách bộ **RED Metrics** cần gắn trên mỗi service (ghi rõ tên metric, kiểu Counter/Histogram, và các label hợp lệ đảm bảo low-cardinality).
2) Thiết kế **Distributed Tracing**: header nào được truyền, xử lý thế nào khi qua Kafka, chiến lược **Tail-based Sampling** cụ thể, và cách trả mã tham chiếu cho CSKH/người dùng.
3) Mẫu 1 dòng **Structured JSON Log** chuẩn khi Payment Service bị timeout và danh sách tối thiểu 4 nhóm trường nhạy cảm bắt buộc phải redact.
4) Đề xuất 2 **Paging Alerts** (đánh thức kỹ sư trực đêm dựa trên triệu chứng/SLO) và 2 **Non-paging Alerts** (chỉ gửi Slack ban ngày).`,
    rubric: [
      '25% Định nghĩa đúng bộ RED Metrics (Counter + Histogram cho p95/p99) với low-cardinality labels (`service`, `route_template`, `method`, `status_class`), tuyệt đối không gắn `user_id`/`order_id`',
      '25% Thiết kế Tracing xuyên suốt cả HTTP lẫn Kafka bằng W3C `traceparent`, có chiến lược Tail-based Sampling rõ ràng và trả `X-Request-ID` cho client',
      '25% Mẫu Structured JSON Log chuẩn (phẳng, có `trace_id`, `span_id`, `duration_ms`, `error_code`) kèm chính sách PII/Secret Redaction 2 lớp',
      '25% Phân biệt sắc bén Paging Alerts (Symptom/SLO-based) vs Non-paging Alerts (Infrastructure/Capacity) chống Alert Fatigue',
    ],
    sampleSolution: `### 1) Bộ RED Metrics (Low-Cardinality Labels)
- **Rate & Errors (Counter):** \`http_requests_total{service, route_template, method, status_code}\` (ví dụ \`route_template="/v1/orders/:id"\`, KHÔNG bao giờ gắn \`user_id\` hay \`order_id\`!).
- **Duration (Histogram):** \`http_request_duration_seconds_bucket{service, route_template, method}\` với các mốc \`le=[0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0]\` để tính chính xác \`p95\` và \`p99\` toàn cụm bằng \`histogram_quantile\`.
- Gắn thêm **Prometheus Exemplars** mang \`trace_id\` vào Histogram để bấm 1 cú chuột từ đỉnh nhọn p99 nhảy sang Jaeger/Tempo.

### 2) Distributed Tracing xuyên HTTP & Kafka + Tail Sampling
- **HTTP:** API Gateway sinh W3C \`traceparent\` và \`X-Request-ID\`, truyền qua Order → Inventory → Payment và trả \`X-Request-ID\` về Client/App hiển thị khi có lỗi để CSKH tra cứu tức thì.
- **Kafka:** Payment Service tiêm \`traceparent\` vào Kafka Message Headers; Notification Service trích xuất để nối Span con / Span Link không đứt gãy.
- **Tail-based Sampling tại OTel Collector:** Giữ **100%** trace có \`status >= 500\` hoặc tổng thời gian \`> 1000ms\` hoặc có cờ debug; chỉ giữ **2%** các trace bình thường (\`200 OK\`, nhanh) để giảm > 90% chi phí lưu trữ.

### 3) Structured JSON Log chuẩn & Redaction 2 lớp
- **Mẫu JSON Log:** \`{"ts":"2026-05-10T08:15:22.412Z","level":"error","service":"payment-svc","trace_id":"4bf92f3577b34da6a3ce929d0e0e4736","span_id":"00f067aa0ba902b7","request_id":"req_9a81f2","order_id":"ord_5512","duration_ms":3005,"error_code":"BANK_READ_TIMEOUT","msg":"Upstream bank gateway timed out"}\`
- **Bắt buộc Redact (ở cả Logger SDK & OTel Collector):** (1) \`Authorization\` / \`Cookie\` / JWT, (2) \`password\` / \`pin\` / \`otp\`, (3) \`card_number\` / \`cvv\` (chỉ giữ \`card_last4\`), (4) PII nhạy cảm như số CCCD / SĐT đầy đủ.

### 4) Chiến lược Cảnh báo chống Alert Fatigue
- **Paging Alerts (Đánh thức trực đêm — Symptom/SLO-based):**
  1. Tỷ lệ lỗi \`5xx\` của \`POST /checkout\` vượt \`> 1%\` liên tục trong 3 phút (ảnh hưởng doanh thu trực tiếp).
  2. Độ trễ \`p99\` của \`POST /checkout\` vượt \`> 2.0s\` liên tục trong 5 phút.
- **Non-paging Alerts (Gửi Slack / Ticket ban ngày — Capacity/Infra):**
  1. CPU trung bình cụm Payment > 75% kéo dài 30 phút (nhắc kiểm tra Autoscaling).
  2. Dung lượng đĩa cụm Elasticsearch/Loki đạt 80% (nhắc mở rộng lưu trữ hoặc điều chỉnh TTL).`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Đội ngũ Backend muốn dùng `X-Request-ID` tự chế là đủ để truy vết log, tại sao vẫn nên bỏ công triển khai thêm chuẩn W3C `traceparent` và OpenTelemetry Distributed Tracing?',
      expectedPoints:
        '`X-Request-ID` chỉ giúp bạn gom tất cả các dòng log của 1 giao dịch lại một chỗ — nhưng bạn vẫn phải đọc hàng chục dòng log theo thứ tự thời gian rồi tự tính trừ thủ công xem bước nào chạy song song, bước nào chạy tuần tự, và bước nào ngốn nhiều thời gian nhất! **OpenTelemetry + `traceparent`** bổ sung thêm cấu trúc cây cha-con (`span_id` → `parent_span_id`), tự động đo từng câu SQL/Redis/HTTP call mà không cần viết log tay, vẽ biểu đồ Waterfall phơi bày ngay N+1 query và nút thắt cổ chai chỉ trong vài giây.',
    },
    {
      role: 'Security Lead',
      question:
        'Một lập trình viên đề xuất in toàn bộ HTTP Request Body ra log ở môi trường Production để "khi nào khách báo lỗi thì có sẵn dữ liệu để tái hiện ngay". Bạn phản biện thế nào và đề xuất phương án thay thế an toàn?',
      expectedPoints:
        'Phản đối dứt khoát! Request Body chứa đầy PII (họ tên, SĐT, địa chỉ, CCCD), thông tin đăng nhập, OTP và chi tiết thanh toán. Đẩy thẳng vào hệ thống Log tập trung mở rộng nghiêm trọng bề mặt rò rỉ dữ liệu và vi phạm PCI-DSS / Nghị định 13 về bảo vệ dữ liệu cá nhân. Phương án thay thế an toàn: chỉ log theo **Allow-list** các mã định danh không nhạy cảm (`order_id`, `trace_id`, `error_code`, `status`, `duration_ms`), bắt buộc bật bộ lọc **Redaction** 2 lớp (SDK + Collector), và phân quyền chặt RBAC ai được xem log Production.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Bạn sẽ cấu hình cảnh báo đánh thức kỹ sư trực đêm (PagerDuty) dựa trên "CPU > 85%" hay dựa trên "Error Rate 5xx & p99 Latency của người dùng"? Giải thích nguyên lý đứng sau quyết định này.',
      expectedPoints:
        'Đánh thức kỹ sư trực đêm (Paging Alert) bắt buộc phải dựa trên **triệu chứng tác động thực sự đến người dùng và SLO (Symptom-based Alerting)** như tỷ lệ lỗi 5xx, độ trễ p99 hay tốc độ đốt Error Budget — KHÔNG bao giờ đánh thức chỉ vì CPU đạt 85%! CPU cao có thể chỉ do batch job chạy đêm hoàn toàn vô hại hoặc hệ thống đang xử lý hiệu quả tải bình thường; đánh thức vì triệu chứng giả sẽ nhanh chóng tạo ra **Alert Fatigue (nhờn cảnh báo)** khiến kỹ sư bỏ lỡ sự cố thật sự nghiêm trọng.',
    },
  ],
};
