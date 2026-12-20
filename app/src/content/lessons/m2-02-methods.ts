import type { Lesson } from '../../types';

export const m2_02_methods: Lesson = {
  slug: 'm2-02-methods',
  module: 2,
  order: 2,
  code: '2.2',
  title: 'Methods & ý nghĩa (GET, POST, PUT, PATCH, DELETE)',
  subtitle: 'Hiểu sâu tính Safe và Idempotent — lý do sống còn khiến ta không bao giờ dùng GET để xóa dữ liệu hay chuyển tiền.',
  minutes: 14,
  level: 'beginner',
  simulator: 'http-builder',
  outcomes: [
    'Phân biệt đúng ngữ nghĩa của GET, POST, PUT, PATCH, DELETE, HEAD và OPTIONS',
    'Hiểu chính xác khái niệm Safe (an toàn) và Idempotent (lũy đẳng)',
    'Phân biệt PUT (thay thế toàn bộ) và PATCH (cập nhật một phần)',
    'Tránh bẫy chết người khi dùng GET cho hành động làm thay đổi dữ liệu',
  ],
  nodes: [
    { id: 'app', kind: 'browser', label: 'App Shopee', sublabel: 'Chọn Method đúng', x: 170, y: 230 },
    { id: 'api', kind: 'server', label: 'API Giỏ hàng', sublabel: '/cart/items', x: 520, y: 230 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'Lưu giỏ hàng', x: 840, y: 230 },
  ],
  edges: [
    { from: 'app', to: 'api', label: 'HTTP Method' },
    { from: 'api', to: 'db', label: 'Đọc / Ghi' },
  ],
  steps: [
    {
      title: 'Cùng 1 đường dẫn `/cart/items` — làm sao biết bạn muốn xem, thêm hay xóa?',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Nếu mọi yêu cầu đều chỉ gửi đường dẫn `/cart/items`, Server không biết bạn muốn đọc giỏ hàng, thêm sản phẩm mới hay xóa bỏ món cũ. Đó là lý do `HTTP` định nghĩa rõ các **động từ (Methods)**.',
      visibleNodes: ['app', 'api', 'db'],
      highlight: ['api'],
      packets: [{ from: 'app', to: 'api', type: 'request', label: '??? /cart/items' }],
      metrics: { 'Tài nguyên': '/cart/items', 'Thiếu': 'Động từ hành động' },
    },
    {
      title: 'GET & HEAD: Chỉ đọc, tuyệt đối không làm đổi dữ liệu (Safe)',
      shortTitle: 'GET (Safe)',
      phase: 'solution',
      body: '`GET` chỉ dùng để **đọc** (ví dụ xem danh sách sản phẩm). Nó có tính **Safe** (an toàn): gọi 100 lần cũng không làm thay đổi trạng thái server, nên trình duyệt và CDN được phép thoải mái **cache** và **tự tải trước (prefetch)**.',
      visibleNodes: ['app', 'api', 'db'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'GET /cart/items' },
        { from: 'api', to: 'db', type: 'request', label: 'SELECT *' },
        { from: 'api', to: 'app', type: 'response', label: '200 OK (Danh sách)' },
      ],
      metrics: { 'Safe': 'Có ✓', 'Idempotent': 'Có ✓' },
    },
    {
      title: 'POST: Tạo mới — KHÔNG lũy đẳng!',
      shortTitle: 'POST',
      phase: 'solution',
      body: '`POST` dùng để **tạo mới** (đặt đơn hàng, thêm vào giỏ). Nếu mạng lag và bạn bấm `POST /orders` 2 lần, hệ thống sẽ tạo ra **2 đơn hàng khác nhau** — tức là `POST` **KHÔNG `Idempotent`**!',
      visibleNodes: ['app', 'api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'POST /orders (Lần 1)' },
        { from: 'app', to: 'api', type: 'request', label: 'POST /orders (Lần 2 → 2 đơn!)' },
      ],
      metrics: { 'Safe': 'Không ✕', 'Idempotent': 'Không ✕' },
    },
    {
      title: 'PUT vs PATCH: Thay cả bộ hay chỉ sửa 1 trường?',
      shortTitle: 'PUT vs PATCH',
      phase: 'solution',
      body: '`PUT /cart/items/5` nghĩa là **ghi đè toàn bộ** món #5 (gọi 5 lần giống hệt nhau → kết quả vẫn y nguyên = `Idempotent`). `PATCH /cart/items/5` chỉ sửa **một phần nhỏ** (ví dụ chỉ đổi `quantity: 3`).',
      visibleNodes: ['app', 'api', 'db'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'PATCH /cart/items/5 {qty:3}' },
        { from: 'api', to: 'db', type: 'event', label: 'UPDATE qty = 3' },
        { from: 'api', to: 'app', type: 'response', label: '200 OK' },
      ],
      metrics: { 'PUT': 'Ghi đè toàn bộ (Idempotent)', 'PATCH': 'Sửa một phần' },
    },
    {
      title: 'DELETE: Xóa — cũng có tính Idempotent!',
      shortTitle: 'DELETE',
      phase: 'solution',
      body: '`DELETE /cart/items/5` xóa món #5. Tại sao DELETE là `Idempotent`? Vì lần 1 xóa xong món #5 không còn nữa; lần 2 gọi lại dù trả `404` hay `204` thì **trạng thái cuối của database vẫn y hệt** (món #5 không tồn tại)!',
      visibleNodes: ['app', 'api', 'db'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'DELETE /cart/items/5' },
        { from: 'api', to: 'db', type: 'event', label: 'DELETE WHERE id=5' },
        { from: 'api', to: 'app', type: 'response', label: '204 No Content' },
      ],
      metrics: { 'Idempotent': 'Có ✓', 'Status hay dùng': '204 No Content' },
    },
    {
      title: 'Tóm tắt bảng vàng HTTP Methods',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Dùng đúng Method không phải để "cho đẹp": trình duyệt, bot tìm kiếm (Googlebot), CDN và cơ chế tự động retry đều dựa vào quy ước Safe & Idempotent để quyết định có được phép tự gọi lại request hay không!',
      visibleNodes: ['app', 'api', 'db'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'GET / POST / PUT / PATCH / DELETE' },
        { from: 'api', to: 'app', type: 'response', label: 'Đúng chuẩn RFC 9110' },
      ],
      metrics: { 'Nhớ nhanh': 'Không bao giờ dùng GET để xóa!' },
    },
  ],
  theory: {
    intro:
      'Rất nhiều lập trình viên mới nghĩ Method chỉ là "tên gọi cho vui", dùng `POST` cho mọi thứ hoặc tệ hơn là dùng `GET` để xóa dữ liệu. Hiểu bản chất **Safe** và **Idempotent** sẽ giải thích vì sao dùng sai Method có thể gây ra thảm họa thật.',
    beginnerAnalogy: {
      headline: 'Hiểu `Idempotent` (Lũy đẳng) bằng nút gọi thang máy và nút tăng âm lượng!',
      story:
        '1) **Nút gọi thang máy tầng 5 (`Idempotent`):** Bạn bấm nút tầng 5 một lần, hay sốt ruột bấm liên tục 10 lần, kết quả cuối cùng vẫn y hệt nhau: **thang máy chỉ đến tầng 5 đúng 1 lần!** (`GET`, `PUT`, `DELETE` đều như vậy).\n2) **Nút "Thêm 1 ly trà sữa" (`POST` — KHÔNG Idempotent):** Bạn bấm 1 lần ra 1 ly; mạng lag bạn bấm thêm 2 lần nữa thì quán làm luôn **3 ly và tính tiền 3 ly**!\n3) **Còn `PUT` vs `PATCH`?** Khi đổi số điện thoại trên hồ sơ: `PUT` giống như **xé tờ sơ yếu lý lịch cũ và nộp lại cả tờ mới đầy đủ** (thiếu mục nào là mục đó biến mất!); còn `PATCH` giống như **dùng bút xóa sửa đúng mỗi dòng số điện thoại**.',
      mapping: [
        {
          realLife: 'Nhìn thực đơn không đụng vào bếp',
          techConcept: '`GET` (Safe + Idempotent)',
          meaning: 'Chỉ đọc thông tin; không làm đổi dữ liệu nên được phép cache thoải mái.',
        },
        {
          realLife: 'Đặt thêm 1 ly trà sữa mới',
          techConcept: '`POST` (Không Safe, Không Idempotent)',
          meaning: 'Tạo tài nguyên mới; gọi lặp lại có thể tạo bản ghi trùng nếu không có cơ chế bảo vệ.',
        },
        {
          realLife: 'Nộp lại toàn bộ tờ hồ sơ mới đè lên tờ cũ',
          techConcept: '`PUT` (Idempotent)',
          meaning: 'Thay thế toàn bộ tài nguyên; gọi nhiều lần với cùng nội dung cho kết quả y hệt.',
        },
        {
          realLife: 'Chỉ sửa đúng 1 dòng địa chỉ trên hồ sơ',
          techConcept: '`PATCH`',
          meaning: 'Cập nhật từng phần nhỏ mà không phải gửi lại toàn bộ object.',
        },
      ],
    },
    sections: [
      {
        heading: 'Bảng chuẩn 7 HTTP Methods theo RFC 9110',
        paragraphs: ['Thuộc lòng 2 cột **Safe** và **Idempotent** giúp bạn tránh 90% lỗi thiết kế API:'],
        table: {
          headers: ['Method', 'Mục đích', 'Safe?', 'Idempotent?', 'Có Request Body?'],
          rows: [
            ['`GET`', 'Lấy/đọc tài nguyên', 'Có ✓', 'Có ✓', 'Không'],
            ['`HEAD`', 'Giống GET nhưng chỉ lấy Headers (kiểm tra file tồn tại/size)', 'Có ✓', 'Có ✓', 'Không'],
            ['`OPTIONS`', 'Hỏi server hỗ trợ method/CORS nào (Preflight)', 'Có ✓', 'Có ✓', 'Không'],
            ['`POST`', 'Tạo tài nguyên mới hoặc kích hoạt tác vụ', 'Không', 'Không', 'Có'],
            ['`PUT`', 'Thay thế toàn bộ tài nguyên tại URL cụ thể', 'Không', 'Có ✓', 'Có'],
            ['`PATCH`', 'Cập nhật một phần tài nguyên', 'Không', 'Tùy cách thiết kế', 'Có'],
            ['`DELETE`', 'Xóa tài nguyên', 'Không', 'Có ✓', 'Thường không'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa dùng `GET /users/delete?id=5` để xóa dữ liệu!',
        scenario: 'Lập trình viên tạo link `<a href="/posts/delete?id=12">Xóa bài</a>` dùng `GET`.',
        impact: 'Trình duyệt hiện đại (Chrome) có tính năng **tải trước liên kết (Prefetch)** khi bạn chỉ mới rê chuột hoặc mở trang, hoặc Googlebot/antivirus quét mọi link `GET` trên trang → **tự động xóa sạch toàn bộ dữ liệu** dù người dùng chưa hề bấm nút!',
        mitigation: 'TUYỆT ĐỐI không bao giờ để `GET` gây thay đổi dữ liệu (xóa, mua hàng, đổi mật khẩu). Luôn dùng `POST`/`PUT`/`PATCH`/`DELETE`.',
      },
      {
        title: 'Khi nào `PATCH` KHÔNG Idempotent?',
        scenario: '`PATCH /wallet` với body `{"action": "add", "amount": 50000}` (cộng thêm 50k) thay vì `{"balance": 250000}` (đặt số dư = 250k).',
        impact: 'Nếu client tự động retry khi mất mạng, ví bị cộng thêm 50k hai lần!',
        mitigation: 'Hiểu sự khác biệt giữa phép gán tuyệt đối (idempotent) và phép cộng dồn (non-idempotent); mọi phép cộng/trừ tiền phải dùng `Idempotency-Key`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết kế nút "Xóa" hoặc "Hủy đơn"',
        junior: 'Gắn link `GET /cancel-order?id=99` cho tiện khỏi phải viết form hay JS.',
        senior: 'Dùng `POST` hoặc `DELETE` kèm xác thực chống CSRF để bot, trình duyệt prefetch hay thẻ `<img>` không bao giờ vô tình kích hoạt được.',
      },
      {
        topic: 'Hiểu `Idempotent` cho `DELETE`',
        junior: 'Nghĩ `DELETE` không idempotent vì lần 1 trả `200`, lần 2 trả `404` (mã trả về khác nhau).',
        senior: 'Hiểu `Idempotent` nói về **trạng thái tài nguyên trên server** (sau lần 1 và lần 2 tài nguyên đều đã biến mất như nhau), không bắt buộc HTTP status code trả về phải giống nhau.',
      },
    ],
    myths: [
      {
        myth: '`POST` an toàn bảo mật hơn `GET` vì dữ liệu không hiện trên thanh địa chỉ.',
        truth:
          'Nếu chỉ chạy `http://` thường (không HTTPS), hacker bắt gói trên Wi-Fi đọc được Body của `POST` dễ y hệt như đọc URL của `GET`! Chỉ có **HTTPS (TLS)** mới thực sự bảo mật nội dung.',
      },
    ],
    references: [
      { label: 'RFC 9110 Section 9 — Methods', url: 'https://datatracker.ietf.org/doc/html/rfc9110#name-methods' },
      { label: 'MDN — HTTP request methods', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods' },
    ],
  },
  realWorld: [
    {
      app: 'Giỏ hàng Shopee',
      tag: 'Ánh xạ CRUD thật',
      title: '4 thao tác giỏ hàng = đúng 4 HTTP Methods chuẩn',
      story:
        'Mở giỏ hàng = `GET /cart`; bấm "Thêm vào giỏ" = `POST /cart/items`; bấm dấu `+` tăng số lượng lên 3 = `PATCH /cart/items/55`; bấm thùng rác bỏ món = `DELETE /cart/items/55`.',
      takeaway: 'Chỉ cần nhìn cặp `Method + Đường dẫn`, lập trình viên nào cũng đoán được ngay API làm gì.',
    },
  ],
  lab: {
    summary: 'Dùng Bộ lắp ráp HTTP Builder phía trên để thử đủ 5 method (GET, POST, PUT, PATCH, DELETE) và dùng `curl.exe -X` trong Terminal.',
    tools: ['HTTP Builder', 'Terminal', 'curl.exe'],
    steps: [
      {
        title: 'Thử gửi POST tạo bài viết mới (trả 201 Created)',
        instruction: 'Chạy lệnh `curl.exe -X POST` trong Terminal phía trên.',
        command: 'curl.exe -X POST https://jsonplaceholder.typicode.com/posts',
        expectedOutput: '< HTTP/2 201 Created\n{"id": 101, "status": "ok", "method": "POST"}',
      },
      {
        title: 'Thử gửi DELETE xóa tài nguyên (trả 204 No Content)',
        instruction: 'Chạy lệnh `curl.exe -X DELETE` và để ý phần body trả về trống.',
        command: 'curl.exe -X DELETE https://jsonplaceholder.typicode.com/posts/1',
        expectedOutput: '< HTTP/2 204 No Content',
      },
    ],
    reflectionQuestions: [
      'Tại sao `POST` không được coi là `Idempotent`, còn `PUT` lại được coi là `Idempotent`?',
      'Nếu bạn chỉ muốn kiểm tra dung lượng của một file 2 GB trên server mà không muốn tải file đó về, bạn nên dùng Method nào?',
    ],
  },
  quiz: [
    {
      id: 'm2-02-q1',
      kind: 'single',
      prompt: 'Method nào dưới đây có cả hai tính chất **Safe** và **Idempotent**?',
      options: ['POST', 'GET', 'DELETE', 'PATCH'],
      correctIndex: 1,
      explanation: '`GET` (cùng `HEAD`, `OPTIONS`) không làm thay đổi trạng thái server nên vừa Safe vừa Idempotent.',
    },
    {
      id: 'm2-02-q2',
      kind: 'single',
      prompt: 'Sự khác nhau chuẩn nhất giữa `PUT` và `PATCH` là gì?',
      options: [
        'PUT dùng cho số, PATCH dùng cho chữ',
        'PUT thay thế toàn bộ tài nguyên, còn PATCH chỉ cập nhật một phần trường được gửi lên',
        'PUT nhanh hơn PATCH 10 lần',
        'PATCH không có Request Body',
      ],
      correctIndex: 1,
      explanation: 'PUT mang ngữ nghĩa ghi đè trọn bộ tài nguyên; PATCH chỉ áp dụng thay đổi cục bộ.',
    },
    {
      id: 'm2-02-q3',
      kind: 'incident',
      context: 'Một hệ thống quản trị cũ thiết kế nút "Duyệt & Xóa đơn rác" bằng đường dẫn `GET /admin/orders/delete?id=88`. Một hôm nhân viên cài tiện ích Chrome "Tải nhanh link trước khi bấm", và hàng loạt đơn hàng tự động biến mất!',
      prompt: 'Nguyên nhân cốt lõi là gì?',
      options: [
        'Tiện ích Chrome chứa virus',
        'Hệ thống vi phạm tính Safe của GET — trình duyệt và tiện ích có quyền tự động gọi trước các URL GET',
        'Database bị lỗi ổ cứng',
        'Thiếu chứng chỉ HTTPS',
      ],
      correctIndex: 1,
      explanation: 'Vì theo chuẩn HTTP, `GET` là hành động chỉ đọc an toàn, mọi công cụ prefetch/crawler đều mặc định gọi `GET` mà không sợ gây hậu quả.',
    },
    {
      id: 'm2-02-q4',
      kind: 'single',
      prompt: 'Bạn muốn biết kích thước (`Content-Length`) của một file cài đặt 4 GB trên server mà **không tải phần Body về**. Bạn dùng Method nào?',
      options: ['GET', 'HEAD', 'POST', 'PUT'],
      correctIndex: 1,
      explanation: '`HEAD` trả về đúng Status và Response Headers giống hệt `GET` nhưng phần Body luôn trống.',
    },
    {
      id: 'm2-02-q5',
      kind: 'single',
      prompt: 'Vì sao `DELETE /items/5` vẫn được xem là `Idempotent` dù lần gọi thứ 2 server trả về `404 Not Found`?',
      options: [
        'Vì 404 là mã thành công',
        'Vì tính Idempotent xét trên trạng thái cuối của tài nguyên phía server (món #5 đều không còn tồn tại sau lần 1 lẫn lần 2)',
        'Vì DELETE không bao giờ thay đổi database',
        'Vì trình duyệt tự cache DELETE',
      ],
      correctIndex: 1,
      explanation: 'Trạng thái server sau 1 lần xóa hay 10 lần xóa đều giống hệt nhau: món #5 không còn tồn tại.',
    },
  ],
  interview: [
    {
      question: 'Tại sao Load Balancer hoặc HTTP client tự động có thể mạnh dạn retry `GET` và `PUT` khi bị rớt mạng, nhưng KHÔNG BAO GIỜ tự động retry `POST`?',
      answer:
        'Vì `GET` và `PUT` là `Idempotent` — gửi lại nhiều lần cũng không gây tác dụng phụ trùng lặp. Còn `POST` không idempotent; tự động gửi lại có thể tạo 2 đơn hàng hoặc trừ tiền 2 lần trừ khi có `Idempotency-Key`.',
    },
  ],
  deliverable: {
    title: 'Thiết kế bộ 5 API chuẩn HTTP Methods cho tính năng "Quản lý địa chỉ giao hàng"',
    brief: `Người dùng có thể: 1) Xem danh sách địa chỉ, 2) Thêm địa chỉ mới, 3) Chỉ sửa lại số điện thoại của địa chỉ #7, 4) Thay toàn bộ thông tin địa chỉ #7, 5) Xóa địa chỉ #7.
Hãy lập bảng gồm: Chức năng | Method | Đường dẫn URL | Idempotent? | Status Code trả về chuẩn.`,
    rubric: [
      '35% Chọn đúng 100% Method cho cả 5 chức năng (GET, POST, PATCH, PUT, DELETE)',
      '25% Đường dẫn URL sạch dạng danh từ (`/addresses`, `/addresses/7`, không chứa động từ như `/deleteAddress`)',
      '20% Xác định đúng tính Idempotent cho từng dòng',
      '20% Status Code hợp lý (200, 201, 204)',
    ],
    sampleSolution: `| Chức năng | Method | URL | Idempotent? | Status |
|---|---|---|---|---|
| Xem danh sách | \`GET\` | \`/addresses\` | Có ✓ | \`200 OK\` |
| Thêm địa chỉ mới | \`POST\` | \`/addresses\` | Không ✕ | \`201 Created\` |
| Sửa mỗi SĐT của #7 | \`PATCH\` | \`/addresses/7\` | Có (nếu gán giá trị) | \`200 OK\` |
| Ghi đè toàn bộ #7 | \`PUT\` | \`/addresses/7\` | Có ✓ | \`200 OK\` |
| Xóa địa chỉ #7 | \`DELETE\` | \`/addresses/7\` | Có ✓ | \`204 No Content\` |`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu một hệ thống thanh toán bắt buộc dùng `POST /payments` (không idempotent), làm sao ta vẫn cho phép app mobile retry an toàn khi mạng 4G chập chờn?',
      expectedPoints: 'Tạo một mã duy nhất phía client cho mỗi lần bấm nút thanh toán gửi trong header `Idempotency-Key: uuid-v4`. Server lưu kết quả gắn với key đó trong Redis/DB — nếu nhận lại cùng key, trả nguyên kết quả cũ mà không trừ tiền lần 2.',
    },
    {
      role: 'Security Lead',
      question: 'Vì sao trình duyệt lại tự động gửi một request `OPTIONS` trước một số request `PUT`/`DELETE` gọi sang tên miền khác?',
      expectedPoints: 'Đó là CORS Preflight: vì `PUT`/`DELETE` không phải "simple request" an toàn, trình duyệt phải hỏi trước bằng `OPTIONS` xem server đích có cho phép origin này gửi method đó không trước khi bắn request thật.',
    },
  ],
};
