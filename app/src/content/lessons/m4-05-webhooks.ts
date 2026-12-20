import type { Lesson } from '../../types';

export const m4_05_webhooks: Lesson = {
  slug: 'm4-05-webhooks',
  module: 4,
  order: 5,
  code: '4.5',
  title: 'Webhooks — Server gọi ngược về Server',
  subtitle: 'Hiểu cơ chế Reverse API (VNPay, MoMo, Stripe, GitHub): xác minh chữ ký HMAC-SHA256 chống giả mạo, trả 200 OK thật nhanh + đẩy vào Queue và xử lý Idempotency khi retry.',
  minutes: 18,
  level: 'intermediate',
  outcomes: [
    'Phân biệt Polling lãng phí với mô hình Webhook (Event-driven / Reverse API) trong thanh toán và tích hợp đối tác',
    'Triển khai xác minh chữ ký mật mã HMAC-SHA256 (kèm so sánh hằng thời gian và chống Replay Attack) để chặn Webhook giả mạo',
    'Thiết kế kiến trúc nhận Webhook chịu tải chuẩn sản xuất: xác thực → lưu/đẩy Queue → trả `200 OK` trong < 200 ms',
    'Xử lý an toàn cơ chế Retry và gửi trùng lặp (At-least-once delivery) bằng khóa Idempotency (`event_id`)',
  ],
  nodes: [
    { id: 'provider', kind: 'server', label: 'VNPay / MoMo', sublabel: 'Webhook Sender', x: 130, y: 150 },
    { id: 'hacker', kind: 'attacker', label: 'Kẻ giả mạo', sublabel: 'Fake POST /webhook', x: 130, y: 340 },
    { id: 'api', kind: 'server', label: 'Webhook Endpoint', sublabel: 'Verify HMAC + 200', x: 450, y: 230 },
    { id: 'queue', kind: 'queue', label: 'Message Queue', sublabel: 'RabbitMQ / SQS', x: 690, y: 150 },
    { id: 'worker', kind: 'db', label: 'Worker + DB', sublabel: 'Idempotent Update', x: 870, y: 260 },
  ],
  edges: [
    { from: 'provider', to: 'api', label: 'POST + X-Signature' },
    { from: 'hacker', to: 'api', label: 'POST giả mạo', dashed: true },
    { from: 'api', to: 'queue', label: 'Enqueue < 50ms' },
    { from: 'queue', to: 'worker', label: 'Xử lý nền' },
  ],
  steps: [
    {
      title: 'Vấn đề: Khách thanh toán trên app VNPay/MoMo xong — làm sao Server shop biết?',
      shortTitle: 'Hỏi liên tục',
      phase: 'problem',
      body: 'Khách quét mã QR trên app ngân hàng rồi **tắt luôn trình duyệt** trước khi quay lại web shop! Nếu Server shop cứ mỗi 2 giây lại hỏi VNPay *"Đơn 123 xong chưa?"* (Polling) cho 10.000 đơn hàng, cả hai bên sẽ sập vì hàng chục nghìn request rỗng!',
      visibleNodes: ['provider', 'api'],
      highlight: ['api'],
      packets: [
        { from: 'api', to: 'provider', type: 'request', label: 'Polling: Đơn 123 xong chưa? (×50 lần)' },
        { from: 'provider', to: 'api', type: 'error', label: '429 Too Many Requests!' },
      ],
      metrics: { 'Request rỗng': '> 98%', 'Độ trễ cập nhật': 'Chậm & dễ bị chặn' },
    },
    {
      title: 'Giải pháp Webhook (Reverse API): Có tiền về, VNPay tự gọi thẳng về Server bạn!',
      shortTitle: 'Reverse API',
      phase: 'solution',
      body: 'Bạn đăng ký trước một URL công khai (`https://api.shop.vn/webhooks/vnpay`) và một **Shared Secret** bí mật. Ngay khi khách trả tiền thành công, **server VNPay chủ động bắn một HTTP `POST`** chứa sự kiện `payment.succeeded` sang server của bạn!',
      visibleNodes: ['provider', 'api'],
      highlight: ['provider', 'api'],
      packets: [
        { from: 'provider', to: 'api', type: 'event', label: 'POST /webhooks/vnpay { eventId, orderId, paid }' },
      ],
      metrics: { 'Độ trễ': 'Tức thì (< 1 giây)', 'Request thừa': '0' },
    },
    {
      title: 'Lá chắn sống còn #1: Xác minh chữ ký HMAC-SHA256 chống giả mạo!',
      shortTitle: 'Verify HMAC',
      phase: 'solution',
      body: 'URL Webhook là công khai — kẻ gian có thể dùng `curl` gửi giả `{ "orderId": "123", "status": "PAID" }` để cướp hàng miễn phí! Server BẮT BUỘC tính lại `HMAC_SHA256(secret, rawBody)` và so sánh hằng thời gian (`timingSafeEqual`) với header `X-Signature`. Sai chữ ký → chặn ngay `401 Unauthorized`!',
      callouts: [
        { kind: 'key', title: 'Lỗi chí mạng hay gặp', text: 'Phải ký/xác minh trên **raw body nguyên bản** (chuỗi byte chưa qua `JSON.parse`), không bao giờ tin payload chưa kiểm chữ ký!' },
      ],
      visibleNodes: ['provider', 'hacker', 'api'],
      highlight: ['hacker', 'api'],
      packets: [
        { from: 'hacker', to: 'api', type: 'request', label: 'POST giả { status: PAID } (sai chữ ký)' },
        { from: 'api', to: 'hacker', type: 'error', label: '401 Invalid Signature (Chặn đứng!)' },
        { from: 'provider', to: 'api', type: 'request', label: 'POST thật + HMAC hợp lệ' },
      ],
      metrics: { 'Bảo mật': 'HMAC-SHA256 + Timestamp', 'Chống giả mạo': '100%' },
    },
    {
      title: 'Nguyên tắc vàng #2: Đẩy ngay vào Queue và trả `200 OK` thật nhanh (< 200 ms)!',
      shortTitle: '200 + Queue',
      phase: 'solution',
      body: 'Nếu bạn giữ kết nối Webhook để gửi email, xuất hóa đơn PDF và gọi giao hàng mất 12 giây, VNPay sẽ bị **timeout (thường 5–10 giây)**, tưởng lỗi và gửi lại liên tục! Chuẩn kỹ sư: verify chữ ký xong → **đẩy vào Message Queue** → trả `200 OK` ngay lập tức.',
      visibleNodes: ['provider', 'api', 'queue', 'worker'],
      highlight: ['api', 'queue'],
      packets: [
        { from: 'provider', to: 'api', type: 'request', label: 'POST Webhook hợp lệ' },
        { from: 'api', to: 'queue', type: 'event', label: 'Push event (15 ms)' },
        { from: 'api', to: 'provider', type: 'response', label: '200 OK (Nhận thành công trong 25 ms!)' },
      ],
      metrics: { 'Thời gian phản hồi': '≈ 25 ms', 'Nguy cơ Timeout': 'Bằng 0' },
    },
    {
      title: 'Nguyên tắc vàng #3: Chống xử lý trùng lặp bằng Idempotency (`event_id`)',
      shortTitle: 'Idempotency',
      phase: 'solution',
      body: 'Mạng có thể rớt đúng lúc `200 OK` đang bay về, nên nhà cung cấp (Stripe, MoMo, VNPay) luôn gửi theo cơ chế **At-least-once (ít nhất 1 lần)** và Retry nhiều lần! Worker PHẢI lưu `event_id` vào bảng `processed_webhooks` (có `UNIQUE constraint`) trong cùng transaction DB: gặp ID đã xử lý → bỏ qua an toàn, không bao giờ cộng tiền 2 lần!',
      visibleNodes: ['provider', 'api', 'queue', 'worker'],
      highlight: ['worker'],
      packets: [
        { from: 'provider', to: 'api', type: 'request', label: 'Retry #2 cùng event_id=evt_991' },
        { from: 'api', to: 'queue', type: 'event', label: 'Push evt_991' },
        { from: 'queue', to: 'worker', type: 'event', label: 'Đã tồn tại evt_991 → Bỏ qua an toàn!' },
      ],
      metrics: { 'Cộng tiền 2 lần': 'Tuyệt đối không', 'Giao hàng trùng': 'Không' },
    },
    {
      title: 'Tổng kết: Bộ 3 bất di bất dịch của Webhook chuyên nghiệp',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Bất cứ khi nào làm tích hợp Webhook (VNPay IPN, MoMo IPN, Stripe, GitHub, Zalo OA), hãy luôn kiểm tra đủ 3 gạch đầu dòng: **(1) Xác minh HMAC trên Raw Body + chống Replay**, **(2) Trả 200 nhanh + xử lý nền qua Queue**, **(3) Idempotency theo `event_id` ở tầng Database**.',
      visibleNodes: ['provider', 'api', 'queue', 'worker'],
      packets: [
        { from: 'provider', to: 'api', type: 'request', label: 'Signed Webhook' },
        { from: 'api', to: 'queue', type: 'event', label: 'Queue' },
        { from: 'queue', to: 'worker', type: 'response', label: 'Exactly-once effect' },
      ],
      metrics: { 'Chuẩn công nghiệp': 'Verify → Queue → Idempotent' },
    },
  ],
  theory: {
    intro:
      'Nếu REST API thông thường là "Client chủ động gọi Server khi cần", thì **Webhook** là **Reverse API (API đảo ngược)**: Server đối tác chủ động bắn một HTTP `POST` sang Server của bạn ngay khi có sự kiện xảy ra.',
    beginnerAnalogy: {
      headline: 'Polling là "3 phút lại gọi điện hỏi bưu tá tới chưa", còn Webhook là "Bưu tá bấm chuông khi tới cửa"!',
      story:
        '- Bạn đặt một thùng hàng giá trị cao.\n- **Polling**: Cứ 3 phút bạn gọi điện cho tổng đài bưu điện hỏi *"Hàng tới chưa?"* — vừa mệt bạn, vừa nghẽn tổng đài.\n- **Webhook**: Bạn để lại địa chỉ nhà và **mật khẩu nhận hàng bí mật** (`Webhook Secret`). Khi hàng tới, bưu tá tự bấm chuông cửa (`POST /webhook`).\n- Nhưng lỡ có kẻ gian giả danh bưu tá đến bấm chuông đưa giấy giao hàng giả thì sao? Bạn bắt buộc phải **kiểm tra mật mã niêm phong (`HMAC-SHA256`)** trước khi ký nhận!\n- Ký nhận xong (`200 OK` trong 1 giây) để bưu tá đi tiếp không bị tắc đường, rồi bạn mới ung dung bê thùng hàng vào nhà mở ra kiểm kê (`Queue + Worker`). Và nếu có 2 tờ giấy báo ghi **cùng một mã vận đơn `evt_991`**, bạn tra sổ thấy đã nhận rồi nên không thanh toán 2 lần (**Idempotency**)!',
      mapping: [
        { realLife: 'Bưu tá tự bấm chuông khi có sự kiện giao hàng', techConcept: 'Webhook (HTTP `POST` callback)', meaning: 'Server đối tác chủ động thông báo theo thời gian thực, không cần hỏi dò.' },
        { realLife: 'Dấu niêm phong đối chiếu bằng mật khẩu chung', techConcept: 'Chữ ký `HMAC-SHA256`', meaning: 'Chứng minh 100% gói tin đến từ đối tác thật và nội dung không bị sửa giữa đường.' },
        { realLife: 'Ký nhận ngay ngoài cổng rồi mang vào nhà xử lý sau', techConcept: 'Trả `200 OK` nhanh + Message Queue', meaning: 'Tránh bị đối tác đánh lỗi timeout và retry bão (retry storm).' },
        { realLife: 'Ghi sổ mã vận đơn để không xử lý trùng một kiện hàng', techConcept: 'Idempotency (`UNIQUE event_id`)', meaning: 'Đảm bảo xử lý nhiều lần vẫn cho đúng 1 kết quả nghiệp vụ duy nhất.' },
      ],
    },
    sections: [
      {
        heading: '1. Giải phẫu xác minh chữ ký HMAC-SHA256 + Chống Replay Attack',
        paragraphs: [
          'Kẻ tấn công không biết Secret Key nên không thể tự tạo chữ ký hợp lệ, nhưng chúng có thể **bắt lại 1 gói Webhook cũ hợp lệ rồi gửi lại sau 2 ngày (Replay Attack)**. Vì vậy các hệ thống hiện đại (như Stripe) ký ghép cả `timestamp` và `rawBody`:',
        ],
        code: {
          language: 'typescript',
          caption: 'Mẫu chuẩn xác minh chữ ký Webhook trong Node.js (Express/Fastify)',
          content: `import crypto from 'node:crypto';

function verifyWebhook(rawBody: Buffer, sigHeader: string, timestamp: string, secret: string): boolean {
  // 1. Chống Replay Attack: từ chối gói tin cũ hơn 5 phút (300 giây)
  const ageSec = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (Number.isNaN(ageSec) || ageSec > 300) return false;

  // 2. Tính lại HMAC-SHA256 trên chuỗi "timestamp.rawBody" nguyên bản
  const expected = crypto
    .createHmac('sha256', secret)
    .update(\`\${timestamp}.\`)
    .update(rawBody)
    .digest('hex');

  // 3. So sánh hằng thời gian chống Timing Attack
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(sigHeader, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}`,
        },
      },
      {
        heading: '2. Quy ước mã phản hồi (Status Code) & Cơ chế Exponential Backoff Retry',
        paragraphs: [
          'Cách server của bạn trả HTTP Status Code sẽ quyết định nhà cung cấp có gửi lại Webhook hay không:',
        ],
        table: {
          headers: ['Status Code bạn trả', 'Hành vi của nhà cung cấp (Stripe/GitHub/MoMo)', 'Khi nào dùng?'],
          rows: [
            ['`200 OK` / `202 Accepted`', 'Đánh dấu giao thành công, **ngừng retry**', 'Xác minh chữ ký xong và đã đẩy vào Queue thành công'],
            ['`400` / `401` / `403`', 'Lỗi vĩnh viễn / sai chữ ký — thường **không retry**', 'Sai chữ ký HMAC hoặc payload sai cấu trúc'],
            ['`500` / `502` / `503` / Timeout', 'Lỗi tạm thời — **Retry theo Exponential Backoff** (1 phút → 5 phút → 30 phút → 24 giờ)', 'Queue hoặc DB đang bảo trì tạm thời không lưu được sự kiện'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Middleware `express.json()` làm hỏng chữ ký HMAC!',
        scenario: 'Lập trình viên dùng `JSON.stringify(req.body)` để tính lại HMAC sau khi Express đã parse JSON.',
        impact: 'Khoảng trắng, thứ tự key hoặc cách escape ký tự Unicode khác đi 1 byte duy nhất là chữ ký HMAC thay đổi hoàn toàn → từ chối oan 100% Webhook thật!',
        mitigation: 'Cấu hình route `/webhooks/*` lấy **raw Buffer nguyên bản** (`express.raw({ type: "application/json" })`) để tính HMAC trước khi parse JSON.',
      },
      {
        title: 'Webhook đến sai thứ tự (Out-of-order Delivery)',
        scenario: 'Mạng chập chờn khiến sự kiện `order.refunded` (tạo lúc 10:00:05) đến server của bạn TRƯỚC sự kiện `order.paid` (tạo lúc 10:00:01).',
        impact: 'Nếu Worker ghi đè mù quáng trạng thái theo thứ tự nhận được, đơn hàng đã hoàn tiền lại bị lật ngược về trạng thái "Đã thanh toán"!',
        mitigation: 'Kiểm tra **máy trạng thái hợp lệ (State Machine)** hoặc so sánh `event.created_at` / `version` trước khi cập nhật; không cho phép trạng thái cũ ghi đè lên trạng thái cuối (`REFUNDED`, `CANCELLED`).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xác nhận trạng thái thanh toán của đơn hàng',
        junior: 'Tin vào **Return URL** trình duyệt redirect về (`https://shop.vn/success?paid=true`) để đánh dấu đơn hàng đã thanh toán — khách tắt tab giữa chừng là mất đơn, còn kẻ xấu tự gõ URL `?paid=true` là lấy hàng miễn phí!',
        senior: 'Return URL chỉ dùng để **hiển thị giao diện cảm ơn** cho người dùng. Trạng thái thanh toán chính thức BẮT BUỘC phải chốt qua **Webhook IPN (Server-to-Server)** có kiểm tra chữ ký HMAC + đối chiếu đúng số tiền (`amount`) của đơn hàng.',
      },
      {
        topic: 'Xử lý logic nghiệp vụ trong Webhook Handler',
        junior: 'Viết nguyên 200 dòng gửi email, tạo hóa đơn, trừ kho, gọi API vận chuyển ngay trong route `POST /webhook`.',
        senior: 'Webhook handler mỏng tối đa: Verify Signature → Lưu sự kiện vào bảng `webhook_events` / đẩy Queue → trả `200 OK` trong < 100 ms. Toàn bộ nghiệp vụ nặng chạy ở Worker bất đồng bộ kèm Dead Letter Queue (DLQ) khi lỗi.',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần lọc địa chỉ IP (IP Whitelist) của đối tác là đủ an toàn, không cần xác minh chữ ký HMAC.',
        truth:
          'IP Whitelist chỉ là lớp phòng thủ phụ! Các nền tảng đám mây (AWS, Stripe, GitHub) thay đổi dải IP liên tục và nhiều khách hàng dùng chung IP NAT. **Chữ ký mật mã HMAC-SHA256** mới là tiêu chuẩn xác thực bắt buộc.',
      },
    ],
    references: [
      { label: 'Stripe Docs — Receive Events in Your Webhook Endpoint (Best Practices)', url: 'https://docs.stripe.com/webhooks' },
      { label: 'Standard Webhooks Specification', url: 'https://www.standardwebhooks.com/' },
      { label: 'RFC 2104 — HMAC: Keyed-Hashing for Message Authentication', url: 'https://datatracker.ietf.org/doc/html/rfc2104' },
    ],
  },
  realWorld: [
    {
      app: 'VNPay IPN & MoMo IPN tại Việt Nam',
      tag: 'Thanh toán thực chiến',
      title: 'Khách quét VietQR xong tắt app — đơn hàng vẫn tự động xác nhận sau 1 giây',
      story:
        'Trên hệ thống VNPay và MoMo, cổng thanh toán tách rõ 2 đường: `ReturnUrl` (đưa trình duyệt khách quay lại trang cảm ơn) và `IPN URL` (Instant Payment Notification — chính là Webhook Server-to-Server). Ngay cả khi điện thoại khách hết pin giữa chừng, server VNPay/MoMo vẫn bắn IPN kèm chữ ký `vnp_SecureHash` / `signature` (HMAC-SHA256) về backend shop, đồng thời retry theo lịch nếu shop tạm thời mất mạng.',
      takeaway: 'Không bao giờ cập nhật trạng thái thanh toán bằng Return URL ở trình duyệt — luôn chốt sổ bằng IPN Webhook có kiểm tra chữ ký và số tiền!',
    },
    {
      app: 'GitHub Webhooks + CI/CD',
      tag: 'Tự động hóa DevOps',
      title: 'Vừa `git push` xong là Jenkins / GitHub Actions tự động chạy test',
      story:
        'Thay vì máy chủ build phải liên tục hỏi GitHub mỗi giây xem có commit mới không, GitHub bắn một Webhook `push` kèm header `X-Hub-Signature-256` tới máy chủ CI ngay khi lập trình viên đẩy code lên.',
      takeaway: 'Webhook là nền tảng của toàn bộ hệ sinh thái Event-Driven và tự động hóa hiện đại.',
    },
  ],
  lab: {
    folderPath: 'labs/m4-05-webhook-hmac',
    summary: 'Thực hành test Webhook trên máy cá nhân bằng `webhook.site` hoặc đường hầm `ngrok` và viết 10 dòng kiểm tra chữ ký `HMAC-SHA256` bằng Node.js.',
    tools: ['Terminal', 'Node.js', 'curl'],
    steps: [
      {
        title: 'Tự tính chữ ký HMAC-SHA256 chuẩn cho một Webhook payload',
        instruction: 'Chạy đoạn lệnh Node.js một dòng sau để xem chữ ký thay đổi hoàn toàn chỉ khi sửa 1 ký tự trong body.',
        command: 'node -e "const c=require(\'crypto\'); const s=\'whsec_123\'; console.log(\'Goc:\', c.createHmac(\'sha256\',s).update(\'{\\"amt\\":100000}\').digest(\'hex\')); console.log(\'Sua:\', c.createHmac(\'sha256\',s).update(\'{\\"amt\\":100001}\').digest(\'hex\'));"',
        expectedOutput: 'Hai chuỗi hex 64 ký tự hoàn toàn khác nhau — chứng minh không thể sửa số tiền mà giữ nguyên chữ ký.',
      },
      {
        title: 'Mô phỏng kiểm tra Idempotency',
        instruction: 'Thử gửi cùng 1 gói tin Webhook 2 lần liên tiếp tới server local của bạn (cùng `event_id: "evt_001"`), đảm bảo lần 1 cập nhật DB thành công và lần 2 trả `200 OK` nhưng không cộng tiền hay gửi email lại.',
        tip: 'Trên localhost, bạn có thể dùng `ngrok http 3000` hoặc `stripe listen --forward-to localhost:3000/webhook` để nhận Webhook thật từ Internet!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi phát hiện `event_id` đã được xử lý trước đó (gói tin trùng), chúng ta vẫn nên trả về `200 OK` thay vì `409 Conflict` hay `500`?',
      'Nếu không kiểm tra `timestamp` trong chữ ký Webhook, kẻ tấn công có thể làm gì với một gói tin cũ?',
    ],
  },
  quiz: [
    {
      id: 'm4-05-q1',
      kind: 'single',
      prompt: 'Tại sao hệ thống thanh toán (VNPay, MoMo, Stripe) yêu cầu xác minh chữ ký **HMAC-SHA256** trên mỗi Webhook nhận được?',
      options: [
        'Để nén dữ liệu JSON nhỏ hơn 50%',
        'Để xác thực gói tin thực sự đến từ cổng thanh toán và nội dung không bị chỉnh sửa trên đường truyền',
        'Để trình duyệt cache được trang thanh toán',
        'Để thay thế giao thức TCP bằng UDP',
      ],
      correctIndex: 1,
      explanation: 'Vì URL Webhook mở công khai trên Internet, HMAC-SHA256 với Secret Key chung đảm bảo không kẻ gian nào có thể giả mạo thông báo "đã thanh toán".',
    },
    {
      id: 'm4-05-q2',
      kind: 'single',
      prompt: 'Tại sao Webhook Endpoint nên đẩy sự kiện vào **Message Queue** rồi trả `200 OK` thật nhanh (< 200 ms) thay vì chạy hết nghiệp vụ nặng ngay lập tức?',
      options: [
        'Vì HTTP không cho phép giữ kết nối quá 1 giây',
        'Để tránh bị nhà cung cấp đánh dấu Timeout (thường 5–10s), gây bão Retry và khóa luồng nhận các sự kiện khác',
        'Vì Queue tự động tính chữ ký HMAC giúp server',
        'Để trình duyệt không hiển thị lỗi CORS',
      ],
      correctIndex: 1,
      explanation: 'Các nhà cung cấp Webhook có timeout ngắn; xử lý đồng bộ lâu sẽ khiến họ tưởng server bạn chết và liên tục gửi lại cùng sự kiện.',
    },
    {
      id: 'm4-05-q3',
      kind: 'incident',
      context: 'Một sàn thương mại điện tử bị sự cố: cùng 1 đơn hàng đã thanh toán qua MoMo nhưng khách được cộng điểm thưởng tới **3 lần** và hệ thống xuất ra **3 mã vận đơn** giống nhau. Log cho thấy MoMo đã gửi Webhook 3 lần do lần 1 và lần 2 mạng chập chờn bị timeout.',
      prompt: 'Thiếu sót kiến trúc cốt lõi nào đã gây ra sự cố này?',
      options: [
        'Thiếu chứng chỉ HTTPS',
        'Thiếu cơ chế **Idempotency** (không lưu và kiểm tra tính duy nhất của `event_id` / `order_id` trước khi xử lý)',
        'Dùng sai phương thức GET thay vì POST',
        'Không dùng GraphQL cho trang thanh toán',
      ],
      correctIndex: 1,
      explanation: 'Webhook hoạt động theo cơ chế At-least-once delivery (có thể gửi lặp lại nhiều lần). Server bắt buộc phải kiểm tra khóa Idempotency (`UNIQUE event_id`) trong transaction DB để đảm bảo chỉ thực thi nghiệp vụ đúng 1 lần.',
    },
    {
      id: 'm4-05-q4',
      kind: 'single',
      prompt: 'Khi xác minh chữ ký HMAC-SHA256 của Webhook trong backend, dữ liệu đầu vào nào PHẢI được đưa vào hàm băm?',
      options: [
        'Object đã qua `JSON.parse()` rồi `JSON.stringify()` lại',
        'Chuỗi byte nguyên bản (**raw body**) chưa bị parser chỉnh sửa khoảng trắng hay thứ tự key',
        'Chỉ lấy mỗi trường `orderId`',
        'Đường dẫn URL của trang cảm ơn',
      ],
      correctIndex: 1,
      explanation: 'Chỉ cần thay đổi 1 dấu cách hay thứ tự thuộc tính sau khi `JSON.stringify`, mã băm HMAC sẽ sai lệch hoàn toàn. Luôn xác minh trên raw body nguyên thủy.',
    },
    {
      id: 'm4-05-q5',
      kind: 'single',
      prompt: 'Tại sao nên sử dụng `crypto.timingSafeEqual` thay vì dấu `===` thông thường khi so sánh hai chuỗi chữ ký HMAC?',
      options: [
        'Vì dấu `===` không so sánh được chuỗi dài 64 ký tự',
        'Để chống tấn công đo thời gian (**Timing Attack**) dò từng ký tự chữ ký hợp lệ',
        'Để tốc độ chạy nhanh hơn 100 lần',
        'Để tự động giải mã Base64',
      ],
      correctIndex: 1,
      explanation: 'Phép so sánh `===` dừng ngay ở ký tự đầu tiên khác nhau nên thời gian phản hồi thay đổi theo độ dài tiền tố trùng khớp; `timingSafeEqual` luôn tốn thời gian cố định.',
    },
  ],
  interview: [
    {
      question: 'Điều gì xảy ra nếu server của bạn bị sập hẳn 2 tiếng và bỏ lỡ hoàn toàn các Webhook thanh toán (dù đối tác đã retry hết lượt)? Làm sao thiết kế hệ thống không bao giờ mất đơn?',
      answer:
        'Webhook không bao giờ được là cơ chế duy nhất (100% tin cậy). Trong hệ thống tài chính/thanh toán chuyên nghiệp, luôn có **cơ chế đối soát bổ sung (Reconciliation / Fallback Polling Job)**: một Cron Job định kỳ mỗi 5–10 phút quét các đơn hàng đang treo ở trạng thái `PENDING` quá 15 phút và chủ động gọi API `Query Transaction Status` sang VNPay/MoMo để chốt trạng thái cuối cùng.',
    },
  ],
  deliverable: {
    title: 'Thiết kế luồng nhận IPN Webhook cho cổng thanh toán Ví Điện Tử',
    brief: `Viết sơ đồ luồng xử lý (dạng các bước rõ ràng + mã giả ngắn) cho endpoint \`POST /v1/webhooks/payment\` bảo đảm đủ 5 yêu cầu:
1) Đọc raw body & xác minh chữ ký HMAC-SHA256 + kiểm tra timestamp chống Replay Attack.
2) Kiểm tra trùng lặp (\`event_id\`) ở tầng Database/Queue.
3) Đối chiếu số tiền (\`amount\`) trong Webhook khớp với số tiền của đơn hàng trong DB.
4) Đẩy xử lý gửi email/tạo vận đơn sang hàng đợi nền và trả \`200 OK\` trong < 200 ms.
5) Phương án dự phòng nếu hệ thống mất kết nối Internet 30 phút.`,
    rubric: [
      '35% Xác minh đúng HMAC trên raw body, dùng `timingSafeEqual` và giới hạn cửa sổ thời gian timestamp',
      '35% Thiết kế đúng Idempotency (`UNIQUE event_id`) + đối chiếu lại `amount` và trạng thái đơn hàng',
      '30% Tách Queue trả `200 OK` nhanh và nêu được cơ chế Reconciliation Job dự phòng',
    ],
    sampleSolution: `1. **Nhận Request (Raw Buffer)**: Đọc nguyên raw body + headers \`X-Signature\`, \`X-Timestamp\`.
2. **Xác thực**: Kiểm tra \`|now - timestamp| <= 300s\`. Tính \`HMAC_SHA256(secret, timestamp + "." + rawBody)\` và so sánh bằng \`timingSafeEqual\`. Sai → trả \`401\`.
3. **Lưu & Chống trùng (Idempotency)**: Chạy \`INSERT INTO webhook_events(event_id, payload) VALUES (?, ?) ON CONFLICT (event_id) DO NOTHING\`. Nếu đã tồn tại → trả \`200 OK\` ngay (bỏ qua an toàn).
4. **Đẩy Queue & Phản hồi nhanh**: Đẩy \`event_id\` vào RabbitMQ/SQS → trả ngay \`200 OK\` (< 50 ms).
5. **Worker xử lý nền**: Trong DB Transaction, khóa dòng đơn hàng (\`SELECT ... FOR UPDATE\`), xác nhận \`order.status == PENDING\` và \`order.amount == payload.amount\`, cập nhật \`PAID\`, sau đó bắn sự kiện gửi email & tạo vận đơn.
6. **Dự phòng (Reconciliation)**: Cron Job mỗi 10 phút gọi API tra cứu giao dịch cho các đơn \`PENDING\` quá 15 phút để tự chữa lành nếu mất Webhook.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Một lập trình viên đã kiểm tra đúng chữ ký HMAC của cổng thanh toán, nhưng vẫn bị hacker mua chiếc iPhone 30 triệu với giá 10.000đ! Hãy chỉ ra lỗ hổng còn sót lại?',
      expectedPoints: 'Kẻ tấn công tạo một đơn hàng khác trị giá 10.000đ (hoặc chỉnh tham số lúc khởi tạo giao dịch) để cổng thanh toán ký hợp lệ cho số tiền 10.000đ, rồi ghép vào mã đơn iPhone nếu backend **quên đối chiếu `webhook.amount === order.totalAmount` và `currency === "VND"`**! Chữ ký chỉ chứng minh đối tác gửi thật, còn logic nghiệp vụ vẫn phải kiểm tra chéo số tiền và trạng thái đơn.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Khi Worker xử lý nền đọc từ Queue bị lỗi (ví dụ DB bảo trì hoặc lỗi bug code) sau 5 lần thử lại, các sự kiện Webhook đó sẽ đi đâu để không bị mất vĩnh viễn?',
      expectedPoints: 'Phải định tuyến chúng sang **Dead Letter Queue (DLQ)** và bắn cảnh báo ngay cho đội vận hành. Sau khi sửa bug hoặc DB hoạt động lại, kỹ sư chỉ cần chạy công cụ **Replay DLQ** đẩy ngược sự kiện về hàng đợi chính (nhờ có Idempotency nên replay hoàn toàn an toàn).',
    },
  ],
};
