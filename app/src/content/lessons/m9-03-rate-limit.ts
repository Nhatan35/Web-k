import type { Lesson } from '../../types';

export const m9_03_rate_limit: Lesson = {
  slug: 'm9-03-rate-limit',
  module: 9,
  order: 3,
  code: '9.3',
  title: 'Rate Limiting — chống quá tải & bot',
  subtitle: 'Hiểu 4 thuật toán giới hạn tốc độ kinh điển (Fixed Window, Sliding Window, Token Bucket, Leaky Bucket), triển khai phân tán bằng Redis và chuẩn HTTP 429 + Retry-After.',
  minutes: 18,
  level: 'intermediate',
  simulator: 'rate-limiter',
  outcomes: [
    'Giải thích vai trò của Rate Limiting trong bảo vệ tài nguyên, chống brute-force OTP/mật khẩu và kiểm soát chi phí API',
    'So sánh chính xác ưu nhược điểm của 4 thuật toán: Fixed Window, Sliding Window, Token Bucket và Leaky Bucket',
    'Hiểu cách xây dựng Distributed Rate Limiter dùng Redis + Lua Script để tránh race condition khi có nhiều server',
    'Đọc và trả về đúng chuẩn mã `429 Too Many Requests` kèm header `Retry-After` và `X-RateLimit-*`',
  ],
  nodes: [
    { id: 'user', kind: 'browser', label: 'Khách bình thường', sublabel: '2 req/s', x: 140, y: 140 },
    { id: 'bot', kind: 'attacker', label: 'Bot săn vé / DDoS', sublabel: '500 req/s!', x: 140, y: 330 },
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Rate Limiter Middleware', x: 430, y: 230 },
    { id: 'redis', kind: 'cache', label: 'Redis Cluster', sublabel: 'Bộ đếm nguyên tử (Lua)', x: 660, y: 110 },
    { id: 'api', kind: 'server', label: 'Backend API', sublabel: 'Được bảo vệ êm ái', x: 840, y: 230 },
  ],
  edges: [
    { from: 'user', to: 'gw', label: 'Lưu lượng sạch' },
    { from: 'bot', to: 'gw', label: 'Bão request', dashed: true },
    { from: 'gw', to: 'redis', label: 'Kiểm tra & trừ token' },
    { from: 'gw', to: 'api', label: 'Chỉ cho phép lưu lượng hợp lệ' },
  ],
  steps: [
    {
      title: 'Vấn đề: 1 con bot cào dữ liệu làm sập toàn bộ web của hàng triệu khách thật!',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Khi không có Rate Limiter, một kẻ xấu chạy script bắn **500 request/giây** vào API `/login` (dò mật khẩu) hoặc `/search` (quét giá sản phẩm). CPU và Database chạm 100%, khiến toàn bộ khách hàng thật không thể truy cập được!',
      visibleNodes: ['user', 'bot', 'gw', 'api'],
      highlight: ['bot', 'api'],
      packets: [
        { from: 'bot', to: 'gw', type: 'error', label: '500 req/s (Bot spam!)' },
        { from: 'gw', to: 'api', type: 'error', label: 'Chuyển thẳng hết vào DB!' },
        { from: 'user', to: 'gw', type: 'request', label: 'Khách thật bấm mua hàng' },
        { from: 'api', to: 'user', type: 'lost', label: '504 Timeout (Chết lây!)' },
      ],
      metrics: { 'CPU Backend': '100% (Quá tải)', 'Khách thật': 'Không mua được hàng' },
    },
    {
      title: 'Đặt Rate Limiter ngay tại API Gateway với bộ đếm dùng chung trên Redis',
      shortTitle: 'Redis Limiter',
      phase: 'setup',
      body: 'Nếu đếm trong RAM riêng từng server, bot gửi qua 5 server sẽ lọt gấp 5 lần hạn mức! Vì vậy mọi Gateway cùng gọi vào **Redis** (độ trễ < 1ms) dùng **Lua Script nguyên tử** để kiểm tra hạn mức theo `user_id`, `API key` hoặc `IP`.',
      visibleNodes: ['user', 'bot', 'gw', 'redis', 'api'],
      highlight: ['gw', 'redis'],
      packets: [
        { from: 'user', to: 'gw', type: 'request', label: 'GET /products (User An)' },
        { from: 'gw', to: 'redis', type: 'request', label: 'EVAL token_bucket(user:An)' },
        { from: 'redis', to: 'gw', type: 'response', label: 'Còn 59/60 token → CHO QUA' },
        { from: 'gw', to: 'api', type: 'request', label: 'Xử lý bình thường' },
      ],
      metrics: { 'Độ trễ kiểm tra Redis': '< 1ms', 'Trạng thái': 'Đồng bộ toàn cụm' },
    },
    {
      title: 'Chặn Bot ngay cửa bằng mã `429 Too Many Requests` + `Retry-After`',
      shortTitle: 'Chặn 429',
      phase: 'solution',
      body: 'Khi Bot vượt quá hạn mức (ví dụ 60 req/phút), Gateway **chặn đứng ngay tại cửa** — tuyệt đối không để chạm tới Backend/DB — và trả mã **`429 Too Many Requests`** kèm header `Retry-After: 45` và `X-RateLimit-Remaining: 0`.',
      visibleNodes: ['user', 'bot', 'gw', 'redis', 'api'],
      highlight: ['gw', 'bot'],
      packets: [
        { from: 'bot', to: 'gw', type: 'request', label: 'Request #61 trong 1 giây' },
        { from: 'gw', to: 'redis', type: 'request', label: 'Tokens = 0!' },
        { from: 'gw', to: 'bot', type: 'error', label: '429 Too Many Requests (Retry-After: 45)' },
      ],
      metrics: { 'Mã trả về': '429 Too Many Requests', 'Tải xuống DB': '0 req từ Bot!' },
    },
    {
      title: 'Cạm bẫy của Fixed Window vs sức mạnh của Token Bucket',
      shortTitle: 'Token Bucket',
      phase: 'solution',
      body: '**Fixed Window** (đếm theo từng phút tròn 10:00, 10:01) có lỗ hổng "đột biến ở ranh giới": bot bắn 100 req lúc 10:00:59 và 100 req lúc 10:01:01 → lọt **200 req trong 2 giây**! **Token Bucket** giải quyết gọn: xô chứa tối đa `burst` xu và nạp đều `rate` xu/giây — vừa cho phép người dùng thật bùng nổ ngắn, vừa giữ tốc độ trung bình an toàn.',
      visibleNodes: ['user', 'gw', 'redis', 'api'],
      highlight: ['redis'],
      packets: [
        { from: 'redis', to: 'gw', type: 'event', label: 'Xô 10 xu • Nạp 2 xu/s' },
        { from: 'user', to: 'gw', type: 'request', label: 'Burst 5 ảnh cùng lúc → OK!' },
        { from: 'gw', to: 'api', type: 'response', label: 'Trừ 5 xu, còn 5 xu' },
      ],
      metrics: { 'Cho phép Burst ngắn': 'Có (tới kích thước xô)', 'Lỗi ranh giới phút': 'Đã loại bỏ' },
    },
    {
      title: 'Tóm tắt: Chọn đúng thuật toán & đúng khóa định danh',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Dùng **Token Bucket** cho hầu hết API web (linh hoạt, nhẹ RAM), **Leaky Bucket** khi cần tốc độ đầu ra đều tăm tắp (gọi API ngân hàng/đối tác), và **Sliding Window** khi cần giới hạn chính xác tuyệt đối (gửi SMS OTP tối đa 3 tin/10 phút).',
      visibleNodes: ['user', 'bot', 'gw', 'redis', 'api'],
      highlight: ['gw', 'api'],
      packets: [
        { from: 'user', to: 'api', type: 'response', label: 'Khách thật luôn mượt' },
        { from: 'gw', to: 'bot', type: 'error', label: 'Bot bị chặn gọn 429' },
      ],
      metrics: { 'Thử ngay': 'Rate Limiter Sim ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Rate Limiting (giới hạn tần suất) là "van điều áp" bắt buộc của mọi API công khai: nó ngăn một người dùng quá khích, một đoạn code client bị vòng lặp vô hạn, hoặc một cuộc tấn công bot làm cạn kiệt tài nguyên của toàn bộ hệ thống.',
    beginnerAnalogy: {
      headline: 'Token Bucket giống hệt trò chơi "Phiếu gắp thú" phát đều mỗi giây!',
      story:
        '- Bạn có một **chiếc hộp chứa tối đa 10 phiếu** (`Burst Capacity = 10`). Cứ mỗi 1 giây, máy tự động thả thêm **2 phiếu mới** vào hộp (`Refill Rate = 2/s`). Nếu hộp đã đầy 10 phiếu thì phiếu thừa rơi ra ngoài.\n- Mỗi lần gửi 1 request vào server, bạn phải lấy **1 phiếu** ra trả.\n- Nếu bạn đột ngột bấm mở 1 trang cần tải 8 API cùng lúc, hộp có sẵn 10 phiếu nên đi qua mượt mà ngay lập tức! Nhưng nếu con bot bắn liên tục 50 request/giây, chỉ sau chưa đầy 1 giây hộp cạn sạch phiếu → mọi request tiếp theo bị từ chối (`429`) cho đến khi phiếu mới được nạp vào!',
      mapping: [
        { realLife: 'Chiếc hộp chứa tối đa 10 phiếu', techConcept: 'Bucket Capacity (Burst)', meaning: 'Số request tối đa được phép gửi dồn dập trong chốc lát.' },
        { realLife: 'Tốc độ thả thêm 2 phiếu/giây', techConcept: 'Refill Rate', meaning: 'Tốc độ xử lý trung bình bền vững cho phép về lâu dài.' },
        { realLife: 'Hộp hết phiếu, bảo vệ mời đứng chờ 5 giây', techConcept: '`429 Too Many Requests` + `Retry-After`', meaning: 'Từ chối lịch sự kèm chỉ dẫn thời điểm client nên thử lại.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh 4 thuật toán Rate Limiting kinh điển',
        paragraphs: [
          'Mỗi thuật toán đánh đổi giữa độ chính xác, dung lượng bộ nhớ trên Redis và khả năng xử lý lưu lượng đột biến (burst):',
        ],
        table: {
          headers: ['Thuật toán', 'Cách hoạt động', 'Ưu điểm', 'Nhược điểm'],
          rows: [
            ['**Fixed Window Counter**', 'Đếm số request trong từng khung cố định (vd: mỗi phút tròn).', 'Cực đơn giản (`INCR` + `EXPIRE`), tốn rất ít RAM.', 'Lỗi **đột biến ở ranh giới**: có thể lọt gấp đôi hạn mức quanh giây 59–01.'],
            ['**Sliding Window Log / Counter**', 'Tính trọng số giữa khung trước và khung hiện tại (hoặc lưu timestamp).', 'Khắc phục lỗi ranh giới, đếm cực kỳ chính xác.', 'Sliding Log tốn nhiều RAM (lưu mọi timestamp); Sliding Counter là bản tối ưu gần đúng rất tốt.'],
            ['**Token Bucket**', 'Xô chứa tối đa B token, nạp đều R token/giây; mỗi req tốn 1 token.', 'Cho phép burst ngắn tốt cho UX, chỉ cần lưu 2 số `(tokens, last_refill)` trên Redis.', 'Khó tinh chỉnh 2 tham số `burst` và `rate` cho hợp mọi endpoint.'],
            ['**Leaky Bucket**', 'Request xếp hàng vào xô và chảy ra với tốc độ cố định (FIFO).', 'Làm phẳng lưu lượng đầu ra đều tăm tắp, bảo vệ DB/đối tác yếu.', 'Khi có burst hợp lệ, request mới phải xếp hàng chờ hoặc bị rớt.'],
          ],
        },
      },
      {
        heading: 'Các HTTP Header chuẩn cho Rate Limiting',
        paragraphs: [
          'Một API chuyên nghiệp luôn thông báo minh bạch hạn mức còn lại để client chủ động giảm tốc thay vì đâm đầu vào `429`:',
        ],
        code: {
          language: 'http',
          caption: 'Phản hồi chuẩn khi khách hàng vượt quá hạn mức',
          content: `HTTP/1.1 429 Too Many Requests
Content-Type: application/json
Retry-After: 30
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1735689660

{
  "error": "rate_limit_exceeded",
  "message": "Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau 30 giây."
}`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Chặn nhầm cả văn phòng / trường đại học vì chỉ giới hạn theo IP!',
        scenario: 'Rate Limiter đặt giới hạn 60 req/phút theo địa chỉ IP. Một tòa nhà văn phòng 500 nhân viên dùng chung 1 IP Public (qua NAT) cùng mở app đặt cơm trưa.',
        impact: 'Chỉ trong 2 giây, 500 nhân viên gửi hết 60 request → 490 người còn lại đều bị khóa oan `429`!',
        mitigation: 'Với endpoint đã đăng nhập, **luôn giới hạn theo `user_id` hoặc `API key`**. Chỉ dùng IP cho các endpoint công khai (như `/login`, `/register`) và đặt ngưỡng phù hợp kết hợp CAPTCHA/device fingerprint.',
      },
      {
        title: 'Race Condition trên Redis khi dùng GET rồi mới SET',
        scenario: '2 request đến 2 server khác nhau cùng lúc, cả 2 gọi `GET count` đều thấy `59` (< 60), rồi cả 2 cùng cho qua và tăng lên 60.',
        impact: 'Khi có hàng trăm request đồng thời (bot săn voucher), hàng chục request vượt rào trót lọt!',
        mitigation: 'Đóng gói toàn bộ logic đọc-tính-ghi vào **1 Redis Lua Script** (`EVALSHA`) vì Redis thực thi mỗi Lua script đơn luồng và hoàn toàn nguyên tử (atomic).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xử lý khi Redis Rate Limiter bị sập',
        junior: 'Không nghĩ tới tình huống Redis chết → toàn bộ API trả lỗi 500 sập luôn cả hệ thống bán hàng.',
        senior: 'Chọn rõ chiến lược **Fail-Open** (cho qua tạm với fallback local in-memory limiter để không mất doanh thu) cho API đọc/mua hàng, hoặc **Fail-Closed** (chặn cứng) cho API cực nhạy cảm như gửi OTP tốn tiền SMS.',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần bật Rate Limiting ở Backend là chống được mọi cuộc tấn công DDoS.',
        truth: 'Rate Limiting ở tầng ứng dụng (L7) chặn tốt bot/scraping/brute-force, nhưng nếu kẻ tấn công bơm 500 Gbps lưu lượng rác làm nghẽn cả đường truyền mạng vào máy chủ (L3/L4 DDoS) thì gói tin đã đánh sập router trước khi kịp tới code Backend. Chống DDoS cần thêm **CDN/WAF biên mạng** (như Cloudflare, AWS Shield).',
      },
    ],
    references: [
      { label: 'RFC 6585 — Additional HTTP Status Codes (429 Too Many Requests)', url: 'https://datatracker.ietf.org/doc/html/rfc6585#section-4' },
      { label: 'Stripe Engineering — Scaling your API with rate limiters', url: 'https://stripe.com/blog/rate-limiters' },
    ],
  },
  realWorld: [
    {
      app: 'Các app ngân hàng & Ví điện tử VN (gửi SMS OTP)',
      tag: 'Chống SMS Pumping',
      title: 'Cơn ác mộng "đốt tiền SMS OTP" nếu thiếu Rate Limit chặt',
      story:
        'Mỗi tin nhắn SMS Brandname gửi OTP tốn khoảng 600–900đ. Nhiều startup mới ra mắt quên đặt Rate Limit cho nút "Gửi lại mã OTP" đã bị bot spam gửi **100.000 tin nhắn trong 1 đêm**, bay mất gần 100 triệu đồng tiền cước viễn thông! Các ví lớn áp dụng đa tầng: tối đa **1 tin/60 giây** mỗi SĐT, **5 tin/ngày** mỗi SĐT, và giới hạn theo IP/thiết bị.',
      takeaway: 'Mọi endpoint phát sinh chi phí thật (SMS, Email, gọi AI LLM, sinh PDF) phải có Rate Limit đa tầng ngay từ ngày đầu ra mắt.',
    },
  ],
  lab: {
    folderPath: 'labs/m9-03-rate-limiter',
    summary: 'Thử nghiệm 4 thuật toán trên **Rate Limiter Simulator** (Tab ④) để quan sát tận mắt lỗi ranh giới của Fixed Window và độ mượt của Token Bucket.',
    tools: ['Rate Limiter Simulator', 'Terminal', 'curl'],
    steps: [
      {
        title: 'So sánh Fixed Window và Token Bucket trong Simulator',
        instruction: 'Chuyển sang Tab ④, chọn chế độ **Fixed Window** rồi bấm gửi dồn dập quanh mốc chuyển giây để thấy số request lọt qua vượt ngưỡng. Sau đó đổi sang **Token Bucket** và thử lại.',
      },
      {
        title: 'Kiểm tra header Rate Limit thực tế từ GitHub Public API',
        instruction: 'Chạy `curl -I` tới GitHub API để quan sát các header `x-ratelimit-*` chuẩn ngoài đời thực.',
        command: 'curl.exe -sI https://api.github.com/zen | findstr /i "ratelimit"',
        expectedOutput: 'x-ratelimit-limit: 60 | x-ratelimit-remaining: 59 | x-ratelimit-reset: ...',
        tip: 'Trên macOS/Linux thay `findstr /i` bằng `grep -i`.',
      },
    ],
    reflectionQuestions: [
      'Với nút "Gửi mã SMS OTP" và với API "Xem danh sách sản phẩm", bạn sẽ chọn thuật toán và khóa định danh (key) nào cho từng loại?',
      'Vì sao nên đặt Rate Limiter ở tầng API Gateway/Edge thay vì đặt sâu bên trong code tầng Database?',
    ],
  },
  quiz: [
    {
      id: 'm9-03-q1',
      kind: 'single',
      prompt: 'Mã trạng thái HTTP chuẩn để báo cho client biết họ đã vượt quá giới hạn tốc độ yêu cầu là gì?',
      options: ['403 Forbidden', '429 Too Many Requests', '502 Bad Gateway', '409 Conflict'],
      correctIndex: 1,
      explanation: 'RFC 6585 định nghĩa `429 Too Many Requests` chuyên biệt cho Rate Limiting, thường đi kèm header `Retry-After`.',
    },
    {
      id: 'm9-03-q2',
      kind: 'single',
      prompt: 'Nhược điểm nổi tiếng nhất của thuật toán **Fixed Window Counter** là gì?',
      options: [
        'Tốn hàng gigabyte RAM cho mỗi người dùng',
        'Hiện tượng đột biến ở ranh giới cửa sổ (Edge Burst): cho phép lọt tới gấp đôi hạn mức trong thời gian rất ngắn quanh mốc chuyển phút',
        'Không thể cài đặt trên Redis',
        'Luôn chặn luôn cả request đầu tiên',
      ],
      correctIndex: 1,
      explanation: 'Nếu hạn mức là 100 req/phút, gửi 100 req lúc 00:59 và 100 req lúc 01:01 sẽ lọt 200 req chỉ trong 2 giây.',
    },
    {
      id: 'm9-03-q3',
      kind: 'incident',
      context: 'Một hệ thống có 10 máy chủ API chạy sau Load Balancer. Lập trình viên viết bộ đếm Rate Limit lưu trong biến `Map` trong RAM của từng máy chủ (limit = 10 req/phút). Bot vẫn gọi trót lọt 95 request trong 1 phút mà không bị chặn!',
      prompt: 'Vì sao xảy ra lỗ hổng này và khắc phục thế nào?',
      options: [
        'Vì JavaScript Map không đếm được quá 10',
        'Vì 10 máy chủ có 10 bộ đếm tách biệt (10 × 10 = 100 req) → cần dùng kho lưu trữ tập trung như Redis kết hợp Lua Script nguyên tử',
        'Vì thiếu HTTPS',
        'Vì Load Balancer không hỗ trợ HTTP 429',
      ],
      correctIndex: 1,
      explanation: 'Trong hệ thống nhiều server, trạng thái Rate Limit phải chia sẻ tập trung trên Redis (hoặc đồng bộ qua gossip/sticky) để tránh hạn mức bị nhân lên theo số instance.',
    },
    {
      id: 'm9-03-q4',
      kind: 'single',
      prompt: 'Tại sao giới hạn tốc độ CHỈ dựa vào địa chỉ IP lại dễ gây hại cho người dùng thật trên các API đã đăng nhập?',
      options: [
        'Vì địa chỉ IP không thể đọc được ở Backend',
        'Vì hàng trăm người dùng trong cùng văn phòng, quán cà phê hoặc mạng 4G (CGNAT) dùng chung 1 địa chỉ IP Public',
        'Vì IPv4 chỉ có 100 địa chỉ',
        'Vì trình duyệt tự đổi IP sau mỗi 1 giây',
      ],
      correctIndex: 1,
      explanation: 'NAT/CGNAT gom nhiều người dùng thật sau 1 IP duy nhất. Với endpoint đã đăng nhập, phải giới hạn theo `user_id` hoặc `API key`.',
    },
    {
      id: 'm9-03-q5',
      kind: 'single',
      prompt: 'Thuật toán nào phù hợp nhất khi bạn vừa muốn cho phép người dùng tải dồn dập 10 API cùng lúc khi vừa mở trang, vừa giữ tốc độ trung bình lâu dài ở mức 2 req/s?',
      options: ['Fixed Window', 'Token Bucket', 'Leaky Bucket không hàng đợi', 'Không thuật toán nào làm được'],
      correctIndex: 1,
      explanation: 'Token Bucket với `capacity = 10` và `refill_rate = 2/s` sinh ra đúng cho bài toán này: cho phép burst tới 10 ngay lập tức, sau đó giữ đều 2 req/s.',
    },
  ],
  interview: [
    {
      question: 'Tại sao khi cài đặt Token Bucket trên Redis lại nên dùng Lua Script thay vì gọi riêng 2 lệnh `GET` rồi `SET` từ Backend?',
      answer:
        'Giữa thời điểm `GET` và `SET` từ Backend, nhiều request song song khác cũng có thể đọc cùng một giá trị token cũ rồi cùng trừ, gây race condition cho phép vượt hạn mức. Redis chạy đơn luồng và đảm bảo mỗi **Lua Script** thực thi hoàn toàn nguyên tử (không bị lệnh khác chen ngang), đồng thời giảm số vòng RTT từ 2 xuống chỉ còn 1.',
    },
  ],
  deliverable: {
    title: 'Thiết kế ma trận Rate Limit cho một nền tảng thương mại điện tử',
    brief: `Thiết kế chính sách Rate Limit cho 3 endpoint khác nhau:
1) \`POST /api/auth/otp\` (gửi SMS OTP tốn 800đ/tin)
2) \`GET /api/products\` (xem danh sách sản phẩm)
3) \`POST /api/orders\` (tạo đơn hàng đã đăng nhập)
Với mỗi endpoint, chỉ rõ: Khóa định danh (Key), Thuật toán, Hạn mức, và Hành vi khi Redis gặp sự cố (Fail-Open hay Fail-Closed).`,
    rubric: [
      '35% Chọn đúng Key cho từng endpoint (không dùng thuần IP cho API đã đăng nhập; kết hợp SĐT + IP cho OTP)',
      '35% Chọn thuật toán & ngưỡng hợp lý (OTP cực chặt, Products thoáng cho burst)',
      '30% Phân biệt rõ Fail-Closed cho OTP (tránh đốt tiền SMS) vs Fail-Open (kèm fallback local) cho xem sản phẩm',
    ],
    sampleSolution: `- **1) \`POST /api/auth/otp\`:**\n  - Key: Đa tầng \`phone\` (1 req/60s, max 5 req/ngày) + \`ip\` (10 req/10 phút).\n  - Thuật toán: Sliding Window. Redis lỗi: **Fail-Closed** (chặn để tránh bị bot đốt tiền SMS).\n- **2) \`GET /api/products\`:**\n  - Key: \`user_id\` (hoặc \`ip\` nếu khách vãng lai).\n  - Thuật toán: Token Bucket (Burst 30, Refill 5 req/s). Redis lỗi: **Fail-Open** + in-memory fallback để không gián đoạn mua sắm.\n- **3) \`POST /api/orders\`:**\n  - Key: \`user_id\`.\n  - Thuật toán: Token Bucket (Burst 3, Refill 1 req/5s) + kết hợp \`Idempotency-Key\`. Redis lỗi: fallback local limiter chặt.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nếu kẻ tấn công dùng 10.000 máy tính ma (Botnet) với 10.000 IP khác nhau cùng thử đăng nhập vào 1 tài khoản duy nhất `admin@company.com`, Rate Limit theo IP có chặn được không?',
      expectedPoints: 'KHÔNG! Vì mỗi IP chỉ gửi 1–2 lần nên qua mặt hoàn toàn IP Rate Limit. Phải kết hợp **Rate Limit theo tài khoản đích (`username/email`)** (ví dụ sai 5 lần khóa tạm hoặc yêu cầu CAPTCHA/2FA) — nhưng cẩn thận không khóa vĩnh viễn để tránh kẻ xấu cố tình khóa tài khoản khách thật (Account Lockout DoS).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Khi trả về `429 Too Many Requests`, có nên đặt thời gian `Retry-After` cố định giống hệt nhau (ví dụ đúng 60 giây) cho mọi client bị chặn không?',
      expectedPoints: 'Nên thêm một chút **Jitter ngẫu nhiên** (ví dụ 55–75 giây) hoặc khuyến nghị client cộng Jitter khi retry, tránh việc hàng nghìn client bị chặn cùng lúc lại đồng loạt quay lại sau đúng 60 giây tạo thành đợt sóng bão thứ hai.',
    },
  ],
};
