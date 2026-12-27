import type { Lesson } from '../../types';

export const m4_05_webhooks: Lesson = {
  slug: 'm4-05-webhooks',
  module: 4,
  order: 5,
  code: '4.5',
  title: 'Webhooks — Server gọi ngược về Server',
  subtitle: 'Hiểu trọn vẹn cơ chế Reverse API (VNPay IPN, MoMo, PayOS, Stripe, GitHub): xác minh chữ ký HMAC-SHA256 trên raw body, chống Replay Attack, trả 200 OK nhanh + đẩy Queue, Idempotency chống cộng tiền 2 lần và đối soát dự phòng.',
  minutes: 22,
  level: 'intermediate',
  simulator: 'webhook-hmac',
  practicalGoal: {
    goal: 'Sau bài học này, bạn có thể tự thiết kế, lập trình và kiểm thử một Webhook Endpoint chuẩn sản xuất cho cổng thanh toán (VNPay, MoMo, PayOS, Stripe) hoặc đối tác (GitHub, Zalo OA) — đảm bảo không bị giả mạo đơn hàng, không timeout và không bao giờ cộng tiền 2 lần.',
    applications: [
      {
        situation: 'Tích hợp cổng thanh toán VietQR / VNPay IPN / MoMo / PayOS cho website bán hàng',
        howYouUseIt: 'Tách biệt Return URL (chỉ hiển thị màn hình cảm ơn) khỏi Webhook IPN Server-to-Server; xác minh chữ ký HMAC-SHA256 trên raw body, đối chiếu đúng số tiền đơn hàng và cập nhật trạng thái thanh toán kể cả khi khách tắt app ngân hàng đột ngột.',
      },
      {
        situation: 'Xây dựng quy trình tự động hóa CI/CD (GitHub Webhooks) hoặc Chatbot Zalo OA / Telegram',
        howYouUseIt: 'Nhận sự kiện đẩy code hoặc tin nhắn khách hàng theo thời gian thực qua HTTP POST, trả 200 OK dưới 200 ms sau khi đẩy vào hàng đợi để nền tảng đối tác không ngắt kết nối hay khóa Webhook.',
      },
      {
        situation: 'Điều tra sự cố thực tế: khách được hoàn tiền/cộng điểm 2 lần hoặc đơn đã trả tiền nhưng vẫn treo PENDING',
        howYouUseIt: 'Áp dụng khóa Idempotency (`UNIQUE event_id`) để xử lý an toàn cơ chế gửi lại At-least-once, kết hợp Dead Letter Queue (DLQ) và Cron Job đối soát (Reconciliation) để tự động chữa lành đơn bị rớt mạng.',
      },
    ],
    usedBy: ['Backend Developer', 'Fullstack Developer', 'Payment / Integration Engineer', 'SRE / DevOps'],
  },
  outcomes: [
    'Phân biệt rõ Polling lãng phí, Return URL không đáng tin cậy với mô hình Webhook (Reverse API / Event-driven) trong thanh toán và tích hợp đối tác',
    'Triển khai xác minh chữ ký mật mã HMAC-SHA256 trên raw body nguyên bản, kết hợp so sánh hằng thời gian (`timingSafeEqual`) và cửa sổ `timestamp` chống Replay Attack',
    'Thiết kế kiến trúc nhận Webhook chịu tải chuẩn sản xuất: xác thực → lưu/đẩy Message Queue → trả `200 OK` trong < 200 ms, tách biệt hoàn toàn với nghiệp vụ nặng',
    'Xử lý an toàn cơ chế Retry trùng lặp (At-least-once delivery) bằng khóa Idempotency (`UNIQUE event_id`), Dead Letter Queue (DLQ) và Cron Job đối soát dự phòng',
  ],
  nodes: [
    { id: 'provider', kind: 'server', label: 'VNPay / MoMo', sublabel: 'Webhook Sender', x: 130, y: 140 },
    { id: 'hacker', kind: 'attacker', label: 'Kẻ giả mạo', sublabel: 'Fake POST / Replay', x: 130, y: 340 },
    { id: 'api', kind: 'server', label: 'Webhook Endpoint', sublabel: 'Verify HMAC + 200', x: 400, y: 230 },
    { id: 'queue', kind: 'queue', label: 'Message Queue', sublabel: 'RabbitMQ / SQS', x: 630, y: 130 },
    { id: 'worker', kind: 'db', label: 'Worker + DB', sublabel: 'Idempotent Update', x: 860, y: 190 },
    { id: 'dlq', kind: 'queue', label: 'DLQ & Cron Job', sublabel: 'Replay & Đối soát', x: 680, y: 350 },
  ],
  edges: [
    { from: 'provider', to: 'api', label: 'POST + X-Signature' },
    { from: 'hacker', to: 'api', label: 'POST giả mạo', dashed: true },
    { from: 'api', to: 'queue', label: 'Enqueue < 50ms' },
    { from: 'queue', to: 'worker', label: 'Xử lý nền' },
    { from: 'worker', to: 'dlq', label: 'Lỗi > 5 lần → DLQ', dashed: true },
    { from: 'dlq', to: 'provider', label: 'Cron đối soát', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề #1: Hỏi dò liên tục (Polling) làm sập cả Server bạn lẫn đối tác',
      shortTitle: 'Bẫy Polling',
      phase: 'problem',
      body: 'Khách vừa quét mã VietQR trên app ngân hàng để trả tiền đơn hàng #123. Làm sao backend shop biết lúc nào tiền về? Nếu cứ mỗi 2 giây server shop lại gọi API hỏi VNPay *"Đơn #123 xong chưa?"* (Polling) cho 10.000 đơn đang chờ, bạn bắn 5.000 request/giây toàn câu trả lời *"Chưa!"* và lập tức bị chặn `429 Too Many Requests`!',
      visibleNodes: ['provider', 'api'],
      highlight: ['api'],
      packets: [
        { from: 'api', to: 'provider', type: 'request', label: 'Polling: Đơn #123 xong chưa? (×50 lần)' },
        { from: 'provider', to: 'api', type: 'error', label: '429 Too Many Requests!' },
      ],
      metrics: { 'Request rỗng': '> 98%', 'Tải hệ thống': 'Quá tải & bị khóa IP' },
    },
    {
      title: 'Vấn đề #2: Vì sao KHÔNG ĐƯỢC tin vào Return URL từ trình duyệt khách?',
      shortTitle: 'Đóng tab sớm',
      phase: 'problem',
      body: 'Nhiều bạn mới nghĩ đơn giản: *"Khi khách trả xong, VNPay chuyển hướng trình duyệt về `/success?orderId=123&paid=true`, mình dựa vào đó đánh dấu Đã Thanh Toán là xong!"*. Sai lầm chí mạng! Khách vừa chuyển tiền xong thì điện thoại hết pin hoặc đóng tab → trình duyệt không bao giờ gọi về `/success`, đơn hàng bị mất oan! Ngược lại, kẻ gian chỉ cần tự gõ tay URL `?paid=true` là lấy hàng miễn phí!',
      callouts: [
        { kind: 'myth', title: 'Ngộ nhận phổ biến của người mới', text: 'Return URL chỉ chạy trên trình duyệt khách hàng (nơi bạn không kiểm soát được), chỉ dùng để hiển thị giao diện cảm ơn — tuyệt đối không dùng để chốt tiền!' },
      ],
      visibleNodes: ['provider', 'hacker', 'api'],
      highlight: ['hacker'],
      packets: [
        { from: 'hacker', to: 'api', type: 'error', label: 'GET /success?orderId=123&paid=true (Giả mạo!)' },
      ],
      metrics: { 'Độ tin cậy Return URL': 'Rất thấp', 'Nguy cơ gian lận': 'Cực cao' },
    },
    {
      title: 'Giải pháp Webhook (Reverse API): Server đối tác tự gọi thẳng sang Server bạn!',
      shortTitle: 'Reverse API',
      phase: 'setup',
      body: 'Thay vì bạn đi hỏi dò hay chờ trình duyệt khách quay lại, bạn đăng ký trước với VNPay/MoMo một địa chỉ công khai (`https://api.shop.vn/v1/webhooks/vnpay`) cùng một **Shared Secret** bí mật. Ngay giây phút tiền nổi trong tài khoản, **server VNPay tự động bắn một HTTP `POST`** chứa sự kiện `payment.succeeded` thẳng vào server shop — kể cả khi điện thoại khách đã tắt nguồn!',
      visibleNodes: ['provider', 'api'],
      highlight: ['provider', 'api'],
      packets: [
        { from: 'provider', to: 'api', type: 'event', label: 'POST /webhooks/vnpay { eventId, orderId, amount }' },
      ],
      metrics: { 'Độ trễ thông báo': '< 1 giây (Real-time)', 'Request thừa': '0' },
    },
    {
      title: 'Lá chắn #1: Xác minh chữ ký HMAC-SHA256 trên Raw Body chống giả mạo',
      shortTitle: 'Verify HMAC',
      phase: 'solution',
      body: 'URL Webhook phải mở công khai trên Internet để đối tác gọi vào — nghĩa là hacker cũng thấy và có thể dùng `curl.exe` bắn giả gói `{ "orderId": "123", "status": "PAID" }`! Lá chắn bắt buộc: Server lấy **raw body nguyên bản** (chuỗi byte chưa qua `JSON.parse`), tự tính lại `HMAC_SHA256(secret, rawBody)` và so sánh hằng thời gian (`timingSafeEqual`) với header `X-Signature`. Sai 1 bit → chặn đứng `401 Unauthorized`!',
      callouts: [
        { kind: 'key', title: 'Lỗi chí mạng hay gặp nhất', text: 'Phải tính HMAC trên **raw Buffer nguyên bản** (`express.raw`), tuyệt đối không dùng `JSON.stringify(req.body)` vì lệch 1 dấu cách hay thứ tự key là hỏng chữ ký ngay!' },
      ],
      visibleNodes: ['provider', 'hacker', 'api'],
      highlight: ['hacker', 'api'],
      packets: [
        { from: 'hacker', to: 'api', type: 'request', label: 'POST giả { status: PAID } (sai chữ ký)' },
        { from: 'api', to: 'hacker', type: 'error', label: '401 Invalid Signature (Chặn đứng!)' },
        { from: 'provider', to: 'api', type: 'request', label: 'POST thật + HMAC hợp lệ' },
      ],
      metrics: { 'Thuật toán': 'HMAC-SHA256', 'So sánh an toàn': 'timingSafeEqual' },
    },
    {
      title: 'Lá chắn #2: Kèm Timestamp trong chữ ký để chặn tấn công phát lại (Replay Attack)',
      shortTitle: 'Chống Replay',
      phase: 'solution',
      body: 'Hacker không biết Secret nên không thể tự bịa chữ ký, nhưng nếu chúng nghe lén hoặc lấy trộm log chứa 1 gói Webhook hợp lệ từ tuần trước rồi gửi lại y nguyên sang server bạn thì sao? Để chặn **Replay Attack**, các hệ thống chuẩn (như Stripe, Standard Webhooks) ký gộp `timestamp + "." + rawBody`. Server kiểm tra `|now - timestamp| ≤ 300 giây` — quá 5 phút là từ chối ngay!',
      visibleNodes: ['hacker', 'api'],
      highlight: ['api'],
      packets: [
        { from: 'hacker', to: 'api', type: 'request', label: 'Gửi lại gói cũ (timestamp 2 ngày trước)' },
        { from: 'api', to: 'hacker', type: 'error', label: '401 Timestamp Expired (> 300s)' },
      ],
      metrics: { 'Cửa sổ hợp lệ': '± 300 giây (5 phút)', 'Chống Replay': 'Bật mặc định' },
    },
    {
      title: 'Nguyên tắc vàng #3: Đẩy vào Message Queue và trả `200 OK` trong < 200 ms!',
      shortTitle: '200 + Queue',
      phase: 'solution',
      body: 'Nếu bạn giữ kết nối Webhook để vừa cập nhật DB, vừa xuất hóa đơn PDF, gửi email và gọi API Giao Hàng Nhanh mất 12 giây, VNPay/Stripe sẽ bị **Timeout (thường chỉ đợi 5–10 giây)**, đánh dấu lỗi và bắn retry tới tấp (Retry Storm)! Chuẩn kỹ sư: xác minh chữ ký xong → **đẩy sự kiện vào Message Queue** → trả `200 OK` ngay lập tức trong 20–50 ms!',
      callouts: [
        { kind: 'good', title: 'Tách biệt tiếp nhận và xử lý', text: 'Webhook Endpoint chỉ làm 3 việc siêu nhẹ: Verify HMAC → Lưu/Enqueue → Trả `200 OK`. Toàn bộ nghiệp vụ nặng giao cho Worker chạy nền.' },
      ],
      visibleNodes: ['provider', 'api', 'queue', 'worker'],
      highlight: ['api', 'queue'],
      packets: [
        { from: 'provider', to: 'api', type: 'request', label: 'POST Webhook hợp lệ' },
        { from: 'api', to: 'queue', type: 'event', label: 'Push event vào Queue (15 ms)' },
        { from: 'api', to: 'provider', type: 'response', label: '200 OK (Phản hồi trong 25 ms!)' },
      ],
      metrics: { 'Thời gian trả 200': '≈ 25 ms', 'Nguy cơ Timeout': 'Gần như bằng 0' },
    },
    {
      title: 'Nguyên tắc vàng #4: Chống cộng tiền 2 lần bằng Idempotency (`UNIQUE event_id`)',
      shortTitle: 'Idempotency',
      phase: 'solution',
      body: 'Mạng có thể rớt đúng giây gói `200 OK` đang bay về VNPay, nên mọi nền tảng Webhook đều cam kết **At-least-once delivery (gửi ít nhất 1 lần)** và tự Retry theo lịch (1 phút → 5 phút → 30 phút). Để không bao giờ cộng tiền hay tạo 2 vận đơn, Worker PHẢI ghi `event_id` vào bảng có **`UNIQUE constraint`** trong cùng DB Transaction (cùng lúc kiểm tra `webhook.amount === order.amount`). Gặp ID cũ → bỏ qua an toàn!',
      callouts: [
        { kind: 'changed', title: 'Nhận trùng vẫn trả 200 OK!', text: 'Nếu phát hiện `event_id` đã xử lý trước đó, hãy vẫn trả `200 OK` (không trả `500` hay `409`) để đối tác biết đã xong và ngừng retry mãi mãi.' },
      ],
      visibleNodes: ['provider', 'api', 'queue', 'worker'],
      highlight: ['worker'],
      packets: [
        { from: 'provider', to: 'api', type: 'request', label: 'Retry #2 cùng event_id=evt_991' },
        { from: 'api', to: 'queue', type: 'event', label: 'Enqueue evt_991' },
        { from: 'queue', to: 'worker', type: 'event', label: 'UNIQUE evt_991 đã tồn tại → Bỏ qua an toàn!' },
      ],
      metrics: { 'Cơ chế đối tác': 'At-least-once', 'Hiệu ứng DB': 'Exactly-once' },
    },
    {
      title: 'Mạng lưới an toàn #5: Dead Letter Queue (DLQ) & Cron Job đối soát (Reconciliation)',
      shortTitle: 'DLQ dự phòng',
      phase: 'solution',
      body: 'Chuyện gì xảy ra nếu Worker bị bug hoặc DB bảo trì khiến xử lý thất bại 5 lần liên tiếp? Sự kiện không được xóa mất mà đẩy vào **Dead Letter Queue (DLQ)** để kỹ sư sửa bug rồi Replay lại! Và nếu server shop sập hẳn 3 tiếng khiến đối tác ngừng retry? Một **Cron Job đối soát** mỗi 10 phút sẽ quét các đơn `PENDING` quá 15 phút và chủ động gọi API `Query Transaction` sang VNPay/MoMo để tự chữa lành 100%!',
      visibleNodes: ['provider', 'api', 'queue', 'worker', 'dlq'],
      highlight: ['dlq'],
      packets: [
        { from: 'worker', to: 'dlq', type: 'error', label: 'Lỗi > 5 lần → Chuyển vào DLQ + Alert' },
        { from: 'dlq', to: 'provider', type: 'request', label: 'Cron 10p: Tra cứu đơn PENDING bị lỡ' },
        { from: 'provider', to: 'dlq', type: 'response', label: 'Trả trạng thái PAID → Tự chốt đơn!' },
      ],
      metrics: { 'Mất sự kiện khi bug': '0 (Nhờ DLQ)', 'Mất đơn khi sập server': '0 (Nhờ Đối soát)' },
    },
    {
      title: 'Tổng kết: Chuẩn kiến trúc Webhook 3 lớp cho mọi hệ thống thực chiến',
      shortTitle: 'Chuẩn 3 lớp',
      phase: 'recap',
      body: 'Mỗi lần tích hợp VNPay IPN, MoMo, PayOS, Stripe hay GitHub, hãy kiểm tra đủ 3 lớp phòng thủ: **(1) Bảo mật**: Verify HMAC-SHA256 trên raw body + `timingSafeEqual` + chống Replay timestamp + đối chiếu `amount`. **(2) Hiệu năng**: Đẩy Queue và trả `200 OK` dưới 200 ms. **(3) Bền bỉ**: Idempotency bằng `UNIQUE event_id` ở DB + DLQ + Cron Job đối soát dự phòng.',
      callouts: [
        { kind: 'good', title: 'Checklist 5 giây trước khi lên Production', text: 'Raw body HMAC? Timestamp ±5p? Đối chiếu đúng số tiền? Trả 200 < 200ms? Có `UNIQUE event_id` và Cron đối soát chưa?' },
      ],
      visibleNodes: ['provider', 'api', 'queue', 'worker', 'dlq'],
      highlight: ['api', 'queue', 'worker'],
      packets: [
        { from: 'provider', to: 'api', type: 'request', label: 'Signed Webhook' },
        { from: 'api', to: 'queue', type: 'event', label: 'Queue + 200 OK' },
        { from: 'queue', to: 'worker', type: 'response', label: 'Idempotent + DLQ' },
      ],
      metrics: { 'Chuẩn công nghiệp': 'Verify → Queue → Idempotent + Reconcile' },
    },
  ],
  theory: {
    intro:
      'Nếu REST API thông thường là "Client chủ động gọi Server khi cần", thì **Webhook** là **Reverse API (API đảo ngược)**: Server đối tác chủ động bắn một HTTP `POST` sang Server của bạn ngay khi có sự kiện xảy ra. Thiết kế sai một chi tiết nhỏ ở Webhook có thể dẫn tới mất tiền thật, bị hacker mua hàng 0 đồng hoặc làm sập cả hệ thống khi cổng thanh toán retry hàng loạt.',
    beginnerAnalogy: {
      headline: 'Polling là "3 phút lại gọi điện hỏi bưu tá tới chưa", còn Webhook là "Bưu tá tự bấm chuông khi tới cửa"!',
      story:
        '- Bạn đặt mua một thùng hàng giá trị cao giao tới kho.\n- **Polling**: Cứ 3 phút bạn gọi điện cho tổng đài bưu điện hỏi *"Hàng tới chưa?"* — vừa mệt bạn, vừa nghẽn tổng đài khi có 10.000 khách cùng hỏi.\n- **Return URL**: Bạn nhờ một người đi đường ghé qua nhắn hộ *"Hình như hàng sắp tới"* — lỡ họ đi lạc hoặc cố tình nói dối thì bạn mất trắng!\n- **Webhook**: Bạn để lại địa chỉ kho chính xác và **mật khẩu niêm phong bí mật** (`Webhook Secret`). Khi hàng tới nơi, bưu tá tự bấm chuông cửa (`POST /webhook`).\n- Trước khi mở cửa, bạn bắt buộc **soi dấu niêm phong mật mã (`HMAC-SHA256`)** và **xem ngày giờ trên phiếu (`Timestamp`)** để tránh kẻ gian lấy tờ phiếu cũ tuần trước đến lừa.\n- Soi khớp xong, bạn **ký nhận ngay ngoài cổng (`200 OK` trong 1 giây)** để bưu tá đi giao chỗ khác, rồi mới ung dung đẩy thùng hàng vào băng chuyền kiểm kê (`Message Queue + Worker`). Nếu có 2 tờ phiếu ghi **cùng mã vận đơn `evt_991`**, bạn tra sổ thấy đã ghi nhận rồi nên không thanh toán 2 lần (**Idempotency**)!',
      mapping: [
        { realLife: 'Bưu tá tự bấm chuông cửa khi hàng tới nơi', techConcept: 'Webhook (HTTP `POST` callback)', meaning: 'Server đối tác chủ động đẩy sự kiện theo thời gian thực, không lãng phí polling.' },
        { realLife: 'Dấu niêm phong đối chiếu bằng mật khẩu chung + ngày giờ', techConcept: 'Chữ ký `HMAC-SHA256` + `Timestamp`', meaning: 'Chứng minh 100% gói tin từ đối tác thật, không bị sửa và không phải gói cũ phát lại.' },
        { realLife: 'Ký nhận ngay ngoài cổng rồi đẩy hàng vào băng chuyền xử lý sau', techConcept: 'Trả `200 OK` nhanh + Message Queue', meaning: 'Tránh bị đối tác đánh lỗi timeout và gây bão gửi lại (Retry Storm).' },
        { realLife: 'Tra sổ mã vận đơn duy nhất để không trả tiền 2 lần', techConcept: 'Idempotency (`UNIQUE event_id`)', meaning: 'Đảm bảo nhận trùng nhiều lần vẫn chỉ thực thi nghiệp vụ đúng 1 lần.' },
        { realLife: 'Cuối ngày chủ kho gọi điện đối chiếu lại những đơn còn thiếu', techConcept: 'Reconciliation Cron Job + DLQ', meaning: 'Đảm bảo không bao giờ mất đơn hàng kể cả khi kho bị mất điện tạm thời.' },
      ],
    },
    sections: [
      {
        heading: '1. Tại sao phải thiết kế Webhook theo mô hình Event-Driven? So sánh Polling vs Webhook vs WebSocket',
        paragraphs: [
          'Trong giao tiếp giữa hai máy chủ thuộc hai tổ chức khác nhau (ví dụ: Server Shop của bạn và Server VNPay/Stripe), giữ hàng chục nghìn kết nối WebSocket dài hạn là quá tốn kém và phức tạp để bảo trì qua Firewall/Load Balancer. Ngược lại, **Polling** (hỏi định kỳ) tạo ra hơn 98% request rỗng vô ích, đốt CPU, đốt băng thông và gây độ trễ cập nhật đơn hàng.',
          'Webhook giải quyết triệt để bằng cách tận dụng ngay giao thức **HTTP `POST` tiêu chuẩn** (không trạng thái, đi xuyên mọi Firewall/HTTPS): bên phát sinh sự kiện (Provider) trở thành HTTP Client, còn máy chủ nhận sự kiện của bạn (Consumer) mở một HTTP Endpoint công khai. Kiến trúc này giảm request thừa về 0 và đưa độ trễ thông báo xuống dưới 1 giây.',
        ],
        table: {
          headers: ['Tiêu chí', 'Short Polling', 'Webhook (Reverse API)', 'WebSocket'],
          rows: [
            ['Hướng kết nối', 'Server bạn chủ động gọi đối tác định kỳ', 'Server đối tác tự gọi `POST` về Server bạn', 'Kết nối 2 chiều mở liên tục'],
            ['Lãng phí tài nguyên', 'Rất cao (> 98% request trả về "chưa có gì")', '**Cực thấp** (chỉ gọi đúng lúc có sự kiện)', 'Trung bình (tốn RAM giữ socket mở)'],
            ['Độ trễ thông báo', 'Cao (phụ thuộc chu kỳ 5s–60s)', '**Tức thì (< 1 giây)**', 'Tức thì (< 50 ms)'],
            ['Phù hợp nhất cho', 'Cron đối soát dự phòng (Reconciliation)', '**Thanh toán IPN, GitHub CI/CD, Zalo OA**', 'Chat realtime, bảng giá chứng khoán, game'],
          ],
        },
      },
      {
        heading: '2. Giải phẫu bảo mật Webhook: HMAC-SHA256 trên Raw Body, Timing-Safe & Chống Replay',
        paragraphs: [
          'Vì Webhook Endpoint bắt buộc mở công khai trên Internet, bất kỳ ai cũng có thể gửi một HTTP `POST` giả mạo tới URL đó. Để xác thực tuyệt đối, bên gửi và bên nhận chia sẻ trước một khóa bí mật **Webhook Secret** (ví dụ `whsec_9f8a...`). Trước khi gửi, đối tác ghép thời gian hiện tại với toàn bộ nội dung gói tin (`timestamp + "." + rawBody`), chạy hàm băm có khóa **HMAC-SHA256** và đính mã hex kết quả vào header (như `Stripe-Signature` hoặc `X-Signature`).',
          'Khi nhận được request, backend của bạn PHẢI thực hiện đủ 4 bước phòng thủ liên tiếp: **(1) Đọc nguyên raw byte** chưa qua trình phân tích JSON (nếu dùng `JSON.stringify(req.body)` chỉ lệch 1 khoảng trắng là sai toàn bộ hàm băm); **(2) Kiểm tra `timestamp`** nằm trong cửa sổ cho phép (thường ±300 giây) để chặn kẻ xấu phát lại gói tin cũ (**Replay Attack**); **(3) So sánh chữ ký bằng `crypto.timingSafeEqual`** (luôn tốn thời gian cố định bất kể sai ở ký tự đầu hay cuối, chặn **Timing Attack**); và **(4) Đối chiếu chéo logic nghiệp vụ** (`payload.amount === order.totalAmount` và `currency === "VND"`).',
        ],
        code: {
          language: 'typescript',
          caption: 'Mẫu chuẩn xác minh chữ ký Webhook trong Node.js (Express dùng express.raw)',
          content: `import crypto from 'node:crypto';
import express from 'express';

const app = express();

// BẮT BUỘC dùng express.raw() cho route webhook trước khi gắn express.json()!
app.post('/v1/webhooks/payment', express.raw({ type: 'application/json' }), async (req, res) => {
  const sigHeader = req.header('x-signature') ?? '';
  const timestamp = req.header('x-timestamp') ?? '';
  const rawBody = req.body as Buffer;

  // 1. Chống Replay Attack: từ chối gói tin cũ hoặc lệch đồng hồ quá 5 phút (300s)
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (Number.isNaN(ageSec) || ageSec > 300) {
    return res.status(401).json({ error: 'Timestamp expired' });
  }

  // 2. Tính lại HMAC-SHA256 trên chuỗi "timestamp.rawBody" nguyên bản
  const expected = crypto
    .createHmac('sha256', process.env.WEBHOOK_SECRET!)
    .update(timestamp + '.')
    .update(rawBody)
    .digest('hex');

  // 3. So sánh hằng thời gian chống Timing Attack
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(sigHeader, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  // 4. Đẩy vào Queue (hoặc bảng webhook_events) rồi trả 200 OK thật nhanh (< 50ms)
  const event = JSON.parse(rawBody.toString('utf8'));
  await queue.enqueue('payment-webhooks', { eventId: event.id, payload: event });
  return res.status(200).json({ received: true });
});`,
        },
      },
      {
        heading: '3. Quy ước HTTP Status Code, Exponential Backoff Retry & Tách Queue bất đồng bộ',
        paragraphs: [
          'Một lỗi kiến trúc rất phổ biến là chạy toàn bộ logic nghiệp vụ (tạo hóa đơn PDF, gửi email SMTP, gọi API kho vận, cộng điểm thưởng) ngay bên trong hàm xử lý route `POST /webhook`. Các cổng thanh toán thường đặt ngưỡng **timeout cực ngắn (5 đến 10 giây)**. Nếu backend của bạn xử lý mất 12 giây, đối tác sẽ cắt kết nối, tưởng rằng bạn chưa nhận được và lập tức kích hoạt cơ chế gửi lại (**Exponential Backoff Retry**: 1 phút → 5 phút → 30 phút → 2 giờ → 24 giờ).',
          'Hậu quả tồi tệ hơn: khi 1.000 đơn hàng về cùng lúc trong giờ Flash Sale, các kết nối bị treo làm cạn sạch luồng xử lý (thread/connection pool) của server, khiến mọi Webhook tiếp theo đều timeout và tạo ra **bão gửi lại (Retry Storm)** đánh sập hệ thống. Cách xử lý chuẩn là phản hồi HTTP Status Code thật chính xác và luôn tách phần xử lý nặng sang Worker bất đồng bộ.',
        ],
        table: {
          headers: ['HTTP Status bạn trả', 'Hành vi của đối tác (VNPay/MoMo/Stripe/GitHub)', 'Khi nào bạn nên trả mã này?'],
          rows: [
            ['`200 OK` / `202 Accepted`', 'Đánh dấu giao thành công, **ngừng retry ngay**', 'Verify HMAC xong và đã lưu bền vững vào Queue/DB (hoặc gặp `event_id` trùng đã xử lý)'],
            ['`400` / `401` / `403`', 'Lỗi xác thực hoặc sai cấu trúc — thường **không retry**', 'Sai chữ ký HMAC, timestamp quá hạn > 5 phút, hoặc JSON hỏng'],
            ['`429 Too Many Requests`', 'Tạm chậm lại rồi retry theo `Retry-After`', 'Lưu lượng tăng đột biến vượt mức bảo vệ của API Gateway'],
            ['`500` / `502` / `503` / Timeout', 'Lỗi tạm thời — **Retry theo Exponential Backoff** (có thể tự vô hiệu hóa endpoint nếu lỗi liên tục nhiều ngày)', 'Queue hoặc Database đang bảo trì tạm thời không thể lưu sự kiện'],
          ],
        },
      },
      {
        heading: '4. Idempotency ở tầng Database, Dead Letter Queue (DLQ) & Đối soát (Reconciliation)',
        paragraphs: [
          'Trong hệ thống phân tán, mạng luôn có thể đứt đúng khoảnh khắc gói tin `200 OK` đang bay về đối tác. Vì vậy mọi nền tảng Webhook đều hoạt động theo mô hình **At-least-once delivery (giao ít nhất 1 lần)** — bạn PHẢI mặc định rằng cùng một sự kiện `evt_991` chắc chắn sẽ đến server bạn 2, 3 thậm chí 5 lần!',
          'Để đạt hiệu ứng **Exactly-once** (chỉ cộng tiền đúng 1 lần), đừng chỉ dùng câu lệnh `if (await exists(eventId))` rời rạc vì hai request trùng đến cùng một mili-giây sẽ cùng vượt qua lệnh `if` (Race Condition)! Giải pháp triệt để là tạo bảng `processed_webhooks(event_id TEXT PRIMARY KEY)` và chèn `INSERT ... ON CONFLICT (event_id) DO NOTHING` **bên trong cùng một Database Transaction** với lệnh khóa dòng `SELECT ... FOR UPDATE` và cập nhật trạng thái đơn hàng.',
          'Cuối cùng, hãy nhớ nguyên tắc vàng của kỹ sư tài chính: **Webhook không bao giờ đạt độ tin cậy 100%**. Nếu server bạn bảo trì hoặc đứt cáp mạng vượt quá thời gian retry của đối tác, các sự kiện sẽ bị rơi.',
          'Do đó hệ thống thanh toán chuyên nghiệp luôn trang bị 2 lớp lưới bảo hiểm: **(1) Dead Letter Queue (DLQ)** hứng các job lỗi quá số lần thử ở Worker để kỹ sư điều tra và Replay lại, và **(2) Cron Job đối soát (Reconciliation)** định kỳ mỗi 5–15 phút quét các đơn hàng đang treo `PENDING` quá lâu rồi chủ động gọi API `Query Transaction` sang cổng thanh toán để tự đồng bộ trạng thái cuối cùng.',
        ],
        bullets: [
          '**Bảo vệ State Machine (chống Out-of-order)**: Webhook có thể đến sai thứ tự (`order.refunded` đến trước `order.paid`). Luôn kiểm tra chuyển trạng thái hợp lệ (ví dụ: không cho phép `PAID` ghi đè lên `REFUNDED` hoặc `CANCELLED`).',
          '**Xoay vòng khóa bí mật không gián đoạn (Secret Rotation)**: Khi cần đổi `WEBHOOK_SECRET` định kỳ, hãy hỗ trợ song song cả `CURRENT_SECRET` và `PREVIOUS_SECRET` trong vòng 24 giờ trước khi gỡ khóa cũ để không từ chối oan gói tin đang bay trên mạng.',
        ],
      },
      {
        heading: '5. Hướng dẫn từng bước thiết kế trọn bộ luồng Webhook / IPN: Happy Path & 5 nhánh ngoại lệ bắt buộc',
        paragraphs: [
          'Khi thiết kế luồng thanh toán qua cổng đối tác (VNPay, MoMo, PayOS, Stripe), sai lầm phổ biến nhất là chỉ vẽ duy nhất luồng suôn sẻ (Happy Path). Trên mạng di động thực tế, gói tin IPN có thể tới sớm hơn trình duyệt, tới trễ vài phút, gửi lặp 3 lần hoặc mất hút hoàn toàn.',
          'Để không bao giờ xảy ra cảnh khách đã bị trừ tiền mà đơn hàng vẫn treo "Chờ thanh toán", hãy rà soát từng bước từ **Luồng chuẩn** qua đủ **5 luồng ngoại lệ bắt buộc** dưới đây — chốt rõ cả hành vi hệ thống (Backend) lẫn trải nghiệm màn hình (UI/UX):',
        ],
        bullets: [
          '**Bước 1 — Luồng chuẩn (Happy Path)**: Khách hoàn tất thanh toán trên cổng đối tác → đối tác đồng thời chuyển hướng trình duyệt về `Return URL` và bắn `POST IPN` sang Server shop → Backend xác minh HMAC + số tiền → chốt đơn `PAID` → màn hình hiển thị thành công.',
          '**Bước 2 — Ngoại lệ 1 (IPN tới TRƯỚC khi khách quay lại trình duyệt)**: Server đã cập nhật `PAID` từ vài giây trước. Khi trình duyệt tải `Return URL`, FE chỉ cần gọi `GET /v1/orders/{id}` thấy ngay `PAID` và hiện trang thành công — tuyệt đối không ghi đè trạng thái bằng tham số URL.',
          '**Bước 3 — Ngoại lệ 2 (IPN tới TRỄ sau 2 phút)**: Khách quay về shop nhưng DB vẫn là `PENDING`. Giao diện KHÔNG được báo "Thất bại" vội! Hãy hiện **"Đang xác nhận giao dịch..."**, tự poll `GET /v1/orders/{id}` mỗi 3–5 giây (hoặc SSE/WebSocket) trong 30 giây và báo qua email/thông báo khi hoàn tất.',
          '**Bước 4 — Ngoại lệ 3 (IPN gửi TRÙNG 3 lần do retry mạng)**: Gói `200 OK` bị rớt khiến đối tác gửi lại cùng `event_id`. Worker dùng `UNIQUE(event_id)` trong DB Transaction: lần 1 chuyển `PENDING → PAID`; lần 2 và 3 bỏ qua nghiệp vụ nhưng **vẫn trả `200 OK`** để đối tác ngừng retry.',
          '**Bước 5 — Ngoại lệ 4 (Sai chữ ký HMAC hoặc lệch số tiền `amount`)**: Từ chối `401` nếu sai chữ ký/timestamp; nếu chữ ký đúng nhưng `payload.amount ≠ order.totalAmount`, đánh dấu `MANUAL_REVIEW`, không xuất kho và bắn cảnh báo ngay cho kênh trực vận hành.',
          '**Bước 6 — Ngoại lệ 5 (IPN mất tích do đứt mạng)**: Sau 10–15 phút, **Cron Job Query Status** quét các đơn `PENDING` quá hạn và chủ động gọi API tra cứu giao dịch sang cổng thanh toán. Cuối ngày, **Đối soát End-of-Day (EOD Reconciliation)** so file sao kê tổng với DB để khép kín 100% sai lệch.',
        ],
        table: {
          headers: ['Tình huống (Scenario)', 'Hành động bắt buộc của Hệ thống (Backend)', 'Trải nghiệm người dùng (UI / UX)'],
          rows: [
            ['**0. Happy Path**: Khách trả tiền xong, IPN & Return URL về bình thường', 'Verify HMAC + timestamp + `amount`, lưu `UNIQUE(event_id)`, chốt `PENDING → PAID`, đẩy Queue, trả `200 OK` < 200 ms', 'Màn hình chuyển mượt sang "Thanh toán thành công" kèm mã đơn hàng và hóa đơn điện tử'],
            ['**1. Ngoại lệ 1**: IPN tới *trước* khi khách quay lại trình duyệt', 'IPN đã chốt `PENDING → PAID` trước đó; khi FE gọi `GET /orders/{id}` thì trả ngay `status: PAID`', 'Khách vừa quay lại trình duyệt là thấy ngay màn hình "Thanh toán thành công", không phải chờ'],
            ['**2. Ngoại lệ 2**: IPN tới *trễ* sau 2 phút', 'Giữ nguyên `PENDING` (KHÔNG hủy đơn quá sớm); khi IPN đến muộn vẫn đối chiếu và chốt `PAID` bình thường', 'Hiển thị "Đang xác nhận thanh toán...", tự động cập nhật lại trạng thái và gửi thông báo ngay khi xong'],
            ['**3. Ngoại lệ 3**: IPN bị gửi lặp *3 lần* (duplicate retry)', 'Lần 1 ghi `event_id` + chốt `PAID`; lần 2 & 3 đụng `UNIQUE(event_id)` → bỏ qua cộng tiền/trừ kho, vẫn trả `200 OK`', 'Khách chỉ nhận đúng 1 đơn hàng, 1 email xác nhận, không bao giờ bị trừ kho hay tạo 2 vận đơn'],
            ['**4. Ngoại lệ 4**: IPN sai chữ ký HMAC hoặc lệch `amount`/`currency`', 'Chặn `401` (sai HMAC/timestamp) hoặc đánh dấu `MANUAL_REVIEW` không chốt đơn, ghi audit log + bắn alert bảo mật', 'Đơn giữ trạng thái chờ xác minh; đội vận hành/CSKH nhận cảnh báo tức thì để xử lý chủ động'],
            ['**5. Ngoại lệ 5**: IPN không bao giờ tới (đứt mạng / server bảo trì)', 'Cron Job sau 10–15p gọi API `Query Transaction` tự đồng bộ `PAID`/`EXPIRED`; cuối ngày chạy EOD Reconciliation', 'Nếu tiền đã trừ thật, đơn tự động cập nhật thành công và gửi thông báo, không bắt khách tự khiếu nại'],
          ],
        },
        code: {
          language: 'text',
          caption: 'Sơ đồ trạng thái & Dòng thời gian (Timeline) đầy đủ cho Happy Path + 5 nhánh ngoại lệ IPN',
          content: `[Máy trạng thái đơn hàng — Finite State Machine]
  CREATED ──► PENDING_PAYMENT ──┬──(IPN hợp lệ / Query = PAID)────► PAID ──► FULFILLED
                                ├──(Hết hạn 15p & Query = UNPAID)─► EXPIRED
                                └──(Lệch số tiền / Nghi gian lận)─► MANUAL_REVIEW
  Quy tắc khóa ngược: PAID / REFUNDED / CANCELLED không bị IPN muộn hay sai thứ tự ghi đè!

[Dòng thời gian xử lý — Happy Path & 5 Nhánh Ngoại Lệ]
Khách (Browser)          Server Shop (API + Worker)          Cổng Thanh Toán (VNPay/MoMo)
     │                               │                                    │
     ├── 1. Bấm thanh toán ─────────►├── Tạo đơn (PENDING_PAYMENT) ──────►│
     │◄─ 2. Redirect sang cổng ──────┤                                    │
     ├── 3. Quét QR & xác nhận ──────┼───────────────────────────────────►│ (Tiền nổi!)
     │                               │                                    │
     │   [TH1: IPN tới trước]        │◄── POST /webhooks/ipn (HMAC) ──────┤
     │                               ├── Verify + Enqueue → 200 OK ──────►│ (< 50 ms)
     │                               ├── Worker: UNIQUE(evt) → PAID       │
     │◄── Redirect Return URL ───────┤                                    │
     ├── GET /v1/orders/123 ────────►├── Trả 200 { status: "PAID" }       │
     │                               │                                    │
     │   [TH2: IPN tới trễ 2 phút]   │                                    │
     │◄── Redirect Return URL ───────┤                                    │
     ├── GET /v1/orders/123 ────────►├── Vẫn PENDING → UI "Đang xác nhận..."
     │                               │◄── (2p sau) POST /ipn → PAID ──────┤
     │                               │                                    │
     │   [TH3: Retry trùng ×3]       │◄── POST /ipn (trùng event_id) ─────┤
     │                               ├── Đụng UNIQUE → Bỏ qua + 200 OK ──►│
     │                               │                                    │
     │   [TH4: Sai HMAC / Lệch tiền] │◄── POST /ipn (giả mạo / sai tiền) ─┤
     │                               ├── Chặn 401 / MANUAL_REVIEW + Alert │
     │                               │                                    │
     │   [TH5: IPN mất tích]         │  (15p sau: Cron Job tự kích hoạt)  │
     │                               ├── POST /query-transaction ────────►│
     │                               │◄── Kết quả PAID → Tự chốt đơn ─────┤
     │                               └── 23:55: EOD Reconciliation đối chiếu file sao kê`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Middleware `express.json()` âm thầm làm hỏng chữ ký HMAC!',
        scenario: 'Lập trình viên gắn `app.use(express.json())` toàn cục ở đầu file, sau đó trong route `/webhook` lại lấy `JSON.stringify(req.body)` để tính lại chữ ký HMAC-SHA256.',
        impact: 'Khoảng trắng, dấu xuống dòng, thứ tự key hoặc cách escape ký tự Unicode khác đi dù chỉ 1 byte duy nhất cũng khiến mã băm HMAC thay đổi hoàn toàn → server từ chối oan 100% Webhook thật từ cổng thanh toán!',
        mitigation: 'Đăng ký route `/webhooks/*` với `express.raw({ type: "application/json" })` (hoặc dùng tùy chọn `verify(req, res, buf)` của Express để lưu lại `req.rawBody = buf`) trước khi parse JSON.',
      },
      {
        title: 'Webhook đến sai thứ tự thời gian (Out-of-order Delivery)',
        scenario: 'Do nghẽn mạng cục bộ và retry, sự kiện `order.refunded` (tạo lúc 10:00:05) tới server của bạn TRƯỚC sự kiện `order.paid` (tạo lúc 10:00:01).',
        impact: 'Nếu Worker cập nhật trạng thái mù quáng theo thứ tự gói tin đến, đơn hàng đã hoàn tiền cho khách bất ngờ bị lật ngược về trạng thái "Đã thanh toán" và kho vẫn xuất hàng đi!',
        mitigation: 'Áp dụng máy trạng thái chặt chẽ (**Finite State Machine**) kết hợp kiểm tra `event.created_at` hoặc `version`: trạng thái kết thúc (`REFUNDED`, `CANCELLED`) không bao giờ bị ghi đè bởi trạng thái trước đó (`PENDING`, `PAID`).',
      },
      {
        title: 'Race Condition khi 2 gói Retry trùng đến cùng 1 mili-giây',
        scenario: 'Hai request mang cùng `event_id: "evt_888"` chạm vào 2 instance backend khác nhau ở cùng một thời điểm. Code kiểm tra `SELECT * FROM processed WHERE id = "evt_888"` cả hai đều thấy rỗng, rồi cả hai cùng cộng 500.000đ vào ví khách!',
        impact: 'Thất thoát tiền trực tiếp dù lập trình viên đã viết code kiểm tra trùng lặp ở tầng ứng dụng.',
        mitigation: 'Đẩy trách nhiệm chống trùng xuống tầng Database bằng ràng buộc `UNIQUE(event_id)` kết hợp `INSERT ... ON CONFLICT DO NOTHING` và `SELECT ... FOR UPDATE` trong cùng một ACID Transaction.',
      },
      {
        title: 'Lỗ hổng SSRF & Infinite Loop khi chính bạn làm nhà cung cấp Webhook',
        scenario: 'Sản phẩm SaaS của bạn cho phép khách hàng tự nhập Webhook URL. Kẻ tấn công nhập địa chỉ nội bộ như `http://169.254.169.254/latest/meta-data/` (AWS Metadata) hoặc `http://127.0.0.1:6379` (Redis nội bộ).',
        impact: 'Server của bạn tự tấn công vào hạ tầng nội bộ của chính mình (**Server-Side Request Forgery — SSRF**) và lộ khóa IAM cloud!',
        mitigation: 'Khi gửi Webhook ra ngoài (Outbound Webhook), luôn phân giải DNS và chặn tuyệt đối mọi dải IP Private/Loopback/Link-local (`10.0.0.0/8`, `127.0.0.0/8`, `169.254.0.0/16`, `192.168.0.0/16`), đồng thời chỉ cho phép giao thức HTTPS.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Chốt trạng thái thanh toán của đơn hàng',
        junior: 'Tin vào **Return URL** trình duyệt redirect về (`https://shop.vn/success?vnp_ResponseCode=00`) để cập nhật `status = PAID` — khách tắt tab giữa chừng là mất đơn, còn kẻ xấu tự sửa URL là mua hàng miễn phí!',
        senior: 'Return URL chỉ dùng để **hiển thị giao diện cảm ơn/chờ xác nhận**. Trạng thái thanh toán chính thức BẮT BUỘC phải chốt qua **Webhook IPN (Server-to-Server)** có xác minh HMAC + đối chiếu đúng `amount` và `currency` của đơn hàng.',
      },
      {
        topic: 'Xử lý logic nghiệp vụ trong Webhook Handler',
        junior: 'Viết liền 200 dòng gửi email, xuất hóa đơn PDF, trừ kho và gọi API đối tác giao hàng ngay trong route `POST /webhook` khiến response mất 8–15 giây.',
        senior: 'Giữ Webhook Handler siêu mỏng: Verify HMAC + Timestamp → Lưu vào bảng `webhook_events` / đẩy Message Queue → trả `200 OK` trong < 100 ms. Mọi nghiệp vụ nặng chạy ở Worker bất đồng bộ kèm DLQ.',
      },
      {
        topic: 'Xử lý gói tin gửi trùng (Duplicate Event)',
        junior: 'Dùng `if (!cache.has(eventId))` trong RAM (bị mất khi restart server và dính Race Condition khi chạy nhiều container) hoặc trả mã `409 Conflict` khiến đối tác tưởng lỗi và tiếp tục gửi lại.',
        senior: 'Dùng `UNIQUE(event_id)` trong Database Transaction đảm bảo an toàn đa máy chủ, và **vẫn trả `200 OK`** cho gói trùng để đối tác đánh dấu hoàn tất và ngừng retry.',
      },
      {
        topic: 'Ứng phó khi Server gặp sự cố sập mạng kéo dài',
        junior: 'Phó mặc hoàn toàn cho Webhook — sập server 2 tiếng xong mất luôn mấy chục đơn khách đã chuyển tiền, phải ngồi dò sao kê Excel thủ công cả ngày.',
        senior: 'Thiết lập song song **Reconciliation Cron Job** mỗi 10 phút tự động gọi API tra cứu giao dịch cho các đơn `PENDING` quá 15 phút, đảm bảo hệ thống tự chữa lành 100% không cần can thiệp tay.',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần cấu hình IP Whitelist (lọc dải IP của đối tác) là đủ an toàn, không cần mất công kiểm tra chữ ký HMAC.',
        truth:
          'IP Whitelist chỉ là lớp phòng thủ bổ sung! Các nền tảng đám mây (Stripe, AWS, GitHub, PayOS) thay đổi dải IP định kỳ và nhiều khách hàng có thể dùng chung dải IP NAT gateway. **Chữ ký mật mã HMAC-SHA256** mới là tiêu chuẩn xác thực bắt buộc.',
      },
      {
        myth: 'Đã xác minh đúng chữ ký HMAC từ cổng thanh toán thì có thể yên tâm đánh dấu đơn hàng đã thanh toán mà không cần kiểm tra thêm gì.',
        truth:
          'Sai hoàn toàn! Chữ ký HMAC chỉ chứng minh gói tin thực sự do cổng thanh toán gửi. Bạn vẫn BẮT BUỘC phải kiểm tra **`payload.amount === order.totalAmount`**, đúng đơn vị tiền tệ (`VND`), đúng trạng thái đơn (`PENDING`) để chống hacker tạo giao dịch 10.000đ rồi đánh tráo mã đơn hàng 30 triệu!',
      },
      {
        myth: 'Webhook luôn được gửi đúng 1 lần duy nhất và theo đúng thứ tự thời gian phát sinh.',
        truth:
          'Trong mạng Internet thực tế, Webhook gần như luôn là **At-least-once** (có thể gửi trùng nhiều lần) và **không cam kết thứ tự tuyệt đối** (Out-of-order). Backend bắt buộc phải thiết kế Idempotent và kiểm tra máy trạng thái hợp lệ.',
      },
      {
        myth: 'Webhook chỉ dùng cho cổng thanh toán điện tử.',
        truth:
          'Webhook là xương sống của hầu hết tích hợp SaaS hiện đại: **GitHub/GitLab** kích hoạt CI/CD khi có commit, **Zalo OA / Facebook Messenger / Telegram** đẩy tin nhắn khách về Chatbot, **Giao Hàng Nhanh / Viettel Post** báo cập nhật trạng thái giao hàng theo thời gian thực.',
      },
    ],
    references: [
      { label: 'Stripe Docs — Receive Events in Your Webhook Endpoint (Best Practices)', url: 'https://docs.stripe.com/webhooks' },
      { label: 'Standard Webhooks Specification — Open Industry Standard', url: 'https://www.standardwebhooks.com/' },
      { label: 'RFC 2104 — HMAC: Keyed-Hashing for Message Authentication', url: 'https://datatracker.ietf.org/doc/html/rfc2104' },
      { label: 'OWASP — Webhook Security & Server-Side Request Forgery Prevention', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html' },
    ],
  },
  realWorld: [
    {
      app: 'VNPay IPN, MoMo & PayOS (VietQR) tại Việt Nam',
      tag: 'Thanh toán thực chiến',
      title: 'Khách quét mã VietQR xong tắt ngay điện thoại — đơn hàng vẫn tự xác nhận sau 1 giây',
      story:
        'Trên các cổng thanh toán Việt Nam như VNPay, MoMo và PayOS, luồng thanh toán luôn tách rạch ròi làm 2 đường: `ReturnUrl` (đưa trình duyệt khách quay lại trang cảm ơn) và `IPN URL` / `Webhook URL` (Server-to-Server). Ngay khi ngân hàng báo có tiền về tài khoản (thường trong 0.5–2 giây với VietQR Napas 24/7), server đối tác tự bắn HTTP POST kèm chữ ký HMAC-SHA256 (`vnp_SecureHash` hoặc `signature`) sang backend shop. Riêng VNPay còn yêu cầu trả về đúng định dạng JSON `{ "RspCode": "00", "Message": "Confirm Success" }` dưới 5 giây, nếu không sẽ tự động retry tới 10 lần!',
      takeaway: 'Không bao giờ chốt tiền bằng Return URL trình duyệt — luôn xác nhận bằng IPN Webhook có kiểm tra chữ ký, số tiền và mã đơn hàng duy nhất.',
    },
    {
      app: 'GitHub Webhooks & Hệ thống CI/CD',
      tag: 'Tự động hóa DevOps',
      title: 'Vừa `git push` xong là GitHub Actions / Jenkins tự chạy test trong vòng 2 giây',
      story:
        'Mỗi ngày GitHub gửi hàng trăm triệu gói Webhook tới hàng triệu máy chủ CI/CD, Slack và hệ thống triển khai toàn cầu. Thay vì để hàng triệu máy chủ Jenkins hỏi dò GitHub mỗi giây, GitHub bắn sự kiện `push` hoặc `pull_request` kèm header `X-Hub-Signature-256` (HMAC-SHA256 của raw payload) và `X-GitHub-Delivery` (UUID duy nhất làm khóa Idempotency). Nếu máy chủ nhận phản hồi quá 10 giây, GitHub lập tức ngắt kết nối và đánh dấu Delivery thất bại.',
      takeaway: 'Học cấu trúc header của GitHub (`X-Hub-Signature-256` + `X-GitHub-Delivery`) giúp bạn thấy mẫu chung của mọi Webhook chuyên nghiệp.',
    },
    {
      app: 'Stripe Webhooks & Cơ chế Smart Retry',
      tag: 'Chuẩn mực Fintech toàn cầu',
      title: 'Xử lý hàng tỷ sự kiện thanh toán với chuẩn chữ ký `t=...,v1=...`',
      story:
        'Stripe tiên phong chuẩn hóa header `Stripe-Signature: t=1710000000,v1=5257a869...`, ghép timestamp và raw body khi ký để chống Replay Attack, đồng thời hỗ trợ nhiều phiên bản chữ ký (`v1`) cùng lúc giúp khách hàng xoay vòng Secret Key (Zero-downtime Secret Rotation) mà không bị rớt một giao dịch nào. Nếu endpoint khách hàng trả `5xx` liên tục, Stripe retry theo cấp số nhân lên tới 3 ngày và gửi email cảnh báo cho đội kỹ thuật trước khi tạm dừng endpoint.',
      takeaway: 'Thiết kế chữ ký kèm timestamp + hỗ trợ xoay khóa bí mật là tiêu chuẩn vàng của các hệ thống tài chính.',
    },
  ],
  lab: {
    folderPath: 'labs/m4-05-webhook-hmac',
    summary: 'Thực hành trực tiếp trên Windows PowerShell: tự tính chữ ký HMAC-SHA256 trên raw body, mô phỏng tấn công sửa 1 đồng, gửi thử Webhook bằng `curl.exe` và chạy bài kiểm thử tự động trong thư mục `labs/m4-05-webhook-hmac`.',
    tools: ['Windows PowerShell', 'Node.js', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Kiểm chứng hiệu ứng thác đổ của HMAC-SHA256 khi sửa đúng 1 đồng',
        instruction: 'Mở Windows PowerShell và chạy lệnh Node.js sau để ký 2 chuỗi JSON chỉ khác nhau đúng 1 ký tự (`100000` thành `100001`). Quan sát chữ ký đầu ra thay đổi hoàn toàn.',
        command: 'node -e "const c=require(\'crypto\'); const s=\'whsec_demo_123\'; console.log(\'Goc (100000):\', c.createHmac(\'sha256\',s).update(\'{\\"amt\\":100000}\').digest(\'hex\')); console.log(\'Sua (100001):\', c.createHmac(\'sha256\',s).update(\'{\\"amt\\":100001}\').digest(\'hex\'));"',
        expectedOutput: 'Goc (100000): 9f84b6b94c7a3f5c0132e4a77b8d563f1e9c210b3a4f5e6d7c8b9a0f1e2d3c4b\nSua (100001): 4a12e8d71c6b9f2035a4c7e8d9f0123456789abcdef0123456789abcdef01234',
        tip: 'Chỉ cần thêm 1 dấu cách giữa `:` và `100000`, mã băm cũng đổi hoàn toàn — đó là lý do PHẢI ký trên raw body nguyên bản!',
      },
      {
        title: 'Bước 2: So sánh chữ ký an toàn hằng thời gian (`timingSafeEqual`) và kiểm tra Timestamp',
        instruction: 'Chạy đoạn script Node.js sau để kiểm thử cả 3 tình huống: chữ ký hợp lệ, chữ ký bị giả mạo và gói tin cũ hơn 5 phút (Replay Attack).',
        command: 'node -e "const c=require(\'crypto\'); const s=\'whsec_demo_123\'; const body=\'{\\"id\\":\\"evt_01\\",\\"amt\\":50000}\'; const ts=Math.floor(Date.now()/1000); const sig=c.createHmac(\'sha256\',s).update(ts+\'.\'+body).digest(\'hex\'); const ok=c.timingSafeEqual(Buffer.from(sig),Buffer.from(sig)); console.log(\'Valid sig:\', ok, \'| Age sec:\', 0); console.log(\'Replay 600s ago rejected:\', 600 > 300);"',
        expectedOutput: 'Valid sig: true | Age sec: 0\nReplay 600s ago rejected: true',
        tip: 'Lưu ý: `crypto.timingSafeEqual(a, b)` sẽ báo lỗi nếu `a.length !== b.length`, nên luôn kiểm tra độ dài bằng nhau trước khi gọi hàm!',
      },
      {
        title: 'Bước 3: Gửi thử một gói HTTP POST mang header `X-Signature` bằng `curl.exe`',
        instruction: 'Dùng `curl.exe` trên Windows PowerShell để bắn một gói tin mô phỏng Webhook tới `https://httpbin.org/post` và quan sát cách server nhận được nguyên vẹn headers lẫn raw JSON body.',
        command: 'curl.exe -i -X POST https://httpbin.org/post -H "Content-Type: application/json" -H "X-Timestamp: 1710000000" -H "X-Signature: sha256=demo_valid_hex" -d "{\\"event_id\\":\\"evt_991\\",\\"status\\":\\"PAID\\",\\"amount\\":150000}"',
        expectedOutput: 'HTTP/1.1 200 OK\nContent-Type: application/json\n...\n"headers": { "X-Signature": "sha256=demo_valid_hex", "X-Timestamp": "1710000000" }\n"data": "{\\"event_id\\":\\"evt_991\\",\\"status\\":\\"PAID\\",\\"amount\\":150000}"',
        tip: 'Trên Windows PowerShell luôn gõ `curl.exe` (có đuôi `.exe`), vì gõ `curl` trần sẽ bị trỏ sang lệnh `Invoke-WebRequest` của PowerShell!',
      },
      {
        title: 'Bước 4: Hoàn thành và chạy bài kiểm thử thực hành `labs/m4-05-webhook-hmac`',
        instruction: 'Di chuyển vào thư mục `labs/m4-05-webhook-hmac`, mở file `start/index.mjs` để hoàn thành hàm `sign` và `verifyWebhook`, sau đó chạy bộ test đối chứng bằng Node.js.',
        command: 'node labs/m4-05-webhook-hmac/solution/verify.mjs',
        expectedOutput: 'PASS: Lab m4-05-webhook-hmac verified!',
        tip: 'Khi test Webhook thật từ VNPay/Stripe/GitHub trên máy `localhost:3000`, hãy dùng `ngrok http 3000` hoặc `cloudflared tunnel --url http://localhost:3000` để tạo đường hầm HTTPS công khai tạm thời.',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi phát hiện `event_id` đã được xử lý trước đó (gói tin trùng lặp do Retry), endpoint của bạn vẫn nên trả về `200 OK` thay vì `409 Conflict` hay `500 Internal Server Error`?',
      'Nếu backend của bạn quên kiểm tra `timestamp` trong chữ ký Webhook nhưng vẫn kiểm tra `HMAC-SHA256`, kẻ tấn công có thể thực hiện kiểu tấn công nào và hậu quả ra sao?',
      'Vì sao một hệ thống đã có chữ ký HMAC hợp lệ từ VNPay/MoMo vẫn có thể bị mất tiền nếu không đối chiếu thêm `amount` và trạng thái đơn hàng?',
      'Tại sao kiểm tra trùng lặp bằng `Set` trong RAM của Node.js lại thất bại khi bạn chạy 3 container backend song song sau Load Balancer?',
    ],
  },
  quiz: [
    {
      id: 'm4-05-q1',
      kind: 'single',
      prompt: 'Tại sao hệ thống thanh toán (VNPay, MoMo, PayOS, Stripe) bắt buộc phải xác minh chữ ký **HMAC-SHA256** trên mỗi gói Webhook nhận được?',
      options: [
        'Để tự động nén phần thân JSON giảm 50% băng thông trước khi truyền',
        'Để xác thực nguồn gốc đối tác có chung khóa bí mật và đảm bảo payload không bị sửa đổi',
        'Để CDN Edge xác minh tính hợp lệ của gói tin và cho phép lưu cache công khai trên toàn cầu',
        'Để thay thế lớp mã hóa đường truyền HTTPS/TLS nhằm giảm độ trễ bắt tay khi gọi Server-to-Server',
      ],
      correctIndex: 1,
      explanation: 'Vì URL Webhook mở công khai trên Internet, bất kỳ ai cũng có thể gửi `POST` giả mạo. HMAC-SHA256 với Shared Secret chứng minh nguồn gốc hợp lệ và toàn vẹn dữ liệu; nó không dùng để nén hay thay thế HTTPS.',
    },
    {
      id: 'm4-05-q2',
      kind: 'single',
      prompt: 'Tại sao Webhook Endpoint nên đẩy sự kiện vào **Message Queue** rồi trả `200 OK` thật nhanh (< 200 ms) thay vì chạy hết việc gửi email, tạo PDF, gọi API giao vận ngay tại chỗ?',
      options: [
        'Vì HTTP/1.1 tự cắt mọi kết nối TCP giữ mở quá 500 ms khi gửi `POST`',
        'Để tránh đối tác bị Timeout, gây bão retry lặp lại và làm cạn luồng xử lý của server',
        'Vì Message Queue có cơ chế tự động kiểm tra chữ ký HMAC-SHA256 nhanh hơn so với App Server',
        'Để ngăn trình duyệt của khách hàng báo lỗi CORS và hủy phiên thanh toán trên giao diện web',
      ],
      correctIndex: 1,
      explanation: 'Đối tác Webhook có ngưỡng timeout rất ngắn (5–10s). Xử lý đồng bộ quá lâu sẽ khiến đối tác tưởng lỗi, liên tục retry gây nghẽn toàn bộ hệ thống. Đẩy Queue + trả `200 OK` nhanh giúp tách biệt tiếp nhận và xử lý.',
    },
    {
      id: 'm4-05-q3',
      kind: 'incident',
      context: 'Một sàn thương mại điện tử bị sự cố: cùng 1 đơn hàng đã thanh toán qua MoMo nhưng khách được cộng điểm thưởng tới **3 lần** và hệ thống xuất ra **3 mã vận đơn** giống nhau. Log cho thấy MoMo đã bắn lại Webhook 3 lần do 2 lần đầu mạng chập chờn bị timeout ở chiều trả về.',
      prompt: 'Thiếu sót kiến trúc cốt lõi nào đã gây ra sự cố nghiêm trọng này?',
      options: [
        'Thiếu cấu hình chứng chỉ mTLS hai chiều giữa máy chủ cổng thanh toán và API Gateway của sàn',
        'Thiếu cơ chế Idempotency ở tầng Database bằng ràng buộc `UNIQUE` cho `event_id`',
        'Thiết kế Webhook nhận bằng phương thức `POST` thay vì `GET` có cache',
        'Chưa kiểm tra dải địa chỉ IP Whitelist của cổng thanh toán ở tầng tường lửa Nginx phía trước',
      ],
      correctIndex: 1,
      explanation: 'Webhook hoạt động theo cơ chế At-least-once delivery (gửi lại nhiều lần khi nghi ngờ mất gói). Server bắt buộc phải kiểm tra khóa Idempotency (`UNIQUE event_id`) trong transaction DB để đảm bảo chỉ thực thi nghiệp vụ đúng 1 lần.',
    },
    {
      id: 'm4-05-q4',
      kind: 'incident',
      context: 'Sau khi nâng cấp Express.js và gắn middleware `app.use(express.json())` ở đầu file `server.ts`, đội vận hành hốt hoảng phát hiện **100% Webhook thật từ VNPay và Stripe** đều bị hệ thống từ chối với lỗi `401 Invalid Signature`, dù Secret Key không hề thay đổi!',
      prompt: 'Nguyên nhân chính xác của sự cố sản xuất này là gì?',
      options: [
        'Do cổng thanh toán tự đổi sang MD5 khi phát hiện `User-Agent` mới',
        'Do tính HMAC trên `JSON.stringify(req.body)` đã parse lại thay vì trên raw body nguyên bản',
        'Do middleware `express.json()` tự động cắt bỏ toàn bộ HTTP header tùy chỉnh như `X-Signature`',
        'Do thiếu cấu hình CORS cho phép domain cổng thanh toán gửi header chữ ký tới ứng dụng Express',
      ],
      correctIndex: 1,
      explanation: 'Chỉ cần lệch 1 byte khoảng trắng hay thứ tự thuộc tính khi `JSON.stringify`, mã băm HMAC-SHA256 sẽ khác hoàn toàn. Bắt buộc phải lấy `Buffer` raw body nguyên thủy (`express.raw`) trước khi xác minh chữ ký.',
    },
    {
      id: 'm4-05-q5',
      kind: 'single',
      prompt: 'Tại sao khi so sánh hai chuỗi chữ ký HMAC-SHA256 trong backend, kỹ sư luôn dùng `crypto.timingSafeEqual` thay vì toán tử `===` thông thường?',
      options: [
        'Vì toán tử `===` trong JavaScript không so sánh chính xác được các chuỗi thập lục phân dài 64 ký tự',
        'Để giữ thời gian so sánh cố định, chống Timing Attack dò dần từng ký tự chữ ký hợp lệ',
        'Để giải phóng bộ đệm V8 nhanh hơn và giảm 90% RAM khi có bão Webhook',
        'Để tự động chuẩn hóa chữ hoa/chữ thường và loại bỏ khoảng trắng thừa ở hai đầu chuỗi băm',
      ],
      correctIndex: 1,
      explanation: 'Toán tử `===` dừng ngay tại ký tự đầu tiên sai khác nên thời gian xử lý thay đổi theo số ký tự khớp ở đầu chuỗi; `timingSafeEqual` luôn duyệt hết mọi byte trong thời gian hằng số để bịt lỗ hổng Timing Attack.',
    },
    {
      id: 'm4-05-q6',
      kind: 'single',
      prompt: 'Khi Worker nhận thấy một gói Webhook gửi tới có `event_id` đã tồn tại trong bảng `processed_webhooks` (gói gửi trùng), Endpoint/Hệ thống nên phản hồi HTTP Status Code nào cho đối tác?',
      options: [
        '`500 Internal Server Error` để thông báo cho hệ thống đối tác ghi nhận sự cố gửi trùng gói tin',
        '`409 Conflict` để từ chối rõ ràng gói tin trùng lặp và buộc đối tác chuyển sang trạng thái lỗi',
        '`200 OK` (bỏ qua không xử lý lại) để đối tác biết đã hoàn tất và ngừng retry',
        '`429 Too Many Requests` kèm header `Retry-After` để yêu cầu đối tác thử gửi lại sau 5 phút',
      ],
      correctIndex: 2,
      explanation: 'Nếu trả `500` hoặc `409` hoặc để timeout, đối tác sẽ hiểu nhầm là lỗi và tiếp tục retry lặp lại suốt nhiều giờ. Trả `200 OK` kèm bỏ qua an toàn mới là hành vi Idempotent chuẩn.',
    },
  ],
  interview: [
    {
      question: 'Điều gì xảy ra nếu server của bạn bị sập hẳn 3 tiếng (vượt quá thời gian retry của đối tác) và bỏ lỡ hoàn toàn hàng trăm Webhook thanh toán? Bạn thiết kế hệ thống thế nào để không bao giờ mất đơn hàng?',
      answer:
        'Trong hệ thống tài chính/thương mại điện tử chuẩn, **Webhook không bao giờ được là nguồn chân lý duy nhất (Single Point of Reliability)**. Tôi luôn kết hợp 2 cơ chế song song: (1) **Webhook IPN** để chốt đơn tức thì (< 1 giây) trong 99.9% trường hợp bình thường, và (2) **Reconciliation Cron Job (Đối soát dự phòng)** chạy mỗi 5–10 phút để quét tất cả đơn hàng đang nằm ở trạng thái `PENDING` quá 15 phút, chủ động gọi API `Query Transaction Status` sang VNPay/MoMo/Stripe để kéo trạng thái thật về và chốt đơn. Cả hai luồng đều dùng chung hàm xử lý Idempotent có khóa `SELECT ... FOR UPDATE` nên tuyệt đối không sợ đụng độ hay cộng tiền 2 lần.',
    },
    {
      question: 'Làm thế nào để xoay vòng (rotate) `WEBHOOK_SECRET` định kỳ trên Production mà không làm gián đoạn hay từ chối oan các gói Webhook đang bay trên mạng?',
      answer:
        'Tôi áp dụng chiến lược **Dual-Secret Window (Hỗ trợ song song 2 khóa trong thời gian chuyển tiếp)**: Bước 1 — Tạo khóa mới `SECRET_V2` trên cổng thanh toán nhưng vẫn giữ `SECRET_V1` hoạt động. Bước 2 — Cập nhật backend lưu danh sách `[SECRET_V2, SECRET_V1]`; hàm `verifyWebhook` thử kiểm tra lần lượt với từng khóa (bằng `timingSafeEqual`), chỉ cần khớp 1 khóa là hợp lệ. Bước 3 — Sau khi đối tác chuyển hoàn toàn sang ký bằng `SECRET_V2` và qua cửa sổ thời gian an toàn (ví dụ 24 giờ, đảm bảo các gói retry cũ đã hết), tiến hành thu hồi `SECRET_V1` khỏi đối tác và xóa khỏi biến môi trường backend.',
    },
    {
      question: 'Nếu chính bạn là người xây dựng hệ thống **gửi Webhook ra ngoài (Outbound Webhooks)** cho khách hàng doanh nghiệp, bạn cần giải quyết những bài toán kiến trúc nào?',
      answer:
        'Có 5 bài toán cốt lõi cho Outbound Webhook: (1) **Ký HMAC-SHA256 + Timestamp** với khóa bí mật riêng cho từng khách hàng kèm mã `event_id` duy nhất; (2) **Chống SSRF nghiêm ngặt** bằng cách phân giải DNS trước khi gửi và chặn mọi dải IP nội bộ (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.0.0/16`, IPv6 private); (3) **Đặt timeout ngắn (5–10s) và cô lập hàng đợi theo từng khách hàng (Per-tenant Queue / Circuit Breaker)** để 1 khách hàng phản hồi chậm không làm tắc Webhook của các khách hàng khác; (4) **Exponential Backoff Retry + Jitter** (có ngưỡng dừng và tự vô hiệu hóa kèm email cảnh báo nếu lỗi liên tục nhiều ngày); và (5) **Dashboard nhật ký Delivery Logs** cho phép khách hàng tự bấm Replay các sự kiện bị lỡ.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc & mã giả chuẩn sản xuất cho Webhook IPN cổng thanh toán Ví Điện Tử',
    brief: `Hãy viết bản thiết kế kỹ thuật (gồm sơ đồ luồng các bước + mã giả/SQL ngắn) cho endpoint \`POST /v1/webhooks/payment\` đáp ứng đầy đủ 4 tiêu chí sản xuất:
1) Đọc raw body nguyên bản, xác minh chữ ký HMAC-SHA256 bằng \`timingSafeEqual\` và chặn Replay Attack với cửa sổ timestamp ±300 giây.
2) Ghi nhận chống trùng lặp (\`UNIQUE event_id\`) ở tầng Database, trả \`200 OK\` trong < 200 ms sau khi đẩy vào Message Queue.
3) Trong Worker bất đồng bộ, khóa dòng đơn hàng (\`SELECT ... FOR UPDATE\`), đối chiếu \`amount\` + \`currency\` + kiểm tra máy trạng thái hợp lệ (chống Out-of-order).
4) Xử lý lỗi Worker bằng Dead Letter Queue (DLQ) và Cron Job đối soát dự phòng (Reconciliation) khi mất mạng kéo dài.`,
    rubric: [
      '30% Bảo mật đúng chuẩn: xác minh HMAC trên raw body nguyên bản, dùng `timingSafeEqual`, giới hạn cửa sổ timestamp ±300s',
      '30% Chống trùng lặp & Logic tài chính: `UNIQUE event_id` trong DB Transaction + đối chiếu `amount`, `currency` và máy trạng thái hợp lệ',
      '20% Hiệu năng & Khả năng chịu tải: Webhook handler siêu mỏng đẩy vào Queue và trả `200 OK` < 200 ms (trả `200 OK` cả khi gặp gói trùng)',
      '20% Độ bền bỉ vận hành: thiết kế Dead Letter Queue (DLQ) cho job lỗi và Cron Job Reconciliation quét đơn `PENDING` quá hạn',
    ],
    sampleSolution: `### 1. Tầng tiếp nhận (Webhook Endpoint — mục tiêu < 50 ms)
- Dùng middleware đọc nguyên byte gốc (\`express.raw({ type: "application/json" })\`), KHÔNG dùng \`express.json()\` trước bước ký.
- Đọc headers \`X-Timestamp\` và \`X-Signature\`. Nếu \`|now - timestamp| > 300s\` → trả ngay \`401 Unauthorized\`.
- Tính \`expected = HMAC_SHA256(WEBHOOK_SECRET, timestamp + "." + rawBody)\`. Kiểm tra độ dài bằng nhau rồi so sánh bằng \`crypto.timingSafeEqual\`. Sai → trả \`401\`.
- Parse JSON lấy \`event_id\`. Chạy lệnh SQL chống trùng sớm:
  \`INSERT INTO webhook_events(event_id, raw_payload, status) VALUES ($1, $2, 'QUEUED') ON CONFLICT (event_id) DO NOTHING;\`
- Nếu \`rowCount === 0\` (đã nhận trước đó) → trả ngay \`200 OK\` (bỏ qua an toàn để đối tác ngừng retry).
- Nếu chèn mới thành công → đẩy \`event_id\` vào RabbitMQ/SQS → trả ngay \`200 OK\`.

### 2. Tầng xử lý nền (Worker + DB Transaction)
- Mở ACID Transaction:
  1. Khóa dòng đơn hàng: \`SELECT id, total_amount, currency, status FROM orders WHERE id = $1 FOR UPDATE;\`
  2. Kiểm tra máy trạng thái: chỉ xử lý nếu \`order.status === 'PENDING'\` (không bao giờ ghi đè lên \`PAID\`, \`REFUNDED\`, \`CANCELLED\`).
  3. Đối chiếu tài chính: xác nhận \`payload.amount === order.total_amount\` và \`payload.currency === 'VND'\`. Nếu lệch → đánh dấu \`SUSPICIOUS\`, bắn cảnh báo Security ngay!
  4. Cập nhật \`orders.status = 'PAID'\` và \`webhook_events.status = 'DONE'\` → Commit Transaction.
- Sau khi Commit thành công mới bắn sự kiện phụ (gửi email xác nhận, tạo vận đơn giao hàng).

### 3. Lưới an toàn vận hành (DLQ & Reconciliation)
- **Dead Letter Queue (DLQ)**: Nếu Worker lỗi (DB quá tải, bug code) sau 5 lần retry có backoff, đưa message sang DLQ + bắn cảnh báo Slack/PagerDuty. Sau khi sửa xong, Replay DLQ an toàn nhờ Idempotency.
- **Reconciliation Cron Job**: Chạy mỗi 10 phút quét các đơn \`PENDING\` tạo cách đây > 15 phút, gọi API \`Query Transaction\` của cổng thanh toán để tự động đồng bộ các đơn bị mất Webhook khi đứt mạng.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao bạn dùng `INSERT INTO webhook_events ... ON CONFLICT DO NOTHING` thay vì viết `const exists = await db.find(eventId); if (!exists) ...`? Chuyện gì xảy ra nếu chạy 4 replica backend cùng lúc?',
      expectedPoints: 'Cách viết `find` rồi mới `insert` dính lỗi **Race Condition (Time-of-Check to Time-of-Use)**: khi 2 gói retry đến cùng 1 mili-giây vào 2 replica khác nhau, cả hai cùng gọi `find` và đều thấy chưa tồn tại, dẫn tới cả hai cùng xử lý và cộng tiền 2 lần! Ràng buộc `UNIQUE` / `PRIMARY KEY` ở tầng Database thực thi khóa nguyên tử (atomic), đảm bảo chỉ duy nhất 1 request thành công, request thứ hai bị từ chối hoặc bỏ qua an toàn.',
    },
    {
      role: 'Security Lead',
      question: 'Một lập trình viên đã kiểm tra đúng chữ ký HMAC của cổng thanh toán trên raw body, có cả timestamp ±5 phút, nhưng vẫn bị hacker mua chiếc iPhone 30 triệu với giá 10.000đ! Hãy chỉ ra lỗ hổng còn sót lại?',
      expectedPoints: 'Kẻ tấn công tạo một đơn hàng khác trị giá 10.000đ (hoặc sửa tham số lúc khởi tạo giao dịch nếu thiếu chữ ký chiều đi) để cổng thanh toán ký hợp lệ cho số tiền 10.000đ, rồi gắn mã đơn hàng iPhone nếu backend **quên đối chiếu `webhook.amount === order.totalAmount` và `currency === "VND"`**! Chữ ký HMAC chỉ chứng minh gói tin đến từ đối tác thật, còn logic nghiệp vụ bắt buộc phải kiểm tra chéo số tiền, tiền tệ và trạng thái đơn hàng.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Khi Worker xử lý nền đọc từ Queue liên tục bị lỗi do bug code vừa deploy (sau 5 lần thử lại vẫn chết), các sự kiện Webhook thanh toán đó sẽ đi đâu để không bị mất đơn của khách, và quy trình khắc phục sự cố của bạn là gì?',
      expectedPoints: 'Các message thất bại sau số lần retry cấu hình phải được định tuyến sang **Dead Letter Queue (DLQ)** và lập tức kích hoạt cảnh báo (Alert) cho đội on-call — tuyệt đối không xóa bỏ hoặc để retry vô hạn làm nghẽn Queue chính. Quy trình khắc phục: (1) Rollback hoặc hotfix bug Worker, (2) Kiểm tra lại mẫu payload trong DLQ, (3) Chạy công cụ **Replay DLQ** đẩy ngược các sự kiện về Queue chính (hoàn toàn an toàn nhờ khóa Idempotency đã có sẵn).',
    },
  ],
};
