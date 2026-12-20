import type { Lesson } from '../../types';

export const m10_04_sec_headers: Lesson = {
  slug: 'm10-04-sec-headers',
  module: 10,
  order: 4,
  code: '10.4',
  title: 'Security Headers thiết yếu',
  subtitle: 'Trang bị 5 lá chắn HTTP Response Header miễn phí nhưng cực mạnh cho mọi website: CSP, HSTS, X-Frame-Options / frame-ancestors (chống Clickjacking), nosniff và Referrer-Policy.',
  minutes: 15,
  level: 'beginner',
  outcomes: [
    'Hiểu chính xác công dụng của 5 Security Headers bắt buộc: CSP, HSTS, `frame-ancestors`/`X-Frame-Options`, `X-Content-Type-Options: nosniff` và `Referrer-Policy`',
    'Giải thích cơ chế tấn công **Clickjacking** (dụ bấm nút tàng hình trong `<iframe>`) và cách khóa chặt bằng `frame-ancestors`',
    'Biết cách bật `Strict-Transport-Security` (HSTS) đúng lộ trình an toàn mà không tự khóa website của mình',
    'Tự kiểm tra điểm bảo mật HTTP Headers của bất kỳ trang web thật nào bằng `curl -I` hoặc SecurityHeaders.com',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt người dùng', sublabel: 'Thực thi 5 lá chắn bảo vệ', x: 150, y: 230 },
    { id: 'attacker', kind: 'attacker', label: 'Kẻ tấn công', sublabel: 'Clickjacking / Downgrade / XSS', x: 500, y: 95 },
    { id: 'edge', kind: 'cdn', label: 'Nginx / CDN / Backend', sublabel: 'Gắn 5 Security Headers', x: 500, y: 310 },
    { id: 'app', kind: 'server', label: 'Web Application', sublabel: 'Trang HTML & API', x: 840, y: 310 },
  ],
  edges: [
    { from: 'browser', to: 'edge', label: 'HTTPS Request / Response' },
    { from: 'edge', to: 'app', label: 'Proxy nội bộ' },
    { from: 'attacker', to: 'browser', label: 'Tìm cách nhúng iframe / hạ cấp HTTP', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Trình duyệt có sẵn 5 bộ giáp bảo vệ, nhưng Server quên ra lệnh bật!',
      shortTitle: 'Thiếu giáp',
      phase: 'problem',
      body: 'Một website dù viết code sạch đến đâu nhưng thiếu các HTTP Response Header bảo mật vẫn dễ bị: nhúng vào `<iframe>` tàng hình (Clickjacking), bị hạ cấp xuống `http://` ở quán Wi-Fi công cộng, hay làm rò rỉ đường dẫn bí mật qua header `Referer`!',
      visibleNodes: ['browser', 'attacker', 'edge', 'app'],
      highlight: ['attacker', 'browser'],
      packets: [
        { from: 'edge', to: 'browser', type: 'response', label: '200 OK (Không có Security Headers!)' },
        { from: 'attacker', to: 'browser', type: 'error', label: 'Nhúng web vào iframe trong suốt!' },
      ],
      metrics: { 'Điểm SecurityHeaders': 'F (Nguy hiểm)', 'Chi phí vá': 'Gần như 0 đồng!' },
    },
    {
      title: 'Lá chắn 1 — HSTS: Ép trình duyệt CHỈ ĐƯỢC nói chuyện qua HTTPS!',
      shortTitle: 'HSTS',
      phase: 'solution',
      body: 'Khi nhận `Strict-Transport-Security: max-age=31536000; includeSubDomains`, trình duyệt ghi nhớ suốt 1 năm: dù người dùng gõ `http://bank.vn` hay bấm link `http://`, trình duyệt **tự đổi sang `https://` ngay trong máy** trước khi 1 gói tin nào kịp ra mạng Wi-Fi (chống SSL Stripping)!',
      visibleNodes: ['browser', 'attacker', 'edge'],
      highlight: ['browser', 'edge'],
      packets: [
        { from: 'edge', to: 'browser', type: 'response', label: 'Strict-Transport-Security: max-age=31536000' },
        { from: 'attacker', to: 'browser', type: 'lost', label: 'Chặn đứng nghe lén hạ cấp HTTP!' },
      ],
      metrics: { 'Chống tấn công': 'SSL Stripping / MITM', 'Chế độ cao nhất': 'HSTS Preload' },
    },
    {
      title: 'Lá chắn 2 — `frame-ancestors` / `X-Frame-Options`: Chống Clickjacking!',
      shortTitle: 'Clickjacking',
      phase: 'solution',
      body: 'Clickjacking là trò kẻ xấu nhúng trang web của bạn vào `<iframe>` độ mờ `opacity: 0` đè lên nút "Nhận thưởng" — nạn nhân tưởng bấm nhận quà nhưng thật ra đang bấm nút **"Xác nhận xóa/chuyển tiền"**! Đặt `Content-Security-Policy: frame-ancestors \'none\'` và `X-Frame-Options: DENY` để cấm mọi trang khác nhúng web bạn!',
      visibleNodes: ['browser', 'attacker', 'edge'],
      highlight: ['browser'],
      packets: [
        { from: 'edge', to: 'browser', type: 'response', label: 'CSP: frame-ancestors \'none\'' },
        { from: 'attacker', to: 'browser', type: 'lost', label: '<iframe> bị trình duyệt chặn hiển thị!' },
      ],
      metrics: { 'Header hiện đại': 'CSP frame-ancestors', 'Fallback cũ': 'X-Frame-Options: DENY' },
    },
    {
      title: 'Lá chắn 3 — `Content-Security-Policy` (CSP): Danh sách trắng mọi tài nguyên',
      shortTitle: 'CSP',
      phase: 'solution',
      body: '**CSP** là lá chắn mạnh nhất của trình duyệt: quy định rõ trang web chỉ được tải JavaScript, CSS, Ảnh, Font và gọi `fetch()` tới đúng những tên miền cho phép. Nhờ đó, dù có lỗ hổng XSS hay script bên thứ 3 bị hack, mã độc cũng không chạy hoặc không gửi trộm dữ liệu ra ngoài được!',
      visibleNodes: ['browser', 'edge', 'app'],
      highlight: ['browser', 'edge'],
      packets: [
        { from: 'edge', to: 'browser', type: 'response', label: "CSP: default-src 'self'; script-src 'self' 'nonce-x9'" },
      ],
      metrics: { 'Chống tấn công': 'XSS & Data Exfiltration', 'Nên thử trước bằng': 'CSP-Report-Only' },
    },
    {
      title: 'Lá chắn 4 & 5 — `nosniff` và `Referrer-Policy` bịt kín 2 khe hở âm thầm',
      shortTitle: 'nosniff & Ref',
      phase: 'solution',
      body: '`X-Content-Type-Options: nosniff` cấm trình duyệt tự đoán (MIME sniffing) 1 file ảnh `.jpg` do user upload hóa ra lại chứa mã JavaScript rồi đem đi chạy! Còn `Referrer-Policy: strict-origin-when-cross-origin` ngăn URL chứa mã bí mật (như `/reset-password?token=abc`) bị rò rỉ sang trang ngoài khi user bấm link!',
      visibleNodes: ['browser', 'edge', 'app'],
      highlight: ['edge', 'browser'],
      packets: [
        { from: 'edge', to: 'browser', type: 'response', label: 'nosniff + Referrer-Policy: strict-origin-when-cross-origin' },
      ],
      metrics: { 'Chống MIME Sniff': 'nosniff', 'Chống lộ URL': 'Referrer-Policy' },
    },
    {
      title: 'Tóm tắt: 5 dòng cấu hình Nginx / Helmet.js nâng điểm bảo mật lên hạng A+',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Chỉ với 5 dòng header đặt tại Reverse Proxy (Nginx / Cloudflare) hoặc middleware (`helmet` trong Express), bạn kích hoạt toàn bộ hệ thống phòng thủ tích hợp sẵn bên trong hàng tỷ trình duyệt người dùng!',
      visibleNodes: ['browser', 'edge', 'app'],
      highlight: ['edge', 'browser'],
      packets: [
        { from: 'edge', to: 'browser', type: 'response', label: 'Điểm SecurityHeaders: A+!' },
      ],
      metrics: { 'Công cụ kiểm tra': 'securityheaders.com', 'Chi phí độ trễ': '0ms' },
    },
  ],
  theory: {
    intro:
      'Trình duyệt hiện đại giống như một pháo đài có sẵn rất nhiều cơ chế bảo vệ cực mạnh, nhưng để giữ tương thích ngược với hàng triệu trang web cũ, nhiều cơ chế chỉ được kích hoạt khi Server chủ động gửi xuống qua các **HTTP Security Headers**.',
    beginnerAnalogy: {
      headline: '5 Security Headers giống như "5 bảng nội quy dán ngay trước cửa ra vào" mà bảo vệ (Trình duyệt) bắt buộc tuân theo!',
      story:
        '- **HSTS:** *"Chỉ được đi vào bằng cửa bọc thép có khóa (HTTPS), cấm tuyệt đối đi cửa phụ không khóa (HTTP)!"*\n- **`frame-ancestors: \'none\'` (X-Frame-Options):** *"Cấm mọi rạp chiếu phim bên ngoài ghép hình phòng giao dịch này lên màn chiếu tàng hình để lừa khách bấm nhầm!"*\n- **CSP:** *"Chỉ được phát biểu nếu có thẻ tên hợp lệ (`nonce`) từ chính công ty này cấp — người lạ trà trộn vào bị bịt miệng ngay!"*\n- **`nosniff`:** *"Túi ghi nhãn là Ảnh thì chỉ được xem như Ảnh, tuyệt đối không được mở ra chạy như mã lệnh!"*\n- **`Referrer-Policy`:** *"Khi bước ra khỏi tòa nhà sang chỗ khác, chỉ được nói tên công ty chứ không được tiết lộ số phòng bí mật mình vừa bước ra!"*',
      mapping: [
        { realLife: 'Chỉ đi cửa bọc thép HTTPS, khóa cửa thường', techConcept: '`Strict-Transport-Security` (HSTS)', meaning: 'Ép trình duyệt luôn dùng HTTPS, chống tấn công hạ cấp SSL Stripping.' },
        { realLife: 'Cấm ghép khung hình tàng hình đè lên nút bấm', techConcept: '`CSP: frame-ancestors` / `X-Frame-Options`', meaning: 'Ngăn website bị nhúng trong `<iframe>` trên trang lạ (chống Clickjacking).' },
        { realLife: 'Danh sách trắng các nguồn kịch bản & tài nguyên', techConcept: '`Content-Security-Policy` (CSP)', meaning: 'Kiểm soát chặt nguồn tải script/style/img/connect để chặn XSS & rò rỉ dữ liệu.' },
        { realLife: 'Không tự đoán nhầm file ảnh thành file chương trình', techConcept: '`X-Content-Type-Options: nosniff`', meaning: 'Bắt trình duyệt tuân thủ đúng `Content-Type` server khai báo.' },
      ],
    },
    sections: [
      {
        heading: 'Bảng cấu hình chuẩn 5 Security Headers cho mọi website Production',
        paragraphs: [
          'Đây là bộ 5 header tiêu chuẩn được OWASP khuyến nghị bật mặc định trên mọi ứng dụng web hiện đại:',
        ],
        table: {
          headers: ['Header', 'Giá trị khuyến nghị', 'Tấn công ngăn chặn được'],
          rows: [
            ['`Strict-Transport-Security`', '`max-age=31536000; includeSubDomains`', 'Hạ cấp HTTP (SSL Stripping), nghe lén MITM lần truy cập sau.'],
            ['`Content-Security-Policy`', '`default-src \'self\'; script-src \'self\' \'nonce-...\'; frame-ancestors \'none\'; object-src \'none\'`', 'XSS, Clickjacking, chèn mã độc bên thứ 3, đánh cắp dữ liệu ngầm.'],
            ['`X-Frame-Options`', '`DENY` (hoặc `SAMEORIGIN`)', 'Clickjacking (tương thích cho trình duyệt rất cũ chưa hiểu `frame-ancestors`).'],
            ['`X-Content-Type-Options`', '`nosniff`', 'MIME-Type Sniffing XSS (trình duyệt chạy file upload giả dạng ảnh thành JS).'],
            ['`Referrer-Policy`', '`strict-origin-when-cross-origin`', 'Rò rỉ đường dẫn nhạy cảm/token trong URL sang trang bên thứ 3 qua header `Referer`.'],
          ],
        },
      },
      {
        heading: 'Mẫu cấu hình sẵn dùng cho Nginx (chỉ cần copy-paste và tinh chỉnh CSP)',
        paragraphs: [
          'Gắn Security Headers ngay tại tầng Nginx/CDN giúp bảo vệ đồng bộ toàn bộ các trang HTML mà không lo từng microservice quên cấu hình:',
        ],
        code: {
          language: 'nginx',
          caption: 'Khối cấu hình Security Headers chuẩn Production trong Nginx',
          content: `# 1. Bắt buộc HTTPS suốt 1 năm (chỉ bật sau khi CHẮC CHẮN mọi subdomain đều có HTTPS!)
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

# 2. Chống Clickjacking & giới hạn nguồn tài nguyên (thử bằng Report-Only trước!)
add_header Content-Security-Policy "default-src 'self'; img-src 'self' https://cdn.shop.vn data:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'" always;
add_header X-Frame-Options "DENY" always;

# 3. Cấm trình duyệt tự đoán MIME type
add_header X-Content-Type-Options "nosniff" always;

# 4. Giữ kín path URL khi điều hướng sang domain ngoài
add_header Referrer-Policy "strict-origin-when-cross-origin" always;

# 5. Tắt các quyền phần cứng không dùng (camera, mic, GPS)
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Bật `HSTS` kèm `includeSubDomains` quá sớm làm "chết đứng" 1 subdomain nội bộ chưa có HTTPS!',
        scenario: 'Admin bật ngay `Strict-Transport-Security: max-age=31536000; includeSubDomains` cho `company.vn`, quên mất rằng `legacy.company.vn` chỉ chạy `http://`!',
        impact: 'Trình duyệt của mọi nhân viên và khách hàng KHÓA CỨNG `legacy.company.vn` sang HTTPS suốt 1 năm trời — không có nút "Tiếp tục truy cập" để bấm vượt qua được!',
        mitigation: 'Triển khai HSTS theo từng bước: thử `max-age=300` (5 phút) trước → kiểm tra sạch mọi subdomain → nâng lên `max-age=86400` → cuối cùng mới nâng lên `31536000` (1 năm) và đăng ký `preload`.',
      },
      {
        title: 'Triển khai CSP quá chặt ngay lập tức làm vỡ hết nút bấm, font Google và nút thanh toán!',
        scenario: 'Bật thẳng `Content-Security-Policy: default-src \'self\'` lên production mà không test trước.',
        impact: 'Trình duyệt lập tức chặn Google Analytics, font chữ từ CDN, khung thanh toán VNPay/Stripe — website hỏng giao diện và mất doanh thu!',
        mitigation: 'Luôn triển khai trước bằng header **`Content-Security-Policy-Report-Only`** kèm endpoint báo cáo vi phạm (`report-to`) trong 1–2 tuần để thu thập đầy đủ danh sách nguồn hợp lệ rồi mới chuyển sang chế độ chặn thật!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cấu hình Security Headers trên Nginx',
        junior: 'Viết `add_header X-Content-Type-Options "nosniff";` thiếu từ khóa `always` — kết quả là trên các trang lỗi `404`/`500` Nginx không gửi header đó đi, hoặc đặt `add_header` trong khối `location` làm ghi đè mất toàn bộ header của khối `server` cha!',
        senior: 'Luôn thêm từ khóa **`always`** trên Nginx, quản lý tập trung bằng file snippet riêng (`include security-headers.conf;`), và kiểm tra tự động trong CI/CD sau mỗi lần deploy.',
      },
    ],
    myths: [
      {
        myth: 'Header `X-XSS-Protection: 1; mode=block` là bắt buộc phải bật để chống XSS.',
        truth: 'Header này đã **lỗi thời và bị các trình duyệt hiện đại (Chrome, Firefox, Edge) gỡ bỏ** vì chính cơ chế lọc XSS cũ của trình duyệt từng tạo ra các lỗ hổng bảo mật mới! Ngày nay OWASP khuyến nghị đặt `X-XSS-Protection: 0` (hoặc bỏ hẳn) và thay thế hoàn toàn bằng **CSP** chuẩn.',
      },
    ],
    references: [
      { label: 'OWASP — Secure Headers Project', url: 'https://owasp.org/www-project-secure-headers/' },
      { label: 'MDN — Strict-Transport-Security (HSTS)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Strict-Transport-Security' },
    ],
  },
  realWorld: [
    {
      app: 'GitHub / Cloudflare / Các ngân hàng lớn',
      tag: 'CSP-Report-Only & HSTS Preload',
      title: 'Cách GitHub bật CSP cực chặt cho hàng trăm triệu người dùng mà không làm vỡ trang',
      story:
        'GitHub chạy chế độ **`Content-Security-Policy-Report-Only`** song song trong nhiều tháng để thu thập hàng triệu báo cáo vi phạm từ trình duyệt thật, loại bỏ dần toàn bộ inline script cũ rồi mới khóa chặt CSP thật. Họ cũng nằm trong danh sách **HSTS Preload** được biên dịch sẵn vào mã nguồn Chrome/Firefox/Safari — nghĩa là ngay cả ở **lần truy cập đầu tiên trong đời** của người dùng, trình duyệt vẫn tự động dùng HTTPS!',
      takeaway: 'Luôn đi theo quy trình an toàn: `CSP-Report-Only` → sửa các vi phạm → bật `CSP` khóa thật.',
    },
  ],
  lab: {
    summary: 'Dùng `curl -I` kiểm tra trực tiếp 5 Security Headers trên một website nổi tiếng ngoài đời thực để chấm điểm bảo mật.',
    tools: ['Terminal', 'curl'],
    steps: [
      {
        title: 'Soi toàn bộ Security Headers của GitHub bằng `curl -I`',
        instruction: 'Chạy lệnh dưới đây để xem một trang web đạt chuẩn bảo mật hàng đầu thế giới trả về những Security Header nào.',
        command: 'curl.exe -sI https://github.com | findstr /i "strict-transport content-security x-frame x-content-type referrer-policy"',
        expectedOutput: 'Hiện đầy đủ 5 header: strict-transport-security, content-security-policy, x-frame-options, x-content-type-options: nosniff, referrer-policy.',
        tip: 'Trên macOS/Linux thay `findstr /i` bằng `grep -iE "strict-transport|content-security|x-frame|x-content-type|referrer-policy"`.',
      },
      {
        title: 'Thử so sánh với 1 trang web tin tức hoặc trang cá nhân của bạn',
        instruction: 'Thay `https://github.com` bằng URL website bạn hay dùng (hoặc dự án của chính bạn) để xem nó đang thiếu lá chắn nào trong 5 lá chắn trên.',
      },
    ],
    reflectionQuestions: [
      'Tại sao `X-Frame-Options` chỉ cho phép `DENY` hoặc `SAMEORIGIN`, còn `CSP: frame-ancestors` lại linh hoạt hơn khi bạn muốn cho đúng 1 đối tác `https://partner.vn` nhúng iframe?',
      'Điều gì xảy ra nếu 1 website đặt HSTS nhưng chứng chỉ SSL của họ bị hết hạn vào nửa đêm?',
    ],
  },
  quiz: [
    {
      id: 'm10-04-q1',
      kind: 'single',
      prompt: 'Header nào dùng để ngăn chặn cuộc tấn công **Clickjacking** (nhúng trang web vào `<iframe>` tàng hình để lừa người dùng bấm nhầm)?',
      options: [
        'X-Content-Type-Options: nosniff',
        'Content-Security-Policy: frame-ancestors \'none\' (và X-Frame-Options: DENY)',
        'Referrer-Policy: no-referrer',
        'Accept-Encoding: br',
      ],
      correctIndex: 1,
      explanation: '`frame-ancestors` (trong CSP) và `X-Frame-Options` kiểm soát chính xác những trang nào được phép nhúng website của bạn vào `<iframe>`.',
    },
    {
      id: 'm10-04-q2',
      kind: 'single',
      prompt: 'Header `Strict-Transport-Security` (HSTS) bảo vệ người dùng bằng cách nào?',
      options: [
        'Mã hóa cơ sở dữ liệu SQL trên server',
        'Yêu cầu trình duyệt ghi nhớ và tự động chuyển mọi truy cập `http://` sang `https://` ngay trong máy người dùng trước khi gửi gói tin ra mạng',
        'Chặn người dùng copy nội dung trang web',
        'Tự động gia hạn chứng chỉ TLS mỗi năm',
      ],
      correctIndex: 1,
      explanation: 'HSTS chặn tấn công hạ cấp giao thức (SSL Stripping) trên mạng công cộng bằng cách buộc trình duyệt tự dùng HTTPS ngay lập tức.',
    },
    {
      id: 'm10-04-q3',
      kind: 'incident',
      context: 'Đội ngũ muốn triển khai `Content-Security-Policy` chặt chẽ cho một sàn thương mại điện tử lớn đang tích hợp nhiều script thanh toán và bản đồ, nhưng sợ bật ngay sẽ chặn nhầm tài nguyên hợp lệ làm hỏng nút mua hàng.',
      prompt: 'Cách triển khai an toàn nhất theo chuẩn thực tế là gì?',
      options: [
        'Thêm `unsafe-inline` và `unsafe-eval` và `*` cho mọi chỉ thị để không bao giờ chặn gì',
        'Bật trước header `Content-Security-Policy-Report-Only` để trình duyệt chỉ ghi nhận và gửi báo cáo vi phạm mà chưa chặn thật; sau khi rà soát sạch mới chuyển sang `Content-Security-Policy`',
        'Chỉ bật CSP vào lúc 3 giờ sáng',
        'Tắt hoàn toàn HTTPS trong lúc thử nghiệm CSP',
      ],
      correctIndex: 1,
      explanation: '`CSP-Report-Only` cho phép bạn kiểm thử chính sách CSP trên lưu lượng người dùng thật với 0% rủi ro làm hỏng giao diện.',
    },
    {
      id: 'm10-04-q4',
      kind: 'single',
      prompt: 'Tác dụng chính của header `X-Content-Type-Options: nosniff` là gì?',
      options: [
        'Chặn các công cụ tìm kiếm Google lập chỉ mục trang web',
        'Ngăn trình duyệt tự đoán (MIME sniffing) định dạng tệp khác với `Content-Type` server khai báo — tránh trường hợp file ảnh/text do user tải lên bị chạy như JavaScript',
        'Nén nội dung JSON nhỏ hơn 50%',
        'Ẩn phiên bản Nginx',
      ],
      correctIndex: 1,
      explanation: 'Nếu thiếu `nosniff`, một file giả danh `.jpg` chứa mã HTML/JS có thể bị trình duyệt tự đoán là script và thực thi XSS.',
    },
    {
      id: 'm10-04-q5',
      kind: 'single',
      prompt: 'Vì sao đặt `Referrer-Policy: strict-origin-when-cross-origin` lại quan trọng về mặt bảo mật?',
      options: [
        'Giúp tăng tốc độ DNS Lookup',
        'Khi người dùng bấm từ trang bạn sang một website bên ngoài, trình duyệt chỉ gửi tên miền gốc (`https://shop.vn/`) mà giấu đi toàn bộ đường dẫn chi tiết và query string có thể chứa thông tin nhạy cảm (`/reset?token=...`)',
        'Chặn hoàn toàn mọi người dùng đến từ Google',
        'Thay thế cho Cookie HttpOnly',
      ],
      correctIndex: 1,
      explanation: 'Nó vừa giữ thông tin domain cho thống kê truy cập (Analytics), vừa ngăn rò rỉ đường dẫn chi tiết và tham số URL bí mật sang bên thứ ba.',
    },
  ],
  interview: [
    {
      question: 'HSTS giải quyết tốt các lần truy cập từ lần thứ 2 trở đi, vậy còn **lần truy cập ĐẦU TIÊN** khi trình duyệt chưa từng nhận header HSTS (TOFU — Trust On First Use) thì làm sao bảo vệ?',
      answer:
        'Bằng cách đăng ký tên miền vào danh sách **HSTS Preload List** (`hstspreload.org`) với header `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`. Danh sách này được nhúng cứng thẳng vào mã nguồn của Chrome, Firefox, Edge và Safari — nên trình duyệt đã biết bắt buộc dùng HTTPS ngay từ lần gõ đầu tiên trong đời! (Lưu ý: rất khó rút khỏi danh sách preload nên chỉ đăng ký khi toàn bộ subdomain đã sẵn sàng HTTPS vĩnh viễn).',
    },
  ],
  deliverable: {
    title: 'Viết bộ Security Headers chuẩn hạng A+ cho 1 web bán hàng có nhúng widget thanh toán',
    brief: `Một trang web \`https://shop.vn\` tải:
- JS/CSS chính từ \`'self'\` và Google Fonts (\`https://fonts.googleapis.com\`, \`https://fonts.gstatic.com\`)
- Ảnh sản phẩm từ \`https://cdn.shop.vn\`
- Không cho phép bất kỳ trang nào nhúng \`shop.vn\` vào iframe.
Viết đầy đủ 5 Security Headers chuẩn (bao gồm chính sách CSP chi tiết) và mô tả kế hoạch 2 bước rollout HSTS + CSP an toàn không gây downtime.`,
    rubric: [
      '40% Viết đúng đủ 5 header: HSTS, CSP (có `default-src`, `script-src`, `style-src`, `font-src`, `img-src`, `frame-ancestors`), X-Frame-Options, nosniff, Referrer-Policy',
      '30% CSP không dùng wildcard `*` bừa bãi và không dùng `unsafe-inline` cho `script-src`',
      '30% Nêu rõ lộ trình rollout an toàn: dùng `CSP-Report-Only` trước khi khóa thật, và tăng dần `max-age` HSTS từ 300s → 1 năm',
    ],
    sampleSolution: `- **5 Security Headers:**\n  - \`Strict-Transport-Security: max-age=31536000; includeSubDomains\`\n  - \`Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-<random>'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https://cdn.shop.vn; frame-ancestors 'none'; object-src 'none'; base-uri 'self'\`\n  - \`X-Frame-Options: DENY\`\n  - \`X-Content-Type-Options: nosniff\`\n  - \`Referrer-Policy: strict-origin-when-cross-origin\`\n- **Lộ trình rollout an toàn:** (1) Bật \`Content-Security-Policy-Report-Only\` 2 tuần thu thập báo cáo thiếu nguồn rồi mới bật \`Content-Security-Policy\`. (2) Bật HSTS \`max-age=300\` kiểm tra toàn bộ subdomain trước khi nâng lên \`31536000\`.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nếu một trang web đã đặt `X-Frame-Options: DENY`, nhưng đối tác thanh toán cần nhúng 1 trang `/checkout-widget` của bạn vào `<iframe>` của đúng họ (`https://partner.vn`), bạn xử lý thế nào?',
      expectedPoints: 'Bỏ `X-Frame-Options: DENY` riêng cho route `/checkout-widget` (vì `ALLOW-FROM` đã bị trình duyệt hiện đại bỏ) và thay bằng chỉ thị CSP chuẩn **`Content-Security-Policy: frame-ancestors https://partner.vn`** — chỉ cho phép DUY NHẤT `partner.vn` nhúng route đó, còn mọi trang khác của website vẫn giữ `frame-ancestors \'none\'`.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Với một API thuần trả về JSON (`api.shop.vn`, không hề trả HTML), những Security Header nào vẫn nên giữ?',
      expectedPoints: 'Vẫn bắt buộc giữ **`Strict-Transport-Security`** (ép HTTPS), **`X-Content-Type-Options: nosniff`** (tránh trình duyệt hiểu nhầm JSON lỗi là HTML chứa XSS), **`Content-Security-Policy: default-src \'none\'; frame-ancestors \'none\'`**, và `Cache-Control: no-store` cho dữ liệu nhạy cảm.',
    },
  ],
};
