import type { Lesson } from '../../types';

export const m4_02_api_design: Lesson = {
  slug: 'm4-02-api-design',
  module: 4,
  order: 2,
  code: '4.2',
  title: 'Thiết kế API chuyên nghiệp',
  subtitle: 'Chuẩn hóa lỗi với RFC 9457 Problem Details, phân trang Offset vs Cursor (vì sao TikTok/Facebook dùng Cursor), lọc/sắp xếp, Versioning và OpenAPI.',
  minutes: 18,
  level: 'intermediate',
  outcomes: [
    'Thiết kế định dạng lỗi thống nhất theo chuẩn quốc tế RFC 9457 (Problem Details for HTTP APIs)',
    'Phân tích sâu hiệu năng và lỗi trùng/sót dữ liệu của Offset Pagination vs Cursor Pagination',
    'Xây dựng quy ước Filtering, Sorting, Sparse Fieldsets sạch sẽ và dễ bảo trì',
    'Chọn chiến lược API Versioning (`/v1`) và áp dụng OpenAPI/Swagger theo quy trình Contract-First',
  ],
  nodes: [
    { id: 'client', kind: 'phone', label: 'Mobile / Web', sublabel: 'Cuộn bảng tin', x: 140, y: 230 },
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Route /v1 & OpenAPI', x: 420, y: 230 },
    { id: 'api', kind: 'server', label: 'Feed Service', sublabel: 'Cursor & RFC 9457', x: 670, y: 230 },
    { id: 'db', kind: 'db', label: 'PostgreSQL', sublabel: 'Index (created_at, id)', x: 880, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'gw', label: 'GET /v1/posts?cursor=...' },
    { from: 'gw', to: 'api', label: 'Validate Contract' },
    { from: 'api', to: 'db', label: 'Index Seek O(log N)' },
  ],
  steps: [
    {
      title: 'Vấn đề 1: `OFFSET 100000` làm Database quét mù 100.000 dòng rồi vứt bỏ!',
      shortTitle: 'Bẫy Offset',
      phase: 'problem',
      body: 'Khi người dùng cuộn sâu tới trang 5.000 (`?page=5000&limit=20`), Database phải đọc và sắp xếp toàn bộ **100.020 dòng** rồi ném đi 100.000 dòng đầu! Tệ hơn, nếu có bài đăng mới chèn lên đầu, người dùng vừa cuộn sang trang sau lại thấy **trùng bài cũ**.',
      callouts: [
        { kind: 'key', title: 'Lỗi kinh điển trên bảng tin', text: 'Offset chỉ ổn cho trang quản trị ít dữ liệu tĩnh; với Feed thời gian thực (TikTok, Facebook), Offset vừa chậm vừa nhảy bài.' },
      ],
      visibleNodes: ['client', 'api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'GET /posts?offset=100000&limit=20' },
        { from: 'api', to: 'db', type: 'error', label: 'Full scan 100.020 rows (850 ms!)' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK (Chậm + Trùng bài!)' },
      ],
      metrics: { 'Độ phức tạp': 'O(Offset + Limit)', 'Độ trễ trang sâu': '≈ 850 ms' },
    },
    {
      title: 'Giải pháp: Cursor Pagination nhảy thẳng tới vị trí mốc bằng Index!',
      shortTitle: 'Cursor Page',
      phase: 'solution',
      body: 'Server trả về một `nextCursor` (mã hóa Base64 của `(created_at, id)` bài cuối trang). Trang sau, DB chỉ cần chạy `WHERE (created_at, id) < (?, ?) LIMIT 20` — nhảy thẳng trên cây B-Tree Index trong vài mili-giây dù ở trang thứ 1 triệu!',
      visibleNodes: ['client', 'gw', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'GET /v1/posts?cursor=eyJ0cyI6...&limit=20' },
        { from: 'gw', to: 'api', type: 'request', label: 'Decode cursor' },
        { from: 'api', to: 'db', type: 'request', label: 'Index Seek LIMIT 20 (3 ms!)' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK { data, nextCursor }' },
      ],
      metrics: { 'Độ phức tạp': 'O(log N)', 'Độ trễ trang sâu': '≈ 3 ms', 'Trùng bài': 'Không' },
    },
    {
      title: 'Lọc (Filtering) và Sắp xếp (Sorting) sạch sẽ qua Query Params',
      shortTitle: 'Filter & Sort',
      phase: 'solution',
      body: 'Thay vì tạo hàng tá URL riêng như `/products/cheap-sorted`, hãy dùng query chuẩn hóa: `GET /v1/products?category=laptop&price[lte]=20000000&sort=-sold,price`. Dấu `-` phía trước biểu thị giảm dần (DESC), không dấu là tăng dần (ASC).',
      visibleNodes: ['client', 'gw', 'api', 'db'],
      highlight: ['client', 'api'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'GET /v1/products?category=laptop&sort=-sold' },
        { from: 'api', to: 'db', type: 'request', label: 'Whitelist column + Query' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK (Danh sách đã lọc)' },
      ],
      metrics: { 'An toàn SQL': 'Whitelist trường sort', 'Dễ cache': 'URL duy nhất' },
    },
    {
      title: 'Chuẩn hóa lỗi bằng RFC 9457 (Problem Details)',
      shortTitle: 'Lỗi RFC 9457',
      phase: 'solution',
      body: 'Đừng trả lỗi lúc thì `{ "msg": "..." }`, lúc thì `{ "error": "..." }`! Chuẩn `RFC 9457` (nâng cấp từ RFC 7807) quy định Content-Type `application/problem+json` với 5 trường thống nhất: `type`, `title`, `status`, `detail`, `instance` cùng danh sách `errors` từng field.',
      visibleNodes: ['client', 'gw', 'api'],
      highlight: ['api'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'POST /v1/orders (amount: -500)' },
        { from: 'api', to: 'client', type: 'error', label: '422 application/problem+json' },
      ],
      metrics: { 'Content-Type': 'application/problem+json', 'Dễ xử lý FE': '1 parser duy nhất' },
    },
    {
      title: 'API Versioning (`/v1` → `/v2`) & Hợp đồng OpenAPI/Swagger',
      shortTitle: 'Version & Doc',
      phase: 'setup',
      body: 'Thay đổi không tương thích ngược (đổi tên trường, đổi kiểu dữ liệu) phải lên phiên bản mới `/v2` và gắn header `Sunset` báo ngày ngừng `/v1`. Toàn bộ đường dẫn, schema, mã lỗi được khai báo trong file `openapi.yaml` để sinh tự động tài liệu Swagger và SDK.',
      visibleNodes: ['client', 'gw', 'api'],
      highlight: ['gw'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'GET /v1/orders (App cũ)' },
        { from: 'gw', to: 'client', type: 'response', label: '200 OK + Deprecation: true' },
      ],
      metrics: { 'Contract': 'OpenAPI 3.1 (YAML)', 'Tương thích cũ': 'Không làm sập App' },
    },
    {
      title: 'Tổng kết: API tốt là API "không gây bất ngờ" cho người tích hợp',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Một bộ API chuyên nghiệp kết hợp 4 trụ cột: phân trang đúng ngữ cảnh (Cursor cho Feed lớn), chuẩn lỗi RFC 9457, quy ước Filter/Sort nhất quán và OpenAPI làm nguồn chân lý duy nhất (Single Source of Truth).',
      visibleNodes: ['client', 'gw', 'api', 'db'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'GET /v2/feed?cursor=...&limit=20' },
        { from: 'gw', to: 'api', type: 'request', label: 'Validated by OpenAPI' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK' },
      ],
      metrics: { 'Tốc độ tích hợp': 'Tăng 3×', 'Sự cố Breaking Change': '≈ 0' },
    },
  ],
  theory: {
    intro:
      'Biết cú pháp REST mới là điều kiện cần. Để xây dựng API dùng được cho hàng triệu người dùng và hàng chục team Frontend/Mobile mà không rơi vào hỗn loạn, kỹ sư cần làm chủ 5 chuẩn mực công nghiệp dưới đây.',
    beginnerAnalogy: {
      headline: 'Offset giống "đếm từ đầu quyển sách", còn Cursor giống "kẹp chiếc bookmark"!',
      story:
        '- Giả sử bạn đang đọc cuốn tiểu thuyết dày 5.000 trang và muốn đọc tiếp trang 4.001.\n- **Cách Offset (`OFFSET 4000`)**: Mỗi lần mở sách ra, bạn lật lại từ **trang 1**, đếm từng tờ `1, 2, 3... 4000` rồi mới bắt đầu đọc trang 4001! Nếu ai đó vừa kẹp thêm 2 tờ phụ lục vào đầu sách, bạn sẽ phải đọc lại 2 trang cũ (trùng lặp dữ liệu).\n- **Cách Cursor (`cursor=chuong_42_dong_10`)**: Bạn kẹp một **chiếc thẻ đánh dấu trang (bookmark)** ngay dòng cuối vừa đọc. Lần sau mở sách ra, bạn bật thẳng tới đúng vị trí kẹp thẻ trong 1 giây, bất chấp phía trước có ai chèn thêm bao nhiêu trang đi nữa!\n- Còn **RFC 9457 Problem Details** giống như tờ phiếu từ chối hồ sơ hành chính có mẫu in sẵn: ghi rõ mã lỗi, lý do, dòng nào sai — để ai cầm lên cũng biết sửa đúng chỗ, không phải đoán mò.',
      mapping: [
        { realLife: 'Đếm lại từ trang 1 tới trang 4000 mỗi lần đọc', techConcept: 'Offset Pagination (`?offset=4000&limit=20`)', meaning: 'Đơn giản, nhảy trang bất kỳ được, nhưng cực chậm ở trang sâu và dễ trùng/sót bài.' },
        { realLife: 'Kẹp bookmark vào đúng câu cuối cùng vừa đọc', techConcept: 'Cursor / Keyset Pagination (`?cursor=...`)', meaning: 'Nhanh ổn định `O(log N)` nhờ Index, không trùng bài khi dữ liệu thay đổi liên tục.' },
        { realLife: 'Phiếu báo lỗi hồ sơ theo mẫu chuẩn quốc gia', techConcept: 'RFC 9457 (`application/problem+json`)', meaning: 'Cấu trúc lỗi thống nhất giữa mọi microservice và dễ parse bằng code.' },
        { realLife: 'Bản vẽ kỹ thuật ký kết giữa chủ nhà và đội thợ', techConcept: 'OpenAPI Specification (Swagger)', meaning: 'Hợp đồng API chuẩn hóa để FE, BE, QA làm việc song song không chờ nhau.' },
      ],
    },
    sections: [
      {
        heading: '1. So sánh chuyên sâu: Offset vs Cursor (Keyset) Pagination',
        paragraphs: [
          'Không có kỹ thuật phân trang nào "tốt cho mọi thứ". Chọn sai kiểu phân trang là một trong những nguyên nhân hàng đầu gây nghẽn Database trên production:',
        ],
        table: {
          headers: ['Tiêu chí', 'Offset Pagination (`?page=50&limit=20`)', 'Cursor Pagination (`?cursor=abc&limit=20`)'],
          rows: [
            ['Câu SQL điển hình', '`SELECT ... ORDER BY id DESC LIMIT 20 OFFSET 980`', '`SELECT ... WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20`'],
            ['Hiệu năng trang sâu', 'Tụt dốc thảm hại (`O(Offset)`), DB phải quét & bỏ qua', 'Nhanh đều như trang 1 (`O(log N)` nhờ B-Tree Index)'],
            ['Khi có dòng mới chèn vào', 'Bị **trùng phần tử** (nếu chèn) hoặc **bỏ sót** (nếu xóa)', 'Nhất quán tuyệt đối, không bao giờ lặp lại mục đã xem'],
            ['Nhảy thẳng tới "Trang 7"', 'Hỗ trợ dễ dàng', 'Không hỗ trợ (chỉ đi Next / Prev)'],
            ['Khi nào nên dùng?', 'Trang Admin CMS, bảng báo cáo ít biến động cần số trang', 'Feed mạng xã hội (TikTok, Facebook), lịch sử chat, giao dịch lớn'],
          ],
        },
      },
      {
        heading: '2. Chuẩn báo lỗi RFC 9457 (Problem Details) & Versioning',
        paragraphs: [
          'RFC 9457 (ra mắt 2023, thay thế RFC 7807) chuẩn hóa thân response khi có lỗi HTTP `4xx`/`5xx`. Dùng `type` làm mã định danh lỗi ổn định cho máy đọc (không phụ thuộc ngôn ngữ hiển thị) và thêm mảng mở rộng `errors` cho lỗi nhập liệu:',
        ],
        code: {
          language: 'json',
          caption: 'HTTP/1.1 422 Unprocessable Content — Content-Type: application/problem+json',
          content: `{
  "type": "https://api.shop.vn/errors/validation-failed",
  "title": "Dữ liệu đầu vào không hợp lệ",
  "status": 422,
  "detail": "Có 2 trường cần kiểm tra lại trước khi đặt hàng.",
  "instance": "/v1/orders",
  "traceId": "req_01J9X7K2M4",
  "errors": [
    { "field": "phone", "code": "INVALID_FORMAT", "message": "Số điện thoại phải gồm 10 chữ số." },
    { "field": "quantity", "code": "OUT_OF_RANGE", "message": "Số lượng tối thiểu là 1." }
  ]
}`,
        },
        bullets: [
          '**URL Path Versioning (`/v1/orders`)**: Phổ biến nhất (Stripe, Google, Shopee) vì dễ thấy ngay trên log, dễ cấu hình định tuyến ở Load Balancer/API Gateway và dễ test trên trình duyệt.',
          '**Header Versioning (`Accept: application/vnd.shop.v2+json`)**: Sạch URL hơn (GitHub dùng `X-GitHub-Api-Version`), nhưng khó debug nhanh bằng mắt thường.',
          '**Nguyên tắc vàng về tương thích ngược**: Thêm field mới vào JSON response là *non-breaking* (không cần tăng version); xóa field, đổi tên field, đổi kiểu dữ liệu (`"100"` → `100`) mới là *breaking change* (bắt buộc lên `/v2`).',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Cursor bị trùng mốc thời gian (`created_at` giống nhau tới từng mili-giây)',
        scenario: 'Trong giờ Flash Sale, 50 đơn hàng cùng có `created_at = 2026-11-11T00:00:00.123Z`. Nếu cursor chỉ dùng `WHERE created_at < ?`, các đơn cùng mili-giây sẽ bị bỏ sót vĩnh viễn!',
        impact: 'Khách hàng hoặc hệ thống đồng bộ đơn bị mất dữ liệu âm thầm mà không báo lỗi.',
        mitigation: 'Luôn dùng **composite tie-breaker** gồm cột sắp xếp + khóa chính duy nhất: `(created_at, id)` và mã hóa Base64 thành opaque cursor để client không tự đoán cấu trúc bên trong.',
      },
      {
        title: 'Lỗ hổng SQL Injection từ tham số `sort` và `filter` động',
        scenario: 'Backend nối thẳng giá trị query `?sort=price; DROP TABLE users--` vào mệnh đề `ORDER BY` của SQL.',
        impact: 'Kẻ tấn công thực thi truy vấn tùy ý hoặc làm sập Database.',
        mitigation: 'Không bao giờ tin tên cột từ client. Luôn đối chiếu qua một **Whitelist cố định** (`ALLOWED_SORT_FIELDS = { price: "p.price_vnd", sold: "p.sold_count" }`) trước khi tạo câu truy vấn.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Quy trình làm việc giữa Backend và Frontend',
        junior: 'Backend code xong mới gửi cho Frontend vài ảnh chụp Postman; mỗi lần đổi tên field lại nhắn Zalo báo miệng khiến App crash trên production.',
        senior: 'Áp dụng **Contract-First với OpenAPI 3.1**: viết & review file `openapi.yaml` trước, tự động sinh Mock Server + TypeScript SDK cho Frontend và kiểm tra phá vỡ tương thích (breaking change check) ngay trong CI/CD.',
      },
      {
        topic: 'Thiết kế mã lỗi API',
        junior: 'Mỗi controller tự bịa một kiểu JSON lỗi (`{ err }`, `{ message }`, `{ status: "fail" }`) và trả `200 OK` cho mọi lỗi.',
        senior: 'Dùng một Middleware tập trung trả đúng chuẩn **RFC 9457** kèm `traceId` duy nhất (Correlation ID) để khi khách báo lỗi chỉ cần đọc `traceId` là tìm ngay log trong 5 giây.',
      },
    ],
    myths: [
      {
        myth: 'Cứ làm API mới là nên bật ngay phân trang Cursor cho mọi màn hình, kể cả trang Admin có 200 dòng.',
        truth:
          'Sai! Nếu kế toán cần nhảy thẳng tới "Trang 12" và xem tổng số trang (`totalPages = 15`), Offset Pagination lại hợp lý hơn nhiều. Hãy chọn công cụ theo bài toán thực tế.',
      },
    ],
    references: [
      { label: 'RFC 9457 — Problem Details for HTTP APIs', url: 'https://datatracker.ietf.org/doc/html/rfc9457' },
      { label: 'OpenAPI Specification 3.1.0', url: 'https://spec.openapis.org/oas/v3.1.0' },
      { label: 'Use The Index, Luke — We need tool support for keyset pagination', url: 'https://use-the-index-luke.com/no-offset' },
    ],
  },
  realWorld: [
    {
      app: 'TikTok & Facebook News Feed',
      tag: 'Cursor Pagination',
      title: 'Vì sao bạn cuộn TikTok cả tiếng đồng hồ vẫn không bị lặp video cũ?',
      story:
        'Mỗi giây có hàng chục nghìn video mới được đăng và bảng xếp hạng gợi ý thay đổi liên tục. Nếu dùng `page=1, 2, 3`, chỉ sau 30 giây danh sách bị dịch chuyển khiến video bạn vừa xem lại hiện ra lần nữa. TikTok và Facebook đều dùng **Opaque Cursor** (`cursor` dạng chuỗi mã hóa) gắn với phiên cuộn để đảm bảo mỗi lần kéo xuống chỉ trả video tiếp theo trong thời gian vài mili-giây.',
      takeaway: 'Infinite scroll (cuộn vô tận) trên dữ liệu biến động mạnh bắt buộc phải dùng Cursor Pagination.',
    },
    {
      app: 'MoMo / ZaloPay Merchant API',
      tag: 'Versioning & Sunset',
      title: 'Duy trì song song `/v1` và `/v2` cho hàng trăm nghìn đối tác',
      story:
        'Khi cổng thanh toán cần nâng cấp cấu trúc đơn hàng (ví dụ hỗ trợ tách phí sàn và đa khuyến mãi), họ không thể ép hàng chục nghìn shop cập nhật code trong một đêm. Họ mở endpoint `/v2`, giữ `/v1` hoạt động ổn định thêm 12–18 tháng và gửi header cảnh báo `Deprecation` + `Sunset` để đối tác chủ động di chuyển.',
      takeaway: 'API là một lời hứa dài hạn — Breaking Change không được báo trước sẽ phá hủy niềm tin của hệ sinh thái.',
    },
  ],
  lab: {
    folderPath: 'labs/m4-02-pagination',
    summary: 'Thực hành so sánh tốc độ truy vấn Offset vs Cursor và viết thử một bản đặc tả OpenAPI 3.1 kèm cấu trúc lỗi RFC 9457.',
    tools: ['Terminal', 'curl', 'Swagger Editor (editor.swagger.io)'],
    steps: [
      {
        title: 'Kiểm tra Cursor Pagination thực tế trên GitHub API',
        instruction: 'Gọi GitHub API lấy 5 commit của một repo và quan sát header `Link` chứa đường dẫn trang kế tiếp.',
        command: 'curl.exe -I "https://api.github.com/repos/nodejs/node/commits?per_page=5"',
        expectedOutput: 'Link: <https://api.github.com/repositories/.../commits?per_page=5&page=2>; rel="next"...',
        tip: 'Để ý GitHub còn trả kèm `X-RateLimit-Remaining` và `X-GitHub-Api-Version` — rất đáng học hỏi!',
      },
      {
        title: 'Kiểm tra hợp đồng OpenAPI trên Swagger Editor',
        instruction: 'Mở `https://editor.swagger.io`, khai báo endpoint `GET /v1/orders` nhận `cursor`, `limit` (1..100) và định nghĩa response `422` theo chuẩn `application/problem+json`.',
        expectedOutput: 'Swagger UI hiển thị đầy đủ bảng tham số, ví dụ JSON lỗi RFC 9457 và nút "Try it out" không báo lỗi YAML.',
      },
    ],
    reflectionQuestions: [
      'Tại sao `nextCursor` nên được mã hóa Base64 (opaque) thay vì để lộ trần trụi `?last_created_at=2026-01-01&last_id=50`?',
      'Nếu Mobile App bản cũ đang có 500.000 người chưa cập nhật, bạn sẽ xử lý thế nào khi cần đổi tên field `price` thành `priceVnd`?',
    ],
  },
  quiz: [
    {
      id: 'm4-02-q1',
      kind: 'single',
      prompt: 'Tại sao `OFFSET 500000 LIMIT 20` trở nên rất chậm trên các bảng dữ liệu lớn?',
      options: [
        'Vì HTTP không cho phép số lớn hơn 100000 trên URL',
        'Vì Database vẫn phải duyệt và sắp xếp 500.020 dòng rồi vứt bỏ 500.000 dòng đầu',
        'Vì JSON không hỗ trợ quá 20 phần tử',
        'Vì trình duyệt không render được trang lớn',
      ],
      correctIndex: 1,
      explanation: 'Với Offset Pagination, độ phức tạp tăng tuyến tính theo độ sâu trang `O(Offset + Limit)` vì DB không thể nhảy qua hàng trăm nghìn dòng mà không đếm chúng.',
    },
    {
      id: 'm4-02-q2',
      kind: 'single',
      prompt: 'Header `Content-Type` chuẩn của định dạng báo lỗi RFC 9457 (Problem Details) là gì?',
      options: [
        'text/plain',
        'application/error+xml',
        'application/problem+json',
        'application/rfc-error',
      ],
      correctIndex: 2,
      explanation: 'RFC 9457 quy định media type chính thức là `application/problem+json` (hoặc `application/problem+xml`).',
    },
    {
      id: 'm4-02-q3',
      kind: 'incident',
      context: 'Ứng dụng tin tức của bạn dùng `?page=1&limit=10` sắp xếp bài mới nhất lên đầu. Giờ cao điểm mỗi phút có 5 bài mới. Độc giả cuộn sang trang 2 phản ánh liên tục thấy lặp lại 3–4 bài vừa đọc ở cuối trang 1.',
      prompt: 'Giải pháp kiến trúc chuẩn nhất để xử lý triệt để hiện tượng này là gì?',
      options: [
        'Tăng `limit` lên 1000 bài mỗi lần tải',
        'Chuyển sang Cursor (Keyset) Pagination dựa trên cặp `(published_at, id)` có đánh Index',
        'Cấm tòa soạn đăng bài trong giờ cao điểm',
        'Đổi phương thức từ GET sang POST',
      ],
      correctIndex: 1,
      explanation: 'Cursor Pagination neo vào bản ghi cuối cùng mà độc giả đã thấy (`(published_at, id) < cursor`), nên dù có bao nhiêu bài mới chèn lên đầu trang 1, trang tiếp theo vẫn nối liền mạch không trùng lặp.',
    },
    {
      id: 'm4-02-q4',
      kind: 'single',
      prompt: 'Thay đổi nào sau đây được coi là **Breaking Change** (phá vỡ tương thích ngược, đòi hỏi cân nhắc tăng version `/v2`)?',
      options: [
        'Thêm một field tùy chọn mới `loyaltyPoints` vào JSON response',
        'Đổi kiểu dữ liệu của field `amount` từ số nguyên `50000` sang chuỗi `"50,000 VND"`',
        'Thêm một endpoint hoàn toàn mới `GET /v1/coupons`',
        'Tối ưu câu truy vấn SQL bên trong server nhanh hơn 2 lần',
      ],
      correctIndex: 1,
      explanation: 'Đổi kiểu dữ liệu của field đang tồn tại sẽ khiến các client cũ (như Mobile App dùng Swift/Kotlin/TypeScript strict type) bị lỗi parse JSON và crash ngay lập tức.',
    },
    {
      id: 'm4-02-q5',
      kind: 'single',
      prompt: 'Mục đích chính của quy trình thiết kế API **Contract-First** với OpenAPI/Swagger là gì?',
      options: [
        'Thay thế hoàn toàn Database bằng file YAML',
        'Thống nhất hợp đồng API (URL, schema, mã lỗi) trước khi code, giúp FE/BE/QA phát triển song song và tự động sinh tài liệu/SDK',
        'Mã hóa gói tin thay cho TLS/HTTPS',
        'Ép mọi API phải chuyển sang GraphQL',
      ],
      correctIndex: 1,
      explanation: 'OpenAPI đóng vai trò hợp đồng rõ ràng giữa các đội ngũ, hỗ trợ sinh mock server, validate request/response tự động và giảm tối đa sai lệch tài liệu.',
    },
  ],
  interview: [
    {
      question: 'Trong Cursor Pagination, nếu người dùng muốn lọc và sắp xếp theo giá (`sort=price`), làm sao tránh bỏ sót các sản phẩm có giá bằng nhau?',
      answer:
        'Phải dùng khóa kép (composite cursor) gồm cột sắp xếp và một cột duy nhất tuyệt đối như `id`: `ORDER BY price ASC, id ASC` và điều kiện `WHERE (price, id) > (:lastPrice, :lastId)`. Đồng thời tạo Composite Index `(price, id)` trên Database để tận dụng Index Seek.',
    },
  ],
  deliverable: {
    title: 'Thiết kế đặc tả cho API `GET /v1/transactions` kèm mẫu lỗi RFC 9457',
    brief: `Bạn thiết kế API xem lịch sử giao dịch cho một ví điện tử có 50 triệu dòng giao dịch:
1) Đề xuất thiết kế URL + Query Params hỗ trợ phân trang Cursor, lọc theo trạng thái (\`SUCCESS\`, \`FAILED\`) và khoảng thời gian.
2) Viết mẫu JSON response thành công (có \`data\` và \`pageInfo\`).
3) Viết mẫu JSON lỗi \`400 Bad Request\` chuẩn RFC 9457 khi client truyền \`limit=500\` (vượt mức tối đa 100).`,
    rubric: [
      '35% Thiết kế đúng Cursor Pagination (`cursor`, `limit`, `nextCursor`, `hasMore`) thay vì Offset',
      '35% Mẫu lỗi chuẩn RFC 9457 (`type`, `title`, `status`, `detail`, `instance`, `errors`) kèm đúng `Content-Type: application/problem+json`',
      '30% Quy ước lọc sạch sẽ, giới hạn `limit` tối đa chống rút cạn tài nguyên server',
    ],
    sampleSolution: `- **1) Request:** \`GET /v1/transactions?status=SUCCESS&from=2026-10-01T00:00:00Z&limit=20&cursor=eyJ0cyI6MTcyODEyMzQ1NiwiaWQiOiJ0eF85OSJ9\`
- **2) Response \`200 OK\`:**
  \`\`\`json
  {
    "data": [{ "id": "tx_98", "amountVnd": 150000, "status": "SUCCESS", "createdAt": "2026-10-02T08:15:00Z" }],
    "pageInfo": { "nextCursor": "eyJ0cyI6MTcyODEyMjEwMCwiaWQiOiJ0eF85OCJ9", "hasMore": true }
  }
  \`\`\`
- **3) Response lỗi \`400 Bad Request\` (\`Content-Type: application/problem+json\`):**
  \`\`\`json
  {
    "type": "https://api.wallet.vn/errors/invalid-query-param",
    "title": "Tham số truy vấn không hợp lệ",
    "status": 400,
    "detail": "Giá trị limit không được vượt quá 100.",
    "instance": "/v1/transactions",
    "errors": [{ "field": "limit", "code": "MAX_EXCEEDED", "message": "limit phải nằm trong khoảng 1..100" }]
  }
  \`\`\``,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Trong response lỗi RFC 9457 ở môi trường Production, có nên đưa cả `stackTrace` hoặc câu truy vấn SQL lỗi vào trường `detail` để Frontend dễ debug không?',
      expectedPoints: 'TUYỆT ĐỐI KHÔNG! Để lộ stack trace, tên bảng DB hay phiên bản framework là lỗi Information Disclosure giúp kẻ tấn công dò lỗ hổng. Chỉ trả `detail` ngắn gọn an toàn kèm một `traceId` để kỹ sư nội bộ tra log chi tiết trên hệ thống giám sát (ELK/Datadog).',
    },
    {
      role: 'Tech Lead',
      question: 'Khi nào bạn chọn giữ nguyên `/v1` và mở rộng thêm trường, còn khi nào bạn quyết định cắt hẳn sang `/v2`?',
      expectedPoints: 'Ưu tiên **evolution (mở rộng không phá vỡ)** trên `/v1` càng lâu càng tốt (chỉ thêm field mới, giữ field cũ ở trạng thái deprecated) vì duy trì nhiều version đồng thời tốn gấp đôi công sức test và vận hành. Chỉ mở `/v2` khi có thay đổi mô hình dữ liệu cốt lõi hoặc ngữ nghĩa không thể tương thích ngược.',
    },
  ],
};
