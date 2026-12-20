import type { Lesson } from '../../types';

export const m2_03_status_codes: Lesson = {
  slug: 'm2-03-status-codes',
  module: 2,
  order: 3,
  code: '2.3',
  title: 'Status codes — ngôn ngữ báo trạng thái',
  subtitle: 'Hiểu tận gốc 5 nhóm mã 1xx–5xx và phân biệt rạch ròi các cặp kinh điển: 401 vs 403, 502 vs 503 vs 504, 301 vs 302.',
  minutes: 15,
  level: 'beginner',
  simulator: 'status-detective',
  outcomes: [
    'Nhớ nhanh ý nghĩa 5 nhóm mã trạng thái HTTP (1xx, 2xx, 3xx, 4xx, 5xx)',
    'Phân biệt rạch ròi 401 Unauthorized vs 403 Forbidden khi debug quyền truy cập',
    'Phân biệt chính xác 502 Bad Gateway, 503 Service Unavailable và 504 Gateway Timeout khi trực sự cố',
    'Hiểu sự khác nhau giữa chuyển hướng 301/308 (vĩnh viễn) và 302/307 (tạm thời) và mã 304 Cache',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client', sublabel: 'Đọc mã 3 chữ số', x: 150, y: 230 },
    { id: 'gw', kind: 'lb', label: 'Nginx / Gateway', sublabel: 'Trả 429 / 502 / 504', x: 500, y: 230 },
    { id: 'app', kind: 'server', label: 'Backend App', sublabel: 'Trả 200 / 401 / 500', x: 850, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'gw', label: 'Request' },
    { from: 'gw', to: 'app', label: 'Chuyển tiếp' },
  ],
  steps: [
    {
      title: 'Vì sao không chỉ trả về chữ "Thành công" hay "Lỗi"?',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Con người có thể đọc câu chữ tiếng Việt hay tiếng Anh, nhưng **trình duyệt, CDN và Load Balancer là máy móc** — chúng cần một con số 3 chữ số chuẩn hóa toàn cầu để biết phải hành xử thế nào (tự chuyển hướng, lưu cache, hay báo lỗi).',
      visibleNodes: ['client', 'gw', 'app'],
      packets: [{ from: 'app', to: 'client', type: 'response', label: '200 / 301 / 404 / 502' }],
      metrics: { '5 nhóm chính': '1xx → 5xx', 'Chuẩn': 'RFC 9110' },
    },
    {
      title: 'Nhóm 2xx (Xanh lá): Thành công!',
      shortTitle: '2xx Thành công',
      phase: 'solution',
      body: '`200 OK` (lấy dữ liệu thành công), `201 Created` (vừa tạo mới đơn hàng/tài khoản), `204 No Content` (xóa thành công, không có body), `206 Partial Content` (tải 1 đoạn video).',
      visibleNodes: ['client', 'gw', 'app'],
      highlight: ['app'],
      packets: [
        { from: 'client', to: 'app', type: 'request', label: 'POST /orders' },
        { from: 'app', to: 'client', type: 'response', label: '201 Created ✓' },
      ],
      metrics: { '200': 'OK', '201': 'Created', '204': 'No Content' },
    },
    {
      title: 'Nhóm 3xx (Vàng): Đi chỗ khác hoặc dùng đồ cũ (Cache)',
      shortTitle: '3xx Chuyển hướng',
      phase: 'solution',
      body: '`301 Moved Permanently` (dời nhà vĩnh viễn — trình duyệt cache luôn địa chỉ mới!), `302/307` (tạm chuyển), và `304 Not Modified` (file chưa đổi, cứ dùng bản cache trên máy bạn đi!).',
      visibleNodes: ['client', 'gw'],
      highlight: ['gw'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'http://shop.vn' },
        { from: 'gw', to: 'client', type: 'event', label: '301 → https://shop.vn' },
      ],
      metrics: { '301': 'Vĩnh viễn', '302': 'Tạm thời', '304': 'Dùng Cache' },
    },
    {
      title: 'Nhóm 4xx (Cam): Lỗi từ phía Client gửi lên!',
      shortTitle: '4xx Lỗi Client',
      phase: 'problem',
      body: 'Khi thấy đầu `4`, nhìn lại phía Client trước: `400` (gửi sai định dạng), `401` (chưa đăng nhập), `403` (đăng nhập rồi nhưng không đủ quyền), `404` (sai URL), `409` (trùng dữ liệu), `429` (gửi quá nhanh bị Rate Limit).',
      visibleNodes: ['client', 'gw', 'app'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'Spam 20 lần OTP' },
        { from: 'gw', to: 'client', type: 'error', label: '429 Too Many Requests' },
      ],
      metrics: { '401': 'Chưa biết bạn là ai', '403': 'Không có quyền', '429': 'Spam quá nhanh' },
    },
    {
      title: 'Nhóm 5xx (Đỏ): Lỗi ở phía Server — phân biệt 502, 503, 504!',
      shortTitle: '5xx Lỗi Server',
      phase: 'problem',
      body: '`500` (code backend bị crash/exception). `502 Bad Gateway` (Nginx sống nhưng backend phía sau chết ngắt!). `503` (server quá tải hoặc đang bảo trì). `504 Gateway Timeout` (backend sống nhưng xử lý quá lâu vượt timeout của Nginx).',
      visibleNodes: ['client', 'gw', 'app'],
      highlight: ['gw', 'app'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'Mua vé concert' },
        { from: 'gw', to: 'app', type: 'lost', label: 'Backend sập / quá chậm' },
        { from: 'gw', to: 'client', type: 'error', label: '502 / 504' },
      ],
      metrics: { '502': 'Backend chết', '503': 'Quá tải/Bảo trì', '504': 'Backend quá chậm' },
    },
    {
      title: 'Tóm tắt bài 2.3',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Nhớ nhanh 5 chữ cái đầu: **1xx** Đang chờ · **2xx** Ngon lành · **3xx** Đi hướng khác · **4xx** Lỗi bạn gửi sai · **5xx** Lỗi server tôi hỏng! Qua Tab ④ chơi ngay game **Thám tử Status Code** để khắc cốt ghi tâm.',
      visibleNodes: ['client', 'gw', 'app'],
      packets: [{ from: 'app', to: 'client', type: 'response', label: 'Status Code chuẩn!' }],
      metrics: { 'Thực hành': 'Thám tử 6 tình huống' },
    },
  ],
  theory: {
    intro:
      'Mã trạng thái (`Status Code`) là công cụ giao tiếp nhanh nhất giữa Frontend, Backend và đội Vận hành (SRE). Đọc đúng 3 chữ số giúp bạn biết ngay phải gọi ai dậy sửa lúc 2 giờ sáng!',
    beginnerAnalogy: {
      headline: '5 nhóm mã HTTP giống như 5 kiểu câu trả lời khi bạn gọi điện đặt bàn nhà hàng!',
      story:
        '- **1xx (Chờ chút nhé):** *"Alo, nhà hàng nghe máy rồi, anh giữ máy một giây nhé..."* (`101 Switching Protocols` khi nâng cấp lên WebSocket).\n- **2xx (Xong xuôi!):** *"Dạ đặt bàn thành công rồi ạ!"* (`200 OK`, `201 Created`).\n- **3xx (Sang chỗ khác / Dùng lại):** *"Nhà hàng chuyển sang số 88 đối diện rồi ạ!"* (`301`) hoặc *"Thực đơn hôm nay y hệt tờ anh đang cầm trên tay, không đổi món nào!"* (`304`).\n- **4xx (Khách nói sai / không hợp lệ):** *"Anh chưa xuất trình thẻ thành viên"* (`401`), *"Thẻ thường không vào được phòng VIP"* (`403`), *"Nhà hàng không có món Phở Cá Mập"* (`404`), *"Anh gọi liên tục 50 cuộc trong 1 phút, vui lòng chờ!"* (`429`).\n- **5xx (Bếp nhà hàng có sự cố):** *"Bếp trưởng bị ngất rồi"* (`500`), *"Lễ tân gọi xuống bếp không ai nhấc máy"* (`502`), *"Đông quá hết bàn, quay lại sau nhé"* (`503`), *"Chờ bếp làm món quá 1 tiếng chưa thấy ra"* (`504`).',
      mapping: [
        { realLife: 'Đặt bàn thành công', techConcept: '`2xx` (`200`, `201`, `204`)', meaning: 'Yêu cầu hợp lệ và server đã xử lý xong.' },
        { realLife: 'Chuyển sang chi nhánh mới / Dùng menu cũ', techConcept: '`3xx` (`301`, `302`, `304`)', meaning: 'Chuyển hướng URL hoặc báo dùng lại Cache.' },
        { realLife: 'Khách thiếu thẻ, sai món, gọi spam', techConcept: '`4xx` (`400`, `401`, `403`, `404`, `429`)', meaning: 'Lỗi do phía Client — sửa phía gửi hoặc đăng nhập/đợi.' },
        { realLife: 'Bếp sập, bếp quá tải hoặc nấu quá lâu', techConcept: '`5xx` (`500`, `502`, `503`, `504`)', meaning: 'Lỗi phía hệ thống Server/Gateway — cần kỹ sư backend xử lý.' },
      ],
    },
    sections: [
      {
        heading: 'Bảng so sánh bộ ba trực sự cố: 502 vs 503 vs 504',
        paragraphs: ['Khi trang web bán vé concert hoặc Flash Sale sập, 3 mã này chỉ ra 3 nguyên nhân hoàn toàn khác nhau:'],
        table: {
          headers: ['Mã', 'Ý nghĩa gốc', 'Chuyện gì đang xảy ra phía sau Nginx?'],
          rows: [
            ['`502 Bad Gateway`', 'Cổng trung gian nhận phản hồi hỏng', 'App Node/Java phía sau bị crash (OOM, sập tiến trình) hoặc đóng kết nối đột ngột.'],
            ['`503 Service Unavailable`', 'Dịch vụ tạm thời không sẵn sàng', 'Server đang bảo trì hoặc chủ động từ chối bớt khách vì quá tải (thường kèm `Retry-After`).'],
            ['`504 Gateway Timeout`', 'Hết giờ chờ cổng sau', 'App phía sau vẫn sống nhưng bị treo (ví dụ câu SQL chạy 90 giây trong khi Nginx timeout ở 60 giây).'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Bẫy Cache vĩnh viễn của `301 Moved Permanently`',
        scenario: 'Lỡ cấu hình nhầm `301` trỏ trang chủ về trang bảo trì trong 5 phút rồi sửa lại ngay.',
        impact: 'Trình duyệt của khách đã ghé trong 5 phút đó **nhớ chết lệnh 301 trong ổ đĩa** — dù server đã sửa xong, khách vào lại vẫn tự nhảy sang trang bảo trì suốt nhiều ngày!',
        mitigation: 'Chỉ dùng `301` khi chắc chắn đổi vĩnh viễn (ví dụ `http` → `https`). Mọi chuyển hướng tạm thời (bảo trì, đăng nhập, chiến dịch sale) bắt buộc dùng `302` hoặc `307`.',
      },
      {
        title: 'Trả mã `200 OK` cho mọi lỗi (`{"success": false, "error": "Crash DB"}`)',
        scenario: 'Backend luôn trả HTTP `200 OK` kể cả khi lỗi quyền, lỗi dữ liệu hay sập database.',
        impact: 'Toàn bộ hệ thống giám sát (Datadog, Prometheus, Cloudflare) thấy 100% request là `200 OK` nên **không hề nổ cảnh báo sự cố** dù khách hàng không mua được hàng!',
        mitigation: 'Luôn trả đúng HTTP Status Code (`4xx` cho lỗi client, `5xx` cho lỗi server) kết hợp JSON mô tả chi tiết lỗi.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Nhầm lẫn `401` và `403`',
        junior: 'Cứ lỗi liên quan đăng nhập hay quyền là trả bừa `401` hoặc `403`.',
        senior: '`401` = Chưa xác thực (chưa login / token hết hạn → app tự hiện màn hình đăng nhập hoặc refresh token); `403` = Đã biết bạn là ai nhưng không có quyền (không refresh token nữa, báo từ chối truy cập).',
      },
      {
        topic: 'Chống lộ dữ liệu khi trả `403` vs `404`',
        junior: 'Khi người dùng A gõ URL xem hóa đơn mật của người dùng B (`/invoices/999`), trả `403 Forbidden`.',
        senior: 'Biết đôi khi nên trả `404 Not Found` cho tài nguyên riêng tư (như GitHub làm với Private Repo) để kẻ xấu không biết được ID đó có tồn tại hay không.',
      },
    ],
    myths: [
      {
        myth: 'Thấy mã `404 Not Found` nghĩa là server web bị sập.',
        truth:
          'Ngược lại! Để trả được về `404`, server web đang sống hoàn toàn khỏe mạnh — nó chỉ báo rằng đường dẫn URL bạn yêu cầu không tồn tại trên server đó.',
      },
    ],
    references: [
      { label: 'RFC 9110 Section 15 — Status Codes', url: 'https://datatracker.ietf.org/doc/html/rfc9110#name-status-codes' },
      { label: 'MDN — HTTP response status codes', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status' },
    ],
  },
  realWorld: [
    {
      app: 'Web bán vé concert (Ticketbox / Vé bóng đá)',
      tag: '502 & 504 thật',
      title: 'Tại sao lúc 20:00 mở bán vé hay hiện màn hình trắng "502 Bad Gateway"?',
      story:
        'Hàng trăm nghìn người cùng bấm F5 tràn vào Nginx. Nginx vẫn chịu được, nhưng cụm ứng dụng và Database phía sau bị nghẽn hoặc sập vì hết RAM (OOM Kill) → Nginx không nhận được phản hồi hợp lệ nên trả thẳng `502 Bad Gateway` về trình duyệt bạn.',
      takeaway: 'Thấy `502` nghĩa là cửa trước (Nginx/Cloudflare) vẫn sống, nhưng backend phía sau đã gục.',
    },
  ],
  lab: {
    summary: 'Chơi trọn 6 tình huống của trò chơi **Thám tử Status Code** ngay phía trên, sau đó thử kiểm tra Status Code trong Terminal.',
    tools: ['Status Detective', 'Terminal', 'curl.exe'],
    steps: [
      {
        title: 'Hoàn thành 6/6 câu Thám tử Status Code',
        instruction: 'Chơi mô phỏng ngay phía trên để phân biệt nhuần nhuyễn `401 vs 403`, `409`, `429`, `502 vs 504` và `304`.',
      },
      {
        title: 'Đọc Status Line thật bằng curl.exe',
        instruction: 'Chạy `curl.exe -I` và `curl.exe -X POST` trong Terminal để nhìn mã `200` và `201`.',
        command: 'curl.exe -I https://shopee.vn',
      },
    ],
    reflectionQuestions: [
      'Khi thấy `504 Gateway Timeout`, bạn nên kiểm tra xem app backend bị crash hay đang bị chậm câu truy vấn Database?',
      'Tại sao lỡ trả `301` cho trang bảo trì tạm thời lại rất khó gỡ đối với khách đã truy cập?',
    ],
  },
  quiz: [
    {
      id: 'm2-03-q1',
      kind: 'single',
      prompt: 'Người dùng đã đăng nhập hợp lệ nhưng cố truy cập trang quản trị chỉ dành cho Admin. Server nên trả mã nào?',
      options: ['401 Unauthorized', '403 Forbidden', '500 Internal Server Error', '302 Found'],
      correctIndex: 1,
      explanation: '`403 Forbidden` dùng khi server đã xác thực danh tính nhưng tài khoản không có quyền thực hiện hành động đó.',
    },
    {
      id: 'm2-03-q2',
      kind: 'single',
      prompt: 'Mã nào báo rằng Client đang gửi quá nhiều request trong thời gian ngắn (Rate Limiting)?',
      options: ['409 Conflict', '422 Unprocessable Content', '429 Too Many Requests', '503 Service Unavailable'],
      correctIndex: 2,
      explanation: '`429 Too Many Requests` là mã chuẩn RFC 6585 dành riêng cho Rate Limiting.',
    },
    {
      id: 'm2-03-q3',
      kind: 'incident',
      context: 'Giờ cao điểm, hệ thống giám sát báo tăng vọt lỗi `504 Gateway Timeout` ở Nginx, trong khi kiểm tra thấy tiến trình Node.js vẫn đang chạy (không bị crash), CPU database lên 100%.',
      prompt: 'Nguyên nhân chính xác của lỗi 504 này là gì?',
      options: [
        'DNS của tên miền bị hết hạn',
        'Backend vẫn sống nhưng câu truy vấn Database chạy quá chậm khiến Nginx chờ vượt ngưỡng timeout nên tự ngắt',
        'Khách hàng nhập sai mật khẩu',
        'Nginx bị tắt',
      ],
      correctIndex: 1,
      explanation: '`504` xảy ra khi Reverse Proxy/Gateway chờ phản hồi từ server phía sau vượt quá thời gian cho phép (ví dụ `proxy_read_timeout 60s`).',
    },
    {
      id: 'm2-03-q4',
      kind: 'single',
      prompt: 'Sự khác biệt quan trọng giữa chuyển hướng `301` và `302` là gì?',
      options: [
        '301 là vĩnh viễn (trình duyệt & Google cache lâu dài), còn 302 là tạm thời',
        '301 dành cho ảnh, 302 dành cho video',
        '302 chỉ chạy trên HTTPS',
        'Không có gì khác nhau',
      ],
      correctIndex: 0,
      explanation: '`301` báo tài nguyên đã dời nhà vĩnh viễn (cập nhật SEO & cache mạnh), còn `302`/`307` là chuyển hướng tạm thời.',
    },
    {
      id: 'm2-03-q5',
      kind: 'single',
      prompt: 'Mã `304 Not Modified` giúp cải thiện hiệu năng web bằng cách nào?',
      options: [
        'Nén ảnh nhỏ hơn 10 lần',
        'Báo cho trình duyệt biết file trên server chưa đổi để tái sử dụng bản Cache cục bộ mà không cần tải lại phần Body',
        'Tăng tốc độ đường truyền cáp quang',
        'Tự động nâng cấp lên HTTP/3',
      ],
      correctIndex: 1,
      explanation: '`304` trả về không có Body, tiết kiệm tối đa băng thông và thời gian tải.',
    },
  ],
  interview: [
    {
      question: 'Phân biệt `302 Found` và `307 Temporary Redirect` (hoặc `301` và `308`).',
      answer:
        'Trong lịch sử, nhiều trình duyệt khi gặp `301`/`302` cho một request `POST` sẽ tự đổi Method thành `GET` (làm mất Body). Mã `307` (tạm thời) và `308` (vĩnh viễn) ra đời để đảm bảo trình duyệt **giữ nguyên 100% Method và Body** ban đầu khi chuyển hướng.',
    },
  ],
  deliverable: {
    title: 'Bảng quy chuẩn Status Code cho đội Backend & Frontend (Error Contract)',
    brief: `Viết bảng quy ước gồm 6 tình huống sau cần trả mã HTTP nào và Frontend phải phản ứng ra sao:
1) Token hết hạn  2) Không đủ quyền Admin  3) Gửi thiếu trường email  4) Email đã tồn tại  5) Spam nút gửi OTP  6) Database mất kết nối.`,
    rubric: [
      '40% Chọn đúng mã HTTP chuẩn RFC (401, 403, 400/422, 409, 429, 500/503)',
      '40% Mô tả đúng hành vi tương ứng của Frontend (refresh token / báo cấm / hiện lỗi form / đếm ngược Retry-After / hiện thông báo thử lại sau)',
      '20% Trình bày bảng rõ ràng',
    ],
    sampleSolution: `| Tình huống | HTTP Code | Hành vi chuẩn phía Frontend |
|---|---|---|
| Token hết hạn | \`401\` | Tự gọi Refresh Token; nếu hết hạn luôn thì đưa về trang Đăng nhập. |
| Không đủ quyền Admin | \`403\` | Hiện thông báo "Bạn không có quyền truy cập", KHÔNG tự logout. |
| Thiếu / sai định dạng email | \`400\` hoặc \`422\` | Tô đỏ đúng ô nhập email kèm thông báo lỗi cụ thể. |
| Email đã đăng ký rồi | \`409\` | Báo "Email này đã có tài khoản — bạn muốn đăng nhập không?". |
| Spam nút gửi OTP | \`429\` | Đọc header \`Retry-After\` và khóa nút đếm ngược (ví dụ 60 giây). |
| Database mất kết nối | \`503\` / \`500\` | Hiện thông báo thân thiện "Hệ thống đang bận", ghi log theo dõi sự cố. |`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao khi một API trả lỗi `400 Bad Request` của người dùng, ta KHÔNG NÊN đánh động chuông báo thức (PagerDuty) cho kỹ sư trực đêm, còn `5xx` thì CÓ?',
      expectedPoints: '`4xx` là lỗi dữ liệu/hành vi từ phía Client (người dùng nhập sai form, gõ sai URL, hết token) — hệ thống vẫn khỏe. Còn `5xx` tăng đột biến nghĩa là server/database đang thực sự gặp sự cố cần can thiệp khẩn cấp.',
    },
    {
      role: 'Tech Lead',
      question: 'Một API GraphQL thường trả về HTTP `200 OK` kể cả khi có lỗi trong mảng `errors`. Điều này tạo ra thách thức gì cho hệ thống hạ tầng (CDN, Monitoring)?',
      expectedPoints: 'Các công cụ giám sát chuẩn, Load Balancer health check và HTTP Cache không nhìn vào body JSON mà chỉ nhìn Status Code → khó phát hiện tỷ lệ lỗi thật và dễ vô tình cache nhầm phản hồi lỗi nếu không cấu hình riêng.',
    },
  ],
};
