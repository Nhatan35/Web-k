import type { Lesson } from '../../types';

export const m2_01_http_anatomy: Lesson = {
  slug: 'm2-01-http-anatomy',
  module: 2,
  order: 1,
  code: '2.1',
  title: 'Cấu trúc Request & Response',
  subtitle: 'Mổ xẻ bản chất văn bản trần trụi của HTTP: Start-line, Headers, dòng trống CRLF, Body và lý do HTTP cố tình chọn thiết kế không nhớ trạng thái (Stateless).',
  minutes: 20,
  level: 'beginner',
  simulator: 'http-builder',
  practicalGoal: {
    goal: 'Đọc hiểu từng dòng của một bản tin HTTP/1.1 Request & Response nguyên bản trên đường dây, không còn coi Express/Spring/Fetch là "hộp đen", và thiết kế server Stateless sẵn sàng mở rộng.',
    applications: [
      {
        situation: 'Đọc kết quả `curl.exe -v` hoặc tab Network → Headers khi API báo lỗi lạ',
        howYouUseIt: 'Nhìn đúng thứ tự **Request Line → Request Headers → Status Line → Response Headers → Body** để phát hiện thiếu `Host`, sai `Content-Type` hay đứt `Content-Length`.',
      },
      {
        situation: 'Thiết kế Backend chuẩn bị chạy nhiều máy chủ phía sau Load Balancer',
        howYouUseIt: 'Không bao giờ lưu giỏ hàng hay phiên đăng nhập trong biến RAM nội bộ của Node.js/Java; đẩy state ra Redis/Database dùng chung để giữ server hoàn toàn **Stateless**.',
      },
      {
        situation: 'Debug sự cố Proxy / Reverse Proxy (Nginx, Cloudflare) trả lỗi `400 Bad Request` hoặc treo kết nối',
        howYouUseIt: 'Kiểm tra ranh giới bản tin HTTP: header `Host`, `Content-Length`, `Transfer-Encoding: chunked` và ký tự xuống dòng chuẩn `CRLF (\\r\\n)`.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'QA / Tester', 'DevOps / SRE'],
  },
  outcomes: [
    'Đọc hiểu và tự viết tay trọn vẹn 4 thành phần của một HTTP/1.1 Request và HTTP/1.1 Response thô chuẩn RFC 9112',
    'Giải thích chính xác vai trò sống còn của dòng trống CRLF (`\\r\\n\\r\\n`), header `Host` và `Content-Length` trên đường ống TCP',
    'Hiểu bản chất `Stateless` (không lưu trạng thái) của HTTP — vì sao đây là nền tảng giúp web mở rộng lên hàng trăm máy chủ',
    'Tự chạy và kiểm chứng một HTTP Server thuần bằng `node:http` không cần framework kèm lệnh `curl.exe -v` trên Windows',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Trình duyệt', sublabel: 'Gửi HTTP Request', x: 155, y: 230 },
    { id: 'wire', kind: 'router', label: 'Đường ống TCP/TLS', sublabel: 'Chữ chuẩn RFC 9112', x: 425, y: 230 },
    { id: 'server', kind: 'server', label: 'Web Server', sublabel: 'App Server Stateless', x: 695, y: 155 },
    { id: 'redis', kind: 'cache', label: 'Redis / DB chung', sublabel: 'Lưu giỏ hàng & Session', x: 845, y: 330 },
  ],
  edges: [
    { from: 'client', to: 'wire', label: 'Request văn bản' },
    { from: 'wire', to: 'server', label: 'Phân tích & xử lý' },
    { from: 'server', to: 'redis', label: 'Đọc/ghi trạng thái', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Đường ống TCP đã thông — nhưng hai máy tính nói ngôn ngữ gì?',
      shortTitle: 'Cần ngôn ngữ',
      phase: 'problem',
      body: 'Kết thúc Module 1, trình duyệt của bạn ở Hà Nội và máy chủ ở Singapore đã bắt tay `TCP` xong xuôi — giống như đã nhấc điện thoại nối dây thành công. Nhưng nếu bên này nói bừa `"cho tui xem giỏ hàng"`, máy chủ sẽ hoàn toàn bó tay! Cả thế giới web cần một khuôn mẫu văn bản thống nhất tuyệt đối: đó chính là **`HTTP`**.',
      visibleNodes: ['client', 'wire', 'server'],
      highlight: ['wire'],
      packets: [{ from: 'client', to: 'server', type: 'error', label: 'Nói tiếng gì cho máy hiểu?' }],
      metrics: { 'Tầng mạng': 'Application (Lớp 4)', 'Chuẩn hiện hành': 'RFC 9110 & 9112' },
    },
    {
      title: 'Bước 2: Request Line — dòng mở đầu chỉ đúng 3 món cách nhau bằng dấu cách',
      shortTitle: 'Request Line',
      phase: 'setup',
      body: 'Mọi bản tin **HTTP Request** đều mở màn bằng đúng 1 dòng gọi là **Request Line**, gồm 3 phần: **Hành động (Method)** + **Đường dẫn (Request Target)** + **Phiên bản HTTP**. Ví dụ: `POST /api/orders HTTP/1.1`. Chỉ đọc đúng dòng đầu tiên này, Server đã biết ngay bạn muốn làm gì và nhắm vào tài nguyên nào!',
      visibleNodes: ['client', 'wire', 'server'],
      highlight: ['client'],
      packets: [{ from: 'client', to: 'wire', type: 'request', label: 'POST /api/orders HTTP/1.1' }],
      metrics: { 'Method': 'POST', 'Target': '/api/orders', 'Version': 'HTTP/1.1' },
      callouts: [
        {
          kind: 'key',
          text: 'Request Line trong HTTP/1.1 không viết `https://api.shop.vn/api/orders` mà chỉ viết phần đường dẫn `/api/orders` — tên miền `api.shop.vn` được đặt ở dòng header `Host` ngay bên dưới!',
        },
      ],
    },
    {
      title: 'Bước 3: Request Headers — những chiếc nhãn dán `Key: Value` ngoài phong bì',
      shortTitle: 'Headers nhãn',
      phase: 'setup',
      body: 'Ngay dưới Request Line là danh sách các dòng **Headers** theo cặp `Tên: Giá trị`, mỗi dòng kết thúc bằng `\\r\\n` (CRLF). Trong HTTP/1.1, duy nhất header **`Host`** là bắt buộc phải có (ví dụ `Host: api.shop.vn`). Ngoài ra còn có `Content-Type` (kiểu dữ liệu gửi lên), `Content-Length` (độ dài tính bằng byte) và `Authorization` (thẻ đăng nhập).',
      visibleNodes: ['client', 'wire', 'server'],
      highlight: ['wire'],
      packets: [
        { from: 'client', to: 'wire', type: 'request', label: 'Host: api.shop.vn' },
        { from: 'wire', to: 'server', type: 'request', label: 'Content-Type + Length' },
      ],
      metrics: { 'Header bắt buộc': 'Host', 'Ký tự cuối dòng': 'CRLF (\\r\\n)' },
    },
    {
      title: 'Bước 4: Dòng trống `\\r\\n\\r\\n` — vạch biên giới chia đôi Headers và Body',
      shortTitle: 'Dòng trống',
      phase: 'solution',
      body: 'Trên đường ống `TCP`, dữ liệu chảy sang Server như một dòng byte liên tục không có ngăn cách tự nhiên. Làm sao Server biết chỗ nào kết thúc Headers để chuyển sang đọc dữ liệu thật? Nhờ **1 dòng trống duy nhất** (`\\r\\n\\r\\n`)! Gặp dòng trống này, bộ đọc HTTP lập tức đóng phần Headers lại và đọc tiếp phần **Body** theo đúng số byte ghi ở `Content-Length`.',
      visibleNodes: ['client', 'wire', 'server'],
      highlight: ['wire', 'server'],
      packets: [{ from: 'wire', to: 'server', type: 'event', label: 'Gặp \\r\\n\\r\\n → Hết Headers!' }],
      metrics: { 'Ranh giới': '1 dòng trống CRLF', 'Độ dài Body': 'Content-Length (bytes)' },
      callouts: [
        {
          kind: 'good',
          text: 'Nhờ biết trước đúng số byte trong `Content-Length`, Server đọc vừa khít hết Body là biết Request #1 đã kết thúc — sẵn sàng đọc tiếp Request #2 trên **cùng 1 đường ống TCP Keep-Alive**!',
        },
      ],
    },
    {
      title: 'Bước 5: Request Body (Payload) — ruột phong bì chứa dữ liệu thật',
      shortTitle: 'Body dữ liệu',
      phase: 'solution',
      body: 'Sau dòng trống là phần **Body** chứa nội dung chính bạn gửi lên: chuỗi JSON đặt đơn hàng `{"productId":101,"qty":2}`, dữ liệu form đăng nhập, hoặc các byte nhị phân của tấm ảnh đại diện bạn tải lên. Với các request chỉ đọc như `GET`, phần Body thường để trống hoàn toàn.',
      visibleNodes: ['client', 'wire', 'server'],
      highlight: ['server'],
      packets: [{ from: 'client', to: 'server', type: 'request', label: 'Body: {"productId":101,"qty":2}' }],
      metrics: { 'Payload': 'JSON / Form / File', 'GET Body': 'Rỗng (không dùng)' },
    },
    {
      title: 'Bước 6: HTTP Response — khuôn mẫu trả lời đối xứng y hệt Request',
      shortTitle: 'Status Line',
      phase: 'solution',
      body: 'Xử lý xong đơn hàng, Server viết ngược lại một bản tin **HTTP Response** theo cấu trúc đối xứng: dòng 1 là **Status Line** (`HTTP/1.1 201 Created` gồm phiên bản + mã 3 chữ số + mô tả ngắn), tiếp đến **Response Headers** (`Content-Type`, `Content-Length`, `Date`), 1 dòng trống, và cuối cùng là **Response Body** (JSON, HTML hoặc ảnh).',
      visibleNodes: ['client', 'wire', 'server'],
      highlight: ['server', 'client'],
      packets: [
        { from: 'server', to: 'wire', type: 'response', label: 'HTTP/1.1 201 Created' },
        { from: 'wire', to: 'client', type: 'response', label: 'Headers + Body JSON' },
      ],
      metrics: { 'Status Line': 'HTTP/1.1 201 Created', 'Ngăn cách': 'CRLF (\\r\\n\\r\\n)' },
    },
    {
      title: 'Bước 7: Đặc tính gây bất ngờ nhất — HTTP hoàn toàn Stateless (Không có trí nhớ!)',
      shortTitle: 'Stateless',
      phase: 'problem',
      body: 'Vừa gửi xong `201 Created` cho Request #1, bản thân giao thức HTTP **xóa sạch trí nhớ** về bạn! Một giây sau bạn gửi Request #2 hỏi `"Cho tôi xem đơn hàng của tôi"`, Server coi bạn như người lạ hoàn toàn — trừ khi ở MỌI request, Client tự gửi kèm thẻ nhận diện (`Cookie` hoặc `Authorization: Bearer ...`).',
      visibleNodes: ['client', 'wire', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Req #1: Tôi là An' },
        { from: 'client', to: 'server', type: 'request', label: 'Req #2: Đơn của tôi?' },
        { from: 'server', to: 'client', type: 'error', label: '401 — Bạn là ai thế?' },
      ],
      metrics: { 'Trí nhớ giao thức': '0 (Stateless)', 'Giải pháp': 'Gửi kèm Cookie / Token' },
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng nhầm với "TCP Keep-Alive"!',
          text: 'Dù 2 request đi chung trên 1 đường ống TCP Keep-Alive, ở tầng HTTP chúng vẫn **độc lập và không nhớ nhau** — mỗi request vẫn phải mang đầy đủ thẻ xác thực riêng.',
        },
      ],
    },
    {
      title: 'Bước 8: Tại sao Stateless lại là "siêu năng lực" để Scale lên 100 máy chủ?',
      shortTitle: 'Scale 100 máy',
      phase: 'solution',
      body: 'Nếu Server lưu trạng thái khách trong RAM cục bộ, bạn sẽ bị khóa chặt vào đúng 1 máy chủ đó — máy đó hỏng là mất sạch phiên! Khi App Server giữ thiết kế **Stateless** và đẩy giỏ hàng/phiên vào **Redis/Database dùng chung**, Shopee có thể bật 100 App Server giống hệt nhau: Request #1 vào máy A, Request #2 vào máy B đều đọc được đúng dữ liệu của bạn!',
      visibleNodes: ['client', 'wire', 'server', 'redis'],
      highlight: ['server', 'redis'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'GET /cart + Cookie: sid=9f8' },
        { from: 'server', to: 'redis', type: 'request', label: 'Tra Redis: sid=9f8 → An' },
        { from: 'server', to: 'client', type: 'response', label: '200 OK (Đúng giỏ của An!)' },
      ],
      metrics: { 'App Server': 'Stateless (nhân bản dễ)', 'Trạng thái': 'Lưu tập trung tại Redis/DB' },
      callouts: [
        {
          kind: 'key',
          text: 'Quy tắc vàng kiến trúc Backend: **App Server phải Stateless — State (trạng thái) luôn sống ở Database hoặc Redis dùng chung!**',
        },
      ],
    },
    {
      title: 'Bước 9: Tóm tắt bài 2.1 — HTTP trần trụi thật ra rất đơn giản!',
      shortTitle: 'Tóm tắt 2.1',
      phase: 'recap',
      body: 'Mọi framework web khổng lồ (Express, NestJS, Spring Boot, FastAPI) cuối cùng cũng chỉ làm 2 việc: đọc chuỗi văn bản `Start-line → Headers → Dòng trống → Body` từ socket TCP, rồi viết lại đúng khuôn mẫu Response. Hiểu xong bài này, bạn đã mở khóa cách đọc `curl.exe -v` như kỹ sư Senior — bài 2.2 ta sẽ mổ xẻ các động từ GET, POST, PUT, PATCH, DELETE!',
      visibleNodes: ['client', 'wire', 'server', 'redis'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Start-line + Headers + Body' },
        { from: 'server', to: 'client', type: 'response', label: 'Status-line + Headers + Body' },
      ],
      metrics: { 'Nắm vững': '4 phần HTTP + Stateless', 'Bài kế tiếp': '2.2 HTTP Methods' },
    },
  ],
  theory: {
    intro:
      'Mọi tương tác trên web hiện đại — từ bấm thả tim trên Facebook, tra cứu đơn hàng Shopee đến chuyển khoản ngân hàng — ở tầng ứng dụng đều được đóng gói thành một cặp **HTTP Request và HTTP Response**. Khi hiểu cấu trúc văn bản trần trụi của HTTP chuẩn RFC 9110/9112, bạn sẽ không còn nhìn các framework web như "ma thuật" mà có thể tự chẩn đoán lỗi mạng từ tận gốc rễ.',
    beginnerAnalogy: {
      headline: 'HTTP giống hệt tờ "Phiếu yêu cầu hành chính" nộp qua quầy Một Cửa!',
      story:
        'Hãy tưởng tượng bạn đi làm thủ tục ở bộ phận Một Cửa:\n- **Request Line (Dòng 1):** Tiêu đề tờ phiếu viết gọn theo đúng mẫu nhà nước: *"XIN NỘP — Hồ sơ cấp giấy — Mẫu 1.1"* (`POST /ho-so HTTP/1.1`). Cán bộ liếc 1 giây là biết bạn muốn làm thủ tục gì.\n- **Headers (Nhãn dán ngoài bìa):** Ghi các thông tin phụ trợ: *Nộp tới phòng ban nào (`Host`), bên trong là giấy hay USB (`Content-Type`), hồ sơ dày bao nhiêu trang (`Content-Length`), số Căn cước công dân (`Authorization`)*.\n- **Dòng trống (`\\r\\n\\r\\n`):** Một đường kẻ trống rõ ràng ngăn cách giữa phần thông tin bìa hồ sơ và phần giấy tờ bên trong.\n- **Body (Ruột hồ sơ):** Các tờ khai chi tiết đặt bên trong bìa (nếu bạn chỉ tới *hỏi thông tin* bằng `GET` thì bìa hồ sơ không cần kẹp ruột).\n- **Stateless (Không nhớ mặt khách):** Quầy tiếp hàng vạn người mỗi ngày nên cán bộ **không ghi nhớ bạn trong đầu**. Mỗi lần quay lại hỏi tiến độ, bạn đều phải xuất trình lại số biên nhận hoặc thẻ căn cước (`Cookie`/`Token`) — nhờ vậy bạn nộp ở quầy số 1 rồi sang quầy số 5 hỏi kết quả, cán bộ quầy số 5 vẫn tra sổ chung (`Redis/DB`) và trả lời bạn ngay lập tức!',
      mapping: [
        {
          realLife: 'Tiêu đề tờ đơn (Hành động + Tên thủ tục + Mẫu)',
          techConcept: 'Request Line (`POST /orders HTTP/1.1`)',
          meaning: 'Dòng đầu tiên khai báo Method, đường dẫn tài nguyên và phiên bản HTTP.',
        },
        {
          realLife: 'Thông tin nhãn dán ngoài bìa hồ sơ',
          techConcept: 'HTTP Headers (`Key: Value`)',
          meaning: 'Metadata phụ trợ điều khiển tên miền đích, định dạng dữ liệu, độ dài và xác thực.',
        },
        {
          realLife: 'Đường kẻ trống ngăn bìa hồ sơ với tờ khai',
          techConcept: 'Dòng trống CRLF (`\\r\\n\\r\\n`)',
          meaning: 'Ký hiệu báo cho trình phân tích HTTP biết phần Headers đã hết và phần Body bắt đầu.',
        },
        {
          realLife: 'Tờ khai chi tiết / ảnh giấy tờ kẹp bên trong',
          techConcept: 'HTTP Body (Payload)',
          meaning: 'Dữ liệu thật truyền đi: JSON đơn hàng, mã HTML trang web, ảnh hoặc video.',
        },
        {
          realLife: 'Quầy nào cũng xử lý được miễn có mã hồ sơ tra sổ chung',
          techConcept: 'Thiết kế `Stateless` + Store dùng chung',
          meaning: 'Cho phép nhân bản 100 App Server giống hệt nhau để chịu tải mà không bị mất phiên.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Nhìn tận mắt 1 cặp HTTP/1.1 Request & Response nguyên bản trên đường dây',
        paragraphs: [
          'Khác với nhiều giao thức nhị phân khó đọc, **HTTP/1.1** được thiết kế hoàn toàn bằng văn bản thuần (ASCII cho Start-line & Headers) để con người có thể đọc và debug trực tiếp. Theo chuẩn **RFC 9112**, mỗi dòng kết thúc bằng đúng 2 ký tự `CR` (`\\r`, mã 0x0D) và `LF` (`\\n`, mã 0x0A) — gọi tắt là **CRLF**.',
          'Dưới đây là chính xác từng ký tự đi qua đường ống TCP khi app di động tạo một đơn hàng mới và nhận phản hồi từ server:',
        ],
        code: {
          language: 'http',
          caption: 'Bản tin HTTP/1.1 thô (Raw Wire Format) chuẩn RFC 9112',
          content: `=== CLIENT GỬI LÊN (HTTP REQUEST) ===
POST /api/orders HTTP/1.1
Host: api.shop.vn
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json; charset=utf-8
Content-Length: 30

{"productId":101,"quantity":2}

=== SERVER TRẢ VỀ (HTTP RESPONSE) ===
HTTP/1.1 201 Created
Date: Wed, 23 Dec 2026 08:15:00 GMT
Content-Type: application/json; charset=utf-8
Content-Length: 45
Connection: keep-alive

{"orderId":8899,"status":"created","ok":true}`,
        },
        bullets: [
          '**Request Line:** `POST` (Method) · `/api/orders` (Request-target) · `HTTP/1.1` (Version).',
          '**Status Line:** `HTTP/1.1` (Version) · `201` (Status Code 3 chữ số) · `Created` (Reason Phrase mô tả ngắn cho người đọc; trong HTTP/2 & HTTP/3 phần chữ `Created` được bỏ đi để tiết kiệm byte).',
          '**Lưu ý cực quan trọng về `Content-Length`:** Con số này đếm **số byte UTF-8**, KHÔNG phải số ký tự! Ví dụ chữ `"Áo"` chỉ có 2 ký tự nhưng chiếm **3 byte** trong UTF-8 (`C3 81 6F`). Nếu tính nhầm bằng `str.length`, phần Body sẽ bị cắt cụt mất chữ cuối!',
        ],
      },
      {
        heading: '2. Giải phẫu 4 thành phần & sự khác biệt giữa Request và Response',
        paragraphs: [
          'Cả Request và Response đều chia sẻ chung 1 khung xương gồm 4 tầng rõ rệt. Điểm khác biệt duy nhất nằm ở dòng mở đầu (Start-line) và ngữ nghĩa các Header đi kèm:',
        ],
        table: {
          headers: ['Thành phần', 'Trong HTTP Request', 'Trong HTTP Response', 'Lưu ý kỹ thuật chuẩn RFC'],
          rows: [
            ['**1. Start-line**', '`Method + Path + Version` (ví dụ `GET /cart HTTP/1.1`)', '`Version + Status Code + Reason` (ví dụ `HTTP/1.1 200 OK`)', 'Không được chứa ký tự xuống dòng hoặc khoảng trắng thừa ở đường dẫn.'],
            ['**2. Headers**', 'Bắt buộc có `Host` trong HTTP/1.1; kèm `Accept`, `Cookie`, `Authorization`', '`Content-Type`, `Content-Length` (hoặc `Transfer-Encoding`), `Set-Cookie`, `Cache-Control`', 'Tên header không phân biệt hoa thường (`Host` = `host`); giá trị có thể phân biệt hoa thường.'],
            ['**3. Dòng trống**', 'Đúng 1 dòng rỗng `\\r\\n\\r\\n` ngay sau header cuối', 'Đúng 1 dòng rỗng `\\r\\n\\r\\n` ngay sau header cuối', 'Nếu thiếu dòng trống này, bên nhận sẽ chờ mãi không biết khi nào hết Headers!'],
            ['**4. Body**', 'Chứa JSON, form, file upload (chỉ dùng với `POST`/`PUT`/`PATCH`)', 'Chứa HTML, JSON, ảnh, video (trống với mã `204` hoặc `304` hoặc lệnh `HEAD`)', 'Cần khớp chính xác độ dài với `Content-Length` hoặc dùng `Transfer-Encoding: chunked`.'],
          ],
        },
      },
      {
        heading: '3. Tại sao HTTP/1.1 bắt buộc header `Host` và cách xác định điểm kết thúc Body?',
        paragraphs: [
          'Hai câu hỏi First Principles cực hay giúp bạn vượt qua vòng phỏng vấn kỹ thuật ngay lập tức: **(1) Ở tầng IP gói tin đã có địa chỉ IP server rồi, tại sao HTTP/1.1 vẫn bắt buộc phải có header `Host`?** Lý do là kỹ thuật **Virtual Hosting**: một máy chủ vật lý có 1 địa chỉ IP duy nhất (ví dụ trên Nginx, Cloudflare hoặc Vercel) có thể phục vụ cùng lúc 500 tên miền khác nhau (`shop-a.vn`, `blog-b.vn`, `api.shop.vn`).',
          'Không có header `Host`, server nhận gói tin vào cổng 80/443 sẽ không biết phải mở thư mục website nào → trả ngay lỗi `400 Bad Request`!',
          '**(2) Trên đường ống TCP Keep-Alive dùng lại cho nhiều request liên tiếp, làm sao bên nhận biết Body của bản tin #1 đã kết thúc?** HTTP/1.1 hỗ trợ 2 cơ chế chuẩn hóa:',
        ],
        bullets: [
          '**Cách A — `Content-Length` (biết trước tổng kích thước):** Server báo trước ví dụ `Content-Length: 1024`. Client đếm đủ đúng 1.024 byte sau dòng trống là lập tức kết thúc bản tin #1 và sẵn sàng dùng tiếp đường ống TCP đó.',
          '**Cách B — `Transfer-Encoding: chunked` (Streaming chưa biết tổng kích thước):** Khi server vừa truy vấn DB vừa đẩy dữ liệu ra dần (hoặc AI streaming từng chữ), server chia thành nhiều khúc nhỏ, mỗi khúc ghi độ dài dạng hệ thập lục phân (hex) ở đầu và kết thúc bằng khúc `0\\r\\n\\r\\n`.',
        ],
      },
      {
        heading: '4. Tại sao HTTP cố tình chọn thiết kế Stateless — đánh đổi và kiến trúc thực tế?',
        paragraphs: [
          'Khi Tim Berners-Lee thiết kế HTTP vào đầu thập niên 1990 và sau này cộng đồng chuẩn hóa lên HTTP/1.1, họ cố tình không lưu trạng thái người dùng trong bản thân giao thức HTTP.',
          'Nếu giao thức là **Stateful** (máy chủ phải ghi nhớ từng bước của từng khách trong RAM), hệ thống sẽ đối mặt với 3 bài toán nan giải: (a) tốn hàng chục GB RAM khi có hàng triệu khách đang mở trang nhưng không bấm gì, (b) máy chủ vừa khởi động lại là toàn bộ khách đang thanh toán bị văng sạch, (c) không thể thêm máy chủ thứ 2, thứ 3 một cách đơn giản.',
          'Bằng cách giữ **HTTP Stateless** và tách biệt lớp lưu trạng thái ra ngoài (Database hoặc Redis Cluster dùng chung), ta đạt được **Horizontal Scaling (mở rộng ngang)**: bất kỳ App Server nào nhận request cũng chỉ cần đọc thẻ nhận diện (`Cookie` hoặc `JWT`) trong request đó, tra cứu hoặc giải mã rồi trả kết quả.',
          'Đánh đổi nhỏ duy nhất là mỗi request phải gửi kèm thêm vài chục đến vài trăm byte header nhận diện — cái giá quá rẻ so với khả năng phục vụ hàng chục triệu người dùng đồng thời!',
        ],
      },
      {
        heading: '5. Quy trình 5 bước đọc & kiểm tra (Audit) một bản tin API Production thực chiến',
        paragraphs: [
          'Khi đọc tài liệu Swagger/OpenAPI, kiểm thử trên Postman hoặc mở tab Network của Chrome DevTools để bắt lỗi production, đừng nhìn lướt hỗn loạn. Hãy áp dụng quy trình 5 bước tuần tự dưới đây trên một giao dịch thật (`POST /v1/orders`) để rà soát trọn vẹn từ vỏ phong bì đến ruột dữ liệu.',
          '**Bước 1 — Kiểm tra URL & Method:** Xác nhận gọi đúng môi trường (`api.shop.vn` thay vì `staging`), đúng phiên bản (`/v1/orders`) và đúng Method (`POST`). **Bước 2 — Kiểm tra Headers cốt lõi:** Soi đủ `Authorization: Bearer ...`, `Content-Type: application/json; charset=utf-8` và `Idempotency-Key` cho thao tác ghi.',
          '**Bước 3 — Kiểm tra Request Body & kiểu dữ liệu:** Đối chiếu từng trường bắt buộc (required) và kiểu JSON: số tiền phải là số nguyên (`250000` VND, tránh float hay chuỗi `"250000"`), số lượng ≥ 1, và thời gian chuẩn **ISO-8601 UTC** (`2026-12-23T08:15:00Z`) để không lệch múi giờ.',
          '**Bước 4 — Đối chiếu Response Status & Schema:** Xác nhận tạo mới trả đúng `201 Created` (kèm header `Location`) và JSON trả về đủ trường cam kết (`orderId`, `status`, `createdAt`). **Bước 5 — Ghi nhận `X-Request-Id`:** Sao chép mã truy vết này từ Response Headers vào báo cáo lỗi để tra log server trong vài giây.',
        ],
        table: {
          headers: ['Bước kiểm tra', 'Vị trí cần soi', 'Tiêu chí đạt chuẩn (Pass)', 'Lỗi phổ biến ngoài thực tế'],
          rows: [
            ['**Bước 1: URL + Method**', 'Request Line & `Host`', 'Đúng tên miền môi trường, đúng prefix `/v1/...`, đúng động từ `POST`', 'Gọi nhầm URL staging lên production; thiếu dấu `/` hoặc gửi nhầm `GET` thay vì `POST`.'],
            ['**Bước 2: Headers cốt lõi**', 'Request Headers', 'Có `Authorization`, `Content-Type: application/json; charset=utf-8` và `Idempotency-Key`', 'Quên `Content-Type` làm `req.body` rỗng; gửi token hết hạn; thiếu `Idempotency-Key` gây tạo trùng đơn.'],
            ['**Bước 3: Request Body**', 'Payload JSON gửi đi', 'Đủ trường bắt buộc; tiền là số nguyên VND (`250000`); thời gian chuẩn ISO-8601 UTC (`...Z`)', 'Gửi tiền dạng chuỗi `"250000"` hoặc float `19.99` lệch làm tròn; gửi ngày `23/12/2026` thiếu múi giờ.'],
            ['**Bước 4: Response & Schema**', 'Status Line + Response Body', 'Đúng mã `201 Created` (kèm `Location`); JSON khớp tên trường, kiểu dữ liệu và không thừa dữ liệu nhạy cảm', 'Trả `200 OK` cho mọi lỗi; sai tên trường (`order_id` vs `orderId`); lỡ lộ `passwordHash` hoặc lỗi SQL.'],
            ['**Bước 5: Truy vết (`X-Request-Id`)**', 'Response Headers', 'Có `X-Request-Id` (UUID duy nhất) khớp giữa API Gateway, App Server và log Database', 'Báo lỗi chỉ chụp màn hình đỏ mà không có `X-Request-Id` khiến kỹ sư mò kim đáy bể giữa triệu dòng log.'],
          ],
        },
        code: {
          language: 'http',
          caption: 'Bản tin POST /v1/orders chuẩn Production có chú thích đủ 5 bước kiểm tra',
          content: `=== REQUEST (Client -> API Gateway -> Order Service) ===
# [Bước 1] Kiểm tra Method, đường dẫn phiên bản và tên miền đích
POST /v1/orders HTTP/1.1
Host: api.shop.vn

# [Bước 2] Kiểm tra Xác thực, Định dạng JSON và Chìa khóa chống trùng
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
Content-Type: application/json; charset=utf-8
Idempotency-Key: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d
Content-Length: 156

# [Bước 3] Kiểm tra kiểu dữ liệu: amount là integer VND, orderedAt chuẩn ISO-8601 UTC
{
  "customerId": "usr_9042",
  "items": [{ "sku": "AO-XL-01", "qty": 2 }],
  "amount": 250000,
  "currency": "VND",
  "orderedAt": "2026-12-23T08:15:00Z"
}

=== RESPONSE (Order Service -> Client) ===
# [Bước 4] Tạo mới thành công trả 201 Created + header Location tới đơn vừa tạo
HTTP/1.1 201 Created
Date: Wed, 23 Dec 2026 08:15:01 GMT
Content-Type: application/json; charset=utf-8
Location: /v1/orders/ord_889912
# [Bước 5] Lưu mã X-Request-Id này khi gửi báo cáo sự cố / đối soát log
X-Request-Id: req_7f4c9a12-6d20-4e3a-91b8
Content-Length: 140

{
  "orderId": "ord_889912",
  "status": "PENDING_PAYMENT",
  "amount": 250000,
  "currency": "VND",
  "createdAt": "2026-12-23T08:15:01Z"
}`,
        },
        bullets: [
          '**Quy tắc an toàn khi chia sẻ bản tin lỗi:** Trước khi dán Request/Response vào nhóm chat hoặc ticket, luôn che phần giá trị của header `Authorization` và `Cookie` (ví dụ `Bearer ***`), nhưng **giữ nguyên `X-Request-Id`** để đội vận hành tra log.',
          '**Kiểm tra dấu ngoặc kép trên số & boolean:** Trong JSON, `250000` (số) và `"250000"` (chuỗi) là hai kiểu khác nhau hoàn toàn — sai kiểu là nguyên nhân hàng đầu gây lỗi `400`/`422` hoặc tính nhầm phép cộng chuỗi `"250000" + "50000" = "25000050000"`.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'HTTP Request Smuggling (Lỗ hổng tuồn lậu Request do lệch CL và TE)',
        scenario: 'Kẻ tấn công cố tình gửi một bản tin HTTP/1.1 chứa ĐỒNG THỜI cả hai header `Content-Length` (CL) và `Transfer-Encoding: chunked` (TE). Reverse Proxy (như CDN/Nginx cũ) đọc theo `Content-Length`, còn Backend phía sau lại ưu tiên `Transfer-Encoding`.',
        impact: 'Hai tầng hiểu ranh giới kết thúc bản tin khác nhau → kẻ tấn công "tuồn lậu" một HTTP Request độc hại ẩn bên trong phần Body để cướp phiên đăng nhập hoặc đầu độc Cache của người dùng kế tiếp đi qua cùng đường ống TCP!',
        mitigation: 'Theo RFC 9112, server bắt buộc phải từ chối (`400 Bad Request`) mọi request chứa đồng thời cả `Content-Length` và `Transfer-Encoding`, luôn cập nhật Nginx/Node.js bản mới và bật HTTP/2 (dùng khung nhị phân định sẵn độ dài nên miễn nhiễm lỗi cắt dòng văn bản).',
      },
      {
        title: 'Đếm `Content-Length` bằng `.length` chuỗi JavaScript làm cắt cụt tiếng Việt UTF-8',
        scenario: 'Lập trình viên tự viết HTTP server bằng `node:http`, tính `res.setHeader("Content-Length", body.length)` với chuỗi `{"msg":"Đặt hàng thành công"}`.',
        impact: 'Chuỗi tiếng Việt có 29 ký tự nhưng chiếm tới **36 byte UTF-8**. Trình duyệt chỉ đọc đúng 29 byte đầu rồi ngắt → chuỗi JSON bị cắt cụt mất 7 byte cuối (`"Unexpected end of JSON input"`)!',
        mitigation: 'Trong Node.js, luôn dùng `Buffer.byteLength(body, "utf8")` khi tính `Content-Length` (hoặc để `res.end(body)` tự tính).',
      },
      {
        title: 'Nhét JSON Body vào request `GET` cho API tìm kiếm nâng cao',
        scenario: 'Đội Backend thiết kế `GET /api/products` nhưng bắt Frontend gửi một object JSON bộ lọc phức tạp trong phần Body.',
        impact: 'Chuẩn RFC 9110 quy định Body của `GET` không có ngữ nghĩa định nghĩa; hàm `fetch()` trên trình duyệt sẽ **ném lỗi `TypeError` ngay lập tức**, còn nhiều CDN/Proxy/Firewall doanh nghiệp sẽ âm thầm vứt bỏ phần Body trước khi tới server.',
        mitigation: 'Với `GET`, luôn đặt tham số lọc ở Query String (`?category=ao&minPrice=100000`). Nếu bộ lọc quá dài (> 2.000 ký tự) hoặc nhạy cảm, dùng `POST /api/products/search`.',
      },
      {
        title: 'Server quên cả `Content-Length` lẫn `Transfer-Encoding: chunked` trên kết nối Keep-Alive',
        scenario: 'Một server tự viết trả dữ liệu xong nhưng không khai báo độ dài Body và cũng không đóng kết nối TCP.',
        impact: 'Client không biết server đã gửi xong hay còn gửi tiếp nên cứ treo quay vòng mãi cho tới khi chạm ngưỡng timeout (30–60 giây)!',
        mitigation: 'Mọi phản hồi có Body trong HTTP/1.1 bắt buộc phải có `Content-Length`, hoặc `Transfer-Encoding: chunked`, hoặc gửi `Connection: close` rồi đóng socket ngay sau khi ghi xong.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Hiểu bản chất framework web (Express, NestJS, Spring Boot)',
        junior: 'Coi `app.post("/orders", ...)` là ma thuật có sẵn; khi proxy trả `400 Bad Request` hoặc `req.body` rỗng thì loay hoay đoán mò.',
        senior: 'Hiểu framework chỉ đang phân tích bản tin văn bản `Start-line → Headers → CRLF → Body`; dùng `curl.exe -v` soi tận mặt từng dòng raw HTTP để bắt bệnh trong 30 giây.',
      },
      {
        topic: 'Lưu trạng thái giỏ hàng / phiên đăng nhập trên Backend',
        junior: 'Khai báo `const sessions = new Map()` trong RAM của server Node.js — chạy thử trên máy cá nhân thấy ngon lành.',
        senior: 'Thiết kế App Server hoàn toàn `Stateless` ngay từ ngày đầu, lưu session/giỏ hàng vào Redis hoặc Database dùng chung để triển khai nhiều instance sau Load Balancer không bị mất phiên.',
      },
      {
        topic: 'Tính kích thước dữ liệu truyền tải với tiếng Việt / Emoji',
        junior: 'Dùng `body.length` (số ký tự) để gán `Content-Length`, chỉ test với tiếng Anh nên không phát hiện lỗi.',
        senior: 'Luôn phân biệt số ký tự (code units) với số byte UTF-8 (`Buffer.byteLength`), hiểu rõ tác động của `Content-Length` đến ranh giới Keep-Alive.',
      },
      {
        topic: 'Hiểu ranh giới giữa Keep-Alive và Stateless',
        junior: 'Nghĩ bật `Connection: keep-alive` nghĩa là HTTP đã trở thành Stateful và tự nhớ tài khoản đã đăng nhập.',
        senior: 'Tách bạch rõ 2 tầng: `Keep-Alive` là tái sử dụng kết nối TCP ở tầng vận chuyển để giảm độ trễ, còn tầng ứng dụng HTTP vẫn hoàn toàn Stateless ở từng request.',
      },
    ],
    myths: [
      {
        myth: 'HTTP chỉ dùng để tải các trang web có giao diện HTML.',
        truth: 'HTTP là giao thức truyền tải đa năng: nó chở được **mọi định dạng dữ liệu** — JSON cho app mobile, ảnh WebP, video 4K, file PDF, gói cập nhật game hay âm thanh — chỉ cần gắn đúng nhãn `Content-Type`.',
      },
      {
        myth: 'Trong HTTP/1.1, phần Request Line chứa đầy đủ URL bao gồm `https://tenmien.com/path`.',
        truth: 'Khi gửi trực tiếp tới Origin Server, Request Line chỉ chứa đường dẫn tương đối + query (ví dụ `GET /products?page=2 HTTP/1.1`). Tên miền nằm riêng ở header `Host: tenmien.com`. (Chỉ khi gọi qua Forward Proxy cũ mới ghi full URL).',
      },
      {
        myth: 'HTTP Stateless nghĩa là website không thể nhớ bạn đã đăng nhập hay không thể làm giỏ hàng.',
        truth: 'Giao thức HTTP không tự nhớ, nhưng ứng dụng web xây thêm một lớp định danh ngay phía trên bằng `Cookie` hoặc `Authorization` token gắn vào từng request, kết hợp lưu trữ phía server (Redis/DB).',
      },
      {
        myth: 'Chỉ cần dùng `HTTPS` là có thể gửi mật khẩu trên URL (`GET /login?pass=123`) một cách an toàn.',
        truth: 'HTTPS mã hóa đường truyền mạng, nhưng URL đầy đủ vẫn bị lưu dạng chữ rõ trong lịch sử trình duyệt, log của Nginx/Load Balancer, công cụ theo dõi Analytics và có thể rò rỉ qua header `Referer`. Thông tin nhạy cảm phải luôn đặt trong Body của `POST` hoặc header `Authorization`.',
      },
    ],
    references: [
      { label: 'RFC 9110 — HTTP Semantics (Chuẩn chính thức IETF)', url: 'https://datatracker.ietf.org/doc/html/rfc9110' },
      { label: 'RFC 9112 — HTTP/1.1 Message Syntax and Routing', url: 'https://datatracker.ietf.org/doc/html/rfc9112' },
      { label: 'MDN — An overview of HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview' },
      { label: 'MDN — HTTP Messages (Request & Response Structure)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Messages' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Tiki lúc 0h Flash Sale 11.11 & 12.12',
      tag: 'Sức mạnh Stateless',
      title: 'Tự động nhân bản từ 20 lên 400 máy chủ chỉ trong 3 phút',
      story:
        'Trước khung giờ 0h sale lớn, lưu lượng truy cập tại Việt Nam tăng vọt gấp 15–20 lần trong vài phút. Nhờ toàn bộ cụm API Server tuân thủ triệt để nguyên tắc **HTTP Stateless** (không giữ phiên hay giỏ hàng trong RAM cục bộ mà tra Redis Cluster), hệ thống Auto-Scaling chỉ việc bật thêm hàng trăm máy chủ giống hệt nhau sau Load Balancer. Request #1 của bạn có thể rơi vào máy #12, Request #2 bấm thanh toán rơi vào máy #287 mà trải nghiệm vẫn liền mạch không hề bị đăng xuất.',
      takeaway: 'Stateless không phải khái niệm sách vở — đó là điều kiện tiên quyết để mọi hệ thống thương mại điện tử sống sót qua giờ cao điểm.',
    },
    {
      app: 'Cloudflare / Vercel (Virtual Hosting)',
      tag: 'Sức mạnh header Host',
      title: 'Hàng triệu website cùng chia sẻ chung một vài địa chỉ IP Anycast',
      story:
        'Nếu bạn chạy `nslookup` hàng chục trang web triển khai trên Cloudflare hoặc Vercel, bạn sẽ thấy chúng trỏ về cùng một dải IP giống nhau (ví dụ `76.76.21.21`). Khi trình duyệt kết nối tới IP đó, máy chủ cạnh (Edge) đọc ngay header **`Host`** trong HTTP Request để biết bạn đang mở `shop-cua-ban.vn` hay `blog-cua-toi.vn` và định tuyến tới đúng mã nguồn chỉ trong dưới 1 mili-giây.',
      takeaway: 'Header `Host` là phát minh giúp Internet tiết kiệm hàng tỷ địa chỉ IPv4 khan hiếm.',
    },
    {
      app: 'Ngân hàng số & Ví điện tử (VNPay / MoMo)',
      tag: 'Kỷ luật Raw HTTP',
      title: 'Tại sao thiếu `Content-Length` chuẩn byte làm hỏng chữ ký thanh toán Webhook?',
      story:
        'Khi cổng thanh toán gửi bản tin HTTP `POST` (Webhook) báo giao dịch thành công kèm tên khách hàng tiếng Việt có dấu, hệ thống đối soát ký HMAC-SHA256 trên **nguyên văn từng byte thô của Raw Request Body**. Nếu thư viện phía nhận đếm sai `Content-Length` hoặc tự chỉnh lại khoảng trắng trong JSON trước khi kiểm tra chữ ký, giao dịch hợp lệ sẽ bị từ chối sạch với lỗi chữ ký không khớp.',
      takeaway: 'Hiểu đúng bản chất byte của HTTP Body và `Content-Length` giúp bạn tránh những lỗi tích hợp thanh toán cực kỳ đau đầu.',
    },
  ],
  lab: {
    summary: 'Tự tay lắp ráp Request & Response trên mô phỏng **HTTP Builder** phía trên, soi bản tin HTTP thật bằng `curl.exe -v` trong Terminal Windows và chạy HTTP Server thuần `node:http` trong thư mục `labs/m2-01-raw-http-server`.',
    tools: ['HTTP Builder', 'PowerShell', 'curl.exe', 'Node.js'],
    folderPath: 'labs/m2-01-raw-http-server',
    steps: [
      {
        title: 'Bước 1: Soi tận mắt Request Line, Headers và Status Line bằng `curl.exe -v`',
        instruction: 'Bấm **Chạy thử ngay** hoặc chạy trong PowerShell lệnh `curl.exe -v` tới `https://example.com`. Chú ý các dòng bắt đầu bằng dấu `>` là **HTTP Request** máy bạn gửi đi, còn các dòng bắt đầu bằng `<` là **HTTP Response** server trả về.',
        command: 'curl.exe -v https://example.com',
        expectedOutput: '> GET / HTTP/1.1\n> Host: example.com\n> User-Agent: curl/8.4.0\n> Accept: */*\n> \n< HTTP/1.1 200 OK\n< Content-Type: text/html; charset=UTF-8\n< Content-Length: 1256\n< \n<!doctype html>...',
        tip: 'Trên Windows PowerShell, luôn gõ `curl.exe` (có đuôi `.exe`) để gọi đúng công cụ curl thật thay vì alias `Invoke-WebRequest` của PowerShell!',
      },
      {
        title: 'Bước 2: Lấy riêng phần đầu (Status Line + Response Headers) không tải Body',
        instruction: 'Dùng cờ `-I` (HEAD) với `curl.exe` để xem nhanh phần tiêu đề phản hồi của `shopee.vn` — quan sát các header `content-type`, `cache-control`, `server`.',
        command: 'curl.exe -I https://shopee.vn',
        expectedOutput: 'HTTP/2 200\ncontent-type: text/html; charset=utf-8\ncache-control: no-cache\nserver: cloudflare',
      },
      {
        title: 'Bước 3: Chạy HTTP Server thuần bằng `node:http` (không cần Express)',
        instruction: 'Khởi chạy file server thuần trong thư mục `labs/m2-01-raw-http-server` (hoặc bấm chạy thử trực tiếp tại đây) để thấy chỉ cần 15 dòng Node.js thuần là đã xử lý được HTTP Request/Response.',
        command: 'node raw-http.mjs',
        expectedOutput: 'HTTP Server thuần (node:http) đang chạy tại http://127.0.0.1:3000\nSẵn sàng nhận Request Line, Headers và Body!',
      },
      {
        title: 'Bước 4: Gửi 1 bản tin `POST` có Body JSON kèm header chuẩn tới server thật',
        instruction: 'Dùng `curl.exe -i -X POST` kèm `-H "Content-Type: application/json"` và `-d` gửi payload JSON để quan sát mã `201 Created` và phần Body trả về sau dòng trống.',
        command: 'curl.exe -i -X POST -H "Content-Type: application/json" -d "{\\"item\\":\\"Ao thun\\",\\"qty\\":2}" https://jsonplaceholder.typicode.com/posts',
        expectedOutput: 'HTTP/2 201 Created\ncontent-type: application/json; charset=utf-8\n\n{\n  "item": "Ao thun",\n  "qty": 2,\n  "id": 101\n}',
      },
      {
        title: 'Bước 5: Kiểm chứng bẫy `Content-Length` với chuỗi tiếng Việt UTF-8 trong Node.js',
        instruction: 'Chạy 1 dòng Node.js so sánh `.length` và `Buffer.byteLength()` trên chuỗi tiếng Việt có dấu để tận mắt thấy sự chênh lệch byte.',
        command: 'node -e "const s = \'{\\"msg\\":\\"Áo dài\\"}\'; console.log(\'length:\', s.length, \'| UTF-8 bytes:\', Buffer.byteLength(s, \'utf8\'))"',
        expectedOutput: 'length: 16 | UTF-8 bytes: 18',
        tip: 'Ký tự `Á` và `à` mỗi chữ tốn 2 byte UTF-8 thay vì 1 byte! Luôn dùng `Buffer.byteLength` cho `Content-Length`.',
      },
    ],
    reflectionQuestions: [
      'Trong kết quả `curl.exe -v`, dấu `>` và dấu `<` biểu thị chiều đi của thành phần nào, và dòng chỉ có mỗi dấu `>` trống ở giữa có ý nghĩa gì?',
      'Tại sao nếu một ứng dụng lưu giỏ hàng vào biến RAM cục bộ của Server #1, khách hàng sẽ thấy giỏ hàng lúc có lúc biến mất khi chạy 2 server sau Load Balancer?',
      'Nếu bạn tự viết HTTP/1.1 server trả về chuỗi `"Xin chào Việt Nam"` nhưng đặt `Content-Length` bằng `.length` thay vì `Buffer.byteLength`, điều gì sẽ xảy ra ở trình duyệt?',
    ],
  },
  quiz: [
    {
      id: 'm2-01-q1',
      kind: 'single',
      prompt: 'Thứ tự chính xác của 4 thành phần trong một bản tin HTTP/1.1 Request là gì?',
      options: [
        'Headers → Request Line → Dòng trống (CRLF) → Body',
        'Request Line → Headers → Dòng trống → Body',
        'Status Line → Request Headers → Dòng trống → Body',
        'Request Line → Body → Dòng trống → Request Headers',
      ],
      correctIndex: 1,
      explanation: 'Mọi HTTP/1.1 Request bắt đầu bằng Request Line, tiếp đến các dòng Headers, đúng 1 dòng trống `\\r\\n\\r\\n` để báo hết Headers, rồi mới đến phần Body (nếu có). Status Line chỉ thuộc về HTTP Response.',
    },
    {
      id: 'm2-01-q2',
      kind: 'single',
      prompt: 'Header nào là **bắt buộc duy nhất** phải có trong mọi request HTTP/1.1 theo chuẩn RFC 9112?',
      options: ['User-Agent', 'Content-Type', 'Host', 'Referer'],
      correctIndex: 2,
      explanation: 'Một địa chỉ IP máy chủ có thể lưu trữ hàng trăm tên miền khác nhau (Virtual Hosting), nên HTTP/1.1 bắt buộc có header `Host` để server định tuyến tới đúng website; thiếu `Host`, server trả ngay `400 Bad Request`.',
    },
    {
      id: 'm2-01-q3',
      kind: 'single',
      prompt: 'Đặc tính `Stateless` (không lưu trạng thái) của giao thức `HTTP` có nghĩa là gì?',
      options: [
        'Mỗi request buộc phải mở kết nối TCP mới hoàn toàn và không được tái sử dụng qua Keep-Alive',
        'Mỗi request độc lập hoàn toàn; giao thức không tự ghi nhớ ngữ cảnh trước đó',
        'Trình duyệt không thể giữ phiên đăng nhập hay giỏ hàng khi chạy trên giao thức HTTP',
        'Server bị cấm kết nối tới Database hoặc Redis để lưu dữ liệu giữa hai lần gọi API',
      ],
      correctIndex: 1,
      explanation: 'HTTP không giữ trạng thái giữa các request; để biết người dùng đã đăng nhập, Client phải gửi kèm Cookie hoặc Token trong từng request. (Lưu ý Keep-Alive vẫn tái sử dụng kết nối TCP ở tầng dưới, nhưng tầng HTTP vẫn stateless).',
    },
    {
      id: 'm2-01-q4',
      kind: 'incident',
      context: 'Đội backend viết code lưu giỏ hàng vào 1 object `const carts = {}` ngay trong RAM của server Node.js. Chạy thử 1 server thì mượt mà, nhưng lúc triển khai lên production với 2 server phía sau Load Balancer, khách thêm sản phẩm vào giỏ rồi bấm F5 thì thấy giỏ hàng lúc có lúc trống rỗng.',
      prompt: 'Nguyên nhân gốc rễ và cách khắc phục chuẩn kiến trúc là gì?',
      options: [
        'Do thiếu cấu hình Sticky Session trên trình duyệt khiến Cookie phiên đăng nhập bị xóa mỗi khi nhấn F5',
        'Lưu state trong RAM cục bộ vi phạm Stateless; cần chuyển giỏ hàng sang Redis hoặc DB chung',
        'Do dùng HTTP/1.1 Keep-Alive nên Load Balancer tự động chia đôi payload giỏ hàng sang hai máy chủ',
        'Do bộ nhớ đệm trình duyệt ghi đè phản hồi cũ và cần tắt Cache-Control trên toàn bộ API giỏ hàng',
      ],
      correctIndex: 1,
      explanation: 'Lần thêm đồ rơi vào Server #1 (lưu vào RAM máy 1); lần F5 Load Balancer chuyển sang Server #2 (đọc RAM máy 2 trống trơn). Đưa state ra Redis/DB dùng chung giúp mọi App Server đều Stateless và scale ngang thoải mái.',
    },
    {
      id: 'm2-01-q5',
      kind: 'incident',
      context: 'Một kỹ sư tự viết microservice HTTP bằng `node:http` trả JSON tiếng Việt: `{"note":"Đặt hàng thành công"}`. Anh đặt `Content-Length` bằng `body.length` (30). Khi app mobile gọi API này thì liên tục văng lỗi `Unexpected end of JSON input` và mất đoạn `ng"}` ở cuối chuỗi.',
      prompt: 'Tại sao phản hồi JSON lại bị cắt cụt đúng vài ký tự cuối?',
      options: [
        'Do thiếu header `Accept-Language: vi` và `charset=utf-8` nên trình duyệt tự cắt bỏ các ký tự có dấu',
        'Do `Content-Length` tính theo byte UTF-8 (36 byte), nên Client dừng đọc sớm tại byte thứ 30',
        'Do mạng 4G giới hạn kích thước gói tin MTU khiến các byte cuối cùng của chuỗi JSON bị rơi giữa đường',
        'Do chuẩn JSON mặc định chỉ hỗ trợ bảng mã ASCII nên các chữ tiếng Việt có dấu bị lỗi khi giải mã',
      ],
      correctIndex: 1,
      explanation: 'Trong HTTP, `Content-Length` luôn là tổng số **octet (byte)**, không phải số ký tự! Chữ tiếng Việt có dấu chiếm 2–3 byte trong UTF-8, nên phải dùng `Buffer.byteLength(body, "utf8")` thay vì `body.length`.',
    },
    {
      id: 'm2-01-q6',
      kind: 'single',
      prompt: 'Vì sao KHÔNG NÊN nhét bộ lọc JSON vào phần Body của một request `GET`?',
      options: [
        'Vì `GET` không cho phép đính kèm header `Content-Type` nên Server không thể xác định định dạng JSON',
        'Body của `GET` không có ngữ nghĩa chuẩn RFC; `fetch` sẽ báo lỗi và Proxy/CDN thường vứt bỏ nó',
        'Vì giao thức HTTP/1.1 chỉ cho phép nén Gzip phần Body trên phương thức `POST` và `PUT` mà thôi',
        'Vì request `GET` luôn bị trình duyệt cắt ngắn tổng kích thước gói tin xuống dưới 2.048 byte',
      ],
      correctIndex: 1,
      explanation: 'RFC 9110 nêu rõ payload trong `GET` không có ngữ nghĩa xác định; chuẩn Web Fetch API ném `TypeError` ngay lập tức nếu truyền `body` cho `GET`/`HEAD`, còn nhiều CDN/Proxy sẽ bỏ qua phần body đó.',
    },
  ],
  interview: [
    {
      question: 'HTTP là giao thức Stateless, vậy làm thế nào các hệ thống như Shopee hay Facebook vẫn giữ phiên đăng nhập và giỏ hàng của bạn xuyên suốt nhiều ngày?',
      answer:
        'Ta xây dựng lớp quản lý trạng thái ở phía trên giao thức HTTP stateless: khi đăng nhập thành công, server tạo phiên trong Redis/Database và cấp định danh cho client (Session ID trong `Cookie` hoặc `JWT` tự chứa). Ở mọi HTTP request tiếp theo, trình duyệt/app tự động đính kèm định danh đó trong Header để bất kỳ App Server nào nhận request cũng xác thực được danh tính và lấy đúng dữ liệu từ kho lưu trữ dùng chung.',
    },
    {
      question: 'Trên một kết nối TCP Keep-Alive dùng chung cho nhiều request HTTP/1.1 nối tiếp nhau, bên nhận dựa vào đâu để biết bản tin #1 kết thúc và bản tin #2 bắt đầu?',
      answer:
        'Đầu tiên, bên nhận tìm đúng chuỗi dòng trống `\\r\\n\\r\\n` để xác định ranh giới kết thúc phần Headers. Tiếp theo, với phần Body, bên nhận dựa vào một trong hai cơ chế: (1) Đọc đúng số byte khai báo trong header `Content-Length`, hoặc (2) Nếu dùng `Transfer-Encoding: chunked`, đọc lần lượt từng khúc có độ dài hex phía trước cho tới khi gặp khúc kết thúc độ dài `0\\r\\n\\r\\n`.',
    },
    {
      question: 'HTTP Request Smuggling là gì và nguyên nhân sâu xa của nó xuất phát từ đặc điểm nào của HTTP/1.1?',
      answer:
        'HTTP Request Smuggling xảy ra khi Reverse Proxy (tầng trước) và Backend Server (tầng sau) cùng dùng lại 1 kết nối TCP HTTP/1.1 nhưng bất đồng về cách xác định độ dài Body — ví dụ Proxy tin `Content-Length` còn Backend tin `Transfer-Encoding: chunked` trên cùng 1 request cố tình gắn cả hai header. Kẻ tấn công lợi dụng sự lệch pha này để nhét thêm 1 HTTP request giả vào đuôi body, làm ô nhiễm request của nạn nhân tiếp theo. Cách phòng chống chuẩn là từ chối mọi request chứa cả CL và TE, cập nhật proxy/server và nâng cấp lên HTTP/2 end-to-end.',
    },
  ],
  deliverable: {
    title: 'Viết tay 1 cặp HTTP/1.1 Request & Response chuẩn RFC 9112 (có tính đúng Byte UTF-8)',
    brief: `Giả sử ứng dụng di động gọi tới \`api.shop.vn\` để tạo đơn hàng mới (đường dẫn \`/api/orders\`) với nội dung JSON \`{"item":"Ao thun","qty":2}\` và mã xác thực \`Bearer abc123\`.
Hãy viết đúng định dạng văn bản thô (raw HTTP/1.1):
1) Bản tin Request hoàn chỉnh (Request Line, đủ các Headers cốt lõi gồm \`Host\`, \`Authorization\`, \`Content-Type\`, \`Content-Length\` tính chính xác từng byte, dòng trống, Body).
2) Bản tin Response thành công tạo mới (Status Line mã \`201 Created\`, Headers gồm \`Content-Type\`, \`Location\`, \`Content-Length\`, dòng trống, Body JSON).
3) Giải thích ngắn gọn: Nếu đổi \`"Ao thun"\` thành \`"Áo thun"\` thì \`Content-Length\` tăng thêm mấy byte và tại sao?`,
    rubric: [
      '30% Đúng tuyệt đối cú pháp Request Line (`POST /api/orders HTTP/1.1`) và Status Line (`HTTP/1.1 201 Created`)',
      '30% Đủ các header chuẩn (`Host`, `Authorization`, `Content-Type: application/json; charset=utf-8`, `Location`, `Content-Length` khớp chính xác số byte)',
      '20% Có dòng trống rõ ràng ngăn giữa Headers và Body ở cả 2 bản tin, JSON hợp lệ',
      '20% Giải thích đúng lý do `"Áo thun"` tăng thêm 1 byte UTF-8 (chữ `Á` chiếm 2 byte thay vì 1 byte của `A`)',
    ],
    sampleSolution: `\`\`\`http
POST /api/orders HTTP/1.1
Host: api.shop.vn
Authorization: Bearer abc123
Content-Type: application/json; charset=utf-8
Content-Length: 26

{"item":"Ao thun","qty":2}
\`\`\`
\`\`\`http
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8
Location: /api/orders/901
Content-Length: 31

{"orderId":901,"status":"paid"}
\`\`\`
- **Giải thích tiếng Việt UTF-8:** Chuỗi \`{"item":"Ao thun","qty":2}\` chỉ gồm ký tự ASCII nên dài đúng **26 byte**. Nếu đổi \`A\` (1 byte) thành \`Á\` (2 byte trong UTF-8: \`C3 81\`), chuỗi vẫn có 26 ký tự nhưng \`Content-Length\` bắt buộc phải tăng lên **27** để không bị cắt mất dấu \`}\` ở cuối!`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao HTTP/1.1 bắt buộc có header `Host` trong khi ở tầng IP bên dưới gói tin đã có sẵn địa chỉ IP của server rồi?',
      expectedPoints: 'Nhờ kỹ thuật Virtual Hosting (Nginx, Cloudflare, Vercel), hàng trăm tên miền khác nhau có thể dùng chung 1 địa chỉ IP duy nhất. Không có header `Host`, server nhận gói tin vào IP đó không biết phải trả về trang web nào và sẽ trả lỗi `400 Bad Request`.',
    },
    {
      role: 'Security Lead',
      question: 'Tại sao đặt mật khẩu hoặc token bí mật vào URL Query String (ví dụ `GET /login?password=123`) vẫn cực kỳ nguy hiểm ngay cả khi website chạy HTTPS?',
      expectedPoints: 'Dù HTTPS mã hóa dữ liệu trên đường truyền, URL đầy đủ vẫn bị ghi rõ ra lịch sử trình duyệt, log truy cập của Nginx/Load Balancer/Proxy, hệ thống phân tích Analytics và có nguy cơ rò rỉ sang trang thứ ba qua header `Referer`. Mật khẩu và token luôn phải nằm trong Body của `POST` hoặc header `Authorization`.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Nếu server quên gửi cả `Content-Length` lẫn `Transfer-Encoding: chunked` trong HTTP/1.1 Keep-Alive, điều gì sẽ xảy ra với hiệu năng và kết nối?',
      expectedPoints: 'Client không xác định được điểm kết thúc phần Body để giải phóng kết nối cho request tiếp theo → yêu cầu bị treo chờ cho đến khi chạm timeout hoặc server buộc phải đóng hẳn kết nối TCP (mất sạch lợi ích Keep-Alive và gây nghẽn pool kết nối).',
    },
  ],
};
