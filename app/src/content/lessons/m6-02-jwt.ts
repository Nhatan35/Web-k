import type { Lesson } from '../../types';

export const m6_02_jwt: Lesson = {
  slug: 'm6-02-jwt',
  module: 6,
  order: 2,
  code: '6.2',
  title: 'Session và Token (JWT)',
  subtitle: 'Giải phẫu cấu trúc `Header.Payload.Signature` (Base64URL KHÔNG phải mã hóa!), cơ chế Access Token ngắn + Refresh Token Rotation, nơi lưu trữ an toàn và bài toán thu hồi JWT.',
  minutes: 18,
  level: 'intermediate',
  simulator: 'jwt-decoder',
  outcomes: [
    'Đọc hiểu 3 phần của JWT (`Header.Payload.Signature`) và nhớ chắc rằng Base64URL chỉ là mã hóa hiển thị (ai cũng đọc được Payload!)',
    'Hiểu cơ chế ký số bằng khóa bí mật (HS256) vs cặp khóa bất đối xứng (RS256/ES256 + JWKS) cho kiến trúc Microservices',
    'Thiết kế cặp Access Token ngắn hạn (5–15 phút) + Refresh Token Rotation (phát hiện tái sử dụng token bị trộm)',
    'So sánh rủi ro lưu Token trong Cookie `HttpOnly` vs `localStorage` và nắm được 3 cách xử lý bài toán thu hồi JWT',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Trình duyệt / App', sublabel: 'Access (RAM) + Refresh (Cookie)', x: 135, y: 230 },
    { id: 'auth', kind: 'server', label: 'Auth Server', sublabel: 'Ký JWT bằng Private Key', x: 470, y: 120 },
    { id: 'api', kind: 'server', label: 'Order / API Server', sublabel: 'Xác minh bằng Public Key', x: 825, y: 120 },
    { id: 'db', kind: 'db', label: 'Refresh Token DB', sublabel: 'Lưu Hash + Family ID', x: 470, y: 345 },
    { id: 'redis', kind: 'cache', label: 'Deny-list (Redis)', sublabel: 'Thu hồi khẩn cấp (jti)', x: 825, y: 345 },
  ],
  edges: [
    { from: 'client', to: 'auth', label: '1. Login / Refresh' },
    { from: 'auth', to: 'db', label: 'Xoay vòng Refresh' },
    { from: 'client', to: 'api', label: '2. Bearer <JWT>' },
    { from: 'auth', to: 'api', label: 'Public Key (JWKS)', dashed: true },
    { from: 'api', to: 'redis', label: 'Kiểm tra thu hồi (tùy chọn)', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Đăng nhập xong, Auth Server cấp cặp Access Token (JWT) + Refresh Token',
      shortTitle: 'Cấp cặp Token',
      phase: 'setup',
      body: 'Auth Server ký một **Access Token (JWT)** sống rất ngắn (**15 phút**) chứa `sub`, `role`, `exp`, và một **Refresh Token** sống dài hơn (7–30 ngày) được lưu dạng băm (hash) vào DB rồi trả về trong Cookie **`HttpOnly; Secure; SameSite=Strict`**.',
      visibleNodes: ['client', 'auth', 'db'],
      highlight: ['auth', 'db'],
      packets: [
        { from: 'client', to: 'auth', type: 'request', label: 'POST /login (email + pass)' },
        { from: 'auth', to: 'db', type: 'event', label: 'Lưu hash Refresh Token #1' },
        { from: 'auth', to: 'client', type: 'response', label: 'Access JWT (15m) + Cookie Refresh' },
      ],
      metrics: { 'Access Token': 'Sống 5–15 phút', 'Refresh Token': 'Cookie HttpOnly (7–30 ngày)' },
    },
    {
      title: 'Giải phẫu JWT: `Header.Payload.Signature` — AI CŨNG ĐỌC ĐƯỢC PAYLOAD!',
      shortTitle: '3 phần JWT',
      phase: 'setup',
      body: 'JWT gồm 3 chuỗi ngăn cách bằng dấu chấm `.`. **Header** và **Payload** chỉ mã hóa bằng **Base64URL** — bất kỳ ai cũng giải mã đọc được trong 1 giây! Tuy nhiên **Signature** (chữ ký mật mã) đảm bảo nếu ai cố tình sửa `role: "user"` thành `"admin"`, chữ ký lập tức sai lệch và bị Server đá văng!',
      callouts: [
        {
          kind: 'myth',
          title: 'Cấm tuyệt đối nhét bí mật vào Payload JWT!',
          text: 'Không bao giờ đặt mật khẩu, số CCCD, mã PIN hay dữ liệu nhạy cảm vào Payload JWT vì Base64URL KHÔNG PHẢI mã hóa bí mật!',
        },
      ],
      visibleNodes: ['client', 'auth'],
      highlight: ['client'],
      packets: [
        { from: 'auth', to: 'client', type: 'event', label: 'eyJhbG... (Header) . eyJzdWI... (Payload) . SflKx... (Chữ ký)' },
      ],
      metrics: { 'Đọc nội dung': 'Công khai (Base64URL)', 'Chống sửa đổi': 'Nhờ Signature (HMAC/RSA)' },
    },
    {
      title: 'Bước 2: Gọi API Microservices KHÔNG CẦN tra Database (Stateless Verification)',
      shortTitle: 'Xác minh nhanh',
      phase: 'solution',
      body: 'Client gắn `Authorization: Bearer <Access_JWT>` gọi tới `Order API`. Nhờ có sẵn **Public Key (JWKS)** của Auth Server, `Order API` tự tính toán kiểm tra chữ ký và hạn `exp` ngay trong RAM mất **< 0,1 ms** — hoàn toàn không cần hỏi lại Auth Server hay DB!',
      visibleNodes: ['client', 'auth', 'api'],
      highlight: ['api'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'GET /orders + Bearer <JWT>' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK (Verify chữ ký < 0.1 ms!)' },
      ],
      metrics: { 'Tra cứu DB': '0 lần', 'Phù hợp': 'Microservices & Mobile App' },
    },
    {
      title: 'Bước 3: Sau 15 phút Access Token hết hạn → Refresh Token Rotation!',
      shortTitle: 'Refresh Token',
      phase: 'solution',
      body: 'Khi Access Token hết hạn (API trả `401`), Client âm thầm gọi `POST /refresh` (trình duyệt tự đính kèm Cookie Refresh Token #1). Auth Server kiểm tra DB, **hủy ngay Refresh Token #1**, sinh ra **Refresh Token #2 mới** + Access JWT mới 15 phút!',
      visibleNodes: ['client', 'auth', 'db'],
      highlight: ['auth', 'db'],
      packets: [
        { from: 'client', to: 'auth', type: 'request', label: 'POST /refresh (Cookie: RT #1)' },
        { from: 'auth', to: 'db', type: 'event', label: 'Đánh dấu RT #1 ĐÃ DÙNG → Tạo RT #2' },
        { from: 'auth', to: 'client', type: 'response', label: 'Access JWT mới + Cookie RT #2' },
      ],
      metrics: { 'Reuse Detection': 'Nếu RT #1 bị dùng lại → Khóa cả chuỗi!' },
    },
    {
      title: 'Gót chân Achilles của JWT: Bài toán Thu hồi (Revocation) khi bấm Đăng xuất!',
      shortTitle: 'Thu hồi JWT',
      phase: 'problem',
      body: 'Vì `Order API` tin hoàn toàn vào chữ ký JWT mà không hỏi DB, nếu tài khoản An bị hack hoặc An bấm "Đăng xuất", Access Token cũ **vẫn còn hiệu lực tới hết 15 phút**! Để đá kẻ gian ngay lập tức, phải thu hồi Refresh Token trong DB VÀ (khi cần thiết) đưa mã `jti` của Access Token vào **Redis Deny-list** có TTL bằng thời gian sống còn lại.',
      visibleNodes: ['client', 'auth', 'api', 'db', 'redis'],
      highlight: ['redis', 'api'],
      packets: [
        { from: 'client', to: 'auth', type: 'request', label: 'POST /logout (hoặc Khóa tài khoản)' },
        { from: 'auth', to: 'db', type: 'error', label: 'Xóa Refresh Token' },
        { from: 'auth', to: 'redis', type: 'error', label: 'SET deny:jti_99 (TTL 15m)' },
        { from: 'api', to: 'redis', type: 'request', label: 'Kiểm tra jti_99 → Chặn ngay 401!' },
      ],
      metrics: { 'Chi phí Deny-list': 'Nhỏ (chỉ giữ 15 phút)', 'Độ an toàn': 'Thu hồi tức thì' },
    },
    {
      title: 'Tóm tắt: Chọn Session Cookie hay JWT cho đúng bài toán?',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Nếu bạn xây 1 Web App truyền thống cùng domain, **Session Cookie + Redis** đơn giản, an toàn và thu hồi dễ hơn JWT rất nhiều! Chỉ nên chọn **JWT** khi cần **xác thực xuyên nhiều Microservices, Mobile App, hoặc SSO / OAuth 2.0 (OIDC)** — và luôn dùng Access ngắn hạn + Refresh Token Rotation.',
      visibleNodes: ['client', 'auth', 'api', 'db', 'redis'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'JWT ngắn (5–15m)' },
        { from: 'client', to: 'auth', type: 'syn', label: 'Refresh Cookie HttpOnly' },
      ],
      metrics: { 'Thử giải mã': 'JWT Decoder ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'JSON Web Token (JWT — RFC 7519) là một tiêu chuẩn mở nhỏ gọn, tự chứa (self-contained) giúp truyền thông tin xác thực có chữ ký mật mã giữa các hệ thống. Tuy nhiên JWT cũng là công nghệ bị hiểu sai và triển khai lỗi nhiều nhất trong ngành web.',
    beginnerAnalogy: {
      headline: 'Session Cookie giống "Thẻ số gửi xe phải tra sổ", còn JWT giống "Tấm Hộ chiếu có đóng dấu nổi chống giả của Chính phủ"!',
      story:
        '- **Session Cookie:** Bảo vệ chỉ đưa bạn tờ thẻ số `#991`. Mỗi lần qua cửa, bảo vệ phải gọi bộ đàm hỏi phòng trung tâm (Redis) xem thẻ `#991` là ai và còn hạn không. Ưu điểm: mất thẻ là gọi phòng trung tâm xóa sổ đá kẻ trộm ra trong 1 giây!\n- **JWT (Access Token):** Giống cuốn **Hộ chiếu in rõ tên, quốc tịch, ngày hết hạn và có con dấu chống giả không thể làm nhái** (Chữ ký số). Khi bạn đi qua hải quan ở 10 nước khác nhau (10 Microservices), mỗi trạm chỉ cần soi con dấu nổi (Public Key) là biết ngay hộ chiếu thật hay bị tẩy xóa mà **không cần gọi điện về Việt Nam xác minh**!\n- **Nhược điểm của Hộ chiếu:** Nếu bạn bị mất hộ chiếu hoặc vừa bị thu hồi tư cách, các trạm hải quan không biết cho tới khi hộ chiếu hết hạn! Vì thế ta chỉ cấp Hộ chiếu tạm (**Access Token**) sống đúng **15 phút**, còn **Thẻ căn cước gốc (Refresh Token)** cất trong két sắt (`HttpOnly Cookie`) chỉ dùng để xin đổi Hộ chiếu mới mỗi 15 phút!',
      mapping: [
        { realLife: 'Thông tin in trên mặt hộ chiếu (tên, ngày hết hạn)', techConcept: 'JWT `Payload` (Base64URL)', meaning: 'Ai cầm được token cũng đọc được — KHÔNG chứa dữ liệu bí mật!' },
        { realLife: 'Con dấu nổi chống tẩy xóa của cơ quan cấp phát', techConcept: 'JWT `Signature` (HS256 / RS256 / ES256)', meaning: 'Phát hiện ngay nếu kẻ xấu sửa dù chỉ 1 ký tự trong Header hay Payload.' },
        { realLife: 'Hộ chiếu tạm chỉ có giá trị 15 phút', techConcept: 'Short-lived Access Token (`exp: 15m`)', meaning: 'Giảm tối đa cửa sổ thiệt hại nếu chẳng may bị rò rỉ.' },
        { realLife: 'Phiếu đổi hộ chiếu dùng 1 lần cất trong két sắt', techConcept: 'Refresh Token Rotation (`HttpOnly` Cookie)', meaning: 'Cấp lại Access Token mượt mà và tự động báo động nếu token cũ bị dùng lại.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh toàn diện: Server Session (Stateful) vs JWT (Stateless)',
        paragraphs: ['Không có cái nào luôn tốt hơn cái kia — hãy cân nhắc kỹ theo kiến trúc của bạn:'],
        table: {
          headers: ['Tiêu chí', 'Session Cookie + Redis', 'JWT (Access + Refresh Token)'],
          rows: [
            ['Trạng thái trên Server', 'Stateful (lưu trong Redis/DB)', 'Access Token Stateless; Refresh Token vẫn Stateful trong DB'],
            ['Thu hồi phiên tức thì (Logout / Ban)', '**Cực dễ** (1 lệnh `DEL sid` trong Redis)', '**Khó** (phải đợi Access hết hạn hoặc dựng thêm Redis Deny-list)'],
            ['Kích thước truyền mỗi Request', 'Rất nhỏ (~32–64 byte)', 'Lớn hơn (300–1.500 byte, tốn băng thông nếu nhồi nhiều quyền)'],
            ['Scale đa Microservices / SSO', 'Các service phải chung 1 cụm Redis hoặc gọi Auth Service', '**Xuất sắc** — mọi service tự verify độc lập bằng Public Key (JWKS)'],
            ['Nơi lưu an toàn trên Web', 'Cookie `HttpOnly; Secure; SameSite`', 'Access trong **RAM (JS memory)**; Refresh trong **Cookie `HttpOnly`**'],
          ],
        },
      },
      {
        heading: 'Lưu JWT ở đâu trên trình duyệt: `localStorage` vs Cookie `HttpOnly`?',
        paragraphs: [
          'Đây là câu hỏi kinh điển bậc nhất trong bảo mật Frontend:',
        ],
        table: {
          headers: ['Nơi lưu trữ', 'Rủi ro XSS (Chèn mã JS độc)', 'Rủi ro CSRF (Giả mạo request)', 'Đánh giá chuẩn OWASP'],
          rows: [
            ['`localStorage` / `sessionStorage`', '**CỰC NGUY HIỂM!** Chỉ 1 dòng XSS từ thư viện npm lỗi là đánh cắp toàn bộ token gửi về máy hacker!', 'An toàn (JS tự gắn header `Authorization`)', '**KHÔNG khuyên dùng** cho Refresh Token / ứng dụng nhạy cảm'],
            ['Cookie `HttpOnly; Secure; SameSite=Lax/Strict`', 'JS **KHÔNG đọc trộm được token** mang đi nơi khác', 'Được bảo vệ bởi `SameSite` (+ CSRF Token nếu cần)', '**Khuyên dùng #1** cho Refresh Token & Session'],
            ['In-Memory (Biến RAM JS) + Refresh Cookie `HttpOnly`', 'Token mất khi F5, không lộ Refresh Token ra ngoài', 'An toàn rất cao', '**Chuẩn vàng cho SPA hiện đại!**'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Lỗ hổng `alg: "none"` & Algorithm Confusion (`RS256` → `HS256`)',
        scenario: 'Thư viện verify JWT cũ tin tưởng hoàn toàn vào trường `alg` nằm trong phần Header do Client gửi lên mà không khóa cứng danh sách thuật toán cho phép.',
        impact: 'Kẻ tấn công sửa `Header` thành `{"alg": "none"}` rồi xóa bỏ phần chữ ký, hoặc đổi `RS256` sang `HS256` rồi dùng chính **Public Key công khai** của Server làm khóa bí mật HMAC để tự ký token `role: "admin"` hợp lệ 100%!',
        mitigation: 'Luôn **chỉ định cứng thuật toán (allowlist)** khi gọi hàm verify phía Server — ví dụ `jwt.verify(token, publicKey, { algorithms: ["RS256"] })` — tuyệt đối không tin `alg` trong header!',
      },
      {
        title: 'Refresh Token Reuse Attack (Đánh cắp Refresh Token)',
        scenario: 'Kẻ tấn công bằng cách nào đó trộm được Refresh Token #1 của nạn nhân. Nạn nhân vẫn tiếp tục dùng app và đổi Refresh Token #1 lấy #2. Ngay sau đó kẻ tấn công mang Refresh Token #1 đã dùng rồi đi gọi `/refresh`.',
        impact: 'Nếu Server chỉ báo lỗi "Token hết hạn" bình thường, kẻ tấn công không bị phát hiện và nếu kẻ tấn công đổi trước nạn nhân thì chúng có thể duy trì phiên suốt nhiều tuần!',
        mitigation: 'Triển khai **Refresh Token Rotation + Reuse Detection**: gắn mỗi chuỗi đăng nhập 1 `family_id`. Nếu phát hiện một Refresh Token **đã đánh dấu `used`** tiếp tục được gửi lên → Server lập tức **thu hồi TOÀN BỘ gia đình token (`family_id`) đó** và ép người dùng đăng nhập lại!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết lập thời gian sống (`exp`) của JWT',
        junior: 'Đặt Access Token JWT sống `30 ngày` cho tiện khỏi phải viết Refresh Token, lưu thẳng vào `localStorage`.',
        senior: 'Access Token chỉ sống **5–15 phút** (giữ trong RAM hoặc Cookie `HttpOnly`), Refresh Token sống 7–30 ngày trong Cookie `HttpOnly; Secure; SameSite=Strict` kèm cơ chế **Rotation + Reuse Detection**.',
      },
      {
        topic: 'Chọn thuật toán ký JWT trong hệ thống Microservices',
        junior: 'Dùng `HS256` (khóa đối xứng chung) rồi copy cùng 1 chuỗi `JWT_SECRET` vào biến môi trường của cả 15 Microservices → chỉ cần 1 service nhỏ bị lộ biến môi trường là hacker tự ký được token Admin cho toàn bộ công ty!',
        senior: 'Dùng khóa bất đối xứng **`RS256` hoặc `ES256`**: chỉ duy nhất **Auth Server** giữ `Private Key` để ký; 15 Microservices còn lại chỉ tải **`Public Key` (JWKS endpoint)** để xác minh — lộ Public Key hoàn toàn không thể giả mạo chữ ký!',
      },
    ],
    myths: [
      {
        myth: 'JWT đã được mã hóa nên dữ liệu bên trong hoàn toàn bí mật, người dùng không xem được.',
        truth:
          'SAI HOÀN TOÀN! JWT mặc định (JWS) chỉ được **ký số (Signed)** để chống sửa đổi và mã hóa hiển thị bằng **Base64URL** — mở trang `jwt.io` hoặc chạy `atob()` trong trình duyệt là đọc sạch toàn bộ Payload! Nếu muốn giấu nội dung thực sự phải dùng JWE (ít phổ biến hơn) hoặc đơn giản là không đưa dữ liệu nhạy cảm vào Payload.',
      },
    ],
    references: [
      { label: 'RFC 7519 — JSON Web Token (JWT)', url: 'https://datatracker.ietf.org/doc/html/rfc7519' },
      { label: 'RFC 8725 — JSON Web Token Best Current Practices', url: 'https://datatracker.ietf.org/doc/html/rfc8725' },
      { label: 'OWASP Cheat Sheet — JSON Web Token for Java / Node', url: 'https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html' },
    ],
  },
  realWorld: [
    {
      app: 'MoMo / ZaloPay / Ngân hàng số',
      tag: 'Token Rotation & Short Expiry',
      title: 'Tại sao app tài chính thường yêu cầu xác thực lại nhanh nhưng các app mạng xã hội giữ đăng nhập cả tháng?',
      story:
        'Các ứng dụng ví điện tử và ngân hàng cấp Access Token có vòng đời cực ngắn (5–10 phút) gắn liền với định danh thiết bị (`device_id`) và yêu cầu Refresh Token lưu trong vùng bảo mật phần cứng của điện thoại (iOS Keychain / Android Keystore). Khi có dấu hiệu bất thường (đổi thiết bị, bấm đăng xuất từ xa), hệ thống thu hồi ngay cả Refresh Token lẫn đưa `jti` vào Redis Deny-list để chặn giao dịch tức thì.',
      takeaway: 'Cân bằng giữa UX mượt mà và độ an toàn nằm ở nghệ thuật thiết kế cặp **Access Token ngắn hạn + Refresh Token có Rotation**.',
    },
  ],
  lab: {
    folderPath: 'labs/m6-02-jwt-hmac',
    summary: 'Sử dụng trực tiếp **JWT Decoder** ở Tab ④ để giải mã 3 phần của JWT, thử sửa `role: "user"` thành `"admin"` để thấy chữ ký lập tức chuyển đỏ (Invalid Signature!), và chạy lệnh Node.js kiểm chứng Base64URL.',
    tools: ['JWT Decoder (Tab ④)', 'Terminal', 'Node.js'],
    steps: [
      {
        title: 'Thử giả mạo Payload trong JWT Decoder',
        instruction: 'Mở bộ mô phỏng **JWT Decoder** ở Tab ④, quan sát 3 phần màu sắc khác nhau (`Header.Payload.Signature`). Thử sửa trường `role` trong Payload mà không có khóa bí mật → quan sát chữ ký lập tức mất hiệu lực!',
      },
      {
        title: 'Tự giải mã một Payload JWT bằng 1 dòng Node.js (không cần khóa bí mật!)',
        instruction: 'Chạy lệnh dưới đây để tự kiểm chứng rằng bất kỳ ai cũng đọc được Payload của JWT chỉ bằng Base64URL decode:',
        command: 'node -e "const jwt=\'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEyMyIsIm5hbWUiOiJBbiIsInJvbGUiOiJ1c2VyIiwiZXhwIjoxODkzNDU2MDAwfQ.fake_sig\'; console.log(JSON.parse(Buffer.from(jwt.split(\'.\')[1], \'base64url\').toString()))"',
        expectedOutput: "{ sub: 'user_123', name: 'An', role: 'user', exp: 1893456000 }",
        tip: 'Tuyệt đối đừng bao giờ lưu thông tin nhạy cảm (số thẻ, mật khẩu, địa chỉ riêng tư) bên trong Payload JWT!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong kiến trúc nhiều Microservices, dùng chữ ký bất đối xứng `RS256` / `ES256` lại an toàn hơn dùng khóa chung `HS256`?',
      'Nếu bạn lưu Access Token trong biến RAM của React/Vue thay vì `localStorage`, làm sao ứng dụng giữ được trạng thái đăng nhập khi người dùng bấm F5 tải lại trang?',
    ],
  },
  quiz: [
    {
      id: 'm6-02-q1',
      kind: 'single',
      prompt: 'Phát biểu nào sau đây là ĐÚNG về phần `Payload` của một chuỗi JWT chuẩn (`Header.Payload.Signature`)?',
      options: [
        'Payload được mã hóa AES-256 nên trình duyệt không đọc được nếu thiếu khóa bí mật',
        'Payload chỉ được mã hóa hiển thị bằng Base64URL — bất kỳ ai cầm được JWT đều đọc được nội dung, nhưng không thể sửa mà giữ chữ ký hợp lệ',
        'Payload chỉ được phép chứa đúng 1 trường `userId`',
        'Payload không được dùng để tính phần Signature',
      ],
      correctIndex: 1,
      explanation: 'JWT (JWS) đảm bảo **tính toàn vẹn (Integrity)** chứ KHÔNG đảm bảo **tính bí mật (Confidentiality)** cho Payload.',
    },
    {
      id: 'm6-02-q2',
      kind: 'single',
      prompt: 'Tại sao hệ thống dùng JWT thường tách thành **Access Token sống ngắn (5–15 phút)** đi kèm **Refresh Token sống dài (7–30 ngày)**?',
      options: [
        'Vì chuẩn HTTP cấm JWT sống quá 15 phút',
        'Để giảm thiểu cửa sổ thiệt hại khi Access Token bị lộ (vì khó thu hồi ngay), đồng thời vẫn giữ trải nghiệm không phải đăng nhập lại liên tục nhờ Refresh Token có thể thu hồi được trong DB',
        'Để giảm dung lượng Cookie xuống dưới 10 byte',
        'Vì trình duyệt tự xóa JWT mỗi 15 phút',
      ],
      correctIndex: 1,
      explanation: 'Access Token ngắn hạn giảm rủi ro không thu hồi được, còn Refresh Token lưu trạng thái phía Server giúp kiểm soát, xoay vòng và thu hồi phiên đăng nhập dễ dàng.',
    },
    {
      id: 'm6-02-q3',
      kind: 'incident',
      context: 'Một ứng dụng thương mại điện tử lưu cả Access Token và Refresh Token trong `localStorage` để tiện gọi API. Một ngày nọ, thư viện chat hỗ trợ khách hàng của bên thứ 3 bị chèn mã độc XSS. Chỉ sau 2 giờ, hơn 10.000 tài khoản khách hàng bị kẻ gian chiếm quyền dài hạn dù không hề lộ mật khẩu.',
      prompt: 'Nguyên nhân cốt lõi và cách khắc phục chuẩn xác nhất là gì?',
      options: [
        'Do dùng HTTPS quá chậm',
        'Vì lưu Refresh Token trong `localStorage` cho phép mã JS độc hại (XSS) đọc trộm trực tiếp → chuyển Refresh Token sang **Cookie `HttpOnly; Secure; SameSite=Strict`** kết hợp **Refresh Token Rotation** và vá lỗ hổng XSS (CSP)',
        'Do thuật toán Base64URL bị lỗi',
        'Chuyển sang lưu token trong `sessionStorage` là hết bị XSS',
      ],
      correctIndex: 1,
      explanation: 'Cả `localStorage` lẫn `sessionStorage` đều bị JavaScript (XSS) đọc sạch! Chỉ Cookie có cờ `HttpOnly` mới chặn được JS đọc trộm chuỗi Refresh Token.',
    },
    {
      id: 'm6-02-q4',
      kind: 'single',
      prompt: 'Trong cơ chế **Refresh Token Rotation + Reuse Detection**, điều gì xảy ra nếu Auth Server phát hiện một Refresh Token CŨ (đã từng được đổi lấy token mới trước đó) lại được gửi lên một lần nữa?',
      options: [
        'Cấp thêm một Access Token mới cho tiện lợi',
        'Xác định có dấu hiệu bị đánh cắp token → lập tức **thu hồi toàn bộ chuỗi (family) Refresh Token** của phiên đó và buộc đăng nhập lại',
        'Bỏ qua và xóa tài khoản người dùng vĩnh viễn',
        'Tự động đổi thuật toán sang `alg: none`',
      ],
      correctIndex: 1,
      explanation: 'Nếu một Refresh Token đã dùng bị gửi lại (bởi hacker hoặc nạn nhân sau khi hacker đã nhanh tay đổi trước), hệ thống thu hồi cả gia đình token để cắt đứt kẻ gian ngay lập tức.',
    },
    {
      id: 'm6-02-q5',
      kind: 'single',
      prompt: 'Vì sao khi xác minh JWT phía Server, lập trình viên BẮT BUỘC phải truyền danh sách thuật toán cố định (ví dụ `algorithms: ["RS256"]`) thay vì tin vào trường `alg` trong JWT Header?',
      options: [
        'Để mã chạy nhanh hơn 10 lần',
        'Để ngăn chặn các cuộc tấn công `alg: "none"` (bỏ qua chữ ký) và Algorithm Confusion (đổi `RS256` sang `HS256` dùng Public Key để ký giả)',
        'Vì Node.js không đọc được trường `alg`',
        'Để tránh lỗi CORS trên trình duyệt',
      ],
      correctIndex: 1,
      explanation: 'Tin mù quáng vào `alg` từ phía Client là một trong những lỗ hổng JWT nghiêm trọng nhất lịch sử (CVE nổi tiếng của nhiều thư viện JWT).',
    },
  ],
  interview: [
    {
      question: 'Bạn vừa quyết định dùng JWT Stateless cho hệ thống, nhưng sếp yêu cầu: *"Khi Admin bấm khóa tài khoản 1 nhân viên nghỉ việc, nhân viên đó phải bị đá văng khỏi hệ thống NGAY LẬP TỨC trong vòng 1 giây, không chờ hết 15 phút!"*. Bạn xử lý thế nào?',
      answer:
        'Có 3 hướng giải quyết thực tế: (1) **Redis Deny-list ngắn hạn:** khi khóa tài khoản hoặc logout, lưu `jti` (hoặc `user_revoked_at:<userId>`) vào Redis với `TTL = 15 phút` (đúng bằng thời gian sống tối đa của Access Token) — bảng Deny-list cực nhỏ, chỉ tra trong RAM < 0,5 ms; (2) **Giảm Access Token xuống 1–2 phút** cho các tác vụ nhạy cảm; hoặc (3) **Nhìn nhận thẳng thắn:** nếu 100% API đều cần kiểm tra trạng thái thu hồi tức thì qua Redis thì ta đang tự tái phát minh lại **Session + Redis** — lúc đó dùng luôn Session Cookie + Redis cho gọn gàng hơn!',
    },
  ],
  deliverable: {
    title: 'Thiết kế luồng xác thực SPA (React/Next.js) + 5 Microservices bằng RS256 JWT & Refresh Rotation',
    brief: `Hệ thống gồm 1 Web SPA và 5 Microservices (Auth, Orders, Inventory, Billing, Notification). Hãy thiết kế chi tiết:
1) Cấu trúc Payload chuẩn của Access Token (chọn đúng các claims cần thiết, không thừa, không lộ bí mật)
2) Cơ chế ký & phân phối khóa giữa Auth Service và 4 Microservices còn lại
3) Vị trí lưu trữ Access Token và Refresh Token trên trình duyệt + quy trình xử lý khi người dùng bấm F5 hoặc khi phát hiện Refresh Token bị tái sử dụng.`,
    rubric: [
      '35% Payload gọn nhẹ chuẩn RFC (`iss`, `sub`, `aud`, `exp` 10–15m, `iat`, `jti`, `roles`), không chứa dữ liệu nhạy cảm',
      '35% Dùng bất đối xứng `RS256`/`ES256`: Auth Service giữ Private Key, công bố Public Key qua `/.well-known/jwks.json` (có `kid` hỗ trợ xoay khóa)',
      '30% Access Token giữ trong RAM JS, Refresh Token trong Cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/auth/refresh`, bấm F5 gọi silent refresh, bật Reuse Detection thu hồi cả `family_id`',
    ],
    sampleSolution: `- **1) Payload Access Token (sống 10 phút):** \`{ "iss": "https://auth.shop.vn", "sub": "usr_8841", "aud": "shop-api", "roles": ["seller"], "jti": "tok_9f1a", "iat": 1735000000, "exp": 1735000600 }\` — gọn < 350 byte, tuyệt đối không có email/số điện thoại/CCCD.\n- **2) Chữ ký bất đối xứng (\`ES256\` / \`RS256\`):** Chỉ Auth Service giữ Private Key trong KMS/Vault và công bố Public Key tại \`/.well-known/jwks.json\` kèm trường \`kid\` (Key ID) để xoay khóa định kỳ không downtime. 4 Microservices cache JWKS và luôn khóa cứng \`algorithms: ["ES256"]\`.\n- **3) Lưu trữ & Rotation:** Access Token lưu trong biến bộ nhớ JS (an toàn trước XSS trích xuất dài hạn); Refresh Token lưu trong Cookie \`HttpOnly; Secure; SameSite=Strict; Path=/api/auth/refresh\`. Khi F5, SPA gọi \`POST /api/auth/refresh\` để lấy Access Token mới và xoay sang Refresh Token mới. Nếu DB thấy một Refresh Token đã \`used=true\` bị gửi lại → lập tức \`DELETE\` toàn bộ token cùng \`family_id\` và báo cảnh báo bảo mật!`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nếu ta đã cất Refresh Token vào Cookie `HttpOnly` rồi, còn Access Token nằm trong biến RAM của JavaScript — liệu lỗi XSS có còn chiếm được tài khoản vĩnh viễn không?',
      expectedPoints: 'Kẻ tấn công XSS sẽ **không thể đánh cắp Refresh Token** mang về máy chúng để dùng vĩnh viễn sau khi nạn nhân đóng tab (thiệt hại bị khoanh vùng gọn hơn nhiều so với `localStorage`). Tuy nhiên, chừng nào nạn nhân còn mở tab bị nhiễm XSS, mã độc vẫn có thể gọi `fetch("/api/auth/refresh")` ngay trong trình duyệt nạn nhân để lấy Access Token mới — nên **vẫn bắt buộc phòng thủ XSS toàn diện** bằng CSP, sanitize HTML và tránh thư viện không rõ nguồn gốc.',
    },
    {
      role: 'Tech Lead',
      question: 'Một số đội nhét toàn bộ danh sách 200 quyền chi tiết (permissions) của người dùng vào Payload JWT khiến chuỗi JWT phình to tới 6 KB. Điều này gây ra những hệ lụy thực tế nào?',
      expectedPoints: '(1) Vượt quá giới hạn **4 KB của Cookie** (nếu lưu trong Cookie sẽ bị trình duyệt âm thầm vứt bỏ!); (2) Phình to Header của **MỌI request HTTP** (có thể vượt trần `8 KB` mặc định của Nginx gây lỗi `400 Bad Request - Request Header Or Cookie Too Large`!); (3) Quyền trong JWT bị cũ (stale) khi Admin vừa sửa quyền. Giải pháp: chỉ đặt `sub` và `role` gọn nhẹ trong JWT, còn danh sách quyền chi tiết tra từ Cache nội bộ (Redis/Local Cache).',
    },
  ],
};
