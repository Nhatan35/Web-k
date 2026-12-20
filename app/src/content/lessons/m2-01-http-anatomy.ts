import type { Lesson } from '../../types';

export const m2_01_http_anatomy: Lesson = {
  slug: 'm2-01-http-anatomy',
  module: 2,
  order: 1,
  code: '2.1',
  title: 'Cấu trúc Request & Response',
  subtitle: 'Mổ xẻ bản chất dạng văn bản của HTTP: Start-line, Headers, dòng trống CRLF, Body và tính không nhớ trạng thái (Stateless).',
  minutes: 14,
  level: 'beginner',
  simulator: 'http-builder',
  outcomes: [
    'Đọc hiểu 4 thành phần của một HTTP Request và HTTP Response thô',
    'Hiểu vai trò của dòng trống CRLF ngăn cách Headers và Body',
    'Giải thích được tính Stateless (không lưu trạng thái) của HTTP và ưu/nhược điểm',
    'Tự viết một HTTP Server thuần bằng module node:http không cần framework',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Trình duyệt', sublabel: 'Gửi HTTP Request', x: 180, y: 230 },
    { id: 'wire', kind: 'router', label: 'Đường ống TCP/TLS', sublabel: 'Chữ chuẩn RFC 9110', x: 500, y: 230 },
    { id: 'server', kind: 'server', label: 'Web Server', sublabel: 'Trả HTTP Response', x: 820, y: 230 },
  ],
  edges: [
    { from: 'client', to: 'wire', label: 'Request văn bản' },
    { from: 'wire', to: 'server', label: 'Phân tích & xử lý' },
  ],
  steps: [
    {
      title: 'TCP chỉ là cái ống — hai bên cần một ngôn ngữ chung!',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Kết thúc Module 1, `Client` và `Server` đã nối xong đường ống `TCP`. Nhưng nếu Client chỉ gửi chữ `"cho xem trang chủ"` thì Server ở Mỹ hay Nhật không hiểu — cả thế giới cần 1 khuôn mẫu chữ thống nhất: `HTTP`.',
      visibleNodes: ['client', 'wire', 'server'],
      highlight: ['wire'],
      packets: [{ from: 'client', to: 'server', type: 'error', label: 'Nói tiếng gì bây giờ?' }],
      metrics: { 'Tầng': 'Application (Lớp 4)', 'Chuẩn': 'RFC 9110' },
    },
    {
      title: 'Phần 1 của Request: Request Line (Dòng mở đầu)',
      shortTitle: 'Request Line',
      phase: 'setup',
      body: 'Dòng đầu tiên của mọi `HTTP` Request luôn gồm đúng 3 thứ cách nhau bởi dấu cách: **Hành động (Method)** + **Đường dẫn (Path)** + **Phiên bản** — ví dụ `GET /products HTTP/1.1`.',
      visibleNodes: ['client', 'wire', 'server'],
      highlight: ['client'],
      packets: [{ from: 'client', to: 'wire', type: 'request', label: 'GET /products HTTP/1.1' }],
      metrics: { 'Method': 'GET', 'Target': '/products' },
    },
    {
      title: 'Phần 2 & 3: Headers (nhãn dán) + Dòng trống + Body',
      shortTitle: 'Headers & Body',
      phase: 'solution',
      body: 'Ngay sau Request Line là các dòng `Key: Value` (Headers) như `Host: api.shop.vn`, `Accept: application/json`. Tiếp theo BẮT BUỘC có **1 dòng trống (`\\r\\n\\r\\n`)** để báo hết phần tiêu đề rồi mới tới **Body** (nếu có).',
      visibleNodes: ['client', 'wire', 'server'],
      packets: [
        { from: 'client', to: 'wire', type: 'request', label: 'Headers + dòng trống + Body' },
        { from: 'wire', to: 'server', type: 'request', label: 'Server đọc từng dòng' },
      ],
      metrics: { 'Ngăn cách': 'CRLF (\\r\\n\\r\\n)', 'Header bắt buộc': 'Host' },
    },
    {
      title: 'HTTP Response: Status Line + Headers + Body',
      shortTitle: 'Response',
      phase: 'solution',
      body: 'Server xử lý xong và gửi lại theo đúng khuôn mẫu ngược lại: dòng đầu là **Status Line** (`HTTP/1.1 200 OK`), tiếp đến Response Headers (`Content-Type`, `Content-Length`), dòng trống, rồi phần Body (HTML hoặc JSON).',
      visibleNodes: ['client', 'wire', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'server', to: 'wire', type: 'response', label: 'HTTP/1.1 200 OK' },
        { from: 'wire', to: 'client', type: 'response', label: 'Body: {"ok":true}' },
      ],
      metrics: { 'Status': '200 OK', 'Body': 'HTML / JSON / Ảnh' },
    },
    {
      title: 'Đặc tính cốt lõi: HTTP là Stateless (Không có trí nhớ!)',
      shortTitle: 'Stateless',
      phase: 'problem',
      body: 'Ngay sau khi trả lời xong Request #1, Server **quên sạch bạn là ai**! Request #2 bạn gửi lên sau đó 1 giây bị coi như người hoàn toàn mới — trừ khi bạn tự đính kèm thẻ nhận diện (`Cookie` hoặc `Authorization` token).',
      visibleNodes: ['client', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Req #1: Tôi là An' },
        { from: 'client', to: 'server', type: 'request', label: 'Req #2: Giỏ hàng tôi?' },
        { from: 'server', to: 'client', type: 'error', label: 'Bạn là ai thế?' },
      ],
      metrics: { 'Trí nhớ mặc định': '0 (Stateless)', 'Lợi ích': 'Dễ mở rộng 100 server' },
      callouts: [
        {
          kind: 'key',
          text: 'Chính nhờ `Stateless`, Shopee có thể đặt 100 máy chủ giống hệt nhau: Request #1 vào máy A, Request #2 vào máy B đều xử lý được miễn có mang theo Cookie/Token!',
        },
      ],
    },
    {
      title: 'Tóm tắt bài 2.1',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: '`HTTP` đơn giản là cuộc hội thoại hỏi–đáp theo khuôn mẫu văn bản chặt chẽ (`Start-line` → `Headers` → dòng trống → `Body`). Ở bài 2.2 ta sẽ học chi tiết các hành động GET, POST, PUT, DELETE!',
      visibleNodes: ['client', 'wire', 'server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'HTTP Request' },
        { from: 'server', to: 'client', type: 'response', label: 'HTTP Response' },
      ],
      metrics: { 'Bài tiếp': '2.2 Methods' },
    },
  ],
  theory: {
    intro:
      'Mọi thứ bạn thấy trên web — từ bấm thả tim Facebook đến thanh toán VNPay — đều được đóng gói thành một cặp **HTTP Request & HTTP Response**. Hiểu cấu trúc trần trụi của HTTP giúp bạn không còn thấy API là "hộp đen".',
    beginnerAnalogy: {
      headline: 'HTTP giống như tờ "Phiếu yêu cầu hành chính" gửi qua cửa sổ 1 cửa!',
      story:
        'Hãy tưởng tượng bạn đi nộp hồ sơ ở bộ phận Một Cửa:\n- **Request Line (Dòng 1):** Tiêu đề đơn viết ngắn gọn: *"XIN CẤP — Giấy khai sinh — Mẫu 2026"* (`GET /giay-khai-sinh HTTP/1.1`).\n- **Headers (Các dòng nhãn):** Thông tin đính kèm ngoài bìa hồ sơ: *Gửi tới UBND nào (`Host`), tôi muốn nhận bản giấy hay PDF (`Accept`), thẻ căn cước của tôi (`Authorization`)*.\n- **Dòng trống:** Khoảng trắng ngăn giữa phần bìa hồ sơ và phần nội dung bên trong.\n- **Body:** Tờ khai chi tiết bên trong (khi chỉ xem thông tin bằng `GET` thì Body rỗng).\n- **Stateless (Không nhớ mặt):** Mỗi lần bạn quay lại xếp hàng nộp tờ phiếu mới, cán bộ cửa sổ **không nhớ bạn là ai từ lần trước** — mỗi tờ phiếu bạn đều phải kẹp lại thẻ căn cước (`Cookie`/`Token`)!',
      mapping: [
        {
          realLife: 'Tiêu đề tờ đơn (Xin xem / Xin nộp + Tên thủ tục)',
          techConcept: 'Request Line (`GET /path HTTP/1.1`)',
          meaning: 'Nói rõ muốn làm hành động gì, trên tài nguyên nào, theo phiên bản HTTP nào.',
        },
        {
          realLife: 'Các thông tin ghi ngoài bìa hồ sơ',
          techConcept: 'HTTP Headers (`Key: Value`)',
          meaning: 'Metadata phụ trợ: tên miền đích, định dạng dữ liệu, thẻ đăng nhập, ngôn ngữ.',
        },
        {
          realLife: 'Nội dung chi tiết đặt bên trong phong bì',
          techConcept: 'HTTP Body (Payload)',
          meaning: 'Dữ liệu thật (JSON đơn hàng, file HTML trang web, ảnh tải lên).',
        },
        {
          realLife: 'Cán bộ không nhớ mặt khách cũ, lần nào cũng cần trình thẻ',
          techConcept: '`Stateless`',
          meaning: 'Mỗi request độc lập, giúp hệ thống dễ dàng nhân bản ra hàng trăm máy chủ chịu tải.',
        },
      ],
    },
    sections: [
      {
        heading: 'Nhìn tận mắt 1 cặp HTTP Request & Response nguyên bản (trên đường dây)',
        paragraphs: [
          'Trong HTTP/1.1, bản tin hoàn toàn là văn bản ASCII/UTF-8 dễ đọc (kết thúc mỗi dòng bằng ký tự `\\r\\n` — gọi là CRLF):',
        ],
        code: {
          language: 'http',
          caption: 'Cấu trúc HTTP/1.1 chuẩn RFC 9112',
          content: `=== CLIENT GỬI LÊN (REQUEST) ===
POST /orders HTTP/1.1
Host: api.shop.vn
Content-Type: application/json
Content-Length: 37

{"productId": 101, "quantity": 2}

=== SERVER TRẢ VỀ (RESPONSE) ===
HTTP/1.1 201 Created
Content-Type: application/json
Content-Length: 29

{"orderId": 8899, "ok": true}`,
        },
      },
      {
        heading: 'Tại sao HTTP cố tình chọn thiết kế Stateless?',
        paragraphs: [
          'Nếu Server giữ trạng thái của từng người trong RAM của riêng máy đó, khi có 1 triệu người vào web và bạn mua thêm máy chủ số 2, máy số 2 sẽ không biết khách đang ở bước nào! Nhờ `Stateless`, bất kỳ máy chủ nào trong cụm cũng có thể xử lý bất kỳ request nào — chỉ cần đọc `Cookie`/`Token` đính kèm rồi tra cơ sở dữ liệu dùng chung (như Redis).',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'HTTP Request Smuggling (Lệch hiểu giữa Content-Length và Transfer-Encoding)',
        scenario: 'Reverse Proxy phía trước đọc `Content-Length`, còn Backend phía sau lại ưu tiên `Transfer-Encoding: chunked` trên cùng một request cố tình làm lệch.',
        impact: 'Kẻ tấn công "tuồn lậu" thêm một HTTP request ẩn bên trong body, cướp phiên đăng nhập hoặc đầu độc cache của người dùng tiếp theo.',
        mitigation: 'Luôn cập nhật Nginx/Node.js bản mới nhất (từ chối request có cả hai header) và ưu tiên dùng HTTP/2 chuẩn hóa khung nhị phân.',
      },
      {
        title: 'Gửi Body trong request `GET`',
        scenario: 'Một số lập trình viên nhét JSON lọc tìm kiếm vào phần Body của lệnh `GET`.',
        impact: 'Theo RFC 9110, Body trong `GET` không có ý nghĩa định nghĩa; nhiều CDN, Proxy và hàm `fetch()` của trình duyệt sẽ **báo lỗi hoặc vứt bỏ luôn Body**!',
        mitigation: 'Dữ liệu lọc cho `GET` luôn đặt ở Query String (`?category=ao&sort=asc`); nếu bộ lọc quá dài và phức tạp, dùng `POST /products/search`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Hiểu bản chất framework web (Express, Spring)',
        junior: 'Coi `app.get()` là ma thuật, không biết bên dưới nó đang phân tích chuỗi văn bản HTTP.',
        senior: 'Đọc được raw HTTP qua `curl.exe -v`, tự xử lý chính xác `Content-Length`, dòng trống CRLF và lỗi parsing khi debug sự cố proxy.',
      },
      {
        topic: 'Lưu trạng thái người dùng',
        junior: 'Lưu biến `let currentUser = ...` toàn cục trong RAM của 1 server Node.js.',
        senior: 'Thiết kế server hoàn toàn `Stateless`, đẩy session/trạng thái ra Redis hoặc JWT để có thể scale ngang ra nhiều server.',
      },
    ],
    myths: [
      {
        myth: 'HTTP chỉ dùng để tải trang web HTML.',
        truth:
          'HTTP truyền được **mọi loại dữ liệu**: JSON (API app mobile), ảnh, video 4K, file PDF, tệp cập nhật game — chỉ cần khai báo đúng header `Content-Type`.',
      },
    ],
    references: [
      { label: 'RFC 9110 — HTTP Semantics', url: 'https://datatracker.ietf.org/doc/html/rfc9110' },
      { label: 'MDN — An overview of HTTP', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Tiki giờ Flash Sale',
      tag: 'Sức mạnh Stateless',
      title: 'Tăng từ 10 lên 200 máy chủ chỉ trong vài phút',
      story:
        'Vì mọi HTTP request đều tự mang theo thẻ đăng nhập (Cookie/Token) và không phụ thuộc bộ nhớ riêng của từng máy chủ, khi lượng khách tăng đột biến lúc 0h ngày 12.12, hệ thống chỉ cần bật thêm 190 máy chủ giống hệt nhau để chia tải ngay lập tức.',
      takeaway: 'Stateless là chìa khóa cho phép website mở rộng quy mô lên hàng triệu người dùng.',
    },
  ],
  lab: {
    summary: 'Thử lắp ráp HTTP Request/Response bằng mô phỏng phía trên, chạy lệnh trong Terminal, và tự chạy HTTP Server thuần bằng module `node:http` trong `labs/m2-01-raw-http-server`.',
    tools: ['HTTP Builder', 'Terminal', 'Node.js'],
    folderPath: 'labs/m2-01-raw-http-server',
    steps: [
      {
        title: 'Chạy HTTP Server thuần (không dùng Express)',
        instruction: 'Chạy lệnh thử ngay trong Terminal phía trên (hoặc chạy `node solution/server.mjs` trong thư mục `labs/m2-01-raw-http-server`).',
        command: 'node raw-http.mjs',
        expectedOutput: 'HTTP Server thuần (node:http) đang chạy tại http://127.0.0.1:3000',
      },
      {
        title: 'Xem trực tiếp Status Line & Headers của một trang thật',
        instruction: 'Dùng `curl.exe -I` để lấy riêng phần Status Line và Response Headers của `shopee.vn`.',
        command: 'curl.exe -I https://shopee.vn',
      },
    ],
    reflectionQuestions: [
      'Tại sao giữa phần Headers và phần Body của bản tin HTTP/1.1 bắt buộc phải có một dòng trống?',
      'Nếu một ứng dụng lưu thông tin giỏ hàng trong biến RAM nội bộ của Server #1, chuyện gì xảy ra khi Load Balancer đẩy request tiếp theo sang Server #2?',
    ],
  },
  quiz: [
    {
      id: 'm2-01-q1',
      kind: 'single',
      prompt: 'Thứ tự đúng của 4 thành phần trong một bản tin HTTP/1.1 Request là gì?',
      options: [
        'Body → Headers → Request Line',
        'Request Line → Headers → Dòng trống (CRLF) → Body',
        'Headers → Request Line → Body',
        'Status Line → Body → Headers',
      ],
      correctIndex: 1,
      explanation: 'Mọi HTTP/1.1 Request đều bắt đầu bằng Request Line, tiếp đến các dòng Headers, 1 dòng trống `\\r\\n\\r\\n`, rồi tới Body (nếu có).',
    },
    {
      id: 'm2-01-q2',
      kind: 'single',
      prompt: 'Header nào là **bắt buộc phải có** trong mọi request HTTP/1.1?',
      options: ['User-Agent', 'Cookie', 'Host', 'Referer'],
      correctIndex: 2,
      explanation: 'Một địa chỉ IP server có thể chứa hàng chục website khác nhau (Virtual Hosting), nên HTTP/1.1 bắt buộc có header `Host` để server biết gọi tới trang nào.',
    },
    {
      id: 'm2-01-q3',
      kind: 'single',
      prompt: 'Đặc tính `Stateless` của `HTTP` có nghĩa là gì?',
      options: [
        'HTTP không gửi được dữ liệu lớn',
        'Mỗi request độc lập hoàn toàn; server không tự ghi nhớ thông tin từ request trước đó',
        'HTTP không hỗ trợ đăng nhập',
        'Server chỉ trả về trang tĩnh HTML',
      ],
      correctIndex: 1,
      explanation: 'Server không tự giữ trạng thái giữa các request; để biết người dùng đã đăng nhập, client phải đính kèm Cookie hoặc Token trong mỗi request.',
    },
    {
      id: 'm2-01-q4',
      kind: 'incident',
      context: 'Đội backend viết code lưu giỏ hàng vào 1 object `const carts = {}` trong RAM của server Node.js. Khi chạy 1 server thì ổn, nhưng lúc bật thêm Server #2 sau Load Balancer, khách thêm đồ vào giỏ rồi F5 thì thấy giỏ hàng lúc có lúc trống rỗng.',
      prompt: 'Nguyên nhân gốc rễ và hướng sửa chuẩn là gì?',
      options: [
        'Do trình duyệt khách bị lỗi bộ nhớ',
        'Do vi phạm thiết kế Stateless (lưu trạng thái vào RAM riêng từng server) → cần đưa giỏ hàng ra Database/Redis dùng chung',
        'Do thiếu header User-Agent',
        'Do dùng HTTP/1.1 thay vì HTTP/2',
      ],
      correctIndex: 1,
      explanation: 'Request lần 1 vào Server #1 ghi vào RAM máy 1; F5 vào Server #2 đọc RAM máy 2 (trống). Đưa state ra Redis/DB chung giữ cho app server hoàn toàn stateless.',
    },
    {
      id: 'm2-01-q5',
      kind: 'single',
      prompt: 'Vì sao KHÔNG NÊN gửi JSON body bên trong một request `GET`?',
      options: [
        'Vì GET không cho phép gửi header',
        'Vì theo chuẩn RFC 9110 body của GET không có ngữ nghĩa và nhiều Proxy/CDN/Browser sẽ chặn hoặc bỏ qua nó',
        'Vì GET chỉ chạy trên cổng 80',
        'Vì JSON chỉ dùng được với XML',
      ],
      correctIndex: 1,
      explanation: 'Trình duyệt (`fetch`) thậm chí ném lỗi ngay nếu bạn cố truyền `body` vào request `GET`.',
    },
  ],
  interview: [
    {
      question: 'HTTP là Stateless, vậy làm thế nào các website như Shopee hay Facebook vẫn giữ cho bạn đăng nhập xuyên suốt nhiều ngày?',
      answer:
        'Ta xây dựng lớp "trạng thái" ở phía trên giao thức HTTP stateless: khi đăng nhập thành công, server cấp một định danh (Session ID trong `Cookie` hoặc `JWT` token). Ở mọi request sau, trình duyệt tự động gửi kèm định danh đó để server xác nhận danh tính.',
    },
  ],
  deliverable: {
    title: 'Viết tay 1 cặp HTTP/1.1 Request & Response chuẩn để tạo mới đơn hàng',
    brief: `Giả sử ứng dụng di động gọi tới \`api.shop.vn\` để tạo đơn hàng mới (đường dẫn \`/api/orders\`) với nội dung JSON \`{"item":"Ao thun","qty":2}\` và mã xác thực \`Bearer abc123\`.
Hãy viết đúng định dạng văn bản thô (raw HTTP/1.1):
1) Bản tin Request (đủ Request Line, các Headers cần thiết, dòng trống, Body)
2) Bản tin Response thành công tạo mới (đủ Status Line mã 201, Headers, dòng trống, Body JSON).`,
    rubric: [
      '30% Đúng cú pháp Request Line (`POST /api/orders HTTP/1.1`) và Status Line (`HTTP/1.1 201 Created`)',
      '30% Đủ các header cốt lõi (`Host`, `Content-Type: application/json`, `Authorization`, `Content-Length`)',
      '20% Có dòng trống rõ ràng ngăn giữa Headers và Body ở cả 2 bản tin',
      '20% JSON hợp lệ, trình bày sạch sẽ chuẩn RFC',
    ],
    sampleSolution: `\`\`\`http
POST /api/orders HTTP/1.1
Host: api.shop.vn
Authorization: Bearer abc123
Content-Type: application/json
Content-Length: 27

{"item":"Ao thun","qty":2}
\`\`\`
\`\`\`http
HTTP/1.1 201 Created
Content-Type: application/json
Location: /api/orders/901
Content-Length: 31

{"orderId":901,"status":"paid"}
\`\`\``,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao HTTP/1.1 bắt buộc có header `Host` trong khi ở tầng IP bên dưới gói tin đã có sẵn địa chỉ IP của server rồi?',
      expectedPoints: 'Nhờ Virtual Hosting (như Vercel, Cloudflare, Nginx), hàng trăm tên miền khác nhau có thể dùng chung 1 địa chỉ IP duy nhất. Không có header `Host`, server nhận gói tin ở IP đó sẽ không biết phải trả về trang web nào!',
    },
    {
      role: 'Security Lead',
      question: 'Tại sao việc đặt mật khẩu hoặc token bí mật vào URL Query String (ví dụ `GET /login?password=123`) lại cực kỳ nguy hiểm dù có dùng HTTPS?',
      expectedPoints: 'Dù HTTPS mã hóa trên đường truyền, URL đầy đủ vẫn bị ghi rõ ra lịch sử trình duyệt, log của Reverse Proxy/Nginx, công cụ phân tích (Analytics) và rò rỉ qua header `Referer`. Mật khẩu luôn phải nằm trong Body của `POST` hoặc header `Authorization`.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Nếu server quên gửi `Content-Length` và cũng không dùng `Transfer-Encoding: chunked` trong HTTP/1.1 Keep-Alive, điều gì sẽ xảy ra?',
      expectedPoints: 'Client không biết khi nào phần Body kết thúc để tái sử dụng kết nối cho request tiếp theo → trình duyệt sẽ treo chờ cho tới khi server chủ động đóng hẳn kết nối TCP (mất lợi ích Keep-Alive)!',
    },
  ],
};
