import type { Lesson } from '../../types';

export const m4_01_rest: Lesson = {
  slug: 'm4-01-rest',
  module: 4,
  order: 1,
  code: '4.1',
  title: 'REST đúng nghĩa',
  subtitle: 'Hiểu trọn vẹn kiến trúc REST từ gốc rễ: URL là danh từ đại diện tài nguyên, HTTP Method làm động từ, tính Safe/Idempotent, Stateless để mở rộng ngang và thang đo Richardson.',
  minutes: 22,
  level: 'beginner',
  simulator: 'http-builder',
  practicalGoal: {
    goal: 'Sau bài học này, bạn sẽ tự tin thiết kế bộ REST API chuẩn công nghiệp (Richardson Level 2) sạch sẽ, dễ hiểu với cả đồng đội lẫn hạ tầng CDN/Load Balancer, và nhận diện ngay các lỗi thiết kế kiểu "RPC trá hình" đang âm thầm gây lỗi trong dự án.',
    applications: [
      {
        situation: 'Thiết kế API mới cho tính năng giỏ hàng, đơn hàng hoặc thanh toán cùng team Frontend/Mobile',
        howYouUseIt: 'Đặt URL theo danh từ số nhiều (`/v1/orders`, `/v1/orders/{id}/items`), dùng đúng `GET/POST/PATCH/DELETE` và trả đúng Status Code (`201`, `204`, `409`) để FE đoán được hành vi ngay mà không phải hỏi đi hỏi lại.',
      },
      {
        situation: 'Review Pull Request hoặc audit hệ thống legacy đang có endpoint như `GET /api/cancelOrder?id=123`',
        howYouUseIt: 'Chỉ ra ngay rủi ro vi phạm tính Safe của HTTP `GET` (trình duyệt prefetch hay bot quét qua sẽ tự hủy đơn) và đề xuất chuyển thành `POST /v1/orders/123/cancellations`.',
      },
      {
        situation: 'Chuẩn bị hạ tầng tăng tốc mùa Flash Sale 11.11 bằng CDN và Auto-scaling nhiều máy chủ',
        howYouUseIt: 'Giữ API hoàn toàn Stateless (xác thực qua token mỗi request, không lưu session trong RAM từng server) và tách đúng `GET` cho đọc dữ liệu để Cloudflare/CDN tự động cache mà không cần cấu hình vá víu.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend / Mobile Developer', 'QA / API Tester', 'Solution Architect'],
  },
  outcomes: [
    'Phân biệt dứt khoát API "kiểu RPC trá hình" (`/createOrder`, `/deleteUser`) với thiết kế RESTful chuẩn mực theo Roy Fielding',
    'Thiết kế đúng đường dẫn tài nguyên lồng nhau (`/v1/orders/123/items`), chọn đúng HTTP Method (`GET/POST/PUT/PATCH/DELETE`) và Status Code tương ứng',
    'Giải thích tường tận tính Safe, Idempotent và Stateless giúp hệ thống chịu lỗi retry mạng và mở rộng ngang mượt mà',
    'Đánh giá đúng 4 cấp độ của Richardson Maturity Model và biết khi nào nên dừng ở Level 2 hay tiến lên Level 3 (HATEOAS)',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client App', sublabel: 'Web / Mobile', x: 130, y: 235 },
    { id: 'cdn', kind: 'cdn', label: 'CDN / Cache', sublabel: 'Cache GET chuẩn', x: 310, y: 115 },
    { id: 'lb', kind: 'lb', label: 'Load Balancer', sublabel: 'Chia tải Stateless', x: 420, y: 265 },
    { id: 'api1', kind: 'server', label: 'API Server #1', sublabel: 'REST Endpoints', x: 670, y: 125 },
    { id: 'api2', kind: 'server', label: 'API Server #2', sublabel: 'REST Endpoints', x: 670, y: 355 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'orders & items', x: 870, y: 235 },
  ],
  edges: [
    { from: 'client', to: 'cdn', label: 'GET cacheable', dashed: true },
    { from: 'cdn', to: 'lb', label: 'Cache Miss', dashed: true },
    { from: 'client', to: 'lb', label: 'HTTP Method + URI' },
    { from: 'lb', to: 'api1', label: 'Request #1' },
    { from: 'lb', to: 'api2', label: 'Request #2' },
    { from: 'api1', to: 'db', label: 'CRUD' },
    { from: 'api2', to: 'db', label: 'CRUD' },
  ],
  steps: [
    {
      title: 'Vấn đề: API "chắp vá" nhét hết động từ vào URL và mọi thứ đều POST 200 OK',
      shortTitle: 'API chắp vá',
      phase: 'problem',
      body: 'Nhiều dự án mới bắt đầu viết URL theo thói quen gọi hàm: `POST /api/getOrderList`, `POST /api/deleteOrderById`, lỗi cũng trả `200 OK` kèm `{ "ok": false }`. Hậu quả: 5 lập trình viên đặt 5 kiểu tên khác nhau, Frontend không đoán được quy ước, còn CDN/Proxy hoàn toàn bó tay không cache được!',
      callouts: [
        { kind: 'myth', title: 'Ngộ nhận kinh điển', text: 'Cứ trả về JSON qua HTTP không có nghĩa là RESTful — nhét động từ vào URL rồi gọi POST hết thực chất là RPC viết bằng HTTP.' },
      ],
      visibleNodes: ['client', 'api1'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'api1', type: 'request', label: 'POST /api/deleteOrder?id=123' },
        { from: 'api1', to: 'client', type: 'error', label: '200 OK { "ok": false, "err": "fail" }' },
      ],
      metrics: { 'Tính nhất quán': 'Rất thấp', 'Cache HTTP': 'Không thể cache' },
    },
    {
      title: 'Bước 1 — Tư duy Tài nguyên (Resource): URL chỉ là DANH TỪ số nhiều',
      shortTitle: 'Tài nguyên',
      phase: 'setup',
      body: 'Trong REST, bạn không nghĩ về "hàm" trước mà hãy nghĩ về **vật thể dữ liệu (Resource)** đang nằm trên server: đơn hàng là `/v1/orders`, một đơn hàng cụ thể là `/v1/orders/123`. URL đóng vai trò như **địa chỉ nhà cố định** — dùng chữ thường, dấu gạch ngang (`order-items`) và tuyệt đối không chứa động từ.',
      visibleNodes: ['client', 'lb', 'api1', 'db'],
      highlight: ['api1', 'db'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'Địa chỉ tài nguyên: /v1/orders/123' },
        { from: 'lb', to: 'api1', type: 'event', label: 'Định danh duy nhất bản ghi #123' },
      ],
      metrics: { 'Tập hợp': '/v1/orders', 'Đơn lẻ': '/v1/orders/123' },
    },
    {
      title: 'Bước 2 — Để HTTP Method làm ĐỘNG TỪ và Status Code làm KẾT QUẢ',
      shortTitle: 'HTTP Methods',
      phase: 'solution',
      body: 'Khi URL đã là danh từ, HTTP sẵn sàng cung cấp bộ động từ chuẩn toàn cầu: `GET` (đọc), `POST` (tạo mới → `201 Created` + header `Location`), `PUT` (thay toàn bộ), `PATCH` (sửa một phần), `DELETE` (xóa → `204 No Content`). Không cần tự bịa thêm tên hàm nào nữa!',
      callouts: [
        { kind: 'good', title: 'Đẹp và rõ ràng', text: 'Nhìn `POST /v1/orders` → `201 Created` là bất kỳ lập trình viên hay công cụ tự động nào trên thế giới cũng hiểu ngay ý nghĩa.' },
      ],
      visibleNodes: ['client', 'lb', 'api1', 'db'],
      highlight: ['api1'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'POST /v1/orders' },
        { from: 'lb', to: 'api1', type: 'request', label: 'Tạo đơn mới' },
        { from: 'api1', to: 'db', type: 'event', label: 'INSERT order #123' },
        { from: 'api1', to: 'client', type: 'response', label: '201 Created + Location: /v1/orders/123' },
      ],
      metrics: { 'Method': 'POST /v1/orders', 'Status chuẩn': '201 Created' },
    },
    {
      title: 'Bước 3 — Tài nguyên lồng nhau thể hiện quan hệ cha – con tự nhiên',
      shortTitle: 'Quan hệ con',
      phase: 'solution',
      body: 'Một đơn hàng sở hữu nhiều món hàng (`items`). Thay vì `/getItemsByOrderId?id=123`, REST mô tả trực tiếp cây sở hữu trên URL: `GET /v1/orders/123/items` để xem danh sách món và `POST /v1/orders/123/items` để thêm món vào đơn đó. Quy tắc vàng: chỉ lồng tối đa 2 cấp để URL không dài lê thê.',
      visibleNodes: ['client', 'lb', 'api1', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /v1/orders/123/items' },
        { from: 'lb', to: 'api1', type: 'request', label: 'Đọc các món thuộc đơn 123' },
        { from: 'api1', to: 'db', type: 'request', label: 'SELECT * WHERE order_id = 123' },
        { from: 'api1', to: 'client', type: 'response', label: '200 OK [ { sku, qty } ]' },
      ],
      metrics: { 'Độ sâu tối ưu': '≤ 2 cấp lồng', 'Tính tự mô tả': 'Rất cao' },
    },
    {
      title: 'Bước 4 — Hiểu sâu Safe & Idempotent để chống thảm họa khi mạng lag',
      shortTitle: 'Safe & Idemp',
      phase: 'solution',
      body: '**Safe** nghĩa là chỉ đọc, không sửa dữ liệu (`GET`, `HEAD`). **Idempotent** nghĩa là gọi 1 lần hay 5 lần liên tiếp, trạng thái cuối trên server vẫn y hệt (`GET`, `PUT`, `DELETE`). Riêng `POST` **không** Idempotent — bấm 2 lần sẽ tạo 2 đơn hàng nếu không có `Idempotency-Key`!',
      callouts: [
        { kind: 'key', title: 'Cấm kỵ tuyệt đối', text: 'KHÔNG BAO GIỜ dùng `GET` để xóa hay sửa dữ liệu (như `GET /orders/123/cancel`). Trình duyệt prefetch hoặc Googlebot lỡ quét qua sẽ phá sạch dữ liệu!' },
      ],
      visibleNodes: ['client', 'lb', 'api1', 'db'],
      highlight: ['client', 'api1'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'DELETE /v1/orders/123 (lần 1)' },
        { from: 'client', to: 'lb', type: 'request', label: 'DELETE /v1/orders/123 (retry lần 2)' },
        { from: 'api1', to: 'client', type: 'response', label: 'Trạng thái cuối: đơn #123 vẫn đã xóa' },
      ],
      metrics: { 'GET': 'Safe + Idempotent', 'PUT / DELETE': 'Idempotent', 'POST': 'Không Idempotent' },
    },
    {
      title: 'Bước 5 — Stateless: Request nào cũng tự mang đủ giấy tờ tùy thân',
      shortTitle: 'Stateless',
      phase: 'solution',
      body: 'Trong REST chuẩn, Server **không** lưu trạng thái phiên làm việc của khách trong RAM riêng của nó. Mọi request đều đính kèm `Authorization: Bearer <token>` và đủ tham số cần thiết. Nhờ vậy Load Balancer gửi Request #1 vào `API Server #1`, Request #2 vào `API Server #2` đều chạy trơn tru!',
      callouts: [
        { kind: 'changed', title: 'Chìa khóa Auto-scaling', text: 'Khi Flash Sale tăng tải gấp 10×, bạn bật thêm 50 server mới là chúng phục vụ được ngay tức thì, không cần Sticky Session!' },
      ],
      visibleNodes: ['client', 'lb', 'api1', 'api2', 'db'],
      highlight: ['lb', 'api1', 'api2'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /v1/orders/123 + Bearer Token' },
        { from: 'lb', to: 'api2', type: 'request', label: 'Đẩy sang Server #2 bất kỳ' },
        { from: 'api2', to: 'db', type: 'request', label: 'Đọc dữ liệu đơn #123' },
        { from: 'api2', to: 'client', type: 'response', label: '200 OK' },
      ],
      metrics: { 'Mở rộng ngang': 'Thêm server tức thì', 'Sticky Session': 'Không cần' },
    },
    {
      title: 'Bước 6 — Lợi ích vàng từ chuẩn REST: CDN tự động Cache các GET request',
      shortTitle: 'Cache & CDN',
      phase: 'solution',
      body: 'Vì bạn dùng đúng `GET /v1/products/42` (thay vì `POST /getProduct`), tầng `CDN / Cache` ở biên hiểu ngay đây là truy vấn chỉ đọc an toàn. Khi server trả kèm `Cache-Control: public, max-age=60` và `ETag`, 10.000 người xem cùng sản phẩm chỉ tốn đúng 1 lần gọi về Origin Server!',
      visibleNodes: ['client', 'cdn', 'lb', 'api1'],
      highlight: ['cdn'],
      packets: [
        { from: 'client', to: 'cdn', type: 'request', label: 'GET /v1/products/42' },
        { from: 'cdn', to: 'client', type: 'response', label: '200 OK (Cache HIT — 12 ms!)' },
      ],
      metrics: { 'Tải Origin giảm': 'Tới 95%', 'Độ trễ CDN': '≈ 12 ms' },
    },
    {
      title: 'Bước 7 — Thang đo Richardson (Level 0 → Level 3 HATEOAS)',
      shortTitle: 'Thang L0 → L3',
      phase: 'setup',
      body: 'Leonard Richardson chia độ chuẩn REST làm 4 bậc: **Level 0** (1 URL, tất cả đều POST), **Level 1** (chia Resource URI nhưng vẫn hay dùng POST), **Level 2** (Resource + HTTP Method + Status Code — chuẩn công nghiệp phổ biến nhất), và **Level 3 (HATEOAS)** trả thêm `_links` gợi ý hành động tiếp theo hợp lệ.',
      visibleNodes: ['client', 'lb', 'api1'],
      highlight: ['client', 'api1'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /v1/orders/123' },
        { from: 'api1', to: 'client', type: 'response', label: '200 OK { status, _links: { pay, cancel } }' },
      ],
      metrics: { 'Chuẩn thực tế': 'Level 2 (95% dự án)', 'Mức tối đa': 'Level 3 (HATEOAS)' },
    },
    {
      title: 'Tổng kết: REST chuẩn là "ngôn ngữ chung" của toàn bộ hệ sinh thái Web',
      shortTitle: 'Tổng kết REST',
      phase: 'recap',
      body: 'Khi bạn tuân thủ 4 trụ cột: URL danh từ số nhiều, HTTP Method + Status Code đúng ngữ nghĩa, Stateless và Cacheable — thì trình duyệt, CDN, Load Balancer, Swagger và đồng đội đều lập tức hiểu API của bạn mà không cần giải thích dài dòng.',
      visibleNodes: ['client', 'cdn', 'lb', 'api1', 'api2', 'db'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'PATCH /v1/orders/123 { address }' },
        { from: 'lb', to: 'api1', type: 'request', label: 'Cập nhật địa chỉ' },
        { from: 'api1', to: 'client', type: 'response', label: '200 OK' },
      ],
      metrics: { 'Chuẩn mục tiêu': 'REST Level 2', 'Thực hành ngay': 'HTTP Builder ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'REST (Representational State Transfer) được tiến sĩ Roy Fielding định nghĩa trong luận án tiến sĩ năm 2000 — không phải một thư viện hay giao thức mới, mà là một **phong cách kiến trúc (architectural style)** tận dụng tối đa 6 ràng buộc nền tảng của giao thức HTTP để xây dựng hệ thống phân tán sống bền vững hàng chục năm.',
    beginnerAnalogy: {
      headline: 'REST giống hệt cách giao dịch ở một Hệ thống Thư viện chuẩn hóa toàn quốc!',
      story:
        '- Hãy tưởng tượng mỗi kệ sách và cuốn sách đều có **mã định danh địa chỉ cố định** (`/books`, `/books/42`, `/books/42/reviews`). Bạn KHÔNG cần học thuộc hàng trăm câu thần chú khác nhau ở từng chi nhánh như "cho_toi_lay_sach_42_nhe".\n- Thay vào đó, mọi chi nhánh thư viện đều thống nhất **5 động tác chuẩn**:\n  - **Xem sách (`GET`)**: chỉ đọc, không làm thay đổi kệ sách; bạn xem 10 lần hay thủ thư photo sẵn bản sao để ngay quầy ngoài (`CDN Cache`) đều an toàn.\n  - **Nhập sách mới (`POST`)**: tạo cuốn sách mới, thủ thư cấp mã số riêng và dán phiếu báo (`201 Created`).\n  - **Đổi cả cuốn mới tinh (`PUT`)**: thay thế toàn bộ thông tin cuốn sách số 42.\n  - **Sửa lại trang bìa (`PATCH`)**: chỉ cập nhật đúng mục cần sửa.\n  - **Thanh lý sách (`DELETE`)**: bỏ cuốn sách đó khỏi kệ (`204 No Content`).\n- Tính **Stateless** nghĩa là mỗi lần đến quầy bạn đều cầm theo thẻ thư viện. Hôm nay gặp thủ thư A, 5 phút sau gặp thủ thư B, ai cũng phục vụ được ngay mà không cần nhớ chuyện cũ trong đầu!',
      mapping: [
        { realLife: 'Mã kệ và mã sách cố định (`/books/42`)', techConcept: 'Resource URI (Danh từ)', meaning: 'Định danh duy nhất tài nguyên cần thao tác, tách biệt hoàn toàn khỏi động từ hành động.' },
        { realLife: '5 động tác Xem / Nhập / Thay / Sửa / Xóa chuẩn hóa', techConcept: 'HTTP Methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`)', meaning: 'Thống nhất ngữ nghĩa hành vi, tính Safe và Idempotent cho cả client lẫn proxy.' },
        { realLife: 'Xuất trình thẻ thư viện ở mỗi lượt giao dịch', techConcept: 'Stateless (Phi trạng thái)', meaning: 'Server không giữ phiên trong RAM cục bộ, dễ nhân bản hàng trăm node khi tăng tải.' },
        { realLife: 'Kệ trưng bày bản sao sách hot ngay cửa ra vào', techConcept: 'Cacheability (`Cache-Control`, `ETag`)', meaning: 'CDN và trình duyệt lưu lại kết quả `GET` giúp giảm tải tới 90% cho máy chủ gốc.' },
        { realLife: 'Phiếu hướng dẫn "Sách này có thể gia hạn tại quầy 2"', techConcept: 'HATEOAS (`_links` — Level 3)', meaning: 'Response đính kèm đường dẫn gợi ý bước chuyển trạng thái hợp lệ kế tiếp.' },
      ],
    },
    sections: [
      {
        heading: '1. Sáu ràng buộc gốc của Roy Fielding — Tại sao REST được thiết kế như vậy?',
        paragraphs: [
          'Nhiều người lầm tưởng REST chỉ là "đặt tên URL đẹp". Trên thực tế, Roy Fielding đưa ra **6 ràng buộc kiến trúc** phối hợp chặt chẽ để giải quyết bài toán quy mô Internet (hàng tỷ thiết bị kết nối vào hàng triệu máy chủ độc lập):',
        ],
        bullets: [
          '**Client–Server**: Tách biệt giao diện người dùng (Web/iOS/Android) khỏi lưu trữ dữ liệu trên Server để hai phía tiến hóa độc lập nhau.',
          '**Stateless**: Mọi request từ Client phải chứa toàn bộ thông tin cần thiết để Server hiểu và xử lý (token, ngữ cảnh, tham số). Server không giữ session trong RAM riêng; dữ liệu nghiệp vụ (resource state) vẫn lưu bình thường trong Database/Redis dùng chung.',
          '**Cacheable**: Mọi response phải khai báo rõ ràng có được phép cache hay không (`Cache-Control`), giúp trình duyệt và CDN giảm tải ngoạn mục.',
          '**Uniform Interface (Giao diện đồng nhất)**: Trái tim của REST — gồm 4 quy tắc con: định danh tài nguyên qua URI, thao tác qua biểu diễn (JSON/XML), thông điệp tự mô tả (HTTP Method + Header + Status Code) và HATEOAS.',
          '**Layered System**: Client không cần biết mình đang nói chuyện trực tiếp với Origin Server hay đang đi qua CDN, WAF, Load Balancer, API Gateway ở giữa.',
          '**Code on Demand (tùy chọn)**: Server có thể gửi mã thực thi (như JavaScript) về cho Client mở rộng chức năng.',
        ],
      },
      {
        heading: '2. Bảng ánh xạ CRUD chuẩn REST, tính Safe & tính Idempotent',
        paragraphs: [
          'Trong mạng thực tế, gói tin có thể bị rớt giữa đường khiến Client không biết request đã tới Server hay chưa. Hiểu chính xác **Safe** (an toàn — không thay đổi dữ liệu) và **Idempotent** (lũy đẳng — gọi 1 lần hay 10 lần kết quả cuối trên server vẫn như nhau) giúp Load Balancer và SDK biết lệnh nào được phép tự động retry an toàn:',
        ],
        table: {
          headers: ['HTTP Method', 'Ví dụ URI', 'Ý nghĩa nghiệp vụ', 'Safe?', 'Idempotent?', 'Status Code chuẩn'],
          rows: [
            ['`GET`', '`/v1/orders/123`', 'Đọc chi tiết đơn 123', 'Có', 'Có', '`200 OK` / `404 Not Found`'],
            ['`HEAD`', '`/v1/orders/123`', 'Chỉ lấy Header (kiểm tra tồn tại / ETag)', 'Có', 'Có', '`200 OK` / `304 Not Modified`'],
            ['`POST`', '`/v1/orders`', 'Tạo mới 1 đơn hàng', 'Không', 'Không', '`201 Created` + `Location`'],
            ['`PUT`', '`/v1/orders/123`', 'Thay thế toàn bộ tài nguyên 123', 'Không', 'Có', '`200 OK` / `204 No Content`'],
            ['`PATCH`', '`/v1/orders/123`', 'Cập nhật một phần (ví dụ đổi địa chỉ)', 'Không', 'Tùy cách viết', '`200 OK`'],
            ['`DELETE`', '`/v1/orders/123`', 'Xóa tài nguyên 123', 'Không', 'Có', '`204 No Content` / `404`'],
          ],
        },
        bullets: [
          'Lưu ý tinh tế về `PATCH`: Nếu payload gán giá trị tuyệt đối (`{ "status": "CONFIRMED" }`) thì nó **Idempotent**; nhưng nếu payload là phép cộng dồn (`{ "op": "add", "delta": 10 }`) thì gọi 2 lần sẽ cộng 20 → **không Idempotent**!',
          'Với `POST` (như tạo thanh toán), để chống tạo trùng khi người dùng bấm đúp hoặc mạng lag retry, kỹ sư gắn thêm header `Idempotency-Key: <uuid>` để server nhận diện và chỉ thực thi đúng 1 lần.',
        ],
      },
      {
        heading: '3. Quy tắc đặt tên URI sạch sẽ & xử lý các hành động "phi CRUD"',
        paragraphs: [
          'Đặt tên URI nhất quán ngay từ ngày đầu giúp giảm 80% tranh cãi khi team phình to. Quy ước phổ biến tại Google, Stripe và GitHub gồm: dùng **danh từ số nhiều** (`/orders`, `/products`), dùng **chữ thường + gạch nối kebab-case** (`/order-items`), không có dấu gạch chéo thừa ở cuối (`/orders/` → `/orders`) và không nhét đuôi file (`.json`, `.php`).',
          'Khi gặp hành động nghiệp vụ phức tạp như "Hủy đơn hàng", "Hoàn tiền" hay "Chuyển khoản" — đừng gượng ép nhét vào `PATCH /orders/123 { status: "CANCELLED" }` vì thao tác hủy cần lý do hủy, hoàn kho và hoàn tiền. Thay vào đó, hãy **danh từ hóa hành động thành sub-resource sự kiện**: `POST /v1/orders/123/cancellations` hoặc `POST /v1/refunds`.',
        ],
        code: {
          language: 'http',
          caption: 'So sánh trực diện API kiểu RPC chắp vá vs REST Level 2 chuẩn công nghiệp',
          content: `# ❌ TRÁNH: RPC trá hình qua HTTP (mỗi hàm 1 kiểu, không cache được)
POST /api/getOrderDetail?id=ord_123
POST /api/createNewOrder
GET  /api/cancelOrder?id=ord_123          # CỰC NGUY HIỂM: GET làm thay đổi dữ liệu!
POST /api/updateOrderAddress

# ✅ CHUẨN: REST Level 2 (Danh từ + HTTP Method + Status Code)
GET    /v1/orders/ord_123                 # → 200 OK (+ Cache-Control / ETag)
POST   /v1/orders                         # → 201 Created + Location: /v1/orders/ord_123
GET    /v1/orders/ord_123/items           # → 200 OK (Quan hệ cha - con, sâu tối đa 2 cấp)
PATCH  /v1/orders/ord_123                 # → 200 OK (Body: { "shippingAddress": "..." })
POST   /v1/orders/ord_123/cancellations   # → 201 Created (Danh từ hóa hành động hủy đơn)
DELETE /v1/orders/ord_123                 # → 204 No Content`,
        },
      },
      {
        heading: '4. Thang đo trưởng thành Richardson (Level 0 → Level 3 HATEOAS)',
        paragraphs: [
          'Leonard Richardson phân chia mức độ trưởng thành của API HTTP thành 4 cấp độ. Trong thực tế sản xuất, **95% API công nghiệp hiện đại dừng ở Level 2** vì đạt điểm ngọt (sweet spot) giữa độ chuẩn mực, tốc độ phát triển và khả năng tận dụng hạ tầng HTTP:',
        ],
        table: {
          headers: ['Cấp độ', 'Tên gọi', 'Đặc trưng cốt lõi', 'Ví dụ thực tế'],
          rows: [
            ['Level 0', 'The Swamp of POX', '1 URL duy nhất, nhét mọi hành động vào body `POST`', '`POST /api` body `{ "action": "getOrder" }`'],
            ['Level 1', 'Resources', 'Tách từng tài nguyên có URI riêng, nhưng vẫn lạm dụng `POST`', '`POST /orders/123` cho cả đọc lẫn xóa'],
            ['Level 2', 'HTTP Verbs', 'Kết hợp đúng Resource URI + HTTP Method + Status Code chuẩn', '`GET /orders/123` → `200`, `DELETE /orders/123` → `204`'],
            ['Level 3', 'Hypermedia (HATEOAS)', 'Response đính kèm `_links` chỉ dẫn hành động hợp lệ kế tiếp', 'JSON chứa `_links: { pay, cancel }` tùy trạng thái đơn'],
          ],
        },
        code: {
          language: 'json',
          caption: 'Ví dụ response ở Richardson Level 3 (HATEOAS): khi đơn đang PENDING_PAYMENT thì có link pay & cancel',
          content: `{
  "id": "ord_123",
  "status": "PENDING_PAYMENT",
  "totalVnd": 450000,
  "_links": {
    "self":   { "href": "/v1/orders/ord_123", "method": "GET" },
    "items":  { "href": "/v1/orders/ord_123/items", "method": "GET" },
    "pay":    { "href": "/v1/orders/ord_123/payments", "method": "POST" },
    "cancel": { "href": "/v1/orders/ord_123/cancellations", "method": "POST" }
  }
}`,
        },
      },
      {
        heading: '5. Hướng dẫn từng bước đọc & rà soát trọn bộ bản đặc tả API (API Contract 6 phần)',
        paragraphs: [
          'Trước khi cả đội bắt đầu viết một dòng code nào, bản đặc tả API (API Contract) là thỏa thuận kỹ thuật giúp Frontend, Backend, QA và đội sản phẩm hiểu giống nhau 100%. Chỉ cần bỏ sót một quy ước nhỏ ở giai đoạn này là cả sprint có thể phải sửa lại giao diện lẫn kịch bản kiểm thử.',
          'Để rà soát nhanh và không bỏ lọt góc khuất nào, hãy đi chậm từ **Bước 1 → Bước 6** theo khung 6 phần chuẩn bên dưới. Mỗi bước tương ứng với một nhóm câu hỏi thực chiến bắt buộc phải chốt rõ trước khi ký duyệt hợp đồng API:',
        ],
        table: {
          headers: ['Bước rà soát', 'Hạng mục trong API Contract', 'Câu hỏi bắt buộc phải chốt rõ', 'Ví dụ chuẩn / Lỗi hay bỏ sót'],
          rows: [
            ['Bước 1', 'Endpoint & Resource Naming', 'URL có là danh từ số nhiều, đúng HTTP Method (`GET/POST/PATCH/DELETE`), đúng phiên bản `/v1` không?', 'Chuẩn: `POST /v1/orders`. Lỗi: `POST /api/createOrder`'],
            ['Bước 2', 'Auth & Permission Scope', 'Ai được phép gọi? Cần `Bearer JWT`, scope nào và có kiểm tra quyền sở hữu tài nguyên (IDOR) không?', 'Chuẩn: `orders:write`, chỉ chủ đơn hoặc `ADMIN` mới truy cập `ord_123`'],
            ['Bước 3', 'Request Params & Validation', 'Kiểu dữ liệu, `min/max`, `regex`, bắt buộc (`required`) hay tùy chọn (`optional`), khác gì `nullable`?', 'Chuẩn: `quantity` integer `1..50`; `note` optional ≠ `null`'],
            ['Bước 4', 'Success Response Schema', 'Trả `200`/`201`/`204`? Danh sách rỗng trả `[]` hay `null`? Thời gian dùng ISO-8601 UTC? Tiền tệ là số nguyên?', 'Chuẩn: `items: []` (KHÔNG trả `null` gây crash `.map()`), `totalVnd: 450000`'],
            ['Bước 5', 'HTTP & Business Error Codes', 'Mỗi lỗi nghiệp vụ ánh xạ HTTP Status nào, mã máy đọc `errorCode` nào và giao diện hiển thị ra sao?', '`409` + `VOUCHER_EXPIRED`; `422` + `INSUFFICIENT_BALANCE`'],
            ['Bước 6', 'Ràng buộc phi chức năng (NFR)', 'Timeout tối đa bao nhiêu giây? Rate Limit bao nhiêu req/phút? Có bắt buộc `Idempotency-Key` không?', 'Timeout `5s`, Rate Limit `60 req/phút/user`, bắt buộc `Idempotency-Key`'],
          ],
        },
        bullets: [
          '**Phân biệt `optional` và `nullable` (Bước 3)**: `optional` nghĩa là có thể bỏ hẳn key khỏi JSON; `nullable` nghĩa là được phép gửi `"voucherCode": null`. Nếu không chốt rõ, lệnh `PATCH` gửi `null` có thể xóa sạch dữ liệu cũ ngoài ý muốn.',
          '**Danh sách rỗng luôn trả `[]` thay vì `null` (Bước 4)**: Nếu server trả `"appliedVouchers": null`, ứng dụng Web/Mobile gọi `.length` hoặc `.map()` sẽ lập tức văng lỗi trắng màn hình.',
          '**Tách mã lỗi nghiệp vụ khỏi câu chữ hiển thị (Bước 5)**: Giao diện luôn rẽ nhánh theo mã ổn định như `INSUFFICIENT_BALANCE` hoặc `VOUCHER_EXPIRED`, không bao giờ so khớp chuỗi tiếng Việt dễ thay đổi.',
          '**Khóa chặt ràng buộc vận hành (Bước 6)**: Mọi API tạo đơn hàng hoặc giao dịch tiền bắt buộc ghi rõ `Idempotency-Key`, ngưỡng `Timeout` (ví dụ 5 giây) và `Rate Limit` để Client cấu hình retry an toàn.',
        ],
        code: {
          language: 'yaml',
          caption: 'Mẫu bản đặc tả API Contract 6 phần (rút gọn) — Chốt trước khi bắt đầu code',
          content: `# [Bước 1] Endpoint & Method: Danh từ số nhiều + POST tạo mới
endpoint: "POST /v1/orders"

# [Bước 2] Auth & Permission + [Bước 6] Idempotency & Ràng buộc phi chức năng
headers:
  Authorization: "Bearer <JWT> (scope: orders:write; check owner)"
  Idempotency-Key: "uuid-v4 (bắt buộc — lưu chống trùng 24 giờ)"
constraints:
  timeoutMs: 5000
  rateLimit: "60 requests / minute / user"

# [Bước 3] Request Body & Validation Rules
requestBody:
  items:       "array<object>, required, minItems=1, maxItems=20"
  voucherCode: "string | null, optional, regex=^[A-Z0-9]{4,12}$"
  note:        "string, optional (không nullable), maxLength=200"

# [Bước 4] Success Response Schema (201 Created + header Location)
response_201:
  id: "ord_9042"
  status: "PENDING_PAYMENT"
  totalVnd: 450000
  appliedVouchers: []             # Luôn trả mảng rỗng [], tuyệt đối không trả null
  createdAt: "2026-10-02T08:15:00Z"

# [Bước 5] Error Codes & Business Error Codes (ánh xạ hành vi UI)
errors:
  - http: 401
    code: "TOKEN_EXPIRED"
    uiAction: "Tự động refresh token hoặc mời đăng nhập lại"
  - http: 403
    code: "ORDER_FORBIDDEN"
    uiAction: "Báo không có quyền truy cập, KHÔNG đá đăng xuất"
  - http: 409
    code: "VOUCHER_EXPIRED"
    uiAction: "Gỡ mã giảm giá và giữ nguyên giỏ hàng để khách chọn lại"
  - http: 422
    code: "INSUFFICIENT_BALANCE"
    uiAction: "Gợi ý nạp thêm tiền hoặc đổi phương thức thanh toán"`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Bản đặc tả bỏ ngỏ quy ước `null` vs `[]` và thiếu mã lỗi nghiệp vụ cụ thể',
        scenario: 'Backend trả `"items": null` khi danh sách rỗng và gộp chung mọi lỗi nghiệp vụ (hết tồn kho, voucher hết hạn, thiếu số dư) về cùng một mã `400 Bad Request` kèm chuỗi chữ tự do.',
        impact: 'Web/Mobile App crash ngay khi gọi `.length` trên `null`, còn Frontend không thể hiển thị nút "Nạp thêm tiền" riêng cho lỗi thiếu số dư hay tự động gỡ mã giảm giá đã hết hạn.',
        mitigation: 'Rà soát đủ 6 phần API Contract trước khi code: mọi mảng rỗng bắt buộc trả `[]`, phân biệt rõ `optional` vs `nullable`, và thống nhất bảng mã lỗi nghiệp vụ (`INSUFFICIENT_BALANCE`, `VOUCHER_EXPIRED`, `OUT_OF_STOCK`) gắn liền hành vi giao diện.',
      },
      {
        title: 'Hành động nghiệp vụ phức tạp khó ép vào CRUD thuần (Chuyển tiền, Hủy đơn, Hoàn tiền)',
        scenario: 'Nghiệp vụ "Hủy đơn hàng" không đơn thuần là đổi 1 cột trạng thái, mà kéo theo hoàn tồn kho, tạo lệnh hoàn tiền và lưu vết lý do hủy của nhân viên/khách hàng.',
        impact: 'Nếu dùng chung `PATCH /v1/orders/123 { "status": "CANCELLED" }`, logic phân quyền hủy đơn sẽ rối tung với logic sửa địa chỉ giao hàng và khó mở rộng kiểm toán.',
        mitigation: 'Biến hành động thành **tài nguyên sự kiện (event sub-resource)**: `POST /v1/orders/123/cancellations` hoặc `POST /v1/transfers`. Cách này vừa giữ trọn vẹn chuẩn REST Level 2, vừa lưu lại bản ghi kiểm toán độc lập kèm trạng thái xử lý.',
      },
      {
        title: 'Lồng URL quá sâu phản ánh nguyên xi sơ đồ bảng SQL',
        scenario: 'Lập trình viên thiết kế URL dạng `GET /v1/users/1/shops/2/orders/3/items/4/discounts/5` để "đúng quan hệ khóa ngoại trong DB".',
        impact: 'URL dài ngoằng, khó bảo trì; khi `item_4` đã có mã định danh duy nhất toàn hệ thống, ép Client truyền đủ 4 ID cha gây rối rắm và dễ phát sinh lỗ hổng kiểm tra quyền sở hữu (IDOR) nếu quên xác minh từng tầng cha.',
        mitigation: 'Chỉ lồng **tối đa 2 cấp** (`/v1/orders/{orderId}/items`). Khi tài nguyên con đã có ID toàn cục duy nhất, cho phép truy cập phẳng như `GET /v1/order-items/{itemId}` kèm kiểm tra quyền truy cập ở tầng dịch vụ.',
      },
      {
        title: 'Nhầm lẫn giữa `401 Unauthorized` và `403 Forbidden`, hoặc trả `200 OK` cho lỗi',
        scenario: 'Backend trả `200 OK` kèm `{ "code": -1, "msg": "Không có quyền" }`, hoặc trả `401` khi người dùng đã đăng nhập nhưng không phải chủ đơn hàng.',
        impact: 'Trình quản lý token ở Frontend thấy `401` tưởng hết hạn phiên nên đá người dùng ra màn hình đăng nhập liên tục (infinite logout loop); còn hệ thống giám sát API Gateway thấy toàn `200 OK` nên không biết hệ thống đang lỗi!',
        mitigation: 'Dùng chuẩn HTTP Status: `401 Unauthorized` = chưa xác thực / token hết hạn (cần đăng nhập hoặc refresh token); `403 Forbidden` = đã biết bạn là ai nhưng bạn không đủ quyền thao tác tài nguyên này; `404` = không tìm thấy; `409 Conflict` = xung đột trạng thái nghiệp vụ (ví dụ hủy đơn đã giao).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết kế hành động "Hủy đơn hàng"',
        junior: 'Tạo endpoint `GET /api/cancelOrder?id=123` để tiện test trực tiếp trên thanh địa chỉ trình duyệt — vô tình mở cửa cho link prefetch hoặc bot quét làm hủy đơn hàng loạt!',
        senior: 'Tuyệt đối không làm thay đổi dữ liệu qua `GET`. Dùng `POST /v1/orders/123/cancellations` (kèm `Idempotency-Key`), kiểm tra trạng thái hợp lệ và trả `409 Conflict` nếu đơn đã chuyển sang giao vận.',
      },
      {
        topic: 'Phân biệt `PUT` và `PATCH` khi cập nhật hồ sơ người dùng',
        junior: 'Dùng `PUT /users/123` nhưng chỉ gửi `{ "phone": "0901234567" }`, khiến Backend tưởng các trường khác bị bỏ trống nên xóa trắng luôn tên, email và ảnh đại diện của khách!',
        senior: 'Dùng `PATCH /v1/users/123` cho cập nhật một phần (partial update). Chỉ dùng `PUT` khi Client gửi **toàn bộ bản ghi thay thế** (full replacement) và hành vi ghi đè toàn phần được thống nhất rõ trong đặc tả.',
      },
      {
        topic: 'Áp dụng HATEOAS (Richardson Level 3)',
        junior: 'Cố gắng nhồi khối `_links` cồng kềnh vào mọi API nội bộ khiến payload phình to gấp đôi trong khi Frontend/Mobile không hề đọc đến.',
        senior: 'Lấy **Richardson Level 2** làm tiêu chuẩn mặc định gọn nhẹ; chỉ bổ sung hypermedia links có chọn lọc ở những chỗ mang lại giá trị thực sự (như phân trang `next`/`prev`, hoặc luồng thanh toán nhiều bước do server điều phối).',
      },
    ],
    myths: [
      {
        myth: 'REST bắt buộc phải trả về định dạng JSON.',
        truth:
          'Sai! Chữ **R** trong REST là *Representational* — cùng một tài nguyên `/v1/invoices/99` có thể được biểu diễn dưới dạng JSON (`Accept: application/json`), PDF (`Accept: application/pdf`) hoặc XML tùy vào Content Negotiation giữa Client và Server.',
      },
      {
        myth: 'Stateless có nghĩa là server không được phép dùng Database hay Redis.',
        truth:
          'Hoàn toàn sai! REST phân biệt rõ **Application State** (trạng thái phiên của client — không được lưu trong RAM cục bộ của từng web server) và **Resource State** (dữ liệu đơn hàng, tài khoản — lưu bình thường trong Database dùng chung).',
      },
      {
        myth: 'Gọi `DELETE /v1/orders/123` lần thứ 2 trả về `404 Not Found` nên `DELETE` không phải là Idempotent.',
        truth:
          'Idempotent được định nghĩa dựa trên **trạng thái tài nguyên trên Server**, KHÔNG phải dựa trên Status Code giống hệt nhau! Gọi `DELETE` lần 1 trả `204`, lần 2 trả `404`, nhưng kết quả cuối cùng trên DB là đơn hàng 123 đều không còn tồn tại — nên `DELETE` vẫn là Idempotent.',
      },
    ],
    references: [
      { label: 'Roy Fielding Dissertation (2000) — Chapter 5: REST', url: 'https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm' },
      { label: 'Martin Fowler — Richardson Maturity Model', url: 'https://martinfowler.com/articles/richardsonMaturityModel.html' },
      { label: 'RFC 9110 — HTTP Semantics (Methods, Safe, Idempotent & Status Codes)', url: 'https://datatracker.ietf.org/doc/html/rfc9110' },
      { label: 'Google Cloud API Design Guide — Resource-Oriented Design', url: 'https://cloud.google.com/apis/design/resources' },
    ],
  },
  realWorld: [
    {
      app: 'GitHub REST API & Stripe API',
      tag: 'Chuẩn mực toàn cầu',
      title: 'Cách các "ông lớn" đặt tên tài nguyên lồng nhau và hành động tài chính',
      story:
        'GitHub REST API phục vụ hàng trăm triệu lập trình viên bằng cấu trúc danh từ cực kỳ nhất quán: `GET /repos/{owner}/{repo}/issues` để đọc lỗi và `POST /repos/{owner}/{repo}/issues/{number}/comments` để thêm bình luận. Tại Stripe, khi xử lý hoàn tiền cho một khoản thu, họ không tạo endpoint động từ `/refundCharge` mà coi khoản hoàn tiền là một tài nguyên mới: `POST /v1/refunds` kèm `Idempotency-Key` để đảm bảo không bao giờ hoàn tiền 2 lần.',
      takeaway: 'Khi bí cách đặt tên động từ phức tạp, hãy biến hành động đó thành một **danh từ sự kiện** (`refunds`, `cancellations`, `transfers`, `shipments`).',
    },
    {
      app: 'Shopee & Tiki mùa Flash Sale 11.11',
      tag: 'Stateless Auto-scaling',
      title: 'Tăng gấp 10 lần sức chịu tải trong vài phút nhờ REST Stateless',
      story:
        'Vào khung giờ 0h00 ngày 11.11, lưu lượng đặt hàng và xem sản phẩm tăng vọt từ 20.000 lên hơn 200.000 request/giây chỉ trong chưa đầy 2 phút. Vì toàn bộ lớp REST API đều được thiết kế **Stateless** (xác thực qua token tự mang theo, không gắn chặt phiên vào RAM của máy chủ nào), hệ thống Kubernetes chỉ cần tự động nhân bản thêm hàng trăm pod phía sau Load Balancer là chia tải đều tăm tắp ngay lập tức.',
      takeaway: 'Stateless không chỉ là lý thuyết đẹp mắt — đó là điều kiện sống còn để Auto-scaling hoạt động trong giờ cao điểm.',
    },
    {
      app: 'VNPay & MoMo Partner Integration',
      tag: 'Đúng Status Code & Idempotency',
      title: 'Vì sao API tài chính luôn tách rõ `POST` tạo giao dịch và `GET` tra cứu trạng thái',
      story:
        'Khi tích hợp cổng thanh toán ở Việt Nam, mạng di động của khách đôi lúc rớt đúng lúc vừa bấm thanh toán. Đối tác Merchant không bao giờ gọi lại `POST` bừa bãi nếu chưa có khóa chống trùng; thay vào đó họ dùng `GET /v1/transactions/{txnRef}` (Safe + Idempotent) để hỏi lại trạng thái giao dịch an toàn bao nhiêu lần tùy thích mà không sợ trừ tiền lần thứ hai.',
      takeaway: 'Tận dụng đúng ngữ nghĩa Safe/Idempotent của HTTP giúp thiết kế luồng đối soát tài chính an toàn tuyệt đối.',
    },
  ],
  lab: {
    summary: 'Sử dụng công cụ **HTTP Builder** ngay trong Tab ④ hoặc chạy lần lượt các lệnh `curl.exe` trên Windows PowerShell để trải nghiệm đầy đủ vòng đời CRUD chuẩn REST Level 2 (`GET`, `POST`, `PATCH`, `DELETE`) và kiểm chứng Status Code thực tế.',
    tools: ['HTTP Builder (tích hợp sẵn)', 'Windows PowerShell', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Đọc tài nguyên cha và tài nguyên con bằng `GET`',
        instruction: 'Mở PowerShell trên Windows và dùng `curl.exe -i` gọi JSONPlaceholder để quan sát cấu trúc URL cha–con `/posts/1/comments` cùng các header HTTP trả về (chú ý `cache-control` và `etag`).',
        command: 'curl.exe -i https://jsonplaceholder.typicode.com/posts/1/comments',
        expectedOutput: 'HTTP/2 200\ncontent-type: application/json; charset=utf-8\ncache-control: max-age=43200\netag: W/"5e6-4bL5tc8..."\n\n[\n  {\n    "postId": 1,\n    "id": 1,\n    "name": "id labore ex et quam laborum",\n    "email": "Eliseo@gardner.biz"\n  }\n]',
        tip: 'Trên PowerShell Windows luôn gõ rõ `curl.exe` thay vì `curl` (vì `curl` mặc định là bí danh của `Invoke-WebRequest`).',
      },
      {
        title: 'Bước 2: Tạo tài nguyên mới bằng `POST` và kiểm tra mã `201 Created`',
        instruction: 'Gửi `POST /posts` kèm header `Content-Type: application/json` và phần thân JSON. Quan sát mã trạng thái trả về là `201` kèm header `location` trỏ tới tài nguyên vừa tạo.',
        command: 'curl.exe -i -X POST https://jsonplaceholder.typicode.com/posts -H "Content-Type: application/json" -d "{\\"title\\":\\"Hoc REST Level 2\\",\\"body\\":\\"URL la danh tu\\",\\"userId\\":1}"',
        expectedOutput: 'HTTP/2 201\ncontent-type: application/json; charset=utf-8\nlocation: https://jsonplaceholder.typicode.com/posts/101\n\n{\n  "title": "Hoc REST Level 2",\n  "body": "URL la danh tu",\n  "userId": 1,\n  "id": 101\n}',
        tip: 'Chuẩn REST Level 2 trả `201 Created` + header `Location` thay vì `200 OK` chung chung.',
      },
      {
        title: 'Bước 3: Cập nhật một phần bằng `PATCH` (so sánh với `PUT`)',
        instruction: 'Chỉ cập nhật duy nhất trường `title` của bài viết số 1 bằng phương thức `PATCH /posts/1` và xem server giữ nguyên các trường còn lại (`body`, `userId`).',
        command: 'curl.exe -i -X PATCH https://jsonplaceholder.typicode.com/posts/1 -H "Content-Type: application/json" -d "{\\"title\\":\\"Tieu de moi\\"}"',
        expectedOutput: 'HTTP/2 200\ncontent-type: application/json; charset=utf-8\n\n{\n  "userId": 1,\n  "id": 1,\n  "title": "Tieu de moi",\n  "body": "quia et suscipit..."\n}',
      },
      {
        title: 'Bước 4: Xóa tài nguyên bằng `DELETE` và kiểm tra tính 404 khi đọc ID không tồn tại',
        instruction: 'Chạy lệnh `DELETE /posts/1`, sau đó thử gọi `GET /posts/999999` để thấy server REST chuẩn báo lỗi bằng mã `404 Not Found` thay vì `200 OK` kèm thông báo lỗi.',
        command: 'curl.exe -i -X DELETE https://jsonplaceholder.typicode.com/posts/1',
        expectedOutput: 'HTTP/2 200\ncontent-type: application/json; charset=utf-8\n\n{}',
        tip: 'JSONPlaceholder là API giả lập nên trả `200 {}`; trong hệ thống thực tế chuẩn REST Level 2, bạn nên trả `204 No Content` (không có body) khi `DELETE` thành công!',
      },
    ],
    reflectionQuestions: [
      'Tại sao thiết kế link hủy đơn là `GET /orders/123/cancel` lại có thể khiến đơn hàng bị hủy tự động dù người dùng chưa hề bấm nút?',
      'Nếu dự án yêu cầu tính năng "Khóa tài khoản người dùng" kèm lý do khóa và thời hạn mở khóa, bạn sẽ chọn `PATCH /v1/users/123` hay `POST /v1/users/123/suspensions`? Vì sao?',
      'Tại sao API trả `200 OK` cho mọi lỗi (ví dụ `{ "errorCode": 404 }`) lại gây khó khăn lớn cho cả CDN lẫn công cụ giám sát hạ tầng (Prometheus/Datadog)?',
    ],
  },
  quiz: [
    {
      id: 'm4-01-q1',
      kind: 'single',
      prompt: 'Đường dẫn nào sau đây tuân thủ đúng nguyên tắc đặt tên tài nguyên của REST Level 2?',
      options: [
        'POST /api/getAllOrderItems?orderId=123',
        'GET /v1/orders/123/items',
        'GET /v1/deleteOrder/123',
        'POST /v1/orders/123/fetchItems',
      ],
      correctIndex: 1,
      explanation: 'REST sử dụng danh từ số nhiều viết thường (`/orders`, `/items`), thể hiện quan hệ cha – con qua đường dẫn lồng nhau và dùng HTTP Method (`GET`) làm động từ. Các đáp án còn lại đều nhét động từ vào URL hoặc dùng sai method.',
    },
    {
      id: 'm4-01-q2',
      kind: 'single',
      prompt: 'Trong nguyên tắc Stateless (phi trạng thái) của REST, khẳng định nào sau đây là ĐÚNG?',
      options: [
        'Hệ thống REST không được lưu đơn hàng hay dữ liệu nghiệp vụ vào Database mà phải giữ trên trình duyệt',
        'Client bị cấm lưu bất kỳ JWT hoặc Cookie xác thực nào mà phải đăng nhập lại trước mỗi lần gửi API',
        'Server không lưu trạng thái phiên trong RAM; mỗi request tự mang đủ thông tin để xử lý',
        'Mọi phản hồi REST chỉ truyền qua HTTP Header, không dùng JSON body',
      ],
      correctIndex: 2,
      explanation: 'Stateless nghĩa là Server không giữ Application State (phiên làm việc) trong RAM riêng giữa các request; Resource State (dữ liệu nghiệp vụ) vẫn lưu bình thường trong Database dùng chung.',
    },
    {
      id: 'm4-01-q3',
      kind: 'incident',
      context: 'Một sàn thương mại điện tử thiết kế link hủy đơn là `GET /orders/8899/cancel` và đặt ngay trong email xác nhận đơn hàng. Khi khách vừa mở email trên Gmail hoặc trình duyệt có tính năng quét link chống mã độc / tải trước liên kết (link prefetching), hàng loạt đơn hàng bỗng nhiên bị hủy tự động!',
      prompt: 'Nguyên nhân gốc rễ của sự cố này là gì?',
      options: [
        'Trình duyệt của khách bị cài tiện ích độc hại tự động nhấn vào các liên kết bên trong hộp thư đến',
        'Vi phạm tính Safe của `GET`: dùng `GET` cho thao tác thay đổi dữ liệu trên server',
        'Hệ thống chưa bật HTTP/3 nên liên kết trong email bị gửi lặp',
        'Email xác nhận thiếu chữ ký DKIM và SPF nên bộ lọc Gmail tự động hủy giao dịch để bảo vệ khách',
      ],
      correctIndex: 1,
      explanation: 'Theo RFC 9110, HTTP `GET` bắt buộc phải là Safe (chỉ đọc, không gây tác dụng phụ). Bộ quét chống lừa đảo của email, trình duyệt prefetch và bot đều tự do gọi trước mọi đường link `GET`, dẫn tới hủy đơn ngoài ý muốn.',
    },
    {
      id: 'm4-01-q4',
      kind: 'incident',
      context: 'Một ứng dụng mobile gặp lỗi kỳ lạ: người dùng đã đăng nhập thành công, nhưng cứ bấm vào xem chi tiết đơn hàng của người khác (không có quyền xem) là lập tức bị đăng xuất văng ra màn hình Login. Kiểm tra log thấy Backend trả mã `401 Unauthorized` cho trường hợp thiếu quyền sở hữu này.',
      prompt: 'Backend đã dùng sai mã trạng thái HTTP nào và cần sửa lại thành mã nào?',
      options: [
        'Nên trả `200 OK` kèm `"errorCode": 403` để app tự bỏ qua lỗi',
        'Nên trả `403 Forbidden` (hoặc `404`), vì `401` chỉ dành cho lỗi xác thực danh tính',
        'Nên trả `409 Conflict` vì người dùng đang truy cập vào tài nguyên thuộc quyền sở hữu của người khác',
        'Nên trả `422 Unprocessable Content` để báo mã đơn hàng truyền lên không khớp định dạng tài khoản',
      ],
      correctIndex: 1,
      explanation: '`401 Unauthorized` báo hiệu danh tính chưa hợp lệ/token hết hạn nên interceptor của Mobile App tự động đăng xuất người dùng. Khi đã xác thực nhưng không đủ quyền truy cập tài nguyên, chuẩn REST yêu cầu trả `403 Forbidden` (hoặc `404` nếu muốn tránh lộ ID tồn tại).',
    },
    {
      id: 'm4-01-q5',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi tạo nên Level 3 (HATEOAS) trong thang đo trưởng thành Richardson là gì?',
      options: [
        'Bắt buộc chuyển toàn bộ payload từ JSON sang nhị phân Protobuf',
        'Yêu cầu mọi endpoint phải hỗ trợ song song HTTP/2 Multiplexing và chứng chỉ xác thực mTLS hai chiều',
        'Response kèm siêu liên kết (`_links`) để Client tự khám phá các hành động hợp lệ tiếp theo',
        'Gộp toàn bộ thao tác đọc ghi về một endpoint duy nhất `/rpc` để đơn giản hóa cấu trúc định tuyến',
      ],
      correctIndex: 2,
      explanation: 'HATEOAS (Hypermedia As The Engine Of Application State) là đặc trưng của Level 3: Server đính kèm các liên kết điều hướng ngay trong response để giảm phụ thuộc cứng URL ở phía Client.',
    },
    {
      id: 'm4-01-q6',
      kind: 'single',
      prompt: 'Khi tạo thành công một tài nguyên mới qua `POST /v1/orders`, cặp Status Code và Header nào thể hiện chuẩn mực REST Level 2 nhất?',
      options: [
        '`200 OK` kèm body `{ "error": 0, "status": "created" }` và header `Cache-Control: public`',
        '`201 Created` kèm header `Location: /v1/orders/ord_123`',
        '`204 No Content` kèm toàn bộ đối tượng JSON của đơn hàng vừa khởi tạo trong phần thân',
        '`302 Found` kèm header `Location` chuyển hướng trình duyệt về trang danh sách đơn hàng',
      ],
      correctIndex: 1,
      explanation: '`201 Created` thông báo rõ tài nguyên mới đã được khởi tạo, và header `Location` chỉ ra URI chính thức của tài nguyên vừa sinh ra. `204 No Content` không được phép mang body.',
    },
  ],
  interview: [
    {
      question: 'Sự khác nhau giữa `PUT` và `PATCH` là gì? Cả hai có đều Idempotent không?',
      answer:
        '`PUT` có nghĩa là **thay thế toàn bộ** tài nguyên tại URI bằng bản mới gửi lên, nên `PUT` luôn **Idempotent** (gọi 1 lần hay 5 lần với cùng payload thì trạng thái cuối cùng trên server vẫn y hệt). `PATCH` chỉ **cập nhật từng phần** tài nguyên; `PATCH` sẽ Idempotent nếu gửi giá trị tuyệt đối (`{ "status": "PAID" }`), nhưng **không** Idempotent nếu gửi phép biến đổi tương đối (`{ "op": "increment", "field": "views", "by": 1 }`).',
    },
    {
      question: 'Tại sao đa số các công ty công nghệ lớn (Stripe, GitHub, Shopee) dừng ở Richardson Level 2 thay vì triển khai đầy đủ Level 3 (HATEOAS)?',
      answer:
        'Vì HATEOAS đòi hỏi chuẩn hóa định dạng hypermedia (như HAL hoặc JSON:API) và phía Client (React/iOS/Android) phải lập trình động theo `_links` thay vì ánh xạ thẳng tới luồng giao diện. Chi phí thiết kế và kích thước payload tăng đáng kể, trong khi phần lớn ứng dụng hiện đại có hợp đồng rõ ràng bằng OpenAPI. Level 2 mang lại 90% giá trị thực tế của REST (Resource URI + HTTP Verbs + Status Codes + Caching) với chi phí tối ưu nhất.',
    },
    {
      question: 'Nếu `POST` vốn không Idempotent, làm thế nào để đảm bảo thao tác `POST /v1/payments` không bao giờ trừ tiền khách 2 lần khi mạng di động bị rớt gói tin?',
      answer:
        'Kết hợp chuẩn REST với cơ chế **Idempotency-Key**: Client sinh một mã UUID duy nhất cho mỗi lần bấm nút thanh toán và gửi trong header `Idempotency-Key: <uuid>`. Server lưu khóa này (kèm kết quả response) vào Redis/DB với ràng buộc duy nhất (unique constraint) trong 24 giờ. Nếu Client retry với cùng `Idempotency-Key`, Server không trừ tiền lại mà trả về đúng kết quả của lần xử lý đầu tiên.',
    },
  ],
  deliverable: {
    title: 'Thiết kế lại bộ API "chắp vá" sang chuẩn REST Level 2',
    brief: `Một dự án thương mại điện tử cũ đang có 6 endpoint kiểu RPC lộn xộn sau:
1) \`POST /api/getAllProducts\`
2) \`POST /api/createNewProduct\`
3) \`GET /api/deleteProduct?id=45\`
4) \`POST /api/updateProductPrice\` (chỉ sửa trường \`price\` của sản phẩm 45)
5) \`POST /api/getReviewsOfProduct?productId=45\`
6) \`GET /api/cancelOrder?orderId=99\` (hủy đơn kèm lý do hủy và hoàn tồn kho)

Hãy thiết kế lại cả 6 endpoint trên sang chuẩn **REST Level 2**, ghi rõ cho từng mục:
- **HTTP Method + URI** (có phiên bản \`/v1\`)
- **Status Code thành công** (+ Header quan trọng nếu có)
- **1 mã lỗi phù hợp** khi dữ liệu không hợp lệ hoặc xung đột trạng thái.`,
    rubric: [
      '30% Dùng đúng danh từ số nhiều, viết thường (`/v1/products`, `/v1/products/45`, `/v1/products/45/reviews`), không còn động từ trong URL',
      '30% Chọn đúng HTTP Method (`GET`, `POST`, `PATCH`, `DELETE`), đặc biệt xử lý triệt để 2 lỗi dùng `GET` để xóa/hủy dữ liệu',
      '20% Biến hành động "Hủy đơn hàng" thành danh từ sự kiện (`POST /v1/orders/99/cancellations`) có kèm giải thích chống retry trùng (`Idempotency-Key`)',
      '20% Ghi chính xác Status Code thành công (`200`, `201 + Location`, `204`) và mã lỗi nghiệp vụ tương ứng (`404`, `409`, `422`)',
    ],
    sampleSolution: `1) **Lấy danh sách sản phẩm:**
   - \`GET /v1/products\` → \`200 OK\` (kèm \`Cache-Control\` để CDN cache được).
2) **Tạo sản phẩm mới:**
   - \`POST /v1/products\` → \`201 Created\` kèm header \`Location: /v1/products/46\`.
   - Mã lỗi khi thiếu tên/giá âm: \`422 Unprocessable Content\`.
3) **Xóa sản phẩm #45:**
   - \`DELETE /v1/products/45\` → \`204 No Content\` (không có body).
   - Mã lỗi nếu ID không tồn tại: \`404 Not Found\`.
4) **Chỉ sửa giá sản phẩm #45:**
   - \`PATCH /v1/products/45\` (Body: \`{ "priceVnd": 199000 }\`) → \`200 OK\`.
   - Mã lỗi nếu giá không hợp lệ: \`422 Unprocessable Content\`.
5) **Xem đánh giá của sản phẩm #45:**
   - \`GET /v1/products/45/reviews\` → \`200 OK\`.
   - Mã lỗi nếu sản phẩm 45 không tồn tại: \`404 Not Found\`.
6) **Hủy đơn hàng #99 (kèm lý do & hoàn kho):**
   - \`POST /v1/orders/99/cancellations\` (Header \`Idempotency-Key: <uuid>\`, Body: \`{ "reason": "Đổi địa chỉ nhận" }\`) → \`201 Created\`.
   - Mã lỗi nếu đơn đã giao cho shipper không thể hủy nữa: \`409 Conflict\`.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Team mình có thao tác "Chuyển tiền từ tài khoản A sang tài khoản B". Nếu áp dụng REST cứng nhắc thì rất khó ghép vào `PUT /accounts`. Bạn thiết kế endpoint này ra sao?',
      expectedPoints: 'Biến hành động chuyển tiền thành một tài nguyên danh từ sự kiện: `POST /v1/transfers` với body `{ fromAccountId, toAccountId, amountVnd, note }`, trả về `201 Created` + header `Location: /v1/transfers/trf_...`. Bắt buộc đính kèm header `Idempotency-Key` để chống trừ tiền hai lần khi mạng lag và cho phép tra cứu trạng thái bằng `GET /v1/transfers/trf_...`.',
    },
    {
      role: 'Security Lead',
      question: 'Khi người dùng A cố gọi `GET /v1/orders/999` (đơn hàng thuộc về người dùng B), tại sao nhiều chuyên gia bảo mật lại khuyên trả `404 Not Found` thay vì `403 Forbidden`, và lỗi phổ biến nào xảy ra nếu URL lồng quá nhiều ID?',
      expectedPoints: 'Trả `403 Forbidden` vô tình xác nhận cho kẻ tấn công biết mã đơn `999` có tồn tại (enumeration/IDOR probing); trả `404 Not Found` giúp che giấu sự tồn tại của tài nguyên không thuộc quyền sở hữu. Ngoài ra, với URL lồng sâu nhiều ID, lập trình viên rất dễ quên kiểm tra quan hệ sở hữu ở mọi tầng ID dẫn tới lỗ hổng BOLA/IDOR (OWASP API1).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao một hệ thống REST tuân thủ đúng `GET` / `POST`, Status Code chuẩn và `Stateless` lại giúp hạ tầng CDN, Load Balancer và hệ thống Alerting hoạt động hiệu quả hơn hẳn so với API nhét tất cả vào `POST /rpc` trả `200 OK`?',
      expectedPoints: 'Ba lợi ích hạ tầng rõ rệt: (1) CDN/Reverse Proxy hiểu ngay `GET` là Safe nên tự động cache theo `Cache-Control` mà không cần luật đặc thù; (2) Stateless giúp Load Balancer tự do phân tán tải, bật/tắt pod tự động khi Auto-scale và retry an toàn các lệnh `GET/PUT/DELETE` bị timeout mạng; (3) Dashboard SRE (Prometheus/Cloudflare/ALB) tự động bắt chính xác tỷ lệ lỗi `4xx/5xx` ngay ở lớp mạng mà không cần mổ xẻ JSON body.',
    },
  ],
};
