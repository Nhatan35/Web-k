import type { Lesson } from '../../types';

export const m4_01_rest: Lesson = {
  slug: 'm4-01-rest',
  module: 4,
  order: 1,
  code: '4.1',
  title: 'REST đúng nghĩa',
  subtitle: 'Hiểu trọn vẹn kiến trúc REST: URL là danh từ đại diện tài nguyên, HTTP Method làm động từ, Stateless, tài nguyên lồng nhau và thang đo Richardson.',
  minutes: 16,
  level: 'beginner',
  simulator: 'http-builder',
  outcomes: [
    'Phân biệt API "kiểu RPC trá hình" (`/createOrder`, `/deleteUser`) với thiết kế RESTful chuẩn mực',
    'Thiết kế đúng đường dẫn tài nguyên lồng nhau (ví dụ `/orders/123/items`) và chọn đúng HTTP Method + Status Code',
    'Giải thích tính Stateless của REST giúp mở rộng ngang (horizontal scaling) dễ dàng',
    'Hiểu 4 cấp độ của Richardson Maturity Model và thực tế áp dụng HATEOAS trong doanh nghiệp',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client App', sublabel: 'Web / Mobile', x: 140, y: 230 },
    { id: 'lb', kind: 'lb', label: 'Load Balancer', sublabel: 'Chia tải Stateless', x: 420, y: 230 },
    { id: 'api1', kind: 'server', label: 'API Server #1', sublabel: 'REST Endpoints', x: 700, y: 120 },
    { id: 'api2', kind: 'server', label: 'API Server #2', sublabel: 'REST Endpoints', x: 700, y: 340 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'orders & items', x: 880, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'lb', label: 'HTTP Method + URI' },
    { from: 'lb', to: 'api1', label: 'Request #1' },
    { from: 'lb', to: 'api2', label: 'Request #2' },
    { from: 'api1', to: 'db', label: 'CRUD' },
    { from: 'api2', to: 'db', label: 'CRUD' },
  ],
  steps: [
    {
      title: 'Vấn đề: API "chắp vá" nhét hết động từ vào URL và mọi thứ đều POST 200 OK',
      shortTitle: 'API rối rắm',
      phase: 'problem',
      body: 'Nhiều hệ thống cũ đặt tên URL như `POST /api/getOrderList`, `POST /api/deleteOrderById`, lỗi cũng trả `200 OK` kèm `{ "error": true }`. Kết quả: Frontend không đoán được quy ước, CDN không cache được, mỗi lập trình viên đặt một kiểu!',
      callouts: [
        { kind: 'myth', title: 'Ngộ nhận phổ biến', text: 'Cứ trả về JSON qua HTTP không có nghĩa là RESTful — đó thường chỉ là RPC viết bằng HTTP.' },
      ],
      visibleNodes: ['client', 'api1'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'api1', type: 'request', label: 'POST /deleteOrder?id=123' },
        { from: 'api1', to: 'client', type: 'error', label: '200 OK { "ok": false }' },
      ],
      metrics: { 'Tính nhất quán': 'Thấp', 'Cache HTTP': 'Không thể cache' },
    },
    {
      title: 'Nguyên tắc 1: URL là DANH TỪ số nhiều, HTTP Method là ĐỘNG TỪ',
      shortTitle: 'Danh từ+Động',
      phase: 'solution',
      body: 'Trong `REST`, mọi thực thể là một **Tài nguyên (Resource)** có địa chỉ cố định bằng danh từ số nhiều: `/orders`, `/orders/123`. Hành động nằm hoàn toàn ở HTTP Method: `GET` (đọc), `POST` (tạo), `PUT/PATCH` (sửa), `DELETE` (xóa).',
      visibleNodes: ['client', 'lb', 'api1', 'db'],
      highlight: ['api1'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'POST /orders' },
        { from: 'lb', to: 'api1', type: 'request', label: 'Tạo đơn mới' },
        { from: 'api1', to: 'db', type: 'event', label: 'INSERT order #123' },
        { from: 'api1', to: 'client', type: 'response', label: '201 Created + Location: /orders/123' },
      ],
      metrics: { 'Endpoint': 'POST /orders', 'Mã trả về': '201 Created' },
    },
    {
      title: 'Nguyên tắc 2: Tài nguyên lồng nhau thể hiện quan hệ cha – con',
      shortTitle: 'Quan hệ con',
      phase: 'solution',
      body: 'Một đơn hàng có nhiều món hàng (items). Thay vì `/getItemsOfOrder?orderId=123`, REST mô tả rõ quan hệ sở hữu ngay trên cây đường dẫn: `GET /orders/123/items` hoặc thêm món vào đơn bằng `POST /orders/123/items`.',
      visibleNodes: ['client', 'lb', 'api1', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /orders/123/items' },
        { from: 'lb', to: 'api1', type: 'request', label: 'Đọc danh sách món' },
        { from: 'api1', to: 'db', type: 'request', label: 'SELECT * WHERE order_id=123' },
        { from: 'api1', to: 'client', type: 'response', label: '200 OK [ { sku, qty } ]' },
      ],
      metrics: { 'Độ sâu khuyến nghị': 'Tối đa 2–3 cấp', 'Tính tự mô tả': 'Rất cao' },
    },
    {
      title: 'Nguyên tắc 3: Stateless — Request nào cũng tự mang đủ ngữ cảnh',
      shortTitle: 'Stateless',
      phase: 'solution',
      body: 'Server **không** lưu trạng thái phiên trong RAM riêng của nó. Mọi request đều đính kèm token xác thực (`Authorization: Bearer ...`) và tham số cần thiết. Nhờ vậy Load Balancer gửi Request #1 sang `API Server #1`, Request #2 sang `API Server #2` đều chạy mượt mà!',
      visibleNodes: ['client', 'lb', 'api1', 'api2', 'db'],
      highlight: ['lb', 'api1', 'api2'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /orders/123 + Bearer Token' },
        { from: 'lb', to: 'api2', type: 'request', label: 'Đẩy sang Server #2 bất kỳ' },
        { from: 'api2', to: 'db', type: 'request', label: 'Query DB' },
        { from: 'api2', to: 'client', type: 'response', label: '200 OK' },
      ],
      metrics: { 'Mở rộng ngang': 'Thêm server tức thì', 'Sticky Session': 'Không cần' },
    },
    {
      title: 'Cấp cao nhất của Richardson: HATEOAS (Hypermedia)',
      shortTitle: 'HATEOAS',
      phase: 'setup',
      body: 'Ở Level 3 của thang đo Richardson, response không chỉ trả dữ liệu mà còn đính kèm `_links` chỉ rõ hành động tiếp theo hợp lệ (ví dụ đơn đang `PENDING` thì có link `pay` và `cancel`; đơn đã `SHIPPED` thì chỉ còn link `track`).',
      visibleNodes: ['client', 'lb', 'api1'],
      highlight: ['client', 'api1'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'GET /orders/123' },
        { from: 'api1', to: 'client', type: 'response', label: '200 OK { status, _links: { pay, cancel } }' },
      ],
      metrics: { 'Richardson Level': 'Level 3 (HATEOAS)', 'Thực tế phổ biến': 'Level 2' },
    },
    {
      title: 'Tổng kết: REST chuẩn = Ngôn ngữ chung của toàn bộ hệ sinh thái Web',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Khi bạn tuân thủ REST (Danh từ + Method chuẩn + Status Code chuẩn + Stateless), trình duyệt, CDN, Load Balancer, Swagger và đồng đội đều hiểu API của bạn ngay lập tức mà không cần đọc tài liệu dài hàng trăm trang.',
      visibleNodes: ['client', 'lb', 'api1', 'api2', 'db'],
      packets: [
        { from: 'client', to: 'lb', type: 'request', label: 'DELETE /orders/123' },
        { from: 'lb', to: 'api1', type: 'request', label: 'Hủy đơn #123' },
        { from: 'api1', to: 'client', type: 'response', label: '204 No Content' },
      ],
      metrics: { 'Thử ngay': 'HTTP Builder ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'REST (Representational State Transfer) được tiến sĩ Roy Fielding định nghĩa năm 2000 — không phải một giao thức hay thư viện, mà là một **phong cách kiến trúc (architectural style)** tận dụng tối đa bản chất của HTTP.',
    beginnerAnalogy: {
      headline: 'REST giống hệt cách bạn giao dịch ở Quầy Thư viện chuẩn hóa!',
      story:
        '- Hãy tưởng tượng mỗi kệ sách có **mã định danh rõ ràng** (`/books`, `/books/42`, `/books/42/reviews`). Bạn KHÔNG cần nhớ hàng chục câu thần chú riêng như "hãy_lấy_sách_số_42_giúp_tôi".\n- Thay vào đó, cả thư viện thống nhất chỉ dùng **4 động tác chuẩn**:\n  - **Xem sách (`GET`)**: chỉ đọc, không làm thay đổi kệ sách.\n  - **Gửi sách mới lên kệ (`POST`)**: tạo mới một cuốn sách, thủ thư cấp mã số mới (`201 Created`).\n  - **Sửa thông tin sách (`PATCH/PUT`)**: cập nhật tiêu đề hoặc thay hẳn bìa mới.\n  - **Loại bỏ sách (`DELETE`)**: xóa khỏi kệ (`204 No Content`).\n- Và tính **Stateless** nghĩa là mỗi lần đến quầy bạn đều mang theo thẻ thư viện; hôm nay gặp thủ thư A, ngày mai gặp thủ thư B, ai cũng phục vụ được ngay mà không cần nhớ bạn hôm qua vừa mượn gì!',
      mapping: [
        { realLife: 'Mã kệ và mã sách cố định (`/books/42`)', techConcept: 'Resource URI (Danh từ)', meaning: 'Định danh duy nhất tài nguyên cần thao tác, không chứa động từ.' },
        { realLife: '4 động tác Xem / Thêm / Sửa / Xóa', techConcept: 'HTTP Methods (`GET`, `POST`, `PUT/PATCH`, `DELETE`)', meaning: 'Chuẩn hóa hành vi và tính an toàn (Safe / Idempotent).' },
        { realLife: 'Mỗi lần tới đều xuất trình thẻ thư viện', techConcept: 'Stateless (Phi trạng thái)', meaning: 'Server không cần nhớ phiên cũ trong RAM, dễ nhân bản nhiều server.' },
        { realLife: 'Tờ phiếu chỉ dẫn "Đơn này còn được gia hạn tại quầy 2"', techConcept: 'HATEOAS (`_links`)', meaning: 'Response tự gợi ý các bước chuyển trạng thái hợp lệ tiếp theo.' },
      ],
    },
    sections: [
      {
        heading: 'Bảng ánh xạ CRUD chuẩn REST & Tính Idempotent',
        paragraphs: [
          'Hiểu rõ **Safe** (không sửa dữ liệu) và **Idempotent** (gọi 1 lần hay 10 lần kết quả trên server vẫn y hệt nhau) là chìa khóa để thiết kế API chịu lỗi mạng tốt:',
        ],
        table: {
          headers: ['HTTP Method', 'Ví dụ URI', 'Ý nghĩa', 'Safe?', 'Idempotent?', 'Status Code chuẩn'],
          rows: [
            ['`GET`', '`/orders/123`', 'Đọc chi tiết đơn 123', 'Có', 'Có', '`200 OK` / `404 Not Found`'],
            ['`POST`', '`/orders`', 'Tạo đơn hàng mới', 'Không', 'Không', '`201 Created` + `Location`'],
            ['`PUT`', '`/orders/123`', 'Thay thế toàn bộ tài nguyên 123', 'Không', 'Có', '`200 OK` / `204 No Content`'],
            ['`PATCH`', '`/orders/123`', 'Cập nhật một phần (ví dụ chỉ đổi địa chỉ)', 'Không', 'Tùy cách viết', '`200 OK`'],
            ['`DELETE`', '`/orders/123`', 'Xóa tài nguyên 123', 'Không', 'Có', '`204 No Content`'],
          ],
        },
      },
      {
        heading: 'Thang đo trưởng thành Richardson (Richardson Maturity Model)',
        paragraphs: [
          'Leonard Richardson chia mức độ "chuẩn REST" thành 4 cấp (Level 0 → Level 3). Hầu hết API công nghiệp hiện đại (Stripe, GitHub, Shopee Open API) dừng ở **Level 2** vì cân bằng tốt nhất giữa độ chuẩn mực và chi phí triển khai:',
        ],
        table: {
          headers: ['Cấp độ', 'Tên gọi', 'Đặc trưng', 'Ví dụ'],
          rows: [
            ['Level 0', 'The Swamp of POX', '1 URL duy nhất, mọi thứ dùng `POST`', '`POST /api` body `{ action: "getOrder" }`'],
            ['Level 1', 'Resources', 'Tách từng tài nguyên có URI riêng, vẫn hay dùng `POST`', '`POST /orders/123`'],
            ['Level 2', 'HTTP Verbs', 'Kết hợp đúng Resource URI + HTTP Methods + Status Codes', '`GET /orders/123` → `200`, `DELETE /orders/123` → `204`'],
            ['Level 3', 'Hypermedia (HATEOAS)', 'Response đính kèm `_links` điều hướng trạng thái', 'JSON có `_links: { cancel: { href, method } }`'],
          ],
        },
        code: {
          language: 'json',
          caption: 'Ví dụ response ở Richardson Level 3 (HATEOAS) cho một đơn hàng đang chờ thanh toán',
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
    ],
    edgeCases: [
      {
        title: 'Hành động nghiệp vụ khó ép thành CRUD thuần (ví dụ: Chuyển tiền, Hủy đơn)',
        scenario: 'Không phải nghiệp vụ nào cũng là sửa 1 trường đơn giản. Chẳng hạn "Hủy đơn hàng" kéo theo hoàn kho, hoàn tiền và ghi log lý do.',
        impact: 'Nếu ép khách gọi `PATCH /orders/123 { "status": "CANCELLED" }`, logic kiểm tra quyền hủy và lý do hủy sẽ lẫn lộn với cập nhật địa chỉ giao hàng.',
        mitigation: 'Dùng **sub-resource danh từ đại diện cho hành động**: `POST /orders/123/cancellations` (tạo một yêu cầu hủy) hoặc `POST /transfers` (tạo một giao dịch chuyển tiền). Vừa giữ chuẩn REST, vừa có lịch sử kiểm toán rõ ràng.',
      },
      {
        title: 'Lồng URL quá sâu (`/users/1/shops/2/orders/3/items/4/discounts/5`)',
        scenario: 'Lập trình viên cố gắng phản ánh toàn bộ lược đồ cơ sở dữ liệu quan hệ lên URL.',
        impact: 'URL dài ngoằng, khó bảo trì; khi một `item` đã có ID toàn cục (`item_9981`), ép truyền đủ 4 ID cha làm client rối rắm và dễ lỗi phân quyền.',
        mitigation: 'Chỉ lồng **tối đa 2 cấp** (`/orders/{orderId}/items`). Khi tài nguyên con đã có mã định danh duy nhất toàn hệ thống, cho phép truy cập phẳng như `GET /order-items/item_9981`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết kế hành động "Hủy đơn hàng"',
        junior: 'Tạo endpoint `GET /api/cancelOrder?id=123` (dùng GET làm thay đổi dữ liệu! Bot tìm kiếm hoặc prefetch trình duyệt lỡ quét qua là hủy luôn đơn hàng!).',
        senior: 'Tuyệt đối không thay đổi dữ liệu bằng `GET`. Dùng `POST /v1/orders/123/cancellations` hoặc `DELETE /v1/orders/123` kèm kiểm tra trạng thái hợp lệ (nếu đơn đã giao thì trả `409 Conflict`).',
      },
      {
        topic: 'Áp dụng HATEOAS',
        junior: 'Cố gắng nhồi `_links` vào mọi API nội bộ khiến payload phình to gấp đôi trong khi Frontend không hề dùng tới.',
        senior: 'Áp dụng chặt chẽ **Level 2** làm chuẩn mặc định; chỉ dùng HATEOAS (Level 3) cho những luồng máy trạng thái phức tạp (như quy trình thanh toán, phân trang `next`/`prev` URL) nơi server cần điều khiển quy trình nghiệp vụ.',
      },
    ],
    myths: [
      {
        myth: 'REST bắt buộc phải dùng định dạng JSON.',
        truth:
          'REST không hề ràng buộc JSON! "Representational" nghĩa là tài nguyên có thể được biểu diễn ở nhiều định dạng (JSON, XML, HTML, ảnh PNG) thông qua Content Negotiation (`Accept` và `Content-Type` header).',
      },
      {
        myth: 'PUT và PATCH giống hệt nhau, dùng cái nào cũng được.',
        truth:
          '`PUT` có nghĩa là **thay thế toàn bộ** tài nguyên (trường nào bỏ trống có thể bị ghi đè thành null/mặc định), còn `PATCH` chỉ **cập nhật từng phần** những trường được gửi lên.',
      },
    ],
    references: [
      { label: 'Roy Fielding Dissertation (2000) — Chapter 5: REST', url: 'https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm' },
      { label: 'Martin Fowler — Richardson Maturity Model', url: 'https://martinfowler.com/articles/richardsonMaturityModel.html' },
      { label: 'RFC 9110 — HTTP Semantics (Methods & Status Codes)', url: 'https://datatracker.ietf.org/doc/html/rfc9110' },
    ],
  },
  realWorld: [
    {
      app: 'GitHub REST API & Stripe API',
      tag: 'Chuẩn mực toàn cầu',
      title: 'Cách các "ông lớn" đặt tên tài nguyên lồng nhau và hành động',
      story:
        'Trên GitHub API, mọi thứ bám sát danh từ và phân cấp rõ ràng: `GET /repos/{owner}/{repo}/issues` để lấy danh sách lỗi, `POST /repos/{owner}/{repo}/issues/{number}/comments` để thêm bình luận. Trên Stripe, khi hoàn tiền một giao dịch, họ không tạo `/refundCharge` mà coi khoản hoàn tiền là một tài nguyên mới: `POST /v1/refunds`.',
      takeaway: 'Khi bí cách đặt tên động từ, hãy thử biến hành động thành một **danh từ sự kiện** (cancellation, refund, transfer, shipment).',
    },
    {
      app: 'Tiki / Shopee Seller Center',
      tag: 'Stateless mở rộng flash sale',
      title: 'Vượt bão 11.11 nhờ API Stateless hoàn toàn',
      story:
        'Trong đêm sale 11.11, lưu lượng truy cập tăng gấp 10 lần trong vài phút. Vì các REST API quản lý đơn hàng và giỏ hàng được thiết kế Stateless (không lưu session trong bộ nhớ của từng máy chủ), đội ngũ vận hành chỉ cần tự động bật thêm hàng trăm container phía sau Load Balancer là hấp thụ được ngay lượng request khổng lồ.',
      takeaway: 'Stateless là điều kiện tiên quyết để Auto-scaling hoạt động trơn tru.',
    },
  ],
  lab: {
    summary: 'Dùng **HTTP Builder** ở Tab ④ hoặc `curl` trong Terminal để trải nghiệm đầy đủ vòng đời CRUD chuẩn REST (Level 2) trên một API mẫu công khai.',
    tools: ['HTTP Builder', 'Terminal', 'curl'],
    steps: [
      {
        title: 'Đọc danh sách và chi tiết tài nguyên bằng GET',
        instruction: 'Gọi API công khai JSONPlaceholder để xem cách tổ chức tài nguyên cha `/posts/1` và tài nguyên con `/posts/1/comments`.',
        command: 'curl.exe -i https://jsonplaceholder.typicode.com/posts/1/comments',
        expectedOutput: 'HTTP/2 200 ... trả về mảng JSON các comment thuộc riêng bài viết #1',
      },
      {
        title: 'Tạo mới tài nguyên bằng POST và kiểm tra mã 201 Created',
        instruction: 'Gửi `POST /posts` kèm header `Content-Type: application/json` và quan sát Status Code trả về.',
        command: 'curl.exe -i -X POST https://jsonplaceholder.typicode.com/posts -H "Content-Type: application/json" -d "{\\"title\\":\\"Hoc REST\\",\\"body\\":\\"Chuan Level 2\\",\\"userId\\":1}"',
        expectedOutput: 'HTTP/2 201 ... { "id": 101, "title": "Hoc REST", ... }',
        tip: 'Chú ý mã trạng thái là `201 Created` thay vì `200 OK`!',
      },
    ],
    reflectionQuestions: [
      'Tại sao dùng `GET /orders/123/delete` lại là một lỗ hổng nghiêm trọng trong thực tế?',
      'Nếu bạn đang thiết kế API "Khóa tài khoản người dùng", bạn sẽ đặt Method và URL như thế nào để đúng tinh thần REST Level 2?',
    ],
  },
  quiz: [
    {
      id: 'm4-01-q1',
      kind: 'single',
      prompt: 'Đường dẫn nào sau đây tuân thủ đúng nguyên tắc đặt tên tài nguyên của REST?',
      options: [
        'POST /api/getAllOrderItems?orderId=123',
        'GET /v1/orders/123/items',
        'GET /v1/deleteOrder/123',
        'POST /v1/Order_List_Fetch',
      ],
      correctIndex: 1,
      explanation: 'REST sử dụng danh từ số nhiều (`/orders`, `/items`), thể hiện quan hệ cha – con bằng đường dẫn lồng nhau và dùng HTTP Method (`GET`) làm động từ.',
    },
    {
      id: 'm4-01-q2',
      kind: 'single',
      prompt: 'Trong nguyên tắc Stateless (phi trạng thái) của REST, điều nào sau đây là ĐÚNG?',
      options: [
        'Hệ thống không được phép dùng Database để lưu dữ liệu',
        'Client không được lưu bất kỳ token nào',
        'Server không lưu trạng thái phiên của client trong RAM cục bộ; mỗi request phải mang đủ thông tin để server bất kỳ xử lý được',
        'Mọi response đều không được phép có body',
      ],
      correctIndex: 2,
      explanation: 'Stateless có nghĩa là server không giữ trạng thái phiên (application state) giữa các request; dữ liệu nghiệp vụ (resource state) vẫn được lưu trong Database.',
    },
    {
      id: 'm4-01-q3',
      kind: 'incident',
      context: 'Một hệ thống thương mại điện tử thiết kế link hủy đơn là `GET /orders/8899/cancel`. Khi khách mở trang chi tiết đơn hàng trên trình duyệt có tính năng tải trước liên kết (link prefetching), đơn hàng bỗng nhiên bị hủy tự động dù khách chưa hề bấm nút!',
      prompt: 'Nguyên nhân gốc rễ của sự cố này là gì?',
      options: [
        'Trình duyệt bị lỗi virus',
        'Vi phạm tính Safe của HTTP `GET`: dùng `GET` để thực hiện thao tác làm thay đổi dữ liệu trên server',
        'Do thiếu chứng chỉ HTTPS',
        'Do máy chủ Database bị đầy ổ cứng',
      ],
      correctIndex: 1,
      explanation: 'HTTP `GET` bắt buộc phải là Safe (chỉ đọc). Trình duyệt, proxy và bot đều mặc định rằng gọi `GET` trước không gây hại gì, nên dùng `GET` để xóa/hủy sẽ gây thảm họa.',
    },
    {
      id: 'm4-01-q4',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi tạo nên Level 3 (HATEOAS) trong thang đo trưởng thành Richardson là gì?',
      options: [
        'Bắt buộc sử dụng định dạng Protobuf',
        'Sử dụng HTTPS trên cổng 443',
        'Response trả về kèm các siêu liên kết (hypermedia links) cho client biết các hành động hợp lệ tiếp theo',
        'Gộp toàn bộ API về duy nhất một endpoint `/rpc`',
      ],
      correctIndex: 2,
      explanation: 'HATEOAS (Hypermedia As The Engine Of Application State) giúp client khám phá các hành động tiếp theo thông qua các link mà server trả về trong response.',
    },
    {
      id: 'm4-01-q5',
      kind: 'single',
      prompt: 'Khi tạo thành công một tài nguyên mới qua `POST /v1/orders`, cặp Status Code và Header nào thể hiện chuẩn mực REST nhất?',
      options: [
        '200 OK kèm `{ "error": 0 }`',
        '201 Created kèm header `Location: /v1/orders/ord_123`',
        '204 No Content kèm toàn bộ body đơn hàng',
        '302 Found chuyển hướng về trang chủ',
      ],
      correctIndex: 1,
      explanation: '`201 Created` thông báo tài nguyên mới đã được tạo thành công, và header `Location` chỉ ra URI chính thức của tài nguyên vừa sinh ra.',
    },
  ],
  interview: [
    {
      question: 'Sự khác nhau giữa `PUT` và `PATCH` là gì? Cả hai có đều Idempotent không?',
      answer:
        '`PUT` thay thế toàn bộ tài nguyên bằng bản mới nên luôn **Idempotent** (gọi 1 lần hay 5 lần với cùng payload thì tài nguyên cuối cùng vẫn y hệt). `PATCH` chỉ cập nhật một phần tài nguyên; nó có thể Idempotent nếu truyền giá trị tuyệt đối (`{ "status": "PAID" }`), nhưng **không** Idempotent nếu truyền phép biến đổi tương đối (`{ "op": "increment", "field": "views" }`).',
    },
    {
      question: 'Tại sao nhiều team nói họ viết REST API nhưng thực chất chỉ đang ở Richardson Level 2 chứ không lên Level 3 (HATEOAS)?',
      answer:
        'Vì HATEOAS đòi hỏi chuẩn hóa định dạng hypermedia (HAL, JSON:API) và phía client (React/Mobile) phải lập trình động theo `_links` thay vì hardcode luồng màn hình. Chi phí phát triển tăng cao trong khi lợi ích chủ yếu phát huy ở các public API sống hàng thập kỷ với rất nhiều bên thứ ba.',
    },
  ],
  deliverable: {
    title: 'Thiết kế lại bộ API "chắp vá" sang chuẩn REST Level 2',
    brief: `Một dự án cũ có 5 endpoint kiểu RPC sau:
1) \`POST /api/getAllProducts\`
2) \`POST /api/createNewProduct\`
3) \`GET /api/deleteProduct?id=45\`
4) \`POST /api/updateProductPrice\` (chỉ sửa giá của sản phẩm 45)
5) \`POST /api/getReviewsOfProduct?productId=45\`

Hãy viết lại cả 5 endpoint trên sang chuẩn REST Level 2, ghi rõ: **HTTP Method + URI + Status Code thành công**.`,
    rubric: [
      '40% Dùng đúng danh từ số nhiều (`/v1/products`, `/v1/products/45`, `/v1/products/45/reviews`), không còn động từ trong URL',
      '40% Chọn đúng HTTP Method (`GET`, `POST`, `DELETE`, `PATCH`) đặc biệt sửa lỗi `GET` xóa dữ liệu',
      '20% Ghi đúng Status Code tương ứng (`200`, `201`, `204`)',
    ],
    sampleSolution: `- 1) \`GET /v1/products\` → \`200 OK\`
- 2) \`POST /v1/products\` → \`201 Created\` (kèm header \`Location: /v1/products/46\`)
- 3) \`DELETE /v1/products/45\` → \`204 No Content\`
- 4) \`PATCH /v1/products/45\` (body: \`{ "price": 199000 }\`) → \`200 OK\`
- 5) \`GET /v1/products/45/reviews\` → \`200 OK\``,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Team mình có thao tác "Chuyển tiền từ tài khoản A sang tài khoản B". Nếu áp dụng REST cứng nhắc thì rất khó ghép vào `PUT /accounts`. Bạn thiết kế endpoint này ra sao?',
      expectedPoints: 'Biến hành động chuyển tiền thành một tài nguyên danh từ: `POST /v1/transfers` với body `{ fromAccountId, toAccountId, amount }`, trả về `201 Created` và mã giao dịch `trf_...`. Đi kèm header `Idempotency-Key` để chống trừ tiền hai lần khi mạng lag.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao một hệ thống REST tuân thủ đúng `GET` / `POST` và `Stateless` lại giúp hạ tầng CDN và Load Balancer hoạt động hiệu quả hơn hẳn so với API cái gì cũng nhét vào `POST /rpc`?',
      expectedPoints: 'Thứ nhất, CDN/Proxy hiểu ngữ nghĩa chuẩn HTTP nên tự động cache được các `GET` request có `Cache-Control` mà không cần viết cấu hình đặc thù (trong khi `POST` mặc định không được cache). Thứ hai, Stateless giúp Load Balancer định tuyến tự do và retry an toàn các `GET` request bị lỗi mạng mà không sợ mất session hay tạo trùng dữ liệu.',
    },
  ],
};
