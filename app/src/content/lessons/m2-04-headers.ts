import type { Lesson } from '../../types';

export const m2_04_headers: Lesson = {
  slug: 'm2-04-headers',
  module: 2,
  order: 4,
  code: '2.4',
  title: 'Headers quan trọng & Content Negotiation',
  subtitle: 'Hiểu sâu những "chiếc nhãn quyền lực" điều khiển định dạng dữ liệu, nén Brotli/Gzip giảm 80% dung lượng, bộ mã UTF-8, bảo mật và cơ chế Cache `Vary` trên web.',
  minutes: 20,
  level: 'intermediate',
  simulator: 'http-builder',
  practicalGoal: {
    goal: 'Đọc và cấu hình thành thạo các HTTP Headers cốt lõi để tối ưu tốc độ tải trang gấp 3–4 lần bằng Brotli/Gzip, xử lý đúng `Content-Type` UTF-8, tránh bug `req.body = undefined` và không làm hỏng CDN Cache.',
    applications: [
      {
        situation: 'Tối ưu tốc độ tải trang web cho người dùng 4G tại Việt Nam',
        howYouUseIt: 'Bật nén **Brotli (`br`)** và **Gzip** đúng cho văn bản (`HTML/CSS/JS/JSON/SVG`), tắt nén cho ảnh JPEG/WebP/MP4 và gắn đủ `Vary: Accept-Encoding` để CDN hoạt động chuẩn.',
      },
      {
        situation: 'Fix ngay bug kinh điển Frontend gọi `POST` mà Backend Express nhận `req.body = undefined` hoặc vỡ chữ tiếng Việt',
        howYouUseIt: 'Mở tab Network kiểm tra Request Header `Content-Type: application/json` và Response Header `Content-Type: ...; charset=utf-8`.',
      },
      {
        situation: 'Cấu hình Header bảo mật cho Nginx / API Gateway trước khi đưa dự án lên Production',
        howYouUseIt: 'Ẩn phiên bản phần mềm (`X-Powered-By`, `Server`), thêm `X-Content-Type-Options: nosniff` và tuyệt đối không tin tưởng `User-Agent` để phân quyền.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'DevOps / SRE', 'Performance Engineer'],
  },
  outcomes: [
    'Phân loại và đọc hiểu chính xác các nhóm Request Headers và Response Headers xuất hiện hằng ngày trong dự án thực tế',
    'Hiểu cơ chế **Content Negotiation** (thương lượng nội dung) qua các cặp `Accept` ↔ `Content-Type`, `Accept-Encoding` ↔ `Content-Encoding` và `Accept-Language`',
    'Biết cách cấu hình nén **Brotli (`br`) / Gzip** giảm 70–85% dung lượng văn bản, tránh lỗi nén thừa ảnh/video và bảo vệ CDN bằng header `Vary`',
    'Khắc phục triệt để lỗi vỡ font tiếng Việt (`charset=utf-8`), lỗi `req.body = undefined` và ẩn lộ thông tin phiên bản Server',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client / Chrome', sublabel: 'Accept: json · br · vi', x: 155, y: 230 },
    { id: 'cdn', kind: 'cdn', label: 'CDN / Edge Cache', sublabel: 'Đọc Vary: Accept-Encoding', x: 495, y: 120 },
    { id: 'gzip', kind: 'cache', label: 'Bộ nén br / gzip', sublabel: '500 KB → 110 KB (-78%)', x: 495, y: 340 },
    { id: 'server', kind: 'server', label: 'API Server', sublabel: 'Content-Type + UTF-8', x: 840, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'cdn', label: 'Request Headers' },
    { from: 'cdn', to: 'server', label: 'Forward nếu miss' },
    { from: 'client', to: 'gzip', label: 'Accept-Encoding', dashed: true },
    { from: 'gzip', to: 'server', label: 'Nén văn bản', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Cùng 1 đường dẫn `/products` — nhưng mỗi Client lại cần một kiểu dữ liệu khác!',
      shortTitle: 'Cần nhãn dán',
      phase: 'problem',
      body: 'Ngoài phần dữ liệu chính trong Body, Client và Server cần hàng loạt thỏa thuận ngầm: App mobile muốn nhận **JSON**, trình duyệt muốn **HTML**, điện thoại ở Việt Nam muốn **tiếng Việt**, và Chrome muốn nhận **file đã nén Brotli** cho nhẹ. Mọi thỏa thuận này đều diễn ra qua **HTTP Headers (`Key: Value`)**!',
      visibleNodes: ['client', 'server'],
      highlight: ['client'],
      packets: [{ from: 'client', to: 'server', type: 'request', label: 'GET /products (nhận dạng gì?)' }],
      metrics: { 'Định dạng': 'Key: Value', 'Hoa/Thường': 'Không phân biệt tên' },
    },
    {
      title: 'Bước 2: Content Negotiation — cặp đôi kinh điển `Accept` ↔ `Content-Type`',
      shortTitle: 'Accept & Type',
      phase: 'solution',
      body: 'Client gửi yêu cầu định dạng qua header **`Accept: application/json`** (*"Tôi ưu tiên nhận JSON"*). Server đọc yêu cầu đó, đóng gói đúng chuỗi JSON rồi dán nhãn **`Content-Type: application/json; charset=utf-8`** ở phản hồi để Client biết chính xác cách mở hộp dữ liệu!',
      visibleNodes: ['client', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Accept: application/json' },
        { from: 'server', to: 'client', type: 'response', label: 'Content-Type: application/json' },
      ],
      metrics: { 'Client đề xuất': 'Accept', 'Server xác nhận': 'Content-Type' },
      callouts: [
        {
          kind: 'key',
          text: 'Chiều gửi lên (`POST`/`PUT`), chính Client cũng PHẢI gắn `Content-Type: application/json` — nếu quên, Express/Spring sẽ bỏ qua không parse Body làm `req.body` bị `undefined`!',
        },
      ],
    },
    {
      title: 'Bước 3: MIME Type & `charset=utf-8` — chặn đứng lỗi vỡ chữ tiếng Việt `Ã¡o dÃ i`!',
      shortTitle: 'UTF-8 & MIME',
      phase: 'solution',
      body: 'Giá trị của `Content-Type` gọi là **MIME Type** (ví dụ `text/html`, `application/json`, `image/webp`, `multipart/form-data` khi upload file). Với văn bản tiếng Việt, bắt buộc gắn thêm **`; charset=utf-8`** — nếu thiếu, trình duyệt có thể đoán sai bảng mã Latin-1 biến chữ `"Áo dài"` thành ký tự rác `Ã o dÃ i`!',
      visibleNodes: ['client', 'server'],
      highlight: ['client', 'server'],
      packets: [
        { from: 'server', to: 'client', type: 'response', label: 'text/html; charset=utf-8' },
      ],
      metrics: { 'Upload file': 'multipart/form-data', 'Tiếng Việt': 'charset=utf-8' },
    },
    {
      title: 'Bước 4: Nén siêu nhẹ qua mạng — `Accept-Encoding` ↔ `Content-Encoding`',
      shortTitle: 'Nén br / gzip',
      phase: 'solution',
      body: 'Trình duyệt tự động báo **`Accept-Encoding: gzip, deflate, br`** (*"Tôi giải nén được Brotli và Gzip"*). Server chạy bộ nén biến file JavaScript/JSON nặng **`500 KB`** xuống chỉ còn **`110 KB`** rồi gắn nhãn **`Content-Encoding: br`** — tải nhanh gấp 4 lần trên mạng 4G!',
      visibleNodes: ['client', 'gzip', 'server'],
      highlight: ['gzip'],
      packets: [
        { from: 'client', to: 'gzip', type: 'request', label: 'Accept-Encoding: br, gzip' },
        { from: 'gzip', to: 'client', type: 'response', label: 'Content-Encoding: br (110 KB!)' },
      ],
      metrics: { 'Trước nén': '500 KB', 'Sau Brotli (br)': '110 KB (-78%)' },
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng nén ảnh JPEG / PNG / MP4!',
          text: 'Ảnh JPEG, WebP, PNG và video MP4 **đã được nén sẵn rồi**. Bật Gzip/Brotli cho chúng vừa đốt CPU server vô ích vừa khiến file còn **to hơn** vài byte!',
        },
      ],
    },
    {
      title: 'Bước 5: Header cứu nguy CDN Cache — tại sao bắt buộc phải có `Vary: Accept-Encoding`?',
      shortTitle: 'Header Vary',
      phase: 'problem',
      body: 'Giả sử Khách #1 (Chrome mới, có `br`) gọi `/app.js`, CDN lưu bản nén **Brotli** vào Cache. Một giây sau Khách #2 (công cụ cũ không biết giải nén Brotli) gọi `/app.js` — nếu thiếu **`Vary: Accept-Encoding`**, CDN sẽ gửi thẳng cục byte nén Brotli cho Khách #2 khiến họ bị lỗi toàn bộ trang! `Vary` ra lệnh cho CDN **lưu tách riêng từng phiên bản** theo header tương ứng.',
      visibleNodes: ['client', 'cdn', 'server'],
      highlight: ['cdn'],
      packets: [
        { from: 'server', to: 'cdn', type: 'response', label: 'Content-Encoding: br + Vary: Accept-Encoding' },
        { from: 'cdn', to: 'client', type: 'response', label: 'Trả đúng bản khớp từng Client ✓' },
      ],
      metrics: { 'Header bảo vệ': 'Vary: Accept-Encoding', 'Bẫy': 'Đừng Vary: User-Agent!' },
      callouts: [
        {
          kind: 'good',
          text: 'Mẹo Senior: **Tuyệt đối không đặt `Vary: User-Agent`** lên CDN vì có hàng chục nghìn chuỗi User-Agent khác nhau — Cache Hit Rate sẽ tụt từ 95% xuống dưới 5%!',
        },
      ],
    },
    {
      title: 'Bước 6: Thương lượng ngôn ngữ bằng `Accept-Language` & trọng số ưu tiên `q`',
      shortTitle: 'Ngôn ngữ & q',
      phase: 'solution',
      body: 'Trình duyệt của người dùng Việt Nam tự động gửi **`Accept-Language: vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7`**. Số `q` (Quality Value, từ `0.0` đến `1.0`, mặc định `1.0`) biểu thị độ ưu tiên: ưu tiên cao nhất là tiếng Việt (`1.0`), nếu trang chưa có bản tiếng Việt thì tự lùi sang tiếng Anh Mỹ (`0.8`).',
      visibleNodes: ['client', 'server'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Accept-Language: vi-VN,en;q=0.8' },
        { from: 'server', to: 'client', type: 'response', label: 'Content-Language: vi' },
      ],
      metrics: { 'Mặc định q': '1.0 (cao nhất)', 'Ưu tiên giảm': '0.9 → 0.8 → 0.7' },
    },
    {
      title: 'Bước 7: Bộ tứ Headers định danh, xác thực & điều khiển luồng',
      shortTitle: 'Auth & Host',
      phase: 'solution',
      body: 'Đi làm mỗi ngày bạn sẽ gặp liên tục 4 cái tên quyền lực: **`Host`** (bắt buộc trong HTTP/1.1), **`Authorization`** (mang `Bearer <jwt>` hoặc `Basic ...`), **`Cache-Control`** (quyết định lưu cache bao lâu, ví dụ `max-age=3600` hay `no-store`), và **`Location`** (URL đích khi trả mã `301`, `302` hoặc `201 Created`).',
      visibleNodes: ['client', 'cdn', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Host + Authorization: Bearer ...' },
        { from: 'server', to: 'client', type: 'response', label: 'Cache-Control + Location' },
      ],
      metrics: { 'Xác thực API': 'Authorization', 'Điều khiển Cache': 'Cache-Control' },
    },
    {
      title: 'Bước 8: Header bảo mật — ẩn `X-Powered-By`, bật `nosniff` và đừng tin `User-Agent`!',
      shortTitle: 'Ẩn Server',
      phase: 'problem',
      body: 'Nhiều server mặc định "khoe" thẳng `X-Powered-By: Express` hay `Server: Apache/2.4.49` — giúp hacker tra ngay danh sách lỗ hổng CVE! Hãy **tắt các header tiết lộ phiên bản**, luôn bật **`X-Content-Type-Options: nosniff`** (cấm trình duyệt tự đoán chạy file ảnh thành JS), và nhớ **`User-Agent` có thể giả mạo trong 1 giây** bằng `curl.exe -A`!',
      visibleNodes: ['client', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'server', to: 'client', type: 'response', label: 'X-Content-Type-Options: nosniff' },
      ],
      metrics: { 'Chống MIME Sniff': 'nosniff', 'User-Agent': 'Không đáng tin để bảo mật!' },
      callouts: [
        {
          kind: 'changed',
          text: 'Trong **HTTP/2 và HTTP/3**, tên mọi Header được chuẩn hóa **viết thường toàn bộ** (`content-type`, `cache-control`) và được nén bằng thuật toán **HPACK / QPACK**!',
        },
      ],
    },
    {
      title: 'Bước 9: Tóm tắt bài 2.4 — Làm chủ bảng điều khiển HTTP Headers',
      shortTitle: 'Tóm tắt 2.4',
      phase: 'recap',
      body: 'HTTP Headers chính là bảng điều khiển thông minh của cả thế giới web. Hãy ghi nhớ 3 cặp đôi vàng: **`Accept` ↔ `Content-Type`**, **`Accept-Encoding` ↔ `Content-Encoding` (+ `Vary`)**, và **`Authorization` / `Cache-Control`**. Sang bài 2.5, ta sẽ khám phá cặp header đặc biệt nhất giúp website nhớ bạn đã đăng nhập: **`Set-Cookie` ↔ `Cookie`**!',
      visibleNodes: ['client', 'cdn', 'gzip', 'server'],
      packets: [{ from: 'server', to: 'client', type: 'response', label: 'Headers chuẩn & tối ưu!' }],
      metrics: { 'Thực hành': 'HTTP Builder & curl.exe -H', 'Bài tiếp': '2.5 Cookies & Session' },
    },
  ],
  theory: {
    intro:
      'Nếu HTTP Body là "món hàng đặt bên trong thùng carton", thì **HTTP Headers** là toàn bộ hệ thống tem nhãn vận chuyển, chỉ dẫn mở hộp, hóa đơn và con dấu kiểm định dán bên ngoài thùng. Hiểu sâu các cặp Header thương lượng nội dung (Content Negotiation) và nén dữ liệu giúp bạn biến một trang web chậm chạp thành siêu nhanh chỉ bằng vài dòng cấu hình.',
    beginnerAnalogy: {
      headline: 'Content Negotiation giống hệt việc ghi chú dặn dò quán ăn khi đặt giao hàng!',
      story:
        'Khi đặt một suất bún bò giao về nhà, ngoài tên món chính (`URL`), bạn luôn đính kèm các tờ ghi chú (`Request Headers`) cho quán:\n- **"Cho em hộp giấy thay vì hộp xốp nhé"** (`Accept: application/json`) → Quán đóng đúng hộp giấy và dán tem ngoài nắp: *"Bên trong là hộp giấy, tiếng Việt UTF-8"* (`Content-Type: application/json; charset=utf-8`).\n- **"Hút chân không cho gọn nhé, nhà em có kéo cắt xịn"** (`Accept-Encoding: br, gzip`) → Quán hút chân không gói đồ nhỏ lại còn 1/4 để shipper phóng siêu nhanh, dán tem *"Đã hút chân không bằng máy Brotli"* (`Content-Encoding: br`).\n- **"Nếu quán để sẵn đồ ở tủ giữ nhiệt giao nhanh (CDN), nhớ phân tách tủ hút chân không riêng và tủ thường riêng nhé!"** (`Vary: Accept-Encoding`) — kẻo giao nhầm túi hút chân không cho ông cụ không có kéo!\n- **"Em là thành viên VIP thẻ #9988"** (`Authorization: Bearer ...`) → Quán kiểm tra mã thẻ hợp lệ rồi mới phục vụ đặc quyền.',
      mapping: [
        { realLife: 'Ghi chú "Cho tôi hộp giấy / định dạng JSON"', techConcept: '`Accept`', meaning: 'Client khai báo kiểu dữ liệu (MIME Type) mình ưu tiên muốn nhận.' },
        { realLife: 'Tem dán ngoài hộp "Bên trong là JSON UTF-8"', techConcept: '`Content-Type`', meaning: 'Chỉ rõ định dạng chính xác và bảng mã ký tự của phần Body để bên nhận giải mã đúng.' },
        { realLife: 'Đề nghị hút chân không cho nhẹ khi vận chuyển', techConcept: '`Accept-Encoding` ↔ `Content-Encoding`', meaning: 'Thương lượng nén văn bản bằng `br` (Brotli) hoặc `gzip` giúp giảm 70–85% kích thước.' },
        { realLife: 'Phân tách tủ giữ nhiệt theo loại túi đóng gói', techConcept: '`Vary: Accept-Encoding`', meaning: 'Ra lệnh cho CDN/Proxy lưu riêng bản nén và không nén để không gửi nhầm.' },
        { realLife: 'Thẻ thành viên VIP kẹp cùng đơn hàng', techConcept: '`Authorization`', meaning: 'Mang theo Bearer Token hoặc chứng chỉ xác thực danh tính cho mỗi request.' },
      ],
    },
    sections: [
      {
        heading: '1. Phân loại 4 nhóm HTTP Headers cốt lõi bạn sẽ gặp mỗi ngày',
        paragraphs: [
          'Theo **RFC 9110**, tên Header **không phân biệt chữ hoa/chữ thường** (`Content-Type` và `content-type` hoàn toàn giống nhau; riêng HTTP/2 và HTTP/3 bắt buộc chuẩn hóa viết thường toàn bộ để nén HPACK/QPACK hiệu quả). Ta chia các Header quan trọng nhất thành 4 nhóm rõ ràng:',
        ],
        table: {
          headers: ['Header', 'Chiều', 'Nhóm & Tác dụng cốt lõi'],
          rows: [
            ['`Host`', 'Request', '**Định tuyến:** Bắt buộc trong HTTP/1.1 — chỉ định tên miền đích trên server Virtual Hosting.'],
            ['`Accept` / `Accept-Language`', 'Request', '**Thương lượng:** Định dạng (`application/json`) và ngôn ngữ ưu tiên (`vi-VN,vi;q=0.9,en;q=0.8`).'],
            ['`Accept-Encoding` / `Content-Encoding`', 'Req ↔ Res', '**Nén dữ liệu:** Thương lượng thuật toán nén (`br` Brotli, `gzip`, `zstd`) giảm 70–85% dung lượng văn bản.'],
            ['`Content-Type`', 'Cả hai', '**Mô tả Body:** Kiểu MIME + bảng mã (`application/json; charset=utf-8`, `multipart/form-data`, `image/webp`).'],
            ['`Authorization`', 'Request', '**Xác thực:** Mang mã xác thực API (`Bearer <jwt_token>`, `Basic <base64>`).'],
            ['`Cache-Control` / `Vary` / `ETag`', 'Cả hai', '**Tối ưu Cache:** Quy định thời gian sống cache (`max-age=3600`, `no-store`) và khóa tách phiên bản cache (`Vary`).'],
            ['`Location`', 'Response', '**Điều hướng:** URL đích mới cho mã `301`/`302`/`307` hoặc URL tài nguyên vừa tạo cho `201 Created`.'],
            ['`X-Content-Type-Options`', 'Response', '**Bảo mật:** Giá trị `nosniff` cấm trình duyệt tự đoán kiểu file để chống tấn công XSS qua file upload.'],
          ],
        },
      },
      {
        heading: '2. Content Negotiation hoạt động thế nào trên thực tế (kèm trọng số `q`)?',
        paragraphs: [
          'Cơ chế **Server-driven Content Negotiation** cho phép cùng một URL duy nhất (ví dụ `/api/products`) phục vụ được nhiều loại thiết bị, ngôn ngữ và định dạng ảnh khác nhau (ví dụ trình duyệt mới nhận ảnh siêu nhẹ `image/avif` hoặc `image/webp`, trình duyệt cũ nhận `image/jpeg`). Client liệt kê danh sách ưu tiên kèm trọng số chất lượng **`q` (quality factor)** từ `0` đến `1` (không ghi nghĩa là `q=1.0`):',
        ],
        code: {
          language: 'http',
          caption: 'Phiên thương lượng định dạng, ngôn ngữ và nén Brotli trên đường dây',
          content: `=== CLIENT ĐỀ NGHỊ (REQUEST) ===
GET /api/products?q=ao HTTP/1.1
Host: api.shop.vn
Accept: application/json, text/html;q=0.8, */*;q=0.5
Accept-Language: vi-VN,vi;q=0.9,en-US;q=0.7
Accept-Encoding: br, gzip, deflate

=== SERVER CHỐT & TRẢ LỜI (RESPONSE) ===
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Language: vi
Content-Encoding: br
Vary: Accept, Accept-Encoding, Accept-Language
Content-Length: 1840

<1.840 byte dữ liệu JSON đã nén Brotli — thay vì 8.200 byte gốc!>`,
        },
        bullets: [
          'Nếu Client yêu cầu một định dạng mà Server hoàn toàn không thể đáp ứng (ví dụ Client chỉ gửi `Accept: application/xml` nhưng API chỉ hỗ trợ JSON), Server chuẩn RFC sẽ trả mã **`406 Not Acceptable`**.',
          'Với `Accept-Encoding`, thứ tự ưu tiên của Server hiện đại thường là **`zstd` / `br` (Brotli) → `gzip` → không nén**.',
        ],
      },
      {
        heading: '3. So sánh thuật toán nén trên web: Gzip vs Brotli (`br`) vs Zstandard (`zstd`)',
        paragraphs: [
          'Bật nén văn bản qua HTTP là một trong những tối ưu hiệu năng có tỷ lệ **lợi ích / công sức cao nhất** trong ngành web. Chỉ cần bật nén cho HTML, CSS, JavaScript, JSON và SVG, lượng dữ liệu tải qua mạng giảm ngay 70–85%:',
        ],
        table: {
          headers: ['Thuật toán', 'Mã header', 'Mức nén (so với gốc)', 'Lưu ý triển khai thực tế'],
          rows: [
            ['**Gzip**', '`gzip`', 'Giảm ~65–75%', 'Hỗ trợ 100% mọi trình duyệt & công cụ cũ từ hàng chục năm trước; chạy tốt trên cả HTTP và HTTPS.'],
            ['**Brotli** (Google)', '`br`', 'Giảm ~75–85% (nhỏ hơn Gzip 15–25%)', 'Tích hợp sẵn từ điển từ khóa web (HTML/JS/CSS); **chỉ hỗ trợ trên HTTPS**; nên nén sẵn (pre-compress) file tĩnh mức cao lúc build và dùng mức 4–5 cho API động để đỡ tốn CPU.'],
            ['**Zstandard** (Meta)', '`zstd`', 'Nén tương đương Brotli nhưng giải nén cực nhanh', 'Chrome 123+, Edge, Firefox mới đã hỗ trợ trên HTTPS; cực kỳ phù hợp cho API JSON động tốc độ cao.'],
          ],
        },
      },
      {
        heading: '4. Những loại `Content-Type` bắt buộc phải thuộc khi làm Frontend & Backend',
        paragraphs: [
          'Khi Client gửi dữ liệu lên Server (`POST`, `PUT`, `PATCH`), `Content-Type` quyết định **chính xác cách phần Body được mã hóa** và middleware nào phía Backend sẽ giải mã nó:',
        ],
        bullets: [
          '**`application/json; charset=utf-8`:** Chuẩn mặc định của 95% REST API hiện đại (Express dùng `express.json()` để đọc).',
          '**`application/x-www-form-urlencoded`:** Định dạng mặc định của thẻ `<form>` HTML truyền thống (`name=An&age=25`, chỉ gửi chữ, không gửi được file nhị phân).',
          '**`multipart/form-data; boundary=----WebKitFormBoundary...`:** Bắt buộc dùng khi **upload file** (ảnh đại diện, PDF, video) kèm các trường text — chuỗi `boundary` đóng vai trò vách ngăn chia từng phần dữ liệu bên trong Body. **Mẹo hay:** Khi dùng `new FormData()` với `fetch()` trong JS, **TUYỆT ĐỐI KHÔNG tự tay gán `Content-Type: multipart/form-data`** — hãy để trình duyệt tự sinh header kèm chuỗi `boundary` chính xác!',
          '**`application/octet-stream`:** Dòng byte nhị phân tổng quát, thường kết hợp header `Content-Disposition: attachment; filename="hoa-don.pdf"` để trình duyệt hiện hộp thoại **Tải file xuống máy** thay vì mở thẳng trên tab.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Nén nhầm ảnh JPEG / PNG / WebP / Video MP4 bằng Gzip/Brotli',
        scenario: 'Kỹ sư cấu hình Nginx bật `gzip_types *;` để "nén tất cả cho nhanh" bao gồm cả `.jpg`, `.png`, `.webp`, `.mp4`, `.zip`.',
        impact: 'Các định dạng media và file nén vốn **đã đạt ngưỡng nén tối đa (entropy cao)** — chạy Gzip đè lên vừa đốt nóng CPU server (tăng độ trễ TTFB), vừa làm kích thước file **tăng thêm vài chục byte** phần tiêu đề nén!',
        mitigation: 'Chỉ cấu hình nén `br`/`gzip` cho các MIME Type dạng văn bản (`text/html`, `text/css`, `application/javascript`, `application/json`, `image/svg+xml`, `application/xml`) và bỏ qua file quá nhỏ (< 1 KB).',
      },
      {
        title: 'Gắn thủ công `Content-Type: multipart/form-data` khi upload file bằng `fetch(FormData)`',
        scenario: 'Frontend tạo `const fd = new FormData(); fd.append("avatar", file);` rồi cẩn thận viết thêm `headers: { "Content-Type": "multipart/form-data" }`.',
        impact: 'Backend (Multer/Spring) lập tức báo lỗi **`400 Bad Request: Multipart: Boundary not found`** vì thiếu chuỗi `; boundary=...` phân tách các trường file!',
        mitigation: 'Khi truyền `FormData` vào `fetch()`, **xóa bỏ hoàn toàn dòng `Content-Type`** trong `headers` — trình duyệt sẽ tự động điền chuẩn xác `multipart/form-data; boundary=----...`.',
      },
      {
        title: 'Lỗ hổng MIME Sniffing khiến file ảnh upload bị chạy như mã JavaScript độc hại',
        scenario: 'Người dùng upload 1 file đặt tên `avatar.jpg` nhưng bên trong chứa đoạn mã `<script>alert(1)</script>`. Server phục vụ file đó mà không gắn `X-Content-Type-Options: nosniff`.',
        impact: 'Trình duyệt cũ có tính năng "đoán nội dung" (MIME Sniffing), thấy bên trong có thẻ `<script>` nên tự ý thực thi như HTML/JS → gây lỗ hổng XSS nghiêm trọng!',
        mitigation: 'Luôn gắn header bảo mật **`X-Content-Type-Options: nosniff`** trên mọi phản hồi từ Nginx/CDN/App Server để ép trình duyệt tuân thủ tuyệt đối đúng `Content-Type` đã khai báo.',
      },
      {
        title: 'Đặt nhầm `Vary: User-Agent` hoặc `Vary: *` phá nát hiệu suất CDN Cache',
        scenario: 'Đội web muốn trả giao diện khác nhau cho mobile và desktop nên thêm `Vary: User-Agent` vào toàn bộ phản hồi trang chủ.',
        impact: 'Có hàng chục nghìn chuỗi `User-Agent` khác nhau giữa các phiên bản Chrome/iOS/Android → CDN phải tạo hàng chục nghìn bản sao cache riêng biệt, đẩy **Cache Hit Rate tụt xuống gần 0%** và đánh sập Origin Server!',
        mitigation: 'Chỉ dùng `Vary` cho các header có ít giá trị hữu hạn như `Accept-Encoding` (chỉ có br/gzip/none); nếu cần phân tách mobile/desktop trên CDN, chuẩn hóa ở Edge thành 1 header gọn như `X-Device: mobile | desktop`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Tin tưởng header `User-Agent` hoặc `Referer` để kiểm tra bảo mật',
        junior: 'Viết `if (req.headers["user-agent"].includes("MyShopApp"))` rồi bỏ qua xác thực vì nghĩ chỉ app mobile của mình mới gửi được chuỗi đó.',
        senior: 'Hiểu mọi Request Header phía Client đều có thể giả mạo trong 1 giây bằng `curl.exe -A "MyShopApp"` — không bao giờ dùng `User-Agent` hay `Referer` làm rào chắn bảo mật thay cho xác thực thật (`Authorization` / mTLS / HMAC).',
      },
      {
        topic: 'Debug lỗi `req.body` bị `undefined` khi Frontend gửi `POST` JSON',
        junior: 'Đổi tên biến, kiểm tra lại hàm `JSON.stringify()` cả tiếng đồng hồ mà không mở tab Network.',
        senior: 'Mở ngay tab Network → Request Headers kiểm tra dòng `Content-Type: application/json` (và xác nhận backend có gắn `express.json()`), tìm ra lỗi trong 10 giây.',
      },
      {
        topic: 'Tối ưu nén Brotli cho tài nguyên tĩnh vs API động',
        junior: 'Bật Brotli mức nén tối đa (`level 11`) trực tiếp theo thời gian thực (on-the-fly) cho mọi API JSON.',
        senior: 'Hiểu Brotli level 11 cực chậm CPU — chỉ dùng level 11 để **nén sẵn (pre-compress) lúc build** cho file tĩnh JS/CSS, còn API động chạy mức 4–5 (nhanh tương đương Gzip mà nén vẫn nhỏ hơn).',
      },
      {
        topic: 'Cấu hình Header bảo mật mặc định trên Server',
        junior: 'Để nguyên cấu hình mặc định của Express/Nginx trả về `X-Powered-By: Express` và `Server: nginx/1.18.0`.',
        senior: 'Tắt ngay `app.disable("x-powered-by")`, bật `server_tokens off;` trên Nginx và gắn bộ header phòng thủ cơ bản (`X-Content-Type-Options: nosniff`, `Referrer-Policy`).',
      },
    ],
    myths: [
      {
        myth: 'Gửi chuỗi `JSON.stringify(data)` lên server là server tự biết đó là JSON, không cần header `Content-Type`.',
        truth: 'Sai hoàn toàn! Nếu không có `Content-Type: application/json`, hầu hết web framework (Express `express.json()`, Spring `@RequestBody`, FastAPI) sẽ **bỏ qua không parse Body** (hoặc trả `415 Unsupported Media Type`), khiến `req.body` rỗng `undefined`!',
      },
      {
        myth: 'Tên HTTP Header phân biệt chữ hoa/chữ thường nên viết `content-type` thay vì `Content-Type` sẽ bị lỗi.',
        truth: 'Theo RFC 9110, **tên** của mọi HTTP Header hoàn toàn **không phân biệt chữ hoa thường** (`Authorization` = `authorization`). Thậm chí trong HTTP/2 và HTTP/3, chuẩn bắt buộc tên header phải viết thường toàn bộ! (Tuy nhiên **giá trị** của header như chuỗi Token thì CÓ phân biệt hoa thường).',
      },
      {
        myth: 'Bật nén Gzip/Brotli cho TẤT CẢ mọi loại file (kể cả ảnh và video) sẽ giúp web nhanh nhất có thể.',
        truth: 'Ngược lại! Ảnh JPEG, PNG, WebP và video MP4 đã được nén bằng thuật toán chuyên dụng rồi. Bật Gzip/Brotli lên chúng chỉ làm tốn CPU server, tăng độ trễ và có thể làm file to thêm.',
      },
      {
        myth: 'Header `Content-Length` luôn đo kích thước gốc chưa nén của file JSON/HTML.',
        truth: 'Sai! Khi bật `Content-Encoding: br` (hoặc `gzip`), `Content-Length` đo chính xác **số byte thực sự truyền qua mạng SAU KHI ĐÃ NÉN**. (Trên Chrome DevTools, đó chính là con số `transferred` nằm ở dòng trên của cột Size!).',
      },
    ],
    references: [
      { label: 'RFC 9110 Section 12 — Content Negotiation', url: 'https://datatracker.ietf.org/doc/html/rfc9110#name-content-negotiation' },
      { label: 'MDN — HTTP Headers Reference', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers' },
      { label: 'MDN — HTTP Compression & Content-Encoding', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Compression' },
      { label: 'web.dev — Enable Text Compression (Brotli & Gzip)', url: 'https://web.dev/articles/uses-text-compression' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Shopee / Tiki',
      tag: 'Brotli giảm 78% băng thông',
      title: 'Gói JavaScript 520 KB chỉ còn 112 KB qua mạng nhờ cặp `Accept-Encoding: br`',
      story:
        'Nếu bạn mở DevTools trên `shopee.vn` hoặc `vnexpress.net` và bật hiển thị 2 dòng ở cột Size, bạn sẽ thấy một file bundle JS có kích thước thật (`resources`) lên tới `520 kB`, nhưng dung lượng truyền qua mạng (`transferred`) chỉ vỏn vẹn **`112 kB`** nhờ Response Header `content-encoding: br`. Với hàng chục triệu lượt tải mỗi ngày tại Việt Nam, chỉ riêng header nén Brotli đã giúp tiết kiệm hàng chục tỷ đồng chi phí băng thông CDN mỗi năm và giúp người dùng 4G tải trang nhanh hơn 3–4 lần.',
      takeaway: 'Luôn kiểm tra `content-encoding: br` (hoặc `gzip`) trên mọi tài nguyên HTML, CSS, JS, JSON trước khi phát hành sản phẩm.',
    },
    {
      app: 'Cloudflare Polish / Cloudinary (Image Negotiation)',
      tag: 'Accept cho hình ảnh thế hệ mới',
      title: 'Cùng 1 đường dẫn `/banner.jpg` nhưng Chrome nhận ảnh AVIF/WebP nhẹ bằng 1/3!',
      story:
        'Các hệ thống CDN ảnh hiện đại đọc header **`Accept: image/avif,image/webp,image/png,*/*`** của trình duyệt gửi lên. Dù thẻ HTML vẫn viết `<img src="/banner.jpg">`, CDN tự động chuyển đổi và trả về định dạng **AVIF** hoặc **WebP** nhẹ hơn 60–70% kèm `Content-Type: image/avif` và `Vary: Accept` — trình duyệt mới tải siêu nhanh mà trình duyệt cũ vẫn nhận ảnh JPEG bình thường không hề bị lỗi ảnh vỡ!',
      takeaway: 'Content Negotiation không chỉ dành cho JSON/HTML mà còn là vũ khí tối ưu hình ảnh tự động của các CDN lớn.',
    },
    {
      app: 'GitHub REST API & Media Types tùy biến',
      tag: 'Versioning bằng Accept Header',
      title: 'Cách GitHub cho phép chọn định dạng thô, HTML hay Diff trên cùng 1 URL',
      story:
        'Khi gọi API xem một Pull Request trên GitHub (`GET /repos/owner/repo/pulls/42`), mặc định gửi `Accept: application/vnd.github+json` sẽ nhận dữ liệu JSON chi tiết. Nhưng nếu bạn đổi thành `Accept: application/vnd.github.diff`, vẫn đúng đường dẫn đó nhưng GitHub trả về ngay bản vá mã nguồn (git diff) dạng văn bản thuần sẵn sàng tải về!',
      takeaway: 'Hiểu `Accept` và MIME Type mở ra tư duy thiết kế API linh hoạt đẳng cấp quốc tế.',
    },
  ],
  lab: {
    summary: 'Thử nghiệm đổi `Accept` giữa `application/json` và `text/html` trong bộ mô phỏng **HTTP Builder** phía trên, sau đó chạy 5 lệnh `curl.exe` trong PowerShell để tận mắt kiểm chứng Content Negotiation, nén Brotli/Gzip và bẫy thiếu `Content-Type`.',
    tools: ['HTTP Builder', 'PowerShell', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Kiểm chứng nén Gzip/Brotli và so sánh kích thước trước vs sau nén',
        instruction: 'Dùng `curl.exe -I` có gắn header `Accept-Encoding: br, gzip` tới `https://vnexpress.net` để xem server phản hồi `content-encoding` và `vary: accept-encoding`.',
        command: 'curl.exe -I -H "Accept-Encoding: br, gzip" https://vnexpress.net',
        expectedOutput: 'HTTP/2 200\ncontent-type: text/html; charset=utf-8\ncontent-encoding: gzip\nvary: Accept-Encoding',
        tip: 'Thử chạy lại lệnh trên nhưng bỏ `-H "Accept-Encoding: br, gzip"` để so sánh xem server có bỏ header `content-encoding` không!',
      },
      {
        title: 'Bước 2: Thương lượng định dạng bằng header `Accept` (JSON vs HTML)',
        instruction: 'Gửi request tới `https://api.shop.vn/products` với header `Accept: application/json` để nhận phản hồi JSON.',
        command: 'curl.exe -H "Accept: application/json" https://api.shop.vn/products',
        expectedOutput: '< HTTP/2 200 OK\n< content-type: application/json; charset=utf-8\n{"products":[{"id":1,"name":"Ao thun"}]}',
      },
      {
        title: 'Bước 3: Gọi đúng URL đó nhưng đổi `Accept` sang `text/html`',
        instruction: 'Giữ nguyên URL nhưng đổi sang `-H "Accept: text/html"` để thấy Server thương lượng trả về HTML thay vì JSON.',
        command: 'curl.exe -H "Accept: text/html" https://api.shop.vn/products',
        expectedOutput: '< HTTP/2 200 OK\n< content-type: text/html; charset=utf-8\n<ul><li>Ao thun</li></ul>',
      },
      {
        title: 'Bước 4: Tự chứng minh `User-Agent` dễ bị giả mạo trong 1 giây',
        instruction: 'Dùng cờ `-A` (User-Agent) của `curl.exe` gửi tới `https://httpbin.org/headers` — bạn sẽ thấy server tin sái cổ rằng lệnh Terminal của bạn là một chiếc iPhone!',
        command: 'curl.exe -A "MySecretMobileApp/2.0 (iPhone)" https://httpbin.org/headers',
        expectedOutput: '{\n  "headers": {\n    "Host": "httpbin.org",\n    "User-Agent": "MySecretMobileApp/2.0 (iPhone)"\n  }\n}',
      },
      {
        title: 'Bước 5: Kiểm tra header bảo mật `x-content-type-options` và `server` của 1 trang thật',
        instruction: 'Chạy `curl.exe -I https://github.com` và quan sát bộ Response Headers chuẩn mực của GitHub (`content-type`, `x-content-type-options: nosniff`, `vary`).',
        command: 'curl.exe -I https://github.com',
        expectedOutput: 'HTTP/2 200\ncontent-type: text/html; charset=utf-8\nvary: X-PJAX, X-PJAX-Container, Accept-Encoding, Accept\nx-content-type-options: nosniff',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi server nén nội dung theo `Accept-Encoding` mà đi qua CDN, việc quên gắn `Vary: Accept-Encoding` có thể làm hỏng trang web của một bộ phận người dùng?',
      'Điều gì sẽ xảy ra với `req.body` trong Express khi Frontend gọi `fetch()` với `body: JSON.stringify(data)` nhưng quên header `Content-Type: application/json`?',
      'Vì sao khi upload ảnh bằng `FormData` trong trình duyệt, lập trình viên KHÔNG nên tự tay viết dòng `Content-Type: multipart/form-data`?',
    ],
  },
  quiz: [
    {
      id: 'm2-04-q1',
      kind: 'single',
      prompt: 'Cặp HTTP Header nào dùng để thương lượng nén dữ liệu (Brotli / Gzip) giữa Client và Server?',
      options: [
        'Accept-Charset và Content-Type',
        'Accept-Encoding và Content-Encoding',
        'Transfer-Encoding và Content-Length',
        'Content-Disposition và Accept-Ranges',
      ],
      correctIndex: 1,
      explanation: 'Client khai báo các thuật toán nén mình giải mã được qua `Accept-Encoding: br, gzip`; Server nén Body và báo thuật toán đã dùng qua `Content-Encoding: br`.',
    },
    {
      id: 'm2-04-q2',
      kind: 'single',
      prompt: 'Loại tài nguyên nào dưới đây **KHÔNG NÊN** bật nén Gzip/Brotli trên Nginx hoặc Web Server?',
      options: [
        'Trang tài liệu HTML và bộ mã định kiểu CSS dung lượng lớn',
        'Phản hồi dữ liệu API JSON và tệp định dạng XML văn bản',
        'Mã nguồn JavaScript đã đóng gói và ảnh vector định dạng SVG',
        'Tệp ảnh JPEG, WebP và video định dạng MP4',
      ],
      correctIndex: 3,
      explanation: 'JPEG, WebP, PNG, MP4 đã được nén chuyên dụng từ trước nên chạy Gzip/Brotli đè lên vừa lãng phí CPU vừa có thể làm tăng dung lượng file. (Lưu ý `SVG` là văn bản XML nên nén Brotli cực kỳ hiệu quả!).',
    },
    {
      id: 'm2-04-q3',
      kind: 'incident',
      context: 'Frontend gọi `fetch("/api/orders", { method: "POST", body: JSON.stringify({ productId: 101 }) })`. Request gửi đi có đủ JSON trong tab Payload, nhưng Backend Express luôn nhận `req.body` là `undefined` dù đã khai báo `app.use(express.json())`!',
      prompt: 'Nguyên nhân khả năng cao nhất gây ra lỗi này là gì?',
      options: [
        'Backend thiếu header `Accept: application/json` nên middleware không đọc được dữ liệu JSON',
        'Thiếu header `Content-Type: application/json` nên `express.json()` bỏ qua phần Body',
        'Hàm `JSON.stringify()` tự động thêm dấu cách thừa khiến bộ phân tích cú pháp JSON báo lỗi ngầm',
        'Trình duyệt chặn gửi Body của phương thức `POST` do thiếu cấu hình `Transfer-Encoding: chunked`',
      ],
      correctIndex: 1,
      explanation: 'Middleware `express.json()` kiểm tra header `Content-Type` có khớp `application/json` hay không trước khi parse. Mặc định `fetch()` với chuỗi string gắn `text/plain;charset=UTF-8`, khiến `req.body` bị `undefined`.',
    },
    {
      id: 'm2-04-q4',
      kind: 'incident',
      context: 'Một hệ thống API bật nén `Content-Encoding: br` (Brotli) phía sau Cloudflare CDN nhưng quên không trả về header `Vary: Accept-Encoding`. Sau khi khách dùng Chrome truy cập, hàng loạt thiết bị IoT cũ (chỉ đọc văn bản thô, không hỗ trợ Brotli) gọi vào đúng endpoint đó bỗng nhận toàn ký tự nhị phân lỗi không đọc được JSON!',
      prompt: 'Vì sao các thiết bị IoT cũ bị lỗi và cách khắc phục đúng chuẩn RFC là gì?',
      options: [
        'CDN cần thêm header `Vary: User-Agent` để tách riêng bản cache cho từng dòng thiết bị IoT và trình duyệt',
        'Thiếu `Vary: Accept-Encoding` khiến CDN trả nhầm bản nén `br` cho IoT; cần gắn thêm header này',
        'Do máy chủ bật HTTPS kèm chứng chỉ TLS 1.3 mới nên thiết bị IoT cũ không giải mã được chuỗi JSON',
        'Do thiếu header `X-Content-Type-Options: nosniff` nên thiết bị IoT tự đoán sai định dạng dữ liệu',
      ],
      correctIndex: 1,
      explanation: 'Header `Vary: Accept-Encoding` báo cho CDN lưu riêng phiên bản nén `br`, `gzip` và không nén. Không dùng `Vary: User-Agent` vì làm nát tỷ lệ Cache Hit.',
    },
    {
      id: 'm2-04-q5',
      kind: 'single',
      prompt: 'Khi upload ảnh bằng `fetch()` với `body: formData` (`new FormData()`), tại sao bạn KHÔNG nên tự tay thêm header `"Content-Type": "multipart/form-data"`?',
      options: [
        'Vì trình duyệt sẽ từ chối gửi tệp nhị phân nếu header `Content-Type` không khớp chính xác định dạng ảnh',
        'Tự ghi đè sẽ làm mất phần `; boundary=...` do trình duyệt tự sinh, khiến Backend không parse được',
        'Vì chuẩn HTTP/2 đã loại bỏ hoàn toàn `multipart/form-data` và bắt buộc mã hóa tệp ảnh sang chuỗi Base64',
        'Vì `fetch()` chỉ cho phép tự đặt `Content-Type` khi gửi chuỗi JSON, còn upload tệp phải dùng XMLHttpRequest',
      ],
      correctIndex: 1,
      explanation: 'Khi không tự đặt `Content-Type`, trình duyệt sẽ tự điền chuẩn `multipart/form-data; boundary=----...` khớp chính xác với ranh giới trong phần Body.',
    },
    {
      id: 'm2-04-q6',
      kind: 'single',
      prompt: 'Quy tắc chuẩn RFC 9110 về chữ hoa / chữ thường đối với **tên** của HTTP Header là gì?',
      options: [
        'Phân biệt chặt chẽ hoa thường và bắt buộc viết hoa chữ cái đầu mỗi từ ngăn bởi dấu gạch nối',
        'Không phân biệt hoa thường, và HTTP/2–3 chuẩn hóa tên header thành chữ thường toàn bộ',
        'Chỉ không phân biệt hoa thường trên HTTP/1.1, còn từ HTTP/2 trở đi bắt buộc phân biệt chặt',
        'Tất cả tên header chuẩn RFC phải viết hoa chữ đầu, còn header tùy biến phải viết in hoa hết',
      ],
      correctIndex: 1,
      explanation: 'Tên header HTTP không phân biệt hoa thường; HTTP/2 và HTTP/3 chuẩn hóa viết thường hoàn toàn để tối ưu nén tiêu đề HPACK/QPACK.',
    },
  ],
  interview: [
    {
      question: 'Tại sao Brotli (`br`) ngày càng được ưu tiên hơn Gzip cho website hiện đại, và khi cấu hình Brotli trên Production cần tránh sai lầm hiệu năng nào?',
      answer:
        'Brotli nén dữ liệu văn bản (HTML, CSS, JS, JSON) nhỏ hơn Gzip khoảng 15–25% nhờ tích hợp sẵn từ điển tĩnh cho các từ khóa web phổ biến, trong khi tốc độ giải nén trên trình duyệt rất nhanh (chỉ hỗ trợ qua HTTPS). Sai lầm phổ biến nhất là bật Brotli mức nén cao nhất (`level 11`) theo thời gian thực cho API JSON động — level 11 cực kỳ tốn CPU và làm tăng vọt TTFB! Cách chuẩn Production là: **nén sẵn (pre-compress) mức 11 lúc build** cho file tĩnh JS/CSS, còn dữ liệu API động chỉ nén on-the-fly ở **mức 4–5** (nhanh tương đương Gzip mà vẫn nhỏ hơn).',
    },
    {
      question: 'Giải thích cơ chế hoạt động của header `Vary` trên CDN. Tại sao `Vary: Accept-Encoding` là bắt buộc nhưng `Vary: User-Agent` hay `Vary: Cookie` lại là thảm họa?',
      answer:
        '`Vary` chỉ định cho Cache trung gian (CDN/Reverse Proxy) những Request Header nào phải được gộp vào **Cache Key** cùng với URL. Với `Vary: Accept-Encoding`, tập giá trị rất nhỏ (chỉ khoảng 3–4 biến thể: `br`, `gzip`, `zstd`, không nén) nên CDN giữ Cache Hit Rate cực cao mà vẫn trả đúng định dạng nén. Ngược lại, `User-Agent` có hàng chục nghìn biến thể còn `Cookie` riêng biệt cho từng người dùng — đưa vào `Vary` sẽ làm bùng nổ số lượng bản sao cache, đánh sập Cache Hit Rate xuống gần 0% và dội toàn bộ tải về Origin Server.',
    },
    {
      question: 'Header `X-Content-Type-Options: nosniff` ngăn chặn kiểu tấn công bảo mật nào?',
      answer:
        'Nó tắt tính năng **MIME Sniffing** (tự đoán kiểu nội dung bằng cách đọc vài byte đầu của file) của trình duyệt. Nếu thiếu `nosniff`, kẻ tấn công có thể upload một file chứa mã HTML/JavaScript ẩn dưới đuôi `.txt` hoặc `.jpg`; khi nạn nhân truy cập file đó, trình duyệt có thể tự đoán nhầm thành `text/html` và thực thi mã độc (Stored XSS). Khi có `nosniff`, trình duyệt bắt buộc phải tuân thủ tuyệt đối kiểu MIME server khai báo trong `Content-Type`.',
    },
  ],
  deliverable: {
    title: 'Thiết kế bộ Response Headers tối ưu Hiệu năng & Bảo mật cho 3 loại tài nguyên Production',
    brief: `Bạn đang cấu hình Nginx / API Gateway cho một website thương mại điện tử tiếng Việt. Hãy viết chính xác bộ Response Headers tối ưu cho cả 3 loại tài nguyên sau:
1) API tìm kiếm sản phẩm trả JSON tiếng Việt (\`/api/products?q=áo\`)
2) File JavaScript đã băm tên bất biến sau khi build (\`/assets/app.9c4f1e.js\`)
3) File ảnh banner đã băm tên bất biến (\`/assets/hero.8f91a2.webp\`).
Cho mỗi loại, ghi rõ: \`Content-Type\`, có bật \`Content-Encoding: br\` không, \`Vary\` (nếu cần), \`Cache-Control\` và header bảo mật \`X-Content-Type-Options\`. Kèm giải thích ngắn gọn lý do.`,
    rubric: [
      '30% Khai báo chính xác 100% MIME `Content-Type` kèm `charset=utf-8` cho dữ liệu văn bản (`application/json`, `application/javascript`) và `image/webp` cho ảnh',
      '30% Áp dụng nén `br` + `Vary: Accept-Encoding` đúng cho JSON & JS, tuyệt đối KHÔNG nén lại ảnh `image/webp`',
      '20% Cấu hình `Cache-Control` hợp lý (ngắn hạn cho API tìm kiếm; `public, max-age=31536000, immutable` cho file tĩnh có hash)',
      '20% Có đủ ý thức bảo mật (`X-Content-Type-Options: nosniff`, tắt `X-Powered-By`) và giải thích rõ ràng',
    ],
    sampleSolution: `- **1) API tìm kiếm JSON (\`/api/products?q=áo\`):**
  - \`Content-Type: application/json; charset=utf-8\` (tránh vỡ chữ tiếng Việt)
  - \`Content-Encoding: br\` (nén mức 4–5 on-the-fly vì là JSON văn bản)
  - \`Vary: Accept-Encoding\` (tránh CDN trả nhầm bản nén cho client cũ)
  - \`Cache-Control: public, max-age=60\` (hoặc \`private, no-store\` nếu có giá cá nhân hóa)
  - \`X-Content-Type-Options: nosniff\`
- **2) File JS có hash (\`/assets/app.9c4f1e.js\`):**
  - \`Content-Type: application/javascript; charset=utf-8\`
  - \`Content-Encoding: br\` (nén sẵn mức 11 lúc build để tiết kiệm CPU!) + \`Vary: Accept-Encoding\`
  - \`Cache-Control: public, max-age=31536000, immutable\` (cache cứng 1 năm vì đổi code là đổi hash tên file)
  - \`X-Content-Type-Options: nosniff\`
- **3) File ảnh WebP có hash (\`/assets/hero.8f91a2.webp\`):**
  - \`Content-Type: image/webp\`
  - **KHÔNG dùng** \`Content-Encoding: br\` (WebP đã nén sẵn — nén thêm tốn CPU và phình dung lượng!)
  - \`Cache-Control: public, max-age=31536000, immutable\`
  - \`X-Content-Type-Options: nosniff\` (và tắt \`Server\` / \`X-Powered-By\` trên toàn hệ thống).`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu một API trả dữ liệu dạng Streaming (ví dụ ChatGPT đổ từng chữ hoặc xuất file CSV 1 triệu dòng) chưa biết trước tổng dung lượng, làm sao truyền qua HTTP khi không thể đặt `Content-Length`?',
      expectedPoints: 'Trong HTTP/1.1, Server sử dụng header `Transfer-Encoding: chunked`: gửi dữ liệu thành nhiều khúc nhỏ, mỗi khúc ghi độ dài hex ở đầu và kết thúc bằng khúc độ dài `0\\r\\n\\r\\n`. Trong HTTP/2 và HTTP/3, giao thức bỏ `Transfer-Encoding: chunked` vì cơ chế khung nhị phân `DATA` frame tự mang độ dài và đánh dấu kết thúc bằng cờ `END_STREAM`.',
    },
    {
      role: 'Security Lead',
      question: 'Tại sao không nên để server trả công khai header `Server: Express/4.18.2` hoặc `X-Powered-By: PHP/7.4.3`, và chỉ ẩn chúng đi đã đủ an toàn chưa?',
      expectedPoints: 'Tiết lộ chính xác tên và phiên bản phần mềm giúp công cụ quét tự động của kẻ tấn công đối chiếu ngay danh sách lỗ hổng CVE tương ứng để khai thác. Tắt `X-Powered-By` và `server_tokens off` là bước vệ sinh cơ bản (defense-in-depth), nhưng **chưa đủ** — quan trọng nhất vẫn là vá cập nhật phiên bản phần mềm, cấu hình phân quyền và các header bảo mật (`CSP`, `HSTS`, `nosniff`).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Sau khi đội Dev bật nén Brotli `level 11` trên toàn bộ API Gateway, băng thông ra ngoài giảm 60% nhưng CPU của cụm Gateway tăng vọt lên 95% và độ trễ P99 tăng gấp 3 lần. Bạn xử lý sự cố này như thế nào?',
      expectedPoints: 'Brotli ở mức nén 11 tốn CPU gấp hàng chục lần Gzip cho dữ liệu động. Cần hạ ngay mức nén Brotli động trên API Gateway xuống **`level 4` hoặc `5`** (hoặc chuyển sang `gzip` mức 5–6 / `zstd` mức 3), đồng thời chỉ giữ Brotli mức 11 dạng **nén sẵn (pre-compressed `.br`)** cho tài nguyên tĩnh JS/CSS trên CDN.',
    },
  ],
};
