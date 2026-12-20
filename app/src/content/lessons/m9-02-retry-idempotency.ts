import type { Lesson } from '../../types';

export const m9_02_retry_idempotency: Lesson = {
  slug: 'm9-02-retry-idempotency',
  module: 9,
  order: 2,
  code: '9.2',
  title: 'Timeout, Retry, Backoff & Idempotency',
  subtitle: 'Làm chủ Connect vs Read Timeout, chặn đứng cơn bão Retry Storm bằng Exponential Backoff + Jitter, và bảo vệ lệnh chuyển khoản không bao giờ trừ tiền 2 lần nhờ Idempotency-Key.',
  minutes: 20,
  level: 'advanced',
  simulator: 'retry-idempotency',
  outcomes: [
    'Phân biệt Connect Timeout và Read Timeout, biết vì sao KHÔNG bao giờ để timeout vô hạn',
    'Giải thích cơ chế gây sập dây chuyền của Retry Storm (Thundering Herd) và cách hóa giải bằng Exponential Backoff + Jitter',
    'Thiết kế API thanh toán an toàn với `Idempotency-Key` lưu trong Database/Redis để chống trừ tiền 2 lần',
    'Phân biệt lỗi nào NÊN retry (503, 429, timeout mạng) và lỗi nào TUYỆT ĐỐI KHÔNG retry (400, 401, 403, 422)',
  ],
  nodes: [
    { id: 'app', kind: 'phone', label: 'App Chuyển tiền', sublabel: 'Idempotency-Key: k_881', x: 140, y: 230 },
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Timeout: 3s', x: 400, y: 230 },
    { id: 'pay', kind: 'server', label: 'Payment Service', sublabel: 'Kiểm tra khóa chống lặp', x: 640, y: 230 },
    { id: 'db', kind: 'db', label: 'Ledger DB', sublabel: 'Bảng idempotency_keys', x: 860, y: 230 },
  ],
  edges: [
    { from: 'app', to: 'gw', label: 'POST /transfer' },
    { from: 'gw', to: 'pay', label: 'Chuyển tiếp' },
    { from: 'pay', to: 'db', label: 'Transaction ACID' },
  ],
  steps: [
    {
      title: 'Thảm họa 1: Không đặt Timeout → treo sạch luồng xử lý!',
      shortTitle: 'Thiếu Timeout',
      phase: 'problem',
      body: 'Payment Service gặp sự cố treo 5 phút. Vì API Gateway quên đặt **Read Timeout**, hàng nghìn request cứ đứng chờ mãi → cạn kiệt toàn bộ Thread Pool / Connection Pool, kéo sập luôn cả các API đăng nhập hay xem số dư vốn không hề liên quan!',
      visibleNodes: ['app', 'gw', 'pay'],
      highlight: ['gw', 'pay'],
      packets: [
        { from: 'app', to: 'gw', type: 'request', label: 'POST /transfer' },
        { from: 'gw', to: 'pay', type: 'request', label: 'Chờ vô hạn...' },
        { from: 'pay', to: 'gw', type: 'lost', label: 'Treo 300s (cạn Thread!)' },
      ],
      metrics: { 'Read Timeout': 'Không đặt (∞)', 'Hậu quả': 'Sập dây chuyền (Cascading Failure)' },
    },
    {
      title: 'Thảm họa 2: Retry ngây thơ → Cơn bão Retry Storm!',
      shortTitle: 'Retry Storm',
      phase: 'problem',
      body: 'Khi 10.000 app đồng loạt nhận lỗi `503` rồi lập tức gọi lại sau đúng 1 giây, lưu lượng bắn vào server đang thoi thóp tăng vọt gấp **3–5 lần** đúng một nhịp — như đạp thêm vào người đang ngã khiến server không bao giờ hồi phục được!',
      visibleNodes: ['app', 'gw', 'pay'],
      highlight: ['app', 'pay'],
      packets: [
        { from: 'app', to: 'gw', type: 'error', label: '10k app retry cùng lúc!' },
        { from: 'gw', to: 'pay', type: 'error', label: '30.000 req/s (Quá tải!)' },
        { from: 'pay', to: 'gw', type: 'error', label: '503 Service Unavailable' },
      ],
      metrics: { 'Tải ban đầu': '10k req/s', 'Sau Retry đồng loạt': '40k req/s (Sập hẳn!)' },
    },
    {
      title: 'Giải pháp 1: Exponential Backoff + Full Jitter',
      shortTitle: 'Backoff+Jitter',
      phase: 'solution',
      body: 'Thay vì thử lại ngay, mỗi lần thất bại client **tăng gấp đôi thời gian chờ** (1s → 2s → 4s, có trần max 30s) VÀ cộng thêm **Jitter (độ lệch ngẫu nhiên)** để trải đều 10.000 client ra nhiều thời điểm khác nhau, cho server thời gian thở và phục hồi!',
      visibleNodes: ['app', 'gw', 'pay'],
      highlight: ['app'],
      packets: [
        { from: 'app', to: 'gw', type: 'event', label: 'Lần 1 chờ ngẫu nhiên 0.7s' },
        { from: 'app', to: 'gw', type: 'event', label: 'Lần 2 chờ ngẫu nhiên 2.4s' },
        { from: 'gw', to: 'pay', type: 'request', label: 'Lưu lượng trải đều, êm ái' },
      ],
      metrics: { 'Công thức': 'random(0, min(cap, base × 2ⁿ))', 'Số lần tối đa': '3–5 lần' },
    },
    {
      title: 'Thảm họa 3: Đã trừ tiền ở Server nhưng rớt mạng lúc trả response!',
      shortTitle: 'Trừ tiền 2 lần',
      phase: 'problem',
      body: 'Khách bấm chuyển 500.000đ. Server trừ tiền xong trong DB, nhưng đúng lúc gửi `200 OK` về điện thoại thì vào thang máy rớt mạng! App bị Read Timeout tưởng chưa thành công nên tự **Retry** → nếu không có bảo vệ, khách bị trừ thành **1.000.000đ**!',
      visibleNodes: ['app', 'gw', 'pay', 'db'],
      highlight: ['pay', 'db'],
      packets: [
        { from: 'pay', to: 'db', type: 'event', label: 'Lần 1: Trừ 500k (ĐÃ XONG!)' },
        { from: 'gw', to: 'app', type: 'lost', label: '200 OK bị rớt trong thang máy' },
        { from: 'app', to: 'pay', type: 'error', label: 'Lần 2 (Retry): Trừ thêm 500k!!' },
      ],
      metrics: { 'Số tiền muốn chuyển': '500.000đ', 'Thực tế bị trừ': '1.000.000đ (Thảm họa!)' },
    },
    {
      title: 'Giải pháp 2: `Idempotency-Key` — Thử lại 10 lần vẫn chỉ trừ ĐÚNG 1 lần',
      shortTitle: 'Idempotency',
      phase: 'solution',
      body: 'App sinh 1 UUID duy nhất cho giao dịch (`Idempotency-Key: k_881`) và giữ nguyên mã đó ở mọi lần Retry. Server kiểm tra bảng `idempotency_keys` trong cùng transaction DB: nếu thấy `k_881` đã xử lý rồi → **không trừ tiền lại**, chỉ trả về đúng kết quả `200 OK` đã lưu trước đó!',
      visibleNodes: ['app', 'gw', 'pay', 'db'],
      highlight: ['pay', 'db'],
      packets: [
        { from: 'app', to: 'pay', type: 'request', label: 'Retry kèm Key: k_881' },
        { from: 'pay', to: 'db', type: 'request', label: 'SELECT k_881 → Đã PAID!' },
        { from: 'pay', to: 'app', type: 'response', label: '200 OK (Trả kết quả cũ, KHÔNG trừ lại)' },
      ],
      metrics: { 'Số lần gọi API': '3 lần', 'Số lần trừ tiền': 'ĐÚNG 1 LẦN!' },
    },
    {
      title: 'Tóm tắt: Bộ tứ vàng cho hệ thống phân tán tin cậy',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Mạng luôn có thể rớt bất kỳ lúc nào. Mọi lời gọi HTTP quan trọng đều phải có: **(1) Connect + Read Timeout chặt**, **(2) Retry có giới hạn với Backoff + Jitter**, **(3) Chỉ retry lỗi tạm thời**, và **(4) `Idempotency-Key`** cho mọi thao tác ghi/thanh toán.',
      visibleNodes: ['app', 'gw', 'pay', 'db'],
      highlight: ['app', 'pay', 'db'],
      packets: [
        { from: 'app', to: 'pay', type: 'request', label: 'Timeout + Backoff + Key' },
        { from: 'pay', to: 'app', type: 'response', label: 'An toàn tuyệt đối' },
      ],
      metrics: { 'Thử ngay': 'Retry & Idempotency Sim ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Trong hệ thống phân tán, khi không nhận được phản hồi sau Timeout, client rơi vào trạng thái bất định: server có thể chưa nhận được request, đang xử lý dở, hoặc ĐÃ XỬ LÝ XONG nhưng gói tin trả về bị mất. Hiểu rõ Timeout, Backoff và Idempotency là ranh giới giữa hệ thống demo và hệ thống chạy tiền thật.',
    beginnerAnalogy: {
      headline: 'Idempotency giống hệt nút "Gọi thang máy" — bấm 10 lần thang máy vẫn chỉ đón bạn 1 lần!',
      story:
        '- Khi bạn đứng trước thang máy đang vội, bạn bấm nút mũi tên lên **5 lần liên tiếp**. Thang máy không hề gửi 5 chiếc buồng thang khác nhau tới đón bạn — nó vẫn chỉ làm đúng 1 việc: đưa thang tới tầng của bạn. Đó chính là tính **Lũy đẳng (Idempotent)**!\n- Ngược lại, nút "Ném 1 đồng xu vào máy bán nước" là **không lũy đẳng** nếu thiếu mã giao dịch: bấm 2 lần là mất 2 đồng.\n- Muốn lệnh chuyển tiền an toàn như nút thang máy, ta dán thêm **mã số hóa đơn duy nhất (`Idempotency-Key`)** lên mỗi tờ lệnh. Thu ngân nhìn thấy mã hóa đơn `#881` đã đóng dấu "ĐÃ CHI" rồi thì dù bạn có đưa lại tờ lệnh 5 lần, cô ấy chỉ đưa lại biên lai cũ chứ tuyệt đối không rút thêm tiền trong két!',
      mapping: [
        { realLife: 'Đợi quá 10 giây không thấy ai bắt máy thì cúp', techConcept: 'Connect / Read Timeout', meaning: 'Giới hạn thời gian chờ thiết lập kết nối và chờ nhận dữ liệu phản hồi.' },
        { realLife: 'Gọi lại sau 2s, rồi 5s, rồi 11s (mỗi người lệch nhau vài giây)', techConcept: 'Exponential Backoff + Jitter', meaning: 'Tăng giãn cách theo hàm mũ kèm độ lệch ngẫu nhiên để tránh nghẽn tổng đài.' },
        { realLife: 'Mã hóa đơn duy nhất dán trên tờ lệnh chuyển tiền', techConcept: '`Idempotency-Key` (UUID)', meaning: 'Định danh duy nhất cho 1 ý định giao dịch giúp server phát hiện và bỏ qua request trùng lặp.' },
      ],
    },
    sections: [
      {
        heading: 'Lỗi nào ĐƯỢC PHÉP Retry vs TUYỆT ĐỐI KHÔNG Retry?',
        paragraphs: [
          'Retry bừa bãi với lỗi logic từ phía người dùng chỉ làm tốn tài nguyên vô ích và làm lộ log rác:',
        ],
        table: {
          headers: ['Tình huống / Mã lỗi', 'Có nên Retry?', 'Lý do & Cách xử lý'],
          rows: [
            ['`400 Bad Request` / `422 Unprocessable`', '**KHÔNG**', 'Dữ liệu đầu vào sai — gửi lại 100 lần vẫn sai 100 lần.'],
            ['`401 Unauthorized` / `403 Forbidden`', '**KHÔNG**', 'Thiếu quyền/sai token (chỉ gọi refresh token 1 lần nếu là 401 hết hạn).'],
            ['`408` / `502` / `503` / `504` / Network Timeout', '**CÓ**', 'Lỗi hạ tầng tạm thời → Retry với Exponential Backoff + Jitter (tối đa 3–5 lần).'],
            ['`429 Too Many Requests`', '**CÓ (có điều kiện)**', 'Tôn trọng đúng thời gian trong header `Retry-After` server trả về.'],
            ['`POST /payments` bị Timeout', '**CHỈ KHI CÓ `Idempotency-Key`**', 'Không có khóa chống lặp mà retry lệnh thanh toán = thảm họa trừ tiền kép!'],
          ],
        },
      },
      {
        heading: 'Cài đặt `Idempotency-Key` chuẩn Production bằng SQL Transaction',
        paragraphs: [
          'Để chống 2 request trùng nhau chạy ĐỒNG THỜI (race condition trong cùng 1 mili-giây), khóa `idempotency_key` phải có ràng buộc `UNIQUE` trong chính Database xử lý giao dịch:',
        ],
        code: {
          language: 'sql',
          caption: 'Luồng xử lý nguyên tử (Atomic) với UNIQUE constraint trên idempotency_key',
          content: `-- 1. Bắt đầu Transaction
BEGIN;

-- 2. Thử chèn khóa mới (nếu trùng key sẽ bị UNIQUE constraint chặn ngay!)
INSERT INTO idempotency_keys (key, user_id, status, created_at)
VALUES ('k_881', 42, 'IN_PROGRESS', NOW())
ON CONFLICT (key) DO NOTHING;

-- Nếu INSERT không thêm được dòng nào:
--   • Nếu status = 'COMPLETED' → trả thẳng saved_response (200 OK)
--   • Nếu status = 'IN_PROGRESS' → trả 409 Conflict (đang xử lý, thử lại sau)

-- 3. Trừ tiền & ghi sổ cái (trong CÙNG transaction!)
UPDATE accounts SET balance = balance - 500000 WHERE user_id = 42 AND balance >= 500000;
UPDATE idempotency_keys SET status = 'COMPLETED', saved_response = '{"txId":"tx_99"}' WHERE key = 'k_881';

COMMIT;`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Retry Amplification giữa nhiều tầng Microservices',
        scenario: 'Frontend retry 3 lần → Gateway retry 3 lần → Service A retry 3 lần → Service B retry 3 lần.',
        impact: 'Chỉ 1 cú bấm chuột bị chậm đã nhân lên thành **3 × 3 × 3 × 3 = 81 request** đánh sập tầng Database ở đáy!',
        mitigation: 'Chỉ retry ở **1 tầng duy nhất** (thường là tầng gần client nhất), áp dụng **Retry Budget** (tổng lưu lượng retry không vượt quá 10% tải thường) và truyền deadline (`X-Request-Deadline`) xuyên suốt các tầng.',
      },
      {
        title: 'Tái sử dụng cùng một `Idempotency-Key` với số tiền khác nhau',
        scenario: 'Client có bug: giao dịch 1 chuyển 100k dùng key `k_881`, giao dịch 2 chuyển 500k lại gửi nhầm vẫn là key `k_881`.',
        impact: 'Nếu server không đối chiếu nội dung payload, server trả về kết quả thành công của đơn 100k khiến khách tưởng đã chuyển 500k!',
        mitigation: 'Lưu kèm **SHA-256 hash của request body** cạnh `idempotency_key`. Nếu key trùng nhưng payload hash khác → trả ngay lỗi `422 Unprocessable Entity` cảnh báo client!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Đặt Timeout cho HTTP Client (Axios / Fetch / Go net/http)',
        junior: 'Gọi `fetch(url)` hoặc `http.Get(url)` với cấu hình mặc định (timeout = vô hạn hoặc quá dài 2 phút).',
        senior: 'Luôn cấu hình tách bạch **Connect Timeout** (1–2s), **Read Timeout** (theo p99 × 2–3, ví dụ 3–5s) và **Total Request Budget** để giải phóng tài nguyên kịp thời.',
      },
      {
        topic: 'Chống bấm đúp nút "Thanh toán"',
        junior: 'Chỉ disable nút bấm trên giao diện React/Mobile sau khi click là tưởng xong.',
        senior: 'Disable nút chỉ là cải thiện UX; ở tầng mạng vẫn có thể đúp do retry, proxy hoặc khách bấm lại khi rớt mạng → **bắt buộc bảo vệ bằng `Idempotency-Key` ở Backend + UNIQUE constraint ở DB**.',
      },
    ],
    myths: [
      {
        myth: 'HTTP `POST` là không thể nào làm cho Idempotent được.',
        truth: 'Theo đặc tả HTTP mặc định thì `GET`, `PUT`, `DELETE` có tính idempotent còn `POST` thì không. Tuy nhiên trong thực tế (Stripe, VNPay, Adyen), chúng ta biến `POST /charges` thành **hoàn toàn Idempotent** bằng cách đính kèm header `Idempotency-Key` theo chuẩn IETF draft.',
      },
    ],
    references: [
      { label: 'AWS Architecture Blog — Timeouts, Retries and Backoff with Jitter', url: 'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/' },
      { label: 'Stripe Engineering — Designing robust and predictable APIs with idempotency', url: 'https://stripe.com/blog/idempotency' },
    ],
  },
  realWorld: [
    {
      app: 'MoMo / Vietcombank / Stripe',
      tag: 'Idempotency-Key',
      title: 'Tại sao thanh toán trong hầm gửi xe chập chờn không bị trừ tiền 2 lần?',
      story:
        'Ngay khi bạn mở màn hình xác nhận giao dịch trên MoMo hoặc app ngân hàng, app đã tạo sẵn một `requestId` / `Idempotency-Key` duy nhất (UUIDv4) gắn với đơn hàng đó. Dù sóng 4G trong hầm rớt khiến app tự gửi lại 3 lần hay bạn bấm "Thử lại", cổng thanh toán đối chiếu đúng `requestId` đó trong sổ cái để đảm bảo tiền chỉ bị khấu trừ đúng 1 lần duy nhất.',
      takeaway: 'Khóa `Idempotency-Key` phải được sinh ở phía Client **trước lần gửi đầu tiên** và giữ nguyên cho các lần retry của cùng 1 hành động.',
    },
  ],
  lab: {
    folderPath: 'labs/m9-02-idempotency-key',
    summary: 'Tương tác trực tiếp trên bộ mô phỏng **Retry & Idempotency** (Tab ④) để xem sự khác biệt giữa có/không có Idempotency-Key khi rớt mạng, sau đó test công thức Backoff + Jitter bằng Node.js.',
    tools: ['Retry & Idempotency Simulator', 'Terminal', 'Node.js'],
    steps: [
      {
        title: 'Mô phỏng rớt gói response khi chuyển tiền',
        instruction: 'Mở Tab ④ (Simulator), tắt `Idempotency-Key` rồi kích hoạt kịch bản "Response bị mất trên đường về" → quan sát tài khoản bị trừ tiền 2 lần. Sau đó bật `Idempotency-Key` và chạy lại để thấy số dư được bảo vệ.',
      },
      {
        title: 'Chạy thử hàm tính Exponential Backoff + Full Jitter',
        instruction: 'Chạy đoạn script ngắn sau để thấy 5 client cùng lỗi được phân tán thời điểm gọi lại ra sao.',
        command: 'node -e "for(let c=1;c<=5;c++){const delays=[0,1,2,3].map(a=>Math.round(Math.random()*Math.min(10000,500*2**a)));console.log(\'Client \'+c+\':\',delays.map(d=>d+\'ms\').join(\' -> \'));}"',
        expectedOutput: 'Mỗi client có chuỗi độ trễ tăng dần nhưng hoàn toàn lệch pha nhau (ví dụ: 312ms -> 840ms -> 1520ms -> 3890ms).',
      },
    ],
    reflectionQuestions: [
      'Tại sao khóa `Idempotency-Key` nên có thời gian hết hạn (TTL, ví dụ 24h–7 ngày) thay vì giữ mãi mãi trong Redis?',
      'Nếu Request 1 với `Idempotency-Key: k_1` vẫn đang chạy dở (chưa commit DB) mà Request 2 cùng key `k_1` bay tới, server nên trả mã HTTP nào?',
    ],
  },
  quiz: [
    {
      id: 'm9-02-q1',
      kind: 'single',
      prompt: 'Sự khác biệt chính giữa **Connect Timeout** và **Read Timeout** là gì?',
      options: [
        'Connect Timeout là thời gian tối đa để thiết lập kết nối TCP/TLS; Read Timeout là thời gian tối đa chờ server gửi dữ liệu phản hồi sau khi đã kết nối',
        'Connect Timeout chỉ dùng cho GET; Read Timeout chỉ dùng cho POST',
        'Hai loại này hoàn toàn giống nhau, chỉ khác tên gọi',
        'Read Timeout chỉ áp dụng cho trình duyệt, không có trên Backend',
      ],
      correctIndex: 0,
      explanation: 'Connect Timeout bắt lỗi server chết/rớt mạng ngay khi bắt tay TCP; Read Timeout bắt lỗi server nhận được request nhưng xử lý quá chậm hoặc bị treo.',
    },
    {
      id: 'm9-02-q2',
      kind: 'single',
      prompt: 'Tại sao phải cộng thêm **Jitter (độ lệch ngẫu nhiên)** vào thuật toán Exponential Backoff?',
      options: [
        'Để mã hóa gói tin an toàn hơn',
        'Để tránh hàng nghìn client cùng bị lỗi đồng loạt retry tại đúng 1 thời điểm (Thundering Herd / Retry Storm)',
        'Để giảm kích thước JSON',
        'Để bỏ qua bước kiểm tra TLS',
      ],
      correctIndex: 1,
      explanation: 'Nếu chỉ tăng 1s → 2s → 4s giống hệt nhau ở mọi client, chúng vẫn tạo ra những đợt sóng lưu lượng đồng bộ đánh sập server đang hồi phục. Jitter trải đều các đợt gọi lại.',
    },
    {
      id: 'm9-02-q3',
      kind: 'incident',
      context: 'App đặt đồ ăn gọi `POST /orders` bị timeout ở giây thứ 3 nên tự động retry 2 lần nữa. Kết quả là khách nhận được 3 đơn hàng y hệt nhau và bị trừ tiền 3 lần!',
      prompt: 'Nguyên nhân gốc rễ và cách khắc phục chuẩn nhất là gì?',
      options: [
        'Đổi phương thức từ POST sang GET để tạo đơn',
        'Thiếu cơ chế Idempotency — cần Client gửi `Idempotency-Key` duy nhất cho mỗi ý định đặt hàng và Server lưu/khóa key này trong DB transaction',
        'Tăng timeout lên 10 phút',
        'Xóa hoàn toàn cơ chế retry ở mọi nơi trong hệ thống',
      ],
      correctIndex: 1,
      explanation: 'Timeout không có nghĩa là server chưa xử lý. Dùng `Idempotency-Key` kèm UNIQUE constraint trong DB đảm bảo retry bao nhiêu lần cũng chỉ tạo đúng 1 đơn và trừ tiền 1 lần.',
    },
    {
      id: 'm9-02-q4',
      kind: 'single',
      prompt: 'Mã trạng thái HTTP nào sau đây **KHÔNG NÊN** tự động retry?',
      options: ['503 Service Unavailable', '504 Gateway Timeout', '400 Bad Request', '429 Too Many Requests (sau khi đợi Retry-After)'],
      correctIndex: 2,
      explanation: '`400 Bad Request` là lỗi sai định dạng dữ liệu từ phía client; gửi lại y nguyên sẽ tiếp tục nhận 400 mãi mãi.',
    },
    {
      id: 'm9-02-q5',
      kind: 'single',
      prompt: 'Ai phải là bên sinh ra giá trị `Idempotency-Key`?',
      options: [
        'Database tự tăng (AUTO_INCREMENT)',
        'Load Balancer tự gắn ngẫu nhiên cho mỗi HTTP request đi qua',
        'Client (App/Frontend) sinh 1 lần cho mỗi hành động/đơn hàng của user và gửi lại đúng key đó trong các lần retry',
        'DNS Server sinh ra khi phân giải tên miền',
      ],
      correctIndex: 2,
      explanation: 'Nếu Server hay Load Balancer tự sinh key cho mỗi request đến, thì lần retry thứ 2 sẽ có key mới tinh và vẫn tạo ra giao dịch trùng lặp!',
    },
  ],
  interview: [
    {
      question: 'Nếu Request 1 và Request 2 mang cùng `Idempotency-Key` đến 2 instance server khác nhau vào CÙNG một mili-giây, làm sao tránh cả hai cùng kiểm tra thấy "chưa có" rồi cùng trừ tiền?',
      answer:
        'Không được dùng kiểu kiểm tra rời rạc `SELECT` rồi mới `INSERT` ở tầng ứng dụng (lỗi TOCTOU race condition). Phải dựa vào cơ chế nguyên tử của DB/Redis: đặt **UNIQUE constraint** lên cột `idempotency_key` trong cùng SQL transaction trừ tiền (hoặc dùng `SET key value NX EX 60` trong Redis làm khóa phân tán trước khi vào DB transaction). Chỉ đúng 1 request thắng khóa, request kia nhận `409 Conflict` hoặc chờ đọc kết quả đã lưu.',
    },
  ],
  deliverable: {
    title: 'Thiết kế chính sách Timeout, Retry & Idempotency cho API `POST /v1/transfers`',
    brief: `Bạn thiết kế luồng gọi từ App Mobile → API Gateway → Payment Service → Core Banking DB:
1) Đặt giá trị Connect Timeout và Read Timeout hợp lý cho từng chặng (biết p99 của Core Banking là 600ms).
2) Quy định rõ điều kiện Retry (mã lỗi nào retry, công thức Backoff + Jitter, số lần tối đa).
3) Mô tả cấu trúc bảng \`idempotency_keys\` và cách xử lý 3 trạng thái: Chưa có, Đang chạy (\`IN_PROGRESS\`), Đã xong (\`COMPLETED\`).`,
    rubric: [
      '30% Timeout hợp lý (Gateway timeout > Payment timeout > DB timeout, tránh tầng ngoài ngắn hơn tầng trong một cách vô lý)',
      '35% Chính sách Retry chặt chẽ (chỉ retry 5xx/timeout/429, có Exponential Backoff + Jitter, không retry 4xx)',
      '35% Thiết kế Idempotency xử lý được cả race condition (`IN_PROGRESS` → 409) và kiểm tra `request_hash` chống tái sử dụng key sai payload',
    ],
    sampleSolution: `- **1) Timeout theo tầng:** DB query timeout: \`1.5s\` → Payment Service gọi đối tác: Connect \`1s\`, Read \`2.5s\` → Gateway: \`4s\` → App Mobile: \`6s\`.\n- **2) Chính sách Retry:** Chỉ retry ở App Mobile với lỗi mạng/timeout/\`502\`/\`503\`/\`504\`. Tối đa 3 lần; Backoff = \`random(0, min(8000, 500 × 2ⁿ))\` ms.\n- **3) Bảng \`idempotency_keys\`:** \`(key UNIQUE, user_id, request_hash, status, http_code, response_body, expires_at)\`.\n  - Chưa có: \`INSERT\` status \`IN_PROGRESS\` trong DB transaction.\n  - Đang chạy (\`IN_PROGRESS\`): trả \`409 Conflict\` kèm \`Retry-After: 1\`.\n  - Đã xong (\`COMPLETED\`): kiểm tra \`request_hash\` khớp → trả nguyên \`http_code\` + \`response_body\` cũ; không khớp → trả \`422\`.`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao nếu Payment Service đang bị quá tải nặng (tỷ lệ lỗi 80%), tiếp tục retry ở 100% client có thể làm tình hình tồi tệ hơn dù đã có Jitter?',
      expectedPoints: 'Dù có Jitter, retry vẫn nhân tổng lượng request lên 3–4 lần khi hệ thống đang chết. Cần kết hợp thêm **Circuit Breaker** (ngắt mạch tạm thời khi tỷ lệ lỗi vượt ngưỡng) và **Retry Budget** (giới hạn tổng lượng retry tối đa 10% lưu lượng bình thường).',
    },
    {
      role: 'Tech Lead',
      question: 'Có nên dùng Redis thuần (không có DB fallback) làm nơi duy nhất lưu `Idempotency-Key` cho giao dịch chuyển tiền ngân hàng không?',
      expectedPoints: 'Rất rủi ro nếu Redis gặp sự cố mất dữ liệu (in-memory, async replication) thì key biến mất và retry sẽ trừ tiền lần 2! Tốt nhất nên lưu `idempotency_keys` trong **cùng cơ sở dữ liệu ACID** chứa bảng số dư (Ledger DB) để đảm bảo commit trừ tiền và commit khóa luôn thành công hoặc thất bại cùng nhau.',
    },
  ],
};
