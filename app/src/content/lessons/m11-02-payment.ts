import type { Lesson } from '../../types';

export const m11_02_payment: Lesson = {
  slug: 'm11-02-payment',
  module: 11,
  order: 2,
  code: '11.2',
  title: 'Case Study: Hệ thống Thanh toán Online (VNPay / MoMo / Stripe)',
  subtitle:
    'Mổ xẻ trọn vẹn kiến trúc thanh toán chạy tiền thật từ số 0: luồng Redirect sang cổng thanh toán, IPN Webhook ký HMAC-SHA256, máy trạng thái PENDING → PAID, Idempotency Key, Sổ cái ghi kép (Double-Entry Ledger), Transactional Outbox và Đối soát cuối ngày (Reconciliation).',
  minutes: 28,
  level: 'advanced',
  simulator: 'retry-idempotency',
  practicalGoal: {
    goal: 'Tự thiết kế, cài đặt và review trọn vẹn một luồng thanh toán online qua cổng VNPay / MoMo / Stripe an toàn tiền thật — không bị hacker sửa giá mua hàng 0 đồng, không trừ tiền đúp khi mạng chập chờn và không bao giờ lệch 1 đồng khi kế toán đối soát cuối ngày.',
    applications: [
      {
        situation: 'Tích hợp cổng thanh toán VNPay / MoMo / ZaloPay cho website bán hàng hoặc SaaS tại Việt Nam',
        howYouUseIt:
          'Tách rạch ròi `Return URL` (chỉ hiển thị UI) khỏi `IPN Webhook` (chốt đơn `PAID`), xác minh đủ 4 lớp HMAC + tồn tại đơn + khớp số tiền + trạng thái `PENDING` để vượt qua vòng test SIT/UAT khắt khe của cổng thanh toán ngay lần đầu.',
      },
      {
        situation: 'Xử lý sự cố "Khách đã bị trừ tiền trên app ngân hàng nhưng đơn hàng trên shop vẫn báo Chưa thanh toán"',
        howYouUseIt:
          'Tra cứu nhanh log IPN theo `order_id` và `gateway_tx_id`, kiểm tra job nền `QueryDR` truy vấn lại trạng thái từ cổng và chạy đối chiếu với file sao kê T+0 để khôi phục đơn hoặc hoàn tiền tự động mà không phải sửa tay trong Database.',
      },
      {
        situation: 'Thiết kế hệ thống ví điện tử nội bộ, điểm thưởng hoặc hoàn tiền (Refund) cho sàn thương mại điện tử',
        howYouUseIt:
          'Thay cột `balance` cập nhật đè nguy hiểm bằng bảng **Double-Entry Ledger** (Sổ cái ghi kép append-only) dùng kiểu `BIGINT` VND để mọi biến động tiền đều có vết kiểm toán bất biến và tổng Nợ luôn bằng tổng Có.',
      },
    ],
    usedBy: ['Backend Developer', 'Payment / FinTech Engineer', 'QA / Security Tester', 'Tech Lead / Solution Architect'],
  },
  outcomes: [
    'Phân biệt rạch ròi **Return URL** (trình duyệt khách — KHÔNG bao giờ tin để chốt đơn) và **IPN Webhook Server-to-Server** (nguồn sự thật đã ký **HMAC-SHA256**)',
    'Cài đặt đủ **5 bước bảo vệ trong IPN Handler** (so sánh chữ ký timing-safe, khóa hàng `FOR UPDATE`, khớp 100% số tiền, **Idempotency** chống retry lặp và **Transactional Outbox**)',
    'Thiết kế **Payment State Machine** một chiều kết hợp **Double-Entry Ledger** (sổ cái ghi kép lưu bằng `BIGINT` / `DECIMAL`, tuyệt đối không dùng `FLOAT`)',
    'Vận hành lớp dự phòng **QueryDR chủ động** và quy trình **Đối soát cuối ngày (Reconciliation)** phát hiện mọi sai lệch dù chỉ 1 đồng',
  ],
  nodes: [
    { id: 'user', kind: 'browser', label: 'Trình duyệt khách', sublabel: 'Bấm "Thanh toán VNPay"', x: 120, y: 235 },
    { id: 'shop', kind: 'server', label: 'Backend Shop.vn', sublabel: 'Order & IPN Endpoint', x: 400, y: 115 },
    { id: 'db', kind: 'db', label: 'Order & Ledger DB', sublabel: 'ACID + Sổ cái ghi kép', x: 645, y: 115 },
    { id: 'worker', kind: 'queue', label: 'Outbox & Worker', sublabel: 'Gửi mail & xuất kho', x: 860, y: 115 },
    { id: 'vnpay', kind: 'server', label: 'Cổng VNPay / MoMo', sublabel: 'Xử lý QR/Thẻ & ký HMAC', x: 400, y: 355 },
    { id: 'recon', kind: 'server', label: 'Batch Đối soát 0h', sublabel: 'QueryDR + Sao kê T+0', x: 750, y: 355 },
  ],
  edges: [
    { from: 'user', to: 'shop', label: '1. Tạo đơn & Return URL' },
    { from: 'user', to: 'vnpay', label: '2. Redirect quét QR / OTP' },
    { from: 'vnpay', to: 'shop', label: '3. IPN Webhook + HMAC' },
    { from: 'shop', to: 'db', label: 'ACID + Ledger + Outbox' },
    { from: 'db', to: 'worker', label: 'Đọc sự kiện ORDER_PAID', dashed: true },
    { from: 'vnpay', to: 'recon', label: 'Sao kê cuối ngày', dashed: true },
    { from: 'db', to: 'recon', label: 'So khớp từng giao dịch', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Nguyên tắc số 0 — Không bao giờ tin số tiền hay trạng thái từ trình duyệt!',
      shortTitle: 'Lỗi sửa giá',
      phase: 'problem',
      body: 'Khách bấm mua chiếc điện thoại 10.000.000đ trên `shop.vn`. Nếu Frontend gửi kèm `{ itemId: 9, price: 10000000 }` và Backend tin ngay con số `price` đó, kẻ gian chỉ cần mở Chrome DevTools sửa request thành `price: 1000` là mua được điện thoại 10 triệu với giá 1.000đ! Mọi hệ thống tiền thật bắt đầu bằng triết lý **Zero Trust với Client**.',
      callouts: [
        {
          kind: 'myth',
          title: 'Sai lầm kinh điển của người mới',
          text: 'Nghĩ rằng "App Mobile hay giao diện React đã ẩn trường giá tiền nên khách không sửa được". Bất kỳ request HTTP nào đi từ máy người dùng đều có thể bị chặn và sửa tùy ý trong 5 giây bằng DevTools hoặc `curl.exe`!',
        },
      ],
      visibleNodes: ['user', 'shop', 'db'],
      highlight: ['user', 'shop'],
      packets: [
        { from: 'user', to: 'shop', type: 'error', label: 'Giả mạo POST /pay { price: 1000 }!' },
        { from: 'shop', to: 'db', type: 'request', label: 'Backend tự tra giá gốc trong DB: 10.000.000đ' },
      ],
      metrics: { 'Tin giá từ Client?': 'TUYỆT ĐỐI KHÔNG', 'Nguồn sự thật giá': '100% Database Backend' },
    },
    {
      title: 'Bước 2: Tạo đơn `PENDING` trong DB & ký URL chuyển hướng sang VNPay / MoMo',
      shortTitle: 'Tạo đơn & Ký',
      phase: 'setup',
      body: 'Frontend chỉ gửi danh sách mã sản phẩm và số lượng `{ cartId: 77 }`. Backend tự tính tổng 500.000đ từ bảng giá gốc trong DB, chèn đơn `#882` với trạng thái **`PENDING`** (chưa thanh toán), tạo `Idempotency-Key` chống bấm nút đúp, rồi ký toàn bộ tham số bằng khóa bí mật `HMAC_SHA256(params, SECRET_KEY)` và trả link chuyển hướng sang cổng VNPay.',
      visibleNodes: ['user', 'shop', 'db', 'vnpay'],
      highlight: ['shop', 'db'],
      packets: [
        { from: 'user', to: 'shop', type: 'request', label: 'POST /checkout (cart_id=77, Idempotency-Key)' },
        { from: 'shop', to: 'db', type: 'event', label: 'INSERT order #882: PENDING (500.000đ)' },
        { from: 'shop', to: 'user', type: 'response', label: '302 Redirect → pay.vnpay.vn?...&Hash=9a7f' },
      ],
      metrics: { 'Trạng thái đơn': 'PENDING', 'Chữ ký Redirect': 'HMAC-SHA256 tại Server' },
    },
    {
      title: 'Bước 3: Khách quét QR trên VNPay — và CẠM BẪY chết người nếu tin vào Return URL!',
      shortTitle: 'Bẫy ReturnURL',
      phase: 'problem',
      body: 'Trình duyệt khách mở trang VNPay, quét mã QR và bị trừ 500.000đ thành công. Đúng lúc VNPay chuẩn bị chuyển trình duyệt khách quay về `shop.vn/return?status=00`, khách **tắt vội tab Safari** hoặc mất sóng 4G! Ngược lại, kẻ gian cũng có thể tự gõ thẳng URL `shop.vn/return?status=00&order=882`! Nếu chốt đơn ở Return URL, khách thật bị **mất tiền mất đơn**, còn hacker **lấy hàng miễn phí**.',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc vàng: Return URL chỉ để hiển thị giao diện',
          text: 'Trang Return URL chỉ nên hiện trạng thái tạm (*"Đang xác nhận giao dịch..."*) rồi gọi API đọc trạng thái thật từ Database. Tuyệt đối KHÔNG chạy lệnh `UPDATE status = PAID` trong controller của Return URL!',
        },
      ],
      visibleNodes: ['user', 'shop', 'vnpay'],
      highlight: ['user', 'vnpay'],
      packets: [
        { from: 'user', to: 'vnpay', type: 'request', label: 'Quét QR trả 500.000đ (Thành công!)' },
        { from: 'vnpay', to: 'user', type: 'lost', label: 'Return URL mất vì khách đóng tab giữa chừng!' },
      ],
      metrics: { 'Return URL chạy qua': 'Trình duyệt khách (không tin cậy)', 'Chốt đơn tại đây?': 'CẤM TUYỆT ĐỐI' },
    },
    {
      title: 'Bước 4: IPN Webhook (Server-to-Server) — "Tin nhắn ting ting" từ máy chủ cổng!',
      shortTitle: 'IPN Webhook',
      phase: 'solution',
      body: 'Hoàn toàn độc lập với việc trình duyệt khách còn mở hay đã tắt, máy chủ VNPay/MoMo gọi trực tiếp một HTTP request Server-to-Server tới endpoint `/api/vnpay-ipn` của `shop.vn`. Gói tin này mang đầy đủ `orderId=882`, `amount=500000`, `gatewayTxId=TX9921`, `status=00` kèm chữ ký `vnp_SecureHash` tính từ khóa bí mật chung.',
      visibleNodes: ['shop', 'vnpay'],
      highlight: ['vnpay', 'shop'],
      packets: [
        { from: 'vnpay', to: 'shop', type: 'request', label: 'IPN S2S: order=882, amt=500k, HMAC=9a7f...' },
      ],
      metrics: { 'Đường truyền': 'Server VNPay → Server Shop', 'Phụ thuộc trình duyệt?': 'KHÔNG' },
    },
    {
      title: 'Bước 5: Kiểm duyệt 4 lớp bên trong IPN Handler trước khi tin một xu nào!',
      shortTitle: 'Verify 4 lớp',
      phase: 'solution',
      body: 'Vì URL `/api/vnpay-ipn` nằm công khai trên Internet, bất kỳ ai cũng có thể gửi POST giả tới đó! Backend phải kiểm duyệt đủ 4 lớp liên tiếp: **(1) Tính lại HMAC-SHA256 và so khớp bằng `timingSafeEqual`** (chống giả mạo & timing attack); **(2) Tìm đơn `#882` tồn tại** kèm khóa hàng `SELECT ... FOR UPDATE`; **(3) Khớp 100% số tiền 500.000đ & tiền tệ VND**; **(4) Kiểm tra trạng thái hiện tại là `PENDING`**.',
      callouts: [
        {
          kind: 'good',
          title: 'Tại sao phải kiểm tra cả số tiền `amount` dù chữ ký HMAC đã đúng?',
          text: 'Ngăn chặn lỗi nghiệp vụ cực hiểm: kẻ gian tạo đơn 30 triệu nhưng bằng cách nào đó tạo giao dịch hợp lệ 10.000đ rồi gắn mã đơn 30 triệu. Đối chiếu `amount` từ IPN với `order.amount` trong DB bịt kín hoàn toàn lỗ hổng này!',
        },
      ],
      visibleNodes: ['shop', 'db', 'vnpay'],
      highlight: ['shop', 'db'],
      packets: [
        { from: 'vnpay', to: 'shop', type: 'request', label: 'Verify HMAC timingSafeEqual()' },
        { from: 'shop', to: 'db', type: 'request', label: 'SELECT * FROM orders WHERE id=882 FOR UPDATE' },
        { from: 'db', to: 'shop', type: 'response', label: 'Khớp: amount=500.000đ, status=PENDING' },
      ],
      metrics: { 'So sánh chữ ký': 'crypto.timingSafeEqual', 'Khóa chống đua': 'Row Lock FOR UPDATE' },
    },
    {
      title: 'Bước 6: Chuyển trạng thái nguyên tử & Idempotency khi cổng gửi lặp IPN 5 lần!',
      shortTitle: 'Idempotency',
      phase: 'solution',
      body: 'Nếu mạng chập chờn khiến VNPay không nhận kịp phản hồi `200 OK`, cổng thanh toán sẽ tự động **retry gửi lại đúng gói IPN đó 3–5 lần** (cơ chế At-least-once delivery). Nhờ kiểm tra điều kiện nguyên tử `WHERE status = PENDING` kết hợp cột `gateway_tx_id UNIQUE`, lần đầu đơn đổi sang `PAID`; các lần retry sau thấy đơn đã `PAID` sẽ **KHÔNG cộng tiền/xuất kho lần 2** mà vẫn trả `200 OK` để cổng ngừng gọi!',
      callouts: [
        {
          kind: 'changed',
          title: 'Phản hồi nhanh < 300ms để tránh bão Retry',
          text: 'Cổng thanh toán thường đặt timeout IPN chỉ 3–5 giây. Tuyệt đối KHÔNG gửi email, tạo hóa đơn PDF hay gọi API kho hàng đồng bộ bên trong IPN Handler!',
        },
      ],
      visibleNodes: ['shop', 'db', 'vnpay'],
      highlight: ['shop', 'db'],
      packets: [
        { from: 'shop', to: 'db', type: 'event', label: 'UPDATE status=PAID, gateway_tx_id=TX9921' },
        { from: 'shop', to: 'vnpay', type: 'response', label: '200 OK {"RspCode":"00"} (< 150ms)' },
        { from: 'vnpay', to: 'shop', type: 'event', label: 'Retry lần 2 → thấy đã PAID → trả OK, không cộng đúp!' },
      ],
      metrics: { 'State Machine': 'PENDING → PAID (1 chiều)', 'Lặp IPN 10 lần': 'Chỉ chốt ĐÚNG 1 lần' },
    },
    {
      title: 'Bước 7: Sổ cái ghi kép (Double-Entry Ledger) & Transactional Outbox trong cùng 1 ACID!',
      shortTitle: 'Sổ cái kép',
      phase: 'solution',
      body: 'Trong **CÙNG 1 SQL Transaction** cập nhật đơn thành `PAID`, Backend ghi thêm 2 dòng bất biến vào **Double-Entry Ledger** (Nợ tài khoản Cổng VNPay +500.000đ, Có tài khoản Doanh thu Shop -500.000đ → tổng cân bằng = 0) VÀ chèn 1 sự kiện `ORDER_PAID` vào bảng `outbox_events`. Sau đó Worker nền đọc Outbox đẩy sang Queue để gửi email hóa đơn và báo kho đóng gói — giải quyết triệt để bài toán Dual-Write!',
      visibleNodes: ['shop', 'db', 'worker'],
      highlight: ['db', 'worker'],
      packets: [
        { from: 'shop', to: 'db', type: 'event', label: 'COMMIT: Order PAID + 2 dòng Ledger + Outbox' },
        { from: 'db', to: 'worker', type: 'event', label: 'Worker đọc Outbox → gửi mail & xuất kho' },
      ],
      metrics: { 'Tổng Nợ + Có': 'Luôn bằng 0 (bất biến)', 'Độ tin cậy gửi sự kiện': 'Transactional Outbox' },
    },
    {
      title: 'Bước 8: Lưới an toàn kép — Job `QueryDR` sau 5 phút & Đối soát cuối ngày lúc 0h!',
      shortTitle: 'QueryDR & 0h',
      phase: 'solution',
      body: 'Chuyện gì xảy ra nếu server `shop.vn` mất điện đúng lúc VNPay bắn hết 5 lượt IPN? Lớp bảo vệ thứ nhất: sau 5–10 phút, cron job tự gọi API **`QueryDR`** sang VNPay hỏi thẳng tình trạng các đơn còn treo `PENDING` để cập nhật kịp thời. Lớp bảo vệ cuối cùng: lúc **0h mỗi đêm**, hệ thống **Đối soát (Reconciliation)** kéo file sao kê T+0 từ VNPay so khớp từng giao dịch với Ledger DB — phát hiện và tự động hoàn tiền/cảnh báo ngay mọi lệch dù chỉ 1 đồng!',
      callouts: [
        {
          kind: 'good',
          title: 'Kiểm chứng độc lập — Chốt chặn cuối cùng của tài chính',
          text: 'Hệ thống phân tán không bao giờ miễn nhiễm 100% trước lỗi mạng hay bug code. Chỉ có Đối soát độc lập với sao kê ngân hàng mới đảm bảo số tiền thật trong tài khoản luôn khớp 100% với sổ sách.',
        },
      ],
      visibleNodes: ['shop', 'db', 'vnpay', 'recon'],
      highlight: ['recon', 'db'],
      packets: [
        { from: 'vnpay', to: 'recon', type: 'event', label: 'File sao kê T+0 (100.000 giao dịch)' },
        { from: 'db', to: 'recon', type: 'event', label: 'Ledger DB nội bộ' },
        { from: 'recon', to: 'shop', type: 'response', label: 'Khớp 100% (hoặc tạo ticket cảnh báo ngay!)' },
      ],
      metrics: { 'Cơ chế tự chữa lành': 'QueryDR + Batch Đối soát', 'Sai số cho phép': '0 đồng' },
    },
    {
      title: 'Bước 9: Tóm tắt — Kiến trúc 3 tầng bảo vệ của mọi hệ thống chạy tiền thật',
      shortTitle: 'Tóm tắt 3 lớp',
      phase: 'recap',
      body: 'Mọi hệ thống thanh toán chuẩn ngân hàng (VNPay, MoMo, Stripe, ShopeePay) đều đứng vững trên 3 trụ cột bất biến: **(1) Xác thực Zero-Trust**: chỉ tin IPN đã verify 4 lớp HMAC + Amount, bỏ qua Return URL; **(2) Nguyên tử & Bất biến**: State Machine 1 chiều + Idempotency + Double-Entry Ledger + Outbox; **(3) Kiểm chứng độc lập**: QueryDR chủ động + Đối soát sao kê cuối ngày.',
      visibleNodes: ['user', 'shop', 'db', 'worker', 'vnpay', 'recon'],
      highlight: ['shop', 'db', 'recon'],
      packets: [
        { from: 'vnpay', to: 'shop', type: 'response', label: 'HMAC + Idempotency + Ledger' },
        { from: 'db', to: 'recon', type: 'event', label: 'Đối soát 0 đồng sai lệch' },
      ],
      metrics: { 'Thực hành ngay': 'Retry & Idempotency Sim ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Trong kỹ thuật phần mềm, một nút bấm lệch 2 pixel có thể sửa ở bản vá tuần sau, nhưng một lỗ hổng thanh toán làm mất tiền khách hoặc cho kẻ gian mua hàng 0 đồng có thể phá hủy uy tín doanh nghiệp chỉ trong một đêm. Kiến trúc thanh toán tổng hợp gần như toàn bộ tinh hoa của hệ thống phân tán: **Zero Trust với Client**, **Idempotency**, **ACID Transaction**, **Double-Entry Accounting** và **Đối soát độc lập (Reconciliation)**.',
    beginnerAnalogy: {
      headline: 'Return URL vs IPN Webhook vs Đối soát giống hệt "Khách giơ ảnh chụp màn hình" vs "Tin nhắn ting ting từ Ngân hàng" vs "Khóa sổ cuối ngày"!',
      story:
        '- Bạn mở tiệm bán chiếc iPhone 20 triệu. Khách quét mã QR xong giơ màn hình điện thoại của khách bảo *"Chuyển xong rồi nhé!"* — đó chính là **`Return URL`** (dễ bị kẻ xấu dùng app giả mạo ảnh chuyển khoản, hoặc khách vội quá tắt màn hình mất!).\n- Chủ tiệm tỉnh táo **KHÔNG giao máy chỉ vì nhìn màn hình khách** — họ chờ đúng tiếng **"Ting ting +20.000.000đ"** báo trực tiếp về loa/SMS từ chính Ngân hàng của mình — đó chính là **`IPN Webhook có chữ ký HMAC-SHA256`**!\n- Nếu vì mạng nghẽn mà ngân hàng gửi 2 tin nhắn trùng một mã giao dịch `#TX9921`, chủ tiệm nhìn mã giao dịch thấy đã gạch sổ rồi nên chỉ giao **1 chiếc iPhone** — đó là **Idempotency**.\n- Mỗi giao dịch, chủ tiệm ghi vào **cuốn sổ 2 cột Nợ/Có dùng bút bi không bao giờ tẩy xóa** (sai thì ghi thêm dòng bù trừ, không xé trang) — đó là **Double-Entry Ledger**.\n- Tối 10 giờ đóng cửa, chủ tiệm in **bản sao kê ngân hàng** so khớp từng dòng với cuốn sổ bán hàng để chắc chắn không lệch dù 1.000đ — đó là **Đối soát (Reconciliation)**!',
      mapping: [
        {
          realLife: 'Khách quay lại giơ ảnh màn hình "Tôi chuyển rồi"',
          techConcept: 'Return URL (Browser Redirect)',
          meaning: 'Chỉ dùng để hiển thị trang Cảm ơn / Đang xử lý cho khách; TUYỆT ĐỐI không tin để chốt đơn.',
        },
        {
          realLife: 'Tin nhắn "Ting ting +500.000đ" trực tiếp từ Ngân hàng',
          techConcept: 'IPN Webhook + HMAC-SHA256',
          meaning: 'Kênh Server-to-Server có chữ ký mật mã xác thực để đổi trạng thái `PENDING → PAID`.',
        },
        {
          realLife: 'Kiểm tra mã giao dịch tránh giao 2 máy khi SMS báo lặp',
          techConcept: 'Idempotency Key + UNIQUE `gateway_tx_id`',
          meaning: 'Đảm bảo cổng thanh toán retry IPN 5–10 lần vẫn chỉ chốt đơn và ghi sổ đúng 1 lần duy nhất.',
        },
        {
          realLife: 'Cuốn sổ bút bi 2 cột Nợ/Có không bao giờ tẩy xóa',
          techConcept: 'Double-Entry Ledger (Append-Only)',
          meaning: 'Mọi dòng tiền lưu bất biến với tổng Nợ = tổng Có, luôn truy vết được nguồn gốc từng đồng.',
        },
        {
          realLife: 'Khóa sổ cuối ngày so từng dòng với sao kê ngân hàng',
          techConcept: 'Reconciliation (Đối soát T+0 / T+1)',
          meaning: 'Chốt chặn tự động phát hiện đơn lệch trạng thái (khách mất tiền nhưng shop chưa nhận IPN).',
        },
      ],
    },
    sections: [
      {
        heading: '1. Tại sao phải tách Return URL khỏi IPN Webhook — và Checklist 5 bước trong IPN Handler',
        paragraphs: [
          'Nhiều lập trình viên mới tích hợp VNPay hay MoMo thấy khi quét QR xong, trình duyệt tự chuyển về `https://shop.vn/payment/return?vnp_ResponseCode=00&vnp_TxnRef=882`, thế là viết ngay lệnh `UPDATE orders SET status = PAID` ở đó.',
          'Thiết kế này thất bại trên cả 2 mặt trận: **độ tin cậy** (khách tắt trình duyệt, rớt 4G hay iOS đóng Safari trước khi redirect hoàn tất → khách bị trừ tiền thật nhưng đơn vẫn `PENDING`!) và **bảo mật** (kẻ gian có thể replay hoặc giả mạo tham số trình duyệt nếu thiếu kiểm tra chặt).',
          'Giải pháp chuẩn ngành là tách làm 2 luồng hoàn toàn độc lập: **Return URL** chỉ đóng vai trò trải nghiệm người dùng (hiển thị vòng quay *"Đang xác nhận giao dịch..."* và polling nhẹ API trạng thái đơn từ DB mỗi 1–2 giây), trong khi **IPN Webhook** (Server-to-Server) mới là nơi duy nhất có quyền chuyển đơn sang `PAID`. Bên trong IPN Handler, thiếu dù chỉ 1 trong 5 bước dưới đây đều có thể dẫn tới mất tiền thật:',
        ],
        bullets: [
          '**Bước 1 — Xác minh chữ ký HMAC-SHA256 bằng `crypto.timingSafeEqual`**: Không bao giờ dùng toán tử `===` để so chuỗi chữ ký (dễ lộ thời gian so sánh từng byte trong Timing Attack). Sắp xếp tham số đúng thứ tự chuẩn của cổng trước khi băm.',
          '**Bước 2 — Mở ACID Transaction và khóa hàng (`SELECT ... FOR UPDATE`)**: Ngăn chặn 2 gói IPN gửi song song cách nhau 5 mili-giây cùng đọc thấy `status = PENDING` rồi cùng chạy nhánh cộng tiền (Race Condition).',
          '**Bước 3 — Đối chiếu 100% `amount` và `currency`**: Số tiền cổng thanh toán báo thu được PHẢI bằng đúng `order.amount` lưu trong Database (lưu ý đơn vị nhân 100 của VNPay!).',
          '**Bước 4 — Idempotency check**: Nếu đơn đã ở trạng thái `PAID` (hoặc `gateway_tx_id` đã tồn tại), bỏ qua xử lý lại và vẫn trả mã thành công (`RspCode: "00"` / HTTP `200 OK`) để cổng thanh toán dừng retry.',
          '**Bước 5 — Cập nhật nguyên tử + Ghi Ledger + Ghi Outbox rồi trả `200 OK` dưới 300ms**: Mọi tác vụ chậm (gửi email hóa đơn, xuất PDF, gọi kho đóng gói) đẩy sang Worker nền qua bảng `outbox_events`.',
        ],
        code: {
          language: 'javascript',
          caption: 'IPN Webhook Handler chuẩn Production (Node.js + PostgreSQL ACID + Transactional Outbox)',
          content: `import crypto from 'crypto';

export async function handleVNPayIPN(req, res) {
  const { orderId, amountVnd, gatewayTxId, rspCode, signature } = req.body;

  // 1. Verify HMAC-SHA256 bang timingSafeEqual (chong gia mao & timing attack)
  const payload = \`\${orderId}|\${amountVnd}|\${gatewayTxId}|\${rspCode}\`;
  const expectedHex = crypto
    .createHmac('sha256', process.env.VNPAY_HASH_SECRET)
    .update(payload)
    .digest('hex');

  const sigBuf = Buffer.from(String(signature || ''), 'hex');
  const expBuf = Buffer.from(expectedHex, 'hex');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return res.status(200).json({ RspCode: '97', Message: 'Invalid Checksum' });
  }

  // 2-5. Tat ca nam trong 1 PostgreSQL ACID Transaction duy nhat:
  const result = await db.transaction(async (tx) => {
    const order = await tx.queryOne(
      'SELECT id, amount_vnd, status FROM orders WHERE id = $1 FOR UPDATE',
      [orderId]
    );
    if (!order) return { RspCode: '01', Message: 'Order Not Found' };

    // 3. Chong sua gia: so tien cong thu phai khop 100% (so nguyen BIGINT!)
    if (BigInt(amountVnd) !== BigInt(order.amount_vnd)) {
      return { RspCode: '04', Message: 'Invalid Amount' };
    }

    // 4. Idempotency: da PAID roi -> KHONG xu ly lai, tra ma da xac nhan
    if (order.status === 'PAID') {
      return { RspCode: '02', Message: 'Order Already Confirmed' };
    }

    // 5. Chuyen trang thai 1 chieu PENDING -> PAID + ghi So cai kep + Outbox
    if (order.status === 'PENDING' && rspCode === '00') {
      await tx.exec(
        'UPDATE orders SET status = $1, gateway_tx_id = $2, paid_at = NOW() WHERE id = $3',
        ['PAID', gatewayTxId, orderId]
      );
      await tx.exec(
        'INSERT INTO ledger_entries (tx_ref, account_code, amount_vnd) VALUES ($1,$2,$3),($1,$4,$5)',
        [gatewayTxId, 'ASSET:VNPAY_RECEIVABLE', amountVnd, 'REVENUE:SHOP_SALES', -amountVnd]
      );
      await tx.exec(
        'INSERT INTO outbox_events (aggregate_id, event_type, payload) VALUES ($1,$2,$3)',
        [orderId, 'ORDER_PAID', JSON.stringify({ orderId, gatewayTxId, amountVnd })]
      );
    }
    return { RspCode: '00', Message: 'Confirm Success' };
  });

  // Tra ket qua cuc nhanh (< 200ms); Worker doc outbox_events gui email sau!
  return res.status(200).json(result);
}`,
        },
      },
      {
        heading: '2. Payment State Machine — Máy trạng thái 1 chiều ngăn chặn mọi chuyển đổi phi lý',
        paragraphs: [
          'Một lỗi phổ biến gây thất thoát hàng tỷ đồng là cho phép cập nhật cột `status` tự do từ mọi chỗ trong codebase. Ví dụ: đơn đã `REFUNDED` (hoàn tiền xong) nhưng một gói IPN trễ hoặc thao tác retry lại ghi đè thành `PAID` → kho xuất hàng thêm lần nữa cho đơn đã hoàn tiền! Để triệt tiêu hoàn toàn lớp lỗi này, mọi thanh toán phải tuân thủ nghiêm ngặt một **Finite State Machine (FSM)** có chiều chuyển đổi rõ ràng và được cưỡng chế ngay trong câu SQL `WHERE status = ...`.',
          'Ngoài các trạng thái cơ bản, các hệ thống chạy tiền thật luôn bổ sung trạng thái biên **`PAID_AFTER_EXPIRE`** để xử lý trường hợp khách bấm trả tiền ở giây cuối cùng ngay lúc đơn hết hạn giữ hàng, đảm bảo tiền của khách không bao giờ "rơi vào khoảng không".',
        ],
        table: {
          headers: ['Trạng thái hiện tại', 'Trạng thái kế tiếp hợp lệ', 'Hành động nghiệp vụ & Bảo vệ'],
          rows: [
            ['`CREATED`', '`PENDING`', 'Đã tạo mã đơn nội bộ, sinh `Idempotency-Key` và sinh link Redirect tới cổng thanh toán.'],
            ['`PENDING`', '`PAID`, `FAILED`, `EXPIRED`', 'Chỉ chuyển sang `PAID` khi nhận IPN/QueryDR hợp lệ. Trước khi chuyển `EXPIRED` để nhả tồn kho, bắt buộc gọi `QueryDR` xác nhận khách chưa trả tiền!'],
            ['`PAID`', '`REFUNDING` → `REFUNDED`', 'Trạng thái đã thu tiền thành công. Tuyệt đối không bao giờ chuyển ngược về `PENDING` hay `FAILED`!'],
            ['`EXPIRED`', '`PAID_AFTER_EXPIRE` → `REFUNDING`', 'Nếu IPN trễ bất ngờ báo khách đã bị trừ tiền sau khi đã hủy đơn → không âm thầm bỏ qua mà chuyển sang nhánh tự động hoàn tiền (Auto-Refund) và báo CSKH!'],
            ['`FAILED` / `REFUNDED`', '*(Trạng thái cuối — Terminal)*', 'Bất biến vĩnh viễn. Khách muốn thanh toán lại phải tạo một lượt thanh toán (`payment_attempt_id`) mới hoàn toàn.'],
          ],
        },
      },
      {
        heading: '3. Double-Entry Ledger (Sổ cái ghi kép) & Quy tắc lưu tiền bằng số nguyên `BIGINT`',
        paragraphs: [
          'Ở mức Junior, ta thường tạo 1 bảng `wallets(user_id, balance)` rồi chạy `UPDATE wallets SET balance = balance + 500000`. Khi có sự cố lệch 20 triệu vào cuối tháng, bạn nhìn vào con số `balance` hiện tại mà **không hề biết 20 triệu đó biến mất từ giao dịch nào, do bug nào hay do nhân viên nào sửa tay**!',
          'Ngành kế toán đã giải quyết bài toán này từ thế kỷ 15 bằng **Double-Entry Bookkeeping (Kế toán ghi kép)** — và Stripe, MoMo, Uber, Airbnb đều áp dụng y hệt trong Database của họ: **KHÔNG BAO GIỜ ghi đè (`UPDATE`) hay xóa (`DELETE`) số dư**.',
          'Mọi sự kiện tài chính đều được thêm mới (`INSERT` — append-only) dưới dạng tối thiểu **2 bút toán đối ứng** có tổng đại số bằng **ĐÚNG 0** (Debit / Nợ dương + Credit / Có âm). Nếu cần hoàn tiền, bạn ghi thêm 2 bút toán đảo ngược dấu — toàn bộ lịch sử bất biến 100%!',
          'Một quy tắc sắt nữa là **TUYỆT ĐỐI KHÔNG DÙNG kiểu số thực dấu phẩy động (`FLOAT` / `DOUBLE`)** cho tiền tệ vì biểu diễn nhị phân IEEE 754 tạo ra sai số làm tròn (`0.1 + 0.2 === 0.30000000000000004`). Hãy luôn lưu tiền bằng số nguyên nhỏ nhất (`BIGINT`, ví dụ `500000` VND hoặc `1999` cents cho 19.99 USD) hoặc `DECIMAL(19, 4)`.',
        ],
        code: {
          language: 'sql',
          caption: 'Bảng Double-Entry Ledger chuẩn kiểm toán — Mọi giao dịch có SUM(amount_vnd) = 0',
          content: `-- Bang so cai bat bien (Append-Only): KHONG UPDATE, KHONG DELETE!
CREATE TABLE ledger_entries (
  id             BIGSERIAL PRIMARY KEY,
  tx_group_id    UUID NOT NULL,                 -- Gom cac but toan cua cung 1 giao dich
  idempotency_key VARCHAR(128) NOT NULL UNIQUE, -- Chong ghi trung lap giao dich
  account_code   VARCHAR(64) NOT NULL,          -- VD: ASSET:VNPAY, REVENUE:SHOP, FEE:GATEWAY
  amount_vnd     BIGINT NOT NULL,               -- Luon dung BIGINT (so nguyen dong VND!)
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Vi du: Khach tra 500.000d qua VNPay (phi cong 1% = 5.000d, Shop thuc nhan 495.000d):
-- Tong 3 dong: (+495.000) + (+5.000) + (-500.000) = 0 dong!
INSERT INTO ledger_entries (tx_group_id, idempotency_key, account_code, amount_vnd) VALUES
  ('9f1c...', 'tx882:vnpay_net',  'ASSET:VNPAY_SETTLEMENT',  495000),
  ('9f1c...', 'tx882:vnpay_fee',  'EXPENSE:GATEWAY_FEE',       5000),
  ('9f1c...', 'tx882:revenue',    'REVENUE:ORDER_882',      -500000);

-- Kiem tra toan ven he thong bat ky luc nao (PHAI luon tra ve 0!):
SELECT SUM(amount_vnd) AS ledger_imbalance FROM ledger_entries;`,
        },
      },
      {
        heading: '4. Giải bài toán Dual-Write với Transactional Outbox & Phân biệt các cơ chế đồng bộ',
        paragraphs: [
          'Sau khi nhận IPN hợp lệ, hệ thống thường cần làm nhiều việc: cập nhật đơn thành `PAID` trong PostgreSQL, cộng điểm thành viên, đẩy sự kiện sang Kafka để kho đóng gói và gửi email biên lai cho khách. Nếu bạn viết code `await db.updateOrderPaid(); await kafka.publish("ORDER_PAID");` thì chuyện gì xảy ra khi DB vừa commit xong nhưng Kafka bị đứt mạng 2 giây?',
          'Đơn hàng đã ghi `PAID` và khách đã mất tiền, nhưng **kho hàng không bao giờ nhận được lệnh đóng gói**! Đó chính là **Dual-Write Problem** (ghi đồng thời 2 hệ thống lưu trữ khác nhau không có transaction chung).',
          'Giải pháp chuẩn Senior là **Transactional Outbox Pattern**: thay vì gọi trực tiếp Kafka/SMTP trong request IPN, bạn chỉ chèn 1 dòng vào bảng `outbox_events` nằm **trong CÙNG một SQL Transaction** với lệnh `UPDATE orders` và `INSERT ledger_entries`.',
          'Nhờ ACID cục bộ, cả 3 cùng thành công hoặc cùng rollback. Một tiến trình nền (Polling Relay hoặc Debezium CDC) đọc bảng `outbox_events` và đẩy sang Message Queue với retry vô hạn cho đến khi Worker xử lý xong (Worker cũng phải Idempotent theo `event_id`!).',
        ],
      },
      {
        heading: '5. Chiến lược 3 tầng đồng bộ trạng thái: IPN Webhook + QueryDR + Đối soát cuối ngày',
        paragraphs: [
          'Vì mạng Internet giữa cổng thanh toán và máy chủ doanh nghiệp không bao giờ đạt 100% uptime, một hệ thống thanh toán vững chắc KHÔNG BAO GIỜ chỉ trông chờ vào một kênh duy nhất mà luôn kết hợp cả 3 cơ chế bổ trợ lẫn nhau:',
        ],
        table: {
          headers: ['Tầng đồng bộ', 'Thời điểm kích hoạt', 'Độ trễ chốt đơn', 'Vai trò sống còn'],
          rows: [
            ['**Tầng 1: IPN Webhook** (Push)', 'Ngay khi khách quét QR / nhập OTP xong', '**1 – 3 giây** (Tức thì)', 'Đường chính (Happy Path) cho 99.5% giao dịch, chốt đơn gần như tức thì bất chấp khách đóng trình duyệt.'],
            ['**Tầng 2: QueryDR Polling** (Pull chủ động)', 'Cron job chạy sau 3–5 phút với các đơn còn `PENDING`', '**3 – 10 phút**', 'Tự chữa lành (Self-healing) cho ~0.49% đơn bị mất IPN do mạng đứt, deploy server hoặc firewall chặn nhầm.'],
            ['**Tầng 3: Reconciliation** (Đối soát T+0/T+1)', 'Batch job lúc 0h–2h sáng so khớp file sao kê SFTP/API của cổng', '**Hằng ngày (T+1)**', 'Chốt chặn kiểm toán 100%: phát hiện giao dịch lệch số tiền, trừ tiền 2 lần, hoặc `PAID_AFTER_EXPIRE` để hoàn tiền và chốt sổ kế toán.'],
          ],
        },
      },
      {
        heading: '6. Thực hành từng bước: 7 Kịch bản Ngoại lệ Thanh toán & Quy trình Đối soát 3 chiều lúc 00:00',
        paragraphs: [
          'Luồng thanh toán suôn sẻ (Happy Path) chỉ chiếm khoảng 97–98% lưu lượng thực tế. Phần 2–3% còn lại chính là **7 kịch bản ngoại lệ (Exception Scenarios)** — nơi trực tiếp gây ra khiếu nại khách hàng, lệch sổ kế toán và thất thoát tiền thật nếu không được thiết kế quy trình xử lý rõ ràng từ đầu.',
          '**Bước 1 — Chặn 4 ngoại lệ thời gian thực (Realtime):** **(1) Khách trả tiền thành công nhưng đóng trình duyệt trước Return URL:** Bỏ qua Return URL, để **IPN Webhook** chốt `PAID`; khi mở lại app khách thấy ngay đơn đã trả. **(2) Thanh toán trễ sau phút 15 (`EXPIRED`):** Chuyển ngay sang `PAID_AFTER_EXPIRE`, kích hoạt **Auto-Refund** trả tiền và nhắn xin lỗi khách.',
          '**(3) Trùng IPN cùng tích tắc với CSKH/Cron chạy `QueryDR`:** Khóa hàng nguyên tử bằng `SELECT ... FOR UPDATE` kết hợp `UNIQUE(gateway_tx_id)` để chỉ 1 luồng duy nhất đổi `PENDING → PAID`. **(4) Khách quét QR trả đúp 2 lần trên 2 tab:** Lưu `gateway_tx_id` thứ 2 ở trạng thái `DUPLICATE_PAYMENT` để tự động hoàn tiền giao dịch dư, tuyệt đối không ghi đè đơn.',
          '**Bước 2 — Hạch toán Hoàn tiền Toàn phần (Full) vs Một phần (Partial Refund) & Phí cổng:** Khi hoàn tiền, **KHÔNG xóa hay sửa bút toán gốc** mà chèn cặp bút toán đảo ngược mới vào Double-Entry Ledger. Lưu ý quan trọng: đa số cổng thanh toán **không hoàn lại phí giao dịch (MDR ~1–2%)**, nên phần phí này vẫn giữ ở tài khoản chi phí để tổng sổ cái luôn cân bằng bằng 0.',
          '**Bước 3 — Chạy Đối soát 3 chiều lúc 00:00 (App DB ↔ Cổng VNPay/MoMo ↔ Sao kê Ngân hàng):** 3 ngoại lệ cuối — **(5) Mất IPN do downtime**, **(6) Lệch tiền/trạng thái** và **(7) Sao kê về trễ T+1** — được tóm gọn khi batch job 00:00 so khớp 3 nguồn dữ liệu theo `order_id + gateway_tx_id`, phân thành 4 nhóm sai lệch kèm SLA xử lý cứng ở bảng dưới.',
        ],
        table: {
          headers: ['Nhóm sai lệch (3-Way Match)', 'Trạng thái thực tế (App ↔ Cổng ↔ Ngân hàng)', 'Nguyên nhân phổ biến', 'Quy trình xử lý & SLA cam kết'],
          rows: [
            [
              '**Missing in App** (Thiếu ở App DB)',
              'App: `PENDING / EXPIRED` · Cổng: `SUCCESS` · Ngân hàng: `+500.000đ`',
              'IPN bị rớt mạng/firewall chặn, server downtime, hoặc thanh toán trễ sau phút 15 (`PAID_AFTER_EXPIRE`)',
              '**SLA < 2 giờ:** Còn hàng → chạy `QueryDR` chốt `PAID` & xuất kho; đã hết hạn → chạy Auto-Refund + báo CSKH',
            ],
            [
              '**Missing in Gateway** (Thiếu ở Cổng / Sao kê)',
              'App: `PAID` · Cổng: `Không tồn tại` · Ngân hàng: `0đ`',
              'Cực nghiêm trọng! Bug tin Return URL, lọt IPN giả thiếu verify HMAC, hoặc cấu hình nhầm môi trường Sandbox',
              '**SLA < 30 phút (P1 Alert):** Khóa xuất kho/giao hàng ngay lập tức, kiểm tra log HMAC & điều tra sự cố bảo mật',
            ],
            [
              '**Amount Mismatch** (Lệch số tiền)',
              'App: `500.000đ` · Cổng: `500.000đ` · Ngân hàng: `495.000đ` (hoặc `50.000đ`)',
              'Chưa tách phí MDR `5.000đ` (bình thường nếu khớp công thức), quên nhân 100 VNPay, hoặc sai số `FLOAT`',
              '**SLA < 4 giờ:** Tự đối chiếu `net = gross - fee`; nếu vẫn lệch thật → mở phiếu tra soát (Dispute) gửi cổng',
            ],
            [
              '**Status Mismatch** (Lệch trạng thái / T+1)',
              'App: `REFUNDED` · Cổng: `SUCCESS` (đang chờ hoàn) · Ngân hàng: Chưa cắt tiền',
              'Lệnh Refund đang trong chu kỳ thanh toán ngân hàng (T+3 đến T+7 ngày làm việc) hoặc Refund API bị timeout',
              '**SLA < 24 giờ:** Gắn cờ `PENDING_SETTLEMENT` theo dõi xuyên ngày; quá T+3 chưa thấy tiền → tra soát thủ công',
            ],
          ],
        },
        code: {
          language: 'sql',
          caption: 'Double-Entry Refund Ledger: Hoàn tiền Một phần (Partial) vs Toàn phần (Full) & Xử lý phí cổng không hoàn',
          content: `-- Giao dich goc: Khach mua 2 san pham = 500.000d, phi cong 1% = 5.000d (cong KHONG hoan phi)
-- [1. Thu tien ban dau] Tong = (+495.000) + (+5.000) + (-500.000) = 0d
INSERT INTO ledger_entries (tx_group_id, idempotency_key, account_code, amount_vnd) VALUES
  ('g1-pay',  'ord882:pay:net',    'ASSET:VNPAY_SETTLEMENT',   495000),
  ('g1-pay',  'ord882:pay:fee',    'EXPENSE:GATEWAY_FEE',        5000),
  ('g1-pay',  'ord882:pay:rev',    'REVENUE:ORDER_882',       -500000);

-- [2A. Partial Refund] Hoan 1 san pham = 200.000d (phi cong 5.000d giu nguyen!)
-- KHONG sua 3 dong cu -> Them 2 but toan doi ung, tong = (+200.000) + (-200.000) = 0d
INSERT INTO ledger_entries (tx_group_id, idempotency_key, account_code, amount_vnd) VALUES
  ('g2-pref', 'ord882:pref1:rev',  'CONTRA_REV:REFUNDS',       200000),
  ('g2-pref', 'ord882:pref1:cash', 'ASSET:VNPAY_SETTLEMENT',  -200000);

-- [2B. Full Refund] Hoan toan phan 500.000d (thay cho 2A)
-- Khach nhan du 500.000d; tai khoan VNPAY_SETTLEMENT con -5.000d (dung khoan phi MDR Shop chiu!)
INSERT INTO ledger_entries (tx_group_id, idempotency_key, account_code, amount_vnd) VALUES
  ('g3-fref', 'ord882:fref:rev',   'CONTRA_REV:REFUNDS',       500000),
  ('g3-fref', 'ord882:fref:cash',  'ASSET:VNPAY_SETTLEMENT',  -500000);

-- Kiem chung bat bien sau moi nghiep vu thu/hoan (PHAI luon = 0 dong!):
SELECT SUM(amount_vnd) AS ledger_imbalance FROM ledger_entries;`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Khách bấm thanh toán ở giây 14:59 → Đơn vừa hết hạn `EXPIRED` thì IPN báo `PAID` về sau 2 giây!',
        scenario: 'Cron job thấy đơn giữ vé ca nhạc quá 15 phút nên chuyển sang `EXPIRED` và nhả chiếc vé cuối cùng cho người khác mua. Đúng 2 giây sau, IPN từ ngân hàng bay tới báo khách đầu tiên đã bị trừ 2.000.000đ thành công!',
        impact: 'Khách bị trừ tiền thật nhưng đơn lại ghi `EXPIRED`, trong khi vé đã bán mất cho người khác — khủng hoảng truyền thông và khiếu nại gay gắt!',
        mitigation: 'Luôn thiết lập **thời hạn mã QR của cổng thanh toán NGẮN HƠN thời hạn giữ hàng nội bộ** (ví dụ link QR VNPay hết hạn sau 12 phút, nhưng Backend giữ hàng tới phút 15 và bắt buộc gọi `QueryDR` xác nhận trước khi hủy!). Nếu vẫn rơi vào khe hở hiếm hoi đó, chuyển đơn sang `PAID_AFTER_EXPIRE` để tự động kích hoạt API Hoàn tiền (Auto-Refund) và gửi thông báo xin lỗi ngay cho khách.',
      },
      {
        title: 'Khách bấm nút "Thanh toán" liên tục 3 lần khi mạng 4G lag (Double Submit)',
        scenario: 'Mạng 4G chập chờn, khách bấm "Thanh toán ngay" không thấy chuyển trang nên bấm liên tiếp 3 lần trong 2 giây, tạo ra 3 giao dịch trừ tiền nối tiếp nhau hoặc 3 đơn hàng trùng lặp.',
        impact: 'Khách bị trừ tiền nhiều lần cho cùng 1 giỏ hàng, gây khiếu nại và tăng chi phí phí hoàn tiền (Refund Fee).',
        mitigation: 'Frontend khóa nút bấm ngay khi click VÀ sinh 1 **`Idempotency-Key` (UUID)** cố định cho phiên checkout đó gửi kèm trong header. Backend lưu `idempotency_key UNIQUE` trong Redis/DB: request thứ 2 và thứ 3 gửi cùng key sẽ nhận lại đúng kết quả (link Redirect) của request đầu tiên mà không tạo đơn mới!',
      },
      {
        title: 'Sai số dấu phẩy động (`FLOAT` / `DOUBLE`) và bẫy nhân 100 của VNPay',
        scenario: 'Lập trình viên lưu giá tiền bằng kiểu `FLOAT` trong SQL hoặc quên mất quy chuẩn của VNPay là truyền `vnp_Amount = số_tiền_VND × 100` (500.000đ phải truyền `50000000`).',
        impact: 'Khách mua đơn 500.000đ bị trừ nhầm 5.000đ hoặc bị báo sai số tiền `RspCode: 04` hàng loạt; cộng dồn `FLOAT` qua 1 triệu đơn làm sổ cái lệch nhiều nghìn đồng không thể chốt báo cáo tài chính.',
        mitigation: 'Lưu toàn bộ tiền tệ bằng **`BIGINT`** theo đơn vị nhỏ nhất (đồng VND / cents USD) hoặc `DECIMAL(19, 4)`. Viết hàm chuyển đổi đơn vị riêng cho từng cổng (`toVNPayAmount(vnd) = vnd * 100n`) kèm Unit Test kiểm tra biên.',
      },
      {
        title: 'IPN Handler xử lý chậm > 5 giây gây "Bão Retry" tự đánh sập hệ thống',
        scenario: 'Bên trong endpoint `/api/vnpay-ipn`, Backend gọi đồng bộ dịch vụ tạo hóa đơn điện tử VNPT/MISA (mất 4 giây) + gửi email SMTP (mất 3 giây) = tổng 7 giây mới trả `200 OK`.',
        impact: 'Cổng thanh toán đặt timeout 3–5 giây nên tưởng giao dịch chưa được shop xác nhận → liên tục retry hàng nghìn gói IPN, khóa chặt connection pool DB và khiến hệ thống sập dây chuyền!',
        mitigation: 'Giữ IPN Handler siêu nhẹ: chỉ **verify HMAC + Transaction DB (Orders + Ledger + Outbox)** rồi trả `200 OK` trong **< 200ms**. Mọi tích hợp bên thứ 3 (hóa đơn điện tử, email, webhook kho vận) chạy bất đồng bộ trên Worker có hàng đợi riêng.',
      },
      {
        title: 'Hoàn tiền một phần nhiều lần vượt tổng giá trị đơn hàng (Over-Refund Race Condition)',
        scenario: 'Đơn `#882` trị giá 500.000đ. Hai nhân viên CSKH (hoặc 1 nhân viên bấm đúp) cùng lúc bấm hoàn tiền một phần 300.000đ trong cùng 1 giây trước khi lệnh đầu kịp lưu!',
        impact: 'Cả hai request cùng kiểm tra thấy `refunded_amount = 0 ≤ 500.000` nên gọi API cổng hoàn thành công tổng cộng **600.000đ** cho đơn 500.000đ — thất thoát tiền trực tiếp!',
        mitigation: 'Khóa hàng `SELECT amount_vnd, refunded_amount FROM orders WHERE id = $1 FOR UPDATE`, kiểm tra `refunded_amount + req_amount <= amount_vnd` trong ACID Transaction và gắn `Idempotency-Key` riêng cho từng yêu cầu hoàn tiền (`refund_id`).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách chốt trạng thái `PAID` sau khi khách hoàn tất trên trang VNPay/MoMo',
        junior: 'Tin vào tham số `?vnp_ResponseCode=00` trên `Return URL` rồi chạy thẳng `UPDATE orders SET status = "PAID"` ngay trong controller của trang cảm ơn.',
        senior: '`Return URL` chỉ hiện UI tạm (*"Đang xác nhận..."*) và poll trạng thái từ DB. Chỉ **IPN Webhook Server-to-Server** (đã verify đủ 4 lớp HMAC + Amount + Lock) hoặc **`QueryDR`** mới có quyền đổi đơn sang `PAID`!',
      },
      {
        topic: 'Cách thiết kế số dư ví và lịch sử dòng tiền trong Database',
        junior: 'Tạo 1 cột `balance FLOAT` trên bảng `users` rồi chạy `UPDATE users SET balance = balance - price` mỗi khi khách mua hàng.',
        senior: 'Dùng **Double-Entry Ledger** bất biến (append-only) lưu bằng `BIGINT`, mọi giao dịch đều có tổng Nợ + Có = 0 kèm `idempotency_key UNIQUE`. Số dư hiển thị là tổng hợp có kiểm chứng từ sổ cái (hoặc snapshot kèm khóa lạc quan/bi quan).',
      },
      {
        topic: 'Cách gửi email xác nhận & báo kho xuất hàng sau khi nhận IPN',
        junior: 'Gọi trực tiếp `await sendEmail()` và `await notifyWarehouse()` ngay trong API IPN trước khi trả `200 OK` cho cổng thanh toán.',
        senior: 'Dùng **Transactional Outbox Pattern**: ghi sự kiện `ORDER_PAID` vào bảng `outbox_events` trong cùng DB Transaction rồi trả `200 OK` trong < 200ms; Worker nền đọc Outbox gửi email & báo kho với retry và DLQ.',
      },
      {
        topic: 'Thái độ với dữ liệu sai lệch và lỗi mạng biên',
        junior: 'Tin rằng có IPN rồi thì 100% đơn hàng sẽ khớp, không cần viết job kiểm tra lại — đến khi khách khiếu nại mới mở DB sửa tay.',
        senior: 'Thiết kế ngay từ ngày đầu 2 lưới an toàn: **Job `QueryDR`** tự chữa lành đơn `PENDING` quá hạn sau 5 phút và **Batch Đối soát 0h** so khớp tự động với file sao kê ngân hàng để sai số luôn bằng 0 đồng.',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần dùng HTTPS là IPN Webhook chắc chắn đến từ máy chủ VNPay/MoMo, không cần kiểm tra chữ ký HMAC.',
        truth: 'Sai hoàn toàn! HTTPS chỉ mã hóa đường truyền giữa người gửi và máy chủ của bạn, KHÔNG ngăn cản kẻ xấu tự mở `curl.exe` gửi một HTTPS POST giả mạo `{"orderId": 882, "rspCode": "00"}` tới URL `/api/vnpay-ipn` công khai! Chỉ có **chữ ký HMAC-SHA256** (tính từ khóa bí mật chỉ Shop và Cổng thanh toán nắm giữ) kết hợp IP Allow-list mới chứng minh được nguồn gốc hợp lệ.',
      },
      {
        myth: 'Cổng thanh toán đã hỗ trợ thanh toán rồi thì chỉ cần 1 cột `status` trên bảng `orders` là đủ, không cần bảng `payment_attempts`.',
        truth: 'Một đơn hàng `#882` có thể được khách thử thanh toán **3 lần**: lần 1 quẹt thẻ hết hạn (thất bại), lần 2 chọn MoMo rồi hủy giữa chừng, lần 3 quét QR VNPay mới thành công! Nếu không tách bảng `payment_attempts` (mỗi lần thử 1 mã `attempt_id` gửi sang cổng), bạn sẽ bị lỗi trùng mã giao dịch tại cổng và mất sạch lịch sử đối soát!',
      },
      {
        myth: 'Khi nhận IPN lần 2 trùng giao dịch đã `PAID`, nên trả về lỗi HTTP `500` hoặc `400` để báo cho cổng thanh toán biết bị trùng.',
        truth: 'Ngược lại! Nếu bạn trả `500` hoặc `400`, cổng thanh toán nghĩ hệ thống bạn đang gặp sự cố và sẽ **tiếp tục retry dồn dập hơn nữa**! Theo chuẩn Webhook Idempotency, khi phát hiện giao dịch đã được xử lý trước đó, bạn phải **không xử lý lại** nhưng vẫn trả về **`200 OK`** (kèm mã xác nhận theo quy ước cổng, ví dụ `RspCode: "02"` của VNPay) để cổng ngừng gửi lặp.',
      },
      {
        myth: 'Dùng `===` để so sánh chuỗi chữ ký HMAC trong JavaScript là đủ an toàn vì SHA-256 rất khó bẻ khóa.',
        truth: 'Toán tử `===` dừng ngay ở ký tự đầu tiên khác nhau → tạo ra chênh lệch thời gian nano-giây (Timing Side-Channel). Dù khó khai thác qua mạng công cộng, chuẩn bảo mật FinTech/PCI-DSS luôn yêu cầu dùng hàm so sánh thời gian hằng số (`crypto.timingSafeEqual`) để đóng kín hoàn toàn bề mặt tấn công.',
      },
    ],
    references: [
      { label: 'VNPay Technical Documentation — Tích hợp Cổng thanh toán & IPN URL', url: 'https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html' },
      { label: 'Stripe Documentation — Webhooks Best Practices & Signature Verification', url: 'https://docs.stripe.com/webhooks/best-practices' },
      { label: 'Stripe Engineering — Designing Robust and Predictable APIs with Idempotency', url: 'https://stripe.com/blog/idempotency' },
      { label: 'Modern Treasury — Enforcing Double-Entry Accounting in Databases', url: 'https://www.moderntreasury.com/journal/accounting-for-developers-part-i' },
    ],
  },
  realWorld: [
    {
      app: 'VNPay / MoMo / ZaloPay tại Việt Nam',
      tag: 'Kiểm duyệt SIT/UAT IPN',
      title: 'Bộ kịch bản kiểm thử khắc nghiệt trước khi doanh nghiệp Việt Nam được mở cổng chạy tiền thật',
      story:
        'Trước khi cấp khóa Production chạy tiền thật cho bất kỳ sàn thương mại hay chuỗi bán lẻ nào tại Việt Nam, đội ngũ kỹ thuật VNPay/MoMo chạy tự động bộ kiểm thử tiêu cực (Negative Test Cases) trực tiếp lên endpoint **IPN URL** của doanh nghiệp: cố tình gửi sai chữ ký `SecureHash` (bắt buộc trả `97`), gửi mã đơn không tồn tại (trả `01`), gửi lệch đúng 1.000đ so với giá trị đơn (trả `04`), và cố tình bắn **2 gói IPN trùng nhau liên tiếp trong 50ms** (bắt buộc trả `02` và sổ cái chỉ ghi đúng 1 lần!). Rất nhiều đội ngũ Junior mất 2–3 tuần sửa đi sửa lại chỉ vì bỏ sót khóa hàng `FOR UPDATE` hoặc nhầm đơn vị nhân 100 của `vnp_Amount`.',
      takeaway: 'Luôn viết sẵn Automated Test cho đủ 5 kịch bản IPN (Hợp lệ, Sai HMAC, Sai đơn, Sai số tiền, Bắn trùng đồng thời) trước khi gửi cổng thanh toán nghiệm thu.',
    },
    {
      app: 'Stripe & Shopify (Flash Sale Black Friday)',
      tag: 'Idempotency & Double-Entry',
      title: 'Xử lý hàng chục nghìn giao dịch/giây mà không bao giờ trừ tiền đúp hay lệch 1 cent',
      story:
        'Trong đợt Black Friday, Stripe xử lý đỉnh điểm hơn 10.000 yêu cầu thanh toán/giây với tỷ lệ mạng di động chập chờn cao khiến app khách hàng tự động retry rất nhiều. Stripe áp dụng cơ chế **Idempotency Key lưu kèm snapshot phản hồi (24 giờ)** ở lớp API Gateway và chạy hệ thống sổ cái phân tán **Ledger** ghi kép (Double-Entry) kiểm chứng bất biến theo thời gian thực: mọi giao dịch từ lúc tiền đi qua mạng thẻ Visa/Mastercard đến khi tách phí Stripe và chuyển về tài khoản người bán đều phải có tổng bút toán bằng 0. Bất kỳ sai lệch nào dù chỉ 1 cent đều kích hoạt cảnh báo P0 ngay lập tức.',
      takeaway: 'Idempotency Key + Double-Entry Ledger là bộ đôi nền tảng giúp hệ thống thanh toán mở rộng từ 10 đơn/ngày lên hàng triệu đơn/ngày mà không đánh mất độ chính xác tài chính.',
    },
    {
      app: 'Shopee / Tiki / Lazada (Mega Sale 11.11)',
      tag: 'QueryDR & Auto-Refund',
      title: 'Cách sàn TMĐT cứu hàng nghìn đơn hàng khi ngân hàng đối tác bị nghẽn IPN lúc 0h00',
      story:
        'Vào khung giờ vàng 0h00 ngày 11.11, lưu lượng thanh toán QR tăng gấp 20 lần khiến một số ngân hàng gửi IPN chậm từ 2 giây lên tới 8–15 phút. Nếu sàn TMĐT vội hủy đơn `PENDING` sau 10 phút mà không kiểm tra, hàng chục nghìn khách sẽ bị trừ tiền nhưng mất mã giảm giá và mất đơn! Các sàn lớn khắc phục bằng cách: đặt hạn QR ngắn hơn hạn giữ đơn 3 phút, chạy worker **`QueryDR` theo lô (batch)** hỏi lại trạng thái cổng trước khi hủy, và có luồng **`PAID_AFTER_EXPIRE` → Hoàn tiền tự động về ví ShopeePay** trong vòng vài phút thay vì bắt khách gọi tổng đài chờ 7 ngày.',
      takeaway: 'Thiết kế hệ thống thanh toán tốt không chỉ đẹp ở Happy Path — đẳng cấp thể hiện ở cách bạn xử lý êm đẹp 0.5% giao dịch bị trễ và đứt mạng lúc cao điểm.',
    },
  ],
  lab: {
    summary:
      'Tự tay thực hành trên Windows PowerShell: ký & phát hiện gói IPN giả mạo bằng **HMAC-SHA256 (`timingSafeEqual`)**, kiểm chứng bẫy số thực `FLOAT` vs `BIGINT`, chạy mô phỏng **Double-Entry Ledger + Idempotency**, và thử kịch bản retry bão mạng trên **Retry & Idempotency Simulator** (Tab ④).',
    tools: ['Windows PowerShell', 'Node.js', 'curl.exe', 'Retry & Idempotency Simulator'],
    steps: [
      {
        title: 'Bước 1: Ký & phát hiện gói IPN bị kẻ gian sửa số tiền bằng `HMAC-SHA256` (`timingSafeEqual`)',
        instruction:
          'Mở Windows PowerShell và chạy lệnh Node.js sau. Quan sát: chỉ cần kẻ gian sửa `500000` thành `1000` (hoặc sửa 1 ký tự chữ ký), hàm kiểm tra lập tức trả về `false`.',
        command:
          'node -e "const c=require(\'crypto\'),secret=\'vnpay_secret_2026\';const sign=p=>c.createHmac(\'sha256\',secret).update(p).digest(\'hex\');const sig=sign(\'ord882|500000|TX9921|00\');const verify=(p,s)=>{const a=Buffer.from(sign(p),\'hex\'),b=Buffer.from(s,\'hex\');return a.length===b.length&&c.timingSafeEqual(a,b);};console.log(\'Goi IPN that (500.000d):\',verify(\'ord882|500000|TX9921|00\',sig));console.log(\'Hacker sua gia (1.000d):\',verify(\'ord882|1000|TX9921|00\',sig));"',
        expectedOutput:
          'Goi IPN that (500.000d): true\nHacker sua gia (1.000d): false',
        tip: 'Chú ý kiểm tra `a.length === b.length` trước khi gọi `timingSafeEqual` — nếu độ dài 2 Buffer khác nhau, Node.js sẽ ném ngoại lệ `RangeError`!',
      },
      {
        title: 'Bước 2: Tận mắt thấy thảm họa dùng `FLOAT` cho tiền vs an toàn tuyệt đối của `BIGINT`',
        instruction:
          'Chạy phép cộng đơn giản trong Node.js để thấy lý do tại sao mọi hệ thống tài chính cấm tuyệt đối `FLOAT`/`Number` thập phân khi tính tiền và đối soát.',
        command:
          'node -e "console.log(\'FLOAT 0.1 + 0.2 === 0.3 ?\', 0.1 + 0.2 === 0.3, \'|\', 0.1 + 0.2); console.log(\'BIGINT 10n + 20n === 30n ?\', 10n + 20n === 30n, \'|\', (500000n * 100n).toString(), \'vnp_Amount\');"',
        expectedOutput:
          'FLOAT 0.1 + 0.2 === 0.3 ? false | 0.30000000000000004\nBIGINT 10n + 20n === 30n ? true | 50000000 vnp_Amount',
        tip: 'Với tiền VND không có xu lẻ, lưu trực tiếp `BIGINT` (500000n). Khi gửi sang VNPay thì nhân `100n` thành `50000000`.',
      },
      {
        title: 'Bước 3: Mô phỏng IPN bị bắn lặp 3 lần + Sổ cái ghi kép (Double-Entry Ledger)',
        instruction:
          'Chạy script mô phỏng một đơn hàng nhận tới 3 gói IPN trùng mã `TX9921`. Quan sát sổ cái chỉ ghi đúng 1 cặp bút toán cân bằng (Tổng = 0đ) và không bao giờ cộng tiền 2 lần!',
        command:
          'node -e "const orders={882:{amount:500000n,status:\'PENDING\'}};const ledger=[];const handleIPN=(id,amt,tx)=>{const o=orders[id];if(o.amount!==amt)return\'04:InvalidAmount\';if(o.status===\'PAID\')return\'02:AlreadyConfirmed\';o.status=\'PAID\';ledger.push({tx,acc:\'ASSET:VNPAY\',amt:amt},{tx,acc:\'REV:SHOP\',amt:-amt});return\'00:Success\';};console.log(\'Lan 1:\',handleIPN(882,500000n,\'TX9921\'));console.log(\'Lan 2 (Retry):\',handleIPN(882,500000n,\'TX9921\'));console.log(\'Lan 3 (Retry):\',handleIPN(882,500000n,\'TX9921\'));console.log(\'So dong Ledger:\',ledger.length,\'| Tong can bang:\',ledger.reduce((s,e)=>s+e.amt,0n).toString());"',
        expectedOutput:
          'Lan 1: 00:Success\nLan 2 (Retry): 02:AlreadyConfirmed\nLan 3 (Retry): 02:AlreadyConfirmed\nSo dong Ledger: 2 | Tong can bang: 0',
        tip: 'Trong thực tế Production, trạng thái và bảng `ledger_entries` nằm trong cùng một SQL Transaction với `SELECT ... FOR UPDATE`.',
      },
      {
        title: 'Bước 4: Kiểm tra gửi Header `Idempotency-Key` qua `curl.exe` trên Windows',
        instruction:
          'Dùng `curl.exe` (luôn có `.exe` trên PowerShell!) gửi thử một request POST có kèm `Idempotency-Key` tới endpoint phản chiếu `https://httpbin.org/post` để xem chính xác cấu trúc HTTP header mà Backend thanh toán nhận được.',
        command:
          'curl.exe -s -X POST https://httpbin.org/post -H "Content-Type: application/json" -H "Idempotency-Key: pay-ord882-attempt-1" -d "{\\"orderId\\":882,\\"amountVnd\\":500000}"',
        expectedOutput:
          '{\n  "headers": {\n    "Content-Type": "application/json",\n    "Idempotency-Key": "pay-ord882-attempt-1"\n  },\n  "json": { "amountVnd": 500000, "orderId": 882 }\n}',
        tip: 'Trên Windows PowerShell, gõ `curl` thiếu `.exe` sẽ gọi nhầm `Invoke-WebRequest`. Luôn dùng `curl.exe`!',
      },
      {
        title: 'Bước 5: Thử nghiệm bão Retry & khóa chống lặp trên Retry & Idempotency Simulator',
        instruction:
          'Chuyển sang công cụ tương tác **Retry & Idempotency Simulator** ngay bên dưới trong Tab ④: bật chế độ mạng rớt phản hồi (`Response Lost`), thử gửi thanh toán ở 2 chế độ **Không có Idempotency Key** (thấy trừ tiền 2 lần!) và **Có Idempotency Key** (server trả lại kết quả cũ, sổ cái an toàn tuyệt đối).',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong bước 1, ta phải dùng `crypto.timingSafeEqual()` thay vì toán tử `===` để so sánh chữ ký HMAC-SHA256?',
      'Nếu bạn đặt lệnh gửi email hóa đơn (mất 3 giây) ngay bên trong IPN Handler trước khi trả `200 OK` cho VNPay/MoMo, hậu quả chuỗi (cascading failure) gì sẽ xảy ra vào ngày Flash Sale?',
      'Giả sử trong một hệ thống ví điện tử có bảng Double-Entry Ledger, khi khách được hoàn tiền 500.000đ, bạn sẽ chạy lệnh `DELETE` xóa dòng cũ hay `INSERT` thêm bút toán mới? Vì sao?',
      'Tại sao thời hạn hết hạn của mã QR trên cổng thanh toán nên ngắn hơn (ví dụ 10 phút) so với thời hạn cron job nội bộ hủy đơn nhả hàng (ví dụ 13 phút)?',
    ],
  },
  quiz: [
    {
      id: 'm11-02-q1',
      kind: 'single',
      prompt:
        'Giữa **Return URL** (trình duyệt khách được chuyển về sau khi quét QR) và **IPN Webhook** (server cổng thanh toán gọi thẳng sang server shop), đâu là kênh đáng tin cậy để cập nhật đơn hàng sang `PAID`?',
      options: [
        'Return URL từ trình duyệt khách hàng vì phản hồi hiển thị nhanh hơn và đã được bảo vệ qua kết nối HTTPS',
        'IPN Webhook Server-to-Server (đã verify HMAC & số tiền) kết hợp API QueryDR',
        'Cả Return URL lẫn IPN Webhook đều có độ tin cậy ngang nhau và không cần đối chiếu HMAC khi chạy trên TLS 1.3',
        'Chữ ký trạng thái `PAID` lưu trong `localStorage` của trình duyệt khách sau khi quét QR rồi đồng bộ lại về Backend',
      ],
      correctIndex: 1,
      explanation:
        'Return URL đi qua trình duyệt khách nên có thể bị khách tắt tab giữa chừng (mất tiền không có đơn) hoặc bị kẻ gian sửa tham số. Chỉ IPN Webhook Server-to-Server có chữ ký HMAC-SHA256 và API QueryDR mới là nguồn sự thật.',
    },
    {
      id: 'm11-02-q2',
      kind: 'incident',
      context:
        'Một website bán điện thoại kiểm tra đúng chữ ký HMAC trong IPN và thấy `rspCode === "00"`, nhưng lập trình viên quên kiểm tra xem số tiền `amount` trong gói IPN có khớp với `order.amount` trong Database hay không. Kẻ gian đã lợi dụng lỗi tạo giao dịch 10.000đ hợp lệ gắn mã đơn của chiếc iPhone 30.000.000đ — hệ thống tự động duyệt xuất kho giao iPhone!',
      prompt: 'Chốt chặn nào trong IPN Handler bịt kín triệt để lỗ hổng mất tiền thật này?',
      options: [
        'Chuyển thuật toán ký IPN từ HMAC-SHA256 sang RSA-4096 kèm ẩn toàn bộ trường giá sản phẩm trên giao diện React để khách không sửa được',
        'Đối chiếu `amount` và `currency` trong IPN khớp 100% với `order.amount` trong DB (trong cùng Transaction `FOR UPDATE`)',
        'Kiểm tra thêm header `Origin` và bật chính sách CORS chặt trên endpoint `/api/vnpay-ipn` để chỉ nhận yêu cầu từ cổng thanh toán',
        'Lưu tổng tiền đơn hàng vào Cookie `HttpOnly` lúc tạo đơn rồi so sánh trực tiếp với tham số trên `Return URL` khi khách quay lại',
      ],
      correctIndex: 1,
      explanation:
        'Xác minh đủ 4 điều kiện trong IPN là bắt buộc: (1) Chữ ký HMAC hợp lệ bằng `timingSafeEqual`, (2) Đơn hàng tồn tại, (3) Khớp 100% số tiền & đơn vị tiền tệ với DB, (4) Trạng thái đơn đang là `PENDING`.',
    },
    {
      id: 'm11-02-q3',
      kind: 'incident',
      context:
        'Vào ngày Sale 12.12, một số đơn hàng của shop được cộng điểm thành viên và xuất kho giao 2 lần cho cùng 1 giao dịch thanh toán! Kiểm tra log cho thấy máy chủ VNPay đã gửi 2 gói IPN giống hệt nhau cách nhau chỉ 12 mili-giây do mạng chập chờn — cả 2 thread Node.js đều đọc thấy `order.status === "PENDING"` cùng lúc rồi cùng chạy nhánh xác nhận đơn!',
      prompt: 'Nguyên nhân gốc rễ và cách sửa triệt để lỗi Race Condition này là gì?',
      options: [
        'Chèn độ trễ ngẫu nhiên `setTimeout(1000..3000)` ở đầu hàm IPN Handler để hai yêu cầu đến cùng lúc tự tách nhau ra và không đọc trùng dữ liệu',
        'Dùng ACID Transaction với `SELECT ... FOR UPDATE` (hoặc `UPDATE ... WHERE status = \'PENDING\'`) kèm `UNIQUE(gateway_tx_id)`',
        'Trả ngay lỗi HTTP `500` cho gói IPN thứ hai để cổng thanh toán tự động thu hồi lại giao dịch trùng lặp và hủy lệnh xuất kho lần hai',
        'Lưu tạm mã `order_id` vào biến `Set` trong RAM của từng tiến trình Node.js trước khi gọi Database để chặn các gói IPN đến quá sát nhau',
      ],
      correctIndex: 1,
      explanation:
        'Hai request song song đều có thể qua được lệnh `SELECT` thường trước khi request đầu kịp `UPDATE`. Dùng `SELECT ... FOR UPDATE` (hoặc `UPDATE ... WHERE status = PENDING` kiểm tra `rowCount === 1`) kết hợp `UNIQUE(gateway_tx_id)` khóa chặt Race Condition ngay ở tầng Database.',
    },
    {
      id: 'm11-02-q4',
      kind: 'single',
      prompt: 'Kiểu dữ liệu và mô hình lưu trữ nào là chuẩn mực vàng cho cơ sở dữ liệu tài chính/ví điện tử?',
      options: [
        'Cột `balance FLOAT` cập nhật trực tiếp bằng `UPDATE users SET balance = balance - amount` kết hợp lưu log văn bản ra file hệ thống',
        'Bảng Double-Entry Ledger bất biến dùng `BIGINT`/`DECIMAL(19,4)` sao cho tổng Nợ + Có mỗi giao dịch luôn bằng 0',
        'Lưu số dư dạng chuỗi `VARCHAR` đã định dạng sẵn kèm đơn vị tiền tệ trong bảng `users` rồi dùng hàm làm tròn hai chữ số thập phân',
        'Lưu toàn bộ sổ cái số dư trên cụm Redis in-memory không ghi ổ đĩa để đạt tốc độ xử lý cao nhất rồi sao lưu định kỳ mỗi cuối tuần',
      ],
      correctIndex: 1,
      explanation:
        'Kiểu `FLOAT`/`DOUBLE` gây sai số nhị phân (`0.1 + 0.2 !== 0.3`), còn cập nhật đè cột `balance` làm mất dấu vết kiểm toán. Double-Entry Ledger dùng `BIGINT` bất biến đảm bảo minh bạch 100% tới từng đồng.',
    },
    {
      id: 'm11-02-q5',
      kind: 'single',
      prompt: 'Để giải quyết **Dual-Write Problem** (vừa muốn cập nhật đơn `PAID` trong Postgres, vừa muốn bắn sự kiện sang Kafka để kho đóng gói mà không sợ DB thành công nhưng Kafka lỗi), mô hình chuẩn là gì?',
      options: [
        'Gửi sự kiện sang Kafka thành công trước rồi mới chạy lệnh `UPDATE orders SET status = \'PAID\'` trên PostgreSQL để đảm bảo kho luôn nhận được tin',
        'Transactional Outbox Pattern: ghi `outbox_events` trong cùng SQL Transaction cập nhật `orders`, rồi Relay/CDC đẩy sang Kafka',
        'Gọi song song `Promise.all([db.updateOrder(), kafka.sendEvent()])` trong IPN Handler rồi chạy lệnh hoàn tác nếu một trong hai nhánh ném ngoại lệ',
        'Bỏ hoàn toàn tầng Message Queue Kafka và gọi trực tiếp API kho vận cùng máy chủ SMTP ngay trong endpoint `/api/vnpay-ipn` trước khi trả `200 OK`',
      ],
      correctIndex: 1,
      explanation:
        'Ghi bảng `orders` và bảng `outbox_events` trong cùng 1 ACID Transaction đảm bảo cả hai cùng thành công hoặc cùng rollback, không bao giờ xảy ra cảnh khách đã trả tiền nhưng mất sự kiện xuất kho.',
    },
    {
      id: 'm11-02-q6',
      kind: 'single',
      prompt: 'Vai trò sống còn của quy trình **Đối soát cuối ngày (Reconciliation)** và job **`QueryDR`** trong hệ thống thanh toán là gì?',
      options: [
        'Tự động dọn dẹp các giao dịch cũ quá 24 giờ trong bảng `ledger_entries` và nén sao kê ngân hàng để tránh đầy dung lượng ổ cứng Database',
        '`QueryDR` cứu đơn `PENDING` lỡ IPN trong vài phút; Đối soát cuối ngày so khớp sổ cái với sao kê cổng để bắt mọi sai lệch',
        'Thay thế hoàn toàn bước xác minh chữ ký HMAC-SHA256 ở endpoint IPN nhằm giảm độ trễ xử lý giao dịch xuống dưới 50 mili-giây vào giờ cao điểm',
        'Chủ động hủy bỏ toàn bộ đơn hàng chưa nhận được `Return URL` sau 60 giây để giải phóng tồn kho ngay lập tức mà không cần đợi cổng thanh toán',
      ],
      correctIndex: 1,
      explanation:
        'IPN có thể rơi vào 0.1–0.5% lỗi mạng biên hoặc downtime ngắn; QueryDR tự chữa lành nhanh trong vài phút, còn Reconciliation là chốt chặn kiểm toán cuối cùng đảm bảo tiền thật trong ngân hàng khớp 100% với sổ sách.',
    },
  ],
  interview: [
    {
      question:
        'Nếu trong lúc xử lý IPN Webhook, bạn vừa muốn cập nhật đơn thành `PAID` trong Postgres vừa muốn gửi sự kiện sang Kafka để kho đóng gói và gửi email cho khách — làm sao tránh trường hợp DB đã commit `PAID` nhưng Kafka bị lỗi làm mất sự kiện đóng gói (Dual-Write Problem)?',
      answer:
        'Áp dụng **Transactional Outbox Pattern**: trong **CÙNG một SQL Transaction ACID** cập nhật `orders.status = \'PAID\'` và ghi 2 dòng vào `ledger_entries`, ta chèn thêm 1 bản ghi sự kiện `ORDER_PAID` (kèm `event_id` duy nhất) vào bảng `outbox_events` nằm ngay trong chính PostgreSQL đó. Vì chung 1 transaction, cả 3 cùng commit hoặc cùng rollback — không thể xảy ra chuyện DB đã `PAID` mà mất sự kiện! Sau đó một Relay Worker (hoặc Debezium CDC đọc WAL) lấy sự kiện từ `outbox_events` đẩy sang Kafka với cơ chế At-least-once retry, còn Consumer phía kho/email kiểm tra `event_id` để đảm bảo Idempotent.',
    },
    {
      question:
        'Tại sao các cổng thanh toán chuyên nghiệp (Stripe, MoMo, VNPay) yêu cầu tách bảng `orders` và bảng `payment_attempts`, và nếu khách bấm nút Thanh toán 2 lần liên tiếp thì Idempotency Key bảo vệ như thế nào?',
      answer:
        '1) **Tách `orders` và `payment_attempts`**: Một đơn hàng `#882` có thể có nhiều lần thử thanh toán thất bại (thẻ hết hạn, nhập sai OTP, đổi từ thẻ sang QR MoMo) trước khi thành công. Nếu gửi nguyên `order_id = 882` sang cổng cho mọi lần thử, cổng sẽ báo lỗi trùng mã giao dịch. Tách bảng `payment_attempts` giúp mỗi lần thử mang mã `attempt_id` duy nhất (`882-att-1`, `882-att-2`) để đối soát sạch sẽ.\n2) **Idempotency Key chống Double Submit**: Khi khách mở màn hình thanh toán, client tạo 1 UUID `Idempotency-Key` gắn cho phiên đó. Backend lưu key kèm kết quả phản hồi vào bảng `idempotency_keys (key UNIQUE, status, response_body)`. Nếu mạng lag làm khách bấm 2 lần gửi cùng key, request thứ 2 phát hiện key đang xử lý (`409 Conflict` / đợi) hoặc đã xong thì trả lại đúng `response_body` cũ mà KHÔNG tạo giao dịch trừ tiền thứ 2!',
    },
    {
      question:
        'Giả sử công ty bạn muốn xây ví điện tử nội bộ (khách nạp tiền, tiêu tiền, nhận hoàn tiền). Tại sao Senior Engineer từ chối thiết kế `UPDATE wallets SET balance = balance - 50000` mà bắt buộc dùng Double-Entry Ledger?',
      answer:
        'Có 4 lý do cốt lõi: (1) **Khả năng kiểm toán (Auditability)**: `UPDATE` ghi đè làm mất sạch lịch sử — khi cuối tháng lệch tiền, bạn không biết sai ở giao dịch nào; còn Double-Entry Ledger là append-only, lưu vĩnh viễn mọi bút toán Nợ/Có. (2) **Tự kiểm chứng toán học**: mọi giao dịch đều có tổng đại số bằng 0 (`SUM(amount) = 0`), dễ dàng phát hiện ngay bug tạo ra tiền ảo từ hư không. (3) **Xử lý đa bên sạch sẽ**: một giao dịch thực tế thường tách ra tiền gốc + phí cổng + thuế + chiết khấu — ghi kép hạch toán rõ ràng vào từng tài khoản (`ASSET`, `FEE`, `REVENUE`, `USER_WALLET`). (4) **Hoàn tiền / tranh chấp an toàn**: không bao giờ xóa dòng cũ mà ghi thêm cặp bút toán đảo ngược dấu.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc & máy trạng thái thanh toán cho sàn bán vé sự kiện Flash Sale (20.000 vé)',
    brief: `Bạn thiết kế luồng mua vé ca nhạc thanh toán qua cổng QR (VNPay/MoMo), giữ ghế tối đa 10 phút trong lúc chờ khách quét mã.
Hãy trình bày chi tiết 4 phần:
1) Sơ đồ máy trạng thái đơn hàng (\`RESERVED → PAID / EXPIRED / PAID_AFTER_EXPIRE → REFUNDED\`) và cách lưu Double-Entry Ledger cho mỗi vé bán ra (bao gồm phí cổng 1%).
2) Luồng xử lý IPN Webhook đủ 5 bước (HMAC timing-safe, khóa hàng \`SELECT ... FOR UPDATE\`, khớp số tiền \`BIGINT\`, Idempotency, Transactional Outbox trả \`200 OK\` trong < 200ms).
3) Cách giải quyết triệt để tình huống biên phút 09:59: khách vừa quét mã ở giây cuối thì cron job nhả ghế ở phút 10:00, rồi IPN báo trừ tiền thành công ở phút 10:01!
4) Quy trình QueryDR & Đối soát cuối ngày lúc 0h để đảm bảo 20.000 vé không lệch 1 đồng nào.`,
    rubric: [
      '25% Máy trạng thái 1 chiều chặt chẽ + Thiết kế Double-Entry Ledger (BIGINT, tổng Nợ + Có = 0)',
      '25% IPN Handler đủ 5 lớp bảo vệ + Transactional Outbox giữ độ trễ phản hồi IPN < 200ms',
      '25% Xử lý thuyết phục bài toán biên phút 09:59 (hạn QR cổng 8 phút < hạn giữ ghế nội bộ 11 phút + gọi QueryDR trước khi nhả + nhánh PAID_AFTER_EXPIRE → Auto-Refund)',
      '25% Cơ chế tự chữa lành QueryDR và Batch Đối soát sao kê T+0 lúc 0h có cảnh báo sai lệch',
    ],
    sampleSolution: `### 1) Payment State Machine & Double-Entry Ledger
- **State Machine 1 chiều:** \`RESERVED\` (giữ ghế 11 phút) → \`PAID\` (IPN/QueryDR xác nhận) | \`EXPIRED\` (hết hạn & QueryDR báo chưa trả, nhả ghế) | \`PAID_AFTER_EXPIRE\` (IPN trễ về sau khi ghế đã bán cho người khác) → \`REFUNDING\` → \`REFUNDED\`.
- **Double-Entry Ledger (\`BIGINT\` VND, vé 1.000.000đ, phí cổng 1% = 10.000đ):**
  - \`ASSET:VNPAY_SETTLEMENT\`: \`+990000\`
  - \`EXPENSE:GATEWAY_FEE\`: \`+10000\`
  - \`REVENUE:TICKET_SALES\`: \`-1000000\`
  - Tổng 3 bút toán = \`0\`, gắn \`idempotency_key = gateway_tx_id\` (UNIQUE) nên tuyệt đối không ghi đúp.

### 2) IPN Handler 5 lớp (< 200ms)
1. Xác minh \`HMAC-SHA256\` bằng \`crypto.timingSafeEqual\`; sai trả ngay \`RspCode: 97\`.
2. Mở ACID Transaction với \`SELECT * FROM orders WHERE id = $1 FOR UPDATE\`.
3. Kiểm tra \`BigInt(ipnAmount) === BigInt(order.amount_vnd)\`; lệch trả \`RspCode: 04\`.
4. Nếu \`status === 'PAID'\` → trả ngay \`RspCode: 02\` (Idempotent, không phát hành vé lần 2).
5. Nếu \`status === 'RESERVED'\` → cập nhật \`PAID\`, chèn 3 dòng Ledger và chèn \`TICKET_PAID\` vào \`outbox_events\`, commit rồi trả \`200 OK { RspCode: "00" }\`. Worker nền đọc Outbox sinh mã QR vé + gửi email bất đồng bộ.

### 3) Chống bẫy biên phút 09:59
- Đặt thời hạn hết hiệu lực mã QR trên cổng VNPay/MoMo là **8 phút** (ngắn hơn hẳn 3 phút so với hạn giữ ghế nội bộ **11 phút**).
- Lúc phút 11:00, trước khi cron job chuyển đơn sang \`EXPIRED\` để nhả ghế, bắt buộc gọi API \`QueryDR\` kiểm tra lần cuối với cổng thanh toán.
- Nếu vẫn gặp trường hợp cực hiếm IPN báo \`PAID\` trễ sau khi ghế đã bị nhả bán cho người khác: chuyển đơn sang \`PAID_AFTER_EXPIRE\`, ghi bút toán \`LIABILITY:CUSTOMER_REFUND\`, tự động gọi API Refund của cổng và nhắn tin xin lỗi + tặng voucher cho khách.

### 4) QueryDR & Đối soát cuối ngày (0h)
- **QueryDR (mỗi 3 phút):** Quét các đơn \`RESERVED\` quá 5 phút chưa có IPN để chủ động đồng bộ trạng thái.
- **Batch Đối soát 0h:** Kéo file sao kê T+0 (SFTP/API) từ cổng thanh toán, đối chiếu 2 chiều với bảng \`ledger_entries\` theo \`gateway_tx_id\` và \`amount_vnd\`. Mọi giao dịch thuộc nhóm *Có ở Cổng nhưng thiếu ở Shop*, *Có ở Shop nhưng thiếu ở Cổng* hoặc *Lệch số tiền* lập tức bắn cảnh báo P0 lên Slack/PagerDuty cho đội Ops & Kế toán xử lý trong ngày T+1.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Nếu khách mở cùng lúc 2 tab trình duyệt cho cùng 1 giỏ hàng: Tab A quét QR VNPay thành công, còn Tab B cùng lúc bấm thanh toán qua MoMo cũng thành công — hệ thống của bạn xử lý ra sao để không thất thoát tiền của khách?',
      expectedPoints:
        'Đây là tình huống thanh toán trùng đa cổng (Cross-gateway Duplicate Payment). Nhờ khóa hàng `SELECT ... FOR UPDATE` trên bảng `orders`, IPN đầu tiên (VNPay) chuyển đơn `PENDING → PAID` thành công và ghi nhận `paid_attempt_id = vnpay_1`. Khi IPN thứ hai (MoMo) tới thấy đơn đã `PAID` nhưng với một `gateway_tx_id` **KHÁC** (không phải retry của VNPay!), hệ thống tuyệt đối không lờ đi: ghi nhận bút toán `OVERPAYMENT / DUPLICATE_PAYMENT` vào Ledger và tự động kích hoạt API Refund hoàn lại 100% tiền cho giao dịch MoMo kèm thông báo rõ cho khách!',
    },
    {
      role: 'Security Lead',
      question:
        'Tại sao khóa bí mật ký HMAC (`VNPAY_HASH_SECRET`) TUYỆT ĐỐI không được đưa vào mã nguồn React / App Mobile, và ngoài HMAC bạn cần thêm lớp phòng thủ nào cho endpoint `/api/vnpay-ipn`?',
      expectedPoints:
        'Mọi mã nguồn chạy trên trình duyệt hay APK/IPA đều có thể bị dịch ngược trong vài chục giây — lộ `HASH_SECRET` đồng nghĩa kẻ gian tự ký được IPN hợp lệ mua sạch hàng với giá 0 đồng. Ngoài việc giữ bí mật 100% ở Secret Manager phía Backend và dùng `timingSafeEqual`, cần bổ sung phòng thủ theo chiều sâu (Defense in Depth): (1) **IP Allow-list** chỉ cho phép dải IP chính thức của VNPay/MoMo gọi vào `/api/vnpay-ipn`, (2) **Chống Replay Attack** bằng kiểm tra timestamp/nonce và `UNIQUE(gateway_tx_id)`, (3) **Rotation khóa bí mật** định kỳ và không bao giờ ghi `HASH_SECRET` hay thông tin thẻ vào log.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Vào lúc 0h ngày Mega Sale, lượng IPN đổ về tăng gấp 30 lần khiến Database đạt 95% CPU và endpoint `/api/vnpay-ipn` bắt đầu phản hồi chậm 6 giây. Bạn ứng phó khẩn cấp thế nào và thiết kế lại ra sao để không lặp lại?',
      expectedPoints:
        'Khi IPN chậm > 5 giây, cổng thanh toán sẽ timeout và retry dồn dập tạo vòng xoáy tự đánh sập (Retry Storm). Ứng phó & thiết kế lại: (1) Tách **Connection Pool riêng** cho đường IPN để không bị các API tìm kiếm/duyệt sản phẩm chiếm hết kết nối DB; (2) Đảm bảo IPN Handler chỉ chạy đúng 1 transaction siêu gọn (< 150ms), tuyệt đối không chạy báo cáo/email/xuất kho đồng bộ; (3) Nếu DB quá tải cực đoan, đặt **Ingestion Queue** phía trước (verify HMAC ở Edge/API nhẹ rồi đẩy raw IPN vào SQS/Kafka và trả OK theo hợp đồng cổng nếu được phép, hoặc bật Read Replica gánh toàn bộ tải đọc `Return URL` polling để dành 100% Primary DB cho ghi IPN!).',
    },
  ],
};
