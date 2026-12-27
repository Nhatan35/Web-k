import type { Lesson } from '../../types';

export const m9_03_rate_limit: Lesson = {
  slug: 'm9-03-rate-limit',
  module: 9,
  order: 3,
  code: '9.3',
  title: 'Rate Limiting — chống quá tải & bot',
  subtitle:
    'Làm chủ 4 thuật toán giới hạn tốc độ kinh điển (Fixed Window, Sliding Window, Token Bucket, Leaky Bucket), triển khai phân tán nguyên tử bằng Redis + Lua Script và chuẩn HTTP 429 + Retry-After.',
  minutes: 24,
  level: 'intermediate',
  simulator: 'rate-limiter',
  practicalGoal: {
    goal: 'Thiết kế và triển khai hệ thống Rate Limiting phân tán chuẩn Production ở tầng API Gateway/Edge để bảo vệ tài nguyên máy chủ, ngăn chặn bot săn voucher, chặn đốt tiền SMS OTP/AI API và giữ cho người dùng thật luôn mượt mà.',
    applications: [
      {
        situation: 'Bảo vệ nút "Gửi lại mã SMS OTP" hoặc endpoint gọi AI LLM tốn tiền thật trên mỗi request',
        howYouUseIt:
          'Áp dụng Sliding Window đa tầng theo `phone_number` (1 tin/60s, tối đa 5 tin/ngày) + `IP` + thiết bị và bật chế độ **Fail-Closed** khi Redis lỗi để không bị bot đốt hàng trăm triệu tiền cước trong một đêm.',
      },
      {
        situation: 'Bảo vệ API tìm kiếm/đặt hàng trong đợt Flash Sale 11.11 có hàng nghìn bot săn deal',
        howYouUseIt:
          'Dùng Distributed **Token Bucket** trên Redis + Lua Script tại API Gateway để khách thật mở trang tải dồn dập 10 API vẫn mượt mà, còn bot bắn 500 req/s bị chặn đứng `429` ngay cửa trước khi chạm Database.',
      },
      {
        situation: 'Tích hợp gọi API đối tác/ngân hàng có giới hạn cứng 20 req/giây',
        howYouUseIt:
          'Áp dụng **Leaky Bucket** (Outbound Traffic Shaping) để làm phẳng lưu lượng gửi ra đều tăm tắp 20 req/s và chủ động đọc `Retry-After` / `X-RateLimit-Remaining` để không bị đối tác khóa tài khoản.',
      },
    ],
    usedBy: ['Backend Developer', 'Platform / Gateway Engineer', 'Security Engineer', 'Site Reliability Engineer (SRE)'],
  },
  outcomes: [
    'Giải thích rõ 4 vai trò cốt lõi của Rate Limiting: bảo vệ tài nguyên (Availability), chống brute-force/scraping (Security), kiểm soát chi phí (Cost) và chia sẻ công bằng (Fairness)',
    'So sánh chính xác nguyên lý, ưu nhược điểm và kịch bản dùng của 4 thuật toán: Fixed Window, Sliding Window, Token Bucket và Leaky Bucket',
    'Hiểu và viết được Distributed Token Bucket nguyên tử bằng **Redis + Lua Script** để loại bỏ hoàn toàn race condition trên cụm nhiều server',
    'Thiết kế bộ header chuẩn `429 Too Many Requests` (`Retry-After`, `RateLimit-*`), chọn đúng khóa định danh (Key) chống chặn nhầm NAT, và chọn chiến lược Fail-Open vs Fail-Closed',
  ],
  nodes: [
    { id: 'user', kind: 'browser', label: 'Khách bình thường', sublabel: '2 req/s (User An)', x: 135, y: 135 },
    { id: 'bot', kind: 'attacker', label: 'Bot săn vé / DDoS', sublabel: '500 req/s!', x: 135, y: 340 },
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Rate Limiter Middleware', x: 420, y: 235 },
    { id: 'redis', kind: 'cache', label: 'Redis Cluster', sublabel: 'Bộ đếm nguyên tử (Lua)', x: 660, y: 115 },
    { id: 'api', kind: 'server', label: 'Backend API', sublabel: 'Được bảo vệ êm ái', x: 855, y: 235 },
  ],
  edges: [
    { from: 'user', to: 'gw', label: 'Lưu lượng sạch' },
    { from: 'bot', to: 'gw', label: 'Bão request', dashed: true },
    { from: 'gw', to: 'redis', label: 'Kiểm tra & trừ token' },
    { from: 'gw', to: 'api', label: 'Chỉ cho lưu lượng hợp lệ' },
  ],
  steps: [
    {
      title: 'Vấn đề: Một con bot 500 req/s đánh sập web của hàng triệu khách thật!',
      shortTitle: 'Bot đánh sập',
      phase: 'problem',
      body: 'Khi không có van điều tiết (Rate Limiter), chỉ một kẻ xấu chạy script Python bắn **500 request/giây** vào `/login` (dò mật khẩu) hoặc `/search` (cào giá sản phẩm). Toàn bộ CPU Backend và kết nối Database chạm 100%, khiến khách hàng thật bấm mua hàng cũng bị `504 Gateway Timeout` chết lây!',
      visibleNodes: ['user', 'bot', 'gw', 'api'],
      highlight: ['bot', 'api'],
      packets: [
        { from: 'bot', to: 'gw', type: 'error', label: '500 req/s (Bot spam!)' },
        { from: 'gw', to: 'api', type: 'error', label: 'Đẩy thẳng hết vào DB!' },
        { from: 'user', to: 'gw', type: 'request', label: 'Khách thật bấm thanh toán' },
        { from: 'api', to: 'user', type: 'lost', label: '504 Timeout (Chết lây!)' },
      ],
      metrics: { 'CPU Backend': '100% (Quá tải)', 'Bot Traffic': '500 req/s', 'Khách thật': 'Không mua được' },
    },
    {
      title: 'Sai lầm phổ biến: Đếm Rate Limit trong RAM riêng của từng server',
      shortTitle: 'Lỗ hổng RAM',
      phase: 'problem',
      body: 'Nhiều bạn mới viết một biến `Map` trong RAM của từng server Node.js/Java để đếm tối đa 60 req/phút. Nhưng thực tế hệ thống có **10 server** chạy sau Load Balancer! Con bot chỉ việc gửi đều qua 10 server là lọt trót lọt **600 req/phút** (gấp 10 lần hạn mức), chưa kể hễ restart pod là bộ đếm reset về 0!',
      callouts: [
        {
          kind: 'myth',
          title: 'Cạm bẫy Local Memory',
          text: 'Bộ đếm trong RAM từng máy chỉ dùng làm lớp dự phòng (fallback) khi Redis gặp sự cố. Với cụm nhiều server phân tán, trạng thái Rate Limit PHẢI nằm ở kho dữ liệu chia sẻ tốc độ cao!',
        },
      ],
      visibleNodes: ['bot', 'gw', 'api'],
      highlight: ['gw', 'api'],
      packets: [
        { from: 'bot', to: 'gw', type: 'error', label: 'Gửi chia đều qua 10 server' },
        { from: 'gw', to: 'api', type: 'error', label: '10 × 60 = 600 req lọt qua!' },
      ],
      metrics: { 'Hạn mức muốn đặt': '60 req/phút', 'Thực tế lọt qua': '600 req/phút (10×)', 'Nguyên nhân': 'Không dùng chung bộ đếm' },
    },
    {
      title: 'Giải pháp hạ tầng: Đặt bộ đếm tập trung trên Redis bằng Lua Script nguyên tử',
      shortTitle: 'Đếm trên Redis',
      phase: 'setup',
      body: 'Mọi node API Gateway cùng kết nối về **Redis** (độ trễ nội mạng chỉ 0.3–1ms) và thực thi một **Lua Script nguyên tử** (`EVALSHA`). Vì Redis chạy đơn luồng nên 1 lệnh Lua đọc-tính-ghi luôn khép kín tuyệt đối: 100 request cùng ập tới một mili-giây cũng không thể chen ngang gây race condition vượt rào!',
      callouts: [
        {
          kind: 'key',
          title: 'Tại sao phải đặt ở API Gateway thay vì trong từng Service?',
          text: 'Chặn càng sát biên mạng (Edge / CDN / API Gateway) càng rẻ: request rác bị loại ngay khi tốn < 0.5ms CPU, không bao giờ tốn băng thông nội bộ, kết nối DB hay làm nghẽn các microservice phía sau.',
        },
      ],
      visibleNodes: ['user', 'gw', 'redis', 'api'],
      highlight: ['gw', 'redis'],
      packets: [
        { from: 'user', to: 'gw', type: 'request', label: 'GET /products (User An)' },
        { from: 'gw', to: 'redis', type: 'request', label: 'EVALSHA token_bucket(user:An)' },
        { from: 'redis', to: 'gw', type: 'response', label: 'Còn 59/60 token → CHO QUA' },
        { from: 'gw', to: 'api', type: 'request', label: 'Xử lý bình thường' },
      ],
      metrics: { 'Độ trễ Redis': '< 1ms', 'Race Condition': '0% (Lua Atomic)', 'Phạm vi': 'Đồng bộ toàn cụm' },
    },
    {
      title: 'Chặn đứng Bot ngay cửa bằng chuẩn HTTP `429` + `Retry-After`',
      shortTitle: 'Chặn cửa 429',
      phase: 'solution',
      body: 'Ngay khi Bot dùng cạn hạn mức, API Gateway **chặn đứng ngay tại cửa** — tải xuống Backend API và DB bằng đúng **0** — rồi trả về mã chuẩn RFC 6585 là **`429 Too Many Requests`** kèm header `Retry-After: 45` và `X-RateLimit-Remaining: 0` để các client tử tế biết chính xác khi nào nên quay lại.',
      callouts: [
        {
          kind: 'good',
          title: 'Mẹo SRE chống đợt sóng bão thứ hai',
          text: 'Khi trả `Retry-After`, hãy cộng thêm một chút Jitter ngẫu nhiên (ví dụ 42–55 giây thay vì mọi client đều đúng 45 giây) để tránh 5.000 client bị chặn cùng quay lại đúng một tích tắc!',
        },
      ],
      visibleNodes: ['user', 'bot', 'gw', 'redis', 'api'],
      highlight: ['gw', 'bot'],
      packets: [
        { from: 'bot', to: 'gw', type: 'request', label: 'Request #61 trong 1 giây' },
        { from: 'gw', to: 'redis', type: 'request', label: 'Tokens = 0!' },
        { from: 'gw', to: 'bot', type: 'error', label: '429 Too Many Requests (Retry-After: 45)' },
      ],
      metrics: { 'Mã HTTP chuẩn': '429 Too Many Requests', 'Tải Bot xuống DB': '0 req!', 'Khách thật': 'Vẫn 200 OK mượt mà' },
    },
    {
      title: 'Cạm bẫy của thuật toán Fixed Window: Lỗ hổng đột biến ở ranh giới phút!',
      shortTitle: 'Lỗi ranh giới',
      phase: 'problem',
      body: 'Thuật toán đơn giản nhất là **Fixed Window** (đếm theo từng phút tròn `10:00`, `10:01`, giới hạn 100 req/phút). Nhưng bot cực kỳ tinh quái: nó gửi **100 req lúc 10:00:59** và gửi tiếp **100 req lúc 10:01:01**! Cả hai phút đều hợp lệ 100/100, nhưng thực tế Backend vừa lãnh trọn **200 req chỉ trong 2 giây** (gấp đôi hạn mức)!',
      visibleNodes: ['bot', 'gw', 'redis', 'api'],
      highlight: ['redis', 'api'],
      packets: [
        { from: 'bot', to: 'gw', type: 'error', label: '10:00:59 → 100 req (OK)' },
        { from: 'bot', to: 'gw', type: 'error', label: '10:01:01 → 100 req (Reset!)' },
        { from: 'gw', to: 'api', type: 'error', label: '200 req trong 2 giây → Quá tải!' },
      ],
      metrics: { 'Hạn mức đặt': '100 req / 60s', 'Thực tế lọt (2s)': '200 req (Gấp 2×)', 'Tên lỗi': 'Edge Burst Problem' },
    },
    {
      title: 'Giải pháp linh hoạt nhất: Thuật toán Token Bucket (Xô phát xu)',
      shortTitle: 'Token Bucket',
      phase: 'solution',
      body: '**Token Bucket** tạo một chiếc xô chứa tối đa `Capacity` xu (ví dụ 10 xu) và nạp đều `Refill Rate` xu/giây (ví dụ 2 xu/s). Khách thật vừa mở trang chủ cần tải dồn dập 6 API cùng lúc → xô có sẵn 10 xu nên qua ngay lập tức (UX cực mượt!). Nhưng nếu bot bắn liên tục, chỉ sau 1 giây xô cạn sạch và bị ghìm chặt đúng tốc độ trung bình 2 req/s!',
      callouts: [
        {
          kind: 'changed',
          title: 'Gọn nhẹ bất ngờ trên Redis',
          text: 'Token Bucket không cần chạy cronjob bơm xu mỗi giây! Redis chỉ lưu đúng 2 con số `(tokens, last_refill_ts)` cho mỗi user. Khi request tới, Lua tự tính: `tokens_mới = min(capacity, tokens_cũ + (now - last_ts) × rate)`.',
        },
      ],
      visibleNodes: ['user', 'gw', 'redis', 'api'],
      highlight: ['redis'],
      packets: [
        { from: 'redis', to: 'gw', type: 'event', label: 'Xô tối đa 10 xu • Nạp 2 xu/s' },
        { from: 'user', to: 'gw', type: 'request', label: 'Mở trang gửi burst 6 API → OK!' },
        { from: 'gw', to: 'api', type: 'response', label: 'Trừ 6 xu, còn 4 xu trong xô' },
      ],
      metrics: { 'Cho phép Burst ngắn': 'Có (≤ Capacity)', 'RAM mỗi User': 'Chỉ 2 số trên Redis', 'Lỗi ranh giới': 'Đã loại bỏ' },
    },
    {
      title: 'Khi nào chọn Leaky Bucket hoặc Sliding Window thay vì Token Bucket?',
      shortTitle: 'Leaky Bucket',
      phase: 'solution',
      body: 'Nếu bạn cần lưu lượng đi ra **đều tăm tắp từng mili-giây** (không cho phép burst để bảo vệ hệ thống Core Banking cũ kỹ), hãy chọn **Leaky Bucket** (xếp hàng FIFO rồi xả ra với tốc độ cố định). Còn nếu cần **đếm chính xác tuyệt đối** theo khung thời gian trượt (ví dụ: gửi tối đa 3 SMS OTP trong bất kỳ 10 phút nào), hãy chọn **Sliding Window**!',
      visibleNodes: ['user', 'gw', 'redis', 'api'],
      highlight: ['gw', 'api'],
      packets: [
        { from: 'user', to: 'gw', type: 'request', label: 'Burst 10 req đổ vào phễu' },
        { from: 'gw', to: 'api', type: 'event', label: 'Xả đều đặn: 1 req mỗi 200ms' },
      ],
      metrics: { 'Leaky Bucket': 'Đầu ra phẳng tuyệt đối', 'Sliding Window': 'Chính xác tuyệt đối (OTP)' },
    },
    {
      title: 'Chọn đúng Khóa định danh (Key): Đừng chỉ giới hạn theo IP!',
      shortTitle: 'Chọn đúng Key',
      phase: 'setup',
      body: 'Nếu bạn chỉ giới hạn `60 req/phút` theo **IP**, chỉ cần một tòa nhà văn phòng 500 nhân viên dùng chung 1 IP Public (NAT) hoặc 1.000 thuê bao 4G chung IP (CGNAT) cùng mở app đặt cơm trưa là cả 490 người bị chặn oan `429`! Quy tắc chuẩn: endpoint **đã đăng nhập** luôn giới hạn theo `user_id` hoặc `api_key`; endpoint **công khai** (`/login`, `/otp`) dùng đa tầng `IP + phone/email + device`.',
      callouts: [
        {
          kind: 'key',
          title: 'Chống Botnet đánh 1 tài khoản',
          text: 'Botnet 10.000 IP đánh vào 1 tài khoản `admin@shop.vn` sẽ qua mặt hoàn toàn IP limit. Phải đặt thêm khóa theo tài khoản đích (`account_id`), kết hợp CAPTCHA thay vì khóa cứng vĩnh viễn.',
        },
      ],
      visibleNodes: ['user', 'bot', 'gw', 'redis'],
      highlight: ['gw', 'redis'],
      packets: [
        { from: 'user', to: 'gw', type: 'request', label: 'Key: user_id:42 (Không bị NAT ảnh hưởng)' },
        { from: 'bot', to: 'gw', type: 'error', label: 'Key: ip + target_phone (Chặn đa tầng)' },
      ],
      metrics: { 'API đã Login': 'Key = user_id / api_key', 'API công khai': 'Key = IP + target + device' },
    },
    {
      title: 'Tổng kết: Phòng thủ đa tầng từ Edge đến Backend + Fail-Open/Closed',
      shortTitle: 'Tổng kết 4 lớp',
      phase: 'recap',
      body: 'Một hệ thống Rate Limit chuẩn Production luôn kết hợp: **(1) CDN/WAF biên mạng** chặn DDoS L3/L4/L7, **(2) API Gateway + Redis Lua** với đúng thuật toán (Token Bucket cho web, Sliding Window cho OTP, Leaky Bucket cho đối tác), **(3) Header `429 + Retry-After` minh bạch**, và **(4) Chiến lược Fail-Open/Fail-Closed rõ ràng** khi Redis gặp sự cố.',
      callouts: [
        {
          kind: 'good',
          title: 'Thực hành trực quan ngay',
          text: 'Chuyển sang Tab ④ để tương tác với bộ mô phỏng Rate Limiter Simulator: thử bắn burst ở mốc chuyển giây trên Fixed Window rồi so sánh với Token Bucket!',
        },
      ],
      visibleNodes: ['user', 'bot', 'gw', 'redis', 'api'],
      highlight: ['gw', 'redis', 'api'],
      packets: [
        { from: 'user', to: 'api', type: 'response', label: 'Khách thật luôn 200 OK' },
        { from: 'gw', to: 'bot', type: 'error', label: 'Bot bị chặn gọn 429 tại cửa' },
      ],
      metrics: { 'Hiệu năng': '< 1ms overhead', 'An toàn': 'Chống Bot & SMS Pumping', 'Thử ngay': 'Rate Limiter Sim' },
    },
  ],
  theory: {
    intro:
      'Rate Limiting (giới hạn tần suất yêu cầu) là "van điều áp" bắt buộc của mọi API công khai lẫn nội bộ. Không có nó, chỉ một lỗi vòng lặp vô hạn (`useEffect` quên dependency) từ chính lập trình viên Frontend của bạn, một con bot cào dữ liệu, hay một đợt tấn công dò OTP cũng đủ đánh sập toàn bộ cơ sở dữ liệu và đốt cháy hàng trăm triệu đồng chi phí hạ tầng.',
    beginnerAnalogy: {
      headline: 'Token Bucket giống hệt trò chơi "Phiếu vào cổng công viên" được máy thả thêm đều đặn mỗi giây!',
      story:
        '- Trước cổng khu trò chơi có một **chiếc hộp chứa tối đa 10 tấm vé** (`Bucket Capacity = 10`). Cứ mỗi 1 giây, nhân viên tự động bỏ thêm **2 tấm vé mới** vào hộp (`Refill Rate = 2/s`). Nếu hộp đã đầy 10 tấm thì vé thừa bỏ qua không nhét thêm.\n- Mỗi khi bạn gửi 1 request vào server, bạn phải lấy **1 tấm vé** trong hộp để qua cổng.\n- Nếu bạn vừa mở app cần tải dồn dập **7 API cùng lúc** (ảnh, giỏ hàng, thông báo, giá...), hộp đang có sẵn 10 vé nên cả 7 API đi qua ngay tức thì cực mượt! Ngược lại, nếu một con bot spam **100 request/giây**, chỉ sau 0.1 giây hộp cạn sạch vé → bảo vệ cổng lập tức giơ biển **`429 Too Many Requests`** và mời đứng chờ vài giây cho đến khi vé mới được bỏ vào!',
      mapping: [
        {
          realLife: 'Chiếc hộp chứa tối đa 10 tấm vé',
          techConcept: 'Bucket Capacity (Burst Size)',
          meaning: 'Số lượng request tối đa được phép gửi dồn dập trong một khoảnh khắc ngắn mà không bị chặn.',
        },
        {
          realLife: 'Nhân viên thả đều 2 vé mới vào hộp mỗi giây',
          techConcept: 'Refill Rate',
          meaning: 'Tốc độ trung bình bền vững mà hệ thống cho phép một người dùng duy trì lâu dài.',
        },
        {
          realLife: 'Hộp hết vé, bảo vệ mời quay lại sau 30 giây',
          techConcept: '`429 Too Many Requests` + `Retry-After`',
          meaning: 'Phản hồi từ chối chuẩn HTTP kèm thời điểm client nên thử lại một cách lịch sự.',
        },
        {
          realLife: 'Phát hộp vé riêng cho từng thẻ thành viên thay vì 1 hộp chung cho cả tòa nhà',
          techConcept: 'Rate Limit Key (`user_id` vs `IP`)',
          meaning: 'Định danh đúng chủ thể bị giới hạn để tránh phạt oan hàng trăm người dùng chung Wi-Fi/NAT.',
        },
        {
          realLife: 'Máy soát vé trung tâm đồng bộ cho tất cả 10 cổng vào',
          techConcept: 'Distributed Redis + Lua Script',
          meaning: 'Kho đếm tập trung nguyên tử giúp 10 server Gateway chia sẻ chung một hạn mức chính xác.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Tại sao mọi API công khai đều cần Rate Limiting? 4 mục tiêu sống còn',
        paragraphs: [
          'Nhiều người mới nghĩ Rate Limiting chỉ để "chống hacker DDoS", nhưng trong thực tế vận hành doanh nghiệp, nó phục vụ đồng thời **4 mục tiêu trọng yếu**:',
          '(1) **Bảo vệ tính sẵn sàng (Availability):** Ngăn một khách hàng bị bug vòng lặp vô hạn (hoặc đối tác gọi quá nhanh) nuốt sạch CPU/Connection Pool và làm sập dịch vụ của toàn bộ khách hàng khác (bài toán *Noisy Neighbor*). (2) **An ninh (Security):** Làm chậm và vô hiệu hóa tấn công Brute-force mật khẩu, Credential Stuffing (thử danh sách tài khoản lộ lọt), dò mã OTP 6 chữ số và bot cào dữ liệu (Scraping).',
          '(3) **Kiểm soát chi phí (Cost Control):** Bảo vệ các API tiêu tốn tiền thật trên mỗi lần gọi như gửi SMS Brandname (600–900đ/tin), gửi Email, gọi OpenAI/Gemini LLM hay sinh báo cáo PDF nặng. (4) **Thương mại hóa & Công bằng (Monetization & Fairness):** Chia gói cước rõ ràng cho khách hàng API (Free: 60 req/phút, Pro: 1.000 req/phút, Enterprise: 10.000 req/phút).',
        ],
      },
      {
        heading: '2. So sánh 4 thuật toán Rate Limiting kinh điển từ nguyên lý gốc',
        paragraphs: [
          'Không có một thuật toán duy nhất hoàn hảo cho mọi bài toán. Mỗi thuật toán là một sự đánh đổi rõ rệt giữa **độ chính xác**, **dung lượng RAM trên Redis**, và **khả năng cho phép lưu lượng đột biến ngắn (burst)**:',
        ],
        table: {
          headers: ['Thuật toán', 'Cơ chế hoạt động', 'Ưu điểm chính', 'Nhược điểm & Nơi dùng chuẩn'],
          rows: [
            [
              '**Fixed Window Counter**',
              'Đếm số request trong từng khung thời gian cố định (vd: từng phút tròn `10:00`, `10:01`).',
              'Cực đơn giản (`INCR` + `EXPIRE`), tốn siêu ít RAM (1 số nguyên/key).',
              'Dính lỗi **Edge Burst**: lọt gấp 2× hạn mức ở ranh giới chuyển phút. Chỉ hợp hạn mức lớn, ít nhạy cảm.',
            ],
            [
              '**Sliding Window Counter**',
              'Cộng trọng số giữa cửa sổ trước và cửa sổ hiện tại theo tỷ lệ thời gian đã trôi qua.',
              'Loại bỏ gần như hoàn toàn lỗi ranh giới, chỉ tốn 2 số nguyên/key (nhẹ hơn nhiều so với Sliding Log lưu mọi timestamp).',
              'Ước lượng xấp xỉ cực sát (~99.9%). Chuẩn vàng cho giới hạn **SMS OTP**, đăng nhập, chuyển tiền.',
            ],
            [
              '**Token Bucket**',
              'Xô chứa tối đa `B` token, tự nạp đều `R` token/giây; mỗi request tiêu thụ 1 token (có thể tiêu nhiều token với query nặng).',
              'Cho phép **burst ngắn** tự nhiên (UX cực tốt khi mở trang web), chỉ lưu 2 trường `(tokens, last_ts)` trên Redis.',
              'Cần tinh chỉnh khéo 2 tham số `burst` và `rate`. **Lựa chọn mặc định #1** cho API Web/Mobile (AWS, Stripe).',
            ],
            [
              '**Leaky Bucket**',
              'Request đổ vào hàng đợi FIFO kích thước cố định và chảy ra xử lý ở tốc độ đều tăm tắp.',
              'Làm phẳng lưu lượng đầu ra tuyệt đối (Traffic Shaping), bảo vệ hệ thống Core cũ/yếu.',
              'Burst hợp lệ vẫn phải đứng xếp hàng chờ (tăng latency) hoặc bị rớt. Chuẩn cho **gọi API đối tác/ngân hàng**.',
            ],
          ],
        },
      },
      {
        heading: '3. Triển khai Distributed Token Bucket nguyên tử bằng Redis + Lua Script',
        paragraphs: [
          'Sai lầm kinh điển khi cài Rate Limiter trên Redis là gọi 2 lệnh tách rời từ Backend: `GET` số token → tính toán trong Node.js/Go → `SET` lại số token mới. Giữa 2 chuyến khứ hồi mạng (RTT), 50 request đồng thời từ con bot săn voucher sẽ cùng đọc ra con số `tokens = 1` và cả 50 request đều vượt rào thành công!',
          'Giải pháp chuẩn Production là đóng gói toàn bộ logic đọc – nạp bù token theo thời gian – kiểm tra – trừ token vào **1 đoạn Redis Lua Script** (chạy bằng `EVALSHA`). Vì Redis thực thi từng Lua script hoàn toàn đơn luồng và nguyên tử (không lệnh nào chen ngang được) đồng thời lấy giờ trực tiếp từ `redis.call("TIME")` để tránh lệch đồng hồ giữa các máy chủ Gateway, bạn vừa diệt sạch race condition vừa giảm số vòng RTT từ 2 xuống còn đúng **1 vòng** (< 1ms).',
        ],
        code: {
          language: 'lua',
          caption: 'Redis Lua Script triển khai Distributed Token Bucket nguyên tử (không cần cronjob nạp token)',
          content: `-- KEYS[1] = "rl:tb:user:42"
-- ARGV[1] = capacity (vd: 10), ARGV[2] = refill_rate_per_sec (vd: 2), ARGV[3] = cost (vd: 1)
local key      = KEYS[1]
local capacity = tonumber(ARGV[1])
local rate     = tonumber(ARGV[2])
local cost     = tonumber(ARGV[3])

-- Lấy thời gian chuẩn trực tiếp từ Redis (tránh lệch đồng hồ giữa các server Gateway)
local t        = redis.call("TIME")
local now_sec  = tonumber(t[1]) + tonumber(t[2]) / 1000000.0

local data     = redis.call("HMGET", key, "tokens", "last_ts")
local tokens   = tonumber(data[1])
local last_ts  = tonumber(data[2])

if tokens == nil then
  tokens  = capacity
  last_ts = now_sec
else
  local elapsed = math.max(0, now_sec - last_ts)
  tokens = math.min(capacity, tokens + elapsed * rate)
end

local allowed = 0
local retry_after = 0

if tokens >= cost then
  tokens  = tokens - cost
  allowed = 1
else
  retry_after = math.ceil((cost - tokens) / rate)
end

-- Tự động đặt TTL dọn rác sau khi xô đầy hoàn toàn × 2
local ttl = math.ceil((capacity / rate) * 2)
redis.call("HMSET", key, "tokens", tokens, "last_ts", now_sec)
redis.call("EXPIRE", key, ttl)

return { allowed, math.floor(tokens), retry_after }`,
        },
      },
      {
        heading: '4. Chuẩn giao tiếp HTTP `429 Too Many Requests` và bộ Header minh bạch',
        paragraphs: [
          'Một API được thiết kế tốt không bao giờ âm thầm thả gói tin hay trả lỗi `500` mơ hồ khi quá hạn mức. Nó trả về mã **`429 Too Many Requests`** (RFC 6585) kèm header **`Retry-After`** (số giây cần chờ) và các header minh bạch (`X-RateLimit-*` hoặc chuẩn IETF mới `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`) ngay cả trong phản hồi `200 OK`, giúp các SDK đối tác chủ động giảm ga trước khi đụng trần.',
        ],
        code: {
          language: 'http',
          caption: 'Phản hồi HTTP 429 chuẩn chỉnh kèm hướng dẫn thời gian chờ cho Client',
          content: `HTTP/1.1 429 Too Many Requests
Content-Type: application/json
Retry-After: 32
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1735689660
RateLimit-Policy: 60;w=60

{
  "error": "rate_limit_exceeded",
  "message": "Bạn đã gửi quá số lượt cho phép. Vui lòng thử lại sau 32 giây.",
  "retry_after_seconds": 32
}`,
        },
      },
      {
        heading: '5. Chọn Khóa định danh (Key), Đa tầng và Chiến lược Fail-Open vs Fail-Closed',
        paragraphs: [
          'Rate Limit mạnh hay yếu phụ thuộc 50% vào thuật toán và 50% vào **Khóa định danh (Key)** và **chiến lược chịu lỗi**. Với endpoint đã đăng nhập, luôn dùng `user_id` hoặc `api_key` để tránh phạt oan văn phòng/4G dùng chung IP NAT.',
          'Với endpoint nhạy cảm như `/auth/otp`, bắt buộc áp dụng **đa tầng song song**: giới hạn theo `phone_number` (chống làm phiền 1 nạn nhân), theo `IP` (chống 1 máy quét nhiều SĐT), và theo **hạn mức toàn cục (Global Limit)** để trần hóa thiệt hại tối đa trong mọi tình huống.',
          'Cuối cùng, hãy trả lời câu hỏi Senior: *"Điều gì xảy ra nếu cụm Redis Rate Limiter bị sập trong 30 giây?"* Bạn phải chọn có chủ đích cho từng nhóm API: **Fail-Open** (cho phép request đi qua tạm thời kèm bộ đếm dự phòng trong RAM cục bộ của từng Gateway) cho các API đem lại doanh thu như xem sản phẩm/mua hàng, và **Fail-Closed** (từ chối ngay bằng `503`) cho các API cực kỳ nhạy cảm về tiền bạc hoặc bảo mật như gửi SMS OTP hay gọi API AI đắt tiền.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Chặn oan cả tòa nhà văn phòng / trường đại học vì chỉ giới hạn theo IP',
        scenario:
          'API đặt đồ ăn giới hạn `60 req/phút` theo địa chỉ IP. Đúng 11:45 trưa, 500 nhân viên trong cùng tòa nhà văn phòng (dùng chung 1 địa chỉ IP Public qua NAT) hoặc hàng nghìn thuê bao 4G (qua CGNAT nhà mạng) đồng loạt mở app đặt cơm.',
        impact: 'Chỉ sau 2 giây, 60 request đầu tiên tiêu cạn hạn mức → 440 khách hàng thật còn lại đồng loạt dính lỗi `429` và chuyển sang app đối thủ!',
        mitigation:
          'Mọi endpoint sau đăng nhập bắt buộc lấy `user_id` / `api_key` làm Key. Chỉ dùng IP cho endpoint chưa đăng nhập với ngưỡng thoáng hơn, kết hợp Device Fingerprint hoặc CAPTCHA khi nghi ngờ.',
      },
      {
        title: 'Lỗ hổng Race Condition trên Redis khi dùng GET rồi mới SET từ Backend',
        scenario:
          'Kỹ sư viết middleware gọi `const count = await redis.get(key); if (count < 10) await redis.incr(key);` trên 8 pod API Gateway.',
        impact:
          'Khi bot săn mã giảm giá bắn 100 request song song trong cùng 2 mili-giây, hàng chục request cùng đọc ra `count = 9` trước khi lệnh `incr` chạy → vượt rào trót lọt hàng chục đơn hàng gian lận!',
        mitigation:
          'Gói toàn bộ đọc–kiểm tra–cập nhật vào **1 Redis Lua Script nguyên tử** (`EVALSHA`) hoặc dùng lệnh nguyên tử duy nhất (`INCR` trước rồi mới kiểm tra giá trị trả về).',
      },
      {
        title: 'Botnet phân tán 10.000 IP tấn công dò mật khẩu vào ĐÚNG 1 tài khoản',
        scenario:
          'Kẻ tấn công thuê mạng Botnet gồm 10.000 địa chỉ IP dân cư khác nhau; mỗi IP chỉ thử đúng 2 mật khẩu cho tài khoản `ceo@company.vn`.',
        impact: 'Bộ lọc IP Rate Limit (`10 req/phút/IP`) hoàn toàn bất lực vì mỗi IP đều "rất ngoan", còn tài khoản nạn nhân bị thử 20.000 mật khẩu trong 1 phút!',
        mitigation:
          'Áp dụng Rate Limit hai chiều: vừa giới hạn theo `IP`, vừa giới hạn theo **tài khoản đích (`username/email`)**. Khi vượt ngưỡng, bật thử thách **CAPTCHA / MFA** hoặc trì hoãn dần (exponential delay) thay vì khóa cứng vĩnh viễn (tránh bị kẻ xấu lợi dụng làm Account Lockout DoS).',
      },
      {
        title: 'Client giả mạo header `X-Forwarded-For` để qua mặt IP Rate Limit!',
        scenario:
          'Backend lấy IP khách bằng cách đọc trực tiếp giá trị đầu tiên trong header `X-Forwarded-For` do request gửi lên mà không kiểm tra proxy tin cậy.',
        impact:
          'Con bot chỉ cần gửi header giả `X-Forwarded-For: 1.2.3.<random>` đổi mới sau mỗi request là qua mặt hoàn toàn IP Rate Limiter một cách dễ như trở bàn tay!',
        mitigation:
          'Chỉ tin tưởng danh sách Proxy/Load Balancer nội bộ (cấu hình `trust proxy` đúng số hop trên Express/Nginx/Cloudflare), lấy đúng IP mà Edge Proxy cuối cùng tự nối vào chứ không bao giờ tin phần header do Client tự bịa.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xử lý tình huống cụm Redis Rate Limiter bị chậm hoặc mất kết nối',
        junior: 'Không bọc `try/catch` hoặc để timeout Redis mặc định → khi Redis chập chờn 5 giây, toàn bộ API bán hàng trả `500` sập theo luôn.',
        senior:
          'Đặt timeout gọi Redis cực ngắn (50–100ms) và định rõ chiến lược cho từng route: **Fail-Open** kèm fallback local in-memory limiter cho API đọc/mua sắm, và **Fail-Closed** cho API tốn tiền thật (SMS OTP, gọi LLM).',
      },
      {
        topic: 'Phân biệt chi phí của các API Endpoint khác nhau',
        junior: 'Áp chung một hạn mức `100 req/phút` cho mọi API, coi `GET /health` nặng ngang `POST /reports/export-pdf`.',
        senior:
          'Áp dụng **Weighted Cost Token Bucket**: API nhẹ tốn `1 token`, API tìm kiếm phức tạp tốn `5 token`, API xuất báo cáo PDF/gọi AI tốn `20 token` — vừa đơn giản vừa bảo vệ chính xác tải CPU/DB.',
      },
      {
        topic: 'Vị trí đặt Rate Limiter trong kiến trúc',
        junior: 'Đặt kiểm tra đếm số lần gọi sâu trong tầng Controller sau khi đã truy vấn Database lấy thông tin user xong xuôi.',
        senior:
          'Đặt đa tầng sát biên nhất có thể: **CDN/WAF** chặn bot rác L3/L4/L7 → **API Gateway** kiểm tra hạn mức người dùng bằng Redis Lua trước khi chạm vào ứng dụng hay Database.',
      },
      {
        topic: 'Cách đọc địa chỉ IP người dùng sau Reverse Proxy',
        junior: 'Lấy thẳng `req.headers["x-forwarded-for"].split(",")[0]` nên bị bot giả mạo IP dễ dàng.',
        senior:
          'Cấu hình chặt danh sách Trusted Proxies (Cloudflare `CF-Connecting-IP` có xác thực nguồn, hoặc đếm ngược đúng số hop nội bộ của ALB/Nginx) để không bao giờ bị spoof IP.',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần bật Rate Limiting ở code Backend (Express/Spring Boot) là chống được mọi cuộc tấn công DDoS.',
        truth:
          'Rate Limiting ở tầng ứng dụng (L7) chặn rất tốt bot cào dữ liệu, brute-force và spam API. Nhưng nếu kẻ tấn công bơm 300 Gbps lưu lượng rác (L3/L4 Volumetric DDoS) làm nghẹt toàn bộ đường truyền Internet vào máy chủ thì gói tin đã đánh sập card mạng trước khi kịp chạm tới code Backend! Chống DDoS cần **CDN/WAF biên mạng** (Cloudflare, AWS Shield, Akamai).',
      },
      {
        myth: 'Đặt Rate Limit càng chặt càng an toàn cho hệ thống.',
        truth:
          'Đặt quá chặt (ví dụ 5 req/phút cho trang web SPA cần gọi 12 API lúc mới mở) sẽ tự tay chặn chính khách hàng thật của bạn! Ngưỡng phải được đo từ dữ liệu thực tế (p99 số request/phút của người dùng thật × hệ số an toàn 2–3×) và chạy ở chế độ **Shadow / Dry-Run (chỉ ghi log, chưa chặn)** vài ngày trước khi bật chặn thật.',
      },
      {
        myth: 'Thuật toán Fixed Window và Sliding Window chỉ khác nhau chút xíu về mặt lý thuyết, thực tế dùng cái nào cũng được.',
        truth:
          'Trong các sự kiện Flash Sale hoặc săn voucher có đồng hồ đếm ngược, hàng nghìn bot luôn canh đúng giây `59.9` và `00.1` để bắn. Fixed Window sẽ để lọt gấp đôi tải đúng vào giây nóng nhất khiến Database chết tức thì!',
      },
      {
        myth: 'Trả về `403 Forbidden` hay `503 Service Unavailable` khi quá hạn mức cũng giống như `429`.',
        truth:
          'Sai! `403` nghĩa là bạn không có quyền (client sẽ không retry và tưởng bị khóa tài khoản), `503` nghĩa là server đang hỏng (làm sai lệch chỉ số SLA và bật còi báo động SRE oan). Chỉ `429 Too Many Requests` mới truyền đạt đúng nghĩa "hệ thống khỏe, bạn đang gửi quá nhanh, hãy chờ theo `Retry-After`".',
      },
    ],
    references: [
      {
        label: 'RFC 6585 — Additional HTTP Status Codes (429 Too Many Requests)',
        url: 'https://datatracker.ietf.org/doc/html/rfc6585#section-4',
      },
      {
        label: 'IETF Draft — RateLimit Header Fields for HTTP',
        url: 'https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/',
      },
      {
        label: 'Stripe Engineering — Scaling your API with Rate Limiters',
        url: 'https://stripe.com/blog/rate-limiters',
      },
      {
        label: 'Cloudflare Learning — What is Rate Limiting?',
        url: 'https://www.cloudflare.com/learning/bots/what-is-rate-limiting/',
      },
    ],
  },
  realWorld: [
    {
      app: 'Các Ví điện tử & Ngân hàng số Việt Nam',
      tag: 'Chống SMS OTP Pumping',
      title: 'Bài học mất gần 100 triệu trong 1 đêm vì quên Rate Limit nút "Gửi lại OTP"',
      story:
        'Tại Việt Nam, mỗi tin nhắn SMS Brandname OTP tốn 600–900đ (tin quốc tế còn đắt gấp 5–10 lần). Đã có nhiều ứng dụng mới ra mắt quên đặt Rate Limit chặt cho endpoint `POST /auth/send-otp`, bị các nhóm tấn công SMS Pumping dùng bot bắn hơn **100.000 lượt gửi OTP chỉ trong một đêm** tới các đầu số ảo, đốt bay gần 100 triệu đồng tiền cước viễn thông! Các ví điện tử lớn hiện bắt buộc dựng lá chắn 4 lớp: Sliding Window tối đa **1 tin/60 giây** và **5 tin/ngày** mỗi SĐT, giới hạn theo IP/Device ID, yêu cầu CAPTCHA từ lần thứ 2, và bật **Fail-Closed** nếu Redis mất kết nối.',
      takeaway: 'Mọi API phát sinh chi phí tiền thật (SMS, Email, gọi AI LLM, tra cứu eKYC) bắt buộc phải có Rate Limit đa tầng và Fail-Closed ngay từ ngày đầu ra mắt.',
    },
    {
      app: 'Shopee / Lazada (Flash Sale 11.11)',
      tag: 'Token Bucket + Shedding',
      title: 'Cách giữ sàn đứng vững khi lưu lượng tăng gấp 30 lần đúng 00:00',
      story:
        'Đúng 00:00 ngày 11.11, hàng triệu người dùng thật và hàng chục nghìn tool auto-click/bot cùng nhấn nút "Mua ngay" và "Lưu mã giảm giá". Các sàn TMĐT lớn kết hợp nhiều tầng: tầng Edge/CDN chặn bot không có chữ ký thiết bị hợp lệ, tầng API Gateway chạy Distributed Token Bucket theo `user_id` cho phép khách thật burst mượt khi tải trang nhưng cắt thẳng `429` với các tài khoản bắn > 10 req/s vào giỏ hàng, đồng thời ưu tiên hạn mức (Priority Rate Limiting) giữ băng thông cho luồng thanh toán và cắt giảm tạm thời các API phụ như đánh giá/gợi ý.',
      takeaway: 'Không áp chung một hạn mức phẳng cho toàn hệ thống — hãy phân loại độ quan trọng của từng endpoint và tách biệt hạn mức cho người dùng thật vs bot.',
    },
    {
      app: 'Cloudflare Edge Network',
      tag: 'Edge Rate Limiting',
      title: 'Chặn hàng triệu request cào giá và brute-force trước khi chạm máy chủ gốc',
      story:
        'Các sàn thương mại điện tử, hãng hàng không và cổng bán vé hòa nhạc lớn thường đặt Cloudflare Rate Limiting ngay tại hơn 300 điểm mạng biên (Edge PoP) toàn cầu. Khi phát hiện một nhóm IP hoặc dấu vân tay TLS (JA3/JA4) gửi hàng trăm yêu cầu tìm kiếm chuyến bay mỗi phút để cào giá vé đối thủ, Edge lập tức trả `429 Too Many Requests` hoặc bật thử thách JS Challenge ngay tại Singapore/Hà Nội — máy chủ gốc (Origin) thậm chí không phải tốn một giọt CPU nào.',
      takeaway: 'Đẩy lớp Rate Limiting thô lên tầng Edge/CDN giúp bảo vệ băng thông mạng và giảm tới 80–95% tải rác trước khi vào cụm server của bạn.',
    },
  ],
  lab: {
    folderPath: 'labs/m9-03-rate-limiter',
    summary:
      'Thử nghiệm trực quan 4 thuật toán trên bộ mô phỏng **Rate Limiter Simulator** (Tab ④) để tận mắt thấy lỗi ranh giới của Fixed Window so với độ mượt của Token Bucket, sau đó dùng Windows PowerShell với `curl.exe` và `node` để soi header Rate Limit thật từ GitHub API và chạy thử thuật toán Token Bucket.',
    tools: ['Rate Limiter Simulator', 'Windows PowerShell', 'curl.exe', 'Node.js'],
    steps: [
      {
        title: 'Bước 1: Trải nghiệm lỗi Edge Burst trên Rate Limiter Simulator',
        instruction:
          'Mở bộ mô phỏng **Rate Limiter Simulator** ở Tab ④. Chọn chế độ **Fixed Window**, gửi dồn dập kịch trần vào cuối cửa sổ 1 và đầu cửa sổ 2 để quan sát lưu lượng lọt gấp đôi. Sau đó chuyển sang **Token Bucket** và **Leaky Bucket** để thấy cách chúng ghìm tốc độ và làm phẳng lưu lượng.',
      },
      {
        title: 'Bước 2: Soi bộ Header Rate Limit ngoài đời thật từ GitHub API',
        instruction:
          'Chạy lệnh `curl.exe -sI` trên Windows PowerShell tới GitHub Public API và lọc các dòng chứa `ratelimit` bằng `Select-String` để xem cách GitHub báo hạn mức 60 req/giờ cho khách chưa đăng nhập.',
        command: 'curl.exe -sI https://api.github.com/zen | Select-String -Pattern "ratelimit"',
        expectedOutput:
          'x-ratelimit-limit: 60\nx-ratelimit-remaining: 59\nx-ratelimit-reset: 1735693200\nx-ratelimit-used: 1\nx-ratelimit-resource: core',
        tip: 'Chạy lại lệnh này thêm 1 lần nữa, bạn sẽ thấy `x-ratelimit-remaining` giảm từ 59 xuống 58 và `x-ratelimit-used` tăng lên 2!',
      },
      {
        title: 'Bước 3: Xem thời điểm Reset hạn mức bằng PowerShell',
        instruction:
          'Chạy lệnh `curl.exe` tới endpoint `/rate_limit` của GitHub để xem toàn bộ ma trận hạn mức đa nhóm (`core`, `search`, `graphql`) mà một API thực tế áp dụng.',
        command: 'curl.exe -s https://api.github.com/rate_limit | node -e "const d=JSON.parse(require(\'fs\').readFileSync(0,\'utf8\'));console.log({core:d.resources.core,search:d.resources.search});"',
        expectedOutput:
          '{ core: { limit: 60, remaining: 58, reset: 1735693200, used: 2 }, search: { limit: 10, remaining: 10, reset: 1735689660, used: 0 } }',
      },
      {
        title: 'Bước 4: Chạy mô phỏng thuật toán Token Bucket ngay trên Node.js',
        instruction:
          'Chạy đoạn script Node.js sau (Capacity = 5, Refill = 2 token/giây) khi một client bắn dồn dập 7 request liên tiếp rồi nghỉ 1 giây và gửi thêm 2 request.',
        command:
          'node -e "let cap=5,rate=2,tok=5;const req=(n,waitSec=0)=>{tok=Math.min(cap,tok+waitSec*rate);if(tok>=1){tok-=1;console.log(\'Req \'+n+\': 200 OK (remaining=\'+tok+\')\');}else{console.log(\'Req \'+n+\': 429 Too Many Requests (Retry-After=\'+Math.ceil((1-tok)/rate)+\'s)\');}};for(let i=1;i<=7;i++)req(i);console.log(\'-- Cho 1 giay nap them 2 token --\');req(8,1);req(9,0);req(10,0);"',
        expectedOutput:
          'Req 1: 200 OK (remaining=4)\nReq 2: 200 OK (remaining=3)\nReq 3: 200 OK (remaining=2)\nReq 4: 200 OK (remaining=1)\nReq 5: 200 OK (remaining=0)\nReq 6: 429 Too Many Requests (Retry-After=1s)\nReq 7: 429 Too Many Requests (Retry-After=1s)\n-- Cho 1 giay nap them 2 token --\nReq 8: 200 OK (remaining=1)\nReq 9: 200 OK (remaining=0)\nReq 10: 429 Too Many Requests (Retry-After=1s)',
      },
      {
        title: 'Bước 5: Kiểm tra phản hồi chuẩn HTTP `429` từ `httpbin.org`',
        instruction:
          'Gọi thử endpoint trả về mã `429` của `httpbin.org` bằng `curl.exe -i` để quen mắt với dòng trạng thái HTTP `429 Too Many Requests`.',
        command: 'curl.exe -i https://httpbin.org/status/429',
        expectedOutput: 'HTTP/1.1 429 TOO MANY REQUESTS\ncontent-length: 0\nserver: gunicorn/19.9.0',
      },
    ],
    reflectionQuestions: [
      'Với nút "Gửi mã SMS OTP" và với API "Xem danh sách sản phẩm", bạn sẽ chọn thuật toán, khóa định danh (Key) và chiến lược Fail-Open/Fail-Closed nào cho từng loại?',
      'Vì sao GitHub API lại tách hạn mức của `core` (60/giờ) và `search` (10/phút) riêng biệt thay vì gộp chung một hạn mức duy nhất?',
      'Nếu bạn đặt Rate Limiter ở tầng API Gateway nhưng quên tắt truy cập trực tiếp vào IP nội bộ của Backend API, điều gì có thể xảy ra?',
      'Làm sao xác định ngưỡng Rate Limit hợp lý (ví dụ 60 hay 300 req/phút) cho một hệ thống đang chạy thật mà không làm ảnh hưởng khách hàng?',
    ],
  },
  quiz: [
    {
      id: 'm9-03-q1',
      kind: 'single',
      prompt: 'Mã trạng thái HTTP chuẩn theo RFC 6585 để thông báo cho client biết họ đã vượt quá giới hạn tốc độ yêu cầu là gì?',
      options: ['403 Forbidden', '429 Too Many Requests', '503 Service Unavailable', '409 Conflict'],
      correctIndex: 1,
      explanation:
        'RFC 6585 định nghĩa riêng mã `429 Too Many Requests` cho Rate Limiting, đi kèm header `Retry-After` để phân biệt rạch ròi với lỗi không có quyền (`403`) hay lỗi hỏng máy chủ (`5xx`).',
    },
    {
      id: 'm9-03-q2',
      kind: 'single',
      prompt: 'Nhược điểm nổi tiếng nhất của thuật toán **Fixed Window Counter** là gì?',
      options: [
        'Tiêu tốn quá nhiều bộ nhớ RAM trên Redis vì bắt buộc phải lưu đầy đủ timestamp của mọi request',
        'Dính lỗi Edge Burst: cho phép lọt gấp đôi hạn mức quanh ranh giới chuyển cửa sổ',
        'Không thể triển khai nguyên tử trên cụm Redis phân tán nên luôn phát sinh sai số đếm ở mọi giây',
        'Trì hoãn mọi request vào hàng đợi cố định nên làm tăng độ trễ p99 kể cả khi hệ thống đang rảnh',
      ],
      correctIndex: 1,
      explanation:
        'Với giới hạn 100 req/phút, bot bắn 100 req lúc `10:00:59` và 100 req lúc `10:01:01` sẽ vượt rào trót lọt 200 req chỉ trong 2 giây.',
    },
    {
      id: 'm9-03-q3',
      kind: 'incident',
      context:
        'Một hệ thống thương mại điện tử có 10 pod API chạy sau Load Balancer. Lập trình viên viết bộ đếm Rate Limit (giới hạn 10 req/phút) bằng biến `Map` lưu trong RAM của từng pod. Khi mở bán vé concert, bot vẫn bắn trót lọt 96 request trong 1 phút mà không hề nhận lỗi `429`!',
      prompt: 'Nguyên nhân trực tiếp của lỗ hổng này và cách khắc phục chuẩn nhất là gì?',
      options: [
        'Cấu trúc dữ liệu `Map` trong RAM bị giải phóng định kỳ bởi Garbage Collector nên bộ đếm bị đặt lại về 0',
        '10 pod đếm tách biệt trong RAM (10×10 = 100 req) → cần chuyển bộ đếm tập trung sang Redis + Lua Script',
        'Load Balancer đang bật HTTP Keep-Alive khiến tất cả request của bot đi chung một kết nối và bỏ qua middleware',
        'Thuật toán định tuyến Round-Robin của Load Balancer tự động ẩn mã phản hồi `429` và chuyển thành `200 OK`',
      ],
      correctIndex: 1,
      explanation:
        'Khi chạy nhiều instance sau Load Balancer, bộ đếm cục bộ trong RAM khiến hạn mức bị nhân lên theo số instance. Phải dùng kho trạng thái chia sẻ như Redis + Lua Script nguyên tử.',
    },
    {
      id: 'm9-03-q4',
      kind: 'incident',
      context:
        'Đúng 12:00 trưa, bộ phận CSKH nhận hàng trăm cuộc gọi khiếu nại từ nhân viên một tòa nhà văn phòng tại Quận 1 rằng app đặt cơm bị lỗi "Bạn gửi quá nhiều yêu cầu (429)" ngay khi vừa bấm mở app lần đầu tiên trong ngày!',
      prompt: 'Nguyên nhân khả dĩ nhất và giải pháp sửa lỗi đúng đắn là gì?',
      options: [
        'Các thiết bị trong tòa nhà đang dùng chung mạng Wi-Fi nội bộ nên bị xung đột chứng chỉ TLS và đẩy lỗi sang mã `429`',
        'API đã đăng nhập đang giới hạn theo IP (cả tòa nhà chung 1 IP NAT) → cần đổi khóa sang `user_id`',
        'Cơ sở dữ liệu bị khóa bảng vào giờ cao điểm trưa khiến API Gateway tự chuyển toàn bộ lỗi timeout thành mã `429`',
        'Ứng dụng mobile tự động gửi kèm header `X-Forwarded-For` trùng nhau nên máy chủ tưởng toàn bộ yêu cầu là cùng một phiên',
      ],
      correctIndex: 1,
      explanation:
        'Hàng trăm nhân viên sau cùng 1 router công ty (NAT) hoặc người dùng 4G (CGNAT) chia sẻ chung 1 địa chỉ IP Public. Các endpoint đã xác thực bắt buộc phải giới hạn theo `user_id` hoặc `api_key`.',
    },
    {
      id: 'm9-03-q5',
      kind: 'single',
      prompt:
        'Thuật toán nào tối ưu nhất khi bạn vừa muốn cho phép người dùng tải dồn dập 10 API cùng lúc khi vừa mở trang chủ, vừa ghìm tốc độ trung bình lâu dài ở mức 2 req/s, và chỉ tốn ít RAM trên Redis?',
      options: [
        'Fixed Window Counter với cửa sổ 60 giây lưu bằng bộ đếm số nguyên',
        'Token Bucket (Capacity = 10, Refill = 2/s)',
        'Sliding Window Log lưu đầy đủ timestamp từng request trong Redis ZSET',
        'Leaky Bucket xả lưu lượng đều đặn cố định không cho phép burst',
      ],
      correctIndex: 1,
      explanation:
        'Token Bucket với `capacity = 10` và `rate = 2/s` đáp ứng hoàn hảo: cho phép burst ngay lập tức tối đa 10 request cho UX mượt mà, ghìm tốc độ bền vững ở 2 req/s, và chỉ cần lưu 2 số `(tokens, last_ts)` trên Redis.',
    },
    {
      id: 'm9-03-q6',
      kind: 'single',
      prompt:
        'Khi triển khai API gửi SMS OTP tốn 800đ/tin nhắn, nếu cụm Redis Rate Limiter gặp sự cố mất kết nối trong 20 giây, bạn nên chọn chiến lược nào?',
      options: [
        'Fail-Open hoàn toàn để mọi yêu cầu gửi SMS đi thẳng sang nhà mạng nhằm bảo đảm trải nghiệm đăng nhập mượt mà',
        'Fail-Closed (trả `503` hoặc giới hạn cục bộ cực chặt) để chặn bot đốt tiền SMS',
        'Chuyển tạm sang bộ đếm trong biến RAM không giới hạn trần toàn cục rồi đồng bộ ngược lại Redis khi mạng ổn định',
        'Tạm nâng hạn mức mỗi số điện thoại lên gấp 10 lần và đẩy toàn bộ tin nhắn OTP sang hàng đợi gửi bù liên tục',
      ],
      correctIndex: 1,
      explanation:
        'Các endpoint phát sinh chi phí trực tiếp hoặc rủi ro bảo mật cực cao (như SMS OTP) cần ưu tiên **Fail-Closed** (từ chối an toàn khi không kiểm tra được hạn mức) để chặn đứng rủi ro bị khai thác đốt tiền.',
    },
  ],
  interview: [
    {
      question:
        'Tại sao khi cài đặt Distributed Token Bucket trên Redis lại bắt buộc dùng Lua Script (`EVALSHA`) thay vì gọi riêng lệnh `HMGET` rồi `HMSET` từ code Backend?',
      answer:
        'Có 3 lý do kỹ thuật cốt lõi: (1) **Chống Race Condition:** Giữa lúc Backend đọc `HMGET` và ghi `HMSET`, hàng chục request song song khác có thể đọc cùng một giá trị token cũ rồi cùng trừ, làm rò rỉ hạn mức. Redis chạy đơn luồng và đảm bảo mỗi Lua Script thực thi hoàn toàn nguyên tử không bị chen ngang. (2) **Giảm một nửa độ trễ mạng:** Chỉ cần 1 vòng RTT thay vì 2 vòng RTT tới Redis. (3) **Đồng bộ đồng hồ chuẩn:** Lua script gọi trực tiếp `redis.call("TIME")` ngay trên Redis, loại bỏ lỗi lệch đồng hồ (clock skew) giữa các server API Gateway khác nhau.',
    },
    {
      question:
        'Làm thế nào bạn thiết kế Rate Limiter khi dịch vụ chạy trên 2 trung tâm dữ liệu ở 2 quốc gia khác nhau (Multi-Region: Singapore & Frankfurt) mà không muốn chịu độ trễ mạng xuyên lục địa 180ms cho mỗi request?',
      answer:
        'Không thể gọi đồng bộ về 1 cụm Redis trung tâm vì cộng thêm 180ms RTT vào mọi API! Có 2 giải pháp chuẩn: (1) **Local Redis theo từng Region + Async Sync (CRDT / Gossip):** Mỗi Region kiểm tra ngay trên Redis cục bộ (< 1ms) và đồng bộ bộ đếm bất đồng bộ mỗi 100–500ms sang Region kia (chấp nhận sai số nhẹ vài % đổi lấy tốc độ cực nhanh — mô hình của Cloudflare/Envoy). (2) **Partition theo User/Tenant:** Định tuyến toàn bộ lưu lượng của 1 user cố định về 1 Home Region duy nhất để Redis cục bộ luôn chính xác 100%.',
    },
    {
      question:
        'Sự khác biệt thực tế giữa Rate Limiting, Throttling (Traffic Shaping) và Load Shedding là gì? Khi nào cần cả 3?',
      answer:
        '**Rate Limiting** kiểm soát theo **từng khách hàng/key** (ví dụ: User A tối đa 60 req/phút, vượt quá trả `429`). **Throttling / Traffic Shaping** (như Leaky Bucket) làm chậm hoặc xếp hàng request để đầu ra đều đặn thay vì từ chối ngay. **Load Shedding** bảo vệ **tổng thể hệ thống** bất kể của ai: khi CPU hoặc hàng đợi của server vượt ngưỡng nguy hiểm (ví dụ > 85%), server chủ động cắt bỏ các request độ ưu tiên thấp (như gợi ý sản phẩm, analytics) bằng `503` để giữ sống các request quan trọng nhất (thanh toán). Trong sự kiện lớn như 11.11, một hệ thống vững vàng dùng cả 3 cơ chế này cùng lúc.',
    },
  ],
  deliverable: {
    title: 'Thiết kế Ma trận Rate Limiting đa tầng cho Nền tảng Thương mại Điện tử',
    brief: `Bạn thiết kế hệ thống Rate Limiting cho 4 endpoint quan trọng của một sàn TMĐT Việt Nam (chạy 12 pod API Gateway sau Cloudflare CDN):
1) \`POST /api/v1/auth/otp\` (gửi SMS OTP tốn 800đ/tin)
2) \`GET /api/v1/products\` (xem danh sách & tìm kiếm sản phẩm — có cả khách vãng lai và đã đăng nhập)
3) \`POST /api/v1/orders\` (tạo đơn hàng đã đăng nhập)
4) \`POST /api/v1/reports/export\` (xuất báo cáo nặng cho nhà bán hàng, tốn 3s CPU)

Hãy viết bản thiết kế chi tiết gồm:
- Khóa định danh (Key), Thuật toán, Hạn mức cụ thể và HTTP Headers trả về cho từng endpoint.
- Hành vi khi cụm Redis gặp sự cố (Fail-Open hay Fail-Closed) và lý do.
- Cách chống 2 chiêu lách luật: giả mạo \`X-Forwarded-For\` và Botnet 10.000 IP đánh vào 1 SĐT.`,
    rubric: [
      '25% Chọn đúng Khóa định danh (Key) cho cả 4 endpoint (không dùng thuần IP cho API đã đăng nhập; đa tầng SĐT + IP + Global cho OTP)',
      '25% Chọn đúng Thuật toán & Ngưỡng hợp lý (Sliding Window cực chặt cho OTP, Token Bucket cho Products/Orders, Weighted Cost hoặc concurrency limit cho Export)',
      '25% Phân định rõ ràng Fail-Closed cho OTP/Export vs Fail-Open kèm local in-memory fallback cho Products',
      '25% Đưa ra giải pháp chuẩn xác chống giả mạo `X-Forwarded-For` (Trusted Proxy) và chống Botnet phân tán đánh 1 tài khoản + có chế độ Dry-Run trước khi rollout',
    ],
    sampleSolution: `### 1) Ma trận Rate Limit cho 4 Endpoint
- **1. \`POST /api/v1/auth/otp\` (Nhạy cảm chi phí SMS):**
  - **Key đa tầng:** \`phone\` (1 req/60s, max 5 req/24h) + \`ip\` (10 req/10 phút) + \`global_sms_cap\` (trần toàn hệ thống 200 tin/phút).
  - **Thuật toán:** Sliding Window Counter trên Redis Lua.
  - **Khi Redis lỗi:** **Fail-Closed** (trả \`503\`) để tuyệt đối không bị bot lợi dụng đốt tiền SMS.
- **2. \`GET /api/v1/products\` (Đọc nhiều, đem doanh thu):**
  - **Key:** \`user_id\` nếu đã đăng nhập; \`trusted_client_ip\` (ngưỡng thoáng hơn) nếu khách vãng lai.
  - **Thuật toán:** Token Bucket (Burst \`40\`, Refill \`10 req/s\`).
  - **Khi Redis lỗi:** **Fail-Open** kèm fallback local in-memory Token Bucket trên từng Gateway để không gián đoạn mua sắm.
- **3. \`POST /api/v1/orders\` (Tạo đơn, chống bot săn deal):**
  - **Key:** \`user_id\` (bắt buộc đã đăng nhập).
  - **Thuật toán:** Token Bucket (Burst \`3\`, Refill \`1 req/5s\`) kết hợp \`Idempotency-Key\`.
  - **Khi Redis lỗi:** Fallback local in-memory chặt (1 req/5s/pod) + cảnh báo SRE ngay lập tức.
- **4. \`POST /api/v1/reports/export\` (Nặng CPU/DB):**
  - **Key:** \`seller_id\`.
  - **Thuật toán:** Token Bucket (Burst \`2\`, Refill \`1 req/60s\`) kết hợp **Concurrency Limit** tối đa 1 job chạy song song/nhà bán hàng (đẩy sang hàng đợi bất đồng bộ).
  - **Khi Redis lỗi:** **Fail-Closed** (tính năng phụ, bảo vệ CPU/DB cho luồng mua hàng).

### 2) Bộ Header phản hồi chuẩn
- Trả \`429 Too Many Requests\`, \`Retry-After: <seconds + random jitter 1..5s>\`, \`X-RateLimit-Limit\`, \`X-RateLimit-Remaining\`, \`X-RateLimit-Reset\`.

### 3) Chống lách luật & Triển khai an toàn
- **Chống giả mạo \`X-Forwarded-For\`:** Cấu hình Gateway chỉ tin tưởng dải IP của Cloudflare CDN, đọc header \`CF-Connecting-IP\` (hoặc cấu hình đúng \`trust proxy\` theo số hop nội bộ) và bỏ qua mọi header IP do client tự chèn.
- **Chống Botnet 10.000 IP đánh 1 SĐT:** Khóa theo \`phone\` chặn hoàn toàn dù 10.000 IP khác nhau; từ lần gửi OTP thứ 2 bật **Cloudflare Turnstile / CAPTCHA** để chặn bot mà không khóa vĩnh viễn tài khoản khách thật.
- **Rollout an toàn:** Bật chế độ **Shadow / Dry-Run** trong 48 giờ để đo tỷ lệ False Positive (chặn nhầm khách thật) trước khi chuyển sang chặn thực tế.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Đội ngũ vừa triển khai Rate Limit mới cho API tìm kiếm sản phẩm. Làm thế nào bạn đảm bảo ngưỡng đặt ra không vô tình chặn nhầm người dùng thật ngay lúc vừa deploy lên Production?',
      expectedPoints:
        'Không bao giờ bật chặn cứng ngay trong lần deploy đầu tiên! Phải chạy ở chế độ **Shadow Mode (Dry-Run / Log-Only)** trong 24–72 giờ (bao gồm cả giờ cao điểm): Redis vẫn tính toán y như thật nhưng khi vượt ngưỡng chỉ ghi Metric/Log (`rate_limit_would_block_total`) mà vẫn cho request đi qua. Phân tích dữ liệu p99/p99.9 của người dùng thật so với bot để tinh chỉnh lại `capacity` và `refill_rate`, sau đó bật chặn dần theo % traffic (Canary Rollout) hoặc theo từng nhóm route.',
    },
    {
      role: 'Security Lead',
      question:
        'Nếu kẻ tấn công thuê Botnet gồm 10.000 máy tính ma với 10.000 IP khác nhau cùng thử đăng nhập vào đúng 1 tài khoản `admin@company.com`, Rate Limit theo IP có chặn được không? Và nếu khóa cứng tài khoản đó thì có rủi ro gì?',
      expectedPoints:
        'Rate Limit theo IP hoàn toàn vô tác dụng vì mỗi IP chỉ gọi 1–2 lần! Phải kết hợp **Rate Limit theo tài khoản đích (`email/username`)**. Tuy nhiên, nếu khóa cứng vĩnh viễn sau 5 lần sai sẽ mở ra lỗ hổng **Account Lockout DoS** (kẻ xấu cố tình gõ sai mật khẩu để khóa tài khoản của đối thủ hoặc lãnh đạo). Cách làm chuẩn là áp dụng hình phạt tăng dần (Exponential Delay), bắt buộc giải **CAPTCHA / Turnstile** cho IP lạ, bắt buộc **2FA/MFA**, và chỉ khóa tạm thời rất ngắn kèm thông báo qua email/app cho chủ tài khoản.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Khi API Gateway trả về `429 Too Many Requests` cho 5.000 client trong sự kiện Flash Sale, tại sao đặt `Retry-After: 60` giống hệt nhau cho tất cả lại là một quyết định nguy hiểm?',
      expectedPoints:
        'Nếu cả 5.000 client tuân thủ đúng `Retry-After: 60`, thì sau đúng 60 giây cả 5.000 client sẽ đồng loạt thức dậy và bắn dồn vào API Gateway trong cùng 1 giây, tạo ra một **đợt sóng bão thứ hai (Synchronized Retry Wave / Thundering Herd)** lặp đi lặp lại mỗi phút! Giải pháp là cộng thêm **Jitter ngẫu nhiên** ngay vào giá trị `Retry-After` mà server trả về (ví dụ `55..80` giây) và tài liệu hóa yêu cầu client SDK cộng thêm jitter khi retry.',
    },
  ],
};
