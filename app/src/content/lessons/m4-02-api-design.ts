import type { Lesson } from '../../types';

export const m4_02_api_design: Lesson = {
  slug: 'm4-02-api-design',
  module: 4,
  order: 2,
  code: '4.2',
  title: 'Thiết kế API chuyên nghiệp',
  subtitle: 'Chuẩn hóa lỗi bằng RFC 9457 Problem Details, phân trang Offset vs Cursor (vì sao TikTok/Facebook dùng Cursor), quy ước lọc/sắp xếp an toàn, API Versioning và hợp đồng OpenAPI.',
  minutes: 24,
  level: 'intermediate',
  simulator: 'http-builder',
  practicalGoal: {
    goal: 'Sau bài học này, bạn sẽ nâng tầm API từ mức "chạy được" lên mức "chuyên nghiệp sẵn sàng cho hàng triệu người dùng": phân trang nhanh ổn định không trùng bài, báo lỗi đồng nhất theo chuẩn quốc tế RFC 9457, chống SQL Injection ở bộ lọc và phát hành phiên bản mới không làm sập App cũ.',
    applications: [
      {
        situation: 'Xây dựng API bảng tin (News Feed), lịch sử giao dịch ví điện tử hoặc danh sách đơn hàng hàng chục triệu dòng',
        howYouUseIt: 'Áp dụng Cursor Pagination với composite key `(created_at, id)` có B-Tree Index để giữ tốc độ phản hồi dưới 5 ms dù người dùng cuộn tới trang thứ 10.000 và loại bỏ hoàn toàn lỗi trùng lặp mục.',
      },
      {
        situation: 'Thống nhất quy ước báo lỗi giữa 5 microservice Backend với đội Web và Mobile App',
        howYouUseIt: 'Triển khai một Error Middleware tập trung trả đúng chuẩn `RFC 9457` (`application/problem+json`) kèm `traceId`, giúp Frontend viết đúng 1 bộ xử lý lỗi duy nhất và đội hỗ trợ truy vết sự cố trong 5 giây.',
      },
      {
        situation: 'Nâng cấp cấu trúc API khi hàng trăm nghìn người dùng Mobile App vẫn đang cài bản cũ trên máy',
        howYouUseIt: 'Ưu tiên mở rộng tương thích ngược trên `/v1` (chỉ thêm trường mới), dùng quy trình Contract-First với file `openapi.yaml` để kiểm tra Breaking Change tự động trong CI, và chỉ mở `/v2` kèm header `Deprecation` + `Sunset` khi thực sự cần.',
      },
    ],
    usedBy: ['Backend Engineer', 'Frontend / Mobile Engineer', 'API Architect', 'QA / Automation Tester'],
  },
  outcomes: [
    'Phân tích sâu cơ chế DB của Offset Pagination vs Cursor (Keyset) Pagination và chọn đúng kỹ thuật theo ngữ cảnh bài toán',
    'Thiết kế hệ thống báo lỗi thống nhất theo chuẩn quốc tế RFC 9457 (Problem Details for HTTP APIs) kèm mã truy vết `traceId`',
    'Xây dựng quy ước Filtering, Sorting, Sparse Fieldsets sạch sẽ và khóa chặt lỗ hổng SQL Injection bằng Whitelist',
    'Làm chủ chiến lược API Versioning (`/v1` → `/v2`), quy tắc Breaking vs Non-Breaking Change và quy trình Contract-First với OpenAPI 3.1',
  ],
  nodes: [
    { id: 'client', kind: 'phone', label: 'Mobile / Web', sublabel: 'Cuộn bảng tin', x: 130, y: 240 },
    { id: 'openapi', kind: 'terminal', label: 'OpenAPI 3.1', sublabel: 'Contract & Mock', x: 370, y: 105 },
    { id: 'gw', kind: 'lb', label: 'API Gateway', sublabel: 'Route /v1 & Validate', x: 370, y: 240 },
    { id: 'api', kind: 'server', label: 'Feed Service', sublabel: 'Cursor & RFC 9457', x: 630, y: 240 },
    { id: 'obs', kind: 'cache', label: 'Log & Trace', sublabel: 'traceId / ELK', x: 630, y: 375 },
    { id: 'db', kind: 'db', label: 'PostgreSQL', sublabel: 'Index (created_at, id)', x: 870, y: 240 },
  ],
  edges: [
    { from: 'client', to: 'gw', label: 'GET /v1/posts?cursor=...' },
    { from: 'openapi', to: 'gw', label: 'Schema Rules', dashed: true },
    { from: 'gw', to: 'api', label: 'Validated Request' },
    { from: 'api', to: 'db', label: 'Index Seek O(log N)' },
    { from: 'api', to: 'obs', label: 'Ghi traceId lỗi', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề 1: `OFFSET 100000` ép Database đọc mù 100.000 dòng rồi vứt bỏ!',
      shortTitle: 'Bẫy Offset',
      phase: 'problem',
      body: 'Khi người dùng cuộn sâu tới trang 5.000 (`?page=5000&limit=20`), Database KHÔNG thể nhảy cóc qua 100.000 dòng. Nó buộc phải đọc và sắp xếp đủ **100.020 dòng**, đếm từng dòng một rồi ném đi 100.000 dòng đầu! Trang càng sâu, thời gian truy vấn càng phình to làm CPU Database chạm trần.',
      callouts: [
        { kind: 'key', title: 'Độ phức tạp ẩn giấu', text: 'Offset Pagination có chi phí `O(Offset + Limit)`. Trang 1 mất 2 ms, nhưng trang 5.000 có thể vọt lên 850 ms!' },
      ],
      visibleNodes: ['client', 'api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'GET /posts?offset=100000&limit=20' },
        { from: 'api', to: 'db', type: 'error', label: 'Quét 100.020 dòng rồi bỏ 100.000 (850 ms!)' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK (Chậm nặng!)' },
      ],
      metrics: { 'Độ phức tạp': 'O(Offset + Limit)', 'Độ trễ trang sâu': '≈ 850 ms' },
    },
    {
      title: 'Vấn đề 2: Bẫy trùng bài và bỏ sót bài khi dữ liệu thay đổi liên tục',
      shortTitle: 'Trùng & sót',
      phase: 'problem',
      body: 'Giả sử bạn đang xem 10 bài mới nhất ở Trang 1. Đúng lúc đó có 2 bài viết mới vừa đăng chèn lên đầu danh sách. Toàn bộ danh sách bị đẩy lùi xuống 2 vị trí! Khi bạn bấm sang Trang 2 (`OFFSET 10`), 2 bài cuối trang 1 bị đẩy sang đầu trang 2 — bạn thấy **lặp lại đúng bài vừa đọc**!',
      visibleNodes: ['client', 'api', 'db'],
      highlight: ['client', 'db'],
      packets: [
        { from: 'db', to: 'api', type: 'event', label: '+2 bài mới chèn lên đầu danh sách' },
        { from: 'client', to: 'api', type: 'request', label: 'GET /posts?page=2&limit=10' },
        { from: 'api', to: 'client', type: 'error', label: 'Trùng 2 bài cuối của trang 1!' },
      ],
      metrics: { 'Khi chèn mới': 'Bị trùng bài cũ', 'Khi xóa bài': 'Bị nhảy sót bài' },
    },
    {
      title: 'Giải pháp: Cursor Pagination nhảy thẳng tới vị trí mốc bằng B-Tree Index',
      shortTitle: 'Cursor Index',
      phase: 'solution',
      body: 'Thay vì đếm số trang, Server trả kèm một chiếc "kẹp sách" gọi là `nextCursor` (mã hóa Base64 của bản ghi cuối trang). Lượt sau, Client gửi `?cursor=...&limit=20`; Database dùng `WHERE (created_at, id) < (?, ?) LIMIT 20` để nhảy thẳng trên cây Index trong **3 ms**, bất kể đang ở trang thứ 1 triệu!',
      callouts: [
        { kind: 'good', title: 'Nhanh đều mọi trang', text: 'Chi phí luôn là `O(log N)` nhờ B-Tree Index Seek, và dù có thêm 1.000 bài mới ở đầu danh sách, vị trí mốc của bạn vẫn không hề dịch chuyển.' },
      ],
      visibleNodes: ['client', 'gw', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'GET /v1/posts?cursor=eyJ0cyI6...&limit=20' },
        { from: 'gw', to: 'api', type: 'request', label: 'Decode opaque cursor' },
        { from: 'api', to: 'db', type: 'request', label: 'Index Seek LIMIT 20 (3 ms!)' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK { data, pageInfo: { nextCursor } }' },
      ],
      metrics: { 'Độ phức tạp': 'O(log N)', 'Độ trễ trang sâu': '≈ 3 ms', 'Trùng bài': '0%' },
    },
    {
      title: 'Chi tiết sống còn: Cặp khóa kép `(created_at, id)` chống trùng mili-giây',
      shortTitle: 'Tie-breaker',
      phase: 'setup',
      body: 'Trong giờ cao điểm Flash Sale, 50 giao dịch có thể có cùng `created_at` tới từng mili-giây. Nếu Cursor chỉ so sánh `WHERE created_at < ?`, toàn bộ giao dịch cùng mili-giây sẽ bị nhảy sót vĩnh viễn! Giải pháp: luôn ghép thêm khóa duy nhất `id` làm **tie-breaker** (`(created_at, id)`) và mã hóa Base64 thành chuỗi mờ (opaque).',
      visibleNodes: ['api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'api', to: 'db', type: 'request', label: 'WHERE (created_at, id) < (t1, 9042)' },
        { from: 'db', to: 'api', type: 'response', label: 'Trả đủ 20 dòng, không sót 1 dòng nào' },
      ],
      metrics: { 'Composite Index': '(created_at DESC, id DESC)', 'Opaque Cursor': 'Base64URL' },
    },
    {
      title: 'Lọc (Filtering), Sắp xếp (Sorting) và giới hạn trường (Sparse Fieldsets)',
      shortTitle: 'Filter & Sort',
      phase: 'solution',
      body: 'Đừng tạo hàng chục URL rời rạc như `/cheap-laptops`. Hãy dùng Query Params chuẩn hóa: `GET /v1/products?category=laptop&price[lte]=20000000&sort=-sold,price&fields=id,name,price`. Dấu `-` nghĩa là giảm dần (DESC). QUAN TRỌNG: Backend phải đối chiếu tên cột qua **Whitelist cố định** để chặn đứng SQL Injection!',
      visibleNodes: ['client', 'gw', 'api', 'db'],
      highlight: ['api'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'GET /v1/products?category=laptop&sort=-sold' },
        { from: 'api', to: 'db', type: 'request', label: 'Map Whitelist → ORDER BY sold_count DESC' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK (Chỉ trả đúng trường cần)' },
      ],
      metrics: { 'Chống SQLi': 'Whitelist cột sort', 'Giới hạn limit': 'Max 100 bản ghi' },
    },
    {
      title: 'Chuẩn hóa báo lỗi toàn công ty bằng RFC 9457 (Problem Details)',
      shortTitle: 'Lỗi RFC 9457',
      phase: 'solution',
      body: 'Chấm dứt cảnh mỗi dịch vụ trả một kiểu JSON lỗi (`{ err }`, `{ msg }`, `{ error_message }`). Chuẩn **RFC 9457** (thay thế RFC 7807) quy định header `Content-Type: application/problem+json` với 5 trường tiêu chuẩn: `type`, `title`, `status`, `detail`, `instance` cùng `traceId` để tra log và mảng `errors` cho từng ô nhập liệu.',
      callouts: [
        { kind: 'changed', title: '1 bộ parser cho cả hệ thống', text: 'Frontend chỉ cần viết duy nhất 1 hàm đọc lỗi RFC 9457 cho mọi API; CSKH chỉ cần xin khách `traceId` là tìm ra nguyên nhân trong 5 giây.' },
      ],
      visibleNodes: ['client', 'gw', 'api', 'obs'],
      highlight: ['api', 'obs'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'POST /v1/orders (quantity: 0)' },
        { from: 'api', to: 'obs', type: 'event', label: 'Log chi tiết với traceId=req_01J9X' },
        { from: 'api', to: 'client', type: 'error', label: '422 application/problem+json' },
      ],
      metrics: { 'Content-Type': 'application/problem+json', 'Truy vết': 'traceId' },
    },
    {
      title: 'API Versioning (`/v1` → `/v2`) và lộ trình khai tử an toàn',
      shortTitle: 'Versioning',
      phase: 'solution',
      body: 'Thêm trường mới vào JSON là **Non-breaking** (giữ nguyên `/v1`). Nhưng xóa trường, đổi tên hoặc đổi kiểu dữ liệu (`"50000"` → `50000`) là **Breaking Change** — sẽ làm crash ngay Mobile App cũ! Khi buộc phải lên `/v2`, hãy giữ `/v1` song song và trả header `Deprecation: true` + `Sunset` báo trước ngày ngừng.',
      visibleNodes: ['client', 'gw', 'api'],
      highlight: ['gw'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'GET /v1/orders (App bản cũ)' },
        { from: 'gw', to: 'client', type: 'response', label: '200 OK + Deprecation: true + Sunset' },
      ],
      metrics: { 'Non-breaking': 'Thêm field mới', 'Breaking': 'Đổi kiểu / Xóa field' },
    },
    {
      title: 'Quy trình Contract-First với OpenAPI 3.1 (Swagger)',
      shortTitle: 'OpenAPI Spec',
      phase: 'setup',
      body: 'Thay vì Backend code xong mới gửi ảnh chụp Postman cho Frontend, cả hai cùng chốt file `openapi.yaml` trước. Từ 1 nguồn chân lý duy nhất đó, CI tự động sinh **Mock Server** cho FE làm song song, sinh **TypeScript/Swift SDK** chuẩn kiểu, và tự động kiểm tra phát hiện Breaking Change trước khi merge code!',
      callouts: [
        { kind: 'good', title: 'Tăng tốc gấp 3 lần', text: 'Frontend, Mobile, Backend và QA làm việc song song ngay ngày đầu tiên mà không phải ngồi chờ nhau code xong.' },
      ],
      visibleNodes: ['client', 'openapi', 'gw', 'api'],
      highlight: ['openapi', 'gw'],
      packets: [
        { from: 'openapi', to: 'gw', type: 'event', label: 'Nạp hợp đồng openapi.yaml' },
        { from: 'gw', to: 'api', type: 'request', label: 'Chỉ cho qua request khớp schema' },
      ],
      metrics: { 'Nguồn chân lý': 'openapi.yaml (OAS 3.1)', 'Breaking Check': 'Tự động trên CI' },
    },
    {
      title: 'Tổng kết: API chuyên nghiệp là API "không bao giờ gây bất ngờ"',
      shortTitle: 'Tổng kết API',
      phase: 'recap',
      body: 'Một API đẳng cấp kết hợp 4 trụ cột: phân trang đúng bài toán (Cursor cho Feed lớn, Offset cho bảng Admin nhỏ), bộ lọc Whitelist chống SQLi, chuẩn lỗi RFC 9457 kèm `traceId`, và hợp đồng OpenAPI bảo vệ tương thích ngược.',
      visibleNodes: ['client', 'openapi', 'gw', 'api', 'obs', 'db'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'GET /v2/feed?cursor=...&limit=20' },
        { from: 'gw', to: 'api', type: 'request', label: 'Validated by OpenAPI' },
        { from: 'api', to: 'db', type: 'request', label: 'Index Seek 3 ms' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK' },
      ],
      metrics: { 'Độ tin cậy': 'Chuẩn Enterprise', 'Sự cố Breaking': '≈ 0' },
    },
  ],
  theory: {
    intro:
      'Biết đặt tên URL kiểu REST mới là bước khởi đầu. Để thiết kế API phục vụ hàng triệu người dùng, hàng chục team Frontend/Mobile cùng lúc mà Database không nghẽn cổ chai và App cũ không bao giờ crash, bạn cần làm chủ 5 tiêu chuẩn công nghiệp dưới đây.',
    beginnerAnalogy: {
      headline: 'Offset giống "đếm lại từ trang 1 cuốn sách", còn Cursor giống "kẹp chiếc bookmark"!',
      story:
        '- Hãy tưởng tượng bạn đang đọc một bộ tiểu thuyết dày 5.000 trang và muốn đọc tiếp từ trang 4.001.\n- **Cách Offset (`OFFSET 4000`)**: Mỗi sáng mở sách ra, bạn lật lại từ **trang 1**, đếm từng tờ `1, 2, 3... 4000` rồi mới đọc trang 4001! Nếu tối qua nhà xuất bản vừa kẹp thêm 2 trang phụ lục vào đầu sách, sáng nay bạn đếm tới 4000 sẽ phải **đọc trùng lại 2 trang cũ**.\n- **Cách Cursor (`cursor=chuong_42_dong_10`)**: Bạn kẹp một **chiếc thẻ đánh dấu trang (bookmark)** ngay dòng cuối vừa đọc. Hôm sau bạn mở thẳng tới đúng vị trí kẹp thẻ trong 1 giây, bất chấp phía trước có ai chèn thêm bao nhiêu trang đi nữa!\n- Còn **RFC 9457 Problem Details** giống như **phiếu từ chối hồ sơ mẫu chuẩn quốc gia**: ghi rõ mã lỗi, tiêu đề, sai ở ô nào, và mã biên nhận (`traceId`) để mọi quầy giao dịch nói chung một ngôn ngữ.\n- Và **OpenAPI Specification** chính là **bản vẽ kỹ thuật có chữ ký hai bên** giữa chủ nhà (FE/Mobile) và đội thi công (BE) trước khi đổ bê tông.',
      mapping: [
        { realLife: 'Đếm lại từng tờ từ trang 1 đến trang 4000 mỗi lần đọc', techConcept: 'Offset Pagination (`?offset=4000&limit=20`)', meaning: 'Dễ nhảy tới số trang bất kỳ, nhưng càng sâu càng chậm `O(Offset)` và dễ trùng/sót bài.' },
        { realLife: 'Kẹp chiếc bookmark vào đúng dòng cuối cùng vừa đọc', techConcept: 'Cursor / Keyset Pagination (`?cursor=...`)', meaning: 'Truy vấn ổn định `O(log N)` nhờ B-Tree Index, không bao giờ trùng hay sót bài.' },
        { realLife: 'Phiếu báo lỗi hồ sơ theo biểu mẫu chuẩn thống nhất', techConcept: 'RFC 9457 (`application/problem+json`)', meaning: 'Cấu trúc lỗi đồng nhất toàn hệ thống, máy đọc được và có `traceId` truy vết nhanh.' },
        { realLife: 'Bản vẽ kỹ thuật ký kết trước khi xây nhà', techConcept: 'OpenAPI 3.1 (Contract-First)', meaning: 'Hợp đồng API chính xác giúp sinh Mock Server, SDK tự động và chặn Breaking Change.' },
        { realLife: 'Thông báo đổi số nhà dán trước cửa 12 tháng', techConcept: 'Versioning + `Deprecation` / `Sunset` Header', meaning: 'Cho đối tác và App cũ đủ thời gian nâng cấp sang `/v2` mà không bị gián đoạn.' },
      ],
    },
    sections: [
      {
        heading: '1. So sánh chuyên sâu: Offset Pagination vs Cursor (Keyset) Pagination',
        paragraphs: [
          'Chọn sai kỹ thuật phân trang là một trong những lỗi phổ biến nhất khiến PostgreSQL/MySQL sập CPU ở quy mô vài triệu bản ghi. Hãy nhìn vào sự khác biệt bản chất ngay ở câu SQL thực thi bên dưới:',
        ],
        table: {
          headers: ['Tiêu chí', 'Offset Pagination (`?page=500&limit=20`)', 'Cursor Pagination (`?cursor=eyJ...&limit=20`)'],
          rows: [
            ['Câu SQL thực thi', '`SELECT ... ORDER BY id DESC LIMIT 20 OFFSET 9980`', '`SELECT ... WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20`'],
            ['Hiệu năng trang sâu', 'Tụt dốc tuyến tính `O(Offset + Limit)`, quét rồi vứt bỏ', 'Nhanh ổn định `O(log N)` nhờ B-Tree Index Seek'],
            ['Khi có dòng mới chèn/xóa', 'Bị **trùng bản ghi** (khi chèn) hoặc **bỏ sót** (khi xóa)', 'Nhất quán tuyệt đối, không lặp lại dữ liệu đã xem'],
            ['Nhảy thẳng tới "Trang 7"', 'Hỗ trợ dễ dàng, đếm được tổng số trang', 'Không nhảy trang tùy ý (chỉ đi Next / Previous)'],
            ['Ứng dụng phù hợp nhất', 'Trang Admin CMS, bảng kế toán ít biến động (< 50 nghìn dòng)', 'Bảng tin mạng xã hội (TikTok, Facebook), lịch sử giao dịch ví, chat'],
          ],
        },
        bullets: [
          'Luôn ép giới hạn tối đa cho `limit` (ví dụ mặc định 20, tối đa 100). Nếu cho client truyền `limit=1000000`, chỉ 1 request duy nhất có thể hút cạn RAM của server (lỗi OWASP API4: Unrestricted Resource Consumption).',
          'Để biết còn trang tiếp theo (`hasMore`) mà không cần chạy câu `SELECT COUNT(*)` đắt đỏ trên bảng 50 triệu dòng, hãy truy vấn **`LIMIT (limit + 1)`** (ví dụ lấy 21 dòng): nếu DB trả đủ 21 dòng nghĩa là `hasMore = true`, sau đó chỉ trả 20 dòng đầu cho client!',
        ],
      },
      {
        heading: '2. Chuẩn báo lỗi quốc tế RFC 9457 (Problem Details for HTTP APIs)',
        paragraphs: [
          'Ra mắt năm 2023 để kế thừa và chuẩn hóa lại RFC 7807, **RFC 9457** định nghĩa một khung báo lỗi JSON thống nhất với header `Content-Type: application/problem+json`. Thay vì để Frontend phải kiểm tra chuỗi tiếng Việt (rất dễ gãy khi đổi câu chữ), RFC 9457 tách bạch `type` (mã định danh ổn định cho máy đọc) khỏi `title` và `detail` (mô tả cho con người):',
        ],
        code: {
          language: 'json',
          caption: 'HTTP/1.1 422 Unprocessable Content — Content-Type: application/problem+json',
          content: `{
  "type": "https://api.shop.vn/errors/validation-failed",
  "title": "Dữ liệu đầu vào không hợp lệ",
  "status": 422,
  "detail": "Có 2 trường cần kiểm tra lại trước khi tạo đơn hàng.",
  "instance": "/v1/orders",
  "traceId": "req_01J9X7K2M4P8",
  "errors": [
    {
      "field": "phone",
      "code": "INVALID_FORMAT",
      "message": "Số điện thoại Việt Nam phải gồm 10 chữ số."
    },
    {
      "field": "quantity",
      "code": "OUT_OF_RANGE",
      "message": "Số lượng đặt tối thiểu là 1 và tối đa là 50."
    }
  ]
}`,
        },
        bullets: [
          '`type`: URI duy nhất định danh loại lỗi (có thể trỏ tới trang tài liệu giải thích cách sửa lỗi đó).',
          '`status`: Lặp lại chính xác HTTP Status Code (`400`, `403`, `409`, `422`, `500`) giúp log và proxy đọc nhanh.',
          '`traceId` (extension member): Chuỗi Correlation ID duy nhất cho từng request, giúp SRE tìm ngay đúng dòng log lỗi giữa hàng triệu log trên Datadog/ELK.',
        ],
      },
      {
        heading: '3. Quy ước Filtering, Sorting & Sparse Fieldsets sạch và an toàn',
        paragraphs: [
          'Một API danh sách chuyên nghiệp cho phép Client lọc, sắp xếp và chọn đúng trường cần thiết mà không cần đẻ ra thêm endpoint mới:',
        ],
        bullets: [
          '**Filtering**: Dùng tên trường trực tiếp cho so sánh bằng (`?status=PAID&category=laptop`) và toán tử trong ngoặc vuông cho khoảng giá trị (`?price[gte]=5000000&price[lte]=20000000`).',
          '**Sorting**: Dùng 1 tham số `sort` cách nhau bởi dấu phẩy, dấu `-` là giảm dần (`?sort=-created_at,price`). Backend bắt buộc ánh xạ qua bảng **Whitelist cột hợp lệ** — không bao giờ nối thẳng chuỗi từ URL vào câu `ORDER BY`!',
          '**Sparse Fieldsets**: Cho phép client chỉ lấy các trường cần thiết (`?fields=id,name,thumbnailUrl`) để giảm băng thông trên mạng 4G mà chưa cần dựng hẳn GraphQL.',
        ],
      },
      {
        heading: '4. API Versioning & Quy trình Contract-First với OpenAPI 3.1',
        paragraphs: [
          'API là một hợp đồng dài hạn với người tiêu dùng bên ngoài (đặc biệt là Mobile App — hàng trăm nghìn người dùng có thể không cập nhật App trong suốt 6–12 tháng). Mọi thay đổi API đều phải phân loại rạch ròi thành 2 nhóm:',
        ],
        table: {
          headers: ['Loại thay đổi', 'Ví dụ cụ thể', 'Có cần tăng `/v2` không?'],
          rows: [
            ['Non-breaking (Tương thích ngược)', 'Thêm field tùy chọn mới vào response, thêm endpoint mới, thêm query param không bắt buộc', 'Không — giữ nguyên `/v1`'],
            ['Breaking (Phá vỡ tương thích)', 'Xóa field cũ, đổi tên field (`price` → `priceVnd`), đổi kiểu dữ liệu (`"100"` → `100`), thêm field bắt buộc mới vào request', 'Bắt buộc lên `/v2` (hoặc chạy lộ trình Deprecation)'],
          ],
        },
        code: {
          language: 'yaml',
          caption: 'Trích đoạn hợp đồng OpenAPI 3.1 (openapi.yaml) định nghĩa phân trang Cursor và lỗi RFC 9457',
          content: `openapi: 3.1.0
info:
  title: Wallet Transactions API
  version: 1.0.0
paths:
  /v1/transactions:
    get:
      summary: Lấy lịch sử giao dịch theo Cursor Pagination
      parameters:
        - name: cursor
          in: query
          schema: { type: string }
        - name: limit
          in: query
          schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
      responses:
        "200":
          description: Thành công
        "400":
          description: Tham số không hợp lệ (RFC 9457)
          content:
            application/problem+json:
              schema:
                type: object
                required: [type, title, status, detail]`,
        },
      },
      {
        heading: '5. Quy trình từng bước thiết kế Validation 422, Bộ lọc/Phân trang & Tiến hóa API không phá App cũ',
        paragraphs: [
          'Khi một API đi vào vận hành thực tế, thay đổi là điều chắc chắn xảy ra: thêm trường nhập liệu mới, bổ sung bộ lọc hoặc chỉnh cấu trúc dữ liệu. Nếu sửa theo cảm tính, chỉ một thay đổi nhỏ trên server cũng có thể làm crash hàng trăm nghìn thiết bị Mobile App cũ chưa kịp cập nhật.',
          'Hãy áp dụng quy trình thiết kế **4 bước liên hoàn** dưới đây cho mọi tính năng mới và mọi lần nâng cấp API: (1) Thiết kế lỗi validation chi tiết từng ô bằng `422` + `errors[]`, (2) Khóa quy tắc Filter/Sort/Cursor an toàn, (3) Phân loại Breaking vs Non-Breaking, và (4) Chạy lộ trình Expand–Contract khi đổi cấu trúc.',
        ],
        bullets: [
          '**Bước 1 — Thiết kế Field-Level Validation (`422` + RFC 9457 `errors[]`)**: Gom toàn bộ lỗi đầu vào trong 1 phản hồi duy nhất thay vì báo lẻ từng ô. Mỗi phần tử ghi rõ `field` (đường dẫn như `items[0].quantity`), `code` (mã máy đọc), `rejectedValue` (ẩn nếu là mật khẩu/token) và `message` để UI tô đỏ đúng ô.',
          '**Bước 2 — Chốt quy tắc Filter, Sort & Cursor Pagination**: Khai báo rõ kiểu dữ liệu, toán tử cho phép (`[gte]`, `[lte]`), giá trị mặc định và trần `limit` (tối đa `100`). Mọi tham số `sort` đi qua bảng Whitelist cố định, còn Cursor luôn gắn khóa kép `(sort_col, id)` để lọc + sắp xếp không bao giờ sót dòng.',
          '**Bước 3 — Đối chiếu ma trận Breaking vs Non-Breaking trước khi merge**: Kiểm tra mọi thay đổi trên `/v1` theo bảng bên dưới (và chạy tự động bằng `oasdiff` trên CI). Chỉ phát hành thẳng trên `/v1` khi chắc chắn 100% tương thích ngược với bản App cũ nhất đang lưu hành.',
          '**Bước 4 — Đổi cấu trúc an toàn bằng mẫu Expand–Contract**: Thêm trường mới song song với trường cũ (*Expand*), phát hành App mới đọc trường mới kèm header `Deprecation` + `Sunset`, theo dõi traffic dùng trường cũ giảm về gần 0% rồi mới gỡ bỏ hoặc tách hẳn sang `/v2` (*Contract*).',
        ],
        table: {
          headers: ['Thay đổi trên API', 'Phân loại', 'Tác động tới Mobile App / Client cũ', 'Cách xử lý an toàn'],
          rows: [
            ['Thêm field optional mới vào Response (`loyaltyPoints`)', 'Non-Breaking', 'An toàn — Client chuẩn bỏ qua trường lạ chưa biết', 'Phát hành thẳng trên `/v1`'],
            ['Thêm Query Param không bắt buộc (`?channel=APP`)', 'Non-Breaking', 'An toàn — Server áp dụng giá trị mặc định cho bản cũ', 'Khai báo rõ `default` trong OpenAPI spec'],
            ['Đổi kiểu dữ liệu (`"50000"` string → `50000` number)', '**Breaking**', 'App Swift/Kotlin/Java crash ngay lúc giải mã JSON', 'Thêm field mới (`amountVnd`), giữ nguyên field cũ'],
            ['Xóa field hoặc đổi tên (`price` → `priceVnd`)', '**Breaking**', 'Màn hình cũ hiển thị rỗng hoặc văng lỗi null', 'Expand–Contract: trả song song 2 trường rồi `Sunset`'],
            ['Đổi tên hoặc xóa giá trị Enum cũ (`PENDING` → `WAITING`)', '**Breaking**', 'Nhánh `switch/case` ở App cũ không nhận diện được', 'Giữ nguyên giá trị cũ trên `/v1`, chỉ đổi trên `/v2`'],
            ['Thêm giá trị Enum mới vào Response (`PARTIAL_REFUND`)', '**Cẩn trọng**', 'App cũ có thể lỗi nếu quên viết nhánh `default`', 'Quy định Client luôn có nhánh `UNKNOWN` fallback'],
            ['Đổi trường Request từ `optional` sang `required`', '**Breaking**', 'Toàn bộ request từ App cũ bị từ chối `422` hàng loạt', 'Đặt giá trị mặc định ở Server hoặc mở `/v2`'],
            ['Siết chặt rule validation (`maxLength` 200 → 50)', '**Breaking**', 'Dữ liệu từng hợp lệ trên bản cũ bỗng bị từ chối', 'Chỉ nới lỏng trên `/v1`; siết chặt phải thông báo trước'],
          ],
        },
        code: {
          language: 'http',
          caption: 'Mẫu chuẩn HTTP 422 Unprocessable Entity (RFC 9457) trả lỗi chi tiết nhiều trường trong 1 lượt',
          content: `# Trả đủ toàn bộ lỗi từng trường (nested object + mảng + lỗi nghiệp vụ) kèm traceId
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/problem+json
X-Trace-Id: req_01J9Y4M8K2Q7

{
  "type": "https://api.shop.vn/errors/validation-failed",
  "title": "Dữ liệu tạo đơn hàng không hợp lệ",
  "status": 422,
  "detail": "Phát hiện 3 trường sai quy tắc đầu vào. Xem chi tiết trong mảng errors.",
  "instance": "/v1/orders",
  "traceId": "req_01J9Y4M8K2Q7",
  "errors": [
    {
      "field": "recipient.phone",
      "code": "INVALID_PHONE_FORMAT",
      "rejectedValue": "090123",
      "message": "Số điện thoại phải gồm đúng 10 chữ số bắt đầu bằng 0."
    },
    {
      "field": "items[0].quantity",
      "code": "OUT_OF_RANGE",
      "rejectedValue": 120,
      "message": "Số lượng mỗi sản phẩm phải nằm trong khoảng 1 đến 50."
    },
    {
      "field": "voucherCode",
      "code": "VOUCHER_EXPIRED",
      "rejectedValue": "SALE1010",
      "message": "Mã giảm giá đã hết hạn vào 23:59 ngày 10/10/2026."
    }
  ]
}`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Cursor bị trùng mốc thời gian `created_at` tới từng mili-giây',
        scenario: 'Trong đêm săn sale, 80 đơn hàng được tạo trong cùng 1 mili-giây (`2026-11-11T00:00:00.123Z`). Nếu câu truy vấn chỉ viết `WHERE created_at < ?`, toàn bộ 79 đơn còn lại cùng mili-giây đó sẽ biến mất khỏi kết quả!',
        impact: 'Khách hàng không thấy đơn đã đặt hoặc job đồng bộ kế toán bị hụt dữ liệu âm thầm mà không hề báo lỗi.',
        mitigation: 'Luôn thiết kế **Composite Tie-breaker** gồm cột sắp xếp + khóa chính duy nhất: `(created_at, id)` kết hợp Composite Index tương ứng trên DB, và mã hóa Base64URL thành opaque cursor.',
      },
      {
        title: 'Lỗ hổng SQL Injection tinh vi ẩn trong tham số `sort` và `filter`',
        scenario: 'Lập trình viên dùng ORM hay Parameterized Query cho `WHERE`, nhưng lại nối chuỗi trực tiếp tham số `?sort=` vào `ORDER BY ${req.query.sort}` vì SQL không cho đặt dấu `?` làm tên cột.',
        impact: 'Kẻ tấn công truyền `?sort=(CASE WHEN (SELECT 1)=1 THEN price ELSE id END)` để khai thác Blind SQL Injection và trích xuất toàn bộ dữ liệu mật.',
        mitigation: 'Xây dựng một bảng **Whitelist ánh xạ cứng** (`const SORT_MAP = { price: "p.price_vnd", sold: "p.sold_count" }`). Bất kỳ giá trị nào không nằm trong `SORT_MAP` lập tức trả về `400 Bad Request` theo chuẩn RFC 9457.',
      },
      {
        title: 'Lộ thông tin mật (Stack Trace, câu SQL) trong response lỗi ở môi trường Production',
        scenario: 'Khi Database gặp lỗi khóa ngoại, Backend đẩy nguyên thông điệp ngoại lệ `ERROR: duplicate key value violates unique constraint "users_email_key"` vào trường `detail` của RFC 9457.',
        impact: 'Lộ tên bảng, tên cột, phiên bản Database và cấu trúc nội bộ cho kẻ tấn công dò lỗ hổng (Information Disclosure).',
        mitigation: 'Trên Production, mọi lỗi `5xx` chỉ trả thông điệp chung an toàn (`"Hệ thống đang bận, vui lòng thử lại sau."`) kèm `traceId`. Chi tiết stack trace chỉ được ghi vào hệ thống log nội bộ gắn đúng `traceId` đó.',
      },
      {
        title: 'Chạy `SELECT COUNT(*)` cho mọi trang làm sập bảng 50 triệu dòng',
        scenario: 'Dù đã chuyển sang Cursor Pagination nhanh 3 ms, Frontend vẫn đòi hiển thị "Tổng cộng: 48.291.023 kết quả" nên Backend chạy thêm 1 câu `COUNT(*)` ở mỗi lần cuộn trang.',
        impact: 'PostgreSQL phải quét hàng chục triệu dòng để đếm chính xác, tốn 4 giây CPU ở mỗi request, phá hủy hoàn toàn lợi ích của Cursor Pagination!',
        mitigation: 'Dùng kỹ thuật **`LIMIT (limit + 1)`** để tính `hasMore` mà không cần đếm tổng. Nếu thật sự cần hiển thị con số tổng ước lượng, hãy đọc từ cache hoặc bảng thống kê ước lượng (`reltuples` / counter bất đồng bộ).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phối hợp hợp đồng API giữa Backend và Frontend',
        junior: 'Backend tự code xong rồi gửi vài ảnh chụp Postman qua chat; mỗi lần sửa tên trường lại quên báo khiến App crash trên Staging lẫn Production.',
        senior: 'Áp dụng **Contract-First với OpenAPI 3.1**: viết & review `openapi.yaml` trước, sinh Mock Server + TypeScript SDK tự động và chạy `oasdiff` trên CI để chặn mọi Breaking Change chưa được duyệt.',
      },
      {
        topic: 'Thiết kế định dạng báo lỗi API',
        junior: 'Mỗi controller tự bịa 1 kiểu JSON lỗi khác nhau (`{ msg }`, `{ error }`, `{ code: -1 }`) và hay trả `200 OK` cho lỗi validation.',
        senior: 'Dùng 1 Exception Handler tập trung trả chuẩn **RFC 9457** (`application/problem+json`) kèm `status` đúng ngữ nghĩa, `errors[]` chi tiết từng field và `traceId` liên kết trực tiếp với log server.',
      },
      {
        topic: 'Quản lý vòng đời phiên bản API',
        junior: 'Sửa trực tiếp kiểu dữ liệu trên `/v1` vì "chỉ đổi nhẹ cho đẹp", làm 300.000 người dùng iOS/Android bản cũ bị văng app hàng loạt.',
        senior: 'Ưu tiên **API Evolution** (chỉ thêm trường mới, giữ nguyên trường cũ); khi bắt buộc phá vỡ tương thích mới mở `/v2`, gửi header `Deprecation` + `Sunset`, theo dõi tỷ lệ traffic `/v1` về gần 0% rồi mới tắt.',
      },
    ],
    myths: [
      {
        myth: 'Cursor Pagination luôn tốt hơn Offset Pagination trong mọi tình huống.',
        truth:
          'Không! Nếu kế toán cần mở trang Admin 300 hóa đơn, nhảy thẳng từ Trang 1 sang Trang 12 và xem tổng số trang, Offset Pagination lại đơn giản và đúng nhu cầu hơn nhiều. Hãy chọn theo quy mô và tính biến động của dữ liệu.',
      },
      {
        myth: 'Để lộ `?last_id=50&last_time=2026-10-01` làm cursor rõ ràng hơn mã hóa Base64.',
        truth:
          'Để lộ cấu trúc cursor khiến Client tự ý lắp ghép hoặc phụ thuộc vào tên cột Database bên trong. Đóng gói cursor thành **opaque string** (Base64URL) giúp Backend tự do thay đổi cách sắp xếp hoặc bổ sung trường mốc sau này mà không phá vỡ Client.',
      },
      {
        myth: 'Thêm một field mới vào JSON response là Breaking Change nên phải lên `/v2`.',
        truth:
          'Thêm field mới (optional) vào JSON response là **Non-breaking Change** theo quy tắc Tolerant Reader (client bỏ qua các trường lạ chưa biết). Chỉ xóa field, đổi tên hoặc đổi kiểu dữ liệu mới là Breaking Change.',
      },
    ],
    references: [
      { label: 'RFC 9457 — Problem Details for HTTP APIs', url: 'https://datatracker.ietf.org/doc/html/rfc9457' },
      { label: 'OpenAPI Specification 3.1.0', url: 'https://spec.openapis.org/oas/v3.1.0' },
      { label: 'Use The Index, Luke — No Offset (Keyset Pagination)', url: 'https://use-the-index-luke.com/no-offset' },
      { label: 'RFC 8594 — The Sunset HTTP Response Header Field', url: 'https://datatracker.ietf.org/doc/html/rfc8594' },
    ],
  },
  realWorld: [
    {
      app: 'TikTok & Facebook News Feed',
      tag: 'Cursor Pagination',
      title: 'Vì sao bạn cuộn TikTok cả tiếng đồng hồ vẫn mượt mà và không lặp video cũ?',
      story:
        'Mỗi giây có hàng chục nghìn video mới được đăng tải và thuật toán gợi ý thay đổi liên tục. Nếu dùng phân trang `page=1, 2, 3`, chỉ sau 30 giây danh sách bị dịch chuyển khiến video bạn vừa lướt qua lại hiện lên lần nữa, đồng thời câu `OFFSET` sâu làm sập cụm lưu trữ. TikTok và Facebook đều sử dụng **Opaque Cursor** gắn với mốc dữ liệu đã xem để trả trang tiếp theo trong vài mili-giây không bao giờ lặp.',
      takeaway: 'Mọi giao diện cuộn vô tận (Infinite Scroll) trên dữ liệu biến động mạnh bắt buộc phải dùng Cursor Pagination.',
    },
    {
      app: 'MoMo & ZaloPay Merchant API',
      tag: 'Versioning & Sunset',
      title: 'Duy trì song song `/v1` và `/v2` cho hàng trăm nghìn cửa hàng đối tác',
      story:
        'Khi cổng thanh toán cần nâng cấp cấu trúc giao dịch (ví dụ tách riêng phí sàn, đa voucher và hoàn tiền từng phần), họ không thể bắt hàng chục nghìn doanh nghiệp sửa code trong một đêm. Đội ngũ API mở mới phiên bản `/v2`, cam kết giữ `/v1` ổn định thêm 12–18 tháng và trả kèm header cảnh báo `Deprecation` + `Sunset` cùng thông báo qua cổng đối tác để mọi bên di chuyển êm ái.',
      takeaway: 'API là một lời hứa dài hạn — Breaking Change không báo trước sẽ phá hủy uy tín của cả nền tảng.',
    },
    {
      app: 'Stripe & GitHub OpenAPI Ecosystem',
      tag: 'Contract-First',
      title: 'Tự động sinh SDK cho 8 ngôn ngữ từ duy nhất 1 file OpenAPI Specification',
      story:
        'Thay vì viết tay tài liệu Wiki (luôn bị lỗi thời sau 2 tuần) và tự code SDK riêng cho Node.js, Python, Go, Java, PHP..., cả Stripe lẫn GitHub đều phát hành file **OpenAPI Specification** chuẩn xác từng trường dữ liệu và mã lỗi. Mọi tài liệu tương tác, bộ kiểm thử hợp đồng và thư viện SDK đều được sinh tự động từ nguồn chân lý duy nhất đó.',
      takeaway: 'Đầu tư 30 phút viết chuẩn file `openapi.yaml` trước khi code giúp tiết kiệm hàng trăm giờ sửa lỗi tích hợp về sau.',
    },
  ],
  lab: {
    folderPath: 'labs/m4-02-pagination',
    summary: 'Thực hành quan sát Cursor Pagination và Versioning header ngoài đời thực trên GitHub API bằng Windows PowerShell (`curl.exe`), tự mã hóa/giải mã Opaque Cursor và kiểm chứng bản đặc tả OpenAPI 3.1 + RFC 9457.',
    tools: ['Windows PowerShell', 'curl.exe', 'Swagger Editor (editor.swagger.io)'],
    steps: [
      {
        title: 'Bước 1: Quan sát Pagination Link Header & API Version trên GitHub API',
        instruction: 'Dùng `curl.exe -I` gọi endpoint danh sách commit của repo `nodejs/node` với `per_page=5` và chú ý các header `link`, `x-github-api-version` và `x-ratelimit-remaining`.',
        command: 'curl.exe -I "https://api.github.com/repos/nodejs/node/commits?per_page=5"',
        expectedOutput: 'HTTP/2 200\ncontent-type: application/json; charset=utf-8\nx-github-api-version: 2022-11-28\nx-ratelimit-limit: 60\nx-ratelimit-remaining: 59\nlink: <https://api.github.com/repositories/27193779/commits?per_page=5&page=2>; rel="next", <https://api.github.com/repositories/27193779/commits?per_page=5&page=8420>; rel="last"',
        tip: 'Chú ý GitHub dùng Header Versioning (`X-GitHub-Api-Version: 2022-11-28`) thay vì nhét `/v2` lên URL!',
      },
      {
        title: 'Bước 2: Tự tạo và giải mã một Opaque Cursor (Base64) trên PowerShell',
        instruction: 'Thử đóng gói mốc `(createdAt, id)` thành chuỗi Base64 opaque giống hệt cách Backend sinh `nextCursor` trả về cho Mobile App.',
        command: '[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(\'{"ts":"2026-10-02T08:15:00Z","id":"tx_9042"}\'))',
        expectedOutput: 'eyJ0cyI6IjIwMjYtMTAtMDJUMDg6MTU6MDBaIiwiaWQiOiJ0eF85MDQyIn0=',
        tip: 'Trên production, thường dùng Base64URL (thay `+/` bằng `-_` và bỏ `=`) để chuỗi cursor an toàn tuyệt đối trên URL mà không cần percent-encoding.',
      },
      {
        title: 'Bước 3: Gửi thử truy vấn lỗi và quan sát cấu trúc JSON lỗi từ GitHub API',
        instruction: 'Gọi tới một repo không tồn tại bằng `curl.exe -i` để xem cách một API lớn trả đúng HTTP Status `404` kèm `documentation_url` tương tự tinh thần trường `type` trong RFC 9457.',
        command: 'curl.exe -i "https://api.github.com/repos/nodejs/khong-ton-tai-99999"',
        expectedOutput: 'HTTP/2 404\ncontent-type: application/json; charset=utf-8\n\n{\n  "message": "Not Found",\n  "documentation_url": "https://docs.github.com/rest",\n  "status": "404"\n}',
      },
      {
        title: 'Bước 4: Kiểm chứng bản đặc tả OpenAPI 3.1 kèm mẫu lỗi RFC 9457',
        instruction: 'Mở `https://editor.swagger.io` trên trình duyệt, dán đoạn `openapi.yaml` ở phần Lý thuyết (Tab ②) vào và bổ sung thêm tham số `status` (`enum: [SUCCESS, FAILED]`) cùng mẫu response `422` chuẩn `application/problem+json`.',
        expectedOutput: 'Swagger UI bên phải hiển thị đầy đủ bảng tham số có giới hạn `1..100`, dropdown `status` và ví dụ JSON lỗi chuẩn RFC 9457 không báo lỗi cú pháp YAML.',
      },
    ],
    reflectionQuestions: [
      'Tại sao `nextCursor` nên được mã hóa thành chuỗi mờ (opaque Base64URL) thay vì để lộ trực tiếp `?last_created_at=...&last_id=...` trên URL?',
      'Làm sao Backend biết còn trang tiếp theo (`hasMore: true/false`) trong Cursor Pagination mà KHÔNG cần chạy câu `SELECT COUNT(*)` đắt đỏ?',
      'Nếu Mobile App bản cũ đang có 500.000 người chưa cập nhật, bạn sẽ lên kế hoạch từng bước ra sao khi muốn đổi tên trường `price` thành `priceVnd`?',
    ],
  },
  quiz: [
    {
      id: 'm4-02-q1',
      kind: 'single',
      prompt: 'Tại sao `OFFSET 500000 LIMIT 20` trở nên cực kỳ chậm trên các bảng dữ liệu hàng triệu dòng?',
      options: [
        'Vì giao thức HTTP và API Gateway không hỗ trợ truyền tham số số lớn hơn 100.000 trong Query String',
        'Vì Database vẫn phải duyệt và sắp xếp đủ 500.020 dòng rồi mới bỏ qua 500.000 dòng đầu',
        'Vì trình duyệt và JSON tốn nhiều CPU để giải mã mảng trang sâu',
        'Vì câu lệnh `OFFSET` buộc Database khóa toàn bộ bảng (Table Lock) suốt quá trình thực thi truy vấn',
      ],
      correctIndex: 1,
      explanation: 'Offset Pagination có độ phức tạp tăng tuyến tính theo độ sâu trang `O(Offset + Limit)` vì Database không thể nhảy qua hàng trăm nghìn dòng mà không đếm chúng.',
    },
    {
      id: 'm4-02-q2',
      kind: 'single',
      prompt: 'Header `Content-Type` chính thức của định dạng báo lỗi chuẩn RFC 9457 (Problem Details) là gì?',
      options: [
        '`application/vnd.problem+json`',
        '`application/error+json`',
        '`application/problem+json`',
        '`application/json+error-detail`',
      ],
      correctIndex: 2,
      explanation: 'RFC 9457 quy định media type chuẩn là `application/problem+json` (hoặc `application/problem+xml`) để client nhận diện ngay cấu trúc Problem Details.',
    },
    {
      id: 'm4-02-q3',
      kind: 'incident',
      context: 'Ứng dụng tin tức của bạn đang phân trang bằng `?page=1&limit=10` sắp xếp bài mới nhất lên đầu. Giờ cao điểm mỗi phút tòa soạn đăng 5 bài mới. Độc giả kéo sang trang 2 phản ánh liên tục thấy lặp lại 3–4 bài vừa đọc ở cuối trang 1.',
      prompt: 'Giải pháp kiến trúc chuẩn nhất để giải quyết triệt để hiện tượng này là gì?',
      options: [
        'Tăng kích thước `limit` lên 1.000 bài mỗi lần tải để độc giả đọc tại trang 1 mà không cần chuyển trang',
        'Chuyển sang Cursor Pagination theo cặp `(published_at, id)` có đánh Composite Index',
        'Bật `Cache-Control: max-age=300` để đóng băng danh sách trên CDN',
        'Đổi phương thức API danh sách từ `GET` sang `POST` kèm khóa `Idempotency-Key` để chống trả trùng bài',
      ],
      correctIndex: 1,
      explanation: 'Cursor Pagination neo chặt vào bản ghi cuối cùng mà độc giả đã thấy (`(published_at, id) < cursor`), nên dù có bao nhiêu bài mới chèn lên đầu danh sách, trang kế tiếp vẫn nối liền mạch không bao giờ lặp.',
    },
    {
      id: 'm4-02-q4',
      kind: 'incident',
      context: 'Trong đợt Flash Sale 12.12, hệ thống đồng bộ đơn hàng dùng Cursor Pagination chỉ dựa trên duy nhất cột `created_at` (`WHERE created_at < :lastCreatedAt`). Kết thúc sự kiện, bộ phận kế toán phát hiện bị thiếu 42 đơn hàng dù không có lỗi 500 nào trong log!',
      prompt: 'Nguyên nhân gốc rễ của việc thiếu 42 đơn hàng là gì?',
      options: [
        'Do mã hóa Base64URL của chuỗi cursor tự động cắt ngắn phần mili-giây khi truyền qua tham số URL',
        'Nhiều đơn cùng `created_at` bị điều kiện `<` bỏ sót → cần dùng khóa kép `(created_at, id)`',
        'Do câu lệnh SQL thiếu `SELECT COUNT(*)` nên Database không tính đúng tổng số dòng cần quét mỗi trang',
        'Do thiếu header `Sunset` khiến client đọc lẫn giữa hai phiên bản',
      ],
      correctIndex: 1,
      explanation: '`created_at` không phải giá trị duy nhất khi có lưu lượng đồng thời cao. Bắt buộc phải kết hợp thêm cột duy nhất `id` thành `(created_at, id)` làm tie-breaker để thứ tự sắp xếp là duy nhất tuyệt đối.',
    },
    {
      id: 'm4-02-q5',
      kind: 'single',
      prompt: 'Thay đổi nào sau đây được coi là **Breaking Change** (phá vỡ tương thích ngược, đòi hỏi cân nhắc tăng version `/v2`)?',
      options: [
        'Thêm một trường tùy chọn mới `loyaltyPoints` vào cuối đối tượng JSON response hiện tại',
        'Đổi kiểu dữ liệu trường `amount` từ số `50000` sang chuỗi `"50,000 VND"`',
        'Bổ sung thêm một endpoint hoàn toàn mới `GET /v1/coupons` song song với các API hiện có',
        'Tối ưu Composite Index và viết lại câu SQL bên trong Server mà giữ nguyên cấu trúc JSON',
      ],
      correctIndex: 1,
      explanation: 'Đổi kiểu dữ liệu của trường đang tồn tại sẽ khiến các client gõ kiểu chặt (Swift, Kotlin, Java, TypeScript) bị lỗi giải mã JSON và crash ngay lập tức. Thêm field mới hay endpoint mới là Non-breaking.',
    },
    {
      id: 'm4-02-q6',
      kind: 'single',
      prompt: 'Lợi ích lớn nhất của quy trình thiết kế API **Contract-First** với OpenAPI 3.1 là gì?',
      options: [
        'Tự động sinh cấu trúc bảng quan hệ trên PostgreSQL và thay thế hoàn toàn công cụ migration Database',
        'Chốt hợp đồng API trước khi code để FE/BE/QA làm song song, tự sinh SDK và chặn Breaking Change',
        'Bổ sung mã hóa gói tin JSON nhằm thay thế hoàn toàn TLS/HTTPS',
        'Tự động chuyển đổi mọi REST endpoint sang GraphQL để loại bỏ nhu cầu thiết kế phân trang và mã lỗi',
      ],
      correctIndex: 1,
      explanation: 'File `openapi.yaml` đóng vai trò nguồn chân lý duy nhất (Single Source of Truth) giúp các đội làm việc song song và loại bỏ sai lệch giữa tài liệu với code thực tế.',
    },
  ],
  interview: [
    {
      question: 'Trong Cursor Pagination, nếu người dùng muốn sắp xếp theo giá sản phẩm (`sort=price`) chứ không phải theo thời gian, làm sao tránh bỏ sót những sản phẩm có giá bằng nhau?',
      answer:
        'Ta vẫn áp dụng nguyên tắc **Composite Tie-breaker**: ghép cột sắp xếp với khóa chính duy nhất `id`: `ORDER BY price ASC, id ASC` và điều kiện `WHERE (price, id) > (:lastPrice, :lastId)`. Đồng thời tạo Composite Index `(price, id)` trên Database để tận dụng Index Seek `O(log N)`. Cả 2 giá trị `(lastPrice, lastId)` đều được đóng gói trong chuỗi Base64URL opaque cursor.',
    },
    {
      question: 'Tại sao nhiều kỹ sư dùng mẹo `LIMIT (limit + 1)` trong Cursor Pagination thay vì trả về `totalCount` chính xác?',
      answer:
        'Trên bảng hàng chục triệu dòng, câu lệnh `SELECT COUNT(*) WHERE ...` buộc Database phải quét rất nhiều trang chỉ mục (Index Scan) tốn hàng trăm mili-giây đến vài giây ở mỗi lần cuộn trang. Truy vấn thừa đúng 1 dòng (`limit + 1`) gần như miễn phí về chi phí DB, đủ để xác định chính xác cờ `hasMore: true/false` cho giao diện Infinite Scroll mà giữ độ trễ dưới 5 ms.',
    },
    {
      question: 'Khi bắt buộc phải đổi tên trường `price` thành `priceVnd` trên API đang có 500.000 người dùng Mobile App bản cũ, bạn thực hiện lộ trình di chuyển an toàn như thế nào?',
      answer:
        'Áp dụng mô hình **Expand and Contract** thay vì cắt đột ngột: (1) Bước Expand: thêm trường mới `priceVnd` song song với `price` ngay trên `/v1` (Non-breaking); (2) Phát hành bản Mobile App mới đọc `priceVnd`; (3) Theo dõi analytics/header phiên bản App cho tới khi lượng người dùng bản cũ giảm về gần 0% (hoặc áp dụng Force Update theo chính sách); (4) Nếu là public API, mở `/v2` chỉ còn `priceVnd` và gắn header `Deprecation` + `Sunset` cho `/v1` trước 6–12 tháng rồi mới gỡ bỏ.',
    },
  ],
  deliverable: {
    title: 'Thiết kế đặc tả cho API `GET /v1/transactions` kèm mẫu lỗi RFC 9457',
    brief: `Bạn thiết kế API xem lịch sử giao dịch cho một ví điện tử có 50 triệu dòng giao dịch:
1) Đề xuất thiết kế URL + Query Params hỗ trợ **Cursor Pagination**, lọc theo trạng thái (\`SUCCESS\`, \`FAILED\`) và khoảng thời gian (\`from\`, \`to\`), sắp xếp mới nhất trước.
2) Viết mẫu JSON response \`200 OK\` (có \`data\` và \`pageInfo\` chứa \`nextCursor\`, \`hasMore\`) kèm giải thích ngắn cách tính \`hasMore\` không dùng \`COUNT(*)\`.
3) Viết mẫu JSON lỗi \`400 Bad Request\` chuẩn **RFC 9457** (ghi đúng \`Content-Type\`) khi client truyền \`limit=500\` vượt ngưỡng tối đa 100.
4) Nêu 1 câu SQL + Composite Index tương ứng ở Database để đảm bảo không trùng/sót giao dịch cùng mili-giây.`,
    rubric: [
      '30% Thiết kế đúng Cursor Pagination (`cursor`, `limit`, `nextCursor`, `hasMore`) kèm mẹo `LIMIT (limit + 1)` thay vì Offset + `COUNT(*)`',
      '30% Mẫu lỗi chuẩn RFC 9457 (`type`, `title`, `status`, `detail`, `instance`, `traceId`, `errors`) kèm đúng `Content-Type: application/problem+json`',
      '20% Câu SQL Keyset có tie-breaker `(created_at, id)` và định nghĩa Composite Index chuẩn xác',
      '20% Quy ước lọc/giới hạn `limit` tối đa (1..100) rõ ràng, sạch sẽ và an toàn',
    ],
    sampleSolution: `**1) Request chuẩn:**
\`GET /v1/transactions?status=SUCCESS&from=2026-10-01T00:00:00Z&to=2026-10-31T23:59:59Z&limit=20&cursor=eyJ0cyI6IjIwMjYtMTAtMDJUMDg6MjA6MDBaIiwiaWQiOiJ0eF85OSJ9\`

**2) Response \`200 OK\` (dùng mẹo \`LIMIT 21\` để biết \`hasMore\` mà không cần \`COUNT(*)\`):**
\`\`\`json
{
  "data": [
    {
      "id": "tx_98",
      "amountVnd": 150000,
      "status": "SUCCESS",
      "createdAt": "2026-10-02T08:15:00.123Z"
    }
  ],
  "pageInfo": {
    "nextCursor": "eyJ0cyI6IjIwMjYtMTAtMDJUMDg6MTU6MDAuMTIzWiIsImlkIjoidHhfOTgifQ",
    "hasMore": true
  }
}
\`\`\`

**3) Response lỗi \`400 Bad Request\` (\`Content-Type: application/problem+json\`):**
\`\`\`json
{
  "type": "https://api.wallet.vn/errors/invalid-query-param",
  "title": "Tham số truy vấn không hợp lệ",
  "status": 400,
  "detail": "Giá trị limit không được vượt quá giới hạn cho phép là 100.",
  "instance": "/v1/transactions",
  "traceId": "req_01J9X7K2M4",
  "errors": [
    {
      "field": "limit",
      "code": "MAX_EXCEEDED",
      "message": "limit phải là số nguyên từ 1 đến 100."
    }
  ]
}
\`\`\`

**4) SQL Keyset & Composite Index chống sót giao dịch cùng mili-giây:**
\`\`\`sql
CREATE INDEX idx_tx_user_status_created_id
  ON transactions (user_id, status, created_at DESC, id DESC);

SELECT id, amount_vnd, status, created_at
FROM transactions
WHERE user_id = :userId
  AND status = :status
  AND (created_at, id) < (:lastCreatedAt, :lastId)
ORDER BY created_at DESC, id DESC
LIMIT 21;
\`\`\``,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Khi nào bạn chọn giữ nguyên `/v1` và mở rộng thêm trường, còn khi nào bạn quyết định cắt hẳn sang `/v2`?',
      expectedPoints: 'Ưu tiên **API Evolution (mở rộng không phá vỡ)** trên `/v1` càng lâu càng tốt (chỉ thêm trường mới, giữ nguyên trường cũ ở trạng thái deprecated) vì duy trì song song nhiều version tốn gấp đôi chi phí kiểm thử, tài liệu và sửa lỗi. Chỉ mở `/v2` khi có thay đổi mô hình dữ liệu cốt lõi hoặc ngữ nghĩa bắt buộc phá vỡ tương thích ngược, kèm header `Deprecation` và `Sunset`.',
    },
    {
      role: 'Security Lead',
      question: 'Trong response lỗi RFC 9457 ở môi trường Production, có nên đưa `stackTrace` hoặc câu SQL lỗi vào trường `detail` để Frontend dễ debug không? Và tham số `?sort=` có rủi ro bảo mật gì?',
      expectedPoints: 'TUYỆT ĐỐI KHÔNG đưa stack trace, tên bảng DB hay phiên bản framework vào `detail` trên Production vì đó là lỗ hổng Information Disclosure; chỉ trả thông điệp an toàn kèm `traceId` để kỹ sư nội bộ tra log trên ELK/Datadog. Còn với `?sort=`, không bao giờ nối trực tiếp vào `ORDER BY` mà phải ánh xạ qua Whitelist cố định để chặn đứng SQL Injection.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Cơ sở dữ liệu PostgreSQL bỗng nhiên tăng vọt CPU lên 95% mỗi tối dù lượng người dùng không tăng nhiều. Log truy vấn chậm ghi nhận rất nhiều lệnh `OFFSET 200000 LIMIT 50` và `SELECT COUNT(*)` từ một đối tác đang crawl dữ liệu. Bạn xử lý nóng và lâu dài thế nào?',
      expectedPoints: 'Xử lý nóng: áp Rate Limit theo đối tác ở API Gateway và chặn cứng trần `offset` (ví dụ từ chối nếu `offset > 10000`) hoặc giới hạn `limit <= 100`. Xử lý lâu dài: chuyển endpoint sang **Cursor Pagination** với Composite Index `(created_at, id)`, bỏ `COUNT(*)` bằng kỹ thuật `LIMIT (limit + 1)` và bổ sung cảnh báo Slow Query trên dashboard SRE.',
    },
  ],
};
