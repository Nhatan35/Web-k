import type { Lesson } from '../../types';

export const m11_02_payment: Lesson = {
  slug: 'm11-02-payment',
  module: 11,
  order: 2,
  code: '11.2',
  title: 'Case Study: Hệ thống Thanh toán Online (VNPay / MoMo)',
  subtitle: 'Mổ xẻ trọn vẹn kiến trúc thanh toán an toàn tiền thật: luồng Redirect sang cổng thanh toán, IPN Webhook ký HMAC-SHA256, Idempotency Key, máy trạng thái PENDING → PAID và đối soát cuối ngày (Reconciliation).',
  minutes: 22,
  level: 'advanced',
  simulator: 'retry-idempotency',
  outcomes: [
    'Phân biệt rạch ròi **Return URL** (chỉ để hiển thị UI cho khách — KHÔNG tin tưởng để chốt đơn!) và **IPN Webhook Server-to-Server** (nguồn sự thật để đổi trạng thái `PAID`)',
    'Biết cách xác thực chữ ký **HMAC-SHA256** và chống tấn công phát lại (Replay Attack) / giả mạo Webhook thanh toán',
    'Thiết kế **State Machine** (`PENDING → PAID / FAILED / REFUNDED`) và **Idempotency** đảm bảo IPN gửi lặp 5 lần vẫn chỉ cộng tiền/chốt đơn đúng 1 lần',
    'Hiểu vai trò sống còn của **Double-Entry Ledger** (sổ cái ghi kép) và quy trình **Đối soát cuối ngày (Reconciliation)** phát hiện mọi sai lệch dù chỉ 1 đồng',
  ],
  nodes: [
    { id: 'user', kind: 'browser', label: 'Trình duyệt khách', sublabel: 'Bấm "Thanh toán VNPay"', x: 120, y: 230 },
    { id: 'shop', kind: 'server', label: 'Backend Shop.vn', sublabel: 'Order & IPN Endpoint', x: 430, y: 120 },
    { id: 'db', kind: 'db', label: 'Order & Ledger DB', sublabel: 'PENDING → PAID (ACID)', x: 840, y: 120 },
    { id: 'vnpay', kind: 'server', label: 'Cổng VNPay / MoMo', sublabel: 'Xử lý thẻ / QR & ký HMAC', x: 430, y: 345 },
    { id: 'recon', kind: 'queue', label: 'Batch Đối soát 0h', sublabel: 'So khớp SFTP / QueryDR', x: 840, y: 345 },
  ],
  edges: [
    { from: 'user', to: 'shop', label: '1. Tạo đơn & Return URL' },
    { from: 'user', to: 'vnpay', label: '2. Redirect quét QR / nhập OTP' },
    { from: 'vnpay', to: 'shop', label: '3. IPN Webhook + HMAC-SHA256' },
    { from: 'shop', to: 'db', label: 'Cập nhật ACID + Idempotent' },
    { from: 'vnpay', to: 'recon', label: 'File sao kê cuối ngày', dashed: true },
    { from: 'db', to: 'recon', label: 'So khớp từng giao dịch', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Tạo đơn trạng thái `PENDING` & ký URL Redirect sang VNPay/MoMo',
      shortTitle: 'Tạo đơn & Ký',
      phase: 'setup',
      body: 'Khách bấm thanh toán đơn 500.000đ. Backend `shop.vn` lưu đơn hàng với trạng thái **`PENDING`** (KHÔNG tin số tiền gửi từ Frontend — tự tính từ giá sản phẩm trong DB!), tạo đường link thanh toán có chữ ký `vnp_SecureHash = HMAC_SHA256(params, SECRET_KEY)` và chuyển hướng trình duyệt khách sang VNPay.',
      visibleNodes: ['user', 'shop', 'db', 'vnpay'],
      highlight: ['shop', 'db'],
      packets: [
        { from: 'user', to: 'shop', type: 'request', label: 'POST /checkout (cart_id=77)' },
        { from: 'shop', to: 'db', type: 'event', label: 'INSERT order #882: PENDING (500k)' },
        { from: 'shop', to: 'user', type: 'response', label: '302 Redirect → pay.vnpay.vn?...&Hash=...' },
      ],
      metrics: { 'Trạng thái đơn': 'PENDING', 'Nguồn tính tiền': '100% từ DB Backend' },
    },
    {
      title: 'Bước 2: Khách quét QR trên trang VNPay — và CẠM BẪY nếu tin vào Return URL!',
      shortTitle: 'Bẫy ReturnURL',
      phase: 'problem',
      body: 'Khách quét mã QR trên VNPay và bị trừ 500.000đ thành công. Đúng lúc VNPay chuẩn bị chuyển khách về `shop.vn/return?status=00`, khách **tắt vội trình duyệt** (hoặc hacker tự sửa URL thành `?status=00`!). Nếu Backend chốt đơn dựa trên `Return URL` thì: khách thật tắt tab bị **mất tiền không có đơn**, còn hacker sửa URL lại **mua hàng 0 đồng**!',
      visibleNodes: ['user', 'shop', 'vnpay'],
      highlight: ['user', 'vnpay'],
      packets: [
        { from: 'user', to: 'vnpay', type: 'request', label: 'Quét QR trả 500.000đ (Thành công!)' },
        { from: 'vnpay', to: 'user', type: 'lost', label: 'Return URL bị khách tắt tab giữa chừng!' },
      ],
      metrics: { 'Return URL chỉ dùng để': 'Hiển thị giao diện cho khách', 'Chốt đơn bằng Return URL?': 'TUYỆT ĐỐI KHÔNG!' },
    },
    {
      title: 'Bước 3: IPN Webhook (Server-to-Server) — Nguồn sự thật bất chấp khách tắt tab!',
      shortTitle: 'IPN Webhook',
      phase: 'solution',
      body: 'Độc lập hoàn toàn với trình duyệt khách, máy chủ VNPay gọi trực tiếp Server-to-Server (`GET/POST /api/vnpay-ipn`) sang `shop.vn` kèm chữ ký **HMAC-SHA256**. Backend kiểm tra đủ 4 bước: **(1) Xác minh chữ ký HMAC**, **(2) Tìm đơn tồn tại**, **(3) Khớp đúng số tiền 500.000đ**, **(4) Kiểm tra đơn đang là `PENDING`**!',
      visibleNodes: ['shop', 'db', 'vnpay'],
      highlight: ['vnpay', 'shop'],
      packets: [
        { from: 'vnpay', to: 'shop', type: 'request', label: 'IPN: order=882, amt=500k, HMAC=9a7f...' },
        { from: 'shop', to: 'db', type: 'event', label: 'Verify HMAC + Amount + Lock row' },
      ],
      metrics: { 'Xác thực nguồn': 'HMAC-SHA256 (Timing-safe)', 'Độc lập trình duyệt': 'Có (Server ↔ Server)' },
    },
    {
      title: 'Bước 4: Cập nhật `PENDING → PAID` nguyên tử & Idempotent khi IPN gửi lặp!',
      shortTitle: 'State & Idem',
      phase: 'solution',
      body: 'Nếu mạng lag làm VNPay không nhận được phản hồi `{"RspCode":"00"}`, VNPay sẽ **tự động retry gọi lại IPN 3–5 lần**. Nhờ kiểm tra chuyển trạng thái nguyên tử `UPDATE orders SET status=\'PAID\' WHERE id=882 AND status=\'PENDING\'` (kèm ghi `gateway_tx_id UNIQUE`), dù IPN bắn 5 lần thì đơn hàng chỉ chốt và xuất kho **ĐÚNG 1 LẦN**!',
      visibleNodes: ['shop', 'db', 'vnpay'],
      highlight: ['shop', 'db'],
      packets: [
        { from: 'shop', to: 'db', type: 'event', label: 'UPDATE status=PAID WHERE status=PENDING' },
        { from: 'shop', to: 'vnpay', type: 'response', label: '200 OK {"RspCode":"00","Message":"Confirm Success"}' },
        { from: 'vnpay', to: 'shop', type: 'event', label: 'Nếu Retry lần 2 → thấy đã PAID → trả OK, KHÔNG cộng lại!' },
      ],
      metrics: { 'State Machine': 'PENDING → PAID (1 chiều)', 'Xử lý trùng IPN': '100% Idempotent' },
    },
    {
      title: 'Bước 5: Đối soát cuối ngày (Reconciliation) & Chủ động truy vấn `QueryDR`',
      shortTitle: 'Đối soát 0h',
      phase: 'solution',
      body: 'Phòng trường hợp hiếm hoi server `shop.vn` bị sập đúng lúc VNPay gọi IPN: (1) Job chạy ngầm sau 5 phút chủ động gọi API **`QueryDR`** hỏi VNPay tình trạng các đơn `PENDING` quá hạn; (2) Lúc 0h mỗi đêm, hệ thống **Đối soát (Reconciliation)** tự động so sánh từng dòng file sao kê T+0 của VNPay với Ledger DB để phát hiện và hoàn tiền/cập nhật mọi sai lệch dù chỉ 1 đồng!',
      visibleNodes: ['shop', 'db', 'vnpay', 'recon'],
      highlight: ['recon', 'db'],
      packets: [
        { from: 'vnpay', to: 'recon', type: 'event', label: 'File đối soát T+0 (100.000 giao dịch)' },
        { from: 'db', to: 'recon', type: 'event', label: 'Ledger DB nội bộ' },
        { from: 'recon', to: 'shop', type: 'response', label: 'Khớp 100% (Hoặc báo động lệch ngay!)' },
      ],
      metrics: { 'Độ chính xác tiền': '100% không sai 1 đồng', 'Cơ chế dự phòng': 'QueryDR + Batch Đối soát' },
    },
    {
      title: 'Tóm tắt: Kiến trúc 3 tầng bảo vệ cho mọi hệ thống chạy tiền thật',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Một hệ thống thanh toán chuẩn ngân hàng luôn dựa trên 3 trụ cột bất biến: **(1) Tin IPN Webhook đã ký HMAC**, không tin Frontend/Return URL; **(2) Chuyển trạng thái nguyên tử & Idempotent**; **(3) Đối soát (Reconciliation) + Sổ cái ghi kép** để không bao giờ thất thoát tiền.',
      visibleNodes: ['user', 'shop', 'db', 'vnpay', 'recon'],
      highlight: ['shop', 'db', 'recon'],
      packets: [
        { from: 'vnpay', to: 'shop', type: 'response', label: 'HMAC + Idempotency + Reconciliation' },
      ],
      metrics: { 'Thử ngay': 'Retry & Idempotency Sim ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Trong kỹ thuật phần mềm, lỗi hiển thị sai nút bấm có thể sửa sau, nhưng lỗi mất tiền của khách hoặc giao hàng miễn phí cho kẻ gian có thể đánh sập cả doanh nghiệp. Hệ thống thanh toán được thiết kế với triết lý **Zero Trust với Client** và **Tài chính phải có kiểm chứng đối soát (Auditability)**.',
    beginnerAnalogy: {
      headline: 'Return URL vs IPN Webhook giống hệt "Lời khách tự kể" vs "Tin nhắn biến động số dư từ Ngân hàng"!',
      story:
        '- Bạn bán chiếc điện thoại 10 triệu. Khách quét mã chuyển khoản xong rồi giơ ảnh màn hình điện thoại của khách bảo *"Chuyển xong rồi nhé!"* — đó chính là **`Return URL`** (dễ bị photoshop sửa ảnh, hoặc khách vội đi không kịp đưa xem!).\n- Chủ tiệm thông minh **KHÔNG giao hàng chỉ vì ảnh khách giơ ra** — họ chờ đúng **tin nhắn "Ting ting +10.000.000đ" từ chính máy chủ Ngân hàng báo về máy mình** — đó chính là **`IPN Webhook có chữ ký HMAC`**!\n- Cuối ngày đóng cửa tiệm, chủ tiệm ngồi **đối chiếu cuốn sổ bán hàng với bản sao kê ngân hàng** để chắc chắn không thiếu 1 đồng nào — đó chính là **Đối soát (Reconciliation)**!',
      mapping: [
        { realLife: 'Khách tự quay lại báo "Tôi trả tiền rồi"', techConcept: 'Return URL (Browser Redirect)', meaning: 'Chỉ dùng để hiển thị trang Cảm ơn / Đang chờ xác nhận cho khách.' },
        { realLife: 'Tin nhắn "Ting ting" có dấu xác thực từ ngân hàng', techConcept: 'IPN Webhook + HMAC-SHA256', meaning: 'Kênh Server-to-Server đáng tin cậy để chốt đơn `PENDING → PAID`.' },
        { realLife: 'Đóng sổ kiểm kê tiền cuối ngày với sao kê ngân hàng', techConcept: 'Reconciliation (Đối soát T+0/T+1)', meaning: 'Tự động tìm các giao dịch lệch trạng thái giữa Shop và Cổng thanh toán.' },
        { realLife: 'Ghi chép thu-chi 2 cột Nợ / Có không bao giờ tẩy xóa', techConcept: 'Double-Entry Ledger (Sổ cái ghi kép)', meaning: 'Mọi biến động tiền đều bất biến (append-only) với tổng Nợ = tổng Có.' },
      ],
    },
    sections: [
      {
        heading: 'Checklist 5 bước bắt buộc bên trong Handler xử lý IPN Webhook',
        paragraphs: [
          'Bỏ sót dù chỉ 1 trong 5 bước dưới đây là bạn đang mở cửa cho lỗ hổng mất tiền thật (như trả 1.000đ mua iPhone 30 triệu!):',
        ],
        code: {
          language: 'javascript',
          caption: 'Handler xử lý IPN Webhook chuẩn Production (Node.js + SQL Transaction)',
          content: `import crypto from 'crypto';

async function handlePaymentIPN(req, res) {
  const { orderId, amount, gatewayTxId, status, signature } = req.body;

  // Bước 1: Kiểm tra chữ ký HMAC-SHA256 bằng timingSafeEqual (chống timing attack!)
  const expected = crypto.createHmac('sha256', process.env.VNPAY_SECRET)
    .update(\`\${orderId}|\${amount}|\${gatewayTxId}|\${status}\`).digest('hex');
  if (!crypto.timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex'))) {
    return res.status(200).json({ RspCode: '97', Message: 'Invalid signature' });
  }

  // Bước 2–5 trong 1 SQL Transaction ACID:
  await db.transaction(async (tx) => {
    const order = await tx.query('SELECT id, amount, status FROM orders WHERE id=$1 FOR UPDATE', [orderId]);
    if (!order) throw new Error('ORDER_NOT_FOUND');

    // Bước 3: Chống sửa giá! Số tiền cổng thu PHẢI khớp 100% số tiền đơn hàng
    if (Number(amount) !== Number(order.amount)) throw new Error('AMOUNT_MISMATCH');

    // Bước 4: Idempotency — Nếu đã PAID rồi thì KHÔNG xử lý lại, vẫn trả OK!
    if (order.status === 'PAID') return;

    // Bước 5: Chỉ chuyển từ PENDING → PAID và lưu gateway_tx_id (UNIQUE)
    if (order.status === 'PENDING' && status === 'SUCCESS') {
      await tx.query(
        'UPDATE orders SET status = $1, gateway_tx_id = $2, paid_at = NOW() WHERE id = $3',
        ['PAID', gatewayTxId, orderId]
      );
      await tx.query('INSERT INTO outbox_events (type, payload) VALUES ($1, $2)', ['ORDER_PAID', { orderId }]);
    }
  });

  return res.status(200).json({ RspCode: '00', Message: 'Confirm Success' });
}`,
        },
      },
      {
        heading: 'Bảng chuyển đổi trạng thái hợp lệ (Payment State Machine)',
        paragraphs: [
          'Mọi thanh toán đều phải tuân thủ đồ thị trạng thái 1 chiều rõ ràng — tuyệt đối không cho phép chuyển lùi bất hợp lệ (ví dụ từ `REFUNDED` quay ngược về `PENDING`!):',
        ],
        table: {
          headers: ['Trạng thái hiện tại', 'Trạng thái kế tiếp hợp lệ', 'Ghi chú nghiệp vụ'],
          rows: [
            ['`CREATED` / `PENDING`', '`PAID`, `FAILED`, `EXPIRED`', 'Nếu quá 15 phút không có IPN và `QueryDR` báo chưa thanh toán → chuyển `EXPIRED` và nhả tồn kho!'],
            ['`PAID`', '`REFUNDING` → `REFUNDED`', 'Không bao giờ chuyển ngược về `PENDING` hay `FAILED`!'],
            ['`FAILED` / `EXPIRED`', '*(Trạng thái cuối — Terminal)*', 'Khách muốn mua lại phải tạo lượt thanh toán (`payment_attempt`) mới; nếu IPN trễ bất ngờ báo `PAID` cho đơn `EXPIRED` → cảnh báo tự động hoàn tiền!'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Khách bấm thanh toán ở giây 14:59 → Đơn vừa hết hạn `EXPIRED` thì IPN báo `PAID` về sau 2 giây!',
        scenario: 'Cron job thấy đơn quá 15 phút nên chuyển sang `EXPIRED` và nhả món hàng cuối cùng cho người khác mua. Đúng lúc đó IPN từ ngân hàng bay tới báo khách đã bị trừ tiền thành công!',
        impact: 'Khách bị trừ tiền thật nhưng đơn lại ghi `EXPIRED` (không có hàng giao)!',
        mitigation: 'Đặt thời gian `EXPIRED` của nội bộ **dài hơn** thời hạn hết hạn của link VNPay/MoMo (ví dụ link thanh toán hết hạn sau 15 phút, nội bộ đợi tới phút 18 và gọi `QueryDR` xác nhận trước khi hủy). Nếu vẫn dính trường hợp trễ, hệ thống ghi nhận trạng thái `PAID_AFTER_EXPIRE` để tự động hoàn tiền (Auto-Refund) hoặc báo CSKH xử lý ngay!',
      },
      {
        title: 'Trừ tiền bằng số thực dấu phẩy động (`FLOAT` / `DOUBLE`) gây sai lệch 0.01đ!',
        scenario: 'Lưu số tiền trong DB hoặc tính tổng bằng kiểu `FLOAT` trong JavaScript (`0.1 + 0.2 === 0.30000000000000004`).',
        impact: 'Cộng dồn hàng triệu giao dịch gây lệch sổ cái đối soát, kiểm toán không khớp!',
        mitigation: 'Luôn lưu tiền bằng **số nguyên nhỏ nhất (`BIGINT`)** (đồng VND, hoặc cents với USD) hoặc kiểu `DECIMAL(19, 4)` cố định trong Database — TUYỆT ĐỐI KHÔNG DÙNG `FLOAT` cho tiền!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách hiển thị kết quả trên trang `Return URL` sau khi khách quay lại từ VNPay',
        junior: 'Tin vào tham số `?vnp_ResponseCode=00` trên URL rồi chạy thẳng lệnh `UPDATE orders SET status="PAID"` ngay trong controller của Return URL!',
        senior: 'Controller của `Return URL` chỉ xác minh chữ ký để hiện trạng thái tạm (*"Đang xác nhận giao dịch..."*) và poll API trạng thái đơn từ DB (nơi chỉ **IPN Webhook** hoặc **`QueryDR`** mới có quyền đổi sang `PAID`)!',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần dùng HTTPS là IPN Webhook chắc chắn đến từ VNPay/MoMo, không cần kiểm tra chữ ký HMAC.',
        truth: 'Sai hoàn toàn! URL `https://shop.vn/api/vnpay-ipn` là một địa chỉ công khai trên Internet — bất kỳ hacker nào cũng có thể mở `curl` gửi một HTTPS POST giả mạo `{"orderId": 882, "status": "SUCCESS"}` tới đó! Chỉ có **chữ ký HMAC-SHA256** (tính bằng khóa bí mật chỉ Shop và VNPay biết) cộng thêm IP allow-list mới chứng minh được gói tin thực sự xuất phát từ cổng thanh toán.',
      },
    ],
    references: [
      { label: 'VNPay Technical Documentation — Tích hợp Cổng thanh toán & IPN URL', url: 'https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html' },
      { label: 'Stripe Engineering — Designing Payment Systems & Webhooks', url: 'https://stripe.com/docs/webhooks/best-practices' },
    ],
  },
  realWorld: [
    {
      app: 'VNPay / MoMo / ShopeePay tại Việt Nam',
      tag: 'IPN + QueryDR + Đối soát',
      title: 'Quy trình bắt buộc khi doanh nghiệp Việt Nam Go-Live tích hợp VNPay',
      story:
        'Trước khi VNPay mở cổng Production cho bất kỳ doanh nghiệp nào tại Việt Nam, đội ngũ kiểm thử của VNPay chạy bộ kịch bản kiểm duyệt (SIT/UAT) cực kỳ gắt gao trên endpoint **IPN URL**: họ cố tình gửi sai chữ ký `SecureHash` (phải trả mã `97`), cố tình gửi sai số tiền (phải trả mã `04`), cố tình gửi lặp cùng 1 giao dịch 2 lần (phải trả mã `02` và không cộng tiền lần 2!). Nếu vượt qua đủ bộ test đó mới được cấp khóa chạy tiền thật.',
      takeaway: 'Luôn kiểm thử đủ 4 kịch bản tiêu cực trên IPN: Sai chữ ký, Không thấy đơn, Sai số tiền và Gửi lặp giao dịch.',
    },
  ],
  lab: {
    summary: 'Tự tay viết và kiểm thử quy trình ký + xác minh **HMAC-SHA256 (timing-safe)** cho 1 gói tin IPN Webhook thanh toán trong Node.js, sau đó thử kịch bản retry trên **Retry & Idempotency Simulator** (Tab ④).',
    tools: ['Node.js', 'Retry & Idempotency Simulator'],
    steps: [
      {
        title: 'Thực hành ký và phát hiện gói IPN bị hacker sửa số tiền bằng HMAC-SHA256',
        instruction: 'Chạy đoạn script sau để thấy chỉ cần hacker sửa 1 chữ số trong số tiền, chữ ký HMAC lập tức không khớp.',
        command: 'node -e "const c=require(\'crypto\'),secret=\'vnpay_secret_key\';const sign=p=>c.createHmac(\'sha256\',secret).update(p).digest(\'hex\');const realSig=sign(\'ord882|500000|SUCCESS\');const check=(p,s)=>c.timingSafeEqual(Buffer.from(sign(p),\'hex\'),Buffer.from(s,\'hex\'));console.log(\'Goi that (500k):\',check(\'ord882|500000|SUCCESS\',realSig));console.log(\'Hacker sua (1k):\',check(\'ord882|1000|SUCCESS\',realSig));"',
        expectedOutput: 'Goi that (500k): true | Hacker sua (1k): false',
      },
      {
        title: 'Thử nghiệm Idempotency trên Tab ④',
        instruction: 'Mở Tab ④ (Retry & Idempotency Simulator) để mô phỏng cổng thanh toán gửi lặp thông báo thành công khi mạng chập chờn và xem khóa chống lặp bảo vệ sổ cái ra sao.',
      },
    ],
    reflectionQuestions: [
      'Tại sao phải so sánh chữ ký HMAC bằng `crypto.timingSafeEqual()` thay vì toán tử `===` thông thường?',
      'Nếu xử lý IPN cần gửi email hóa đơn cho khách (mất 2 giây), bạn có nên gọi hàm gửi email trực tiếp bên trong request IPN trước khi trả `200 OK` cho VNPay không?',
    ],
  },
  quiz: [
    {
      id: 'm11-02-q1',
      kind: 'single',
      prompt: 'Giữa **Return URL** (trình duyệt khách được chuyển về) và **IPN Webhook** (server cổng thanh toán gọi sang server shop), đâu là kênh đáng tin cậy để cập nhật trạng thái đơn hàng sang `PAID`?',
      options: [
        'Return URL vì nhanh hơn',
        'IPN Webhook (Server-to-Server đã xác minh chữ ký HMAC) kết hợp với API QueryDR',
        'Cả hai đều không cần xác minh chữ ký',
        'Lưu trạng thái PAID trong `localStorage` của trình duyệt khách',
      ],
      correctIndex: 1,
      explanation: 'Return URL đi qua trình duyệt khách nên có thể bị khách tắt tab giữa chừng hoặc bị sửa tham số; IPN Webhook chạy Server-to-Server mới là nguồn sự thật.',
    },
    {
      id: 'm11-02-q2',
      kind: 'incident',
      context: 'Một website bán điện thoại kiểm tra đúng chữ ký HMAC trong IPN và thấy `status === "SUCCESS"`, nhưng quên bước kiểm tra số tiền `amount` trả về có khớp với `order.amount` hay không. Một kẻ gian đã tạo đơn iPhone 30 triệu nhưng tìm cách thanh toán thành công giao dịch 10.000đ rồi gắn mã đơn đó — hệ thống vẫn duyệt giao iPhone!',
      prompt: 'Bài học cốt lõi cần bổ sung ngay vào IPN Handler là gì?',
      options: [
        'Đổi thuật toán băm sang MD5',
        'Luôn đối chiếu chặt `amount` (và đơn vị tiền tệ `currency`) từ IPN phải khớp 100% với `order.amount` đang lưu trong Database trước khi chuyển sang `PAID`',
        'Không cho khách dùng mã giảm giá',
        'Chỉ nhận thanh toán vào ban ngày',
      ],
      correctIndex: 1,
      explanation: 'Xác minh đủ 4 điều kiện trong IPN là bắt buộc: (1) Chữ ký HMAC hợp lệ, (2) Đơn hàng tồn tại, (3) Khớp 100% số tiền & tiền tệ, (4) Trạng thái đơn đang là `PENDING`.',
    },
    {
      id: 'm11-02-q3',
      kind: 'single',
      prompt: 'Tại sao IPN Handler của bạn PHẢI thiết kế có tính **Idempotent** (lũy đẳng)?',
      options: [
        'Vì cổng thanh toán (VNPay/MoMo/Stripe) sẽ tự động gửi lại (retry) cùng một gói tin IPN nhiều lần nếu lần trước bị chậm mạng hoặc không nhận được mã `200 OK` kịp thời',
        'Để khách hàng có thể bị trừ tiền nhiều lần hơn',
        'Vì giao thức HTTPS luôn gửi mọi gói tin 2 lần',
        'Để giảm kích thước file ảnh QR',
      ],
      correctIndex: 0,
      explanation: 'Các cổng thanh toán đảm bảo cơ chế "At-least-once delivery" cho Webhook — nghĩa là chắc chắn sẽ có lúc IPN gửi lặp, nên Backend phải xử lý sao cho lặp 10 lần vẫn chỉ chốt đơn đúng 1 lần.',
    },
    {
      id: 'm11-02-q4',
      kind: 'single',
      prompt: 'Kiểu dữ liệu nào là chuẩn mực để lưu trữ số tiền trong cơ sở dữ liệu tài chính/thanh toán?',
      options: [
        'FLOAT hoặc DOUBLE',
        'BIGINT (lưu theo đơn vị nhỏ nhất như VND hoặc cents) hoặc DECIMAL(19,4)',
        'VARCHAR tự do kèm chữ "đồng"',
        'BOOLEAN',
      ],
      correctIndex: 1,
      explanation: 'Kiểu dấu phẩy động (`FLOAT`/`DOUBLE`) gây sai số làm tròn nhị phân (`0.1 + 0.2 !== 0.3`), cực kỳ nguy hiểm trong kế toán và đối soát.',
    },
    {
      id: 'm11-02-q5',
      kind: 'single',
      prompt: 'Mục đích chính của quy trình **Đối soát cuối ngày (Reconciliation)** trong hệ thống thanh toán là gì?',
      options: [
        'Xóa bớt lịch sử đơn hàng cũ cho nhẹ ổ đĩa',
        'So sánh độc lập toàn bộ bản ghi giao dịch giữa sổ cái nội bộ (Ledger DB) và sao kê của cổng thanh toán/ngân hàng để phát hiện và xử lý mọi giao dịch bị lệch, thiếu hoặc trùng',
        'Đổi mật khẩu Database hàng đêm',
        'Tăng tốc độ nén Brotli cho trang thanh toán',
      ],
      correctIndex: 1,
      explanation: 'Mạng và hệ thống phân tán luôn có rủi ro mất tín hiệu biên; Đối soát là chốt chặn cuối cùng đảm bảo số tiền thật trong ngân hàng luôn khớp 100% với sổ sách.',
    },
  ],
  interview: [
    {
      question: 'Nếu trong lúc xử lý IPN Webhook, bạn vừa muốn cập nhật đơn thành `PAID` trong Postgres vừa muốn gửi sự kiện sang Kafka để kho đóng gói và gửi email cho khách — làm sao tránh trường hợp DB đã commit `PAID` nhưng Kafka bị lỗi làm mất sự kiện đóng gói (Dual-Write Problem)?',
      answer:
        'Sử dụng **Transactional Outbox Pattern**: trong CÙNG một SQL Transaction cập nhật `orders.status = \'PAID\'`, bạn chèn thêm 1 dòng sự kiện `ORDER_PAID` vào bảng `outbox_events` trong chính Database đó. Vì chung 1 ACID transaction, cả hai cùng thành công hoặc cùng rollback. Sau đó một worker nền (hoặc Debezium CDC) đọc bảng `outbox_events` đẩy sang Kafka với cơ chế retry đảm bảo gửi đi ít nhất 1 lần!',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc & máy trạng thái thanh toán cho 1 sàn bán vé sự kiện (20.000 vé)',
    brief: `Bạn xây dựng luồng mua vé ca nhạc thanh toán qua cổng QR (VNPay/MoMo), giữ ghế tối đa 10 phút trong lúc chờ khách quét mã.
Hãy trình bày:
1) Sơ đồ các trạng thái đơn hàng (\`RESERVED → PAID / EXPIRED / PAID_AFTER_EXPIRE → REFUNDED\`).
2) Luồng xử lý IPN Webhook (4 bước kiểm tra + xử lý cạnh tranh khóa hàng \`SELECT ... FOR UPDATE\`).
3) Cách xử lý tình huống biên: khách quét mã ở phút 09:59, ghế vừa bị nhả lúc 10:00 thì IPN báo trừ tiền thành công lúc 10:01!`,
    rubric: [
      '30% Máy trạng thái đầy đủ, chỉ đi 1 chiều hợp lệ, không mất trạng thái biên',
      '35% IPN Handler đủ 4 lớp kiểm tra (HMAC timing-safe, tồn tại đơn, khớp tiền, Idempotency) + tách việc gửi email vé ra Queue/Outbox để trả 200 OK cho cổng thanh toán nhanh < 500ms',
      '35% Giải quyết thuyết phục bài toán biên phút 09:59 (đặt hạn QR cổng 8 phút < hạn giữ ghế nội bộ 10 phút + QueryDR trước khi nhả + quy trình Auto-Refund nếu vẫn lệch)',
    ],
    sampleSolution: `- **1) State Machine:** \`RESERVED\` (khóa ghế 10 phút) → \`PAID\` (IPN xác nhận) | \`EXPIRED\` (hết giờ, nhả ghế) | \`PAID_AFTER_EXPIRE\` (IPN về muộn sau khi đã nhả ghế) → \`REFUNDED\`.\n- **2) IPN Handler (< 300ms):** Verify \`HMAC-SHA256\` bằng \`timingSafeEqual\` → mở DB transaction \`SELECT ... FOR UPDATE\` → kiểm tra \`amount\` khớp 100% → nếu đã \`PAID\` trả ngay \`RspCode: 00\` (Idempotent) → nếu \`RESERVED\` đổi thành \`PAID\`, ghi bảng \`outbox_events\` để worker tạo PDF vé & gửi email bất đồng bộ.\n- **3) Xử lý biên phút 09:59:** Thiết lập thời hạn mã QR trên cổng là **8 phút**, trong khi nội bộ giữ ghế tới **11 phút** và gọi \`QueryDR\` kiểm tra lần cuối trước khi hủy! Nếu vẫn nhận IPN trễ sau khi ghế đã bán cho người khác → chuyển đơn sang \`PAID_AFTER_EXPIRE\` và tự động kích hoạt API hoàn tiền (Refund) + gửi thông báo xin lỗi cho khách.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Tại sao bí mật dùng để ký HMAC (`VNPAY_SECRET`) TUYỆT ĐỐI không được nhúng vào mã nguồn Frontend React hay App Mobile?',
      expectedPoints: 'Bất cứ thứ gì nằm trong Frontend/Mobile đều có thể bị dịch ngược (inspect/decompile) trong 30 giây! Nếu lộ `SECRET_KEY`, hacker có thể tự ký các gói tin thanh toán và IPN giả mạo hợp lệ 100% để mua sạch hàng hóa với giá 0 đồng. Mọi thao tác ký và xác minh HMAC bắt buộc nằm 100% trên Backend Server.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Chuyện gì xảy ra nếu endpoint `/api/vnpay-ipn` của bạn xử lý quá chậm (ví dụ mất 15 giây vì vừa ghi DB vừa tự tạo file PDF hóa đơn và gọi SMTP gửi mail)?',
      expectedPoints: 'Cổng thanh toán thường đặt timeout rất ngắn (3–5 giây) cho IPN! Khi quá timeout, cổng tưởng thất bại nên tự **retry liên tục** gây bão request lặp, thậm chí đưa merchant vào danh sách đen tạm ngừng IPN. Giải pháp: trong IPN chỉ làm đúng **1 việc tối thiểu là verify + ghi DB + đẩy Outbox/Queue** rồi trả `200 OK` trong **< 200ms**, mọi việc nặng (tạo PDF, gửi email, cộng điểm) chạy bất đồng bộ ở Worker!',
    },
  ],
};
