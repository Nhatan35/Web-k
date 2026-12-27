import type { Lesson } from '../../types';

export const m9_02_retry_idempotency: Lesson = {
  slug: 'm9-02-retry-idempotency',
  module: 9,
  order: 2,
  code: '9.2',
  title: 'Timeout, Retry, Backoff & Idempotency',
  subtitle:
    'Làm chủ Connect vs Read Timeout, chặn đứng cơn bão Retry Storm bằng Exponential Backoff + Full Jitter, và bảo vệ lệnh chuyển khoản không bao giờ trừ tiền 2 lần nhờ Idempotency-Key.',
  minutes: 25,
  level: 'advanced',
  simulator: 'retry-idempotency',
  practicalGoal: {
    goal: 'Thiết kế và lập trình các lời gọi HTTP/API thanh toán và tích hợp đối tác đạt chuẩn Production: không treo luồng vì thiếu timeout, không tự đánh sập hệ thống bằng cơn bão retry, và đảm bảo tuyệt đối không trừ tiền hay tạo đơn hàng 2 lần ngay cả khi rớt mạng giữa chừng.',
    applications: [
      {
        situation: 'Gọi API cổng thanh toán VNPay / MoMo / Stripe hoặc chuyển khoản ngân hàng trên mạng 4G chập chờn',
        howYouUseIt:
          'Sinh `Idempotency-Key` (UUIDv4) ngay tại Client trước lần gửi đầu tiên, lưu kèm `request_hash` và khóa `UNIQUE` trong SQL transaction để dù khách bấm lại hay app tự retry 5 lần thì tiền vẫn chỉ trừ đúng 1 lần.',
      },
      {
        situation: 'Microservice gọi chéo nhau (Order → Inventory → Shipping) khi một dịch vụ đối tác bỗng bị treo 60 giây',
        howYouUseIt:
          'Đặt chặt Connect Timeout (1–2s), Read Timeout (theo p99 × 2–3), truyền ngân sách thời gian (Deadline) và đặt Circuit Breaker để lỗi của một đối tác không kéo sập toàn bộ Thread Pool của hệ thống.',
      },
      {
        situation: 'Hàng chục nghìn app Mobile cùng nhận lỗi `503` trong giờ vàng Flash Sale 11.11 / 12.12',
        howYouUseIt:
          'Áp dụng Exponential Backoff + Full Jitter kết hợp Retry Budget (tối đa 10% lưu lượng) và chỉ retry đúng các lỗi tạm thời (`408`, `429`, `502`, `503`, `504`), giúp server hồi phục êm ái thay vì bị đánh sập lần hai.',
      },
    ],
    usedBy: ['Backend Developer', 'Mobile / Frontend Developer', 'Site Reliability Engineer (SRE)', 'QA / Automation Tester'],
  },
  outcomes: [
    'Phân biệt chính xác Connect Timeout, Read Timeout và Total Request Deadline, hiểu vì sao không bao giờ để timeout vô hạn',
    'Giải thích cơ chế gây sập dây chuyền của Retry Storm (Thundering Herd) và cài đặt được Exponential Backoff + Full Jitter',
    'Thiết kế trọn vẹn luồng `Idempotency-Key` nguyên tử bằng SQL UNIQUE constraint + `request_hash` chống trừ tiền kép và race condition',
    'Phân loại chính xác mã lỗi nào được phép Retry (`503`, `429`, timeout mạng), lỗi nào tuyệt đối cấm Retry (`400`, `401`, `403`, `422`), và cách kết hợp Retry Budget + Circuit Breaker',
  ],
  nodes: [
    { id: 'app', kind: 'phone', label: 'App Chuyển tiền', sublabel: 'Idempotency-Key: k_881', x: 130, y: 220 },
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Timeout: 3s • CB', x: 370, y: 220 },
    { id: 'pay', kind: 'server', label: 'Payment Service', sublabel: 'Kiểm tra khóa chống lặp', x: 615, y: 220 },
    { id: 'db', kind: 'db', label: 'Ledger DB', sublabel: 'Bảng idempotency_keys', x: 855, y: 130 },
    { id: 'redis', kind: 'cache', label: 'Redis Lock', sublabel: 'Khóa IN_PROGRESS nhanh', x: 855, y: 330 },
  ],
  edges: [
    { from: 'app', to: 'gw', label: 'POST /transfer' },
    { from: 'gw', to: 'pay', label: 'Chuyển tiếp' },
    { from: 'pay', to: 'db', label: 'Transaction ACID' },
    { from: 'pay', to: 'redis', label: 'Khóa tạm thời', dashed: true },
  ],
  steps: [
    {
      title: 'Thảm họa 1: Quên đặt Timeout → treo sạch luồng xử lý toàn hệ thống!',
      shortTitle: 'Không Timeout',
      phase: 'problem',
      body: 'Payment Service bị lỗi treo DB mất 5 phút không trả lời. Vì API Gateway dùng thư viện HTTP mặc định **không đặt Read Timeout**, hàng nghìn request cứ đứng chờ vô hạn. Toàn bộ Thread Pool và Connection Pool bị chiếm sạch, kéo sập luôn cả tính năng đăng nhập và xem số dư vốn hoàn toàn khỏe mạnh!',
      visibleNodes: ['app', 'gw', 'pay'],
      highlight: ['gw', 'pay'],
      packets: [
        { from: 'app', to: 'gw', type: 'request', label: 'POST /transfer' },
        { from: 'gw', to: 'pay', type: 'request', label: 'Đứng chờ vô hạn...' },
        { from: 'pay', to: 'gw', type: 'lost', label: 'Treo 300s (cạn Thread!)' },
      ],
      metrics: { 'Read Timeout': 'Không đặt (∞)', 'Thread Pool': '100% bị chiếm', 'Hậu quả': 'Sập dây chuyền' },
    },
    {
      title: 'Tách bạch 2 loại Timeout: Connect Timeout vs Read Timeout',
      shortTitle: '2 loại Timeout',
      phase: 'setup',
      body: 'Một cuộc gọi HTTP có hai chặng chờ hoàn toàn khác nhau: **Connect Timeout** (1–2 giây) là hạn chót để bắt tay TCP/TLS thành công — nếu server đã tắt hoặc sai IP thì cắt ngay. **Read Timeout** (3–5 giây) là hạn chót chờ server xử lý xong và gửi byte dữ liệu đầu tiên/tiếp theo về sau khi đã nối mạng thành công.',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc vàng đặt Timeout phân tầng',
          text: 'Timeout tầng ngoài PHẢI luôn lớn hơn tầng trong (ví dụ: DB 1.5s → Payment 2.5s → Gateway 4s → App 6s). Nếu Gateway cắt ở 2s trong khi Payment chạy 3s, server làm xong việc vô ích còn khách vẫn nhận lỗi!',
        },
      ],
      visibleNodes: ['app', 'gw', 'pay', 'db'],
      highlight: ['gw', 'pay'],
      packets: [
        { from: 'app', to: 'gw', type: 'syn', label: 'Connect Timeout: 1.5s' },
        { from: 'gw', to: 'pay', type: 'request', label: 'Read Timeout: 3.0s' },
        { from: 'pay', to: 'db', type: 'request', label: 'Query Timeout: 1.5s' },
      ],
      metrics: { 'Connect Timeout': '1–2 giây', 'Read Timeout': '3–5 giây', 'Tác dụng': 'Giải phóng Thread kịp lúc' },
    },
    {
      title: 'Thảm họa 2: Retry ngây thơ đồng loạt → Cơn bão Retry Storm!',
      shortTitle: 'Retry Storm!',
      phase: 'problem',
      body: 'Để đỡ báo lỗi cho khách, dev viết vòng lặp: hễ nhận `503` là chờ đúng **1 giây** rồi gọi lại 3 lần. Khi 10.000 app cùng bị lỗi ở giây `00:01`, tất cả 10.000 app lại đồng loạt bắn vào giây `00:02` cộng thêm người dùng mới! Tải vọt từ 10k lên **40.000 req/s** như đạp thêm vào người đang ngã khiến server chết hẳn.',
      callouts: [
        {
          kind: 'myth',
          title: 'Hiểu lầm nguy hiểm',
          text: 'Nhiều người nghĩ "chờ tăng dần 1s → 2s → 4s (chỉ có Backoff) là đủ an toàn". Sai! Nếu 10.000 client cùng lỗi một lúc thì sau đúng 1s, 2s và 4s chúng vẫn đập vào server CÙNG MỘT NHỊP đồng bộ!',
        },
      ],
      visibleNodes: ['app', 'gw', 'pay'],
      highlight: ['app', 'pay'],
      packets: [
        { from: 'app', to: 'gw', type: 'error', label: '10k app retry đúng giây 00:02!' },
        { from: 'gw', to: 'pay', type: 'error', label: '40.000 req/s (Quá tải!)' },
        { from: 'pay', to: 'gw', type: 'error', label: '503 Service Unavailable' },
      ],
      metrics: { 'Tải ban đầu': '10k req/s', 'Tải sau Retry': '40k req/s (Gấp 4×)', 'Trạng thái': 'Sập hoàn toàn' },
    },
    {
      title: 'Giải pháp 1: Exponential Backoff + Full Jitter trải phẳng lưu lượng',
      shortTitle: 'Backoff+Jitter',
      phase: 'solution',
      body: 'Ta kết hợp 2 mảnh ghép: **Exponential Backoff** nhân đôi khung chờ tối đa sau mỗi lần lỗi (`500ms → 1s → 2s → 4s`, có trần `cap = 10s`) VÀ **Full Jitter** bốc một con số ngẫu nhiên trong khoảng `[0, khung chờ]`. Nhờ đó 10.000 client tự động tản mác ra khắp trục thời gian, giúp server có khoảng thở để hồi phục êm ái.',
      callouts: [
        {
          kind: 'good',
          title: 'Công thức chuẩn AWS Builders Library',
          text: 'Full Jitter: `sleep = random(0, min(cap, base × 2ⁿ))`. Kết quả đo thực tế của AWS chứng minh Full Jitter giảm hơn 50% tổng số request va chạm so với Backoff không có Jitter.',
        },
      ],
      visibleNodes: ['app', 'gw', 'pay'],
      highlight: ['app'],
      packets: [
        { from: 'app', to: 'gw', type: 'event', label: 'Client A chờ 0.31s → gửi' },
        { from: 'app', to: 'gw', type: 'event', label: 'Client B chờ 1.78s → gửi' },
        { from: 'gw', to: 'pay', type: 'request', label: 'Lưu lượng êm ái, server hồi phục' },
      ],
      metrics: { 'Công thức': 'random(0, min(cap, base×2ⁿ))', 'Max Retries': '3–5 lần', 'Độ phẳng tải': 'Rất cao' },
    },
    {
      title: 'Thảm họa 3: Đã trừ tiền ở Server nhưng rớt mạng lúc trả 200 OK!',
      shortTitle: 'Trừ tiền 2 lần',
      phase: 'problem',
      body: 'Khách bấm chuyển 500.000đ. Payment Service đã trừ tiền thành công và `COMMIT` xong trong Ledger DB. Nhưng đúng lúc gói tin `200 OK` bay về điện thoại thì khách bước vào thang máy mất sóng 4G! App hết Read Timeout, tưởng giao dịch chưa thành công nên tự động Retry — kết quả khách bị trừ thành **1.000.000đ**!',
      visibleNodes: ['app', 'gw', 'pay', 'db'],
      highlight: ['pay', 'db'],
      packets: [
        { from: 'pay', to: 'db', type: 'event', label: 'Lần 1: Trừ 500k (ĐÃ COMMIT!)' },
        { from: 'gw', to: 'app', type: 'lost', label: '200 OK rớt mất trong thang máy' },
        { from: 'app', to: 'pay', type: 'error', label: 'Lần 2 (Retry): Trừ thêm 500k!!' },
      ],
      metrics: { 'Khách muốn chuyển': '500.000đ', 'Thực tế bị trừ': '1.000.000đ', 'Nguyên nhân': 'Timeout là trạng thái bất định' },
    },
    {
      title: 'Giải pháp 2: Client gắn `Idempotency-Key` duy nhất cho mỗi giao dịch',
      shortTitle: 'Gắn khóa Key',
      phase: 'setup',
      body: 'Ngay khi mở màn hình xác nhận chuyển tiền, App sinh sẵn 1 mã UUID duy nhất (`Idempotency-Key: k_881`) và giữ nguyên mã này cho mọi lần Retry của giao dịch đó. Ở Backend, cột `key` trong bảng `idempotency_keys` được đặt ràng buộc **`UNIQUE`** trong chính Ledger DB cùng transaction trừ tiền.',
      callouts: [
        {
          kind: 'changed',
          title: 'Điểm mấu chốt không được nhầm',
          text: 'Client phải là bên sinh `Idempotency-Key` TRƯỚC lần gửi đầu tiên! Nếu Server hay Gateway tự sinh key cho mỗi request đi tới, lần retry thứ 2 sẽ có key mới tinh và vẫn trừ tiền lần hai.',
        },
      ],
      visibleNodes: ['app', 'gw', 'pay', 'db'],
      highlight: ['app', 'pay', 'db'],
      packets: [
        { from: 'app', to: 'gw', type: 'request', label: 'Retry kèm Idempotency-Key: k_881' },
        { from: 'pay', to: 'db', type: 'request', label: 'SELECT k_881 → status: COMPLETED!' },
        { from: 'pay', to: 'app', type: 'response', label: '200 OK (Trả nguyên biên lai cũ)' },
      ],
      metrics: { 'Số lần gọi API': '3 lần', 'Số lần trừ tiền': 'ĐÚNG 1 LẦN!', 'Độ an toàn': 'ACID Transaction' },
    },
    {
      title: 'Xử lý Race Condition: 2 request cùng key bay tới CÙNG 1 mili-giây!',
      shortTitle: 'Trùng khi chạy',
      phase: 'solution',
      body: 'Nếu khách bấm đúp cực nhanh khiến Request A và Request B cùng mang key `k_881` đến 2 server Payment vào đúng 1 mili-giây: Request A thắng khóa `IN_PROGRESS` (bằng Redis `SET NX` hoặc SQL `INSERT ... ON CONFLICT DO NOTHING`). Request B lập tức thấy khóa đang `IN_PROGRESS` nên trả về **`409 Conflict`** kèm `Retry-After: 1` chứ tuyệt đối không chạy song song!',
      visibleNodes: ['app', 'gw', 'pay', 'db', 'redis'],
      highlight: ['pay', 'redis', 'db'],
      packets: [
        { from: 'app', to: 'pay', type: 'request', label: 'Req A & Req B (cùng k_881)' },
        { from: 'pay', to: 'redis', type: 'request', label: 'Req A thắng khóa IN_PROGRESS' },
        { from: 'pay', to: 'app', type: 'error', label: 'Req B nhận 409 Conflict (Chờ 1s)' },
      ],
      metrics: { 'Request thắng khóa': 'Xử lý trừ tiền', 'Request trùng song song': '409 Conflict', 'Race Condition': 'Đã bị khóa chặt' },
    },
    {
      title: 'Lớp giáp cuối: Chỉ retry lỗi tạm thời + Retry Budget + Circuit Breaker',
      shortTitle: 'Retry Budget',
      phase: 'solution',
      body: 'Không bao giờ retry lỗi logic từ phía client (`400`, `401`, `403`, `422`) vì gửi 100 lần vẫn sai 100 lần. Ngoài ra, hãy đặt **Retry Budget** (tổng số request retry không quá 10% lưu lượng bình thường) và **Circuit Breaker** (khi tỷ lệ lỗi vượt 50% thì ngắt mạch 30 giây, trả lỗi nhanh cho khách thay vì tiếp tục dội bom vào server đang hấp hối).',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc vàng tầng Microservices',
          text: 'Chỉ bật Retry ở MỘT tầng duy nhất (thường là tầng gần Client nhất). Nếu 4 tầng cùng retry 3 lần thì 1 request chậm sẽ khuếch đại thành 3 × 3 × 3 × 3 = 81 request đánh sập DB!',
        },
      ],
      visibleNodes: ['app', 'gw', 'pay', 'db'],
      highlight: ['gw'],
      packets: [
        { from: 'app', to: 'gw', type: 'request', label: 'Tỷ lệ lỗi Pay > 50%' },
        { from: 'gw', to: 'app', type: 'error', label: 'Circuit OPEN → Fail-Fast 503' },
      ],
      metrics: { 'Retry Budget': '≤ 10% lưu lượng', 'Circuit Breaker': 'Fail-Fast bảo vệ DB', 'Lỗi 4xx': 'Không Retry' },
    },
    {
      title: 'Tổng kết: Bộ tứ vàng cho mọi cuộc gọi mạng tin cậy',
      shortTitle: 'Bộ tứ an toàn',
      phase: 'recap',
      body: 'Mạng luôn có thể rớt ở bất kỳ mili-giây nào. Mọi API quan trọng chuẩn Production đều phải hội đủ 4 lớp bảo vệ: **(1) Connect + Read Timeout chặt theo tầng**, **(2) Exponential Backoff + Full Jitter có giới hạn**, **(3) Chỉ retry lỗi tạm thời kèm Retry Budget/Circuit Breaker**, và **(4) `Idempotency-Key` + `request_hash` trong DB ACID**.',
      callouts: [
        {
          kind: 'good',
          title: 'Sẵn sàng thực hành',
          text: 'Mở Tab ④ để trực tiếp chạy bộ mô phỏng Retry & Idempotency Simulator và xem số dư tài khoản thay đổi ra sao khi bật/tắt Idempotency-Key!',
        },
      ],
      visibleNodes: ['app', 'gw', 'pay', 'db', 'redis'],
      highlight: ['app', 'gw', 'pay', 'db'],
      packets: [
        { from: 'app', to: 'gw', type: 'request', label: 'Timeout + Backoff + Key' },
        { from: 'pay', to: 'db', type: 'event', label: 'UNIQUE key + ACID' },
        { from: 'pay', to: 'app', type: 'response', label: '200 OK — An toàn tuyệt đối' },
      ],
      metrics: { 'Trừ tiền kép': '0%', 'Retry Storm': 'Đã triệt tiêu', 'Thử ngay': 'Retry & Idempotency Sim' },
    },
  ],
  theory: {
    intro:
      'Trong hệ thống phân tán, khi Client chờ hết Timeout mà không thấy phản hồi, nó rơi vào "vùng mù bất định": gói tin có thể rớt trên đường đi, server có thể đang xử lý dở, hoặc server ĐÃ XỬ LÝ XONG nhưng phản hồi bị rớt trên đường về. Làm chủ Timeout, Backoff + Jitter và Idempotency chính là ranh giới giữa một đồ án sinh viên và một hệ thống fintech vận hành hàng nghìn tỷ đồng mỗi ngày.',
    beginnerAnalogy: {
      headline: 'Idempotency giống hệt nút "Gọi thang máy" — bấm 10 lần thang máy vẫn chỉ đón bạn đúng 1 lần!',
      story:
        '- Khi đứng trước thang máy và đang vội họp, bạn bấm nút mũi tên đi lên **5 lần liên tiếp**. Thang máy không hề điều 5 chiếc buồng thang khác nhau tới đón bạn — nó chỉ làm đúng một việc duy nhất: đưa thang đến tầng bạn đang đứng. Đó chính là tính **Lũy đẳng (Idempotent)**!\n- Ngược lại, hành động "đưa tờ 500.000đ cho thu ngân chuyển khoản mà không ghi mã đơn" là **không lũy đẳng**: nếu mất điện giữa chừng rồi bạn đưa lại lần nữa, bạn mất thành 1.000.000đ.\n- Để biến lệnh chuyển khoản thành an toàn như nút thang máy, ta dán sẵn một **mã số hóa đơn duy nhất (`Idempotency-Key`)** lên góc tờ lệnh. Thu ngân luôn mở sổ cái kiểm tra mã `#881` trước khi rút tiền: nếu thấy `#881` đã đóng dấu "ĐÃ CHI", cô ấy chỉ đưa lại biên lai cũ chứ tuyệt đối không chi thêm đồng nào nữa!',
      mapping: [
        {
          realLife: 'Gọi điện quá 10 giây không thấy nhấc máy thì cúp để làm việc khác',
          techConcept: 'Connect / Read Timeout',
          meaning: 'Giới hạn thời gian tối đa để nối mạng và chờ nhận phản hồi, tránh treo sạch tài nguyên hệ thống.',
        },
        {
          realLife: 'Gọi lại sau 2s, rồi 5s, rồi 11s — mỗi khách hàng lệch nhau vài giây ngẫu nhiên',
          techConcept: 'Exponential Backoff + Full Jitter',
          meaning: 'Giãn khoảng cách thử lại theo hàm mũ kèm độ lệch ngẫu nhiên để không gây nghẽn tổng đài lần hai.',
        },
        {
          realLife: 'Mã số hóa đơn duy nhất do khách viết sẵn trên tờ lệnh chuyển tiền',
          techConcept: '`Idempotency-Key` (UUIDv4)',
          meaning: 'Định danh duy nhất cho một ý định giao dịch giúp server nhận diện và bỏ qua các lần gửi lại bị trùng.',
        },
        {
          realLife: 'Thu ngân đối chiếu xem số tiền ghi trên tờ lệnh gửi lại có khớp bản gốc không',
          techConcept: 'Payload Hash (`request_hash`)',
          meaning: 'Băm SHA-256 nội dung request để phát hiện bug client dùng lại mã cũ cho số tiền hoặc người nhận mới.',
        },
        {
          realLife: 'Treo biển "Quầy tạm bảo trì 30 giây" khi máy in hóa đơn đang hỏng hàng loạt',
          techConcept: 'Circuit Breaker & Retry Budget',
          meaning: 'Tạm ngắt dòng gọi mới khi tỷ lệ lỗi quá cao để hệ thống phía sau kịp hồi phục thay vì chết hẳn.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Connect Timeout, Read Timeout và Ngân sách Thời gian (Deadline Propagation)',
        paragraphs: [
          'Nhiều thư viện HTTP mặc định đặt timeout bằng **vô cực** (`fetch` không truyền `AbortSignal.timeout`, Go `http.DefaultClient`, hay Axios không set `timeout`). Chỉ cần một dịch vụ bên thứ ba bị treo kết nối TCP (half-open socket) do firewall cắt ngầm, toàn bộ worker thread của bạn sẽ bị giữ chặt cho tới khi hệ thống sập vì cạn bộ nhớ hoặc hết file descriptor.',
          'Một kỹ sư Production luôn cấu hình tách bạch **3 mốc thời gian**: (1) **Connect Timeout** ngắn (1–2 giây) vì bắt tay TCP + TLS trong cùng vùng địa lý chỉ tốn 10–150ms; (2) **Read / Idle Timeout** (ví dụ 3–5 giây, thường tính bằng `p99 × 2.5`) để phát hiện server bị treo khi xử lý; và (3) **Total Request Timeout / Deadline** để tổng thời gian gồm cả các lần retry không vượt quá sự kiên nhẫn của người dùng.',
          'Trong kiến trúc Microservices sâu nhiều tầng (`App → Gateway → Order → Payment → Bank`), chuẩn chuyên nghiệp là **Deadline Propagation**: Gateway tính thời điểm hết hạn tuyệt đối (ví dụ `X-Request-Deadline: 1735689605000`) và truyền xuyên suốt xuống dưới. Nếu Order mất 2.8 giây trong tổng ngân sách 3 giây, Payment chỉ còn đúng 200ms — nếu không kịp thì hủy sớm thay vì làm việc vô ích cho một request mà người dùng đã tắt màn hình!',
        ],
      },
      {
        heading: '2. Giải phẫu Exponential Backoff + Full Jitter chống Retry Storm',
        paragraphs: [
          'Khi một dịch vụ bị nghẽn và bắt đầu trả về `503 Service Unavailable`, phản xạ tự nhiên của mọi client là thử lại. Nếu 10.000 client cùng thử lại sau đúng 1 giây, rồi đúng 2 giây, rồi đúng 4 giây, chúng tạo thành hiện tượng **Thundering Herd (Đàn trâu giẫm đạp)** hay **Retry Storm**: những cột lưu lượng khổng lồ đánh dồn dập vào server đúng cùng một tích tắc, ngăn server khởi động lại hoặc xả hàng đợi.',
          'Thêm **Jitter (nhiễu ngẫu nhiên)** phá vỡ sự đồng bộ này. Theo bài nghiên cứu kinh điển của Marc Brooker tại AWS, **Full Jitter** (`random(0, min(cap, base × 2ⁿ))`) đánh bại cả Exponential Backoff thuần lẫn Equal Jitter vì nó phân bố đều thời điểm thử lại từ 0 cho đến trần mũ, giảm mạnh số lần va chạm và giảm tổng thời gian hoàn thành công việc của toàn cụm.',
        ],
        code: {
          language: 'typescript',
          caption: 'Hàm gọi HTTP chuẩn Production có AbortSignal Timeout, Full Jitter và tôn trọng Retry-After',
          content: `interface RetryOptions {
  maxAttempts: number; // Ví dụ: 4 (1 lần đầu + 3 lần retry)
  baseDelayMs: number; // Ví dụ: 300ms
  capDelayMs: number;  // Ví dụ: 8000ms
  timeoutMs: number;   // Read + Total timeout mỗi lần gọi
}

const RETRYABLE_STATUS = new Set([408, 429, 502, 503, 504]);

function calcFullJitterDelay(attempt: number, baseMs: number, capMs: number): number {
  const expMax = Math.min(capMs, baseMs * Math.pow(2, attempt));
  return Math.floor(Math.random() * expMax);
}

async function fetchWithRetry(url: string, init: RequestInit, opts: RetryOptions): Promise<Response> {
  for (let attempt = 0; attempt < opts.maxAttempts; attempt++) {
    try {
      const res = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(opts.timeoutMs),
      });

      // Thành công hoặc lỗi 4xx không được phép retry → trả về ngay
      if (res.ok || !RETRYABLE_STATUS.has(res.status)) return res;

      // Nếu là lần thử cuối cùng → không chờ nữa, trả lỗi về
      if (attempt === opts.maxAttempts - 1) return res;

      // Ưu tiên tôn trọng header Retry-After nếu server trả 429/503
      const retryAfterSec = Number(res.headers.get('Retry-After'));
      const waitMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? Math.min(opts.capDelayMs, retryAfterSec * 1000 + Math.random() * 500)
        : calcFullJitterDelay(attempt, opts.baseDelayMs, opts.capDelayMs);

      await new Promise((r) => setTimeout(r, waitMs));
    } catch (err) {
      // Lỗi mạng / Timeout (AbortError): chỉ retry nếu chưa hết số lần
      if (attempt === opts.maxAttempts - 1) throw err;
      const waitMs = calcFullJitterDelay(attempt, opts.baseDelayMs, opts.capDelayMs);
      await new Promise((r) => setTimeout(r, waitMs));
    }
  }
  throw new Error('Unreachable');
}`,
        },
      },
      {
        heading: '3. Ma trận quyết định: Lỗi nào ĐƯỢC phép Retry vs TUYỆT ĐỐI KHÔNG?',
        paragraphs: [
          'Retry không phải phép màu chữa bách bệnh. Gửi lại một request sai dữ liệu (`400`, `422`) hay thiếu quyền (`403`) chỉ đốt CPU, làm bẩn log cảnh báo và làm người dùng phải chờ đợi vô ích lâu gấp 4 lần trước khi thấy thông báo lỗi thật sự.',
        ],
        table: {
          headers: ['Tình huống / Mã lỗi HTTP', 'Có nên Retry?', 'Lý do kỹ thuật & Cách xử lý chuẩn'],
          rows: [
            ['`400 Bad Request` / `422 Unprocessable`', '**KHÔNG**', 'Lỗi dữ liệu đầu vào hoặc vi phạm nghiệp vụ — gửi lại 100 lần vẫn sai 100 lần.'],
            ['`401 Unauthorized` / `403 Forbidden`', '**KHÔNG**', 'Sai token hoặc không đủ quyền (ngoại lệ duy nhất: nếu 401 do Access Token hết hạn thì gọi Refresh Token đúng 1 lần rồi mới thử lại).'],
            ['`404 Not Found` / `409 Conflict` (nghiệp vụ)', '**KHÔNG**', 'Tài nguyên không tồn tại hoặc xung đột trạng thái (ngoại lệ: `409` do khóa Idempotency đang `IN_PROGRESS` thì chờ 1s rồi gọi lại).'],
            ['`408` / `502` / `503` / `504` / Network Timeout', '**CÓ**', 'Lỗi hạ tầng tạm thời → Retry bằng Exponential Backoff + Full Jitter (tối đa 3–5 lần).'],
            ['`429 Too Many Requests`', '**CÓ (có điều kiện)**', 'Bắt buộc đọc header `Retry-After` của server và cộng thêm một chút Jitter trước khi gửi lại.'],
            ['`POST /transfers` bị Read Timeout', '**CHỈ KHI CÓ `Idempotency-Key`**', 'Không biết server đã trừ tiền hay chưa! Thiếu khóa chống lặp mà retry = thảm họa trừ tiền kép.'],
          ],
        },
      },
      {
        heading: '4. Cài đặt `Idempotency-Key` chuẩn Production bằng SQL ACID Transaction',
        paragraphs: [
          'Theo đặc tả HTTP, các method `GET`, `PUT`, `DELETE` vốn có tính lũy đẳng theo thiết kế, còn `POST` (tạo đơn, trừ tiền) thì không. Để biến `POST /v1/transfers` thành lũy đẳng an toàn tuyệt đối, ta áp dụng đặc tả IETF `Idempotency-Key` Header: Client sinh 1 khóa UUIDv4 gắn liền với ý định giao dịch (ví dụ gắn với giỏ hàng hoặc mã nháp đơn hàng) và gửi trong header `Idempotency-Key`.',
          'Sai lầm chết người nhất ở Backend là viết 2 bước tách rời: `SELECT` xem key có chưa, thấy chưa thì trừ tiền rồi mới `INSERT` key. Nếu 2 request giống hệt nhau bay vào cùng 1 mili-giây (lỗi TOCTOU — Time-of-Check to Time-of-Use), cả hai đều `SELECT` ra rỗng và cùng trừ tiền!',
          'Giải pháp chuẩn là dựa vào **ràng buộc `UNIQUE` trong chính ACID Database** xử lý số dư (cùng transaction `BEGIN...COMMIT`) để đảm bảo tính nguyên tử 100% và lưu kèm `request_hash` (SHA-256 của payload) để chặn client tái sử dụng key cũ cho số tiền mới.',
        ],
        code: {
          language: 'sql',
          caption: 'Schema và luồng SQL ACID chống trừ tiền kép, chống Race Condition và kiểm tra Payload Hash',
          content: `-- Bảng lưu khóa chống lặp nằm CÙNG Ledger DB với bảng accounts
CREATE TABLE idempotency_keys (
  idem_key        VARCHAR(128) PRIMARY KEY,
  user_id         BIGINT       NOT NULL,
  request_hash    CHAR(64)     NOT NULL, -- SHA-256 của {toAccount, amount, currency}
  status          VARCHAR(16)  NOT NULL, -- 'IN_PROGRESS' | 'COMPLETED'
  http_status     INT,
  response_body   JSONB,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  expires_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW() + INTERVAL '24 hours'
);

-- Luồng xử lý nguyên tử (Atomic) cho POST /v1/transfers
BEGIN;

-- Bước 1: Cố gắng chiếm khóa nguyên tử bằng ON CONFLICT DO NOTHING
INSERT INTO idempotency_keys (idem_key, user_id, request_hash, status)
VALUES ('k_881', 42, 'a9f3...e12b', 'IN_PROGRESS')
ON CONFLICT (idem_key) DO NOTHING;

-- Nếu số dòng bị ảnh hưởng = 0 (key đã tồn tại trước đó):
--   SELECT request_hash, status, http_status, response_body FROM idempotency_keys WHERE idem_key = 'k_881';
--   • Nếu request_hash khác với request hiện tại → ROLLBACK và trả 422 Unprocessable Entity!
--   • Nếu status = 'IN_PROGRESS' → ROLLBACK và trả 409 Conflict (Header Retry-After: 1)
--   • Nếu status = 'COMPLETED'   → ROLLBACK và trả nguyên http_status + response_body cũ!

-- Bước 2: Trừ tiền và ghi sổ cái TRONG CÙNG TRANSACTION (thành công hoặc rollback cùng nhau!)
UPDATE accounts
SET balance = balance - 500000
WHERE user_id = 42 AND balance >= 500000;

-- Bước 3: Chốt kết quả để các lần retry sau trả về tức thì
UPDATE idempotency_keys
SET status = 'COMPLETED',
    http_status = 200,
    response_body = '{"txId":"tx_9901","amount":500000,"status":"PAID"}'::jsonb
WHERE idem_key = 'k_881';

COMMIT;`,
        },
      },
      {
        heading: '5. Kết hợp Retry Budget và Circuit Breaker để ngăn sập dây chuyền',
        paragraphs: [
          'Ngay cả khi bạn đã có Full Jitter, nếu Payment Service thực sự đang chết hẳn (tỷ lệ lỗi 90%), việc 100% client đều retry 3 lần vẫn làm tăng tổng lưu lượng lên gấp **4 lần** vô nghĩa.',
          'Đây là lúc cần hai cơ chế bảo vệ ở cấp hệ thống: **Retry Budget** (Google SRE khuyến nghị giới hạn tổng số request retry trong 1 phút không vượt quá **10%** tổng số request thông thường; nếu vượt ngưỡng thì tạm dừng retry) và **Circuit Breaker** (theo dõi tỷ lệ lỗi của upstream: bình thường ở trạng thái `CLOSED`, khi lỗi vượt 50% trong 20 request gần nhất thì bật sang `OPEN` để trả lỗi nhanh `503` trong 30 giây mà không gọi vào server đang chết, sau 30 giây thử thả 1–2 request thăm dò ở trạng thái `HALF-OPEN` để quyết định mở lại).',
        ],
      },
      {
        heading: '6. Thực hành từng bước: Viết bảng Đặc tả Timeout, Retry & Trạng thái Bất định (Unknown-State Spec)',
        paragraphs: [
          'Trong sản phẩm tài chính hoặc thương mại điện tử thật, bạn không thể áp cùng một thông số Timeout và Retry cho mọi API. Cả đội phát triển và vận hành cần chốt một **Bảng Đặc tả Timeout, Retry & Unknown-State** theo đúng 4 bước chuẩn dưới đây trước khi đưa tính năng lên Production.',
          '**Bước 1 — Phân loại toàn bộ API vào 3 nhóm rủi ro:** **(a) Read** (xem sản phẩm, tra số dư — đọc lại vô hại); **(b) Safe-Write** (cập nhật hồ sơ, thêm giỏ hàng, `PUT` có thể ghi đè an toàn); và **(c) Critical-Money** (trừ tiền thẻ, chuyển khoản, xuất voucher — tuyệt đối không được phép thực thi 2 lần).',
          '**Bước 2 — Chốt bộ thông số cứng theo từng nhóm:** Đặt `Connect Timeout` ngắn (1–2s) cho tất cả, còn `Read Timeout` tính theo `p99 × 2.5` (Read: 2s, Safe-Write: 4s, Critical-Money gọi ngân hàng: 10–15s). Mọi vòng lặp retry đều giới hạn số lần và dùng **Exponential Backoff + Full Jitter**.',
          '**Bước 3 — Bắt buộc có trạng thái trung gian `UNKNOWN / PROCESSING`:** Khi gọi ngân hàng bị Read Timeout ở giây 15, **TUYỆT ĐỐI KHÔNG lập tức đánh dấu `FAILED` rồi hoàn tiền ngay!** Nếu ngân hàng thực tế đã trừ tiền ở giây 15.2, bạn sẽ bị tổn thất kép (**Double Loss**). Phải chuyển sang `UNKNOWN` và chạy `QueryStatus` hỏi lại kết quả cuối!',
          '**Bước 4 — Khóa chặt TTL của `Idempotency-Key` & Luật lệch tham số `422`:** Quy định rõ thời hạn lưu khóa (chuẩn ngành **24 giờ** cho thanh toán) kèm `request_hash` (SHA-256 của payload). Nếu Client gửi trùng `Idempotency-Key` nhưng sửa số tiền hay tài khoản nhận, Server lập tức chặn bằng mã **`422 Unprocessable Entity`**.',
        ],
        table: {
          headers: ['Nhóm tác vụ (Operation)', 'Connect / Read Timeout', 'Max Retries & Backoff + Jitter', 'Quy tắc Idempotency & TTL', 'Xử lý khi Timeout (Unknown-State)'],
          rows: [
            [
              '**1. Read** (`GET /products`, `GET /balance`)',
              'Connect: **1s** · Read: **2s** · Total: **5s**',
              'Tối đa **3 lần** · Base `200ms`, Cap `2s` + Full Jitter (chỉ lỗi `408/502/503/504`)',
              'Không bắt buộc `Idempotency-Key` (`GET` vốn an toàn, không làm đổi dữ liệu)',
              'Hiển thị dữ liệu cache cũ hoặc nút *"Thử tải lại"*; không tác động số dư',
            ],
            [
              '**2. Safe-Write** (`PUT /profile`, `POST /cart`)',
              'Connect: **1.5s** · Read: **4s** · Total: **10s**',
              'Tối đa **2 lần** · Base `300ms`, Cap `3s` + Full Jitter (tôn trọng `Retry-After`)',
              'Khuyến nghị `Idempotency-Key` (**TTL 1–6h**) + check `request_hash` → lệch trả **`422`**',
              'Báo lỗi mềm trên UI cho phép khách bấm lưu lại; không treo khóa lâu dài',
            ],
            [
              '**3. Critical-Money** (`POST /transfers`, `POST /charges`)',
              'Connect: **2s** · Read: **10–15s** · Total: **25s**',
              'Tối đa **2 lần** với **cùng `Idempotency-Key`** (cấm retry mù khi thiếu key!)',
              '**BẮT BUỘC** `Idempotency-Key` (**TTL 24h**) + SQL `UNIQUE` + `request_hash` → lệch trả **`422`**, đang chạy trả **`409`**',
              '**BẮT BUỘC chuyển `UNKNOWN / PROCESSING`** (KHÔNG đánh `FAILED`!). UI hiện *"Đang xác minh"* & chạy `QueryStatus`',
            ],
            [
              '**4. Status Query** (`GET /partner/tx/{idemKey}`)',
              'Connect: **2s** · Read: **5s** · Chu kỳ: **30s → 2m → 5m → 15m**',
              'Worker nền retry bền bỉ cho tới khi ngân hàng trả trạng thái cuối (`PAID` / `FAILED`)',
              'Tra cứu theo đúng `partner_tx_id` ánh xạ 1–1 từ `Idempotency-Key` ban đầu',
              'Quá 60 phút vẫn `UNKNOWN` → giữ nguyên khóa, đẩy sang **Manual Ops Queue** (tuyệt đối không hoàn tiền mù!)',
            ],
          ],
        },
        code: {
          language: 'text',
          caption: 'Luồng xử lý trạng thái bất định chống Double Loss: PENDING → UNKNOWN → QueryStatus → PAID / FAILED',
          content: `[1] Client gui POST /transfers (Header: Idempotency-Key: k_881, TTL=24h, SHA-256 hash)
         |
         +--(Trung k_881 nhung khac so tien/nguoi nhan)--> 422 Unprocessable Entity (CHAN NGAY!)
         +--(Trung k_881 dang xu ly song song)-----------> 409 Conflict (Retry-After: 1s)
         |
         v
   [ PENDING ] ----(Bank tra 200 OK: Thanh cong)-------> [ PAID ]   (Chot bien lai, tra 200 OK!)
         |     ----(Bank tu choi ro rang: Het tien)----> [ FAILED ] (Nha khoa an toan!)
         |
         |  (Read Timeout 15s / Mat ket noi TCP -> VUNG MU BAT DINH!)
         v
 [ UNKNOWN / PROCESSING ]  <== CAM TUYET DOI danh FAILED hay hoan tien tu dong tai day!
         |                     UI bao khach: "Giao dich dang duoc ngan hang xac minh..."
         |
         +--> Worker nen goi QueryStatus(k_881) theo lich [30s -> 2m -> 5m -> 15m]
                   |
                   +--(Bank: SUCCESS)-------------> [ PAID ]    (Chot don, KHONG hoan tien!)
                   +--(Bank: NOT_FOUND / FAILED)--> [ FAILED ]  (Chac chan chua tru -> Nha tien!)
                   +--(Bank: STILL_PENDING)-------> [ UNKNOWN ] (Tiep tuc hoi; > 60m -> Ops Alert!)`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Retry Amplification (Khuếch đại Retry) giữa nhiều tầng Microservices',
        scenario: 'Frontend retry 3 lần → API Gateway retry 3 lần → Order Service retry 3 lần → Payment Service retry 3 lần.',
        impact: 'Chỉ một thao tác bấm nút bị chậm đã nhân theo cấp số mũ thành **3 × 3 × 3 × 3 = 81 request** giáng thẳng xuống Database ở đáy, làm sập cả cụm chỉ vì một thoáng nghẽn nhẹ!',
        mitigation: 'Chỉ cấu hình Retry ở **1 tầng duy nhất** (thường là tầng gần Client nhất hoặc tầng gọi ra ngoài). Các tầng trung gian tắt retry mặc định, áp dụng **Retry Budget ≤ 10%** và truyền `X-Request-Deadline` xuyên suốt.',
      },
      {
        title: 'Client dùng lại cùng một `Idempotency-Key` cho hai giao dịch khác số tiền',
        scenario: 'Bug trên app Mobile: lần 1 khách chuyển 100.000đ dùng key `k_881` thành công; ngay sau đó khách quay lại sửa thành 500.000đ nhưng dev quên reset state nên vẫn gửi key `k_881`.',
        impact: 'Nếu server chỉ nhìn thấy `k_881` đã `COMPLETED` mà không kiểm tra nội dung body, server trả `200 OK` của giao dịch 100.000đ cũ khiến khách tưởng đã chuyển đủ 500.000đ!',
        mitigation: 'Luôn lưu **SHA-256 `request_hash`** của payload cạnh `idem_key`. Nếu key trùng nhưng `request_hash` sai lệch → trả ngay lỗi `422 Unprocessable Entity` báo xung đột tham số.',
      },
      {
        title: 'Giao dịch gọi sang Ngân hàng ngoài (External Side Effect) rồi DB nội bộ mới rớt kết nối',
        scenario: 'Payment Service đã gọi sang đối tác VNPay/Napas thành công, nhưng ngay trước lệnh `COMMIT` cập nhật `COMPLETED` vào Ledger DB thì server bị khởi động lại (OOMKilled).',
        impact: 'Khóa `k_881` bị kẹt hoặc mất dấu trong khi tiền bên đối tác đã bị trừ — lần retry tiếp theo có nguy cơ gọi đối tác lần hai!',
        mitigation: 'Truyền chính `Idempotency-Key` (hoặc một `partner_tx_id` xác định từ `k_881`) sang API của đối tác, kết hợp job **Reconciliation (Đối soát)** định kỳ hỏi trạng thái giao dịch còn treo ở `IN_PROGRESS` quá 60 giây.',
      },
      {
        title: 'Bảng `idempotency_keys` phình to hàng trăm triệu dòng làm chậm Ledger DB',
        scenario: 'Hệ thống lưu mãi mãi toàn bộ `idempotency_keys` kèm `response_body` JSON suốt nhiều năm mà không dọn dẹp.',
        impact: 'Index `PRIMARY KEY` tràn RAM của PostgreSQL/MySQL, làm chậm tốc độ `INSERT` cho mọi giao dịch thanh toán thật.',
        mitigation: 'Đặt chính sách **TTL rõ ràng** (thường 24 giờ đến 7 ngày theo quy định nghiệp vụ), phân vùng bảng theo ngày (`PARTITION BY RANGE (created_at)`) để `DROP PARTITION` trong tích tắc mà không gây lock bảng.',
      },
      {
        title: 'Đánh dấu `FAILED` và tự hoàn tiền ngay khi API Ngân hàng bị Read Timeout (Thảm họa Double Loss)',
        scenario: 'Client gọi rút 10.000.000đ về tài khoản ngân hàng. Ngân hàng xử lý chậm 16 giây nên Payment Service bị Read Timeout ở giây 15 và lập tức đánh dấu `FAILED`, cộng trả lại 10.000.000đ vào ví cho khách!',
        impact: 'Đúng 1 giây sau ngân hàng hoàn tất chuyển khoản 10.000.000đ ra tài khoản thật của khách — khách vừa nhận 10 triệu ở ngân hàng vừa còn nguyên 10 triệu trong ví, doanh nghiệp mất trắng 10 triệu!',
        mitigation: 'Mọi lệnh tiền bị Timeout phải chuyển sang trạng thái trung gian **`UNKNOWN / PROCESSING`** (giữ nguyên khóa tiền). Chỉ được hoàn tiền khi API **`QueryStatus`** hoặc đối soát ngân hàng xác nhận chắc chắn 100% giao dịch `FAILED` / `NOT_FOUND`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cấu hình Timeout cho HTTP Client (Fetch / Axios / Go / Java)',
        junior: 'Gọi `fetch(url)` hoặc `axios.post(url, data)` để cấu hình mặc định, không đặt timeout vì nghĩ "mạng lỗi thì trình duyệt tự báo".',
        senior: 'Luôn tách bạch **Connect Timeout** (1–2s), **Read Timeout** (dựa trên p99 × 2.5), **Total Deadline** và gắn `AbortController` để hủy bỏ request mồ côi khi người dùng đóng trang.',
      },
      {
        topic: 'Chống khách bấm đúp nút "Thanh toán ngay"',
        junior: 'Chỉ thêm `disabled={isLoading}` lên nút React/Flutter rồi tự tin rằng không bao giờ bị trừ tiền 2 lần.',
        senior: 'Disable nút chỉ là lớp UX; request vẫn có thể nhân đôi do mạng chập chờn, auto-retry ở tầng SDK, hoặc mở 2 tab cùng lúc → **bắt buộc bảo vệ ở Backend bằng `Idempotency-Key` + UNIQUE constraint trong SQL transaction**.',
      },
      {
        topic: 'Viết vòng lặp Retry khi gọi dịch vụ đối tác',
        junior: 'Dùng `setTimeout(1000)` cố định và retry mọi lỗi (`!res.ok`) kể cả `400` hay `401`.',
        senior: 'Chỉ retry lỗi tạm thời (`502/503/504/408/429`/network), áp dụng **Exponential Backoff + Full Jitter**, tôn trọng `Retry-After`, giới hạn tối đa 3–4 lần và gắn **Retry Budget + Circuit Breaker**.',
      },
      {
        topic: 'Nơi lưu trữ trạng thái `Idempotency-Key` cho giao dịch tiền thật',
        junior: 'Lưu tạm trong biến RAM của Node.js (`new Map()`) hoặc lưu duy nhất trên Redis không đồng bộ.',
        senior: 'Lưu trong **cùng cơ sở dữ liệu ACID** chứa bảng số dư (Ledger DB) để đảm bảo trừ tiền và đánh dấu `COMPLETED` thành công hoặc thất bại nguyên tử cùng nhau; Redis chỉ dùng làm lớp đệm tốc độ hoặc khóa `IN_PROGRESS` phụ trợ.',
      },
    ],
    myths: [
      {
        myth: 'HTTP `POST` theo chuẩn là không lũy đẳng, nên không thể làm API `POST /payments` trở nên Idempotent được.',
        truth: 'Đặc tả HTTP chỉ nói `POST` không tự động lũy đẳng ở tầng giao thức mặc định. Trong thực tế sản xuất (Stripe, Adyen, VNPay, PayPal), ta biến mọi `POST` quan trọng thành **hoàn toàn Idempotent** nhờ header chuẩn `Idempotency-Key` kết hợp lưu vết nguyên tử ở Backend.',
      },
      {
        myth: 'Cứ tăng Timeout lên thật cao (60 giây hoặc 5 phút) thì tỷ lệ thành công sẽ cao hơn.',
        truth: 'Timeout quá dài là chất độc chết chậm: khi downstream thực sự treo, request mới tiếp tục đổ vào và bị giữ chân suốt 5 phút khiến toàn bộ Thread Pool/Connection Pool cạn kiệt, gây sập dây chuyền cho cả những API đang khỏe mạnh.',
      },
      {
        myth: 'Chỉ cần Exponential Backoff (1s → 2s → 4s) là đã hết hoàn toàn hiện tượng Retry Storm.',
        truth: 'Không có **Jitter**, hàng chục nghìn client bị lỗi cùng một giây vẫn sẽ đồng loạt thức dậy vào đúng giây +1, +3, +7 tạo ra những đợt sóng xung kích lặp đi lặp lại. Jitter mới là yếu tố phá vỡ sự đồng bộ.',
      },
      {
        myth: 'Hễ thấy lỗi Read Timeout ở Client là chắc chắn Server chưa xử lý xong giao dịch đó.',
        truth: 'Hoàn toàn sai! Read Timeout chỉ có nghĩa là **Client chưa nhận được phản hồi đúng hạn**. Server rất có thể đã trừ tiền xong trong DB 10 mili-giây trước đó và chỉ bị rớt gói tin trả về.',
      },
    ],
    references: [
      {
        label: 'AWS Builders Library — Timeouts, Retries and Backoff with Jitter',
        url: 'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/',
      },
      {
        label: 'Stripe Engineering — Designing Robust and Predictable APIs with Idempotency',
        url: 'https://stripe.com/blog/idempotency',
      },
      {
        label: 'IETF Draft — The Idempotency-Key HTTP Header Field',
        url: 'https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/',
      },
      {
        label: 'Google SRE Book — Handling Overload & Cascading Failures',
        url: 'https://sre.google/sre-book/addressing-cascading-failures/',
      },
    ],
  },
  realWorld: [
    {
      app: 'MoMo / Vietcombank Digibank',
      tag: 'Idempotency-Key',
      title: 'Tại sao chuyển khoản trong hầm gửi xe sóng 4G chập chờn không bị trừ tiền 2 lần?',
      story:
        'Khi bạn nhấn "Xác nhận chuyển 500.000đ" trên MoMo hoặc app ngân hàng lúc vừa chạy xe xuống hầm, ứng dụng đã sinh sẵn một mã `requestId` / `Idempotency-Key` duy nhất (UUIDv4) gắn liền với phiên xác thực OTP/sinh trắc học đó. Nếu gói tin phản hồi `200 OK` bị rớt sóng khiến app báo timeout và bạn nhấn "Thử lại" khi ra khỏi hầm, cổng thanh toán tra cứu đúng `requestId` trong Ledger DB, thấy giao dịch đã `COMPLETED` 18 giây trước nên trả nguyên biên lai cũ về màn hình mà không trừ thêm một đồng nào.',
      takeaway: 'Khóa `Idempotency-Key` phải được sinh ở phía Client trước lần gọi đầu tiên và gắn cố định với phiên giao dịch đó cho tới khi có kết quả cuối cùng.',
    },
    {
      app: 'Stripe Payment API',
      tag: 'Atomic Idempotency + Hash',
      title: 'Cách Stripe xử lý hàng trăm triệu lệnh quẹt thẻ/ngày với sai số trừ kép bằng 0',
      story:
        'Stripe là nền tảng tiên phong phổ biến hóa header `Idempotency-Key` trên toàn cầu. Mọi SDK chính thức của Stripe đều tự động sinh khóa ngẫu nhiên cho lệnh `POST /v1/charges` và tự động retry tối đa 2 lần với Exponential Backoff + Jitter khi gặp lỗi mạng. Phía máy chủ Stripe lưu trạng thái theo mô hình Atomic Phase trong DB, lưu cả bản băm tham số gửi lên (nếu dev gửi lại cùng key nhưng đổi số tiền từ 10 USD sang 20 USD sẽ bị chặn ngay với lỗi `400 IdempotencyError`) và tự động hết hạn key sau 24 giờ.',
      takeaway: 'Một hệ thống Idempotency thực thụ phải xử lý đủ cả 3 lớp: chống race condition song song (`409`), lưu và phát lại nguyên vẹn response cũ (`200`), và kiểm tra `request_hash` chống dùng nhầm key.',
    },
    {
      app: 'Shopee Flash Sale 11.11 / AWS',
      tag: 'Retry Storm & Jitter',
      title: 'Cú thoát hiểm khỏi Retry Storm khi hàng triệu người săn deal đúng 00:00',
      story:
        'Vào khung giờ 00:00 ngày 11.11, lưu lượng truy cập tăng gấp 20 lần trong vài giây. Nếu một microservice kho hàng bị quá tải nhẹ 2 giây và trả `503`, hàng triệu ứng dụng client mà cùng retry cố định sau 1 giây sẽ lập tức biến một cú vấp 2 giây thành sự cố sập toàn sàn kéo dài 30 phút. Các đội ngũ nền tảng lớn bắt buộc kết hợp 3 lớp: Full Jitter ở client SDK, Retry Budget 10% tại Service Mesh/Gateway, và Circuit Breaker ngắt các tính năng phụ (như gợi ý sản phẩm) để ưu tiên 100% tài nguyên cho luồng thanh toán.',
      takeaway: 'Retry thiếu kiểm soát nguy hiểm hơn cả việc không retry — luôn đi kèm Full Jitter, Retry Budget và Circuit Breaker.',
    },
  ],
  lab: {
    folderPath: 'labs/m9-02-idempotency-key',
    summary:
      'Thực hành trực tiếp trên bộ mô phỏng **Retry & Idempotency Simulator** (Tab ④) để tận mắt thấy thảm họa trừ tiền 2 lần khi rớt response, sau đó dùng Windows PowerShell với `curl.exe` và `node` để kiểm thử Timeout, Full Jitter và mô phỏng API có `Idempotency-Key`.',
    tools: ['Retry & Idempotency Simulator', 'Windows PowerShell', 'curl.exe', 'Node.js'],
    steps: [
      {
        title: 'Bước 1: Mô phỏng trừ tiền 2 lần trên Retry & Idempotency Simulator',
        instruction:
          'Mở bộ mô phỏng **Retry & Idempotency Simulator** ngay tại Tab ④. Đầu tiên **tắt** tùy chọn `Idempotency-Key`, chọn kịch bản "Response bị mất trên đường về" rồi bấm gửi chuyển khoản → quan sát số dư bị trừ 2 lần. Sau đó **bật** `Idempotency-Key` và chạy lại đúng kịch bản đó để xem server trả lại kết quả cũ an toàn.',
      },
      {
        title: 'Bước 2: Tự tay kiểm chứng Connect Timeout vs Max Time bằng `curl.exe`',
        instruction:
          'Dùng `curl.exe` trên Windows PowerShell gọi tới endpoint cố tình trễ 5 giây của `httpbin.org` nhưng đặt `--max-time 2` (Read/Total Timeout = 2s) để quan sát client cắt kết nối kịp thời thay vì đứng treo.',
        command: 'curl.exe -i --connect-timeout 2 --max-time 2 https://httpbin.org/delay/5',
        expectedOutput: 'curl: (28) Operation timed out after 2004 milliseconds with 0 bytes received',
        tip: 'Trên Windows PowerShell luôn gõ `curl.exe` (có đuôi `.exe`) để tránh gọi nhầm alias `Invoke-WebRequest` của PowerShell.',
      },
      {
        title: 'Bước 3: Chạy thuật toán Exponential Backoff + Full Jitter cho 5 Client',
        instruction:
          'Chạy đoạn script Node.js sau trên PowerShell để nhìn rõ 5 client gặp lỗi cùng lúc được phân tán thời điểm thử lại ra sao (không hề đụng nhau cùng 1 giây).',
        command:
          'node -e "for(let c=1;c<=5;c++){const d=[0,1,2,3].map(a=>Math.round(Math.random()*Math.min(8000,500*2**a)));console.log(\'Client \'+c+\': \'+d.map(x=>x+\'ms\').join(\' -> \'));}"',
        expectedOutput:
          'Client 1: 312ms -> 845ms -> 1520ms -> 3890ms\nClient 2: 94ms -> 412ms -> 1890ms -> 1120ms\nClient 3: 488ms -> 195ms -> 640ms -> 2910ms\nClient 4: 205ms -> 730ms -> 1305ms -> 3410ms\nClient 5: 410ms -> 980ms -> 420ms -> 610ms',
      },
      {
        title: 'Bước 4: Gửi thử header `Idempotency-Key` thật qua `curl.exe` và đối chiếu phản hồi',
        instruction:
          'Gửi 2 request `POST` liên tiếp kèm cùng một header `Idempotency-Key` và kiểm tra xem header này có được truyền nguyên vẹn tới server hay không.',
        command:
          'curl.exe -s -X POST https://httpbin.org/post -H "Content-Type: application/json" -H "Idempotency-Key: idem-tx-2026-001" -d "{\\"to\\":\\"acc_02\\",\\"amount\\":500000}"',
        expectedOutput:
          '{\n  "headers": {\n    "Content-Type": "application/json",\n    "Idempotency-Key": "idem-tx-2026-001"\n  },\n  "json": { "to": "acc_02", "amount": 500000 }\n}',
      },
      {
        title: 'Bước 5: Mô phỏng kiểm tra `request_hash` chống tái sử dụng key sai số tiền',
        instruction:
          'Chạy script Node.js sau để kiểm chứng cơ chế SHA-256 `request_hash`: cùng key + cùng payload → trả lại kết quả cũ; cùng key + khác số tiền → chặn ngay với `422`.',
        command:
          'node -e "const c=require(\'crypto\');const h=o=>c.createHash(\'sha256\').update(JSON.stringify(o)).digest(\'hex\');const store=new Map();function pay(k,p){const hash=h(p);if(!store.has(k)){store.set(k,{hash,res:\'200 OK PAID \'+p.amt});return \'NEW: \'+store.get(k).res;}const old=store.get(k);return old.hash===hash?\'REPLAY: \'+old.res:\'422 CONFLICT: payload mismatch!\';}console.log(pay(\'k1\',{amt:500}));console.log(pay(\'k1\',{amt:500}));console.log(pay(\'k1\',{amt:999}));"',
        expectedOutput: 'NEW: 200 OK PAID 500\nREPLAY: 200 OK PAID 500\n422 CONFLICT: payload mismatch!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khóa `Idempotency-Key` nên có thời gian hết hạn (TTL, ví dụ 24 giờ – 7 ngày) và dùng partition thay vì giữ vĩnh viễn trong cùng bảng Ledger DB?',
      'Nếu Request 1 mang `Idempotency-Key: k_1` đang chạy dở (`IN_PROGRESS`) mà Request 2 cùng key `k_1` bay tới, tại sao trả `409 Conflict` lại tốt hơn việc bắt Request 2 đứng giữ kết nối chờ Request 1 xong?',
      'Nếu bạn có chuỗi gọi `App → Gateway → Order → Payment`, bạn nên bật tự động Retry ở tầng nào và tắt ở tầng nào để tránh Retry Amplification?',
      'Tại sao `fetch()` mặc định không đặt timeout lại đặc biệt nguy hiểm khi chạy ở Backend Node.js phục vụ hàng nghìn người dùng đồng thời?',
    ],
  },
  quiz: [
    {
      id: 'm9-02-q1',
      kind: 'single',
      prompt: 'Sự khác biệt chính xác giữa **Connect Timeout** và **Read Timeout** là gì?',
      options: [
        'Connect Timeout giới hạn thời gian mở TCP/TLS; Read Timeout giới hạn thời gian chờ dữ liệu phản hồi',
        'Connect Timeout áp dụng cho mọi yêu cầu HTTP GET đọc dữ liệu; Read Timeout áp dụng riêng cho HTTP POST ghi dữ liệu',
        'Connect Timeout đo tổng thời gian hoàn tất toàn bộ chuỗi retry; Read Timeout chỉ đo thời gian phân giải bản ghi DNS',
        'Connect Timeout chỉ hoạt động ở tầng Reverse Proxy; Read Timeout chỉ tồn tại trong trình duyệt khi gọi API bất đồng bộ',
      ],
      correctIndex: 0,
      explanation:
        'Connect Timeout giúp cắt nhanh khi server tắt, sai cổng hoặc firewall chặn ngay pha bắt tay TCP/TLS (thường 1–2s); Read Timeout bảo vệ client khi server đã nhận request nhưng bị treo trong lúc truy vấn DB hoặc xử lý logic.',
    },
    {
      id: 'm9-02-q2',
      kind: 'single',
      prompt: 'Tại sao phải cộng thêm **Full Jitter (độ lệch ngẫu nhiên)** vào thuật toán Exponential Backoff?',
      options: [
        'Để xáo trộn thứ tự các gói tin JSON nhằm ngăn kẻ tấn công phân tích nhịp gửi dữ liệu qua mạng',
        'Để phá vỡ sự đồng bộ, tránh hàng nghìn client cùng retry một lúc gây bão Retry Storm',
        'Để rút ngắn tổng thời gian chờ giữa các lần thử lại và giúp trình duyệt tái sử dụng phiên TLS cũ',
        'Để phân phối đều số lần thử lại sang nhiều địa chỉ DNS khác nhau thay vì gọi lại cùng một cụm máy chủ',
      ],
      correctIndex: 1,
      explanation:
        'Nếu chỉ tăng 1s → 2s → 4s giống hệt nhau ở mọi client, toàn bộ client bị lỗi cùng lúc vẫn sẽ tiếp tục đập vào server đúng cùng một nhịp. Jitter trải phẳng các lần thử lại khắp trục thời gian để server có cơ hội phục hồi.',
    },
    {
      id: 'm9-02-q3',
      kind: 'incident',
      context:
        'Một app đặt đồ ăn gọi `POST /orders` gặp mạng yếu nên hết Read Timeout ở giây thứ 3. SDK tự động retry thêm 2 lần nữa. Kết quả khách nhận 3 phần bún bò y hệt nhau và ví điện tử bị trừ tiền 3 lần!',
      prompt: 'Nguyên nhân gốc rễ và hướng xử lý đúng chuẩn Production nhất là gì?',
      options: [
        'Đổi API tạo đơn hàng sang phương thức HTTP GET để tầng HTTP client tự nhận biết tính lũy đẳng và không tạo bản ghi mới',
        'Thiếu Idempotency: cần gửi `Idempotency-Key` cố định khi retry và khóa key bằng UNIQUE trong DB transaction',
        'Tăng Read Timeout lên 15 phút kết hợp khóa nút bấm trên giao diện mobile để đảm bảo ứng dụng không bao giờ timeout nữa',
        'Tắt hoàn toàn cơ chế tự động retry trong SDK và chuyển sang lưu tạm toàn bộ đơn hàng vào bộ nhớ trình duyệt trước khi gửi',
      ],
      correctIndex: 1,
      explanation:
        'Timeout không có nghĩa là server chưa xử lý — gói tin 200 OK có thể chỉ bị rớt trên đường về. Chỉ khi gắn `Idempotency-Key` từ Client và khóa nguyên tử trong DB transaction thì retry mới đảm bảo tạo đúng 1 đơn và trừ tiền đúng 1 lần.',
    },
    {
      id: 'm9-02-q4',
      kind: 'single',
      prompt: 'Mã trạng thái HTTP nào sau đây **TUYỆT ĐỐI KHÔNG NÊN** tự động retry ở tầng HTTP client?',
      options: [
        '503 Service Unavailable (server đang tạm quá tải hoặc bảo trì)',
        '504 Gateway Timeout (upstream phản hồi quá hạn chờ tạm thời)',
        '422 Unprocessable Entity (dữ liệu sai nghiệp vụ)',
        '429 Too Many Requests (khi tuân thủ header Retry-After)',
      ],
      correctIndex: 2,
      explanation:
        '`422` (cũng như `400`, `403`) là lỗi cố định từ dữ liệu hoặc quyền của client — gửi lại y nguyên 100 lần vẫn sẽ thất bại 100 lần, chỉ lãng phí tài nguyên và kéo dài thời gian chờ của người dùng.',
    },
    {
      id: 'm9-02-q5',
      kind: 'incident',
      context:
        'Trong đợt bảo trì nhẹ 5 giây của Inventory DB, lưu lượng vào Database bỗng tăng vọt gấp **27 lần** và đánh sập toàn bộ cụm dù lượng người dùng thật không hề tăng! Kiểm tra cấu hình thấy: API Gateway bật retry 3 lần, Order Service bật retry 3 lần, và Inventory Client cũng bật retry 3 lần.',
      prompt: 'Hiện tượng này gọi là gì và cách khắc phục triệt để nhất là gì?',
      options: [
        'Hiện tượng Cache Stampede — cần tăng thời gian sống TTL của Redis và bật tường lửa WAF ở tầng biên mạng',
        'Retry Amplification (3×3×3 = 27×) — chỉ bật Retry ở 1 tầng kèm Retry Budget và Deadline',
        'Hiện tượng Connection Leak — cần tăng kích thước Database Connection Pool lên gấp 30 lần và bật tự động restart',
        'Hiện tượng Split-Brain Replication — cần giảm thời gian chờ DNS xuống 5 giây và đồng bộ lại các bản sao DB',
      ],
      correctIndex: 1,
      explanation:
        'Khi nhiều tầng microservices đều tự bật retry độc lập, số request nhân lên theo cấp số mũ (`3 × 3 × 3 = 27`). Giải pháp là chỉ retry ở đúng 1 tầng, áp dụng Retry Budget và truyền Deadline để hủy sớm các request đã hết hạn.',
    },
    {
      id: 'm9-02-q6',
      kind: 'single',
      prompt: 'Client vô tình gửi lại một `Idempotency-Key` đã từng xử lý thành công cho đơn 100.000đ, nhưng lần này body JSON lại đổi thành 500.000đ. Server chuẩn Production nên xử lý ra sao?',
      options: [
        'Trả nguyên kết quả `200 OK` của giao dịch 100.000đ cũ vì hệ thống đã ghi nhận khóa đó hoàn tất thành công',
        'Tự động tính phần chênh lệch 400.000đ và thực hiện trừ bổ sung vào số dư để khớp với số tiền mới nhất',
        'Đối chiếu `request_hash` thấy lệch payload và từ chối ngay bằng lỗi `422` (hoặc `400`)',
        'Ghi đè khóa cũ bằng bản ghi mới trong bảng `idempotency_keys` rồi xử lý giao dịch 500.000đ bình thường',
      ],
      correctIndex: 2,
      explanation:
        'Nếu âm thầm trả 200 OK cũ, khách sẽ tưởng đã chuyển đủ 500.000đ; nếu trừ tiếp sẽ phá vỡ tính an toàn của key. So sánh `request_hash` và trả lỗi 422/400 giúp phát hiện ngay bug tái sử dụng khóa ở Client.',
    },
  ],
  interview: [
    {
      question:
        'Nếu Request 1 và Request 2 mang cùng một `Idempotency-Key` đến 2 instance Payment Service khác nhau vào CÙNG một mili-giây, làm sao tránh cả hai cùng kiểm tra thấy "chưa có" rồi cùng trừ tiền?',
      answer:
        'Không bao giờ dùng mô hình `SELECT` trước rồi mới `INSERT` ở tầng code ứng dụng vì dễ dính race condition TOCTOU. Phải dựa vào thao tác nguyên tử ở tầng dữ liệu: đặt ràng buộc **UNIQUE / PRIMARY KEY** trên cột `idem_key` trong chính ACID Database chứa bảng số dư và chạy `INSERT INTO idempotency_keys ... ON CONFLICT DO NOTHING` ngay đầu SQL transaction (có thể kết hợp thêm lớp Redis `SET key val NX EX 30` để chặn nhanh request trùng trước khi chạm DB). Chỉ đúng 1 request thắng khóa và đi tiếp bước trừ tiền; request còn lại thấy khóa ở trạng thái `IN_PROGRESS` nên trả về `409 Conflict` kèm `Retry-After: 1`.',
    },
    {
      question:
        'Tại sao trong hệ thống nhiều tầng (`Gateway → Service A → Service B → DB`), Timeout ở tầng ngoài bắt buộc phải lớn hơn tầng trong, và Deadline Propagation hoạt động như thế nào?',
      answer:
        'Nếu Gateway đặt Read Timeout 2s trong khi Service A đặt 5s, khi gặp request chạy mất 3s, Gateway đã cắt kết nối và báo lỗi 504 cho người dùng, nhưng Service A và DB vẫn tiếp tục đốt CPU/I/O hoàn thành một công việc không còn ai nhận (Zombie Work). Để tránh điều này, timeout tầng ngoài phải bao trùm timeout + retry tầng trong, và lý tưởng nhất là truyền mốc thời gian hết hạn tuyệt đối (`X-Request-Deadline` hoặc gRPC `grpc-timeout`) qua header: mỗi tầng trừ đi thời gian đã trôi qua, nếu ngân sách còn lại ≤ 0 thì lập tức hủy mà không gọi xuống tầng dưới nữa.',
    },
    {
      question:
        'Làm thế nào phân biệt khi nào nên dùng Retry, khi nào nên dùng Circuit Breaker và khi nào nên đẩy sang Message Queue (xử lý bất đồng bộ)?',
      answer:
        '**Retry (có Backoff + Jitter)** giải quyết các sự cố mạng chớp nhoáng kéo dài vài trăm mili-giây đến vài giây. **Circuit Breaker** bảo vệ hệ thống khi đối tác gặp sự cố kéo dài (vài chục giây đến nhiều phút), giúp trả lỗi nhanh (Fail-Fast) thay vì dồn ứ Thread Pool. Còn **Message Queue (Kafka/RabbitMQ + Outbox Pattern)** dành cho các tác vụ không cần kết quả ngay trong vòng vài giây (gửi email hóa đơn, đồng bộ điểm thưởng, webhook đối tác) để có thể thử lại bền bỉ nhiều giờ liền mà không bắt người dùng chờ.',
    },
  ],
  deliverable: {
    title: 'Thiết kế đặc tả Timeout, Retry & Idempotency cho API `POST /v1/transfers`',
    brief: `Bạn là kỹ sư Backend thiết kế luồng chuyển khoản từ: App Mobile → API Gateway → Payment Service → Core Ledger DB (biết p99 của Core Ledger DB là 450ms, p99 gọi đối tác ngân hàng là 1.200ms).
Hãy viết bản thiết kế kỹ thuật gồm 4 phần:
1) Bảng cấu hình Connect Timeout, Read Timeout và Total Budget cho từng chặng (giải thích lý do).
2) Chính sách Retry rõ ràng: đặt ở tầng nào, mã lỗi nào retry/không retry, công thức Backoff + Jitter, Retry Budget và ngưỡng Circuit Breaker.
3) Schema bảng \`idempotency_keys\` và máy trạng thái xử lý đủ 4 trường hợp: Chưa có, Đang chạy (\`IN_PROGRESS\`), Đã xong (\`COMPLETED\`) khớp hash, và Đã xong nhưng lệch \`request_hash\`.
4) Kế hoạch dọn dẹp dữ liệu (TTL / Partition) và xử lý đối soát nếu giao dịch bị treo ở \`IN_PROGRESS\`.`,
    rubric: [
      '25% Phân bổ Timeout phân tầng hợp lý (tầng ngoài > tầng trong, tách bạch Connect vs Read Timeout, bám sát số liệu p99)',
      '25% Chính sách Retry chặt chẽ (chỉ retry ở 1 tầng, đúng mã lỗi, có Full Jitter, Retry Budget ≤ 10% và Circuit Breaker)',
      '30% Thiết kế `idempotency_keys` nguyên tử trong ACID DB xử lý đủ 4 nhánh trạng thái (kể cả race condition `409` và lệch `request_hash` → `422`)',
      '20% Có phương án vận hành dài hạn: TTL/Partition chống phình bảng DB và Reconciliation cho bản ghi treo `IN_PROGRESS`',
    ],
    sampleSolution: `### 1) Ngân sách Timeout phân tầng (từ trong ra ngoài)
- **Ledger DB Query Timeout:** \`1.2s\` (khoảng 2.5× p99 = 450ms).
- **Payment Service → Bank Partner:** Connect \`1.0s\`, Read \`3.0s\` (khoảng 2.5× p99 = 1.2s).
- **API Gateway → Payment Service:** Connect \`0.5s\`, Read \`4.5s\` (bao trùm DB + Bank + overhead).
- **App Mobile → API Gateway:** Connect \`2.0s\`, Read \`6.0s\`, Total Budget (gồm tối đa 2 lần retry): \`18.0s\`.
- **Deadline Propagation:** Gateway gắn header \`X-Request-Deadline\` để các service phía sau tự hủy nếu thời gian còn lại < 200ms.

### 2) Chính sách Retry, Retry Budget & Circuit Breaker
- **Tầng Retry:** CHỈ bật ở App Mobile (tắt retry tự động cho \`POST\` tại Gateway và Payment Service để tránh Retry Amplification).
- **Điều kiện Retry:** Chỉ retry lỗi mạng/timeout và HTTP \`408\`, \`429\`, \`502\`, \`503\`, \`504\`, hoặc \`409\` kèm mã lỗi \`IDEMPOTENCY_IN_PROGRESS\`. Tuyệt đối không retry \`400\`, \`401\`, \`403\`, \`422\`.
- **Công thức:** Tối đa 3 lần gửi (1 gốc + 2 retry), Full Jitter: \`sleep = random(0, min(6000, 500 × 2ⁿ))\` ms (nếu gặp \`429\` thì tuân thủ \`Retry-After\` + random 0..500ms).
- **Bảo vệ cụm:** Gateway đặt **Retry Budget ≤ 10%** và **Circuit Breaker** mở mạch 30s nếu tỷ lệ lỗi 5xx của Payment Service vượt 50% trong cửa sổ 20 request.

### 3) Schema \`idempotency_keys\` và 4 nhánh trạng thái
- Cột: \`(idem_key PK, user_id, request_hash CHAR(64), status, http_status, response_body JSONB, created_at, expires_at)\` nằm cùng Ledger DB.
- **Chưa có:** \`INSERT ... ON CONFLICT DO NOTHING\` với \`status = 'IN_PROGRESS'\` trong cùng SQL Transaction trừ tiền → xong thì cập nhật \`COMPLETED\` + \`response_body\` rồi \`COMMIT\`.
- **Đang chạy (\`IN_PROGRESS\`):** Trả ngay \`409 Conflict\` + header \`Retry-After: 1\`.
- **Đã xong (\`COMPLETED\`) & khớp \`request_hash\`:** Trả nguyên \`http_status\` và \`response_body\` đã lưu, không trừ tiền lại.
- **Đã xong & lệch \`request_hash\`:** Trả ngay \`422 Unprocessable Entity\` báo lỗi tái sử dụng key sai tham số.

### 4) Vận hành dài hạn (TTL & Đối soát)
- Partition bảng \`idempotency_keys\` theo ngày (\`RANGE (created_at)\`), giữ 7 ngày rồi \`DROP PARTITION\` hàng đêm để không làm nặng Index hay gây lock DB.
- Cronjob đối soát chạy mỗi 60 giây quét các dòng bị kẹt \`IN_PROGRESS\` quá 90 giây (do pod crash giữa chừng) để truy vấn trạng thái thật từ Bank Partner rồi chốt \`COMPLETED\` hoặc hoàn tiền.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Có nên dùng một cụm Redis độc lập (không lưu vào SQL Ledger DB) làm nơi duy nhất lưu `Idempotency-Key` cho API chuyển tiền ngân hàng không? Phân tích rủi ro!',
      expectedPoints:
        'Rất rủi ro cho giao dịch tiền thật! Thứ nhất, Redis dùng cơ chế nhân bản bất đồng bộ (async replication) — nếu node Primary sập trước khi đồng bộ sang Replica, key vừa ghi sẽ biến mất khiến lần retry sau trừ tiền lần hai. Thứ hai, không thể gom Redis và SQL DB vào chung 1 transaction ACID (nếu SQL đã commit trừ tiền nhưng lệnh ghi Redis rớt mạng thì mất khóa). Chuẩn Production là lưu `idempotency_keys` trong **cùng ACID Database với bảng số dư**; Redis chỉ nên đóng vai trò cache đọc nhanh hoặc khóa tạm `IN_PROGRESS` lớp ngoài.',
    },
    {
      role: 'Security Lead',
      question:
        'Kẻ tấn công phát hiện hệ thống dùng `Idempotency-Key` do Client gửi lên nên cố tình gửi key trùng với một giao dịch cũ của người dùng KHÁC để dò xem `response_body` của nạn nhân. Bạn ngăn chặn thế nào?',
      expectedPoints:
        'Tuyệt đối không được lấy `idem_key` toàn cục mà không ràng buộc danh tính người dùng! Phải đặt khóa duy nhất là **cặp tổ hợp `(user_id, idem_key)`** (Composite Primary Key) — trong đó `user_id` lấy từ JWT/Session đã xác thực ở server chứ không lấy từ body client gửi. Nhờ đó user A không bao giờ chạm tới hay đọc lén được response đã lưu của user B. Ngoài ra, nên giới hạn độ dài và ký tự hợp lệ của `Idempotency-Key` (ví dụ UUID ≤ 64 ký tự) để chống bơm rác làm đầy DB.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Tại sao khi Payment Service đang quá tải nặng (tỷ lệ lỗi 80%), việc tiếp tục retry ở 100% client vẫn có thể làm tình hình tồi tệ hơn dù đã dùng Full Jitter rất tốt?',
      expectedPoints:
        'Full Jitter chỉ dàn trải lưu lượng theo thời gian chứ **không làm giảm tổng số request**! Khi tỷ lệ lỗi là 80% và mỗi client retry 3 lần, tổng tải bắn vào hệ thống đang hấp hối vẫn tăng gấp 3–4 lần, kéo dài thời gian chết (MTTR). Cần kết hợp thêm **Circuit Breaker** (ngắt mạch tạm thời, trả Fail-Fast để giảm tải về 0 cho server kịp hồi sức) và **Retry Budget** (chỉ cho phép lượng retry tối đa bằng 10% lưu lượng bình thường).',
    },
  ],
};
