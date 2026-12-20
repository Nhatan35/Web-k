import type { Lesson } from '../../types';

export const m3_03_cors: Lesson = {
  slug: 'm3-03-cors',
  module: 3,
  order: 3,
  code: '3.3',
  title: 'Same-Origin Policy & CORS',
  subtitle: 'Hiểu bản chất Origin (scheme + host + port), lý do trình duyệt chặn đọc response, Preflight OPTIONS và quy tắc sống còn với Credentials.',
  minutes: 18,
  level: 'intermediate',
  simulator: 'cors-playground',
  outcomes: [
    'Xác định chính xác 2 URL có cùng Origin hay không dựa trên bộ 3: Scheme + Host + Port',
    'Giải thích vì sao Same-Origin Policy (SOP) tồn tại để bảo vệ người dùng khỏi web độc hại đọc trộm dữ liệu',
    'Phân biệt Simple Request và Preflight Request (`OPTIONS`) cùng các header `Access-Control-Allow-*`',
    'Tránh lỗi cấu hình chí mạng: kết hợp `Access-Control-Allow-Origin: *` với `Allow-Credentials: true`',
  ],
  nodes: [
    { id: 'frontend', kind: 'browser', label: 'Trình duyệt', sublabel: 'https://shop.vn', x: 150, y: 170 },
    { id: 'evil', kind: 'attacker', label: 'Web lừa đảo', sublabel: 'https://evil.com', x: 150, y: 350 },
    { id: 'api', kind: 'server', label: 'API Server', sublabel: 'https://api.shop.vn', x: 540, y: 245 },
    { id: 'bank', kind: 'db', label: 'Dữ liệu nhạy cảm', sublabel: 'Đơn hàng / Số dư', x: 840, y: 245 },
  ],
  edges: [
    { from: 'frontend', to: 'api', label: 'Cross-Origin (hợp lệ)' },
    { from: 'evil', to: 'api', label: 'Cross-Origin (trái phép)', dashed: true },
    { from: 'api', to: 'bank', label: 'Truy vấn nội bộ' },
  ],
  steps: [
    {
      title: 'Tại sao cần `Same-Origin Policy`? Tránh web lạ đọc trộm dữ liệu ngân hàng!',
      shortTitle: 'Lý do có SOP',
      phase: 'problem',
      body: 'Bạn đang đăng nhập `bank.vn` ở tab 1. Sang tab 2 bạn lỡ mở `evil.com`. Nếu KHÔNG có **Same-Origin Policy (SOP)**, JS của `evil.com` chỉ cần gọi `fetch("https://bank.vn/api/balance")` là đọc sạch số dư tài khoản của bạn!',
      visibleNodes: ['evil', 'api', 'bank'],
      highlight: ['evil'],
      packets: [
        { from: 'evil', to: 'api', type: 'request', label: 'fetch(/balance) + Cookie' },
        { from: 'api', to: 'evil', type: 'error', label: 'Trình duyệt CHẶN JS đọc response!' },
      ],
      metrics: { 'Người chặn': 'Trình duyệt (KHÔNG phải Server)', 'Bảo vệ': 'Ngăn web lạ đọc trộm' },
    },
    {
      title: 'Thế nào là cùng Origin? Phải trùng cả 3: `Scheme + Host + Port`',
      shortTitle: 'Định nghĩa',
      phase: 'setup',
      body: '`https://shop.vn:443` và `https://api.shop.vn:443` là **KHÁC Origin** (khác host). `http://localhost:3000` và `http://localhost:8080` cũng **KHÁC Origin** (khác port). Chỉ lệch 1 trong 3 yếu tố là SOP lập tức kích hoạt!',
      visibleNodes: ['frontend', 'api'],
      highlight: ['frontend', 'api'],
      packets: [
        { from: 'frontend', to: 'api', type: 'request', label: 'Origin: https://shop.vn → api.shop.vn' },
      ],
      metrics: { 'Scheme': 'https ≠ http', 'Host': 'shop.vn ≠ api.shop.vn', 'Port': '3000 ≠ 8080' },
    },
    {
      title: 'Giải pháp `CORS`: API chủ động cấp "giấy phép" cho Frontend tin cậy',
      shortTitle: 'Simple CORS',
      phase: 'solution',
      body: 'Với **Simple Request** (ví dụ `GET` không gắn header lạ), trình duyệt gửi kèm `Origin: https://shop.vn`. Nếu API trả về `Access-Control-Allow-Origin: https://shop.vn`, trình duyệt mới mở khóa cho JS đọc dữ liệu!',
      visibleNodes: ['frontend', 'api', 'bank'],
      highlight: ['api'],
      packets: [
        { from: 'frontend', to: 'api', type: 'request', label: 'GET /products (Origin: https://shop.vn)' },
        { from: 'api', to: 'frontend', type: 'response', label: 'ACAO: https://shop.vn → Cho đọc!' },
      ],
      metrics: { 'Loại': 'Simple Request (1 chuyến)', 'Kết quả': '200 OK — JS đọc được' },
    },
    {
      title: 'Request "nhạy cảm" (`PUT`, `DELETE`, `application/json`) phải hỏi trước bằng `OPTIONS`!',
      shortTitle: 'Preflight',
      phase: 'solution',
      body: 'Khi Frontend gửi `DELETE /orders/5` hoặc gửi `Authorization: Bearer ...` hay `Content-Type: application/json`, trình duyệt **CHƯA gửi request thật ngay**. Nó bắn trước 1 chuyến thăm dò **`OPTIONS` (Preflight)** hỏi xem API có cho phép method và header đó không.',
      visibleNodes: ['frontend', 'api'],
      highlight: ['frontend', 'api'],
      packets: [
        { from: 'frontend', to: 'api', type: 'syn', label: '1. OPTIONS /orders/5 (Hỏi phép)' },
        { from: 'api', to: 'frontend', type: 'response', label: '2. 204 Allowed: DELETE, Authorization' },
      ],
      metrics: { 'Method thăm dò': 'OPTIONS (Preflight)', 'Cache Preflight': 'Access-Control-Max-Age' },
    },
    {
      title: 'Sau khi Preflight đậu, Request thật mới được phép bay đi!',
      shortTitle: 'Gửi thật',
      phase: 'solution',
      body: 'Nhận được cái gật đầu `204 No Content` cùng đủ header `Access-Control-Allow-Methods` và `Access-Control-Allow-Headers`, trình duyệt mới chính thức bắn request `DELETE /orders/5` và trao kết quả cho JavaScript.',
      visibleNodes: ['frontend', 'api', 'bank'],
      highlight: ['api', 'bank'],
      packets: [
        { from: 'frontend', to: 'api', type: 'request', label: '3. DELETE /orders/5 + Bearer Token' },
        { from: 'api', to: 'bank', type: 'event', label: 'Xóa đơn #5' },
        { from: 'api', to: 'frontend', type: 'response', label: '4. 200 OK (ACAO: https://shop.vn)' },
      ],
      metrics: { 'Tổng số vòng': '2 vòng (nhưng có thể cache OPTIONS)' },
    },
    {
      title: 'Cấm kỵ số 1: KHÔNG được dùng `ACAO: *` khi gửi kèm Cookie/Credentials!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Khi Frontend bật `credentials: "include"` để gửi Cookie phiên, trình duyệt **CẤM TUYỆT ĐỐI** server trả `Access-Control-Allow-Origin: *`. Server bắt buộc phải kiểm tra whitelist và trả đúng 1 origin cụ thể kèm `Access-Control-Allow-Credentials: true`!',
      visibleNodes: ['frontend', 'evil', 'api'],
      highlight: ['api'],
      packets: [
        { from: 'frontend', to: 'api', type: 'request', label: 'credentials: include' },
        { from: 'api', to: 'frontend', type: 'response', label: 'ACAO: https://shop.vn + ACAC: true' },
        { from: 'evil', to: 'api', type: 'error', label: 'evil.com không có trong whitelist → Chặn!' },
      ],
      metrics: { 'Thử ngay': 'CORS Playground ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Gặp dòng chữ đỏ *"blocked by CORS policy"* trong Console là nỗi ám ảnh của mọi lập trình viên mới. Hiểu rõ **Same-Origin Policy (SOP)** và **CORS (Cross-Origin Resource Sharing)** giúp bạn sửa lỗi CORS trong 30 giây mà không bao giờ mở lỗ hổng bảo mật nguy hiểm.',
    beginnerAnalogy: {
      headline: 'SOP & CORS giống như bảo vệ tòa nhà văn phòng kiểm tra giấy ủy quyền trước khi cho đưa hồ sơ ra ngoài!',
      story:
        '- **Same-Origin Policy (SOP)** là luật mặc định của bác bảo vệ (Trình duyệt): *"Nhân viên công ty A (`shop.vn`) chỉ được đọc tài liệu trong tầng của công ty A. Nhân viên công ty lạ (`evil.com`) tuyệt đối không được cầm tài liệu công ty A đọc!"*\n- Nhưng công ty A có tách bộ phận kho dữ liệu sang tòa nhà kế bên (`api.shop.vn`). Bác bảo vệ thấy khác địa chỉ nên theo luật vẫn chặn lại.\n- **CORS** chính là **Danh sách khách mời (Whitelist)** do tòa nhà `api.shop.vn` ký đóng dấu: *"Tôi xác nhận cho phép người từ `https://shop.vn` được phép đọc hồ sơ này (`Access-Control-Allow-Origin: https://shop.vn`)."*\n- **Preflight `OPTIONS`** là cuộc gọi điện hỏi lễ tân trước khi đánh xe tải lớn (`DELETE`/`PUT`/gửi JSON) vào cổng: *"Alô, xe mang giấy phép `Authorization` có được vào xóa hàng không?"* — lễ tân đồng ý thì xe tải mới chạy vào!',
      mapping: [
        { realLife: 'Bác bảo vệ cấm người công ty lạ đọc hồ sơ', techConcept: 'Same-Origin Policy (SOP)', meaning: 'Cơ chế bảo mật mặc định của trình duyệt chặn JS đọc dữ liệu từ Origin khác.' },
        { realLife: 'Giấy phép tòa nhà API cấp cho đối tác tin cậy', techConcept: 'Header `Access-Control-Allow-Origin`', meaning: 'Server chỉ định rõ Origin nào được phép đọc response.' },
        { realLife: 'Gọi điện lễ tân hỏi trước khi đánh xe tải vào', techConcept: 'Preflight Request (`OPTIONS`)', meaning: 'Request thăm dò tự động của trình duyệt trước các yêu cầu không đơn giản.' },
        { realLife: 'Thẻ ra vào nhân viên đính kèm', techConcept: '`credentials: "include"` + `ACAC: true`', meaning: 'Cho phép gửi/nhận Cookie xuyên Origin (cấm dùng dấu sao `*`).' },
      ],
    },
    sections: [
      {
        heading: 'Kiểm tra nhanh: Bộ đôi URL nào Cùng Origin, bộ nào Khác Origin?',
        paragraphs: [
          'So sánh với trang gốc **`https://shop.vn/products`** (Scheme: `https`, Host: `shop.vn`, Port mặc định: `443`):',
        ],
        table: {
          headers: ['URL đích', 'Kết quả', 'Lý do'],
          rows: [
            ['`https://shop.vn/cart?id=1`', '**Cùng Origin**', 'Trùng cả 3 (đường dẫn `/cart` không ảnh hưởng Origin)'],
            ['`http://shop.vn/products`', '**Khác Origin**', 'Khác Scheme (`http` ≠ `https`)'],
            ['`https://api.shop.vn/products`', '**Khác Origin**', 'Khác Host (subdomain `api.` tính là host khác)'],
            ['`https://shop.vn:8443/products`', '**Khác Origin**', 'Khác Port (`8443` ≠ `443`)'],
          ],
        },
      },
      {
        heading: 'Bộ 5 Header CORS quan trọng nhất phía Backend',
        paragraphs: [
          'CORS là lỗi **phía trình duyệt cưỡng chế**, nhưng cách sửa đúng lại nằm ở **Backend trả về đúng Response Header** (hoặc dùng Reverse Proxy đưa Frontend và Backend về cùng 1 Origin):',
        ],
        table: {
          headers: ['Response Header từ API', 'Ý nghĩa', 'Ví dụ chuẩn'],
          rows: [
            ['`Access-Control-Allow-Origin`', 'Origin nào được phép đọc dữ liệu', '`https://shop.vn` (hoặc `*` cho API công khai không Cookie)'],
            ['`Access-Control-Allow-Methods`', 'Các HTTP method được chấp nhận sau Preflight', '`GET, POST, PUT, PATCH, DELETE`'],
            ['`Access-Control-Allow-Headers`', 'Các custom header trình duyệt được phép gửi', '`Content-Type, Authorization, X-Request-Id`'],
            ['`Access-Control-Allow-Credentials`', 'Cho phép gửi Cookie / Auth cross-origin', '`true` (bắt buộc ACAO là origin cụ thể, KHÔNG dùng `*`)'],
            ['`Access-Control-Max-Age`', 'Cache kết quả Preflight OPTIONS bao nhiêu giây', '`86400` (24 giờ — Chrome giới hạn tối đa 2 giờ = 7200 s)'],
          ],
        },
        code: {
          language: 'typescript',
          caption: 'Cấu hình CORS Whitelist chuẩn an toàn trong Node.js / Express',
          content: `const ALLOWED_ORIGINS = new Set(['https://shop.vn', 'https://admin.shop.vn']);

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    // RẤT QUAN TRỌNG: Báo CDN/Cache phân tách bản cache theo Origin!
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '7200');
    return res.sendStatus(204);
  }
  next();
});`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Lỗ hổng "Phản chiếu mù quáng" Origin (`res.set("ACAO", req.headers.origin)`)',
        scenario: 'Lập trình viên thấy `ACAO: *` không chạy được với `Allow-Credentials: true`, bèn lấy thẳng `req.headers.origin` do trình duyệt gửi lên rồi gán ngược lại vào `Access-Control-Allow-Origin` mà không kiểm tra Whitelist.',
        impact: 'Đây là lỗ hổng bảo mật **nghiêm trọng tương đương tắt hoàn toàn SOP**! Mọi website lừa đảo (`https://evil.com`) đều được phản chiếu thành hợp lệ và đọc sạch dữ liệu có Cookie của nạn nhân!',
        mitigation: 'Luôn đối chiếu `origin` với danh sách cứng **Whitelist** (`ALLOWED_ORIGINS.has(origin)`) — tuyệt đối không phản chiếu mù quáng và không dùng regex cẩu thả như `origin.includes("shop.vn")` (vì `shop.vn.evil.com` sẽ lọt qua!).',
      },
      {
        title: 'Thiếu header `Vary: Origin` gây vỡ CORS trên CDN / Cache',
        scenario: 'API phục vụ cả `shop.vn` và `m.shop.vn`, trả về `ACAO` động theo từng Origin nhưng quên gắn `Vary: Origin`.',
        impact: 'CDN lưu cache phản hồi đầu tiên kèm `ACAO: https://shop.vn`. Khi người dùng từ `https://m.shop.vn` gọi vào, CDN trả bản cache cũ có `ACAO: https://shop.vn` → trình duyệt báo lỗi CORS ngẫu nhiên cực kỳ khó debug!',
        mitigation: 'Bất cứ khi nào `Access-Control-Allow-Origin` thay đổi động thay vì cố định `*`, BẮT BUỘC phải trả kèm `Vary: Origin`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Tại sao gọi API bằng Postman / `curl` thì 200 OK mà lên Chrome lại lỗi CORS?',
        junior: 'Nghĩ rằng trình duyệt Chrome bị lỗi rồi cài extension "Allow CORS" lên máy mình để vượt qua (nhưng sang máy khách hàng vẫn chết!).',
        senior: 'Hiểu ngay CORS là cơ chế **chỉ trình duyệt thực thi** để bảo vệ người dùng; `curl`/Postman không phải trình duyệt nên bỏ qua SOP. Sửa dứt điểm bằng cách cấu hình CORS Whitelist ở Backend hoặc gom Frontend + API đi qua chung 1 Reverse Proxy (Nginx/BFF) để cùng Origin.',
      },
      {
        topic: 'Hiểu nhầm về "CORS chống được CSRF"',
        junior: 'Tin rằng chỉ cần không bật CORS là kẻ tấn công không thể thay đổi dữ liệu trên server qua trình duyệt nạn nhân.',
        senior: 'Biết rõ với **Simple Request** (như `POST` với `application/x-www-form-urlencoded`), trình duyệt **VẪN GỬI REQUEST TỚI SERVER THỰC THI XONG** rồi mới chặn JS đọc response! Muốn chống CSRF bắt buộc phải có `SameSite` Cookie và/hoặc CSRF Token.',
      },
    ],
    myths: [
      {
        myth: 'Thêm `mode: "no-cors"` vào hàm `fetch()` là sửa xong lỗi CORS!',
        truth:
          'Hoàn toàn sai! `mode: "no-cors"` chỉ làm tắt dòng báo lỗi đỏ trong Console, đổi lại trình duyệt trả về một **Opaque Response** (status = 0, body rỗng) mà JavaScript **không thể đọc được bất kỳ byte dữ liệu nào**.',
      },
      {
        myth: 'Bị lỗi CORS nghĩa là request không bao giờ chạm tới Backend Server.',
        truth:
          'Chỉ đúng nếu bị chặn ở pha **Preflight `OPTIONS`**. Còn với **Simple Request** (`GET`, `POST` form chuẩn), request **ĐÃ CHẠY TỚI SERVER** và thậm chí đã ghi vào Database; trình duyệt chỉ chặn bước giao response lại cho JavaScript đọc.',
      },
    ],
    references: [
      { label: 'MDN — Cross-Origin Resource Sharing (CORS)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS' },
      { label: 'OWASP — CORS OriginHeaderScrutiny Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#cross-origin-resource-sharing' },
      { label: 'Fetch Standard — CORS Protocol (WHATWG)', url: 'https://fetch.spec.whatwg.org/#http-cors-protocol' },
    ],
  },
  realWorld: [
    {
      app: 'Kiến trúc Microservices / BFF tại các sàn TMĐT',
      tag: 'Giảm Preflight bằng Same-Origin Proxy',
      title: 'Tại sao gọi API qua `shop.vn/api/...` nhanh hơn `api.shop.vn/...`?',
      story:
        'Trên mạng 4G di động có độ trễ 80 ms, mỗi request `POST` JSON xuyên Origin tới `api.shop.vn` bị tốn thêm 1 chuyến Preflight `OPTIONS` (+80 ms thừa). Nhiều hệ thống lớn cấu hình Nginx/Cloudflare định tuyến `https://shop.vn/api/*` về cụm Backend — nhờ **Cùng Origin**, trình duyệt bỏ qua hoàn toàn Preflight `OPTIONS`, tiết kiệm ngay 1 vòng mạng cho mọi thao tác!',
      takeaway: 'Cùng Origin qua Reverse Proxy không chỉ đỡ đau đầu cấu hình CORS mà còn giảm độ trễ thực tế cho người dùng di động.',
    },
  ],
  lab: {
    folderPath: 'labs/m3-03-cors-lab',
    summary: 'Sử dụng bộ mô phỏng **CORS Playground** ở Tab ④ để thử các tổ hợp Origin, Method, Header và Credentials, sau đó kiểm chứng header `OPTIONS` thật trên Chrome DevTools.',
    tools: ['CORS Playground', 'Chrome DevTools (Network)'],
    steps: [
      {
        title: 'Thử nghiệm Simple Request vs Preflight trong CORS Playground',
        instruction: 'Chọn method `GET` không có custom header → quan sát thấy chỉ có 1 request. Sau đó đổi sang `POST` kèm `Content-Type: application/json` hoặc thêm header `Authorization` → quan sát chuyến `OPTIONS` tự động xuất hiện.',
      },
      {
        title: 'Thử tổ hợp cấm kỵ `Credentials + *`',
        instruction: 'Bật tùy chọn gửi `Credentials (Cookie)` trong Playground đồng thời để `Access-Control-Allow-Origin: *`. Quan sát lý do trình duyệt từ chối và sửa lại thành Origin cụ thể.',
        expectedOutput: 'Trình duyệt báo lỗi không cho phép wildcard `*` khi `credentials` được bật; đổi sang đúng Origin cụ thể thì chuyển sang xanh lá.',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng CDN (Cloudflare) phía trước API có CORS động, quên header `Vary: Origin` lại gây lỗi lúc được lúc không?',
      'Vì sao một form HTML `<form method="POST" action="https://bank.vn/transfer">` từ trang `evil.com` không cần kích hoạt Preflight `OPTIONS`?',
    ],
  },
  quiz: [
    {
      id: 'm3-03-q1',
      kind: 'single',
      prompt: 'Cặp URL nào dưới đây được trình duyệt coi là **CÙNG Origin**?',
      options: [
        '`http://shop.vn` và `https://shop.vn`',
        '`https://shop.vn/home` và `https://shop.vn/api/orders`',
        '`https://shop.vn` và `https://api.shop.vn`',
        '`http://localhost:3000` và `http://localhost:4000`',
      ],
      correctIndex: 1,
      explanation: 'Origin chỉ gồm **Scheme + Host + Port**. Đường dẫn (`/home` vs `/api/orders`) không làm thay đổi Origin.',
    },
    {
      id: 'm3-03-q2',
      kind: 'single',
      prompt: 'Yêu cầu nào sau đây SẼ kích hoạt **Preflight Request (`OPTIONS`)** khi gửi Cross-Origin?',
      options: [
        '`GET` không có header tùy chỉnh',
        '`POST` với `Content-Type: application/x-www-form-urlencoded`',
        '`POST` với `Content-Type: application/json` và header `Authorization: Bearer ...`',
        'Tải một thẻ `<img src="https://cdn.other.com/a.jpg">`',
      ],
      correctIndex: 2,
      explanation: '`Content-Type: application/json` và header `Authorization` đều không nằm trong danh sách Simple Request nên trình duyệt bắt buộc gửi `OPTIONS` thăm dò trước.',
    },
    {
      id: 'm3-03-q3',
      kind: 'incident',
      context: 'Frontend (`https://app.vn`) gọi `fetch("https://api.app.vn/me", { credentials: "include" })`. Backend trả về `Access-Control-Allow-Origin: *` và `Access-Control-Allow-Credentials: true`, nhưng Chrome vẫn chặn đỏ rực!',
      prompt: 'Nguyên nhân chính xác và cách sửa an toàn là gì?',
      options: [
        'Chrome không hỗ trợ Cookie qua HTTPS',
        'Chuẩn CORS CẤM dùng dấu sao `*` khi bật `Allow-Credentials: true` → Backend phải kiểm tra whitelist và trả chính xác `Access-Control-Allow-Origin: https://app.vn` kèm `Vary: Origin`',
        'Cần thêm `mode: "no-cors"` vào hàm `fetch`',
        'Cần đổi method từ `GET` sang `POST`',
      ],
      correctIndex: 1,
      explanation: 'Khi cho phép gửi kèm Cookie/Credentials, trình duyệt cấm wildcard `*` để tránh lộ dữ liệu cá nhân cho toàn bộ Internet. Phải trả đúng 1 Origin cụ thể nằm trong Whitelist.',
    },
    {
      id: 'm3-03-q4',
      kind: 'single',
      prompt: 'Ai là bên thực sự thực thi việc **chặn** mã JavaScript đọc dữ liệu khi vi phạm CORS?',
      options: [
        'Router Wi-Fi nhà người dùng',
        'Máy chủ DNS',
        'Chính trình duyệt web (Chrome, Safari, Firefox) đang chạy trên máy người dùng',
        'Hệ điều hành Windows/macOS',
      ],
      correctIndex: 2,
      explanation: 'CORS/SOP là cơ chế bảo vệ của trình duyệt. Đó là lý do gọi trực tiếp bằng `curl` hoặc Postman không bao giờ gặp lỗi CORS.',
    },
    {
      id: 'm3-03-q5',
      kind: 'single',
      prompt: 'Header nào giúp trình duyệt ghi nhớ kết quả Preflight `OPTIONS` để không phải hỏi đi hỏi lại ở mọi request tiếp theo?',
      options: [
        '`Access-Control-Max-Age`',
        '`Access-Control-Expose-Headers`',
        '`Cache-Control: no-store`',
        '`X-Frame-Options: DENY`',
      ],
      correctIndex: 0,
      explanation: '`Access-Control-Max-Age` (tính bằng giây, ví dụ `7200`) cho phép trình duyệt cache kết quả Preflight, loại bỏ vòng mạng `OPTIONS` thừa.',
    },
  ],
  interview: [
    {
      question: 'Nếu Frontend muốn đọc một custom response header như `X-Total-Count` hoặc `X-Request-Id` từ API Cross-Origin bằng `res.headers.get()`, tại sao mặc định nó trả về `null` dù tab Network vẫn thấy header đó?',
      answer:
        'Vì theo chuẩn CORS, trình duyệt chỉ cho JavaScript đọc một nhóm nhỏ các "CORS-safelisted response headers" (`Cache-Control`, `Content-Type`, `Expires`, `Last-Modified`, `Pragma`). Muốn JS đọc được header tùy chỉnh như `X-Total-Count`, Backend bắt buộc phải khai báo thêm `Access-Control-Expose-Headers: X-Total-Count, X-Request-Id`.',
    },
    {
      question: 'Tại sao dùng regex `origin.endsWith("shop.vn")` để kiểm tra CORS Whitelist lại là lỗ hổng bảo mật?',
      answer:
        'Vì kẻ tấn công chỉ cần mua tên miền `evilshop.vn` hoặc `fake-shop.vn` là vượt qua điều kiện `endsWith("shop.vn")` ngay lập tức! Nếu cần cho phép subdomain, phải kiểm tra chặt chẽ `origin === "https://shop.vn" || /^https:\\/\\/[a-z0-9-]+\\.shop\\.vn$/.test(origin)` hoặc tốt nhất dùng tập cố định `Set`.',
    },
  ],
  deliverable: {
    title: 'Thiết kế cấu hình CORS an toàn cho API hỗ trợ Web chính, trang Admin và Mobile App',
    brief: `API \`https://api.tiki-demo.vn\` phục vụ 3 client:
1) \`https://tiki-demo.vn\` (cần gửi Cookie đăng nhập)
2) \`https://admin.tiki-demo.vn\` (gửi \`Authorization: Bearer\` và dùng \`PUT/DELETE\`, cần đọc header \`X-Total-Count\`)
3) Ứng dụng di động iOS/Android gọi thẳng HTTPS.
Hãy liệt kê đầy đủ các response header Backend cần trả về cho cả request thường và Preflight \`OPTIONS\`, đồng thời giải thích Mobile App có bị ảnh hưởng bởi CORS không.`,
    rubric: [
      '35% Khai báo whitelist chặt gồm đúng 2 origin web + `Vary: Origin`, không dùng `*` khi có credentials',
      '35% Có đủ `Allow-Methods`, `Allow-Headers`, `Allow-Credentials`, `Expose-Headers: X-Total-Count` và `Max-Age`',
      '30% Giải thích chính xác rằng ứng dụng Mobile native (không dùng WebView) không chịu sự ràng buộc của CORS vì không phải trình duyệt',
    ],
    sampleSolution: `- **Whitelist:** \`['https://tiki-demo.vn', 'https://admin.tiki-demo.vn']\`
- **Response Headers khi \`origin\` nằm trong whitelist:**
  - \`Access-Control-Allow-Origin: <origin khớp chính xác>\`
  - \`Access-Control-Allow-Credentials: true\`
  - \`Access-Control-Expose-Headers: X-Total-Count\`
  - \`Vary: Origin\`
- **Bổ sung cho Preflight \`OPTIONS\` (trả \`204 No Content\`):**
  - \`Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE\`
  - \`Access-Control-Allow-Headers: Content-Type, Authorization\`
  - \`Access-Control-Max-Age: 7200\`
- **Mobile App (iOS/Android native):** Không gửi header \`Origin\` và không thực thi SOP/CORS như trình duyệt web, nên vẫn gọi API bình thường — tuy nhiên vẫn phải bảo vệ bằng Token/TLS bình thường.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Một lập trình viên bảo rằng "Tôi đặt `ACAO: https://shop.vn` nên API của tôi an toàn tuyệt đối, không ai ngoài `shop.vn` gọi được nữa". Bạn phản biện thế nào?',
      expectedPoints: 'Hoàn toàn sai về mặt mô hình đe dọa! CORS **KHÔNG phải cơ chế xác thực hay tường lửa API**. Bất kỳ kẻ tấn công nào dùng `curl`, Python, hay server riêng đều gọi thẳng API mà bỏ qua CORS 100%, thậm chí giả mạo luôn header `Origin: https://shop.vn`. Bảo mật API bắt buộc phải dựa vào Authentication (Session/JWT), Authorization và Rate Limiting phía Backend.',
    },
    {
      role: 'Tech Lead',
      question: 'Nếu một API đang xử lý Preflight `OPTIONS` và yêu cầu xác thực JWT middleware chạy TRƯỚC middleware CORS thì chuyện gì sẽ xảy ra?',
      expectedPoints: 'Mọi request từ trình duyệt sẽ chết sạch với lỗi CORS! Bởi vì theo đặc tả, trình duyệt **KHÔNG BAO GIỜ** gửi kèm header `Authorization` hay Cookie trong gói `OPTIONS` Preflight. Nếu Auth Middleware chạy trước và trả `401 Unauthorized` không có header CORS, Preflight thất bại ngay lập tức. Middleware CORS phải luôn đặt **trước** Auth Middleware!',
    },
  ],
};
