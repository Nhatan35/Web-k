import type { Lesson } from '../../types';

export const m3_03_cors: Lesson = {
  slug: 'm3-03-cors',
  module: 3,
  order: 3,
  code: '3.3',
  title: 'Same-Origin Policy & CORS',
  subtitle: 'Hiểu bản chất Origin (scheme + host + port), lý do trình duyệt chặn đọc response, Preflight OPTIONS và quy tắc sống còn với Credentials.',
  minutes: 22,
  level: 'intermediate',
  simulator: 'cors-playground',
  practicalGoal: {
    goal: 'Đọc phát hiểu ngay mọi dòng lỗi đỏ "blocked by CORS policy" trong Chrome DevTools, tự tay cấu hình đúng CORS Whitelist phía Backend/Reverse Proxy mà không mở lỗ hổng bảo mật hay làm hỏng Cache CDN.',
    applications: [
      {
        situation: 'Gọi API từ `http://localhost:5173` (Frontend) sang `http://localhost:8080` (Backend) hoặc `https://shop.vn` sang `https://api.shop.vn` bị Chrome chặn đỏ rực dù Postman vẫn 200 OK',
        howYouUseIt: 'Kiểm tra tab Network xem chết ở Preflight `OPTIONS` hay ở response thật, sau đó bổ sung đúng whitelist `Access-Control-Allow-Origin`, `Allow-Methods`, `Allow-Headers` (hoặc cấu hình Vite/Nginx Proxy để đưa về cùng Origin).',
      },
      {
        situation: 'Frontend gửi kèm Cookie đăng nhập (`credentials: "include"`) nhưng trình duyệt từ chối `Access-Control-Allow-Origin: *`',
        howYouUseIt: 'Bỏ dấu `*`, đối chiếu `req.headers.origin` với danh sách `ALLOWED_ORIGINS` cố định, trả đúng 1 Origin khớp kèm `Access-Control-Allow-Credentials: true` và `Vary: Origin`.',
      },
      {
        situation: 'Mỗi thao tác `POST`/`DELETE` JSON trên mạng 4G di động đều bị chậm gấp đôi do phát sinh thêm chuyến thăm dò `OPTIONS`',
        howYouUseIt: 'Thêm `Access-Control-Max-Age: 7200` để trình duyệt lưu cache Preflight, hoặc định tuyến Frontend và API qua chung 1 Reverse Proxy (`shop.vn/api/*`) để bỏ hoàn toàn Preflight.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'Security Engineer', 'DevOps / SRE'],
  },
  outcomes: [
    'Xác định chính xác 2 URL có cùng Origin hay không dựa trên bộ 3 bắt buộc: Scheme + Host + Port',
    'Giải thích tường tận vì sao Same-Origin Policy (SOP) do trình duyệt thực thi để bảo vệ người dùng khỏi web độc hại đọc trộm dữ liệu',
    'Phân biệt Simple Request và Preflight Request (`OPTIONS`) cùng vai trò của trọn bộ header `Access-Control-*` và `Vary: Origin`',
    'Nhận diện và né sạch 3 lỗi chết người trong thực tế: `ACAO: *` + Credentials, phản chiếu mù quáng `req.headers.origin`, và đặt Auth Middleware trước CORS',
  ],
  nodes: [
    { id: 'frontend', kind: 'browser', label: 'Trình duyệt', sublabel: 'https://shop.vn', x: 150, y: 165 },
    { id: 'evil', kind: 'attacker', label: 'Web lừa đảo', sublabel: 'https://evil.com', x: 150, y: 345 },
    { id: 'cdn', kind: 'cdn', label: 'CDN / Proxy', sublabel: 'Nginx / Cloudflare', x: 530, y: 115 },
    { id: 'api', kind: 'server', label: 'API Server', sublabel: 'https://api.shop.vn', x: 530, y: 285 },
    { id: 'bank', kind: 'db', label: 'Dữ liệu nhạy cảm', sublabel: 'Đơn hàng / Số dư', x: 840, y: 285 },
  ],
  edges: [
    { from: 'frontend', to: 'api', label: 'Cross-Origin (hợp lệ)' },
    { from: 'frontend', to: 'cdn', label: 'Same-Origin / Cache', dashed: true },
    { from: 'cdn', to: 'api', label: 'Proxy / Vary: Origin', dashed: true },
    { from: 'evil', to: 'api', label: 'Cross-Origin (trái phép)', dashed: true },
    { from: 'api', to: 'bank', label: 'Truy vấn nội bộ' },
  ],
  steps: [
    {
      title: 'Vấn đề: Nếu KHÔNG có rào chắn, web lạ có thể đọc sạch số dư ngân hàng của bạn!',
      shortTitle: 'Lý do có SOP',
      phase: 'problem',
      body: 'Giả sử bạn đang đăng nhập `bank.vn` ở tab 1 (trình duyệt đang giữ Cookie đăng nhập). Sang tab 2 bạn vô tình bấm vào trang khuyến mãi giả `evil.com`. Nếu trình duyệt không có luật bảo vệ, mã JS của `evil.com` chỉ cần gọi ngầm `fetch("https://bank.vn/api/balance")` là đọc sạch số dư và lịch sử giao dịch của bạn!',
      callouts: [
        {
          kind: 'key',
          title: 'Same-Origin Policy (SOP) là lá chắn mặc định của trình duyệt',
          text: 'Chính **trình duyệt** (Chrome, Safari, Firefox) đứng ra chặn JS của `evil.com` đọc dữ liệu từ Origin khác — chứ không phải mạng Wi-Fi hay server chặn!',
        },
      ],
      visibleNodes: ['evil', 'api', 'bank'],
      highlight: ['evil', 'api'],
      packets: [
        { from: 'evil', to: 'api', type: 'request', label: 'fetch(/balance) gửi kèm Cookie' },
        { from: 'api', to: 'evil', type: 'error', label: 'Trình duyệt CHẶN JS đọc response!' },
      ],
      metrics: { 'Bên cưỡng chế': 'Trình duyệt của người dùng', 'Mục tiêu SOP': 'Ngăn web lạ đọc trộm dữ liệu' },
    },
    {
      title: 'Thế nào là Cùng Origin? Phải khớp cả 3: `Scheme + Host + Port`',
      shortTitle: 'Bộ 3 Origin',
      phase: 'setup',
      body: 'Trình duyệt xác định **Origin** bằng đúng 3 thành phần: giao thức (`http` vs `https`), tên miền (`shop.vn` vs `api.shop.vn`) và cổng (`3000` vs `8080`). Chỉ cần lệch **1 trong 3** yếu tố là khác Origin và SOP lập tức bật đèn đỏ! Riêng đường dẫn `/home` vs `/cart` thì vẫn Cùng Origin.',
      visibleNodes: ['frontend', 'api'],
      highlight: ['frontend', 'api'],
      packets: [
        { from: 'frontend', to: 'api', type: 'request', label: 'Origin: https://shop.vn → https://api.shop.vn' },
      ],
      metrics: { 'Scheme': 'https ≠ http', 'Host': 'shop.vn ≠ api.shop.vn', 'Port': '5173 ≠ 8080' },
    },
    {
      title: 'Giải pháp `CORS`: Backend chủ động cấp "giấy phép" cho Frontend tin cậy',
      shortTitle: 'Simple CORS',
      phase: 'solution',
      body: 'Nhưng `shop.vn` và `api.shop.vn` là người một nhà! Chuẩn **CORS (Cross-Origin Resource Sharing)** ra đời để API nói với trình duyệt: *"Tôi tin tưởng `https://shop.vn`, hãy mở khóa cho JS của nó đọc response!"*. Với **Simple Request** (như `GET` không header lạ), trình duyệt chỉ gửi 1 chuyến kèm header `Origin`, nếu API đáp `Access-Control-Allow-Origin: https://shop.vn` là xong!',
      visibleNodes: ['frontend', 'api', 'bank'],
      highlight: ['api'],
      packets: [
        { from: 'frontend', to: 'api', type: 'request', label: 'GET /products (Origin: https://shop.vn)' },
        { from: 'api', to: 'bank', type: 'request', label: 'Lấy sản phẩm' },
        { from: 'api', to: 'frontend', type: 'response', label: '200 OK + ACAO: https://shop.vn → Cho đọc!' },
      ],
      metrics: { 'Loại': 'Simple Request (1 vòng mạng)', 'Header khóa': 'Access-Control-Allow-Origin' },
    },
    {
      title: 'Request "nhạy cảm" (`DELETE`, `PUT`, JSON, `Authorization`) phải hỏi trước bằng `OPTIONS`!',
      shortTitle: 'Preflight',
      phase: 'setup',
      body: 'Khi Frontend gửi `DELETE /orders/5`, hoặc gắn `Content-Type: application/json`, hoặc gửi `Authorization: Bearer ...`, trình duyệt **CHƯA dám gửi request thật ngay** (sợ lỡ server cũ chưa biết CORS bị xóa mất dữ liệu!). Nó tự động bắn trước 1 gói thăm dò **`OPTIONS` (Preflight)** hỏi xem API có đồng ý method và header đó không.',
      callouts: [
        {
          kind: 'myth',
          title: 'Preflight OPTIONS KHÔNG bao giờ mang theo Cookie hay Token!',
          text: 'Nếu bạn đặt Middleware xác thực JWT chạy **trước** Middleware CORS, gói `OPTIONS` sẽ bị trả `401 Unauthorized` và làm chết sạch mọi API từ trình duyệt!',
        },
      ],
      visibleNodes: ['frontend', 'api'],
      highlight: ['frontend', 'api'],
      packets: [
        { from: 'frontend', to: 'api', type: 'syn', label: '1. OPTIONS /orders/5 (Hỏi phép DELETE + Auth)' },
        { from: 'api', to: 'frontend', type: 'response', label: '2. 204 Allowed: DELETE, Authorization' },
      ],
      metrics: { 'Method thăm dò': 'OPTIONS (Preflight)', 'Mã chuẩn': '204 No Content' },
    },
    {
      title: 'Preflight vượt qua → Request thật mới được phép bay đi và đọc kết quả!',
      shortTitle: 'Gửi thật',
      phase: 'solution',
      body: 'Nhận được cái gật đầu `204` cùng đủ `Access-Control-Allow-Methods` và `Access-Control-Allow-Headers`, trình duyệt mới bắn request `DELETE /orders/5` kèm Token thật. Để khỏi phải hỏi `OPTIONS` lặp lại ở các cú bấm sau, API trả thêm `Access-Control-Max-Age: 7200` để trình duyệt lưu cache giấy phép trong 2 giờ!',
      visibleNodes: ['frontend', 'api', 'bank'],
      highlight: ['api', 'bank'],
      packets: [
        { from: 'frontend', to: 'api', type: 'request', label: '3. DELETE /orders/5 + Bearer Token' },
        { from: 'api', to: 'bank', type: 'event', label: 'Xóa đơn hàng #5' },
        { from: 'api', to: 'frontend', type: 'response', label: '4. 200 OK (ACAO: https://shop.vn)' },
      ],
      metrics: { 'Cache Preflight': 'Access-Control-Max-Age: 7200', 'Kết quả': '200 OK — JS đọc được' },
    },
    {
      title: 'Cấm kỵ #1: Tuyệt đối KHÔNG dùng `ACAO: *` khi gửi kèm Cookie/Credentials!',
      shortTitle: 'Cấm * + Cookie',
      phase: 'problem',
      body: 'Khi Frontend bật `credentials: "include"` để gửi Cookie đăng nhập sang `api.shop.vn`, chuẩn trình duyệt **CẤM TUYỆT ĐỐI** Backend trả `Access-Control-Allow-Origin: *`. Backend bắt buộc kiểm tra đối chiếu với danh sách cứng **Whitelist**, trả đúng 1 Origin cụ thể (`https://shop.vn`) cùng `Access-Control-Allow-Credentials: true`.',
      callouts: [
        {
          kind: 'key',
          title: 'Tránh lỗ hổng "Phản chiếu mù quáng" Origin',
          text: 'TUYỆT ĐỐI không lấy thẳng `req.headers.origin` gắn ngược vào `ACAO` mà không kiểm tra Whitelist — nếu làm vậy thì cả `https://evil.com` cũng được cấp phép đọc trộm dữ liệu có Cookie!',
        },
      ],
      visibleNodes: ['frontend', 'evil', 'api'],
      highlight: ['api', 'evil'],
      packets: [
        { from: 'frontend', to: 'api', type: 'request', label: 'credentials: include (Origin: shop.vn)' },
        { from: 'api', to: 'frontend', type: 'response', label: 'ACAO: https://shop.vn + ACAC: true' },
        { from: 'evil', to: 'api', type: 'error', label: 'evil.com ngoài Whitelist → Chặn!' },
      ],
      metrics: { 'ACAO: * + ACAC: true': 'Bị trình duyệt chặn cứng!', 'Cách đúng': 'Whitelist 1 Origin cụ thể' },
    },
    {
      title: 'Cái bẫy ẩn giấu trên CDN: Quên `Vary: Origin` gây lỗi CORS chập chờn!',
      shortTitle: 'Vary: Origin',
      phase: 'problem',
      body: 'API của bạn phục vụ cả `https://shop.vn` và `https://m.shop.vn` phía sau Cloudflare CDN. Nếu Backend trả `ACAO` thay đổi theo Origin nhưng quên gắn **`Vary: Origin`**, CDN sẽ lưu bản cache đầu tiên mang `ACAO: https://shop.vn` rồi trả nhầm cho khách vào từ `m.shop.vn` — gây lỗi CORS lúc được lúc không cực kỳ khó tìm!',
      visibleNodes: ['frontend', 'cdn', 'api'],
      highlight: ['cdn', 'api'],
      packets: [
        { from: 'frontend', to: 'cdn', type: 'request', label: 'GET /catalog (Origin: m.shop.vn)' },
        { from: 'cdn', to: 'api', type: 'request', label: 'Tách key cache theo Vary: Origin' },
        { from: 'cdn', to: 'frontend', type: 'response', label: '200 OK + ACAO: https://m.shop.vn' },
      ],
      metrics: { 'Khi ACAO động': 'Bắt buộc trả Vary: Origin', 'Phòng tránh': 'Hỏng Cache trên CDN' },
    },
    {
      title: 'Mẹo kiến trúc Senior: Đưa Frontend & API về Cùng Origin qua Reverse Proxy!',
      shortTitle: 'Same-Origin',
      phase: 'solution',
      body: 'Trên mạng 4G độ trễ cao (80–120 ms), mỗi chuyến Preflight `OPTIONS` làm thao tác chậm thêm một nhịp. Nhiều hệ thống lớn dùng Nginx/Cloudflare định tuyến `https://shop.vn/api/*` trỏ về cụm Backend — nhờ **Cùng Origin**, trình duyệt bỏ hoàn toàn CORS lẫn Preflight `OPTIONS`!',
      callouts: [
        {
          kind: 'good',
          title: 'Lợi ích kép của Same-Origin Proxy',
          text: 'Vừa tiết kiệm 1 vòng mạng Preflight trên 4G, vừa dễ đặt Cookie `SameSite=Lax` an toàn chống CSRF mà không phải đau đầu về Third-Party Cookie bị chặn trên Safari!',
        },
      ],
      visibleNodes: ['frontend', 'cdn', 'api', 'bank'],
      highlight: ['cdn'],
      packets: [
        { from: 'frontend', to: 'cdn', type: 'request', label: 'DELETE https://shop.vn/api/orders/5 (Cùng Origin!)' },
        { from: 'cdn', to: 'api', type: 'request', label: 'Proxy nội bộ → API Server' },
        { from: 'cdn', to: 'frontend', type: 'response', label: '200 OK (0 Preflight, siêu nhanh!)' },
      ],
      metrics: { 'Số chuyến OPTIONS': '0 chuyến!', 'Độ trễ 4G': 'Giảm ~80–120 ms' },
    },
    {
      title: 'Tóm tắt: CORS bảo vệ người dùng trên trình duyệt — không thay thế Auth/CSRF!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Ghi nhớ 4 điểm cốt lõi: (1) Origin = Scheme + Host + Port; (2) CORS do trình duyệt thực thi (Postman/`curl` không dính CORS); (3) luôn kiểm tra Whitelist chặt + `Vary: Origin` + `Expose-Headers` nếu cần đọc custom header; và (4) CORS KHÔNG phải tường lửa API hay thuốc chống CSRF!',
      visibleNodes: ['frontend', 'evil', 'cdn', 'api', 'bank'],
      highlight: ['api'],
      packets: [
        { from: 'frontend', to: 'api', type: 'response', label: 'Whitelist + Vary: Origin + Max-Age' },
        { from: 'evil', to: 'api', type: 'error', label: 'Chặn JS đọc dữ liệu trái phép' },
      ],
      metrics: { 'Thực hành ngay': 'CORS Playground ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Gặp dòng chữ đỏ *"has been blocked by CORS policy"* trong Console là nỗi ám ảnh quen thuộc của mọi lập trình viên web. Hiểu từ gốc lý do tồn tại của **Same-Origin Policy (SOP)** và cơ chế mở khóa có kiểm soát **CORS (Cross-Origin Resource Sharing)** giúp bạn xử lý lỗi CORS trong 30 giây mà không bao giờ vô tình mở toang cửa cho kẻ tấn công.',
    beginnerAnalogy: {
      headline: 'SOP & CORS giống như bác bảo vệ tòa nhà kiểm tra giấy ủy quyền trước khi cho mang hồ sơ ra ngoài!',
      story:
        '- **Same-Origin Policy (SOP)** là luật mặc định của bác bảo vệ (Trình duyệt): *"Nhân viên công ty A (`shop.vn`) chỉ được đọc hồ sơ trong tòa nhà công ty A. Nhân viên công ty lạ (`evil.com`) tuyệt đối không được đọc hồ sơ của công ty A!"*\n- Nhưng công ty A mở thêm tòa nhà kho dữ liệu ngay sát bên (`api.shop.vn`). Bác bảo vệ thấy khác địa chỉ nên theo luật vẫn chặn lại không cho trao hồ sơ.\n- **CORS** chính là **Danh sách khách mời (Whitelist)** do giám đốc tòa nhà `api.shop.vn` ký đóng dấu: *"Tôi xác nhận cho phép người đến từ `https://shop.vn` được đọc tập hồ sơ này (`Access-Control-Allow-Origin: https://shop.vn`)."*\n- **Preflight `OPTIONS`** là cuộc gọi điện hỏi lễ tân trước khi đánh xe tải lớn (`DELETE`/`PUT`/gửi JSON kèm thẻ `Authorization`) vào cổng: *"Alô, xe có thẻ nhân viên này có được vào kho xóa hàng không?"* — lễ tân gật đầu `204` thì xe tải mới được chạy vào!\n- **`Credentials` + cấm `*`**: Nếu hồ sơ là bảng lương riêng của nhân viên (có gửi kèm Cookie), bác bảo vệ cấm tiệt tờ giấy ghi *"Ai trên thế giới (`*`) cũng đọc được"* — giám đốc bắt buộc phải ghi rõ họ tên đích danh `https://shop.vn`!',
      mapping: [
        { realLife: 'Bác bảo vệ cấm người công ty lạ đọc hồ sơ', techConcept: 'Same-Origin Policy (SOP)', meaning: 'Cơ chế bảo mật mặc định của trình duyệt chặn JavaScript đọc dữ liệu từ Origin khác.' },
        { realLife: 'Giấy ủy quyền ghi rõ tên đối tác tin cậy', techConcept: '`Access-Control-Allow-Origin`', meaning: 'Response header do API trả về để chỉ định Origin nào được phép đọc dữ liệu.' },
        { realLife: 'Gọi điện lễ tân hỏi trước khi đánh xe tải vào kho', techConcept: 'Preflight Request (`OPTIONS`)', meaning: 'Yêu cầu thăm dò tự động của trình duyệt trước các request không đơn giản.' },
        { realLife: 'Thẻ ra vào nhân viên đính kèm hồ sơ mật', techConcept: '`credentials: "include"` + `ACAC: true`', meaning: 'Cho phép gửi/nhận Cookie xuyên Origin (tuyệt đối cấm kết hợp với dấu `*`).' },
        { realLife: 'Lưu lịch sử lễ tân đã đồng ý trong 2 tiếng', techConcept: '`Access-Control-Max-Age`', meaning: 'Cho phép trình duyệt cache kết quả Preflight để khỏi phải gọi `OPTIONS` liên tục.' },
      ],
    },
    sections: [
      {
        heading: '1. Kiểm tra nhanh: Cặp URL nào Cùng Origin, cặp nào Khác Origin?',
        paragraphs: [
          'Theo RFC 6454, **Origin** của một URL được định nghĩa chặt chẽ bởi đúng 3 thành phần: **`Scheme` (giao thức) + `Host` (tên miền đầy đủ) + `Port` (cổng)**. Nếu thiếu port thì lấy port mặc định (`80` cho `http`, `443` cho `https`). So sánh các URL dưới đây với trang gốc **`https://shop.vn/products`**:',
        ],
        table: {
          headers: ['URL đích', 'Kết quả', 'Lý do kỹ thuật'],
          rows: [
            ['`https://shop.vn/cart?id=1`', '**Cùng Origin**', 'Trùng cả 3 (`https`, `shop.vn`, `443`) — đường dẫn & query không đổi Origin'],
            ['`http://shop.vn/products`', '**Khác Origin**', 'Khác Scheme (`http` ≠ `https`) và khác Port mặc định (`80` ≠ `443`)'],
            ['`https://api.shop.vn/products`', '**Khác Origin**', 'Khác Host (subdomain `api.` là một host hoàn toàn khác)'],
            ['`https://shop.vn:8443/products`', '**Khác Origin**', 'Khác Port (`8443` ≠ `443`)'],
            ['`http://localhost:5173` vs `http://localhost:8080`', '**Khác Origin**', 'Khác Port (`5173` ≠ `8080`) — lý do hay gặp lỗi CORS nhất khi dev local!'],
          ],
        },
      },
      {
        heading: '2. Phân biệt Simple Request và Preflight Request (`OPTIONS`)',
        paragraphs: [
          'Tại sao có lúc `fetch` chỉ gửi 1 request duy nhất nhưng có lúc lại thấy xuất hiện thêm 1 request `OPTIONS` ngay phía trước? Trình duyệt phân chia mọi Cross-Origin request thành 2 loại dựa trên mức độ rủi ro:',
        ],
        bullets: [
          '**Simple Request (KHÔNG cần Preflight)** phải thỏa mãn **ĐỒNG THỜI** tất cả điều kiện: Method chỉ là `GET`, `HEAD`, hoặc `POST`; KHÔNG chứa custom header (như `Authorization`, `X-Api-Key`); và nếu có `Content-Type` thì chỉ thuộc 1 trong 3 giá trị cổ điển của thẻ `<form>` HTML là `application/x-www-form-urlencoded`, `multipart/form-data`, hoặc `text/plain`.',
          '**Preflighted Request (BẮT BUỘC gửi `OPTIONS` trước)** kích hoạt ngay khi vi phạm bất kỳ điều kiện nào trên: dùng `PUT`, `PATCH`, `DELETE`; hoặc gửi `Content-Type: application/json`; hoặc đính kèm `Authorization: Bearer ...` hay bất kỳ header `X-*` nào.',
          '**Tại sao thiết kế như vậy?** Vì trước khi CORS ra đời (thập niên 1990), thẻ `<form>` HTML vốn đã gửi được `GET`/`POST` với 3 kiểu `Content-Type` trên tới bất kỳ server nào. Nhưng `DELETE` hay `application/json` thì form HTML không gửi được, nên nhiều server cũ mặc nhiên tin rằng nếu nhận được `DELETE` thì chắc chắn đến từ cùng Origin. Preflight `OPTIONS` bảo vệ những server đó khỏi bị tác động ngoài ý muốn!',
        ],
      },
      {
        heading: '3. Bộ 6 Response Header CORS quan trọng nhất phía Backend',
        paragraphs: [
          'Dù trình duyệt là nơi hiện thông báo lỗi CORS, **nơi sửa lỗi đúng luôn nằm ở phía Backend** (trả đúng header CORS) hoặc ở **Reverse Proxy** (đưa về cùng Origin). Dưới đây là 6 header Backend cần làm chủ:',
        ],
        table: {
          headers: ['Response Header từ API', 'Ý nghĩa', 'Giá trị chuẩn thực tế'],
          rows: [
            ['`Access-Control-Allow-Origin`', 'Chỉ định Origin nào được phép đọc dữ liệu', '`https://shop.vn` (hoặc `*` chỉ cho API công khai không Cookie)'],
            ['`Access-Control-Allow-Methods`', 'Các HTTP method được phép trong request thật (trả ở `OPTIONS`)', '`GET, POST, PUT, PATCH, DELETE`'],
            ['`Access-Control-Allow-Headers`', 'Các header tùy chỉnh Frontend được phép gửi (trả ở `OPTIONS`)', '`Content-Type, Authorization, X-Request-Id`'],
            ['`Access-Control-Allow-Credentials`', 'Cho phép gửi Cookie / TLS client cert cross-origin', '`true` (bắt buộc `ACAO` là 1 Origin cụ thể, CẤM `*`)'],
            ['`Access-Control-Expose-Headers`', 'Cho phép JS đọc custom response header qua `res.headers.get()`', '`X-Total-Count, X-Request-Id`'],
            ['`Access-Control-Max-Age`', 'Thời gian (giây) trình duyệt cache kết quả Preflight `OPTIONS`', '`7200` (Chrome giới hạn tối đa 2 giờ; Firefox tối đa 24 giờ)'],
          ],
        },
      },
      {
        heading: '4. Cấu hình CORS Whitelist chuẩn Production (Node.js / Express)',
        paragraphs: [
          'Đoạn middleware dưới đây minh họa cách triển khai CORS đạt chuẩn bảo mật cao: dùng `Set` kiểm tra khớp chính xác tuyệt đối, đặt trước Auth Middleware, trả `204 No Content` cho `OPTIONS`, và không bao giờ quên **`Vary: Origin`**:',
        ],
        code: {
          language: 'typescript',
          caption: 'Middleware CORS Whitelist an toàn trong Node.js / Express (đặt TRƯỚC Auth Middleware)',
          content: `const ALLOWED_ORIGINS = new Set([
  'https://shop.vn',
  'https://admin.shop.vn',
]);

app.use((req, res, next) => {
  const origin = req.headers.origin;

  // 1. Chỉ cấp phép khi Origin khớp chính xác trong Whitelist cố định
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Expose-Headers', 'X-Total-Count, X-Request-Id');
    // 2. BẮT BUỘC gắn Vary: Origin để CDN/Browser không trả nhầm cache giữa 2 Origin!
    res.setHeader('Vary', 'Origin');
  }

  // 3. Xử lý ngay Preflight OPTIONS trước khi chạy tới Auth Middleware
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Idempotency-Key');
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
        scenario: 'Lập trình viên thấy `ACAO: *` không chạy được với `Allow-Credentials: true`, bèn lấy thẳng `req.headers.origin` do client gửi lên rồi dán ngược lại vào `Access-Control-Allow-Origin` mà không đối chiếu Whitelist.',
        impact: 'Đây là lỗ hổng bảo mật **nghiêm trọng tương đương tắt sạch Same-Origin Policy**! Mọi website lừa đảo (`https://evil.com`) đều được phản chiếu thành hợp lệ và đọc sạch dữ liệu có Cookie phiên của nạn nhân!',
        mitigation: 'Luôn kiểm tra `ALLOWED_ORIGINS.has(origin)` trên danh sách cố định. Tuyệt đối tránh các phép so sánh cẩu thả như `origin.includes("shop.vn")` hay `origin.endsWith("shop.vn")` (vì kẻ tấn công mua tên miền `shop.vn.evil.com` hoặc `evilshop.vn` sẽ vượt qua ngay!).',
      },
      {
        title: 'Thiếu header `Vary: Origin` gây lỗi CORS ngẫu nhiên phía sau CDN',
        scenario: 'API phục vụ cả `https://shop.vn` và `https://m.shop.vn`, trả về `ACAO` động theo từng Origin nhưng quên gắn `Vary: Origin`.',
        impact: 'CDN lưu bản cache đầu tiên kèm `ACAO: https://shop.vn`. Khi khách vào từ `https://m.shop.vn`, CDN trả thẳng bản cache cũ có `ACAO: https://shop.vn` → Chrome báo lỗi CORS chập chờn cực khó tái hiện trên máy dev!',
        mitigation: 'Bất cứ khi nào `Access-Control-Allow-Origin` không phải hằng số `*` mà thay đổi theo `Origin`, BẮT BUỘC phải trả kèm `Vary: Origin`.',
      },
      {
        title: 'Lỗi `Origin: null` từ `iframe sandbox` hoặc file HTML mở trực tiếp (`file://`)',
        scenario: 'Lập trình viên thêm chuỗi `"null"` vào Whitelist CORS để tiện mở file `index.html` trực tiếp từ ổ đĩa kiểm thử.',
        impact: 'Một trang độc hại bất kỳ trên Internet có thể tạo `<iframe sandbox="allow-scripts">` để tự ép trình duyệt gửi `Origin: null` sang API của bạn và vượt qua vòng kiểm tra Whitelist!',
        mitigation: 'TUYỆT ĐỐI không bao giờ đưa `"null"` vào danh sách Whitelist CORS trên môi trường thật; khi dev local luôn chạy qua dev server (`http://localhost:5173`).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Tại sao gọi API bằng Postman / `curl.exe` thì 200 OK mà lên Chrome lại báo lỗi CORS?',
        junior: 'Nghĩ rằng Chrome đang bị lỗi vặt nên cài extension "Allow CORS" lên trình duyệt máy mình cho chạy được (nhưng khi giao cho khách hàng thì hỏng hoàn toàn!).',
        senior: 'Hiểu rõ SOP/CORS là cơ chế bảo vệ **chỉ trình duyệt thực thi**; Postman/`curl` không phải trình duyệt nên không kiểm tra CORS. Sửa đúng gốc bằng CORS Whitelist ở Backend hoặc đưa Frontend + API về chung 1 Origin qua Reverse Proxy.',
      },
      {
        topic: 'Hiểu nhầm "Tắt CORS là chống được tấn công CSRF"',
        junior: 'Tin rằng chỉ cần Backend không trả header `ACAO` thì web lạ không thể làm thay đổi dữ liệu trên server thông qua trình duyệt nạn nhân.',
        senior: 'Biết rõ với **Simple Request** (như thẻ `<form method="POST">` từ `evil.com`), trình duyệt **VẪN GỬI REQUEST KÈM COOKIE TỚI SERVER THỰC THI XONG** rồi mới chặn JS đọc kết quả! Muốn chống CSRF bắt buộc phải dùng `SameSite=Lax/Strict` Cookie và/hoặc CSRF Token.',
      },
      {
        topic: 'Không đọc được custom header `X-Total-Count` bằng `res.headers.get()` dù tab Network vẫn hiện',
        junior: 'Tưởng `fetch()` bị lỗi không nhận được header nên yêu cầu Backend nhét lại tổng số bản ghi vào trong JSON body.',
        senior: 'Nhận ra ngay trình duyệt mặc định chỉ phơi bày 6 header an toàn (CORS-safelisted) cho JS Cross-Origin; chỉ cần Backend thêm `Access-Control-Expose-Headers: X-Total-Count` là đọc được ngay.',
      },
    ],
    myths: [
      {
        myth: 'Thêm `mode: "no-cors"` vào hàm `fetch()` là sửa xong lỗi CORS ngay ở Frontend!',
        truth:
          'Hoàn toàn sai! `mode: "no-cors"` chỉ tắt dòng báo lỗi đỏ trong Console, đổi lại trình duyệt trả về một **Opaque Response** (`status: 0`, body rỗng không thể đọc) khiến JavaScript không lấy được bất kỳ byte dữ liệu nào.',
      },
      {
        myth: 'Bị trình duyệt báo đỏ CORS có nghĩa là request chưa hề chạm tới máy chủ Backend.',
        truth:
          'Chỉ đúng nếu bị chặn ngay ở pha **Preflight `OPTIONS`**. Với **Simple Request** (`GET`, `POST` form chuẩn), request **ĐÃ BAY TỚI SERVER VÀ CHẠY XONG** (thậm chí đã ghi vào Database); trình duyệt chỉ chặn bước giao response về cho JavaScript đọc.',
      },
      {
        myth: 'Cấu hình `Access-Control-Allow-Origin: https://shop.vn` sẽ bảo vệ API khỏi bị bot hay hacker từ bên ngoài gọi trực tiếp.',
        truth:
          'Sai hoàn toàn! CORS không phải tường lửa hay lớp xác thực API. Hacker dùng Python, `curl.exe` hay server riêng có thể gọi thẳng API và giả mạo bất kỳ header `Origin` nào. Bảo mật API phải dựa trên Authentication (JWT/Session), Authorization và Rate Limiting phía Backend.',
      },
    ],
    references: [
      { label: 'MDN — Cross-Origin Resource Sharing (CORS)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS' },
      { label: 'WHATWG Fetch Standard — CORS Protocol', url: 'https://fetch.spec.whatwg.org/#http-cors-protocol' },
      { label: 'PortSwigger Web Security — CORS Misconfigurations', url: 'https://portswigger.net/web-security/cors' },
      { label: 'OWASP — HTML5 Security Cheat Sheet (CORS)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#cross-origin-resource-sharing' },
    ],
  },
  realWorld: [
    {
      app: 'Kiến trúc Microservices / BFF tại các sàn TMĐT Việt Nam',
      tag: 'Giảm Preflight bằng Same-Origin Proxy',
      title: 'Tại sao gọi API qua `shop.vn/api/...` nhanh hơn `api.shop.vn/...` trên mạng 4G?',
      story:
        'Trên mạng 4G di động có độ trễ khứ hồi (RTT) khoảng 80–100 ms, mỗi thao tác `POST` JSON hoặc `DELETE` giỏ hàng xuyên Origin tới `api.shop.vn` đều tốn thêm 1 chuyến Preflight `OPTIONS` (+80–100 ms thừa). Nhiều đội ngũ lớn cấu hình Nginx/Cloudflare định tuyến `https://shop.vn/api/*` trực tiếp về cụm Backend — nhờ **Cùng Origin**, trình duyệt bỏ qua 100% Preflight `OPTIONS`, tiết kiệm ngay 1 vòng mạng cho mọi thao tác và loại bỏ luôn rắc rối Cookie bên thứ ba trên Safari!',
      takeaway: 'Đưa Frontend và API về cùng Origin qua Reverse Proxy (BFF) vừa đơn giản hóa cấu hình CORS vừa giảm độ trễ rõ rệt cho người dùng di động.',
    },
    {
      app: 'Sự cố cấu hình CORS thực tế trên các sàn tài chính / Bug Bounty',
      tag: 'Lỗ hổng phản chiếu Origin',
      title: 'Cái giá hàng chục nghìn USD của 1 dòng code phản chiếu `req.headers.origin`',
      story:
        'Trong nhiều báo cáo bảo mật thực tế (HackerOne / PortSwigger), không ít sàn giao dịch và ứng dụng ngân hàng bị tìm thấy lỗ hổng mức Nghiêm trọng (Critical) vì lập trình viên cấu hình `Access-Control-Allow-Credentials: true` kèm kiểm tra lỏng lẻo bằng `origin.includes("tenmien.com")` hoặc phản chiếu trực tiếp `req.headers.origin`. Kẻ tấn công chỉ cần dụ nạn nhân mở một trang web chứa 5 dòng `fetch(..., { credentials: "include" })` là đánh cắp trọn vẹn khóa API và thông tin tài khoản.',
      takeaway: 'Không bao giờ dùng regex cẩu thả hay phản chiếu mù quáng header `Origin` khi bật `Access-Control-Allow-Credentials: true`.',
    },
    {
      app: 'GitHub REST API & CDN Font công khai',
      tag: 'API công khai & Expose-Headers',
      title: 'Cho phép mọi website đọc API công khai và đọc luôn giới hạn Rate Limit',
      story:
        'Các endpoint công khai của GitHub API (như lấy thông tin kho mã nguồn mở) không cần gửi Cookie nên trả thẳng `Access-Control-Allow-Origin: *` để mọi công cụ web đều gọi được dễ dàng. Đặc biệt, GitHub khai báo thêm `Access-Control-Expose-Headers: ETag, Link, X-RateLimit-Remaining` để ứng dụng Frontend có thể đọc trực tiếp số lượt gọi còn lại và thông tin phân trang từ response header mà không cần nhét trùng vào body JSON.',
      takeaway: 'Chỉ dùng `ACAO: *` cho dữ liệu công khai không cần Cookie, và luôn nhớ `Access-Control-Expose-Headers` khi Frontend cần đọc custom header.',
    },
  ],
  lab: {
    folderPath: 'labs/m3-03-cors-lab',
    summary: 'Tương tác với bộ mô phỏng **CORS Playground** ở Tab ④ để kiểm thử các tổ hợp Origin, Method, Header và Credentials, sau đó dùng **Windows PowerShell (`curl.exe`)** và **Chrome DevTools** giả lập gói Preflight `OPTIONS` thật.',
    tools: ['CORS Playground', 'Windows PowerShell (curl.exe)', 'Chrome DevTools (Network & Console)'],
    steps: [
      {
        title: 'Thử nghiệm Simple Request vs Preflight trong CORS Playground',
        instruction: 'Trong bộ mô phỏng **CORS Playground** ở tab này, chọn method `GET` không có custom header → quan sát thấy chỉ có đúng 1 request bay đi. Sau đó đổi sang `POST` kèm `Content-Type: application/json` hoặc thêm header `Authorization` → quan sát chuyến `OPTIONS` tự động xuất hiện phía trước.',
        expectedOutput: 'Simple Request chạy 1 chuyến; ngay khi thêm application/json hoặc Authorization, mô phỏng hiển thị rõ 2 chuyến: OPTIONS Preflight rồi mới tới request thật.',
      },
      {
        title: 'Kiểm chứng quy tắc cấm kỵ `Credentials: include` + `ACAO: *` trong CORS Playground',
        instruction: 'Bật tùy chọn gửi **Credentials (Cookie)** trong CORS Playground đồng thời đặt `Access-Control-Allow-Origin: *`. Quan sát lý do trình duyệt chặn cứng, sau đó đổi `*` sang đúng Origin cụ thể khớp với Frontend.',
        expectedOutput: 'Tổ hợp Credentials + * bị báo đỏ từ chối; ngay khi sửa thành Origin cụ thể (ví dụ https://shop.vn) + Access-Control-Allow-Credentials: true, mô phỏng chuyển xanh lá.',
      },
      {
        title: 'Giả lập gói Preflight `OPTIONS` thật bằng `curl.exe` trên Windows PowerShell',
        instruction: 'Mở Windows PowerShell và gửi trực tiếp một yêu cầu `OPTIONS` kèm `Origin`, `Access-Control-Request-Method` và `Access-Control-Request-Headers` tới API mẫu để quan sát đầy đủ bộ header CORS mà máy chủ trả về.',
        command: 'curl.exe -i -X OPTIONS https://api.github.com/repos/octocat/hello-world -H "Origin: https://example.com" -H "Access-Control-Request-Method: GET" -H "Access-Control-Request-Headers: Authorization"',
        expectedOutput: `HTTP/1.1 204 No Content
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, PATCH, PUT, DELETE
Access-Control-Allow-Headers: Authorization, Content-Type, If-Match, If-Modified-Since, If-None-Match
Access-Control-Expose-Headers: ETag, Link, X-RateLimit-Limit, X-RateLimit-Remaining
Access-Control-Max-Age: 86400`,
        tip: 'Chú ý dòng `Access-Control-Expose-Headers` của GitHub: nhờ nó mà JavaScript trên trình duyệt có thể đọc được số lượt gọi API còn lại (`X-RateLimit-Remaining`)!',
      },
      {
        title: 'Tự tay gây ra và đọc lỗi CORS thật trong Chrome DevTools Console',
        instruction: 'Mở bất kỳ trang web nào khác `example.com` → nhấn `F12` → tab **Console** → chạy lệnh `fetch` dưới đây để tận mắt thấy trình duyệt chặn đọc response từ một trang không bật CORS, đồng thời kiểm tra tab **Network** xem HTTP status thật sự là bao nhiêu.',
        command: `fetch('https://example.com')
  .then((res) => res.text())
  .then((txt) => console.log('Độ dài:', txt.length))
  .catch((err) => console.error('Trình duyệt chặn:', err.message));`,
        expectedOutput: 'Trình duyệt chặn: Failed to fetch (Console hiện dòng đỏ "Access to fetch at https://example.com from origin ... has been blocked by CORS policy", dù trong tab Network gói tin vẫn nhận 200 OK!)',
        tip: 'Đây là minh chứng sống động nhất: request ĐÃ bay tới `example.com` và nhận `200 OK`, nhưng chính trình duyệt chặn không giao body cho JavaScript đọc!',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng Cloudflare CDN phía trước một API có `Access-Control-Allow-Origin` thay đổi động theo từng domain, việc quên header `Vary: Origin` lại gây lỗi CORS lúc được lúc không?',
      'Vì sao một thẻ `<form method="POST" action="https://bank.vn/transfer">` đặt trên trang `evil.com` lại KHÔNG kích hoạt Preflight `OPTIONS`?',
      'Nếu dự án của bạn tách Frontend trên `https://shop.vn` và Backend trên `https://api.shop.vn`, bạn sẽ chọn bật CORS Whitelist hay dùng Reverse Proxy `https://shop.vn/api/*`? Liệt kê ưu và nhược điểm của từng cách.',
    ],
  },
  quiz: [
    {
      id: 'm3-03-q1',
      kind: 'single',
      prompt: 'Cặp URL nào dưới đây được trình duyệt coi là **CÙNG Origin**?',
      options: [
        '`http://shop.vn/products` và `https://shop.vn/products`',
        '`https://shop.vn/home` và `https://shop.vn/api/orders`',
        '`https://shop.vn/orders` và `https://api.shop.vn/orders`',
        '`http://localhost:3000/home` và `http://localhost:4000/home`',
      ],
      correctIndex: 1,
      explanation: 'Origin chỉ gồm **Scheme + Host + Port**. Đường dẫn (`/home` vs `/api/orders`) và query string không làm thay đổi Origin.',
    },
    {
      id: 'm3-03-q2',
      kind: 'single',
      prompt: 'Yêu cầu Cross-Origin nào sau đây SẼ kích hoạt **Preflight Request (`OPTIONS`)**?',
      options: [
        '`GET` tới API công khai chỉ gắn các header chuẩn `Accept` và `Accept-Language`',
        '`POST` với `Content-Type: application/x-www-form-urlencoded` và không có custom header',
        '`POST` với `Content-Type: application/json` và header `Authorization`',
        'Tải ảnh hiển thị trên trang qua thẻ `<img src="https://cdn.other.com/a.jpg">`',
      ],
      correctIndex: 2,
      explanation: '`Content-Type: application/json` và header `Authorization` đều nằm ngoài điều kiện của Simple Request nên trình duyệt bắt buộc gửi gói `OPTIONS` thăm dò trước.',
    },
    {
      id: 'm3-03-q3',
      kind: 'incident',
      context: 'Frontend (`https://app.vn`) gọi `fetch("https://api.app.vn/me", { credentials: "include" })`. Backend trả về `Access-Control-Allow-Origin: *` và `Access-Control-Allow-Credentials: true`, nhưng Chrome vẫn báo lỗi CORS đỏ rực!',
      prompt: 'Nguyên nhân chính xác và cách sửa an toàn là gì?',
      options: [
        'Thêm `mode: "no-cors"` vào lệnh `fetch` ở Frontend để trình duyệt bỏ qua kiểm tra wildcard `*` khi gửi Cookie',
        'CORS cấm `*` khi có Credentials; Backend phải trả đúng Origin trong Whitelist kèm `Vary: Origin`',
        'Đổi phương thức từ `GET` sang `POST` để kích hoạt Preflight `OPTIONS` xác nhận lại cờ `Allow-Credentials`',
        'Chrome không cho phép gửi Cookie xuyên subdomain; bắt buộc phải lưu token trong `localStorage` để thay thế',
      ],
      correctIndex: 1,
      explanation: 'Khi cho phép gửi kèm Cookie/Credentials, trình duyệt cấm wildcard `*` để tránh lộ dữ liệu cá nhân cho mọi website trên Internet. Backend bắt buộc phải trả đúng 1 Origin cụ thể nằm trong Whitelist kèm `Vary: Origin`.',
    },
    {
      id: 'm3-03-q4',
      kind: 'single',
      prompt: 'Ai là bên thực sự thực thi việc **chặn** mã JavaScript đọc response khi vi phạm chính sách CORS?',
      options: [
        'Máy chủ Backend từ chối xử lý logic nghiệp vụ và ngắt kết nối ngay khi thấy `Origin` lạ',
        'Tường lửa của hệ điều hành hoặc bộ định tuyến Wi-Fi chặn gói tin phản hồi trước khi về máy',
        'Chính trình duyệt web đang chạy trên máy người dùng chặn JS đọc phản hồi',
        'Hệ thống phân giải tên miền DNS chặn không cho tên miền Frontend gọi sang địa chỉ IP khác',
      ],
      correctIndex: 2,
      explanation: 'SOP/CORS là cơ chế bảo vệ do trình duyệt thực thi. Đó là lý do gọi cùng endpoint đó bằng `curl.exe` hoặc Postman không bao giờ gặp lỗi CORS.',
    },
    {
      id: 'm3-03-q5',
      kind: 'single',
      prompt: 'Header nào cho phép trình duyệt lưu cache kết quả Preflight `OPTIONS` để không phải hỏi lại trước mọi request tiếp theo?',
      options: [
        '`Access-Control-Max-Age`',
        '`Access-Control-Expose-Headers`',
        '`Cache-Control: no-store`',
        '`Access-Control-Allow-Methods`',
      ],
      correctIndex: 0,
      explanation: '`Access-Control-Max-Age` (đơn vị giây, ví dụ `7200`) cho phép trình duyệt ghi nhớ kết quả Preflight, loại bỏ các chuyến `OPTIONS` thừa.',
    },
    {
      id: 'm3-03-q6',
      kind: 'incident',
      context: 'API sản phẩm được đặt sau Cloudflare CDN và phục vụ 2 trang web `https://shop.vn` và `https://m.shop.vn`. Đội Backend đã cấu hình Whitelist trả `Access-Control-Allow-Origin` khớp đúng với `req.headers.origin`, nhưng khách dùng bản mobile (`m.shop.vn`) liên tục bị lỗi CORS ngẫu nhiên khi tải danh mục!',
      prompt: 'Nguyên nhân gốc rễ nào gây ra sự cố chập chờn này?',
      options: [
        'Thiếu header `Access-Control-Max-Age` khiến Cloudflare CDN tự động loại bỏ gói Preflight từ subdomain di động',
        'Thiếu `Vary: Origin` khiến CDN cache bản chứa `ACAO: https://shop.vn` và trả nhầm cho `m.shop.vn`',
        'Cloudflare không hỗ trợ trả động `Access-Control-Allow-Origin` cho các subdomain cấp ba như `m.shop.vn`',
        'Frontend trên `m.shop.vn` quên khai báo `credentials: "include"` và `mode: "cors"` trong mỗi lệnh `fetch`',
      ],
      correctIndex: 1,
      explanation: 'Khi giá trị `Access-Control-Allow-Origin` thay đổi động theo Origin người gọi, thiếu `Vary: Origin` làm CDN chỉ cache 1 phiên bản duy nhất cho URL đó và trả nhầm header `ACAO` của domain này cho domain khác.',
    },
  ],
  interview: [
    {
      question: 'Nếu Frontend muốn đọc một custom response header như `X-Total-Count` hoặc `X-Request-Id` từ API Cross-Origin bằng `res.headers.get()`, tại sao mặc định nó trả về `null` dù tab Network vẫn thấy header đó?',
      answer:
        'Vì theo chuẩn Fetch/CORS, trình duyệt chỉ cho mã JavaScript Cross-Origin đọc một nhóm nhỏ gọi là **CORS-safelisted response headers** (`Cache-Control`, `Content-Language`, `Content-Length`, `Content-Type`, `Expires`, `Last-Modified`, `Pragma`). Muốn JavaScript đọc được header tùy chỉnh như `X-Total-Count`, Backend bắt buộc phải khai báo tường minh `Access-Control-Expose-Headers: X-Total-Count, X-Request-Id`.',
    },
    {
      question: 'Tại sao dùng điều kiện `origin.endsWith("shop.vn")` để kiểm tra CORS Whitelist lại là một lỗ hổng bảo mật nghiêm trọng?',
      answer:
        'Vì kẻ tấn công chỉ cần đăng ký tên miền `evilshop.vn` hoặc `fake-shop.vn` là vượt qua điều kiện `endsWith("shop.vn")` ngay lập tức! Tương tự, `origin.includes("shop.vn")` bị vượt qua bởi `shop.vn.evil.com`. Cách an toàn nhất là đối chiếu khớp chính xác tuyệt đối với một tập cố định `Set` (hoặc regex chặt có dấu chấm và neo đầu-cuối: `/^https:\\/\\/[a-z0-9-]+\\.shop\\.vn$/`).',
    },
    {
      question: 'Khi nào gọi API Cross-Origin bị lỗi CORS nhưng dữ liệu trên máy chủ Database VẪN bị thay đổi?',
      answer:
        'Đó là khi yêu cầu thuộc nhóm **Simple Request** (ví dụ `POST` với `Content-Type: application/x-www-form-urlencoded` hoặc `text/plain`, không có custom header). Trình duyệt không gửi Preflight `OPTIONS` mà gửi thẳng request (có thể kèm cả Cookie nếu `SameSite=None`) tới server thực thi xong xuôi, rồi ở lúc nhận response về mới chặn JavaScript đọc nội dung. Vì thế CORS không bao giờ thay thế được biện pháp chống CSRF (`SameSite` Cookie + CSRF Token).',
    },
  ],
  deliverable: {
    title: 'Thiết kế cấu hình CORS an toàn cho API hỗ trợ Web chính, trang Admin và Mobile App',
    brief: `API \`https://api.tiki-demo.vn\` phục vụ đồng thời 3 nhóm client:
1) \`https://tiki-demo.vn\` (gửi Cookie đăng nhập với \`credentials: "include"\`)
2) \`https://admin.tiki-demo.vn\` (gửi \`Authorization: Bearer\`, dùng \`PUT\`/\`DELETE\`, cần JS đọc header \`X-Total-Count\`)
3) Ứng dụng di động iOS/Android native gọi trực tiếp qua HTTPS.
Hãy liệt kê đầy đủ các response header Backend cần trả về cho cả request thường và Preflight \`OPTIONS\`, nêu thứ tự đặt Middleware, và giải thích Mobile App có bị ảnh hưởng bởi CORS hay không.`,
    rubric: [
      '30% Khai báo Whitelist chặt gồm đúng 2 origin web + `Vary: Origin`, tuyệt đối không dùng `*` khi có credentials',
      '30% Đầy đủ bộ header `Allow-Methods`, `Allow-Headers`, `Allow-Credentials`, `Expose-Headers: X-Total-Count` và `Max-Age` cùng mã `204` cho `OPTIONS`',
      '20% Nêu rõ phải đặt CORS Middleware TRƯỚC Auth/JWT Middleware vì `OPTIONS` không mang Token/Cookie',
      '20% Giải thích chính xác rằng ứng dụng Mobile native không chịu sự ràng buộc của SOP/CORS (trừ khi nhúng WebView gọi XHR/fetch cross-origin)',
    ],
    sampleSolution: `**1. Whitelist chặt phía Backend:**
- \`ALLOWED_ORIGINS = new Set(['https://tiki-demo.vn', 'https://admin.tiki-demo.vn'])\`
- **Thứ tự Middleware:** Đặt **CORS Middleware TRƯỚC Auth/JWT Middleware** để gói Preflight \`OPTIONS\` (vốn không chứa Cookie hay \`Authorization\`) nhận được \`204 No Content\` thay vì bị chặn \`401 Unauthorized\`.

**2. Response Headers trả về khi \`req.headers.origin\` nằm trong Whitelist:**
- \`Access-Control-Allow-Origin: <đúng origin khớp trong Whitelist>\`
- \`Access-Control-Allow-Credentials: true\`
- \`Access-Control-Expose-Headers: X-Total-Count\`
- \`Vary: Origin\` (chống lỗi Cache CDN giữa 2 origin)

**3. Bổ sung riêng cho Preflight \`OPTIONS\` (trả \`204 No Content\`):**
- \`Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE\`
- \`Access-Control-Allow-Headers: Content-Type, Authorization\`
- \`Access-Control-Max-Age: 7200\`

**4. Ảnh hưởng với Mobile App (iOS/Android native):**
- Ứng dụng native dùng HTTP client của hệ điều hành (URLSession/OkHttp) chứ không phải trình duyệt web nên **KHÔNG bị ảnh hưởng bởi SOP/CORS** và không tự gửi header \`Origin\`. Tuy nhiên mọi endpoint vẫn bắt buộc bảo vệ bằng TLS, Authentication (Bearer Token/OAuth), Authorization và Rate Limiting bình thường.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Một lập trình viên bảo rằng "Tôi đặt `ACAO: https://shop.vn` nên API của tôi an toàn tuyệt đối, không ai ngoài `shop.vn` gọi được nữa". Bạn phản biện thế nào?',
      expectedPoints: 'Hoàn toàn sai về mô hình đe dọa! CORS **KHÔNG phải cơ chế xác thực hay tường lửa API**. Bất kỳ kẻ tấn công nào dùng `curl.exe`, Python, hay server riêng đều gọi thẳng tới API mà bỏ qua hoàn toàn CORS, thậm chí tự gõ giả mạo header `Origin: https://shop.vn`. Bảo mật API bắt buộc phải dựa vào Authentication (Session/JWT), Authorization theo quyền và Rate Limiting phía Backend.',
    },
    {
      role: 'Tech Lead',
      question: 'Nếu một API đang xử lý Preflight `OPTIONS` mà đội Backend đặt middleware xác thực JWT chạy TRƯỚC middleware CORS thì chuyện gì sẽ xảy ra?',
      expectedPoints: 'Mọi request có Preflight từ trình duyệt sẽ chết sạch với lỗi CORS! Bởi theo đặc tả Fetch, trình duyệt **KHÔNG BAO GIỜ** gửi kèm header `Authorization` hay Cookie trong gói `OPTIONS` Preflight. Nếu Auth Middleware chạy trước và trả `401 Unauthorized` thiếu header CORS, Preflight thất bại ngay lập tức và request thật không bao giờ được gửi. Middleware CORS phải luôn nằm **trước** Auth Middleware.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Sau khi triển khai API mới trên `api.shop.vn`, đội SRE phát hiện lưu lượng request tăng gấp đôi trên biểu đồ Nginx và độ trễ p95 của trang giỏ hàng tăng thêm 90 ms. Kiểm tra access log thấy gần 50% số request là `OPTIONS`. Bạn đề xuất tối ưu thế nào?',
      expectedPoints: 'Nguyên nhân là mọi request JSON/`Authorization` xuyên Origin đang phát sinh 1 chuyến Preflight `OPTIONS` không được cache (thiếu `Access-Control-Max-Age` hoặc đặt quá thấp). Giải pháp ngắn hạn: thêm `Access-Control-Max-Age: 7200` (2 giờ trên Chrome) để trình duyệt tái sử dụng kết quả Preflight. Giải pháp dài hạn tối ưu nhất: đưa Frontend và API về **Cùng Origin** qua Nginx/Cloudflare Reverse Proxy (`https://shop.vn/api/*`) để giảm số request `OPTIONS` xuống 0.',
    },
  ],
};
