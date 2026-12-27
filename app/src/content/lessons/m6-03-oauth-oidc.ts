import type { Lesson } from '../../types';

export const m6_03_oauth_oidc: Lesson = {
  slug: 'm6-03-oauth-oidc',
  module: 6,
  order: 3,
  code: '6.3',
  simulator: 'oauth-pkce',
  title: 'OAuth 2.0 & OpenID Connect',
  subtitle:
    'Hiểu trọn vẹn 4 vai trò OAuth 2.0, luồng Authorization Code Flow + PKCE chuẩn OAuth 2.1, phân biệt Ủy quyền (OAuth) vs Đăng nhập (OIDC / ID Token) và giải phẫu từng bước nút "Đăng nhập bằng Google".',
  minutes: 24,
  level: 'advanced',
  practicalGoal: {
    goal: 'Tích hợp nút "Đăng nhập bằng Google / Apple / Zalo / GitHub" và quyền truy cập API bên thứ 3 đúng chuẩn OAuth 2.1 + OIDC + PKCE, phân biệt chính xác ID Token vs Access Token và vá triệt để các lỗ hổng Login CSRF, cướp Authorization Code và Confused Deputy.',
    applications: [
      {
        situation: 'Tích hợp tính năng "Tiếp tục với Google / Apple / Zalo" (SSO) cho Web App hoặc ứng dụng Mobile',
        howYouUseIt:
          'Triển khai đúng luồng Authorization Code Flow + `PKCE (S256)` + `state` + `nonce`, đổi `code` ở Backend, xác minh chữ ký `ID Token` qua JWKS (`iss`, `aud`, `exp`, `nonce`) và định danh user bằng cặp `(provider, sub)` thay vì dùng email làm khóa chính.',
      },
      {
        situation: 'Xây dựng công cụ kết nối API bên thứ 3 (đồng bộ Google Calendar, tải file từ Google Drive, đăng bài lên Facebook Page)',
        howYouUseIt:
          'Áp dụng đúng vai trò OAuth 2.0 với nguyên tắc quyền tối thiểu (Incremental Authorization — chỉ xin đúng `scope` khi khách thực sự bấm đồng bộ) và bảo quản `Access Token` / `Refresh Token` an toàn ở phía Server.',
      },
      {
        situation: 'Thiết kế hệ thống Đăng nhập một lần (SSO) nội bộ doanh nghiệp bằng Keycloak / Auth0 / Entra ID',
        howYouUseIt:
          'Sử dụng OIDC Discovery (`/.well-known/openid-configuration`) để kết nối hàng chục ứng dụng nội bộ vào một Authorization Server tập trung, đồng thời dùng `Client Credentials Grant` cho giao tiếp máy-với-máy (M2M) giữa các Microservices.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'Mobile Developer', 'Solutions Architect'],
  },
  outcomes: [
    'Phân biệt chính xác OAuth 2.0 (Giao thức Ủy quyền — cấp `Access Token` gọi API tài nguyên) và OpenID Connect / OIDC (Lớp Xác thực danh tính xây trên OAuth 2.0 — cấp `ID Token`)',
    'Nắm vững 4 vai trò kinh điển của OAuth 2.0: Resource Owner, Client, Authorization Server và Resource Server cùng các luồng chuẩn OAuth 2.1',
    'Giải thích tường tận từng bước luồng **Authorization Code Flow + PKCE** (vì sao cần 2 bước Front-channel/Back-channel và vì sao Implicit Flow đã bị khai tử)',
    'Sử dụng đúng các tham số phòng thủ sống còn: `scope`, `state` (chống Login CSRF), `nonce` (chống Replay), `code_challenge`/`code_verifier` (PKCE) và xác minh `aud`/`sub` của `ID Token`',
  ],
  nodes: [
    { id: 'user', kind: 'browser', label: 'Người dùng (An)', sublabel: 'Resource Owner', x: 130, y: 210 },
    { id: 'app', kind: 'server', label: 'Web Shopee / App', sublabel: 'OAuth Client', x: 380, y: 125 },
    { id: 'googleAuth', kind: 'lb', label: 'Google Auth Server', sublabel: 'accounts.google.com', x: 645, y: 125 },
    { id: 'googleApi', kind: 'db', label: 'Google Resource API', sublabel: 'Drive / Calendar / Profile', x: 865, y: 225 },
    { id: 'attacker', kind: 'attacker', label: 'App độc hại', sublabel: 'Nghe trộm URL / CSRF', x: 510, y: 355 },
  ],
  edges: [
    { from: 'user', to: 'app', label: '1. Bấm Login Google' },
    { from: 'user', to: 'googleAuth', label: '2. Đăng nhập & Đồng ý Scope' },
    { from: 'app', to: 'googleAuth', label: '4. Kênh ngầm đổi Code (Back-channel)' },
    { from: 'app', to: 'googleApi', label: '5. Gọi API bằng Access Token' },
    { from: 'attacker', to: 'googleAuth', label: 'Thử đổi Code bị trộm', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Vấn đề thời sơ khai — Ứng dụng bên thứ 3 đòi MẬT KHẨU Google của bạn!',
      shortTitle: 'Bẫy đưa pass',
      phase: 'problem',
      body: 'Trước khi có OAuth 2.0, nếu một ứng dụng ghi chú muốn đồng bộ Google Calendar của anh An, nó bắt An **gõ thẳng Gmail và mật khẩu Google** vào màn hình của nó! Điều này cực kỳ nguy hiểm: ứng dụng đó có toàn quyền đọc sạch Gmail, xóa Google Drive, và An không có cách nào thu hồi quyền của riêng ứng dụng đó trừ khi đổi mật khẩu Google!',
      visibleNodes: ['user', 'app', 'googleApi'],
      highlight: ['app'],
      packets: [
        { from: 'user', to: 'app', type: 'error', label: 'Gửi thẳng Gmail + Mật khẩu Google?! (Rủi ro cực lớn!)' },
      ],
      metrics: { 'Rủi ro': 'Lộ toàn quyền tài khoản', 'Thu hồi riêng 1 app': 'Không thể!' },
    },
    {
      title: 'Bước 2: Kiến trúc 4 vai trò của OAuth 2.0 — Tách bạch "Chủ dữ liệu" và "Người xin quyền"',
      shortTitle: '4 vai trò',
      phase: 'setup',
      body: 'OAuth 2.0 giải quyết triệt để bằng cách chia rõ 4 vai trò: (1) **Resource Owner** (anh An — chủ tài khoản), (2) **Client** (Web Shopee/Canva — ứng dụng muốn xin quyền), (3) **Authorization Server** (`accounts.google.com` — nơi An đăng nhập thật và cấp giấy phép), và (4) **Resource Server** (Google Calendar/Drive API — nơi giữ dữ liệu). Nhờ đó mật khẩu Google của An **chỉ nhập đúng tại trang Google**!',
      callouts: [
        {
          kind: 'myth',
          title: 'Ngộ nhận phổ biến: "Đăng nhập bằng Google là OAuth 2.0 thuần túy!"',
          text: 'Thực chất **OAuth 2.0** chỉ lo phần **Ủy quyền** (xin quyền gọi API). Để làm chức năng **Đăng nhập (biết bạn là ai)** một cách an toàn, các hệ thống phải dùng thêm lớp **OpenID Connect (OIDC)** chạy ngay trên OAuth 2.0!',
        },
      ],
      visibleNodes: ['user', 'app', 'googleAuth', 'googleApi'],
      highlight: ['user', 'app', 'googleAuth', 'googleApi'],
      packets: [
        { from: 'user', to: 'googleAuth', type: 'syn', label: 'Chỉ tin tưởng nhập mật khẩu ở Google Auth Server' },
        { from: 'app', to: 'googleApi', type: 'event', label: 'App chỉ nhận vé giới hạn quyền (Scope)' },
      ],
      metrics: { 'Số vai trò OAuth': '4 vai trò tách biệt', 'Mật khẩu Google': 'KHÔNG BAO GIỜ chạm tới App!' },
    },
    {
      title: 'Bước 3: Bấm "Đăng nhập bằng Google" → Chuyển hướng kèm `scope`, `state` và `PKCE`',
      shortTitle: 'Redirect PKCE',
      phase: 'setup',
      body: 'Khi An bấm nút "Tiếp tục với Google", App sinh ra: (1) chuỗi **`state`** ngẫu nhiên (chống Login CSRF), (2) chuỗi **`nonce`** (chống phát lại ID Token), và (3) cặp **PKCE** gồm bí mật `code_verifier` (giữ kín) cùng bản băm `code_challenge = BASE64URL(SHA256(code_verifier))`. Sau đó App đẩy trình duyệt An sang `accounts.google.com` kèm `scope=openid profile email`.',
      visibleNodes: ['user', 'app', 'googleAuth'],
      highlight: ['app', 'googleAuth'],
      packets: [
        { from: 'user', to: 'app', type: 'request', label: 'Bấm "Tiếp tục với Google"' },
        { from: 'app', to: 'user', type: 'response', label: '302 Redirect → accounts.google.com' },
        { from: 'user', to: 'googleAuth', type: 'request', label: 'client_id + scope + state + code_challenge' },
      ],
      metrics: { 'Chống CSRF': 'state (128-bit)', 'Chống cướp Code': 'PKCE (S256)' },
    },
    {
      title: 'Bước 4: An đăng nhập tại Google & bấm "Cho phép" → Nhận `Authorization Code` dùng 1 lần',
      shortTitle: 'Consent Screen',
      phase: 'setup',
      body: 'Google xác thực anh An rồi hiện màn hình hỏi ý kiến (Consent Screen): *"Shopee muốn xem tên, ảnh đại diện và email của bạn"*. Khi An đồng ý, Google **KHÔNG gửi thẳng Token lên thanh URL** (vì URL dễ lộ qua lịch sử duyệt web, log Proxy và header `Referer`), mà chỉ redirect về `/callback` kèm một **mã tạm dùng 1 lần sống 60 giây** gọi là **`Authorization Code`**!',
      callouts: [
        {
          kind: 'changed',
          title: 'Luồng Implicit cũ (`response_type=token`) đã bị khai tử trong OAuth 2.1!',
          text: 'Trước đây một số SPA dùng Implicit Flow để nhận thẳng Access Token sau dấu `#` trên URL. Cách đó cực kỳ dễ bị rò rỉ token nên OAuth 2.1 đã loại bỏ hoàn toàn và bắt buộc dùng **Authorization Code + PKCE**.',
        },
      ],
      visibleNodes: ['user', 'app', 'googleAuth'],
      highlight: ['googleAuth', 'user'],
      packets: [
        { from: 'googleAuth', to: 'user', type: 'response', label: '302 → app.vn/callback?code=4/0A...&state=xyz' },
        { from: 'user', to: 'app', type: 'request', label: 'Chuyển code + state về Backend App' },
      ],
      metrics: { 'Trên thanh URL': 'Chỉ là Authorization Code 60s', 'Token lộ ra URL?': 'KHÔNG BAO GIỜ!' },
    },
    {
      title: 'Bước 5: Vì sao cần PKCE? Chặn đứng kẻ xấu nghe trộm `Authorization Code` trên đường về!',
      shortTitle: 'Chặn cướp Code',
      phase: 'problem',
      body: 'Trên điện thoại Android/iOS hoặc SPA (Public Client không giữ kín được `client_secret`), một ứng dụng độc hại cài chung máy có thể đăng ký trùng URL scheme `myapp://callback` để **cướp mất `Authorization Code`**! Nhưng nhờ **PKCE**, kẻ xấu dù cướp được `code` và thấy `code_challenge` ở bước 3 vẫn **KHÔNG CÓ `code_verifier` gốc** trong RAM của App thật → Google từ chối cấp Token ngay lập tức!',
      visibleNodes: ['attacker', 'googleAuth'],
      highlight: ['attacker', 'googleAuth'],
      packets: [
        { from: 'attacker', to: 'googleAuth', type: 'error', label: 'POST /token (code cướp được + thiếu code_verifier)' },
        { from: 'googleAuth', to: 'attacker', type: 'error', label: '400 invalid_grant — SHA256 không khớp!' },
      ],
      metrics: { 'PKCE Method': 'S256 (SHA-256 1 chiều)', 'Kẻ trộm Code': 'Vô hiệu hóa 100%' },
    },
    {
      title: 'Bước 6: Kênh ngầm Back-channel — Backend App đổi `code` lấy `ID Token` + `Access Token`',
      shortTitle: 'Đổi Code→Token',
      phase: 'solution',
      body: 'Backend App đầu tiên đối chiếu `state` khớp với phiên trình duyệt của An rồi xóa ngay cookie tạm. Tiếp đó, Backend tự mở kết nối HTTPS trực tiếp (Server-to-Server — trình duyệt không nhìn thấy!) tới Google Token Endpoint, gửi `code` + `client_secret` + **`code_verifier`**. Google tính `SHA256(code_verifier) === code_challenge`, khớp hoàn toàn → trả về cặp **`ID Token`** và **`Access Token`**!',
      visibleNodes: ['app', 'googleAuth'],
      highlight: ['app', 'googleAuth'],
      packets: [
        { from: 'app', to: 'googleAuth', type: 'request', label: 'POST /token (code + client_secret + code_verifier)' },
        { from: 'googleAuth', to: 'app', type: 'response', label: '200 OK: ID Token (JWT) + Access Token' },
      ],
      metrics: { 'Kênh trao đổi': 'Back-channel HTTPS trực tiếp', 'Số lần đổi 1 Code': 'Đúng 1 lần duy nhất' },
    },
    {
      title: 'Bước 7: Phân biệt sống còn — `ID Token` (OIDC) vs `Access Token` (OAuth 2.0)',
      shortTitle: 'ID vs Access',
      phase: 'solution',
      body: 'Hai loại Token Google vừa trả về phục vụ **2 mục đích hoàn toàn khác nhau** và tuyệt đối không được dùng lẫn lộn: **`ID Token`** (luôn là JWT chuẩn của lớp **OIDC**) là tờ giấy xác nhận danh tính dành cho **App đọc** (*"Người vừa đăng nhập chính là An, `sub: 109283...`"*). Còn **`Access Token`** (của **OAuth 2.0**) là chiếc chìa khóa ủy quyền để App mang đi **gọi Google API** (Drive/Calendar)!',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc ghi nhớ 1 giây: ID Token = Cho App đọc; Access Token = Cho API Resource kiểm tra!',
          text: 'App KHÔNG được tự ý parse `Access Token` của Google (nó thậm chí không cần là JWT mà có thể là chuỗi ngẫu nhiên opaque!), và ngược lại KHÔNG bao giờ gửi `ID Token` đi gọi Google Drive API!',
        },
      ],
      visibleNodes: ['app', 'googleAuth', 'googleApi'],
      highlight: ['app', 'googleApi'],
      packets: [
        { from: 'googleAuth', to: 'app', type: 'event', label: 'ID Token → App đọc danh tính (OIDC)' },
        { from: 'app', to: 'googleApi', type: 'request', label: 'Access Token → Gọi Calendar API (OAuth)' },
      ],
      metrics: { 'OIDC (Đăng nhập)': 'ID Token (JWT)', 'OAuth 2.0 (Ủy quyền)': 'Access Token' },
    },
    {
      title: 'Bước 8: App xác minh `ID Token` → Tạo phiên nội bộ riêng bằng `(iss, sub)`',
      shortTitle: 'Xác minh SSO',
      phase: 'solution',
      body: 'App dùng Public Key công khai của Google (`jwks_uri`) để xác minh đủ 5 yếu tố của **`ID Token`**: (1) chữ ký `RS256`, (2) `iss === "https://accounts.google.com"`, (3) **`aud === MY_CLIENT_ID`** (chống Confused Deputy Attack!), (4) chưa hết `exp`, và (5) khớp `nonce`. Cuối cùng App tra bảng `user_identities` theo **`sub`** (KHÔNG dùng email làm khóa chính!) để tạo Session Cookie riêng cho An.',
      callouts: [
        {
          kind: 'good',
          title: 'Tại sao phải dùng `sub` thay vì `email` làm khóa định danh người dùng?',
          text: 'Địa chỉ email có thể bị người dùng đổi sau này (làm mất tài khoản) hoặc ở một số nhà cung cấp có thể chưa xác minh (`email_verified: false`). Còn cặp `(iss, sub)` là mã số duy nhất vĩnh viễn không bao giờ thay đổi!',
        },
      ],
      visibleNodes: ['user', 'app', 'googleAuth', 'googleApi'],
      highlight: ['app', 'user'],
      packets: [
        { from: 'app', to: 'user', type: 'response', label: 'Set-Cookie: sid_shopee (Đăng nhập thành công!)' },
        { from: 'app', to: 'googleApi', type: 'request', label: 'GET /calendar + Bearer <Access_Token>' },
        { from: 'googleApi', to: 'app', type: 'response', label: '200 OK (Chỉ trả đúng quyền Calendar!)' },
      ],
      metrics: { 'Khóa định danh OIDC': '(iss, sub)', 'Phiên nội bộ': 'App tự quản lý độc lập' },
    },
    {
      title: 'Bước 9: Tóm tắt — OAuth 2.0 = Chìa khóa Ủy quyền, OIDC = Căn cước Xác thực',
      shortTitle: 'Tóm tắt 6.3',
      phase: 'recap',
      body: 'Theo chuẩn hiện đại **OAuth 2.1**, **Authorization Code Flow + PKCE** là luồng bắt buộc cho mọi ứng dụng có người dùng (Web Backend, SPA/BFF, Mobile App). Còn khi 2 máy chủ Backend gọi API nội bộ với nhau không có người dùng trước màn hình, ta dùng **Client Credentials Grant**. Hãy thử tự tay chạy từng bước trong bộ mô phỏng **OAuth + PKCE ở Tab ④**!',
      visibleNodes: ['user', 'app', 'googleAuth', 'googleApi'],
      highlight: ['user', 'app', 'googleAuth', 'googleApi'],
      packets: [
        { from: 'user', to: 'googleAuth', type: 'syn', label: 'OIDC + OAuth 2.1 + PKCE' },
        { from: 'app', to: 'googleApi', type: 'event', label: 'Ủy quyền theo Scope tối thiểu' },
      ],
      metrics: { 'Chuẩn có người dùng': 'Auth Code + PKCE', 'Chuẩn máy-với-máy': 'Client Credentials' },
    },
  ],
  theory: {
    intro:
      'Mỗi khi bạn bấm nút *"Tiếp tục với Google / Apple / Facebook / Zalo / GitHub"*, phía sau hậu trường đang vận hành bộ đôi tiêu chuẩn quan trọng nhất của danh tính số hiện đại: **OAuth 2.0** (RFC 6749 — đang được hợp nhất thành **OAuth 2.1**) và **OpenID Connect (OIDC)**.',
    beginnerAnalogy: {
      headline:
        'OAuth 2.0 giống "Chìa khóa Valet gửi xe khách sạn", còn OIDC giống "Tờ giấy xác nhận nhân thân có đóng dấu đỏ của Công an"!',
      story:
        '- **OAuth 2.0 (Ủy quyền — Chìa khóa Valet):** Khi bạn lái xe hơi sang trọng tới khách sạn 5 sao, bạn KHÔNG đưa chiếc chìa khóa chính (mở được cốp tiền, hộc giấy tờ và chạy đi khắp thành phố) cho nhân viên bãi xe. Thay vào đó, bạn đưa chiếc **Chìa khóa Valet (`Access Token`)** chỉ có đúng quyền (`Scope`) lái xe từ sảnh xuống hầm gửi xe trong 1 giờ và tuyệt đối không mở được cốp xe!\n- **OIDC (Xác thực đăng nhập — Giấy xác nhận nhân thân):** Chiếc chìa khóa Valet chỉ cho phép lái xe chứ KHÔNG hề in tên hay mặt bạn lên đó! Nếu lễ tân khách sạn cần biết chính xác bạn là ai để nhận phòng (Đăng nhập SSO), bạn cần xuất trình thêm một tờ giấy xác nhận có ảnh, mã định danh duy nhất và con dấu nổi của cơ quan uy tín — đó chính là **`ID Token` của OpenID Connect (OIDC)**!\n- **PKCE (Mã bí mật niêm phong):** Giống việc khi gửi đồ ở quầy giữ hành lý, bạn nghĩ ra một mật khẩu bí mật (`code_verifier`), băm thành mã niêm phong dán lên phiếu gửi (`code_challenge`). Khi quay lại lấy đồ bằng số phiếu (`Authorization Code`), dù kẻ trộm có giật được tờ phiếu gửi trên tay bạn, chúng vẫn không biết mật khẩu gốc để mở niêm phong!',
      mapping: [
        {
          realLife: 'Chủ nhân chiếc xe hơi (bạn)',
          techConcept: 'Resource Owner',
          meaning: 'Người sở hữu tài khoản Google/Zalo và có quyền bấm nút "Cho phép" (Consent).',
        },
        {
          realLife: 'Khách sạn / Ứng dụng bên thứ 3 (Shopee, Canva, Grab)',
          techConcept: 'OAuth Client',
          meaning: 'Ứng dụng muốn xin quyền truy cập API hoặc xác minh danh tính của bạn.',
        },
        {
          realLife: 'Cơ quan kiểm tra CCCD, hỏi sự đồng ý & cấp khóa Valet',
          techConcept: 'Authorization Server (`accounts.google.com`)',
          meaning: 'Nơi duy nhất bạn nhập mật khẩu gốc, duyệt `scope` và phát hành `code` / `Token`.',
        },
        {
          realLife: 'Chiếc xe / Kho dữ liệu Google Drive, Calendar',
          techConcept: 'Resource Server',
          meaning: 'Máy chủ API chứa dữ liệu thật, chỉ mở cửa khi có `Access Token` đúng `scope`.',
        },
        {
          realLife: 'Mật khẩu bí mật mở niêm phong phiếu gửi đồ',
          techConcept: 'PKCE (`code_verifier` & `code_challenge`)',
          meaning: 'Ngăn kẻ trộm nghe lén `Authorization Code` trên đường redirect đổi lấy Token.',
        },
      ],
    },
    sections: [
      {
        heading: '1. So sánh rạch ròi: OAuth 2.0 (Ủy quyền) vs OpenID Connect / OIDC (Xác thực)',
        paragraphs: [
          'Một trong những nhầm lẫn phổ biến nhất trong ngành là gọi tính năng "Đăng nhập bằng Google" là "OAuth 2.0". Thực chất, bản thân OAuth 2.0 gốc là khung **Ủy quyền (Authorization)** — không hề định nghĩa chuẩn nào cho thông tin danh tính người dùng. Chính vì trước đây các nhà phát triển cố "chế" OAuth 2.0 để làm đăng nhập gây ra hàng loạt lỗ hổng nghiêm trọng nên tiêu chuẩn **OpenID Connect (OIDC)** ra đời như một lớp xác thực mỏng, chuẩn hóa chạy ngay trên nền OAuth 2.0:',
        ],
        table: {
          headers: ['Tiêu chí so sánh', 'OAuth 2.0 (RFC 6749 / OAuth 2.1)', 'OpenID Connect — OIDC'],
          rows: [
            [
              'Mục đích cốt lõi',
              '**Ủy quyền (Authorization):** Cho phép App A thay mặt bạn gọi API tại Dịch vụ B',
              '**Xác thực (Authentication):** Cho phép App A biết chắc chắn bạn là ai (Đăng nhập SSO)',
            ],
            [
              'Token trung tâm',
              '**`Access Token`** (dành cho Resource Server kiểm tra quyền; có thể là JWT hoặc chuỗi opaque)',
              '**`ID Token`** (luôn là JWT ký số chuẩn hóa dành riêng cho Client App đọc danh tính)',
            ],
            [
              'Scope đặc trưng',
              'Tùy dịch vụ API (ví dụ `calendar.readonly`, `drive.file`, `repo`)',
              'Bắt buộc chứa **`openid`** (thường kèm `profile`, `email`)',
            ],
            [
              'Endpoint chuẩn bổ sung',
              '`/authorize`, `/token`',
              'Thêm `/.well-known/openid-configuration` (Discovery) và `/userinfo`',
            ],
            [
              'Câu hỏi trả lời',
              '"Ứng dụng này có được phép đọc Google Calendar của anh An không?"',
              '"Người vừa bấm đăng nhập trước màn hình này chính xác là ai?"',
            ],
          ],
        },
      },
      {
        heading: '2. Cơ chế toán học của PKCE (RFC 7636) — Vì sao OAuth 2.1 bắt buộc cho MỌI Client?',
        paragraphs: [
          'Trong OAuth 2.0, Client được chia làm 2 loại: **Confidential Client** (ứng dụng có Backend server giữ kín được `client_secret`) và **Public Client** (ứng dụng di động iOS/Android hoặc SPA chạy trên trình duyệt — **không thể giữ bí mật** `client_secret` vì ai cũng dịch ngược APK/bundle JS ra xem được!). Nếu không có PKCE, bất kỳ mã độc nào trên máy nghe trộm được URL callback `?code=ABC123` đều đổi thẳng lấy Access Token được.',
          '**PKCE (Proof Key for Code Exchange)** ràng buộc chặt chẽ bước Redirect đầu tiên với bước đổi Token sau cùng bằng hàm băm 1 chiều SHA-256 — thậm chí OAuth 2.1 hiện khuyến nghị bật PKCE cho **cả Confidential Client lẫn Public Client** để phòng ngừa tấn công tiêm chích mã (Authorization Code Injection):',
        ],
        code: {
          language: 'text',
          caption: 'Luồng mật mã PKCE (S256) chống cướp Authorization Code chuẩn RFC 7636',
          content: `1) Trước khi Redirect, Client sinh chuỗi bí mật ngẫu nhiên 32-64 byte (giữ kín trong RAM/Session):
   code_verifier  = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"

2) Client tính bản băm 1 chiều và gửi công khai sang Authorization Server ở bước Redirect:
   code_challenge = BASE64URL(SHA256(code_verifier))
   GET /authorize?response_type=code&client_id=shop_web&scope=openid+email
       &state=st_9a8b7c&nonce=nc_4d5e6f
       &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
       &code_challenge_method=S256

3) Kẻ xấu trên máy nghe trộm được cả code_challenge lẫn Authorization Code (?code=4/0A...):
   NHƯNG không thể tính ngược hàm SHA-256 để tìm ra code_verifier gốc!

4) Bước đổi Token (Back-channel), Client gửi (code + code_verifier):
   POST /token  (code=4/0A... & code_verifier=dBjftJeZ4CVP...)
   → Authorization Server tự tính SHA256(code_verifier):
     - Khớp code_challenge đã lưu ở bước 2 → Cấp ID Token + Access Token!
     - Không khớp → Trả 400 invalid_grant và hủy ngay Authorization Code đó!`,
        },
      },
      {
        heading: '3. Toàn cảnh các luồng (Grant Types) trong OAuth 2.1 — Cái nào dùng, cái nào đã chết?',
        paragraphs: [
          'Nhiều tài liệu cũ trên mạng vẫn dạy tới 4–5 luồng OAuth 2.0 từ năm 2012, trong đó có 2 luồng hiện đã bị **khai tử hoàn toàn** vì mất an toàn. Dưới đây là bản đồ chuẩn OAuth 2.1 bạn cần nắm chắc:',
        ],
        table: {
          headers: ['Luồng (Grant Type)', 'Trạng thái OAuth 2.1', 'Khi nào sử dụng?'],
          rows: [
            [
              '**Authorization Code + PKCE**',
              '**Khuyên dùng #1 (Bắt buộc)**',
              'Mọi ứng dụng có người dùng thật: Web Backend, SPA (khuyên dùng kèm BFF), Mobile App (iOS/Android), Desktop App.',
            ],
            [
              '**Client Credentials** (`client_credentials`)',
              '**Chuẩn sản xuất (M2M)**',
              'Giao tiếp máy-với-máy giữa 2 Backend Microservices hoặc Cron Job gọi API nội bộ (không có người dùng ngồi bấm Consent).',
            ],
            [
              '**Device Authorization Grant** (RFC 8628)',
              '**Chuẩn cho thiết bị không bàn phím**',
              'Smart TV (Netflix, YouTube TV), máy chơi game, công cụ CLI: hiện mã QR / code 6 ký tự để người dùng nhập trên điện thoại.',
            ],
            [
              'Implicit Flow (`response_type=token`)',
              '**ĐÃ KHAI TỬ (Cấm dùng!)**',
              'Lộ thẳng Access Token trên thanh URL/Referer/Lịch sử trình duyệt, không hỗ trợ Refresh Token an toàn.',
            ],
            [
              'Resource Owner Password Credentials (ROPC)',
              '**ĐÃ KHAI TỬ (Cấm dùng!)**',
              'Bắt người dùng gõ thẳng mật khẩu vào ứng dụng bên thứ 3 — đi ngược lại hoàn toàn triết lý ra đời của OAuth!',
            ],
          ],
        },
      },
      {
        heading: '4. Danh sách kiểm tra 5 lớp xác minh bắt buộc cho `ID Token` và kiến trúc BFF cho SPA',
        paragraphs: [
          'Nhận được `ID Token` từ Google hay Apple không có nghĩa là bạn chỉ việc giải mã Base64URL rồi tin ngay! Theo chuẩn OIDC Core 1.0, Backend nhận `ID Token` bắt buộc phải kiểm tra tuần tự 5 điều kiện sau trước khi tạo phiên đăng nhập:',
        ],
        bullets: [
          '**1) Xác minh chữ ký số qua JWKS:** Tải bộ Public Key từ `jwks_uri` trong Discovery document (`/.well-known/openid-configuration`), khóa cứng thuật toán `RS256` (hoặc thuật toán nhà cung cấp công bố) và kiểm tra chữ ký theo đúng `kid`.',
          '**2) Kiểm tra `iss` (Issuer) và `aud` (Audience):** Đảm bảo `iss` khớp chính xác nhà cung cấp (ví dụ `https://accounts.google.com`) và `aud` chứa đúng `client_id` của ứng dụng bạn (nếu bỏ qua `aud`, hacker lấy token từ một ứng dụng khác do cùng Google cấp gửi sang sẽ chiếm tài khoản ngay — lỗi Confused Deputy!).',
          '**3) Kiểm tra `exp` và `nonce`:** Đảm bảo `ID Token` chưa hết hạn và trường `nonce` bên trong Payload khớp 100% với chuỗi `nonce` ngẫu nhiên đã lưu ở phiên trình duyệt trước khi redirect (chống phát lại Replay Attack).',
          '**4) Mô hình BFF (Backend-for-Frontend) cho SPA hiện đại:** Theo khuyến nghị mới nhất của IETF (*OAuth 2.0 for Browser-Based Applications*), thay vì để ứng dụng React/Vue thuần tự giữ OAuth Access/Refresh Token trên trình duyệt (dễ bị XSS đánh cắp), hãy dựng một lớp Backend mỏng (BFF) cùng origin để đổi `code`, giữ kín toàn bộ OAuth token ở phía Server và chỉ phát cho trình duyệt 1 **Session Cookie `HttpOnly; Secure; SameSite=Lax`**!',
        ],
      },
      {
        heading: '5. Hướng dẫn từng bước: Thiết kế tích hợp SSO thực chiến (Google / Apple / VNeID / Enterprise IdP)',
        paragraphs: [
          'Triển khai xong luồng PKCE chỉ mới là nửa chặng đường. Khi đưa tính năng "Đăng nhập bằng Google / Apple / VNeID / Enterprise IdP" ra môi trường Production, 90% lỗi nghiêm trọng rơi vào khâu ánh xạ danh tính và các kịch bản biên. Hãy thiết kế chặt chẽ theo 4 bước chuẩn sau:',
          '**Bước 1 (Định danh bằng cặp bất biến `(provider, sub)` — CẤM dùng `email`):** Luôn tách riêng bảng `users` (hồ sơ nội bộ) và `user_identities` với khóa duy nhất `UNIQUE(provider, provider_sub)`. Dù khách đổi địa chỉ email chính trên Google hay đổi tên miền công ty trên Enterprise IdP, mã `sub` vẫn giữ nguyên giúp không bao giờ bị mất lịch sử tài khoản.',
          '**Bước 2 (Liên kết tài khoản an toàn — Chống Pre-Account Takeover):** Nếu `(provider, sub)` chưa có nhưng `email` trùng với một tài khoản mật khẩu đã đăng ký trước đó, **KHÔNG tự động gộp ngay** trừ khi đã xác minh quyền sở hữu! Hãy yêu cầu khách nhập mật khẩu hiện tại hoặc mã OTP email một lần rồi mới ghi dòng liên kết vào `user_identities`.',
          '**Bước 3 (Xử lý mượt Apple `Hide My Email` & dữ liệu hồ sơ thiếu):** Apple chỉ gửi trường `name` đúng 1 lần đầu tiên và có thể trả email ẩn dạng `xyz@privaterelay.appleid.com`; tương tự VNeID hay Enterprise IdP có thể thiếu SĐT hoặc ảnh đại diện. Đừng đặt `NOT NULL` cứng nhắc cho các cột hồ sơ phụ — hãy lưu ngay bản ghi user tối giản rồi điều hướng sang màn hình "Hoàn tất hồ sơ" nhẹ nhàng.',
          '**Bước 4 (Xử lý gọn khi khách bấm Hủy — `error=access_denied`):** Trên màn hình Consent của Google/Apple/VNeID, khách có thể bấm "Hủy" khiến IdP redirect về `/callback?error=access_denied&state=...`. Backend phải kiểm tra nhánh `error` trước khi đọc `code`, xóa Cookie `state` tạm và chuyển hướng êm đẹp về `/login` kèm thông báo thân thiện thay vì văng lỗi `500 Internal Server Error`!',
        ],
        table: {
          headers: ['Kịch bản biên thực tế (SSO Edge Case)', 'Lỗi thường gặp khi thiết kế ẩu', 'Cách xử lý chuẩn Production'],
          rows: [
            [
              '**1. Người dùng mới bấm SSO lần đầu**',
              'Dùng `email` làm khóa chính, bỏ quên trường `provider_sub`.',
              'Tạo dòng mới trong `users` + `user_identities(provider, provider_sub)` trong cùng 1 DB Transaction rồi cấp Session nội bộ.',
            ],
            [
              '**2. Trùng email với tài khoản mật khẩu cũ**',
              'Tự động gộp thẳng theo email → lỗ hổng **Pre-Account Takeover** (hacker tạo sẵn tài khoản mật khẩu chưa xác minh rồi đợi nạn nhân bấm SSO).',
              'Lưu phiên chờ liên kết tạm (5 phút), yêu cầu xác minh bằng **mật khẩu hiện tại hoặc OTP email** trước khi gắn thêm `(provider, sub)`.',
            ],
            [
              '**3. Khách đổi email trên Google / IdP công ty**',
              'Tra theo `email` không thấy → tự tạo tài khoản trắng mới, khách mất sạch đơn hàng và số dư!',
              'Tra cứu bằng **`(provider, provider_sub)`** nên vẫn vào đúng `user_id` cũ; cập nhật lại email liên hệ nếu cần.',
            ],
            [
              '**4. Apple `Hide My Email` hoặc thiếu SĐT/Tên (VNeID)**',
              'DB báo lỗi `NOT NULL constraint` cho cột `phone`/`full_name`, hoặc ghi đè `full_name = null` ở lần login thứ 2 của Apple.',
              'Chấp nhận email relay `@privaterelay.appleid.com`, chỉ cập nhật `name` khi IdP trả về giá trị khác rỗng, và mở bước **Complete Profile** bổ sung SĐT/tên sau.',
            ],
            [
              '**5. Khách bấm "Hủy" / Thu hồi quyền (`error=access_denied`)**',
              'Code `/callback` đọc thẳng `req.query.code` bị `undefined` → ném lỗi `500` trắng màn hình.',
              'Kiểm tra `if (req.query.error)` đầu tiên, dọn sạch Cookie `state`/`nonce`, ghi log mức `INFO` và redirect về `/login?notice=sso_cancelled`.',
            ],
          ],
        },
        code: {
          language: 'sql',
          caption: 'Thiết kế 2 bảng chuẩn Production (users + user_identities) hỗ trợ đa IdP & Account Linking an toàn',
          content: `-- 1) Bảng hồ sơ người dùng nội bộ (cho phép thiếu phone/name lúc mới SSO xong)
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  primary_email   TEXT,                       -- Có thể là Apple Private Relay hoặc NULL (VNeID)
  email_verified  BOOLEAN NOT NULL DEFAULT false,
  full_name       TEXT,                       -- Không ép NOT NULL ở bước SSO đầu tiên
  phone_number    TEXT,                       -- Bổ sung ở bước Complete Profile nếu nghiệp vụ cần
  password_hash   TEXT,                       -- NULL nếu user chỉ đăng nhập bằng SSO
  profile_status  TEXT NOT NULL DEFAULT 'PENDING_ONBOARDING', -- ACTIVE | PENDING_ONBOARDING
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2) Bảng danh tính liên kết 1-N (1 user có thể gắn đồng thời Google + Apple + VNeID + Enterprise IdP)
CREATE TABLE user_identities (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider        TEXT NOT NULL,              -- 'google' | 'apple' | 'vneid' | 'azure_ad'
  provider_sub    TEXT NOT NULL,              -- Mã định danh bất biến (sub) từ ID Token
  provider_email  TEXT,                       -- Lưu tham khảo, KHÔNG làm khóa định danh!
  linked_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_provider_sub UNIQUE (provider, provider_sub)
);

-- Luồng tra cứu chuẩn ở /auth/:provider/callback:
--   B1: Kiểm tra req.query.error === 'access_denied' -> Dọn state & redirect về /login
--   B2: Verify ID Token (JWKS, iss, aud, exp, nonce) -> Lấy (provider, sub, email, email_verified)
--   B3: SELECT user_id FROM user_identities WHERE provider = $1 AND provider_sub = $2
--       -> Có: Đăng nhập ngay vào user_id đó (an toàn 100% kể cả khi khách đổi email!)
--       -> Chưa có nhưng trùng users.primary_email: Yêu cầu Verify Password/OTP -> Mới INSERT link!`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Lỗ hổng Login CSRF (Account Linking Attack) do quên kiểm tra `state`',
        scenario:
          'Ứng dụng không tạo hoặc không đối chiếu tham số `state` gắn với phiên trình duyệt của người dùng tại endpoint `/auth/google/callback`.',
        impact:
          'Kẻ tấn công thực hiện bước 1 bằng tài khoản Google của CHÍNH CHÚNG, giữ lại đường link `/auth/google/callback?code=CODE_CUA_HACKER` (không bấm truy cập) rồi gửi link đó lừa nạn nhân bấm vào. Nạn nhân bị đăng nhập ngầm vào tài khoản của kẻ tấn công — mọi thẻ thanh toán, địa chỉ nhà hay lịch sử tìm kiếm nạn nhân nhập sau đó đều rơi vào tài khoản của hacker!',
        mitigation:
          'Sinh chuỗi `state` ngẫu nhiên ≥ 128 bit lưu vào Cookie `HttpOnly; Secure; SameSite=Lax` trước khi chuyển hướng; ở `/callback` bắt buộc kiểm tra khớp chính xác `state` (so sánh thời gian hằng số) và xóa ngay Cookie tạm sau 1 lần dùng.',
      },
      {
        title: 'Dùng `email` làm khóa chính liên kết tài khoản thay vì `(iss, sub)` (Account Takeover!)',
        scenario:
          'Backend nhận `ID Token` từ một nhà cung cấp OIDC, thấy `email: "an@company.vn"` trùng với một tài khoản đã tồn tại trong bảng `users` rồi tự động cho đăng nhập thẳng mà không kiểm tra `email_verified === true` hoặc không lưu mã `sub`.',
        impact:
          'Nếu nhà cung cấp OIDC cho phép tạo tài khoản với email chưa xác minh, kẻ tấn công chỉ cần đăng ký `an@company.vn` rồi bấm "Đăng nhập bằng OIDC" là chiếm trọn tài khoản nạn nhân! Ngoài ra, khi khách thật đổi email chính trên tài khoản Google, họ sẽ bị tạo nhầm tài khoản trắng và mất sạch lịch sử đơn hàng!',
        mitigation:
          'Tách riêng bảng `user_identities(provider, provider_sub, user_id)` với ràng buộc `UNIQUE(provider, provider_sub)`. Chỉ cho phép gợi ý tự động gộp theo email khi nhà cung cấp uy tín trả rõ **`email_verified: true`** (hoặc yêu cầu người dùng xác nhận bằng mật khẩu hiện có).',
      },
      {
        title: 'Open Redirect qua tham số `redirect_uri` cấu hình lỏng lẻo (Wildcard Match)',
        scenario:
          'Đội phát triển cấu hình danh sách `redirect_uri` được phép trên Authorization Server quá rộng bằng ký tự đại diện như `https://*.shop.vn/*` hoặc chỉ kiểm tra `startsWith("https://shop.vn")`.',
        impact:
          'Kẻ tấn công tìm một trang chuyển hướng mở (Open Redirect) trên subdomain cũ hoặc đăng ký tên miền `https://shop.vn.evil.com`, dẫn dụ người dùng đăng nhập để Google gửi thẳng `Authorization Code` sang máy chủ hacker!',
        mitigation:
          'Theo chuẩn OAuth 2.1, Authorization Server bắt buộc so khớp **chính xác tuyệt đối từng ký tự (Exact String Match)** cho `redirect_uri` (tuyệt đối không dùng wildcard `*` hay regex lỏng lẻo) và chỉ chấp nhận HTTPS (trừ `http://127.0.0.1` khi lập trình local).',
      },
      {
        title: 'Lỗ hổng Confused Deputy khi Backend tin tưởng `Access Token` gửi trực tiếp từ Mobile App',
        scenario:
          'Ứng dụng Mobile tự đăng nhập Google rồi gửi thẳng `Access Token` của Google lên Backend công ty. Backend chỉ gọi `/userinfo` của Google để lấy email rồi cho đăng nhập luôn mà không kiểm tra token đó được cấp cho `client_id` nào.',
        impact:
          'Kẻ tấn công tạo một app trò chơi miễn phí có nút "Đăng nhập bằng Google" (`client_id = EVIL_GAME`). Khi nạn nhân đăng nhập vào game đó, kẻ tấn công lấy `Access Token` của nạn nhân gửi thẳng sang Backend công ty bạn và chiếm quyền tài khoản nạn nhân hợp lệ 100%!',
        mitigation:
          'Luôn dùng luồng Authorization Code + PKCE (hoặc gửi `ID Token` lên Backend và **bắt buộc xác minh `aud === MY_APP_CLIENT_ID`**) — tuyệt đối không tin bất kỳ token nào chưa xác minh đúng đối tượng đích (`aud`).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách xử lý nút "Đăng nhập bằng Google" ở phía Backend',
        junior: 'Nhận `ID Token` từ Frontend rồi chỉ gọi `jwt.decode()` lấy `email` tin dùng luôn mà không kiểm tra chữ ký hay trường `aud`.',
        senior:
          'Triển khai **Authorization Code Flow + PKCE + `state` + `nonce`**, đổi `code` ở Back-channel, xác minh đủ 5 lớp của `ID Token` (chữ ký JWKS, `iss`, `aud === CLIENT_ID`, `exp`, `nonce`) rồi liên kết tài khoản theo `(provider, sub)`.',
      },
      {
        topic: 'Thiết kế danh sách quyền (`scope`) khi tích hợp bên thứ 3',
        junior: 'Xin một loạt quyền lớn ngay lúc đăng ký (đọc Gmail, đọc Google Drive, đọc danh bạ) cho "tiện sau này có khi cần dùng" khiến khách hàng sợ hãi bỏ cuộc.',
        senior:
          'Áp dụng **Quyền tối thiểu (Least Privilege)** và **Incremental Authorization**: bước đăng nhập chỉ xin đúng `openid profile email`; chỉ khi nào người dùng bấm vào tính năng "Đồng bộ Lịch" mới mở màn hình xin thêm `calendar.readonly`.',
      },
      {
        topic: 'Triển khai OAuth 2.0 / OIDC trên ứng dụng SPA (React / Vue)',
        junior: 'Dùng Implicit Flow cũ hoặc lưu trực tiếp Access Token + Refresh Token của OAuth vào `localStorage` trên trình duyệt.',
        senior:
          'Ưu tiên mô hình **BFF (Backend-for-Frontend)** giữ kín toàn bộ OAuth Token ở phía Server và chỉ cấp Cookie `HttpOnly` cho trình duyệt; nếu bắt buộc gọi thuần từ SPA thì dùng **Authorization Code + PKCE** kèm Refresh Token Rotation và lưu Access Token trong RAM.',
      },
      {
        topic: 'Quản lý bảng dữ liệu tài khoản người dùng khi hỗ trợ nhiều nhà cung cấp SSO',
        junior: 'Thêm các cột `google_id`, `facebook_id`, `apple_id` rải rác thẳng vào bảng `users` và dùng `email` làm khóa tra cứu chính.',
        senior:
          'Tách bảng quan hệ 1-N `user_identities(id, user_id, provider, provider_sub, email, UNIQUE(provider, provider_sub))` giúp người dùng thoải mái gắn/gỡ Google, Apple, Zalo, GitHub và mật khẩu vào cùng 1 tài khoản duy nhất.',
      },
    ],
    myths: [
      {
        myth: 'OAuth 2.0 là giao thức dùng để đăng nhập (Authentication).',
        truth:
          'OAuth 2.0 thuần túy chỉ là khung **Ủy quyền (Authorization)** giúp ứng dụng gọi API thay mặt người dùng! Chính lớp **OpenID Connect (OIDC)** xây trên OAuth 2.0 (với scope `openid` và `ID Token`) mới là tiêu chuẩn đăng nhập (Authentication).',
      },
      {
        myth: 'Nếu đã có `client_secret` ở phía Backend (Confidential Client) thì không cần bật PKCE nữa.',
        truth:
          'Sai! Theo đặc tả **OAuth 2.1**, PKCE được khuyến nghị bật cho **cả Confidential Client có `client_secret`** vì PKCE còn chặn được tấn công tiêm chích `Authorization Code` (Authorization Code Injection) mà một mình `client_secret` không chặn được!',
      },
      {
        myth: 'Ứng dụng Client nên giải mã `Access Token` của Google/Auth0 để đọc vai trò và thông tin cá nhân người dùng.',
        truth:
          'Theo đặc tả OAuth 2.0, **`Access Token` là hộp đen (opaque) đối với Client** — chỉ Resource Server (API đích) mới là nơi đọc và kiểm tra Access Token! Google thậm chí phát hành Access Token dạng chuỗi ngẫu nhiên không phải JWT. Để đọc thông tin danh tính người dùng, Client phải đọc **`ID Token`** (hoặc gọi `/userinfo`).',
      },
      {
        myth: 'Dùng "Đăng nhập bằng Google" nghĩa là phiên đăng nhập trên ứng dụng của tôi phụ thuộc hoàn toàn vào việc khách có đang mở Gmail hay không.',
        truth:
          'Không! Sau khi xác minh `ID Token` thành công ở bước Callback, ứng dụng của bạn tạo ra **Session/Token nội bộ riêng của chính bạn**. Khi khách đăng xuất khỏi Gmail ở tab khác, phiên trên trang của bạn vẫn hoạt động bình thường trừ khi bạn chủ động tích hợp OIDC Back-Channel Logout.',
      },
    ],
    references: [
      { label: 'RFC 6749 — The OAuth 2.0 Authorization Framework', url: 'https://datatracker.ietf.org/doc/html/rfc6749' },
      { label: 'RFC 7636 — Proof Key for Code Exchange (PKCE)', url: 'https://datatracker.ietf.org/doc/html/rfc7636' },
      { label: 'IETF Draft — The OAuth 2.1 Authorization Framework', url: 'https://oauth.net/2.1/' },
      { label: 'OpenID Connect Core 1.0 Specification', url: 'https://openid.net/specs/openid-connect-core-1_0.html' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Grab / Canva với nút "Tiếp tục với Google / Apple / Zalo"',
      tag: 'OIDC + PKCE Production',
      title: 'Điều gì thực sự diễn ra trong 2,5 giây kể từ lúc bạn bấm "Tiếp tục với Google"?',
      story:
        'Khi bạn bấm nút "Tiếp tục với Google" trên Canva hay Shopee Web, Backend lập tức sinh `state`, `nonce` và cặp khóa `PKCE (S256)` lưu vào Cookie tạm `HttpOnly` rồi chuyển hướng trình duyệt sang `accounts.google.com` với đúng 3 scope tối thiểu `openid email profile`. Sau khi bạn chọn tài khoản Gmail, Google chỉ trả `code` tạm về `/auth/google/callback`. Backend của Canva âm thầm gọi tới `oauth2.googleapis.com/token` qua kênh HTTPS trực tiếp kèm `code_verifier`, xác minh chữ ký RSA và `aud` của `ID Token`, tra cặp `("google", sub)` rồi cấp Session riêng cho bạn — **Canva không bao giờ biết hay chạm vào mật khẩu Gmail của bạn**!',
      takeaway:
        'OIDC vừa giúp giảm gánh nặng lưu trữ mật khẩu cho nhà phát triển, vừa giúp người dùng đăng ký nhanh chỉ với 1 chạm (tăng tỷ lệ chuyển đổi lên 30–50%).',
    },
    {
      app: 'Sign in with Apple (Apple ID OIDC) trên iOS & Web',
      tag: 'Private Email Relay & Bẫy dùng Email làm khóa chính',
      title: 'Bài học nhớ đời khi Apple cho phép người dùng ẩn địa chỉ email thật!',
      story:
        'Khi Apple ra mắt tính năng "Hide My Email" trong **Sign in with Apple** (chuẩn OIDC), rất nhiều ứng dụng Việt Nam bị lỗi hàng loạt: Apple chỉ gửi trường `email` và `name` **đúng một lần duy nhất ở lần đăng nhập đầu tiên**, đồng thời có thể cấp một địa chỉ chuyển tiếp ngẫu nhiên kiểu `x8k9p2@privaterelay.appleid.com`! Những hệ thống nào viết ẩu lấy `email` làm khóa tra cứu hoặc kỳ vọng lần đăng nhập thứ 2 vẫn có `name` đều bị sập luồng đăng nhập — trong khi các hệ thống tuân thủ chuẩn OIDC lưu cố định **`sub`** trong bảng `user_identities` vận hành trơn tru 100%.',
      takeaway:
        'Luôn tuân thủ chuẩn OIDC: định danh người dùng bằng cặp bất biến `(provider, sub)` và chỉ coi `email` là thông tin hồ sơ có thể thay đổi hoặc bị ẩn.',
    },
    {
      app: 'Keycloak / Auth0 / Okta trong hệ thống Doanh nghiệp (Enterprise SSO)',
      tag: 'OIDC Discovery & BFF Pattern',
      title: 'Một lần đăng nhập duy nhất mở khóa 30 ứng dụng nội bộ ngân hàng & tập đoàn',
      story:
        'Tại các tập đoàn công nghệ và ngân hàng lớn có hàng chục hệ thống nội bộ (CRM, ERP, Jira, Grafana, cổng HR, hệ thống phê duyệt), thay vì bắt nhân viên tạo 30 mật khẩu khác nhau (và khi nhân viên nghỉ việc IT phải đi khóa tay 30 nơi!), bộ phận hạ tầng dựng một cụm Authorization Server tập trung (như Keycloak hoặc Okta). Mọi ứng dụng con chỉ cần trỏ tới URL `/.well-known/openid-configuration` để tự động nhận cấu hình OIDC + JWKS. Khi nhân viên nghỉ việc, IT chỉ cần khóa đúng 1 tài khoản trung tâm là toàn bộ 30 ứng dụng lập tức bị cắt quyền truy cập!',
      takeaway:
        'OAuth 2.0 + OIDC là xương sống của kiến trúc Enterprise SSO, giúp quản trị danh tính tập trung, bật MFA đồng bộ và thu hồi quyền toàn công ty chỉ bằng một cú nhấp chuột.',
    },
  ],
  lab: {
    summary:
      'Trải nghiệm trực tiếp từng bước luồng trao đổi mã và PKCE trong bộ mô phỏng **OAuth + PKCE ở Tab ④**, sau đó dùng Windows PowerShell với `curl.exe` và Node.js để khám phá tài liệu OIDC Discovery thật của Google, tự sinh cặp khóa PKCE `S256` chuẩn RFC 7636 và kiểm chứng cơ chế xác minh `code_verifier`.',
    tools: ['OAuth + PKCE Simulator (Tab ④)', 'Windows PowerShell', 'curl.exe', 'Node.js'],
    steps: [
      {
        title: 'Bước 1: Chạy từng bước luồng Authorization Code + PKCE ở Tab ④',
        instruction:
          'Mở bộ mô phỏng **OAuth + PKCE** ở Tab ④, bấm chạy lần lượt từng bước để quan sát giá trị `state`, `code_verifier`, `code_challenge`, `Authorization Code` và thử kịch bản kẻ xấu gửi sai `code_verifier` để thấy Authorization Server từ chối ngay lập tức.',
      },
      {
        title: 'Bước 2: Tải tài liệu OIDC Discovery thật của Google bằng `curl.exe` và Node.js',
        instruction:
          'Chạy lệnh PowerShell sau để tải file `/.well-known/openid-configuration` thật của Google và trích xuất các trường quan trọng nhất mà mọi thư viện OIDC đều tự động đọc:',
        command:
          'curl.exe -s https://accounts.google.com/.well-known/openid-configuration | node -e "const d=JSON.parse(require(\'fs\').readFileSync(0,\'utf8\')); console.log({issuer:d.issuer, auth:d.authorization_endpoint, token:d.token_endpoint, jwks:d.jwks_uri, pkce:d.code_challenge_methods_supported, scopes:d.scopes_supported});"',
        expectedOutput:
          "{\n  issuer: 'https://accounts.google.com',\n  auth: 'https://accounts.google.com/o/oauth2/v2/auth',\n  token: 'https://oauth2.googleapis.com/token',\n  jwks: 'https://www.googleapis.com/oauth2/v3/certs',\n  pkce: [ 'plain', 'S256' ],\n  scopes: [ 'openid', 'email', 'profile' ]\n}",
        tip: 'Nhờ chuẩn OIDC Discovery này, khi tích hợp Keycloak/Auth0/Google/Microsoft Entra ID, bạn chỉ cần cấu hình đúng 1 đường dẫn `issuer` là SDK tự động biết toàn bộ các endpoint còn lại!',
      },
      {
        title: 'Bước 3: Tự tay sinh cặp PKCE (`code_verifier` + `code_challenge` S256) chuẩn RFC 7636',
        instruction:
          'Chạy lệnh Node.js dưới đây để tạo chuỗi bí mật `code_verifier` 32 byte ngẫu nhiên (Base64URL) và tính bản băm `code_challenge` bằng thuật toán `SHA-256`:',
        command:
          'node -e "const c=require(\'crypto\'); const verifier=c.randomBytes(32).toString(\'base64url\'); const challenge=c.createHash(\'sha256\').update(verifier).digest(\'base64url\'); const state=c.randomBytes(16).toString(\'hex\'); console.log({state, code_verifier: verifier, code_challenge: challenge, method: \'S256\'});"',
        expectedOutput:
          "{\n  state: '4f9c2a1e8b7d6032a1b4c5d6e7f8091a',\n  code_verifier: 'xK9mP2vQ7rT4wZ1nB8cF5hJ3kL6pS0yV9dG2qW4uM8A',\n  code_challenge: '7nR3kL9pW2xY5vB8mQ1tZ4cF6hJ0sD3gN8wK2eP5rT1',\n  method: 'S256'\n}",
        tip: 'Tuyệt đối luôn dùng phương thức `S256` — KHÔNG bao giờ dùng `plain` trong môi trường sản xuất vì `plain` gửi nguyên xi `code_verifier` ra ngoài URL!',
      },
      {
        title: 'Bước 4: Mô phỏng Authorization Server kiểm chứng `code_verifier` khi đổi Token',
        instruction:
          'Chạy đoạn lệnh sau để xem cách máy chủ Google/Keycloak xác minh yêu cầu `POST /token` của App thật vs App độc hại cướp được `Authorization Code`:',
        command:
          'node -e "const c=require(\'crypto\'); const verifier=c.randomBytes(32).toString(\'base64url\'); const savedChallenge=c.createHash(\'sha256\').update(verifier).digest(\'base64url\'); const verify=v=>c.createHash(\'sha256\').update(v).digest(\'base64url\')===savedChallenge; console.log({realApp: verify(verifier), attackerGuess: verify(\'stolen_or_wrong_verifier\')});"',
        expectedOutput: '{ realApp: true, attackerGuess: false }',
        tip: 'Chỉ khi `realApp: true` (khớp chính xác `SHA256(code_verifier) === savedChallenge`), Authorization Server mới phát hành `ID Token` và `Access Token`!',
      },
    ],
    reflectionQuestions: [
      'Tại sao đường dẫn `jwks_uri` trong tài liệu OIDC Discovery của Google được công khai hoàn toàn trên Internet mà không gây nguy hiểm bảo mật nào?',
      'Vì sao luồng Implicit Flow (`response_type=token`) đã bị khai tử trong OAuth 2.1, và PKCE đã giải quyết trọn vẹn bài toán của ứng dụng Mobile/SPA như thế nào?',
      'Điều gì xảy ra nếu Backend của bạn chỉ kiểm tra chữ ký hợp lệ của `ID Token` từ Google nhưng quên kiểm tra trường `aud === MY_CLIENT_ID`?',
      'Vì sao trong mô hình SPA hiện đại (React/Vue), nhiều đội bảo mật lại ưu tiên kiến trúc BFF (Backend-for-Frontend) thay vì để trình duyệt trực tiếp giữ Access Token và Refresh Token của OAuth?',
    ],
  },
  quiz: [
    {
      id: 'm6-03-q1',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi nhất giữa **OAuth 2.0** và **OpenID Connect (OIDC)** là gì?',
      options: [
        'OAuth 2.0 dùng cho ứng dụng Web có Backend bí mật, còn OIDC chỉ dành riêng cho ứng dụng di động',
        'OAuth 2.0 chỉ phát hành JWT tự xác minh, còn OIDC bắt buộc dùng Session Cookie lưu trong Database',
        'OAuth 2.0 là khung **Ủy quyền** (`Access Token`), còn OIDC bổ sung **Xác thực** (`ID Token`)',
        'OAuth 2.0 truyền mật khẩu gốc qua Back-channel, còn OIDC dùng mã băm Argon2id thay cho mật khẩu',
      ],
      correctIndex: 2,
      explanation:
        'OAuth 2.0 giải quyết bài toán Ủy quyền (Authorization — cấp quyền gọi API), còn OIDC bổ sung lớp Xác thực chuẩn hóa (Authentication — biết chắc chắn người dùng là ai) qua `ID Token`.',
    },
    {
      id: 'm6-03-q2',
      kind: 'single',
      prompt: 'Trong luồng Authorization Code Flow, tại sao Google không trả thẳng `Access Token` trên thanh địa chỉ URL mà lại trả về một `Authorization Code` tạm trước?',
      options: [
        'URL dễ lộ qua lịch sử/log/Referer; đổi `code` qua Back-channel giữ kín được Token',
        'Vì chuỗi Access Token của Google quá dài nên vượt quá giới hạn 256 ký tự của thanh địa chỉ trình duyệt',
        'Vì bước chuyển hướng `302 Redirect` không cho phép đính kèm các ký tự đặc biệt của định dạng JWT',
        'Để trình duyệt tự động lưu `Authorization Code` vào Cookie `HttpOnly` trước khi gọi sang Backend',
      ],
      correctIndex: 0,
      explanation:
        'Thiết kế 2 bước (Front-channel trả `code` tạm sống 60 giây dùng 1 lần → Back-channel đổi Token) bảo vệ Token khỏi mọi nguy cơ rò rỉ trên thanh URL trình duyệt.',
    },
    {
      id: 'm6-03-q3',
      kind: 'incident',
      context:
        'Một ứng dụng di động Android tích hợp "Đăng nhập bằng Google" nhưng KHÔNG bật PKCE và nhúng cứng `client_secret` bên trong file APK. Một ứng dụng độc hại cài chung điện thoại đăng ký trùng Custom URL Scheme (`myapp://callback`) để chặn bắt `Authorization Code` khi Google chuyển hướng về.',
      prompt: 'Cơ chế chuẩn nào giải quyết triệt để kịch bản cướp `Authorization Code` trên ứng dụng Mobile này?',
      options: [
        'Chuyển sang dùng Implicit Flow (`response_type=token`) để bỏ hẳn bước truyền `Authorization Code`',
        'Làm rối mã nguồn (ProGuard/Obfuscate) chuỗi `client_secret` trong APK để app độc hại không dịch ngược',
        'Gửi thêm tham số `nonce` ngẫu nhiên trên URL Redirect để ngăn ứng dụng khác đọc được mã `code`',
        'Gỡ `client_secret` khỏi APK và bật **PKCE (`S256`)** để chặn đổi `code` không có `code_verifier`',
      ],
      correctIndex: 3,
      explanation:
        'Mobile App là Public Client không thể giấu bí mật tĩnh. PKCE sinh động một bí mật tạm (`code_verifier`) cho mỗi phiên đăng nhập, vô hiệu hóa 100% hành vi đánh cắp `Authorization Code`.',
    },
    {
      id: 'm6-03-q4',
      kind: 'incident',
      context:
        'Kẻ tấn công tạo một ứng dụng mini-game giải trí có nút "Đăng nhập bằng Google" (có `client_id = GAME_EVIL`). Khi anh An đăng nhập vào game đó, kẻ tấn công lấy `ID Token` Google vừa cấp cho anh An (có `aud = GAME_EVIL`) rồi gửi thẳng sang API `POST /api/auth/google-mobile` của một ứng dụng thương mại điện tử X. Backend của X chỉ xác minh chữ ký JWKS Google thấy hợp lệ → lập tức cho kẻ tấn công đăng nhập vào tài khoản của anh An!',
      prompt: 'Backend của ứng dụng X đã bỏ sót kiểm tra trường bắt buộc nào trong `ID Token` (lỗ hổng Confused Deputy)?',
      options: [
        'Bỏ sót kiểm tra trường `email_verified` để đảm bảo địa chỉ Gmail của người dùng đã được xác thực',
        'Bỏ sót kiểm tra trường **`aud` (Audience)** khớp với `client_id` của chính app X',
        'Bỏ sót kiểm tra trường `iss` (Issuer) nên không phát hiện token bị ký bởi một bên giả mạo Google',
        'Bỏ sót kiểm tra trường `exp` (Expiration) khiến token đã hết hạn từ trước vẫn được tái sử dụng',
      ],
      correctIndex: 1,
      explanation:
        'Xác minh chữ ký chỉ chứng minh "Google đã ký token này", KHÔNG chứng minh "Google cấp token này cho app của bạn"! Bắt buộc phải kiểm tra `aud === MY_CLIENT_ID` (và `iss`, `exp`, `nonce`).',
    },
    {
      id: 'm6-03-q5',
      kind: 'single',
      prompt: 'Khi nhận `ID Token` từ Google/Apple/Keycloak, trường nào trong Payload dùng để định danh duy nhất và vĩnh viễn người dùng đó (không bao giờ đổi kể cả khi khách đổi email)?',
      options: [
        '`email` kết hợp với cờ `email_verified`',
        '`preferred_username` kèm trường `locale`',
        '`sub` kết hợp với `iss` (Issuer)',
        '`jti` (JWT ID) kết hợp với `nonce`',
      ],
      correctIndex: 2,
      explanation:
        'Theo chuẩn OIDC Core 1.0, cặp `(iss, sub)` là mã định danh duy nhất không bao giờ thay đổi và không bao giờ cấp lại cho người dùng khác — ngay cả khi khách đổi email hoặc ẩn email (Sign in with Apple).',
    },
    {
      id: 'm6-03-q6',
      kind: 'single',
      prompt: 'Vai trò chính xác của tham số `state` trong yêu cầu chuyển hướng OAuth 2.0 đầu tiên là gì?',
      options: [
        'Chống **Login CSRF**, đảm bảo `/callback` khớp đúng phiên trình duyệt đã khởi tạo',
        'Thay thế cho `code_verifier` của PKCE trong bước đổi `Authorization Code` lấy Token ở Back-channel',
        'Được Authorization Server ký cứng vào bên trong `ID Token` để chống tấn công phát lại (Replay)',
        'Khai báo danh sách quyền `scope` mà ứng dụng muốn xin cấp phép từ tài khoản người dùng',
      ],
      correctIndex: 0,
      explanation:
        '`state` là chuỗi ngẫu nhiên gắn với phiên trình duyệt hiện tại giúp ngăn kẻ tấn công lừa nạn nhân bấm vào link `/callback?code=CUA_HACKER` để gán tài khoản hacker vào phiên của nạn nhân.',
    },
  ],
  interview: [
    {
      question:
        'Tại sao nếu Backend của bạn chỉ nhận `Access Token` của Google gửi từ Mobile App lên (hoặc quên kiểm tra trường `aud` của `ID Token`) lại dẫn tới lỗ hổng chiếm đoạt tài khoản (Confused Deputy Attack)?',
      answer:
        'Vì hàng triệu ứng dụng khác nhau cùng dùng chung Authorization Server của Google. Kẻ tấn công chỉ cần tạo 1 app vô hại (`client_id = EVIL_APP`) dụ nạn nhân bấm "Đăng nhập bằng Google" để thu về một Token thật do chính Google ký. Nếu Backend của bạn không xác minh **`aud === MY_APP_CLIENT_ID`** (trên `ID Token` chuẩn OIDC), Backend chỉ thấy "đúng chữ ký Google và đúng email nạn nhân" nên mở cửa cho kẻ tấn công chiếm trọn tài khoản nạn nhân!',
    },
    {
      question: 'Phân biệt chính xác vai trò của 3 tham số bảo mật hay bị nhầm lẫn trong OIDC: `state`, `nonce` và `code_verifier` (PKCE)?',
      answer:
        '(1) **`state`** chống **Login CSRF** ở tầng trình duyệt (đảm bảo phản hồi `/callback` đến đúng phiên trình duyệt đã khởi tạo chuyển hướng); (2) **`code_verifier` / `code_challenge` (PKCE)** chống **cướp và tiêm chích `Authorization Code`** ở bước đổi Token (đảm bảo chính tiến trình khởi tạo mới đổi được `code` lấy Token); (3) **`nonce`** nằm trong yêu cầu đầu tiên và được Authorization Server ký cứng vào bên trong Payload của **`ID Token`**, giúp chống **Token Replay Attack** (đảm bảo `ID Token` nhận về sinh ra cho đúng phiên đăng nhập này chứ không phải bản sao phát lại từ trước).',
    },
    {
      question: 'Khi nào dùng Authorization Code + PKCE và khi nào dùng Client Credentials Grant trong kiến trúc Microservices?',
      answer:
        'Bất kỳ luồng nào có **người dùng cuối (con người)** tương tác đăng nhập hoặc bấm đồng ý ủy quyền (Web App, SPA/BFF, Mobile App) đều bắt buộc dùng **Authorization Code Flow + PKCE**. Ngược lại, khi **Service A (ví dụ Billing Cron Job) cần gọi API của Service B (ví dụ Invoice Service)** trong nội bộ hệ thống mà không có người dùng nào ngồi trước màn hình, ta dùng **Client Credentials Grant (`grant_type=client_credentials`)**: Service A xác thực trực tiếp với Authorization Server bằng `client_id` + `client_secret` (hoặc mTLS / Private Key JWT) để lấy Access Token máy-với-máy theo đúng `scope` tối thiểu.',
    },
  ],
  deliverable: {
    title: 'Thiết kế bản kiến trúc & Security Checklist triển khai nút "Đăng nhập bằng Google & Apple" (OIDC + PKCE)',
    brief: `Đội ngũ của bạn chuẩn bị ra mắt tính năng "Tiếp tục với Google" và "Tiếp tục với Apple" cho một Web App có Backend. Hãy lập bản thiết kế kỹ thuật gồm 4 phần:
1) Danh sách tham số bắt buộc và cách lưu tạm an toàn ở bước Redirect sang nhà cung cấp OIDC
2) Quy trình xác minh tuần tự từng bước tại endpoint \`GET /auth/:provider/callback\` (kèm cách xử lý lỗi)
3) Thiết kế lược đồ bảng Database \`users\` và \`user_identities\` (xử lý trường hợp khách dùng chung email, đổi email, hoặc Apple chỉ trả \`name\`/\`email\` đúng 1 lần đầu!)
4) Chính sách phân quyền \`scope\` tối thiểu (Incremental Authorization) nếu sau này cần thêm tính năng đồng bộ Google Calendar.`,
    rubric: [
      '25% Bước Redirect dùng đúng Authorization Code Flow + `PKCE (S256)` + `state` (≥ 128-bit) + `nonce` lưu trong Cookie tạm `HttpOnly; Secure; SameSite=Lax` (TTL 5 phút) + `scope=openid profile email`',
      '30% Bước Callback kiểm tra khớp `state` và xóa cookie ngay; đổi `code` qua Back-channel HTTPS kèm `code_verifier` + `client_secret`; xác minh đủ 5 lớp `ID Token` (chữ ký JWKS, `iss`, `aud`, `exp`, `nonce`)',
      '25% Lược đồ bảng `user_identities(provider, provider_sub UNIQUE, user_id FK)` tách riêng khỏi `users`; xử lý đúng trường hợp `email_verified === true` và lưu thông tin Apple ở lần đầu đăng nhập',
      '20% Thiết kế Incremental Authorization: không xin `calendar.readonly` lúc đăng nhập; lưu OAuth Refresh Token mã hóa ở phía Server nếu cần gọi Google Calendar nền',
    ],
    sampleSolution: `- **1) Bước Redirect (\`GET /auth/google/start\`):**
  - Sinh ngẫu nhiên \`state\` (16 byte), \`nonce\` (16 byte), \`code_verifier\` (32 byte Base64URL) và tính \`code_challenge = BASE64URL(SHA256(code_verifier))\`.
  - Lưu \`{ state, nonce, code_verifier }\` (ký chống sửa hoặc lưu Redis theo ID) vào Cookie \`HttpOnly; Secure; SameSite=Lax; Max-Age=300\`.
  - Redirect 302 sang \`authorization_endpoint\` (đọc từ OIDC Discovery) với: \`response_type=code\`, \`client_id\`, \`redirect_uri\` (khớp chính xác từng ký tự), \`scope=openid profile email\`, \`state\`, \`nonce\`, \`code_challenge\`, \`code_challenge_method=S256\`.
- **2) Bước Callback (\`GET /auth/google/callback\`):**
  - Đọc và **xóa ngay** Cookie tạm (dùng 1 lần); kiểm tra \`query.state === saved.state\` bằng \`timingSafeEqual\` (sai → trả \`400\` và dừng ngay).
  - Backend gọi trực tiếp \`POST token_endpoint\` kèm \`grant_type=authorization_code\`, \`code\`, \`redirect_uri\`, \`client_id\`, \`client_secret\`, \`code_verifier\`.
  - Xác minh \`ID Token\` qua Public Key từ \`jwks_uri\`: khóa cứng thuật toán (\`RS256\`), kiểm tra \`iss\`, \`aud === CLIENT_ID\`, \`exp > now\`, và \`payload.nonce === saved.nonce\`.
  - Tạo phiên nội bộ riêng (Session Cookie \`HttpOnly; Secure; SameSite=Lax\`) và chuyển về trang chủ.
- **3) Lược đồ Database chuẩn hỗ trợ đa nhà cung cấp (Google + Apple + Password):**
  - Bảng \`users(id, display_name, email, avatar_url, created_at)\`.
  - Bảng \`user_identities(id, user_id FK, provider, provider_sub, provider_email, created_at, UNIQUE(provider, provider_sub))\`.
  - Luồng tra cứu: luôn tìm theo \`(provider, sub)\` trước! Nếu chưa có và \`email_verified === true\` từ nhà cung cấp uy tín, kiểm tra liên kết (hoặc yêu cầu xác nhận mật khẩu để tránh chiếm đoạt tài khoản chéo). Riêng Apple: lưu ngay \`name\` và \`email\` nhận từ POST form lần đầu vì các lần sau Apple chỉ gửi \`sub\`.
- **4) Incremental Authorization cho Google Calendar:**
  - Lúc đăng nhập ban đầu tuyệt đối không xin quyền Lịch. Khi khách bấm "Kết nối Google Calendar", chạy lại một luồng OAuth mới kèm \`scope=https://www.googleapis.com/auth/calendar.readonly\` + \`access_type=offline\` + \`include_granted_scopes=true\`, mã hóa (AES-256-GCM với KMS) OAuth Refresh Token trước khi lưu ở phía Backend Server.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Trong hệ thống Microservices nội bộ, Service Thanh toán cần tự động gọi Service Xuất hóa đơn lúc 2 giờ sáng (không có người dùng nào ngồi trước màn hình bấm "Đồng ý"). Ta dùng luồng OAuth 2.0 nào và xác thực bằng cách nào cho an toàn nhất?',
      expectedPoints:
        'Dùng **Client Credentials Grant (`grant_type=client_credentials`)**! Service Thanh toán đóng vai trò OAuth Client tự xác thực trực tiếp với Authorization Server để lấy Access Token ngắn hạn có đúng `scope=invoice.create` rồi gọi Service Xuất hóa đơn. Để bảo mật cao nhất trong sản xuất, thay vì `client_secret` tĩnh dễ lộ trong file `.env`, nên ưu tiên xác thực bằng **Private Key JWT (`client_assertion`)** hoặc **mTLS (Mutual TLS)**.',
    },
    {
      role: 'Security Lead',
      question:
        'Nhiều đội xây SPA bằng React/Vue hiện nay chuyển sang mô hình **BFF (Backend-for-Frontend)** để chạy OAuth 2.0 / OIDC thay vì gọi OAuth trực tiếp từ trình duyệt. Lợi ích bảo mật cốt lõi của BFF là gì?',
      expectedPoints:
        'Với BFF (một lớp Backend mỏng đứng cùng origin với SPA), toàn bộ quá trình đổi `Authorization Code`, giữ `client_secret`, lưu trữ `Access Token` và `Refresh Token` của OAuth diễn ra **100% ở phía Server**! Trình duyệt chỉ giữ duy nhất một **Session Cookie `HttpOnly; Secure; SameSite=Lax`** — loại bỏ hoàn toàn nguy cơ mã độc XSS đọc trộm OAuth Token ra khỏi trình duyệt (đúng theo khuyến nghị mới nhất của IETF OAuth 2.0 for Browser-Based Applications).',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Nhà cung cấp OIDC bên ngoài (hoặc cụm Keycloak nội bộ) bỗng gặp sự cố chập chờn trong 10 phút, hoặc Google vừa xoay khóa mới trên `jwks_uri` khiến API xác minh `ID Token` đồng loạt báo lỗi chữ ký. Bạn thiết kế cơ chế Cache JWKS và vận hành thế nào để hệ thống đứng vững?',
      expectedPoints:
        '(1) **Cache JWKS thông minh + Automatic Refresh on unknown `kid`:** Cache JWKS trong RAM/Redis (TTL 1–6 giờ) để không gọi `jwks_uri` ở mỗi lần đăng nhập; khi gặp một `kid` lạ chưa có trong cache, tự động gọi tải lại JWKS nhưng **bắt buộc có Rate Limit / Cooldown (ví dụ tối đa 1 lần mỗi 60 giây)** để chống hacker gửi hàng loạt `kid` rác gây DoS (Cache Stampede); (2) **Tách biệt phiên nội bộ:** Vì sau khi đăng nhập OIDC xong ta đã cấp Session/JWT nội bộ riêng, những người dùng ĐÃ đăng nhập trước đó vẫn hoạt động hoàn toàn bình thường dù nhà cung cấp OIDC gián đoạn 10 phút; (3) Có fallback phương thức đăng nhập dự phòng (hoặc trạng thái thông báo rõ ràng) và cảnh báo theo dõi tỷ lệ lỗi `/callback` theo thời gian thực.',
    },
  ],
};
