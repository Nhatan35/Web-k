import type { Lesson } from '../../types';

export const m6_03_oauth_oidc: Lesson = {
  slug: 'm6-03-oauth-oidc',
  module: 6,
  order: 3,
  code: '6.3',
  simulator: 'oauth-pkce',
  title: 'OAuth 2.0 & OpenID Connect',
  subtitle: 'Hiểu trọn vẹn 4 vai trò OAuth 2.0, luồng Authorization Code Flow + PKCE, phân biệt Ủy quyền (OAuth) vs Đăng nhập (OIDC / ID Token) và giải phẫu từng bước nút "Đăng nhập bằng Google".',
  minutes: 20,
  level: 'advanced',
  outcomes: [
    'Phân biệt chính xác OAuth 2.0 (Giao thức Ủy quyền — cấp quyền truy cập tài nguyên) và OpenID Connect / OIDC (Lớp Xác thực danh tính xây bên trên OAuth 2.0)',
    'Nắm vững 4 vai trò OAuth 2.0: Resource Owner, Client, Authorization Server và Resource Server',
    'Vẽ lại trọn vẹn luồng Authorization Code Flow + PKCE (vì sao cần 2 bước đổi `code` và vì sao Implicit Flow đã bị khai tử)',
    'Hiểu vai trò của `scope`, `state` (chống CSRF), `nonce` (chống Replay) và phân biệt `Access Token` vs `ID Token`',
  ],
  nodes: [
    { id: 'user', kind: 'browser', label: 'Người dùng (An)', sublabel: 'Resource Owner', x: 120, y: 230 },
    { id: 'app', kind: 'server', label: 'Web Shopee / App', sublabel: 'OAuth Client', x: 380, y: 120 },
    { id: 'googleAuth', kind: 'lb', label: 'Google Auth Server', sublabel: 'accounts.google.com', x: 645, y: 120 },
    { id: 'googleApi', kind: 'db', label: 'Google Resource API', sublabel: 'Drive / Calendar / Profile', x: 875, y: 230 },
  ],
  edges: [
    { from: 'user', to: 'app', label: '1. Bấm Login Google' },
    { from: 'user', to: 'googleAuth', label: '2. Đăng nhập & Đồng ý Scope' },
    { from: 'app', to: 'googleAuth', label: '4. Kênh ngầm đổi Code (Back-channel)' },
    { from: 'app', to: 'googleApi', label: '5. Gọi API bằng Access Token' },
  ],
  steps: [
    {
      title: 'Vấn đề thời sơ khai: Muốn đọc Lịch Google, ứng dụng lại đòi MẬT KHẨU Google của bạn!',
      shortTitle: 'Vấn đề cổ điển',
      phase: 'problem',
      body: 'Trước khi có OAuth 2.0, nếu App quản lý công việc muốn đồng bộ Google Calendar, nó bắt bạn **nhập thẳng Gmail và mật khẩu Google**! Điều đó cực kỳ điên rồ: app đó cầm toàn quyền đọc sạch Gmail, xóa Google Drive và không thể thu hồi riêng từng app mà không đổi mật khẩu!',
      visibleNodes: ['user', 'app', 'googleApi'],
      highlight: ['app'],
      packets: [
        { from: 'user', to: 'app', type: 'error', label: 'Đưa thẳng mật khẩu Google?! (Cực nguy hiểm!)' },
      ],
      metrics: { 'Rủi ro': 'Lộ toàn quyền tài khoản Google' },
    },
    {
      title: 'Bước 1: An bấm "Đăng nhập bằng Google" → Chuyển hướng kèm `scope`, `state` & `PKCE`',
      shortTitle: 'Chuyển Google',
      phase: 'setup',
      body: 'App tạo chuỗi ngẫu nhiên **`state`** (chống CSRF) và cặp **PKCE** (`code_verifier` bí mật + bản băm `code_challenge = SHA256(verifier)`), rồi đẩy trình duyệt An sang `accounts.google.com` kèm `scope=openid profile email`.',
      visibleNodes: ['user', 'app', 'googleAuth'],
      highlight: ['app', 'googleAuth'],
      packets: [
        { from: 'user', to: 'app', type: 'request', label: 'Bấm "Đăng nhập bằng Google"' },
        { from: 'app', to: 'user', type: 'response', label: '302 Redirect → accounts.google.com' },
        { from: 'user', to: 'googleAuth', type: 'request', label: 'client_id + scope + state + code_challenge' },
      ],
      metrics: { 'Mật khẩu Google': 'Chỉ nhập trên trang Google!', 'Bảo vệ': 'state + PKCE' },
    },
    {
      title: 'Bước 2: An đăng nhập trực tiếp tại Google & bấm "Cho phép" (Consent Screen)',
      shortTitle: 'Consent Screen',
      phase: 'setup',
      body: 'Google hỏi: *"App XYZ muốn xem tên, ảnh đại diện và email của bạn. Bạn đồng ý không?"*. Khi An bấm Đồng ý, Google **KHÔNG gửi thẳng Token lên thanh URL** (dễ bị lộ qua lịch sử/Referer), mà chỉ gửi về một mã tạm thời dùng 1 lần sống 60 giây gọi là **`Authorization Code`**!',
      visibleNodes: ['user', 'app', 'googleAuth'],
      highlight: ['googleAuth', 'user'],
      packets: [
        { from: 'googleAuth', to: 'user', type: 'response', label: '302 Redirect → app.vn/callback?code=4/0A...&state=xyz' },
        { from: 'user', to: 'app', type: 'request', label: 'Chuyển code + state cho Backend App' },
      ],
      metrics: { 'Mã trên URL': 'Chỉ là Code tạm 1 lần', 'An toàn URL': 'Token không bao giờ lộ ra trình duyệt!' },
    },
    {
      title: 'Bước 3: Backend App âm thầm đổi `code` lấy `ID Token` + `Access Token` (Back-channel)',
      shortTitle: 'Đổi Code→Token',
      phase: 'solution',
      body: 'Backend App kiểm tra khớp `state`, rồi tự gọi trực tiếp (Server-to-Server qua HTTPS) tới Google Token Endpoint, xuất trình `code` + `client_secret` + **`code_verifier` (PKCE)**. Google kiểm tra khớp `SHA256(code_verifier) === code_challenge` rồi mới trả về **`ID Token`** (OIDC) và **`Access Token`** (OAuth)!',
      callouts: [
        {
          kind: 'key',
          title: 'Phân biệt sống còn giữa 2 loại Token!',
          text: '**`ID Token`** (JWT của OIDC) trả lời *"Người vừa đăng nhập là ai?"* (cho App đọc). **`Access Token`** (OAuth 2.0) là chìa khóa mang đi gọi **Google API** (Calendar/Drive) theo đúng `scope`!',
        },
      ],
      visibleNodes: ['app', 'googleAuth'],
      highlight: ['app', 'googleAuth'],
      packets: [
        { from: 'app', to: 'googleAuth', type: 'request', label: 'POST /token (code + client_secret + code_verifier)' },
        { from: 'googleAuth', to: 'app', type: 'response', label: 'ID Token (JWT) + Access Token' },
      ],
      metrics: { 'OIDC (Đăng nhập)': 'Dùng ID Token', 'OAuth (Gọi API)': 'Dùng Access Token' },
    },
    {
      title: 'Bước 4: App xác minh `ID Token` → Tạo phiên riêng & gọi Google API khi cần',
      shortTitle: 'Hoàn tất SSO',
      phase: 'solution',
      body: 'App xác minh chữ ký số của **`ID Token`** bằng Public Key Google (JWKS), lấy ra `sub` (ID duy nhất vĩnh viễn của An trên Google) và `email` để tạo Session nội bộ cho An. Nếu cần đọc Google Calendar, App cầm **`Access Token`** gọi tới `Google Resource API`.',
      visibleNodes: ['user', 'app', 'googleAuth', 'googleApi'],
      highlight: ['app', 'googleApi'],
      packets: [
        { from: 'app', to: 'user', type: 'response', label: 'Set-Cookie: sid_app (Đăng nhập thành công!)' },
        { from: 'app', to: 'googleApi', type: 'request', label: 'GET /calendar + Bearer <Access_Token>' },
        { from: 'googleApi', to: 'app', type: 'response', label: '200 OK (Chỉ trả đúng quyền Calendar!)' },
      ],
      metrics: { 'Định danh người dùng': 'Dùng `sub` (không dùng email làm khóa chính!)' },
    },
    {
      title: 'Tóm tắt: OAuth 2.0 = Ủy quyền (Chìa khóa), OIDC = Xác thực (Thẻ căn cước)',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Ngày nay theo chuẩn **OAuth 2.1**, **Authorization Code Flow + PKCE** là luồng tiêu chuẩn bắt buộc cho cả Web Backend, SPA lẫn Mobile App (luồng Implicit cũ trả token thẳng trên URL đã bị khai tử!). Luôn kiểm tra `state`, `PKCE`, chữ ký `ID Token` và `nonce`.',
      visibleNodes: ['user', 'app', 'googleAuth', 'googleApi'],
      packets: [
        { from: 'user', to: 'googleAuth', type: 'syn', label: 'OIDC + OAuth 2.0 + PKCE' },
        { from: 'app', to: 'googleApi', type: 'event', label: 'Ủy quyền theo Scope tối thiểu' },
      ],
      metrics: { 'Chuẩn hiện đại': 'Auth Code + PKCE (OAuth 2.1)' },
    },
  ],
  theory: {
    intro:
      'Mỗi khi bạn bấm nút *"Tiếp tục với Google / Apple / Facebook / Zalo"*, phía sau màn hình đang vận hành bộ đôi giao thức quyền lực nhất của Internet hiện đại: **OAuth 2.0** (RFC 6749) và **OpenID Connect (OIDC)**.',
    beginnerAnalogy: {
      headline: 'OAuth 2.0 giống "Chìa khóa Valet gửi xe khách sạn", còn OIDC giống "Cán bộ phường xác nhận Hộ chiếu của bạn"!',
      story:
        '- **OAuth 2.0 (Ủy quyền — Chìa khóa Valet):** Khi bạn gửi chiếc xe hơi xịn ở khách sạn 5 sao, bạn KHÔNG đưa chiếc chìa khóa chính (mở được cả cốp xe, hộc giấy tờ và chạy đi bất cứ đâu). Thay vào đó, bạn đưa cho nhân viên bãi xe chiếc **Chìa khóa Valet (`Access Token`)** chỉ có đúng quyền (`Scope`) lái xe từ sảnh xuống hầm gửi xe trong 1 tiếng, hoàn toàn **không mở được cốp tiền**!\n- **OIDC (Đăng nhập — Xác thực danh tính):** Chiếc chìa khóa Valet chỉ cho phép lái xe chứ KHÔNG hề ghi tên bạn trên đó! Muốn khách sạn biết bạn chính xác là ai để làm thủ tục nhận phòng (Đăng nhập), bạn cần thêm tờ giấy xác nhận có đóng dấu đỏ ghi rõ họ tên, ảnh và mã số định danh — đó chính là **`ID Token` của OpenID Connect (OIDC)**!',
      mapping: [
        { realLife: 'Chủ nhân chiếc xe (bạn)', techConcept: 'Resource Owner', meaning: 'Người sở hữu tài khoản Google/Zalo và có quyền bấm "Cho phép".' },
        { realLife: 'Nhân viên bãi xe / Ứng dụng bên thứ 3 (Shopee, Canva)', techConcept: 'OAuth Client', meaning: 'Ứng dụng muốn xin quyền truy cập hoặc xác nhận danh tính của bạn.' },
        { realLife: 'Cơ quan cấp chìa khóa & đóng dấu xác nhận', techConcept: 'Authorization Server (`accounts.google.com`)', meaning: 'Xác thực bạn, hỏi sự đồng ý (Consent) và cấp `Code` / `Token`.' },
        { realLife: 'Chiếc xe / Kho dữ liệu Google Drive, Calendar', techConcept: 'Resource Server', meaning: 'API chứa dữ liệu thật, chỉ mở cửa khi có `Access Token` đúng `Scope`.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh rạch ròi: OAuth 2.0 vs OpenID Connect (OIDC)',
        paragraphs: [
          'Rất nhiều kỹ sư nhầm lẫn gọi "Đăng nhập bằng Google" là "OAuth 2.0". Thực tế OAuth 2.0 thuần túy **KHÔNG làm chức năng đăng nhập** — chính lớp **OIDC** xây lên trên OAuth 2.0 mới làm điều đó:',
        ],
        table: {
          headers: ['Tiêu chí', 'OAuth 2.0 (RFC 6749)', 'OpenID Connect — OIDC'],
          rows: [
            ['Mục đích cốt lõi', '**Ủy quyền (Authorization):** Cho phép App A truy cập dữ liệu của bạn ở Dịch vụ B', '**Xác thực (Authentication):** Cho phép App A biết chính xác bạn là ai (SSO Login)'],
            ['Token chính', '**`Access Token`** (dùng để gọi API của Resource Server — thường dạng opaque hoặc JWT cho Resource Server)', '**`ID Token`** (luôn là JWT chuẩn ký số dành riêng cho App Client đọc danh tính)'],
            ['Scope bắt buộc', 'Theo dịch vụ (ví dụ: `calendar.readonly`, `drive.file`)', 'Bắt buộc có **`openid`** (thường kèm `profile`, `email`)'],
            ['Câu hỏi trả lời', '"App này có được phép đọc Google Drive của An không?"', '"Người đang đứng trước màn hình này chính xác là ai?"'],
          ],
        },
      },
      {
        heading: 'Tại sao PKCE (Proof Key for Code Exchange) trở thành bắt buộc trong OAuth 2.1?',
        paragraphs: [
          'Trên ứng dụng di động (iOS/Android) hoặc SPA trình duyệt, app là **Public Client** nên KHÔNG thể giấu bí mật `client_secret` bên trong file cài đặt (dịch ngược là thấy ngay!). Nếu một ứng dụng độc hại trên cùng điện thoại nghe trộm được URL callback `myapp://callback?code=ABC123`, nó có thể cướp `code` đi đổi lấy Token! **PKCE (RFC 7636)** triệt tiêu hoàn toàn nguy cơ này bằng mật mã 1 chiều:',
        ],
        code: {
          language: 'text',
          caption: 'Cơ chế chống cướp Authorization Code bằng PKCE (SHA-256)',
          content: `1) App sinh chuỗi bí mật ngẫu nhiên (chỉ giữ trong RAM):
   code_verifier  = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"

2) App băm SHA-256 rồi gửi bản băm công khai trong bước Redirect đầu tiên:
   code_challenge = BASE64URL(SHA256(code_verifier))

3) Dù kẻ xấu trên máy nghe trộm được cả code_challenge lẫn Authorization Code trên URL,
   chúng KHÔNG THỂ tính ngược ra code_verifier gốc!

4) Bước đổi Token, App gửi (code + code_verifier) → Google tự tính SHA256(code_verifier):
   Khớp code_challenge đã lưu ở bước 2 → Cấp Token! Không khớp → Từ chối ngay!`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Lỗ hổng Login CSRF do quên kiểm tra tham số `state`',
        scenario: 'App không sinh và đối chiếu tham số `state` ngẫu nhiên gắn với phiên trình duyệt của người dùng ở bước `/callback`.',
        impact: 'Kẻ tấn công thực hiện bước 1 bằng tài khoản Google CỦA CHÚNG, giữ lại đường link `/callback?code=CUA_HACKER` rồi dụ nạn nhân bấm vào link đó. Nạn nhân vô tình bị đăng nhập vào tài khoản của hacker (Account Linking CSRF) → mọi thẻ tín dụng hoặc dữ liệu nạn nhân nhập sau đó đều rơi thẳng vào tài khoản hacker!',
        mitigation: 'Luôn sinh `state` ngẫu nhiên ≥ 128 bit lưu trong Cookie `HttpOnly` (hoặc session) trước khi redirect, và kiểm tra **khớp chính xác** `state` ở endpoint `/callback` (kết hợp PKCE).',
      },
      {
        title: 'Dùng `email` làm khóa chính liên kết tài khoản thay vì `sub` (Account Takeover!)',
        scenario: 'Backend nhận `ID Token` từ Google/Facebook, thấy `email: "an@company.vn"` trùng với một tài khoản đã đăng ký mật khẩu sẵn trong DB rồi tự động gộp đăng nhập luôn mà không kiểm tra `email_verified === true` hoặc không định danh bằng `sub`.',
        impact: 'Với một số nhà cung cấp OIDC cho phép đổi email chưa xác minh, kẻ tấn công có thể đăng ký email nạn nhân để **chiếm đoạt toàn bộ tài khoản**; hoặc khi khách đổi email Google, họ bị mất toàn bộ lịch sử mua hàng!',
        mitigation: 'Luôn định danh tài khoản OIDC bằng cặp **`(issuer, sub)`** (không bao giờ thay đổi với cùng một user) và chỉ cho phép tự động ghép email khi **`email_verified: true`** từ nhà cung cấp tin cậy.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phía Backend tự tin đọc `Access Token` hay `ID Token` khi làm "Đăng nhập bằng Google"?',
        junior: 'Nhận `Access Token` từ Frontend gửi lên, không xác minh `aud` (Audience) mà cứ gọi thẳng `/userinfo` hoặc decode `ID Token` mà không verify chữ ký số!',
        senior: 'Luôn dùng **Authorization Code + PKCE** đổi token tại Backend; kiểm tra đủ 4 trường bắt buộc của **`ID Token`**: (1) Chữ ký số qua JWKS của Google, (2) `iss` (đúng Google), (3) `aud` (đúng `client_id` của app mình — chống Confused Deputy Attack!), và (4) `exp` + `nonce`.',
      },
      {
        topic: 'Xin quyền (Scope) khi tích hợp Google/Facebook Login',
        junior: 'Xin luôn một loạt quyền thừa thãi như đọc danh bạ, đọc Google Drive, gửi email dù ứng dụng chỉ cần đăng nhập lấy tên và ảnh đại diện.',
        senior: 'Áp dụng nguyên tắc **Quyền tối thiểu (Least Privilege)** + **Incremental Authorization**: lúc đăng nhập chỉ xin đúng `openid profile email`; sau này khi nào khách thực sự bấm nút "Đồng bộ Lịch" mới mở màn hình xin thêm scope `calendar.readonly`.',
      },
    ],
    myths: [
      {
        myth: 'OAuth 2.0 là giao thức dùng để đăng nhập (Authentication).',
        truth:
          'OAuth 2.0 gốc chỉ là khung **Ủy quyền (Authorization)** để cấp quyền gọi API! Chính vì nhiều bên cố "lạm dụng" OAuth 2.0 để làm đăng nhập gây ra vô số lỗ hổng nghiêm trọng nên tiêu chuẩn **OpenID Connect (OIDC)** mới ra đời như một lớp xác thực chuẩn hóa (với `ID Token` và `openid` scope) chạy bên trên OAuth 2.0.',
      },
    ],
    references: [
      { label: 'RFC 6749 — The OAuth 2.0 Authorization Framework', url: 'https://datatracker.ietf.org/doc/html/rfc6749' },
      { label: 'RFC 7636 — Proof Key for Code Exchange (PKCE)', url: 'https://datatracker.ietf.org/doc/html/rfc7636' },
      { label: 'OpenID Connect Core 1.0 Specification', url: 'https://openid.net/specs/openid-connect-core-1_0.html' },
    ],
  },
  realWorld: [
    {
      app: 'Đăng nhập bằng Google / Zalo / Apple trên Shopee, Grab, Canva',
      tag: 'OIDC + PKCE Production',
      title: 'Điều gì thực sự diễn ra trong 3 giây bạn bấm "Tiếp tục với Google"?',
      story:
        'Khi bạn bấm nút trên Canva hay Shopee Web, ứng dụng tạo `state` + `PKCE`, chuyển hướng sang `accounts.google.com` với `scope=openid email profile`. Sau khi bạn chọn tài khoản Gmail, Google trả `code` về `/auth/google/callback`. Backend của Canva đổi `code` qua kênh HTTPS ngầm lấy `ID Token` (đã ký bằng khóa RSA của Google), xác minh chữ ký và `aud`, rồi tạo phiên đăng nhập riêng của Canva mà **không bao giờ chạm tới hay biết mật khẩu Gmail của bạn**!',
      takeaway: 'Người dùng không phải nhớ thêm mật khẩu mới, còn ứng dụng giảm gánh nặng bảo mật mật khẩu và tăng tỷ lệ chuyển đổi đăng ký lên 30–50%.',
    },
  ],
  lab: {
    summary: 'Khám phá trực tiếp cấu hình OpenID Connect thật của Google (`.well-known/openid-configuration`) và tự tay tạo một cặp tham số PKCE (`code_verifier` & `code_challenge`) bằng Node.js.',
    tools: ['Terminal', 'curl', 'Node.js'],
    steps: [
      {
        title: 'Xem tài liệu Discovery OIDC thật của Google',
        instruction: 'Chạy `curl` gọi URL chuẩn OIDC Discovery của Google để xem tận mắt các endpoint `authorization_endpoint`, `token_endpoint`, `jwks_uri` và các `scopes_supported` mà hàng triệu ứng dụng đang dùng!',
        command: 'curl.exe -s https://accounts.google.com/.well-known/openid-configuration | head -n 25',
        expectedOutput: '"issuer": "https://accounts.google.com", "authorization_endpoint": "...", "token_endpoint": "...", "jwks_uri": "https://www.googleapis.com/oauth2/v3/certs"',
      },
      {
        title: 'Tự sinh cặp PKCE (`code_verifier` và `code_challenge` S256)',
        instruction: 'Chạy lệnh Node.js sau để hiểu chính xác thuật toán tạo khóa PKCE chuẩn RFC 7636:',
        command: 'node -e "const c=require(\'crypto\'); const v=c.randomBytes(32).toString(\'base64url\'); const ch=c.createHash(\'sha256\').update(v).digest(\'base64url\'); console.log({code_verifier: v, code_challenge: ch, method: \'S256\'})"',
        expectedOutput: '{ code_verifier: "...", code_challenge: "...", method: "S256" }',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong tài liệu Discovery của Google lại có đường dẫn `jwks_uri` công khai mà không sợ bị hacker lợi dụng?',
      'Vì sao luồng Implicit Flow (`response_type=token`, trả thẳng Access Token sau dấu `#` trên URL) đã bị loại bỏ hoàn toàn trong chuẩn OAuth 2.1?',
    ],
  },
  quiz: [
    {
      id: 'm6-03-q1',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi giữa **OAuth 2.0** và **OpenID Connect (OIDC)** là gì?',
      options: [
        'OAuth 2.0 dùng cho Mobile, OIDC chỉ dùng cho Web',
        'OAuth 2.0 là giao thức **Ủy quyền** (cấp Access Token để gọi API tài nguyên), còn OIDC là lớp **Xác thực danh tính** xây trên OAuth 2.0 (bổ sung `ID Token` và scope `openid`)',
        'OIDC thay thế hoàn toàn HTTPS',
        'OAuth 2.0 bắt người dùng chia sẻ mật khẩu gốc, còn OIDC thì không',
      ],
      correctIndex: 1,
      explanation: 'OAuth 2.0 giải quyết bài toán Ủy quyền (Authorization), còn OIDC bổ sung lớp Xác thực (Authentication) chuẩn hóa thông qua `ID Token`.',
    },
    {
      id: 'm6-03-q2',
      kind: 'single',
      prompt: 'Trong luồng Authorization Code Flow, tại sao Google không trả thẳng `Access Token` trên thanh địa chỉ URL mà lại trả về một `Authorization Code` trước?',
      options: [
        'Vì thanh URL không chứa được chữ cái viết hoa',
        'Vì URL dễ bị lộ qua lịch sử trình duyệt, log Proxy và header `Referer`; việc đổi `code` lấy Token qua kênh Back-channel (Server-to-Server) kèm `client_secret`/`PKCE` giúp Token không bao giờ lộ ra ngoài',
        'Để làm chậm tốc độ đăng nhập xuống 5 giây',
        'Vì trình duyệt không hỗ trợ Redirect',
      ],
      correctIndex: 1,
      explanation: 'Cơ chế 2 bước (Front-channel trả `code` tạm → Back-channel đổi Token) bảo vệ Token tuyệt đối khỏi việc rò rỉ trên thanh URL trình duyệt.',
    },
    {
      id: 'm6-03-q3',
      kind: 'incident',
      context: 'Một ứng dụng di động tích hợp Đăng nhập bằng Google nhưng KHÔNG bật PKCE và nhúng cứng `client_secret` vào trong file APK Android. Một ứng dụng độc hại cài trên máy người dùng đăng ký trùng Custom URL Scheme (`myapp://callback`) để cướp `Authorization Code` khi Google redirect về.',
      prompt: 'Cơ chế nào được sinh ra để ngăn chặn triệt để kịch bản cướp `Authorization Code` này?',
      options: [
        'Đổi sang Implicit Flow',
        'Bật **PKCE (`code_verifier` + `code_challenge` S256)** để dù app độc hại cướp được `code` vẫn không có `code_verifier` trong RAM để đổi Token',
        'Mã hóa URL bằng Base64',
        'Tắt HTTPS trên Android',
      ],
      correctIndex: 1,
      explanation: 'PKCE ràng buộc chặt `Authorization Code` với chính tiến trình đã khởi tạo yêu cầu thông qua cặp `code_verifier`/`code_challenge` sinh động.',
    },
    {
      id: 'm6-03-q4',
      kind: 'single',
      prompt: 'Khi ứng dụng nhận được `ID Token` (JWT) từ Google sau bước OIDC, trường nào trong Payload dùng để định danh duy nhất và vĩnh viễn người dùng đó (không bị đổi kể cả khi khách đổi địa chỉ email)?',
      options: ['name', 'picture', 'sub (Subject Identifier)', 'exp'],
      correctIndex: 2,
      explanation: 'Theo chuẩn OIDC, cặp `(iss, sub)` là mã định danh duy nhất không bao giờ thay đổi và không bao giờ tái cấp phát cho người khác.',
    },
    {
      id: 'm6-03-q5',
      kind: 'single',
      prompt: 'Vai trò của tham số `state` trong yêu cầu chuyển hướng OAuth 2.0 đầu tiên là gì?',
      options: [
        'Chứa mật khẩu của người dùng',
        'Chống tấn công **Login CSRF** bằng cách đảm bảo phản hồi `/callback` khớp đúng với phiên trình duyệt vừa chủ động khởi tạo đăng nhập',
        'Chọn ngôn ngữ hiển thị tiếng Việt',
        'Thay thế cho chữ ký số của ID Token',
      ],
      correctIndex: 1,
      explanation: '`state` là một chuỗi ngẫu nhiên gắn với phiên trình duyệt hiện tại giúp ngăn kẻ xấu lừa nạn nhân liên kết vào tài khoản của hacker.',
    },
  ],
  interview: [
    {
      question: 'Tại sao nếu Backend của bạn chỉ nhận trực tiếp `Access Token` của Google gửi từ Mobile App lên (thay vì xác minh `ID Token` có kiểm tra trường `aud`) thì lại dính lỗ hổng bảo mật chết người (Confused Deputy Attack)?',
      answer:
        'Giả sử hacker tạo ra một App Game miễn phí dùng chung "Đăng nhập bằng Google" (có `client_id = GAME_HACKER`). Khi nạn nhân đăng nhập vào App Game đó, hacker lấy được `Access Token` (hoặc `ID Token` có `aud = GAME_HACKER`) mang tên nạn nhân. Nếu Backend ngân hàng/ứng dụng của bạn **chỉ kiểm tra "Token này có phải Google cấp không?" mà QUÊN kiểm tra `aud === MY_APP_CLIENT_ID`**, hacker chỉ việc gửi token từ App Game sang Backend của bạn là chiếm ngay tài khoản nạn nhân!',
    },
  ],
  deliverable: {
    title: 'Viết danh sách kiểm tra bảo mật (Security Checklist) triển khai nút "Đăng nhập bằng Google" cho Web App',
    brief: `Đội ngũ của bạn chuẩn bị ra mắt tính năng "Đăng nhập bằng Google" (OIDC) trên nền tảng Web có Backend. Hãy lập bản thiết kế luồng và checklist 6 điểm bắt buộc kiểm tra để đảm bảo không dính lỗ hổng bảo mật:
1) Các tham số bắt buộc ở bước Redirect sang Google
2) Các bước xác minh bắt buộc ở endpoint \`/auth/google/callback\`
3) Cách thiết kế bảng Database \`user_identities\` hỗ trợ người dùng gắn nhiều phương thức đăng nhập (Google + Apple + Email).`,
    rubric: [
      '35% Bước Redirect dùng đúng Authorization Code Flow + `PKCE (S256)` + `state` + `nonce` + `scope=openid profile email` tối thiểu',
      '35% Bước Callback kiểm tra đủ: khớp `state`, đổi `code` bằng Back-channel kèm `code_verifier`, xác minh chữ ký JWKS + `iss` + `aud` + `exp` + `nonce` của `ID Token`',
      '30% Bảng `user_identities(provider, provider_sub UNIQUE, user_id FK)` tách riêng khỏi bảng `users`, không lấy `email` làm khóa chính OIDC',
    ],
    sampleSolution: `- **1) Bước Redirect:** Lưu \`state\` (128-bit), \`nonce\` và \`code_verifier\` vào Cookie \`HttpOnly; Secure; SameSite=Lax\` (sống 5 phút); chuyển hướng tới Google với \`response_type=code\`, \`scope=openid profile email\`, \`state\`, \`nonce\`, \`code_challenge\` (\`S256\`).\n- **2) Bước Callback:** (a) Kiểm tra khớp \`state\` và xóa cookie tạm ngay (dùng 1 lần); (b) Backend gọi \`POST https://oauth2.googleapis.com/token\` kèm \`code\`, \`client_secret\`, \`code_verifier\`; (c) Verify \`ID Token\` qua JWKS Google: đúng thuật toán \`RS256\`, đúng \`iss\`, đúng \`aud === CLIENT_ID\`, chưa hết \`exp\` và khớp \`nonce\`.\n- **3) Bảng DB chuẩn:** Tách bảng \`user_identities(id, user_id, provider, provider_sub, email, UNIQUE(provider, provider_sub))\`. Chỉ tự động nối tài khoản theo email khi \`email_verified === true\` (nếu không thì yêu cầu khách đăng nhập xác nhận liên kết).`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nhiều bạn làm SPA (React/Vue thuần) hiện nay đang chuyển sang kiến trúc **BFF (Backend-for-Frontend)** để chạy OAuth 2.0/OIDC thay vì giữ Token trực tiếp trên trình duyệt. Lợi ích bảo mật lớn nhất của BFF là gì?',
      expectedPoints: 'Với BFF (một lớp Backend mỏng đứng cùng origin với SPA), toàn bộ bước đổi `Authorization Code` và lưu trữ `Access Token` / `Refresh Token` diễn ra **hoàn toàn phía Server**! Trình duyệt chỉ giữ duy nhất một **Session Cookie `HttpOnly; Secure; SameSite=Lax`**, giúp **loại bỏ 100% nguy cơ rò rỉ OAuth Token qua XSS** ở phía trình duyệt (theo đúng khuyến nghị mới nhất của IETF OAuth 2.0 for Browser-Based Applications).',
    },
    {
      role: 'Tech Lead',
      question: 'Trong OAuth 2.0, nếu App cần gọi API nội bộ giữa 2 Backend Microservices với nhau (không có người dùng nào ngồi trước màn hình bấm "Đồng ý"), ta dùng luồng (Grant Type) nào?',
      expectedPoints: 'Dùng **Client Credentials Grant (`grant_type=client_credentials`)**! Service A dùng cặp `client_id` + `client_secret` (hoặc chứng chỉ mTLS / Private Key JWT) xác thực trực tiếp với Authorization Server để lấy Access Token gọi Service B theo đúng `scope` máy-với-máy (M2M).',
    },
  ],
};
