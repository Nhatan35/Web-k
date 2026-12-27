import type { Lesson } from '../../types';

export const m6_02_jwt: Lesson = {
  slug: 'm6-02-jwt',
  module: 6,
  order: 2,
  code: '6.2',
  title: 'Session và Token (JWT)',
  subtitle:
    'Giải phẫu cấu trúc `Header.Payload.Signature` (Base64URL KHÔNG phải mã hóa!), cơ chế Access Token ngắn + Refresh Token Rotation, nơi lưu trữ an toàn và bài toán thu hồi JWT.',
  minutes: 22,
  level: 'intermediate',
  simulator: 'jwt-decoder',
  practicalGoal: {
    goal: 'Thiết kế luồng xác thực chuẩn sản xuất bằng cặp Access Token (JWT) ngắn hạn + Refresh Token Rotation, chọn đúng kiến trúc Session Cookie vs JWT cho từng loại dự án và phòng chống các lỗ hổng chí mạng như đánh cắp token qua XSS hay giả mạo thuật toán ký.',
    applications: [
      {
        situation: 'Xây dựng ứng dụng SPA (React/Vue/Next.js) gọi nhiều Microservices (Order, Payment, Notification)',
        howYouUseIt:
          'Triển khai ký JWT bằng khóa bất đối xứng `RS256`/`ES256` kèm endpoint `/.well-known/jwks.json` để các Microservices tự xác minh token trong RAM < 0,1 ms mà không tạo nút thắt cổ chai ở Auth Server.',
      },
      {
        situation: 'Review bảo mật tính năng "Giữ đăng nhập 30 ngày" cho Web thương mại điện tử hoặc Mobile App',
        howYouUseIt:
          'Tách Access Token sống 5–15 phút (giữ trong RAM) khỏi Refresh Token sống 7–30 ngày (đặt trong Cookie `HttpOnly; Secure; SameSite=Strict` kèm Rotation + Reuse Detection) thay vì ném JWT sống 30 ngày vào `localStorage`.',
      },
      {
        situation: 'Xử lý yêu cầu nghiệp vụ "Khóa tài khoản nhân viên nghỉ việc hoặc bấm Đăng xuất tất cả thiết bị có hiệu lực ngay lập tức"',
        howYouUseIt:
          'Kết hợp xóa Refresh Token trong DB với Redis Deny-list ngắn hạn lưu theo `jti` hoặc `user_revoked_at` có TTL bằng đúng hạn tối đa của Access Token (15 phút).',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'Mobile Developer', 'Security Engineer'],
  },
  outcomes: [
    'Giải phẫu chính xác 3 phần của JWT (`Header.Payload.Signature`) và ghi nhớ nguyên tắc sống còn: Base64URL chỉ là mã hóa hiển thị (ai cũng đọc được Payload!)',
    'Phân biệt ký đối xứng (`HS256`) và ký bất đối xứng (`RS256`/`ES256` + JWKS), hiểu lý do Microservices bắt buộc ưu tiên khóa bất đối xứng',
    'Thiết kế trọn vẹn cặp Access Token ngắn hạn (5–15 phút) + Refresh Token Rotation có phát hiện tái sử dụng (Reuse Detection) và lưu trữ đúng chuẩn chống XSS/CSRF',
    'Đánh giá khách quan khi nào nên chọn **Session Cookie + Redis** thay vì JWT, và nắm vững 3 chiến lược giải quyết bài toán thu hồi (Revocation) của JWT',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Trình duyệt / App', sublabel: 'Access (RAM) + Refresh (Cookie)', x: 135, y: 150 },
    { id: 'attacker', kind: 'attacker', label: 'Kẻ tấn công', sublabel: 'XSS / Sửa Payload', x: 135, y: 350 },
    { id: 'auth', kind: 'server', label: 'Auth Server', sublabel: 'Ký JWT bằng Private Key', x: 470, y: 125 },
    { id: 'api', kind: 'server', label: 'Order / API Server', sublabel: 'Xác minh bằng Public Key', x: 825, y: 125 },
    { id: 'db', kind: 'db', label: 'Refresh Token DB', sublabel: 'Lưu Hash + Family ID', x: 470, y: 350 },
    { id: 'redis', kind: 'cache', label: 'Deny-list (Redis)', sublabel: 'Thu hồi khẩn cấp (jti)', x: 825, y: 350 },
  ],
  edges: [
    { from: 'client', to: 'auth', label: '1. Login / Refresh' },
    { from: 'attacker', to: 'api', label: 'Gửi JWT sửa tay', dashed: true },
    { from: 'attacker', to: 'auth', label: 'Dùng lại RT bị trộm', dashed: true },
    { from: 'auth', to: 'db', label: 'Xoay vòng Refresh' },
    { from: 'client', to: 'api', label: '2. Bearer <JWT>' },
    { from: 'auth', to: 'api', label: 'Public Key (JWKS)', dashed: true },
    { from: 'api', to: 'redis', label: 'Kiểm tra thu hồi (tùy chọn)', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Bài toán khởi nguồn — Session Cookie phải hỏi lại bộ nhớ chung ở mỗi Request',
      shortTitle: 'Session vs JWT',
      phase: 'problem',
      body: 'Với Session Cookie truyền thống, Server chỉ đưa trình duyệt một mã ngẫu nhiên `sid=9f8a...`. Mỗi khi người dùng gọi `Order API`, `Billing API` hay `Chat API`, mọi dịch vụ đều phải gọi về Redis/Auth DB để tra xem `sid=9f8a...` là ai. Khi hệ thống lớn có hàng chục Microservices ở nhiều vùng địa lý, nhu cầu một **tấm vé tự chứng minh danh tính (Stateless Token)** đã ra đời: **JWT**!',
      visibleNodes: ['client', 'auth', 'api', 'redis'],
      highlight: ['auth', 'api'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'Cookie: sid=9f8a (Mù thông tin)' },
        { from: 'api', to: 'redis', type: 'request', label: 'Mọi request đều phải tra Redis!' },
      ],
      metrics: { 'Session Cookie': 'Stateful (phải tra Redis)', 'JWT Access Token': 'Stateless (tự chứa claims)' },
    },
    {
      title: 'Bước 2: Đăng nhập thành công — Auth Server cấp cặp Access JWT ngắn + Refresh Token dài',
      shortTitle: 'Cấp cặp Token',
      phase: 'setup',
      body: 'Sau khi xác minh mật khẩu bằng Argon2id, Auth Server không cấp 1 token sống 30 ngày (quá rủi ro nếu lộ!), mà cấp **1 cặp đôi**: (1) **Access Token (JWT)** sống rất ngắn (**5–15 phút**) gửi trong JSON để Frontend giữ trong RAM; (2) **Refresh Token** ngẫu nhiên sống 7–30 ngày, lưu bản băm (hash) vào DB rồi gửi về trong Cookie **`HttpOnly; Secure; SameSite=Strict`**.',
      visibleNodes: ['client', 'auth', 'db'],
      highlight: ['auth', 'db'],
      packets: [
        { from: 'client', to: 'auth', type: 'request', label: 'POST /login (email + password)' },
        { from: 'auth', to: 'db', type: 'event', label: 'Lưu hash Refresh Token #1 (family_1)' },
        { from: 'auth', to: 'client', type: 'response', label: 'Access JWT (15m) + Cookie RT #1' },
      ],
      metrics: { 'Access Token': 'Sống 5–15 phút (RAM)', 'Refresh Token': 'Cookie HttpOnly (7–30 ngày)' },
    },
    {
      title: 'Bước 3: Giải phẫu 3 phần của JWT (`Header.Payload.Signature`) — Base64URL KHÔNG bí mật!',
      shortTitle: '3 phần JWT',
      phase: 'setup',
      body: 'Một chuỗi JWT gồm đúng 3 đoạn ngăn cách bởi dấu chấm `.`: **Header** (thuật toán ký `RS256`), **Payload** (thông tin `sub`, `role`, `exp`), và **Signature** (chữ ký số). Hãy khắc cốt ghi tâm: Header và Payload chỉ được mã hóa hiển thị bằng **Base64URL** để truyền an toàn trên URL/Header — **BẤT KỲ AI cầm được JWT cũng giải mã đọc sạch Payload trong 1 giây**!',
      callouts: [
        {
          kind: 'myth',
          title: 'Cấm tuyệt đối nhét dữ liệu bí mật vào Payload JWT!',
          text: 'JWT tiêu chuẩn (JWS) chỉ **ký chống sửa đổi** chứ KHÔNG mã hóa giấu nội dung! Tuyệt đối không đưa mật khẩu, số CCCD, mã PIN, số thẻ hay thông tin y tế vào Payload.',
        },
      ],
      visibleNodes: ['client', 'auth'],
      highlight: ['client'],
      packets: [
        { from: 'auth', to: 'client', type: 'event', label: 'eyJhbG... (Header) . eyJzdWI... (Payload) . SflKx... (Signature)' },
      ],
      metrics: { 'Tính bí mật Payload': 'KHÔNG (công khai Base64URL)', 'Tính toàn vẹn': 'CÓ (nhờ Signature)' },
    },
    {
      title: 'Bước 4: Thử sửa `role: "user"` thành `"admin"` → Chữ ký Signature lập tức báo động đỏ!',
      shortTitle: 'Ký & Xác minh',
      phase: 'problem',
      body: 'Vì Payload đọc được công khai, kẻ tấn công dễ dàng giải mã Payload, sửa `"role": "user"` thành `"role": "admin"`, mã hóa Base64URL lại rồi gửi lên `Order API`. Tuy nhiên, **Signature** được tính toán mật mã từ toàn bộ `Header.Payload` kết hợp khóa bí mật của Auth Server. Chỉ cần lệch đúng 1 ký tự, chữ ký kiểm tra không khớp → API lập tức trả **`401 Unauthorized`**!',
      visibleNodes: ['attacker', 'api'],
      highlight: ['attacker', 'api'],
      packets: [
        { from: 'attacker', to: 'api', type: 'error', label: 'Sửa Payload: role="admin" + Chữ ký cũ' },
        { from: 'api', to: 'attacker', type: 'error', label: '401 Invalid Signature — Chặn đứng!' },
      ],
      metrics: { 'Sửa 1 bit Payload': 'Chữ ký thay đổi hoàn toàn', 'Kết quả': '401 Unauthorized' },
    },
    {
      title: 'Bước 5: Kiến trúc Microservices — Vì sao `RS256`/`ES256` ăn đứt `HS256`?',
      shortTitle: 'HS256 vs RS256',
      phase: 'setup',
      body: 'Nếu dùng khóa đối xứng **`HS256`**, cả Auth Server lẫn 15 Microservices đều phải giữ chung 1 chuỗi `JWT_SECRET` — chỉ cần 1 service phụ bị lộ biến môi trường là kẻ tấn công tự ký được JWT Admin cho toàn hệ thống! Với khóa bất đối xứng **`RS256` hoặc `ES256`**, chỉ duy nhất Auth Server giữ **Private Key** để ký; các Microservices chỉ tải **Public Key** (tại `/.well-known/jwks.json`) để xác minh!',
      callouts: [
        {
          kind: 'good',
          title: 'Lộ Public Key KHÔNG THỂ giả mạo chữ ký JWT!',
          text: 'Public Key vốn được thiết kế để công khai cho mọi Microservices (và có trường `kid` giúp xoay khóa định kỳ không downtime). Đây là lý do Google, Auth0, Keycloak đều dùng `RS256`/`ES256`.',
        },
      ],
      visibleNodes: ['auth', 'api'],
      highlight: ['auth', 'api'],
      packets: [
        { from: 'auth', to: 'api', type: 'syn', label: 'GET /.well-known/jwks.json (Public Key + kid)' },
      ],
      metrics: { 'Giữ Private Key': 'Chỉ duy nhất Auth Server', 'Xác minh': 'Mọi Microservice bằng Public Key' },
    },
    {
      title: 'Bước 6: Gọi API Microservices siêu nhanh không cần tra Database (< 0,1 ms)',
      shortTitle: 'Gọi API nhanh',
      phase: 'solution',
      body: 'Khi trình duyệt gắn header `Authorization: Bearer <Access_JWT>` gọi tới `Order API`, dịch vụ này dùng **Public Key đã cache sẵn trong RAM** để kiểm tra 4 thứ: (1) đúng thuật toán `RS256`/`ES256` đã khóa cứng, (2) chữ ký hợp lệ, (3) chưa hết hạn `exp`, và (4) đúng `iss` & `aud`. Toàn bộ quá trình tốn **< 0,1 ms** và **0 lần truy vấn Database**!',
      visibleNodes: ['client', 'auth', 'api'],
      highlight: ['api'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'GET /orders + Authorization: Bearer <JWT>' },
        { from: 'api', to: 'client', type: 'response', label: '200 OK (Verify trong RAM < 0.1 ms!)' },
      ],
      metrics: { 'Số lần hỏi DB': '0 lần', 'Độ trễ Verify': '< 0,1 ms' },
    },
    {
      title: 'Bước 7: Hết 15 phút → Refresh Token Rotation & Phát hiện tái sử dụng (Reuse Detection)',
      shortTitle: 'Refresh Xoay',
      phase: 'solution',
      body: 'Sau 15 phút, Access JWT hết hạn (`401`). Trình duyệt âm thầm gọi `POST /refresh` (tự động đính kèm Cookie `HttpOnly` chứa Refresh Token #1). Auth Server kiểm tra DB, đánh dấu **RT #1 đã sử dụng**, sinh ra **RT #2 mới** cùng `family_id` và trả Access JWT mới. Đặc biệt: nếu kẻ trộm mang RT #1 cũ đi dùng lại, Server phát hiện ngay **Reuse Attack** và khóa sạch toàn bộ `family_id`!',
      callouts: [
        {
          kind: 'key',
          title: 'Refresh Token Rotation biến token dùng nhiều lần thành "vé dùng đúng 1 lần"!',
          text: 'Nếu kẻ gian đánh cắp RT #1: hoặc nạn nhân đổi trước rồi hacker dùng lại RT #1 → báo động; hoặc hacker đổi trước rồi 15 phút sau nạn nhân dùng lại RT #1 → báo động! Cả hai trường hợp đều bị phát hiện và thu hồi sạch phiên!',
        },
      ],
      visibleNodes: ['client', 'attacker', 'auth', 'db'],
      highlight: ['auth', 'db'],
      packets: [
        { from: 'client', to: 'auth', type: 'request', label: 'POST /refresh (Cookie: RT #1)' },
        { from: 'auth', to: 'db', type: 'event', label: 'Đánh dấu RT #1 USED → Cấp RT #2' },
        { from: 'attacker', to: 'auth', type: 'error', label: 'Dùng lại RT #1 đã cũ → KHÓA CẢ FAMILY!' },
      ],
      metrics: { 'Mỗi lần Refresh': 'Hủy RT cũ, sinh RT mới', 'Phát hiện trộm': 'Thu hồi cả family_id' },
    },
    {
      title: 'Bước 8: Gót chân Achilles của JWT — Thu hồi tức thì (Revocation) bằng Redis Deny-list',
      shortTitle: 'Thu hồi JWT',
      phase: 'problem',
      body: 'Vì `Order API` tin hoàn toàn vào chữ ký JWT mà không tra DB, nếu anh An bấm "Đăng xuất" hoặc Admin khóa tài khoản ngay lập tức, Access JWT cũ **vẫn còn hợp lệ cho đến hết 15 phút**! Với các tác vụ nhạy cảm (ngân hàng, quản trị), Auth Server vừa xóa Refresh Token trong DB, vừa đẩy mã định danh `jti` của Access JWT vào **Redis Deny-list** với `TTL = 15 phút` để API chặn ngay lập tức!',
      callouts: [
        {
          kind: 'changed',
          title: 'Đánh đổi kỹ thuật: Dùng Redis Deny-list tức là quay lại 1 phần Stateful!',
          text: 'Tuy nhiên danh sách Deny-list cực kỳ nhỏ (chỉ chứa những token bị đăng xuất/khóa trong 15 phút gần nhất, tự xóa nhờ TTL) nên nhẹ hơn nhiều so với lưu toàn bộ triệu phiên đang hoạt động.',
        },
      ],
      visibleNodes: ['client', 'auth', 'api', 'db', 'redis'],
      highlight: ['redis', 'api'],
      packets: [
        { from: 'client', to: 'auth', type: 'request', label: 'POST /logout (hoặc Admin khóa user)' },
        { from: 'auth', to: 'db', type: 'error', label: 'Xóa toàn bộ Refresh Token' },
        { from: 'auth', to: 'redis', type: 'error', label: 'SET deny:jti_99 (TTL 15m)' },
        { from: 'api', to: 'redis', type: 'request', label: 'Thấy jti_99 bị cấm → Trả 401 ngay!' },
      ],
      metrics: { 'TTL Redis Deny-list': '≤ 15 phút (tự dọn)', 'Độ trễ thu hồi': '< 1 giây' },
    },
    {
      title: 'Bước 9: Tóm tắt — Chọn Session Cookie hay JWT đúng bài toán kiến trúc',
      shortTitle: 'Tóm tắt 6.2',
      phase: 'recap',
      body: 'Đừng chọn JWT chỉ vì thấy "hiện đại"! Nếu bạn xây 1 Web App Monolith hoặc Backend-for-Frontend cùng domain, **Session Cookie + Redis** đơn giản, nhỏ gọn và thu hồi tức thì dễ hơn JWT rất nhiều. Chỉ chọn **JWT** khi cần xác thực xuyên **nhiều Microservices, Mobile App, hoặc SSO / OAuth 2.0 (OIDC)** — và luôn áp dụng: Access ngắn hạn + Refresh Rotation trong Cookie `HttpOnly` + khóa cứng thuật toán `RS256`/`ES256`.',
      visibleNodes: ['client', 'auth', 'api', 'db', 'redis'],
      highlight: ['client', 'auth', 'api'],
      packets: [
        { from: 'client', to: 'api', type: 'request', label: 'Access JWT ngắn (5–15m)' },
        { from: 'client', to: 'auth', type: 'syn', label: 'Refresh Token Cookie HttpOnly' },
      ],
      metrics: { 'Web cùng domain': 'Session Cookie + Redis', 'Microservices / SSO': 'JWT + Refresh Rotation' },
    },
  ],
  theory: {
    intro:
      'JSON Web Token (JWT — chuẩn RFC 7519) là định dạng token nhỏ gọn, tự chứa (self-contained) có chữ ký mật mã dùng để truyền thông tin xác nhận (claims) giữa các hệ thống. Tuy nhiên, JWT cũng là công nghệ bị hiểu sai bản chất và triển khai lỗ hổng nhiều nhất trong phát triển web hiện đại.',
    beginnerAnalogy: {
      headline:
        'Session Cookie giống "Thẻ số gửi xe phải tra sổ", còn JWT giống "Tấm Hộ chiếu có con dấu nổi chống giả của Chính phủ"!',
      story:
        '- **Session Cookie (Stateful):** Khi vào trung tâm thương mại, bảo vệ đưa bạn chiếc thẻ nhựa ghi số `#991` (không hề có tên hay quyền hạn của bạn trên thẻ). Mỗi lần bạn qua cửa, bảo vệ phải gọi bộ đàm về phòng trung tâm (Redis) hỏi xem `#991` là ai và còn hạn không. Ưu điểm cực lớn: nếu bạn làm mất thẻ, phòng trung tâm gạch tên `#991` là kẻ trộm bị chặn ngay trong 1 giây!\n- **JWT Access Token (Stateless):** Giống cuốn **Hộ chiếu in rõ họ tên, quốc tịch, ngày hết hạn (Payload)** kèm **con dấu nổi mật mã không thể tẩy xóa (Signature)**. Khi bạn đi qua cửa khẩu của 10 quốc gia khác nhau (10 Microservices), mỗi trạm hải quan chỉ cần soi con dấu nổi bằng mẫu chuẩn công khai (Public Key) là biết ngay hộ chiếu thật hay giả mà **không cần gọi điện về Việt Nam kiểm tra**!\n- **Điểm yếu của Hộ chiếu & Cách khắc phục bằng Refresh Token:** Nếu hộ chiếu của bạn bị rơi vào tay kẻ xấu, các trạm hải quan không biết cho đến khi hộ chiếu hết hạn! Vì vậy ta thiết kế Hộ chiếu tạm (**Access Token**) chỉ sống đúng **15 phút**, còn **Thẻ định danh đổi hộ chiếu dùng 1 lần (Refresh Token)** cất kỹ trong két sắt chống trộm (`HttpOnly Cookie`) — cứ 15 phút lại về đồn đổi 1 Hộ chiếu mới và hủy ngay phiếu cũ!',
      mapping: [
        {
          realLife: 'Thông tin in công khai trên mặt hộ chiếu (tên, hạn dùng)',
          techConcept: 'JWT `Payload` (Base64URL)',
          meaning: 'Ai cầm được token cũng đọc được nội dung — tuyệt đối KHÔNG chứa dữ liệu bí mật!',
        },
        {
          realLife: 'Con dấu nổi chống tẩy xóa của cơ quan cấp phát',
          techConcept: 'JWT `Signature` (`RS256` / `ES256` / `HS256`)',
          meaning: 'Phát hiện tức thì nếu kẻ xấu sửa dù chỉ 1 ký tự trong Header hoặc Payload.',
        },
        {
          realLife: 'Mẫu so sánh con dấu phát cho mọi trạm hải quan',
          techConcept: 'Public Key (`/.well-known/jwks.json`)',
          meaning: 'Giúp mọi Microservice tự xác minh chữ ký độc lập mà không thể tự ký giả token mới.',
        },
        {
          realLife: 'Hộ chiếu tạm chỉ có giá trị 15 phút',
          techConcept: 'Short-lived Access Token (`exp: 15m`)',
          meaning: 'Giới hạn cửa sổ thiệt hại tối đa nếu Access Token không may bị rò rỉ.',
        },
        {
          realLife: 'Phiếu đổi hộ chiếu dùng 1 lần cất trong két sắt',
          techConcept: 'Refresh Token Rotation (`HttpOnly` Cookie)',
          meaning: 'Gia hạn phiên mượt mà, dễ thu hồi trong DB và tự báo động nếu phiếu cũ bị dùng lại.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Giải phẫu chi tiết cấu trúc `Header.Payload.Signature` chuẩn RFC 7519',
        paragraphs: [
          'Một chuỗi JWT (chính xác hơn là JWS — JSON Web Signature) bao gồm 3 chuỗi mã hóa Base64URL nối với nhau bằng hai dấu chấm (`.`). Base64URL chỉ là biến thể thân thiện với URL của Base64 (thay `+` bằng `-`, `/` bằng `_`, bỏ dấu đệm `=`), **không sử dụng bất kỳ khóa bí mật nào**. Do đó, mọi claims trong Payload đều hoàn toàn minh bạch với bất kỳ ai chặn bắt hoặc nhìn thấy chuỗi token.',
          'Một Payload chuẩn nên giữ gọn nhẹ (< 400 byte) và tuân theo các tên trường đăng ký chuẩn (Registered Claims) của RFC 7519:',
        ],
        code: {
          language: 'text',
          caption: 'Cấu trúc giải phẫu của một Access Token JWT dùng RS256',
          content: `HEADER (Base64URL Decode):
{
  "alg": "RS256",           // Thuật toán ký (RSA + SHA-256)
  "typ": "JWT",             // Loại token
  "kid": "key-2026-04"      // Key ID để tra đúng Public Key trong JWKS khi xoay khóa
}

PAYLOAD (Base64URL Decode - AI CŨNG ĐỌC ĐƯỢC!):
{
  "iss": "https://auth.shop.vn",  // Issuer: ai phát hành token này
  "sub": "usr_88412",             // Subject: ID duy nhất của người dùng
  "aud": "orders-api",            // Audience: dịch vụ đích được phép nhận token này
  "roles": ["customer"],          // Vai trò gọn nhẹ (không nhồi 200 quyền chi tiết!)
  "jti": "tok_9f1a8c2d",          // JWT ID duy nhất (phục vụ Redis Deny-list khi cần)
  "iat": 1767225600,              // Issued At (Unix timestamp lúc tạo)
  "exp": 1767226500               // Expiration Time (hết hạn sau đúng 15 phút = 900s)
}

SIGNATURE:
RSASSA-PKCS1-v1_5-SHA256(
  base64UrlEncode(header) + "." + base64UrlEncode(payload),
  AUTH_SERVER_PRIVATE_KEY
)`,
        },
      },
      {
        heading: '2. So sánh kiến trúc: Server Session Cookie (Stateful) vs JWT (Access + Refresh)',
        paragraphs: [
          'Sai lầm kinh điển nhất trong các dự án web mới là mặc định chọn JWT cho mọi ứng dụng dù chỉ có 1 Backend duy nhất. Hãy đối chiếu bảng phân tích kỹ thuật dưới đây trước khi chọn công nghệ xác thực:',
        ],
        table: {
          headers: ['Tiêu chí thiết kế', 'Session Cookie + Redis (Stateful)', 'JWT (Access ngắn + Refresh Token)'],
          rows: [
            [
              'Lưu trạng thái phía Server',
              'Có (lưu `sid → user` trong Redis/DB)',
              'Access Token Stateless; Refresh Token **vẫn Stateful** trong DB!',
            ],
            [
              'Thu hồi phiên tức thì (Logout / Khóa acc)',
              '**Cực dễ** (1 lệnh `DEL sid` trong Redis có hiệu lực sau 1 ms)',
              '**Phức tạp hơn** (đợi hết `exp` 5–15m hoặc dựng thêm Redis Deny-list)',
            ],
            [
              'Dung lượng đính kèm mỗi Request',
              'Rất nhỏ (~32–64 byte)',
              'Lớn hơn nhiều (300–1.500 byte — tốn băng thông nếu gửi kèm 50 API/trang)',
            ],
            [
              'Mở rộng đa Microservices / SSO / Mobile',
              'Các service phải dùng chung cụm Redis hoặc gọi Auth API kiểm tra',
              '**Xuất sắc** — mọi service tự verify độc lập qua Public Key (JWKS)',
            ],
            [
              'Trường hợp sử dụng tốt nhất',
              'Web App Monolith, Next.js/BFF cùng domain, hệ thống cần kiểm soát phiên chặt',
              'Hệ thống nhiều Microservices, Mobile App (iOS/Android), OAuth 2.0 / OIDC SSO',
            ],
          ],
        },
      },
      {
        heading: '3. Nơi lưu trữ Token an toàn trên trình duyệt: `localStorage` vs `HttpOnly` Cookie vs RAM',
        paragraphs: [
          'Câu hỏi "Lưu JWT ở đâu trên trình duyệt?" luôn xuất hiện trong mọi buổi phỏng vấn và kiểm toán bảo mật. Ba lựa chọn phổ biến có hồ sơ rủi ro XSS và CSRF hoàn toàn khác biệt:',
        ],
        table: {
          headers: ['Vị trí lưu trên trình duyệt', 'Rủi ro XSS (Chèn mã JS độc)', 'Rủi ro CSRF (Giả mạo request)', 'Khuyến nghị chuẩn OWASP'],
          rows: [
            [
              '`localStorage` / `sessionStorage`',
              '**CỰC NGUY HIỂM!** Chỉ 1 lỗ hổng XSS (hoặc 1 gói npm bị nhiễm độc) đọc sạch token và gửi ra máy chủ hacker vĩnh viễn.',
              'Không bị CSRF (JS tự gắn header `Authorization`)',
              '**TRÁNH DÙNG** cho Refresh Token và ứng dụng chứa dữ liệu nhạy cảm',
            ],
            [
              'Cookie `HttpOnly; Secure; SameSite=Strict`',
              'JavaScript **KHÔNG đọc trộm được chuỗi token** để mang ra ngoài trình duyệt.',
              'Chặn CSRF hiệu quả nhờ `SameSite=Strict/Lax` (+ CSRF Token nếu cross-site)',
              '**Lựa chọn #1** cho Refresh Token và Session ID',
            ],
            [
              'Biến RAM (JS Memory) cho Access + Cookie `HttpOnly` cho Refresh',
              'Access chỉ tồn tại trong RAM tab hiện tại (tắt tab là mất), Refresh không thể bị trích xuất.',
              'Rất an toàn khi kết hợp `SameSite=Strict` và giới hạn `Path=/api/auth/refresh`',
              '**Chuẩn vàng cho SPA hiện đại (React/Vue)!**',
            ],
          ],
        },
      },
      {
        heading: '4. Cơ chế ký số bất đối xứng (`RS256` / `ES256`) và Xoay khóa không downtime (JWKS)',
        paragraphs: [
          'Trong sản xuất, bạn không thể dùng mãi một khóa ký JWT suốt 5 năm mà không xoay vòng (Key Rotation) phòng trường hợp rò rỉ hoặc theo chuẩn tuân thủ PCI-DSS / ISO 27001. Chuẩn **JWKS (JSON Web Key Set — RFC 7517)** giải quyết bài toán xoay khóa không gây đăng xuất hàng loạt (Zero-Downtime Key Rotation) rất thanh lịch:',
        ],
        bullets: [
          '**Bước 1 (Thêm khóa mới `key-2026-05`):** Auth Server tạo cặp khóa bất đối xứng mới và đưa Public Key mới vào danh sách tại `/.well-known/jwks.json` song song với khóa cũ `key-2026-04`. Lúc này Auth Server vẫn tiếp tục ký bằng khóa cũ để mọi Microservices kịp cập nhật cache JWKS.',
          '**Bước 2 (Chuyển sang ký bằng khóa mới):** Sau khi hết thời gian cache JWKS (ví dụ 1 giờ), Auth Server chuyển sang ký toàn bộ JWT mới bằng `key-2026-05` và ghi `"kid": "key-2026-05"` vào JWT Header. Các token cũ vẫn được xác minh bình thường nhờ `key-2026-04` còn nằm trong JWKS.',
          '**Bước 3 (Gỡ bỏ khóa cũ):** Sau khi vượt quá thời gian sống tối đa của Access Token (ví dụ sau 30 phút kể từ bước 2), toàn bộ token ký bằng `key-2026-04` đều đã hết hạn → Auth Server gỡ `key-2026-04` khỏi JWKS an toàn mà không làm gián đoạn bất kỳ người dùng nào!',
          '**Ưu thế của `ES256` (ECDSA P-256) so với `RS256`:** Chữ ký `ES256` ngắn hơn nhiều (~64 byte so với ~256 byte của RSA 2048-bit) và tốc độ ký nhanh hơn gấp nhiều lần, cực kỳ lý tưởng cho hệ thống tải cao.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Lỗ hổng kinh điển `alg: "none"` và Algorithm Confusion (`RS256` → `HS256`)',
        scenario:
          'Backend gọi hàm xác minh JWT nhưng tin tưởng mù quáng vào trường `alg` nằm trong phần Header do Client gửi lên mà không khóa cứng thuật toán cho phép.',
        impact:
          'Kẻ tấn công sửa Header thành `{"alg": "none"}` rồi xóa sạch phần chữ ký để vượt qua xác thực; hoặc tinh vi hơn: sửa `alg` từ `RS256` thành `HS256` rồi lấy chính **Public Key công khai** của Server làm khóa bí mật HMAC để tự ký token `"role": "admin"` hợp lệ 100%!',
        mitigation:
          'Luôn truyền danh sách thuật toán cố định (Allowlist) vào hàm xác minh ở phía Server — ví dụ `jwt.verify(token, publicKey, { algorithms: ["RS256"] })` — và dùng thư viện JWT đã cập nhật phiên bản mới nhất.',
      },
      {
        title: 'Refresh Token Reuse Attack & Cuộc đua đa Tab (Multi-Tab Race Condition)',
        scenario:
          'Người dùng mở cùng lúc 3 tab trình duyệt của ứng dụng SPA. Đúng phút thứ 15, Access Token hết hạn và cả 3 tab đồng loạt gọi `POST /api/auth/refresh` bằng cùng một Refresh Token #1!',
        impact:
          'Tab 1 thành công và xoay sang RT #2 (đánh dấu RT #1 là đã dùng). Chỉ 20 ms sau, yêu cầu của Tab 2 và Tab 3 đến nơi với RT #1 → cơ chế Reuse Detection hiểu nhầm là hacker trộm token nên lập tức khóa sạch `family_id`, làm người dùng bị đá văng đăng xuất oan uổng!',
        mitigation:
          'Phối hợp cả 2 đầu: (1) Ở Frontend, dùng `BroadcastChannel` hoặc `Web Locks API` (`navigator.locks`) để chỉ duy nhất 1 tab gọi `/refresh` và chia sẻ Access Token mới cho các tab còn lại; (2) Ở Backend, thiết kế một **cửa sổ ân hạn cực ngắn (Grace Window ~5–10 giây)** chấp nhận các request trùng khớp từ cùng phiên/IP trong tích tắc đang xoay khóa trước khi kích hoạt thu hồi toàn gia đình.',
      },
      {
        title: 'Phình to kích thước JWT làm vỡ giới hạn 4 KB Cookie hoặc 8 KB Nginx Header',
        scenario:
          'Đội phát triển nhồi toàn bộ danh sách 250 mã quyền chi tiết (`permissions: ["order.read", "order.write", ...]`) và hồ sơ người dùng vào Payload JWT khiến token nặng tới 6 KB.',
        impact:
          'Nếu lưu trong Cookie, trình duyệt **âm thầm từ chối lưu** vì vượt trần 4096 byte (RFC 6265)! Nếu gửi qua header `Authorization`, tổng kích thước HTTP Header dễ vượt ngưỡng 8 KB mặc định của Nginx/Cloudflare gây lỗi **`400 Bad Request - Request Header Or Cookie Too Large`** hàng loạt!',
        mitigation:
          'Giữ Payload JWT tối giản (< 400 byte): chỉ chứa `sub`, `iss`, `aud`, `exp`, `jti` và tối đa vài vai trò ngắn gọn (`roles`). Danh sách hàng trăm quyền chi tiết phải tra từ Cache cục bộ/Redis theo `role` hoặc `userId`.',
      },
      {
        title: 'Lệch đồng hồ giữa các Server (Clock Skew) gây từ chối JWT vừa mới cấp',
        scenario:
          'Auth Server chạy nhanh hơn `Order API Server` đúng 3 giây. Auth Server vừa cấp JWT có `iat` / `nbf` ở giây thứ `1003`, người dùng lập tức gọi `Order API` đang ở giây `1000`.',
        impact:
          '`Order API` báo lỗi `TokenNotBeforeError (jwt not active)` dù token vừa được phát hành hợp lệ cách đó 50 ms!',
        mitigation:
          'Đồng bộ thời gian tất cả các máy chủ bằng giao thức **NTP / Chrony** và cấu hình độ dung sai lệch đồng hồ nhỏ (`clockTolerance: 5` giây — tuyệt đối không đặt quá lớn như 300 giây) trong hàm xác minh JWT.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết lập thời gian sống (`exp`) và nơi lưu trữ JWT',
        junior: 'Tạo một JWT sống `30 ngày` cho tiện khỏi phải viết API Refresh, rồi lưu thẳng vào `localStorage.setItem("token", jwt)`.',
        senior:
          'Tách bạch **Access Token sống 5–15 phút** (lưu trong biến RAM JS) và **Refresh Token sống 7–30 ngày** (lưu hash trong DB, trả về trong Cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/auth/refresh`) kèm cơ chế Rotation + Reuse Detection.',
      },
      {
        topic: 'Chọn thuật toán ký JWT cho hệ thống nhiều Microservices',
        junior: 'Dùng `HS256` rồi dán cùng một chuỗi `JWT_SECRET` vào file `.env` của cả 15 Microservices khác nhau.',
        senior:
          'Dùng khóa bất đối xứng **`RS256` hoặc `ES256`**: chỉ duy nhất Auth Server giữ `Private Key` (trong KMS/Vault); 15 Microservices còn lại chỉ đọc **`Public Key` qua JWKS** có gắn `kid` để vừa cô lập rủi ro lộ khóa vừa xoay khóa không downtime.',
      },
      {
        topic: 'Quyết định dùng Session Cookie hay JWT cho dự án Web mới',
        junior: 'Mặc định dùng JWT cho mọi dự án vì nghĩ Session Cookie đã "lỗi thời".',
        senior:
          'Đánh giá kiến trúc trước: với Web App Monolith hoặc SPA có lớp BFF cùng domain, ưu tiên **Session Cookie + Redis** vì nhỏ gọn, thu hồi tức thì trong 1 ms và không phải đau đầu với Deny-list hay XSS đọc token; chỉ dùng JWT khi cần xác thực đa Microservices, Mobile App hoặc OAuth/OIDC.',
      },
      {
        topic: 'Xác minh đầy đủ các trường (Claims) của JWT tại API Server',
        junior: 'Chỉ gọi `jwt.decode(token)` (không verify chữ ký!) hoặc chỉ kiểm tra chữ ký mà quên kiểm tra `aud` và `iss`.',
        senior:
          'Luôn dùng `jwt.verify()` với **allowlist thuật toán**, bắt buộc xác minh đồng thời **Chữ ký số + `exp` + `iss` (đúng Auth Server) + `aud` (đúng dịch vụ đích)** để chặn đứng tấn công dùng chéo token giữa các dịch vụ.',
      },
    ],
    myths: [
      {
        myth: 'JWT đã được mã hóa mật mã nên người dùng hay hacker không thể đọc được nội dung bên trong.',
        truth:
          'SAI HOÀN TOÀN! JWT mặc định (JWS) chỉ được **ký số (Signed)** để bảo vệ tính toàn vẹn và mã hóa hiển thị bằng **Base64URL** — chỉ cần gõ `atob(token.split(".")[1])` trong Console trình duyệt là đọc sạch mọi trường dữ liệu! Muốn giấu nội dung thực sự phải dùng chuẩn JWE (hiếm gặp hơn), còn thông thường nguyên tắc vàng là **không đưa thông tin bí mật vào Payload**.',
      },
      {
        myth: 'Dùng JWT là 100% Stateless nên hệ thống không cần dùng tới Database hay Redis nữa.',
        truth:
          'Chỉ riêng **Access Token** là Stateless trong 5–15 phút. Còn **Refresh Token** bắt buộc phải lưu trạng thái (Stateful) trong Database để kiểm tra thu hồi, xoay vòng (Rotation) và quản lý danh sách thiết bị đang đăng nhập. Nếu cần thu hồi Access Token tức thì, bạn vẫn cần thêm Redis Deny-list.',
      },
      {
        myth: 'Lưu JWT vào `sessionStorage` thay vì `localStorage` sẽ tránh được tấn công XSS.',
        truth:
          'KHÔNG! Cả `localStorage` lẫn `sessionStorage` đều nằm trong tầm truy cập trực tiếp của JavaScript trên trang. Bất kỳ mã độc XSS nào chạy được đều đọc gọn `sessionStorage.getItem("token")` dễ dàng như `localStorage`. Chỉ Cookie có cờ **`HttpOnly`** mới chặn được JavaScript đọc chuỗi token.',
      },
      {
        myth: 'Nút "Đăng xuất" ở Frontend chỉ cần xóa JWT khỏi trình duyệt là tài khoản đã an toàn.',
        truth:
          'Xóa JWT ở trình duyệt chỉ làm mất bản sao trên máy bạn — nếu kẻ gian đã kịp sao chép chuỗi JWT đó từ trước, token đó **vẫn còn gọi API hợp lệ cho đến khi hết `exp`**! Đăng xuất đúng chuẩn phải gọi `POST /api/auth/logout` lên Server để hủy Refresh Token trong DB (và đưa `jti` vào Redis Deny-list nếu cần chặn ngay lập tức).',
      },
    ],
    references: [
      { label: 'RFC 7519 — JSON Web Token (JWT) Specification', url: 'https://datatracker.ietf.org/doc/html/rfc7519' },
      { label: 'RFC 8725 — JSON Web Token Best Current Practices', url: 'https://datatracker.ietf.org/doc/html/rfc8725' },
      {
        label: 'OWASP Cheat Sheet — JSON Web Token Security',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_for_Java_Cheat_Sheet.html',
      },
      { label: 'Auth0 — Refresh Token Rotation & Reuse Detection', url: 'https://auth0.com/docs/secure/tokens/refresh-tokens/refresh-token-rotation' },
    ],
  },
  realWorld: [
    {
      app: 'MoMo / ZaloPay / Các ứng dụng Ngân hàng số tại Việt Nam',
      tag: 'Access ngắn hạn + Device Binding',
      title: 'Cách ví điện tử cân bằng trải nghiệm mượt mà và thu hồi phiên tức thì bằng cặp Token',
      story:
        'Các ứng dụng ví điện tử và ngân hàng số cấp Access Token sống cực ngắn (chỉ **5–10 phút**) gắn kèm định danh thiết bị (`device_id`) trong Payload. Refresh Token không lưu dạng text thường mà được bảo vệ trong vùng phần cứng an toàn của điện thoại (iOS Keychain / Android Keystore) kèm cơ chế Rotation mỗi lần làm mới. Khi người dùng báo mất điện thoại hoặc chuyển sang máy mới, tổng đài chỉ cần bấm thu hồi: toàn bộ Refresh Token của máy cũ bị xóa khỏi DB và `user_revoked_at` được đẩy lên Redis để mọi Microservice thanh toán lập tức từ chối giao dịch từ thiết bị cũ trong vòng dưới 1 giây.',
      takeaway:
        'Cặp Access Token ngắn hạn + Refresh Token có Rotation + Redis Revocation là công thức chuẩn giúp ứng dụng tài chính vừa mượt vừa an toàn tuyệt đối.',
    },
    {
      app: 'Shopee / Tiki / Hệ thống Thương mại điện tử đa Microservices',
      tag: 'RS256 + JWKS ở quy mô hàng triệu Request/phút',
      title: 'Tách tải xác thực tại API Gateway trong mùa Flash Sale 11.11',
      story:
        'Trong những khung giờ Flash Sale 0h00 ngày 11.11 với hàng trăm nghìn lượt xem sản phẩm và đặt hàng mỗi giây, nếu mọi Microservice (Catalog, Cart, FlashSale, Voucher, Order) đều phải gọi về Auth Service để kiểm tra phiên thì Auth Service sẽ sập đầu tiên! Thay vào đó, API Gateway và các Microservice cache bộ Public Key (`JWKS`) trong RAM, tự xác minh chữ ký JWT bất đối xứng chỉ trong vài chục micro-giây và đọc ngay `sub` cùng `tier` để phục vụ khách mà không hề làm nghẽn Auth Database.',
      takeaway:
        'JWT phát huy sức mạnh đích thực khi bạn cần xác thực phân tán tốc độ cao xuyên nhiều dịch vụ mà không tạo điểm nghẽn tập trung.',
    },
    {
      app: 'Auth0 / Keycloak / Supabase Auth',
      tag: 'Token Rotation + Reuse Detection chuẩn công nghiệp',
      title: 'Biến Refresh Token thành cảm biến phát hiện xâm nhập tự động',
      story:
        'Các nền tảng Identity-as-a-Service hàng đầu như Auth0, Keycloak và Supabase đều bật mặc định **Refresh Token Rotation** kèm **Automatic Reuse Detection** cho các ứng dụng SPA và Mobile. Mỗi chuỗi đăng nhập gắn một mã gia đình (`family_id`) và lưu hash của Refresh Token (tuyệt đối không lưu plaintext Refresh Token trong DB!). Nhờ vậy ngay cả khi mã độc đánh cắp được Refresh Token trên máy khách, chỉ sau tối đa 1 chu kỳ 15 phút hệ thống tự động phát hiện sự tái sử dụng bất thường, lập tức vô hiệu hóa cả gia đình token và gửi email cảnh báo cho chủ tài khoản.',
      takeaway:
        'Refresh Token cũng nhạy cảm tương đương mật khẩu — luôn lưu dạng hash (SHA-256) trong DB, xoay vòng sau mỗi lần dùng và tự động khóa gia đình khi thấy dùng lại.',
    },
  ],
  lab: {
    folderPath: 'labs/m6-02-jwt-hmac',
    summary:
      'Dùng trực tiếp bộ mô phỏng **JWT Decoder** ở Tab ④ để quan sát 3 phần màu sắc của JWT và thử giả mạo Payload, sau đó thực hành trên Windows PowerShell để tự tay giải mã Base64URL, tạo chữ ký HMAC-SHA256 và kiểm chứng tính toàn vẹn của JWT bằng Node.js (kèm mã nguồn thực hành tại `labs/m6-02-jwt-hmac`).',
    tools: ['JWT Decoder (Tab ④)', 'Windows PowerShell', 'Node.js'],
    steps: [
      {
        title: 'Bước 1: Thử giả mạo Payload trong bộ mô phỏng JWT Decoder (Tab ④)',
        instruction:
          'Mở bộ mô phỏng **JWT Decoder** ngay ở Tab ④, quan sát 3 phần `Header` (đỏ), `Payload` (tím) và `Signature` (xanh). Thử sửa trường `role` từ `"user"` sang `"admin"` mà không đổi chữ ký — quan sát trạng thái chữ ký lập tức chuyển sang **Invalid Signature**!',
      },
      {
        title: 'Bước 2: Tự giải mã Payload JWT bằng 1 dòng Node.js (không cần khóa bí mật!)',
        instruction:
          'Chạy lệnh dưới đây trong Windows PowerShell để tự kiểm chứng rằng bất kỳ ai cầm được chuỗi JWT đều đọc sạch phần Header và Payload chỉ bằng hàm giải mã Base64URL:',
        command:
          'node -e "const jwt=\'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEyMyIsIm5hbWUiOiJBbiIsInJvbGUiOiJ1c2VyIiwiZXhwIjoxODkzNDU2MDAwfQ.fake_sig\'; const [h,p]=jwt.split(\'.\'); console.log(\'Header:\', JSON.parse(Buffer.from(h,\'base64url\').toString())); console.log(\'Payload:\', JSON.parse(Buffer.from(p,\'base64url\').toString()));"',
        expectedOutput:
          "Header: { alg: 'HS256', typ: 'JWT' }\nPayload: { sub: 'user_123', name: 'An', role: 'user', exp: 1893456000 }",
        tip: 'Ghi nhớ: không cần bất kỳ mật khẩu hay khóa bí mật nào vẫn đọc được 100% Payload! Tuyệt đối không đặt bí mật trong Payload JWT.',
      },
      {
        title: 'Bước 3: Tự tay ký một JWT `HS256` từ con số 0 bằng module `crypto` của Node.js',
        instruction:
          'Chạy đoạn lệnh sau để thấy rõ cơ chế tạo Signature thật sự của JWT chỉ là `HMAC-SHA256(base64url(Header) + "." + base64url(Payload), SECRET)`:',
        command:
          'node -e "const c=require(\'crypto\'); const b=o=>Buffer.from(JSON.stringify(o)).toString(\'base64url\'); const h=b({alg:\'HS256\',typ:\'JWT\'}); const p=b({sub:\'usr_101\',role:\'user\',exp:1893456000}); const sig=c.createHmac(\'sha256\',\'MY_SUPER_SECRET\').update(h+\'.\'+p).digest(\'base64url\'); console.log(h+\'.\'+p+\'.\'+sig);"',
        expectedOutput:
          'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfMTAxIiwicm9sZSI6InVzZXIiLCJleHAiOjE4OTM0NTYwMDB9.9vV6jN5mK2xY8qW4zR1pL3tB7cD0eF2gH4iJ6kL8mN0',
        tip: 'Bạn có thể dán chuỗi vừa in ra vào bộ mô phỏng JWT Decoder ở Tab ④ kèm secret `MY_SUPER_SECRET` để thấy chữ ký hợp lệ 100%!',
      },
      {
        title: 'Bước 4: Kiểm chứng phát hiện giả mạo khi sửa 1 ký tự trong Payload',
        instruction:
          'Chạy lệnh kiểm thử sau: ký JWT cho `role: "user"`, sau đó thay Payload bằng `role: "admin"` nhưng giữ nguyên chữ ký cũ và xác minh bằng `timingSafeEqual` → quan sát kết quả `valid: false`.',
        command:
          'node -e "const c=require(\'crypto\'); const secret=\'MY_SUPER_SECRET\'; const b=o=>Buffer.from(JSON.stringify(o)).toString(\'base64url\'); const h=b({alg:\'HS256\',typ:\'JWT\'}); const pUser=b({sub:\'usr_101\',role:\'user\'}); const pAdmin=b({sub:\'usr_101\',role:\'admin\'}); const sigUser=c.createHmac(\'sha256\',secret).update(h+\'.\'+pUser).digest(); const sigExpectedForAdmin=c.createHmac(\'sha256\',secret).update(h+\'.\'+pAdmin).digest(); console.log({tamperedValid: c.timingSafeEqual(sigUser, sigExpectedForAdmin)});"',
        expectedOutput: '{ tamperedValid: false }',
        tip: 'Dù chỉ đổi 1 chữ cái trong Payload, hàm băm HMAC-SHA256 tạo ra chữ ký khác hoàn toàn (Hiệu ứng tuyết lở — Avalanche Effect).',
      },
      {
        title: 'Bước 5: Khám phá Public Key thật (JWKS) của Google dùng để xác minh JWT `RS256`',
        instruction:
          'Dùng `curl.exe` gọi tới JWKS endpoint công khai của Google để nhìn tận mắt danh sách các Public Key kèm trường `kid` và `alg: "RS256"` dùng trong thực tế:',
        command: 'curl.exe -s https://www.googleapis.com/oauth2/v3/certs',
        expectedOutput:
          '{\n  "keys": [\n    {\n      "use": "sig",\n      "alg": "RS256",\n      "kty": "RSA",\n      "kid": "...",\n      "n": "...",\n      "e": "AQAB"\n    }\n  ]\n}',
        tip: 'Google công bố đồng thời 2 khóa có `kid` khác nhau để thực hiện xoay khóa (Key Rotation) liên tục mà không làm gián đoạn hàng tỷ người dùng!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong kiến trúc nhiều Microservices, dùng chữ ký bất đối xứng `RS256`/`ES256` kèm JWKS lại an toàn hơn rất nhiều so với dùng khóa chung `HS256`?',
      'Nếu bạn lưu Access Token trong biến RAM của React/Vue thay vì `localStorage`, làm cách nào ứng dụng vẫn giữ được trạng thái đăng nhập mượt mà khi người dùng bấm F5 tải lại trang?',
      'Điều gì xảy ra nếu bạn quên lưu Refresh Token dạng hash (SHA-256) trong Database mà lại lưu dạng chữ rõ?',
      'Trong dự án Web chỉ có duy nhất 1 Backend Monolith (ví dụ trang quản trị bán hàng nội bộ), bạn sẽ chọn Session Cookie + Redis hay JWT? Vì sao?',
    ],
  },
  quiz: [
    {
      id: 'm6-02-q1',
      kind: 'single',
      prompt: 'Phát biểu nào sau đây là ĐÚNG về phần `Payload` của một chuỗi JWT tiêu chuẩn (`Header.Payload.Signature`)?',
      options: [
        'Payload được mã hóa AES-256 bằng khóa bí mật của Server nên trình duyệt không thể tự đọc nội dung',
        'Payload không tham gia vào phép tính tạo chữ ký vì Signature chỉ ký bảo vệ phần Header',
        'Payload chỉ mã hóa Base64URL (đọc công khai) nhưng được chữ ký bảo vệ chống sửa',
        'Payload chỉ cho phép chứa các trường chuẩn RFC (`sub`, `exp`, `iss`) và cấm thêm trường tùy biến',
      ],
      correctIndex: 2,
      explanation:
        'JWT chuẩn (JWS) đảm bảo **tính toàn vẹn (Integrity — chống sửa đổi)** nhờ Signature, chứ KHÔNG đảm bảo **tính bí mật (Confidentiality)** cho Payload vì Base64URL giải mã được công khai.',
    },
    {
      id: 'm6-02-q2',
      kind: 'single',
      prompt: 'Tại sao hệ thống dùng JWT thường tách thành **Access Token sống ngắn (5–15 phút)** đi kèm **Refresh Token sống dài (7–30 ngày)**?',
      options: [
        'Giảm cửa sổ rủi ro khi Access Token bị lộ, còn Refresh Token lưu DB dễ xoay và thu hồi',
        'Vì chuẩn RFC 7519 bắt buộc trường `exp` của Access Token không được vượt quá 900 giây ở mọi API',
        'Để API Server không bao giờ phải xác minh chữ ký bất đối xứng trên các request gọi dữ liệu thông thường',
        'Để trình duyệt tự động lưu Access Token vào ổ đĩa cứng còn Refresh Token giữ tạm trong RAM JS',
      ],
      correctIndex: 0,
      explanation:
        'Access Token sống ngắn giảm rủi ro Stateless khó thu hồi, còn Refresh Token lưu trạng thái trong DB cho phép kiểm soát phiên đăng nhập, xoay vòng và thu hồi ngay khi cần.',
    },
    {
      id: 'm6-02-q3',
      kind: 'incident',
      context:
        'Một sàn thương mại điện tử lưu cả Access Token lẫn Refresh Token trong `localStorage` để tiện viết code Frontend. Một ngày nọ, widget chat CSKH của bên thứ 3 bị chèn mã độc XSS. Chỉ trong 2 giờ, hơn 10.000 tài khoản khách hàng bị kẻ gian chiếm quyền dài hạn dù không hề lộ mật khẩu!',
      prompt: 'Nguyên nhân cốt lõi và biện pháp khắc phục chuẩn xác nhất là gì?',
      options: [
        'Chuyển toàn bộ Access và Refresh Token sang `sessionStorage` để mã độc JavaScript XSS không đọc được',
        'Mã hóa chuỗi JWT bằng thuật toán Base64URL hai lần trước khi lưu vào `localStorage` để giấu nội dung',
        'Đổi thuật toán ký từ `HS256` sang `RS256` để ngăn mã độc XSS đánh cắp Refresh Token từ trình duyệt',
        'Chuyển Refresh Token sang Cookie `HttpOnly; Secure; SameSite`, bật Rotation và vá XSS',
      ],
      correctIndex: 3,
      explanation:
        'Cả `localStorage` lẫn `sessionStorage` đều bị JavaScript (XSS) đọc sạch. Chỉ Cookie gắn cờ `HttpOnly` mới ngăn được JS trích xuất Refresh Token gửi về máy chủ hacker.',
    },
    {
      id: 'm6-02-q4',
      kind: 'incident',
      context:
        'Hệ thống Microservices của công ty dùng khóa bất đối xứng `RS256` để ký JWT. Trong đợt kiểm toán bảo mật, chuyên gia Pentest lấy Public Key từ `/.well-known/jwks.json`, sửa Header JWT thành `{"alg": "HS256"}` với Payload `"role": "admin"`, rồi dùng chính Public Key đó làm khóa bí mật HMAC để ký → `Order API` chấp nhận token giả mạo và trả `200 OK`!',
      prompt: 'Đây là lỗ hổng gì và cách sửa đúng nhất ở `Order API` là gì?',
      options: [
        'Lỗ hổng **JWKS Cache Poisoning** — cần ẩn đường dẫn `/.well-known/jwks.json` khỏi truy cập công khai',
        'Lỗ hổng **Algorithm Confusion** — phải khóa cứng `algorithms: ["RS256"]` khi verify',
        'Lỗ hổng **Weak Key Entropy** — chỉ cần nâng độ dài cặp khóa RSA từ 2048-bit lên 4096-bit là khắc phục',
        'Lỗ hổng **CSRF Replay** — cần thêm trường `jti` ngẫu nhiên vào Payload và kiểm tra trên Redis',
      ],
      correctIndex: 1,
      explanation:
        'Khi thư viện xác minh tin mù quáng vào `alg` trong Header JWT, kẻ tấn công có thể ép Server xác minh bằng `HS256` với chính Public Key công khai! Luôn khóa cứng `algorithms` allowlist ở phía Server.',
    },
    {
      id: 'm6-02-q5',
      kind: 'single',
      prompt: 'Trong cơ chế **Refresh Token Rotation + Reuse Detection**, điều gì xảy ra nếu Auth Server phát hiện một Refresh Token CŨ (đã từng được đổi lấy token mới trước đó) tiếp tục được gửi lên?',
      options: [
        'Trả về lại đúng cặp Access Token và Refresh Token mới nhất vừa sinh trước đó để tránh gián đoạn',
        'Chỉ từ chối riêng Refresh Token cũ đó bằng mã `401` nhưng giữ nguyên hiệu lực Refresh Token mới',
        'Nghi ngờ bị đánh cắp → thu hồi toàn bộ chuỗi (`family_id`) và buộc đăng nhập lại',
        'Tạm khóa vĩnh viễn tài khoản người dùng và xóa sạch mọi bản ghi lịch sử phiên trong Database',
      ],
      correctIndex: 2,
      explanation:
        'Refresh Token trong chế độ Rotation chỉ dùng đúng 1 lần. Sự xuất hiện lại của một token đã dùng là tín hiệu rõ ràng rằng token đã bị sao chép → phải khóa sạch cả gia đình token để cắt đứt kẻ gian.',
    },
    {
      id: 'm6-02-q6',
      kind: 'single',
      prompt: 'Vì sao việc nhét 200 quyền chi tiết (`permissions`) vào Payload JWT có thể gây lỗi sản xuất nghiêm trọng?',
      options: [
        'Làm JWT phình nhiều KB, dễ vượt trần Cookie 4 KB / Header 8 KB và gây quyền bị cũ',
        'Vì đặc tả JWT (RFC 7519) giới hạn cứng phần Payload chỉ chứa tối đa 16 trường dữ liệu dạng chuỗi',
        'Vì thuật toán ký `ES256`/`RS256` sẽ thất bại ngay khi tổng dung lượng chuỗi cần ký vượt quá 1 KB',
        'Vì định dạng Base64URL không hỗ trợ mã hóa mảng JSON lồng nhau chứa các ký tự dấu hai chấm',
      ],
      correctIndex: 0,
      explanation:
        'JWT gửi kèm trong header của MỌI request HTTP. Nhồi quá nhiều dữ liệu vào Payload gây phình băng thông, vượt trần Header/Cookie và tạo độ trễ đồng bộ quyền (stale permissions).',
    },
  ],
  interview: [
    {
      question:
        'Bạn chọn dùng JWT Stateless cho hệ thống, nhưng sếp yêu cầu: *"Khi Admin bấm khóa tài khoản 1 nhân viên nghỉ việc, nhân viên đó phải bị đá văng khỏi hệ thống NGAY LẬP TỨC trong vòng 1 giây, không chờ hết 15 phút!"*. Bạn giải quyết thế nào?',
      answer:
        'Có 3 hướng thực tế tùy quy mô: (1) **Redis Deny-list ngắn hạn:** khi khóa tài khoản hoặc đăng xuất, lưu `jti` (hoặc timestamp `user_revoked_at:<userId>`) vào Redis với `TTL = 15 phút` (đúng bằng hạn tối đa của Access Token) — bảng Deny-list cực nhỏ, tra trong RAM < 0,5 ms; (2) **Kết hợp Access Token cực ngắn (1–2 phút)** kèm kiểm tra trạng thái cho các API tài chính/quản trị đặc biệt nhạy cảm; (3) **Nhìn nhận thẳng thắn về kiến trúc:** nếu 100% endpoint đều bắt buộc kiểm tra Redis ở mỗi request thì thực chất ta đang làm Stateful Session — nếu không cần Microservices/SSO, chuyển sang **Session Cookie + Redis** ngay từ đầu sẽ gọn và sạch hơn nhiều!',
    },
    {
      question: 'Nếu lưu Access Token trong biến RAM của React/Vue (không lưu `localStorage`), điều gì xảy ra khi người dùng bấm F5 tải lại trang?',
      answer:
        'Khi người dùng bấm F5, toàn bộ biến RAM JavaScript bị xóa sạch nên Access Token tạm thời mất đi. Ngay lúc ứng dụng khởi chạy lại (App Bootstrap), Frontend tự động gọi 1 request **Silent Refresh (`POST /api/auth/refresh`)**. Vì Refresh Token nằm an toàn trong Cookie `HttpOnly; Secure; SameSite=Strict`, trình duyệt tự đính kèm Cookie đó lên Auth Server → Auth Server xoay sang Refresh Token mới và trả về Access Token mới lưu lại vào RAM! Toàn bộ quá trình chỉ mất ~50–100 ms nên người dùng vẫn giữ nguyên trạng thái đăng nhập mượt mà.',
    },
    {
      question: 'Làm sao xoay khóa bí mật (Key Rotation) của chữ ký JWT `RS256` trên hệ thống 1 triệu người dùng đang hoạt động mà không làm ai bị đăng xuất oan?',
      answer:
        'Áp dụng quy trình **3 bước Zero-Downtime Rotation với JWKS và trường `kid`**: (1) Sinh cặp khóa mới `key-v2`, công bố Public Key `key-v2` vào `/.well-known/jwks.json` song song với `key-v1` (chưa ký bằng `key-v2` ngay để mọi Microservices kịp làm mới cache JWKS); (2) Chuyển Auth Server sang ký toàn bộ JWT mới bằng `key-v2` và gắn `"kid": "key-v2"` vào Header — lúc này các Microservices kiểm tra `kid` để chọn đúng `key-v1` cho token cũ và `key-v2` cho token mới; (3) Sau khi vượt quá thời gian sống tối đa `exp` của Access Token (ví dụ sau 30 phút), gỡ bỏ `key-v1` khỏi JWKS an toàn.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc xác thực SPA (React/Next.js) + 5 Microservices bằng ES256/RS256 JWT & Refresh Rotation',
    brief: `Hệ thống gồm 1 Web SPA và 5 Microservices (Auth, Orders, Inventory, Billing, Notification). Hãy viết bản thiết kế kỹ thuật đầy đủ 4 phần:
1) Cấu trúc Header + Payload chuẩn của Access Token (chọn đúng claims cần thiết, gọn nhẹ, không lộ bí mật)
2) Cơ chế ký, phân phối khóa (\`JWKS\`) và quy trình xoay khóa định kỳ không downtime giữa Auth Service và 4 Microservices còn lại
3) Vị trí lưu trữ Access Token & Refresh Token trên trình duyệt + sơ đồ xử lý khi người dùng bấm F5 và khi mở 3 tab đồng thời (chống Race Condition)
4) Thiết kế bảng \`refresh_tokens\` trong Database hỗ trợ Rotation + Reuse Detection và cơ chế thu hồi khẩn cấp trong 1 giây.`,
    rubric: [
      '25% Header có `alg` + `kid`; Payload chuẩn RFC (`iss`, `sub`, `aud`, `exp` 5–15m, `iat`, `jti`, `roles`), dung lượng < 400 byte và không chứa dữ liệu nhạy cảm',
      '25% Dùng khóa bất đối xứng `ES256`/`RS256`, Auth giữ Private Key trong KMS/Vault, công bố JWKS công khai, 4 Microservices khóa cứng `algorithms` allowlist và nêu đúng quy trình xoay khóa 3 bước',
      '25% Lưu Access trong RAM JS, Refresh trong Cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/auth/refresh`; xử lý F5 bằng Silent Refresh và chống multi-tab race condition (Web Locks / Grace Window)',
      '25% Bảng DB lưu `token_hash` (SHA-256, không lưu plaintext), `family_id`, `used_at`, `revoked_at`; phát hiện reuse khóa cả family + Redis Deny-list (TTL ≤ 15m) cho thu hồi tức thì',
    ],
    sampleSolution: `- **1) Cấu trúc Access Token (sống 10 phút, gọn < 350 byte):**
  - Header: \`{ "alg": "ES256", "typ": "JWT", "kid": "auth-key-2026-04" }\`
  - Payload: \`{ "iss": "https://auth.shop.vn", "sub": "usr_8841", "aud": "shop-microservices", "roles": ["seller"], "jti": "tok_9f1a8c2d", "iat": 1767225600, "exp": 1767226200 }\`
  - Tuyệt đối không chứa email, số điện thoại, địa chỉ hay danh sách 200 quyền chi tiết.
- **2) Chữ ký bất đối xứng & Xoay khóa Zero-Downtime:**
  - Chỉ Auth Service giữ Private Key trong AWS KMS/Vault và công bố Public Key tại \`/.well-known/jwks.json\`.
  - 4 Microservices cache JWKS trong RAM (TTL 15 phút, tự tải lại nếu gặp \`kid\` lạ có rate-limit) và luôn gọi \`verify\` với allowlist cứng \`algorithms: ["ES256"]\` + kiểm tra đủ \`iss\`, \`aud\`, \`exp\`.
  - Xoay khóa 3 bước: (a) Xuất bản Public Key mới \`key-05\` song song \`key-04\`; (b) Sau 30 phút đổi sang ký bằng \`key-05\`; (c) Sau 30 phút nữa gỡ \`key-04\`.
- **3) Lưu trữ trình duyệt, F5 & Đa tab:**
  - Access Token giữ trong biến RAM JS (không dùng \`localStorage\`). Refresh Token đặt trong Cookie \`HttpOnly; Secure; SameSite=Strict; Path=/api/auth/refresh; Max-Age=604800\`.
  - Khi bấm F5: SPA gọi \`POST /api/auth/refresh\` lúc khởi động để lấy Access Token mới.
  - Chống Multi-Tab Race Condition: Frontend dùng \`navigator.locks.request("auth-refresh", ...)\` + \`BroadcastChannel\` để chỉ 1 tab gọi refresh rồi phát Access Token mới cho các tab khác; Backend bổ sung cửa sổ ân hạn 5 giây cho token vừa xoay.
- **4) Bảng DB \`refresh_tokens\` & Thu hồi tức thì:**
  - Schema: \`refresh_tokens(id, user_id, family_id, token_hash UNIQUE, created_at, expires_at, used_at, revoked_at, device_info)\` — chỉ lưu \`SHA-256(refresh_token)\`.
  - Reuse Detection: nếu nhận một \`token_hash\` đã có \`used_at IS NOT NULL\` (ngoài cửa sổ ân hạn 5s) → lập tức \`UPDATE refresh_tokens SET revoked_at = NOW() WHERE family_id = $1\` và ghi cảnh báo bảo mật!
  - Thu hồi trong 1 giây (Logout / Ban): thu hồi toàn bộ \`refresh_tokens\` của user trong DB + \`SET user_revoked_at:<user_id> <now>\` vào Redis với \`TTL = 600s\`. Các API nhạy cảm từ chối mọi JWT có \`iat < user_revoked_at\`.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Một đội kỹ sư nhét toàn bộ danh sách 200 quyền chi tiết (permissions) của người dùng vào Payload JWT khiến chuỗi token phình lên 6 KB. Điều này gây ra những sự cố thực tế nào?',
      expectedPoints:
        '(1) Vượt ngưỡng tối đa **4 KB của trình duyệt cho Cookie** khiến trình duyệt âm thầm vứt bỏ Cookie mà không báo lỗi; (2) Phình to Header của **MỌI HTTP request** (dễ chạm trần 8 KB mặc định của Nginx/ALB gây lỗi `400 Bad Request - Request Header Or Cookie Too Large`); (3) Quyền trong JWT bị cũ (stale) mỗi khi Admin thu hồi hoặc thêm quyền mới. Giải pháp: giữ JWT siêu gọn chỉ gồm `sub` và `roles`, tra quyền chi tiết từ cache nội bộ.',
    },
    {
      role: 'Security Lead',
      question:
        'Nếu ta đã cất Refresh Token vào Cookie `HttpOnly` rồi, còn Access Token nằm trong biến RAM của JavaScript — liệu một lỗ hổng XSS có còn chiếm được tài khoản vĩnh viễn không?',
      expectedPoints:
        'Kẻ tấn công XSS sẽ **không thể đánh cắp chuỗi Refresh Token** mang về máy chủ của chúng để dùng vĩnh viễn sau khi nạn nhân đóng tab (giảm sát thương hơn rất nhiều so với lưu trong `localStorage`). Tuy nhiên, chừng nào nạn nhân vẫn đang mở tab bị dính XSS, mã độc JS vẫn có thể gọi `fetch("/api/auth/refresh", { credentials: "include" })` ngay trong trình duyệt nạn nhân để lấy Access Token mới và gọi API thay mặt nạn nhân! Vì thế vẫn bắt buộc phòng thủ XSS toàn diện (CSP, output encoding, kiểm soát thư viện bên thứ 3) hoặc dùng mô hình BFF.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Lúc 2 giờ sáng, cụm Redis phục vụ bảng Deny-list kiểm tra thu hồi JWT bỗng nhiên mất kết nối (timeout) trong 3 phút. Các Microservice API lúc này nên xử lý theo chế độ Fail-Open (cho qua nếu chữ ký JWT hợp lệ) hay Fail-Closed (chặn toàn bộ trả 503)?',
      expectedPoints:
        'Không có một đáp án cứng nhắc duy nhất — phải phân loại theo **mức độ rủi ro của từng nhóm API (Tiered Fallback)**: (1) Với các API đọc thông thường rủi ro thấp (xem sản phẩm, giỏ hàng, lịch sử), có thể cấu hình **Fail-Open** ngắn hạn (vì Access Token vẫn đã được xác minh chữ ký RS256 hợp lệ và chỉ sống tối đa 10–15 phút) để tránh sập doanh thu toàn sàn, đồng thời bắn cảnh báo PagerDuty khẩn cấp; (2) Với các API rủi ro cực cao (chuyển tiền, rút tiền, đổi mật khẩu, thao tác Admin), bắt buộc **Fail-Closed** (trả `503 Service Unavailable`) để đảm bảo tài khoản bị khóa tuyệt đối không thể rút tiền khi mất kết nối Redis!',
    },
  ],
};
