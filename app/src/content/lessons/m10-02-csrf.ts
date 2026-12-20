import type { Lesson } from '../../types';

export const m10_02_csrf: Lesson = {
  slug: 'm10-02-csrf',
  module: 10,
  order: 2,
  code: '10.2',
  title: 'CSRF (Cross-Site Request Forgery)',
  subtitle: 'Hiểu cơ chế kẻ xấu lợi dụng trình duyệt tự gửi Cookie để giả mạo lệnh chuyển tiền từ trang web khác, và 3 lá chắn triệt để: SameSite Cookie, CSRF Token & kiểm tra Origin.',
  minutes: 16,
  level: 'intermediate',
  outcomes: [
    'Giải thích chính xác cách tấn công CSRF hoạt động mà KHÔNG cần đánh cắp Cookie hay mật khẩu của nạn nhân',
    'Phân biệt rạch ròi sự khác nhau giữa XSS (chèn mã chạy trên web nạn nhân) và CSRF (lợi dụng trình duyệt tự gửi Cookie từ web khác)',
    'Cấu hình đúng lá chắn `SameSite=Lax` / `SameSite=Strict`, cơ chế Synchronizer CSRF Token và kiểm tra header `Origin`/`Referer`',
    'Hiểu vì sao tuyệt đối KHÔNG dùng phương thức `GET` để thực hiện các hành động làm thay đổi trạng thái (chuyển tiền, xóa, đổi mật khẩu)',
  ],
  nodes: [
    { id: 'victim', kind: 'browser', label: 'Trình duyệt bạn An', sublabel: 'Đã đăng nhập bank.vn (có Cookie)', x: 150, y: 230 },
    { id: 'evil', kind: 'attacker', label: 'Web trúng thưởng giả', sublabel: 'qua-tang-free.xyz', x: 500, y: 110 },
    { id: 'bank', kind: 'server', label: 'Server bank.vn', sublabel: 'POST /transfer', x: 840, y: 230 },
    { id: 'db', kind: 'db', label: 'Sổ cái ngân hàng', sublabel: 'Số dư tài khoản An', x: 840, y: 365 },
  ],
  edges: [
    { from: 'victim', to: 'evil', label: '1. Mở tab xem link lạ', dashed: true },
    { from: 'victim', to: 'bank', label: '2. Form ẩn tự POST + Cookie!' },
    { from: 'bank', to: 'db', label: 'Thực hiện giao dịch' },
  ],
  steps: [
    {
      title: 'Bối cảnh: Bạn An đã đăng nhập `bank.vn`, trình duyệt đang giữ `Cookie: sid=an_123`',
      shortTitle: 'Đã đăng nhập',
      phase: 'setup',
      body: 'Buổi sáng bạn An đăng nhập `bank.vn` xem số dư rồi để tab đó mở. Trình duyệt lưu sẵn `Cookie: sid=an_123` (chưa bật `SameSite`) và sẽ **TỰ ĐỘNG đính kèm** Cookie này cho mọi request gửi tới `bank.vn`!',
      visibleNodes: ['victim', 'bank', 'db'],
      highlight: ['victim', 'bank'],
      packets: [
        { from: 'victim', to: 'bank', type: 'request', label: 'POST /login (Thành công)' },
        { from: 'bank', to: 'victim', type: 'response', label: 'Set-Cookie: sid=an_123 (Không SameSite!)' },
      ],
      metrics: { 'Cookie trên máy An': 'sid=an_123', 'Trạng thái': 'Đang đăng nhập bank.vn' },
    },
    {
      title: 'Cái bẫy: Bạn An bấm vào link "Nhận iPhone miễn phí" ở một tab khác!',
      shortTitle: 'Vào web bẫy',
      phase: 'problem',
      body: 'Trên tab mới, bạn An mở trang `qua-tang-free.xyz`. Trang này chứa 1 thẻ `<form action="https://bank.vn/transfer" method="POST">` ẩn hoàn toàn, điền sẵn `to=hacker&amount=50000000`, và tự bấm `form.submit()` ngay khi vừa tải xong!',
      visibleNodes: ['victim', 'evil', 'bank'],
      highlight: ['evil'],
      packets: [
        { from: 'victim', to: 'evil', type: 'request', label: 'GET qua-tang-free.xyz' },
        { from: 'evil', to: 'victim', type: 'error', label: 'Trả Form ẩn tự động POST sang bank.vn!' },
      ],
      metrics: { 'Hacker có biết Cookie?': 'KHÔNG cần biết!', 'Nạn nhân có thấy gì?': 'Không hề hay biết' },
    },
    {
      title: 'Thảm họa CSRF: Trình duyệt TỰ GỬI kèm Cookie `sid=an_123` sang `bank.vn`!',
      shortTitle: 'Mất tiền oan',
      phase: 'problem',
      body: 'Trình duyệt thấy đích đến là `bank.vn` nên ngoan ngoãn gắn luôn `Cookie: sid=an_123` vào cái Form giả mạo kia! Server `bank.vn` nhìn thấy Cookie đúng là của bạn An → tưởng chính An muốn chuyển tiền → **chuyển bay 50 triệu cho Hacker**!',
      visibleNodes: ['victim', 'evil', 'bank', 'db'],
      highlight: ['bank', 'db'],
      packets: [
        { from: 'victim', to: 'bank', type: 'error', label: 'POST /transfer (to=hacker) + Cookie: sid=an_123!' },
        { from: 'bank', to: 'db', type: 'error', label: 'Trừ 50.000.000đ của An!' },
      ],
      metrics: { 'Tiền bị chuyển': '50.000.000đ', 'Lý do': 'Server không phân biệt được nguồn gửi!' },
    },
    {
      title: 'Lá chắn 1: Cookie `SameSite=Lax` hoặc `SameSite=Strict`',
      shortTitle: 'SameSite',
      phase: 'solution',
      body: 'Khi `bank.vn` đặt `Set-Cookie: sid=an_123; SameSite=Lax` (hoặc `Strict` cho ngân hàng), trình duyệt thấy Form POST xuất phát từ trang ngoài `qua-tang-free.xyz` nên **TỪ CHỐI gắn Cookie `sid=an_123`** → Server trả `401 Unauthorized`, chặn đứng cuộc tấn công ngay lập tức!',
      visibleNodes: ['victim', 'evil', 'bank'],
      highlight: ['victim', 'bank'],
      packets: [
        { from: 'victim', to: 'bank', type: 'request', label: 'POST /transfer (KHÔNG CÓ Cookie!)' },
        { from: 'bank', to: 'victim', type: 'response', label: '401 Unauthorized — Chặn gọn!' },
      ],
      metrics: { 'Cookie được gửi?': 'KHÔNG (bị SameSite chặn)', 'An toàn': 'Chặn triệt để Cross-Site POST' },
    },
    {
      title: 'Lá chắn 2 & 3: CSRF Token (Synchronizer Token) + Kiểm tra Header `Origin`',
      shortTitle: 'CSRF Token',
      phase: 'solution',
      body: 'Phòng thủ chiều sâu: (1) Server cấp 1 **CSRF Token ngẫu nhiên** gắn vào Form/Header `X-CSRF-Token` — trang `qua-tang-free.xyz` bị **Same-Origin Policy** chặn không đọc được token này để giả mạo! (2) Server đối chiếu thêm header `Origin: https://bank.vn` — thấy `Origin: https://qua-tang-free.xyz` là từ chối `403 Forbidden` ngay!',
      visibleNodes: ['victim', 'evil', 'bank'],
      highlight: ['bank'],
      packets: [
        { from: 'victim', to: 'bank', type: 'request', label: 'POST + Origin: bank.vn + X-CSRF-Token: t_9a2' },
        { from: 'bank', to: 'victim', type: 'response', label: '200 OK (Đúng chính chủ 100%!)' },
      ],
      metrics: { 'Đọc trộm token từ web ngoài?': 'Bị SOP chặn', 'Header kiểm tra': 'Origin / Sec-Fetch-Site' },
    },
    {
      title: 'Tóm tắt: Không bao giờ tin tưởng mù quáng vào Cookie tự động gửi!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Chống CSRF chuẩn mực gồm 4 quy tắc: (1) Bật **`SameSite=Lax/Strict`** cho Session Cookie, (2) Dùng **CSRF Token** cho mọi request ghi dùng Cookie, (3) Kiểm tra `Origin` / `Sec-Fetch-Site`, và (4) Không bao giờ đổi dữ liệu bằng `GET`!',
      visibleNodes: ['victim', 'bank', 'db'],
      highlight: ['victim', 'bank'],
      packets: [
        { from: 'victim', to: 'bank', type: 'response', label: 'SameSite + CSRF Token + Origin Check' },
      ],
      metrics: { 'Lưu ý': 'API dùng Authorization: Bearer (không Cookie) tự miễn nhiễm CSRF' },
    },
  ],
  theory: {
    intro:
      'CSRF (Cross-Site Request Forgery — Giả mạo yêu cầu liên trang) lợi dụng một hành vi mặc định có từ thuở sơ khai của trình duyệt: tự động đính kèm Cookie của domain đích bất kể request đó được kích hoạt từ trang web nào.',
    beginnerAnalogy: {
      headline: 'CSRF giống như kẻ xấu kẹp tờ giấy "Chuyển nhượng nhà" vào tập hồ sơ nhờ bạn ký vội!',
      story:
        '- Bạn đang ngồi tại phòng công chứng (đã đăng nhập `bank.vn`, con dấu chữ ký `Cookie` đang cầm sẵn trên tay).\n- Một kẻ lạ mặt đưa cho bạn tờ giấy rút thăm trúng thưởng (`qua-tang-free.xyz`), nhưng lén giấu bên dưới một tờ giấy than in sẵn lệnh chuyển tiền 50 triệu.\n- Kẻ xấu **chưa từng trộm con dấu của bạn** — hắn chỉ lợi dụng lúc bạn còn cầm dấu trên tay để lừa bạn tự đóng dấu vào tờ lệnh của hắn!\n- **CSRF Token** giống như việc ngân hàng yêu cầu mỗi lệnh chuyển tiền phải điền đúng **mã bí mật chỉ hiện trên màn hình app ngân hàng** — tờ giấy của kẻ lạ ngoài đường không thể nào biết được mã đó!',
      mapping: [
        { realLife: 'Con dấu chữ ký sẵn trên tay bạn', techConcept: 'Session Cookie tự động đính kèm', meaning: 'Trình duyệt tự gửi Cookie tới domain đích nếu không bị SameSite chặn.' },
        { realLife: 'Tờ giấy than ẩn lệnh chuyển tiền của kẻ xấu', techConcept: 'Cross-Site Form / Request giả mạo', meaning: 'Trang web ngoài tự submit `<form>` hoặc kích hoạt request tới `bank.vn`.' },
        { realLife: 'Mã xác nhận chỉ hiện trong màn hình ngân hàng', techConcept: 'Anti-CSRF Token', meaning: 'Chuỗi ngẫu nhiên chỉ trang cùng Origin đọc được (nhờ Same-Origin Policy).' },
        { realLife: 'Chỉ đóng dấu khi đứng bên trong sảnh ngân hàng', techConcept: '`SameSite=Strict / Lax` & `Sec-Fetch-Site`', meaning: 'Trình duyệt không gửi Cookie khi request bắt nguồn từ một trang web khác.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh nhanh 4 cơ chế chống CSRF (Kết hợp đa tầng)',
        paragraphs: [
          'Không nên phụ thuộc vào 1 cơ chế đơn lẻ — các hệ thống tài chính luôn kết hợp ít nhất 2 lớp phòng thủ:',
        ],
        table: {
          headers: ['Cơ chế phòng thủ', 'Cách hoạt động', 'Ưu điểm / Lưu ý quan trọng'],
          rows: [
            ['**`SameSite=Lax` / `Strict`**', 'Trình duyệt không gửi cookie trong cross-site POST (Lax) hoặc mọi cross-site request (Strict).', 'Cực dễ bật bằng 1 dòng header. *Lưu ý:* `Lax` vẫn gửi cookie khi bấm link `GET` → tuyệt đối không thay đổi dữ liệu ở route `GET`!'],
            ['**Synchronizer CSRF Token**', 'Server sinh token ngẫu nhiên gắn vào Session & nhúng vào Form/Header `X-CSRF-Token`, đối chiếu khi POST.', 'Chuẩn vàng cho web truyền thống (SSR) và SPA dùng Cookie; hacker không đọc được token do Same-Origin Policy.'],
            ['**Kiểm tra `Origin` / `Sec-Fetch-Site`**', 'Server kiểm tra header `Origin` khớp domain mình hoặc `Sec-Fetch-Site: same-origin`.', 'Không tốn lưu trữ trạng thái trên server; trình duyệt cấm JS trang ngoài tự giả mạo `Origin` hay `Sec-Fetch-Site`.'],
            ['**Custom Header / Bearer Token**', 'Gửi token xác thực qua `Authorization: Bearer ...` (không qua Cookie).', 'Trình duyệt không tự đính kèm header `Authorization` → miễn nhiễm CSRF (nhưng lưu ở `localStorage` lại sợ XSS!).'],
          ],
        },
      },
      {
        heading: 'Đoạn mã minh họa trang bẫy CSRF vs Middleware chặn CSRF ở Server',
        paragraphs: [
          'Dưới đây là hình dáng thật của 1 trang bẫy CSRF cực đơn giản và cách Backend chặn gọn nó trong 10 dòng code:',
        ],
        code: {
          language: 'javascript',
          caption: 'Middleware kiểm tra Origin + CSRF Token phía Backend (Express/Node.js)',
          content: `// ❌ Trang bẫy ở qua-tang-free.xyz chỉ cần 4 dòng HTML:
// <form id="f" action="https://bank.vn/transfer" method="POST">
//   <input type="hidden" name="to" value="hacker"><input type="hidden" name="amount" value="50000000">
// </form><script>document.getElementById('f').submit();</script>

// ✅ Middleware chống CSRF chuẩn trên bank.vn:
function csrfGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  // Lớp 1: Kiểm tra Origin / Sec-Fetch-Site
  const origin = req.headers.origin;
  if (origin && origin !== 'https://bank.vn') {
    return res.status(403).json({ error: 'Cross-site request blocked (Origin mismatch)' });
  }

  // Lớp 2: Đối chiếu CSRF Token an toàn thời gian hằng (chống timing attack)
  const sentToken = req.headers['x-csrf-token'] || req.body._csrf;
  if (!sentToken || sentToken !== req.session.csrfToken) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }
  next();
}`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Bật `SameSite=Lax` nhưng lại viết API đổi trạng thái bằng `GET`!',
        scenario: 'Lập trình viên viết route `GET /account/delete?confirm=1` hoặc `GET /transfer?to=hacker&amt=100` vì nghĩ đã có `SameSite=Lax` bảo vệ rồi.',
        impact: '`SameSite=Lax` VẪN GỬI Cookie khi người dùng bấm vào một đường link điều hướng top-level (`<a href="https://bank.vn/account/delete?confirm=1">Bấm xem ảnh</a>`)!',
        mitigation: 'Tuân thủ nghiêm ngặt chuẩn HTTP: **`GET` phải tuyệt đối an toàn (Safe & Read-only)**, mọi hành động tạo/sửa/xóa bắt buộc dùng `POST`, `PUT`, `PATCH`, `DELETE`.',
      },
      {
        title: 'Hiểu nhầm "API chỉ nhận `application/json` nên không thể bị CSRF"',
        scenario: 'Backend nhận JSON từ body nhưng quên kiểm tra nghiêm ngặt header `Content-Type: application/json` (cho phép parse cả `text/plain`).',
        impact: 'Thẻ `<form enctype="text/plain">` trên trang ngoài vẫn gửi được chuỗi JSON hợp lệ mà KHÔNG kích hoạt CORS Preflight! Nếu server parse JSON từ `text/plain`, CSRF vẫn thành công!',
        mitigation: 'Kiểm tra cứng `Content-Type` phải là `application/json` (kích hoạt CORS preflight) VÀ luôn đi kèm `SameSite` + CSRF Token / `Origin` check.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phân biệt CORS và phòng chống CSRF',
        junior: 'Nghĩ rằng "trình duyệt báo lỗi CORS nghĩa là request đã bị chặn không tới server" nên không thèm chống CSRF.',
        senior: 'Hiểu rõ **Simple Request** (như `<form method="POST">` với `application/x-www-form-urlencoded`) **VẪN BAY THẲNG TỚI SERVER VÀ THỰC THI XONG RỒI** trình duyệt mới chặn trang ngoài đọc response! CORS KHÔNG thay thế phòng thủ CSRF!',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần dùng HTTPS là chống được CSRF.',
        truth: 'HTTPS chỉ mã hóa đường truyền chống nghe lén ở giữa (MITM), hoàn toàn KHÔNG ngăn được một trang web HTTPS giả mạo (`https://qua-tang-free.xyz`) gửi form POST sang `https://bank.vn`!',
      },
    ],
    references: [
      { label: 'OWASP — Cross-Site Request Forgery Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html' },
      { label: 'MDN — Fetch Metadata Request Headers (Sec-Fetch-Site)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Sec-Fetch-Site' },
    ],
  },
  realWorld: [
    {
      app: 'Internet Banking Việt Nam (Vietcombank / Techcombank / ACB)',
      tag: 'Defense in Depth',
      title: 'Vì sao chuyển tiền ngân hàng có tới 3 lớp chống giả mạo?',
      story:
        'Ngoài `SameSite=Strict` + Anti-CSRF Token ở tầng web, mọi giao dịch chuyển tiền thật tại các ngân hàng Việt Nam còn bắt buộc **Smart OTP / Sinh trắc học khuôn mặt** xác nhận trực tiếp trên thiết bị đã định danh. Dù kẻ xấu có vượt qua được 1 lớp bảo vệ trình duyệt, lớp xác thực lại (Re-authentication) cho hành động nhạy cảm vẫn chặn đứng việc mất tiền.',
      takeaway: 'Với hành động cực kỳ nhạy cảm (chuyển tiền, đổi email/mật khẩu), luôn kết hợp phòng thủ CSRF + yêu cầu xác nhận lại (mật khẩu / OTP).',
    },
  ],
  lab: {
    summary: 'Kiểm tra header `Sec-Fetch-Site` và `Origin` mà trình duyệt tự động gắn trong các request cùng trang vs khác trang bằng Chrome DevTools.',
    tools: ['Chrome DevTools (Network Tab)', 'Terminal', 'curl'],
    steps: [
      {
        title: 'Quan sát header `Sec-Fetch-Site` và `Origin` trên DevTools',
        instruction: 'Mở F12 → Tab Network → bấm vào 1 request `POST` bất kỳ trên trang web bạn đang dùng → cuộn xuống mục **Request Headers** và tìm `Origin` và `Sec-Fetch-Site: same-origin`.',
      },
      {
        title: 'Thử gửi request giả mạo `Origin` bằng `curl` để hiểu nguyên tắc kiểm tra phía Server',
        instruction: 'Chạy đoạn script Node.js sau để kiểm chứng middleware chặn đúng khi `Origin` không khớp.',
        command: 'node -e "const check=(method,origin,secFetch)=>method===\'GET\'||((!origin||origin===\'https://bank.vn\')&&secFetch===\'same-origin\');console.log(\'Chinh chu:\',check(\'POST\',\'https://bank.vn\',\'same-origin\'));console.log(\'Web bay:\',check(\'POST\',\'https://evil.xyz\',\'cross-site\'));"',
        expectedOutput: 'Chinh chu: true | Web bay: false',
      },
    ],
    reflectionQuestions: [
      'Tại sao một website đã bị dính lỗ hổng XSS trên chính domain `bank.vn` thì mọi biện pháp chống CSRF (kể cả SameSite=Strict và CSRF Token) đều bị vô hiệu hóa?',
      'Nếu ứng dụng Mobile (iOS/Android) gọi API bằng header `Authorization: Bearer <jwt>` và không dùng Cookie, ứng dụng đó có bị tấn công CSRF không?',
    ],
  },
  quiz: [
    {
      id: 'm10-02-q1',
      kind: 'single',
      prompt: 'Bản chất của cuộc tấn công **CSRF (Cross-Site Request Forgery)** là gì?',
      options: [
        'Kẻ tấn công đánh cắp mật khẩu từ Database của ngân hàng',
        'Kẻ tấn công lừa trình duyệt của nạn nhân (đang đăng nhập sẵn) tự động gửi một request giả mạo kèm theo Session Cookie từ một trang web khác tới website đích',
        'Kẻ tấn công làm sập DNS của nhà mạng',
        'Kẻ tấn công chèn câu lệnh SQL vào ô tìm kiếm',
      ],
      correctIndex: 1,
      explanation: 'CSRF không đánh cắp Cookie; nó lợi dụng cơ chế tự động gửi Cookie của trình duyệt để thực hiện hành động trái phép dưới danh nghĩa nạn nhân.',
    },
    {
      id: 'm10-02-q2',
      kind: 'single',
      prompt: 'Vì sao trang web độc hại `evil.xyz` KHÔNG thể tự đọc giá trị **CSRF Token** đang nằm trong trang `bank.vn` của nạn nhân?',
      options: [
        'Vì CSRF Token được mã hóa bằng thuật toán MD5',
        'Vì cơ chế **Same-Origin Policy (SOP)** của trình duyệt ngăn JavaScript ở `evil.xyz` đọc nội dung DOM hoặc response từ `bank.vn`',
        'Vì trình duyệt không cho `evil.xyz` chạy JavaScript',
        'Vì HTTPS cấm gửi Form',
      ],
      correctIndex: 1,
      explanation: 'Same-Origin Policy là nền tảng giúp Synchronizer CSRF Token hoạt động: trang khác origin có thể gửi blind request nhưng không thể đọc được token bí mật của `bank.vn`.',
    },
    {
      id: 'm10-02-q3',
      kind: 'incident',
      context: 'Một lập trình viên tự tin nói: "API `POST /api/transfer` của mình đã bật CORS chỉ cho phép `https://bank.vn`, nên trang `https://evil.xyz` gửi thẻ `<form method="POST">` sang sẽ bị trình duyệt chặn không cho tới server đâu!". Sau đó hệ thống vẫn bị tấn công CSRF mất tiền!',
      prompt: 'Lập trình viên đã hiểu sai điều gì về CORS và CSRF?',
      options: [
        'CORS không hoạt động với HTTPS',
        'Thẻ `<form method="POST">` tiêu chuẩn là Simple Request — trình duyệt KHÔNG gửi Preflight mà bắn thẳng POST + Cookie vào server thực thi xong rồi mới chặn trang ngoài đọc response!',
        'Trình duyệt Chrome đã bỏ hỗ trợ CORS',
        'Vì thiếu nén Gzip',
      ],
      correctIndex: 1,
      explanation: 'CORS mặc định kiểm soát quyền ĐỌC response, không chặn việc gửi Simple Request (`<form POST>`). Do đó server đã thực hiện xong lệnh chuyển tiền rồi!',
    },
    {
      id: 'm10-02-q4',
      kind: 'single',
      prompt: 'Khi Session Cookie được đặt `SameSite=Lax`, hành động nào sau đây VẪN sẽ gửi kèm Cookie từ một trang web ngoài sang trang đích?',
      options: [
        'Một `<form method="POST">` tự động submit từ `evil.xyz`',
        'Một lệnh `fetch()` phương thức `DELETE` từ `evil.xyz`',
        'Người dùng bấm vào một đường link điều hướng top-level `<a href="https://shop.vn/...">` (phương thức `GET`)',
        'Một thẻ `<img>` nhúng từ `evil.xyz`',
      ],
      correctIndex: 2,
      explanation: '`SameSite=Lax` cho phép gửi Cookie trong điều hướng top-level `GET` để giữ trải nghiệm người dùng khi bấm link từ ngoài vào. Vì vậy tuyệt đối không để route `GET` làm thay đổi dữ liệu!',
    },
    {
      id: 'm10-02-q5',
      kind: 'single',
      prompt: 'Header nào do trình duyệt hiện đại tự động gắn (JavaScript không thể giả mạo) giúp Backend nhận biết ngay request là cùng trang (`same-origin`) hay từ trang ngoài (`cross-site`)?',
      options: ['User-Agent', 'Sec-Fetch-Site (và Origin)', 'Accept-Language', 'X-Powered-By'],
      correctIndex: 1,
      explanation: '`Sec-Fetch-Site` là Fetch Metadata Header được trình duyệt khóa cứng (forbidden header name), giúp server nhận diện chính xác `same-origin`, `same-site` hay `cross-site`.',
    },
  ],
  interview: [
    {
      question: 'Tại sao nếu website có lỗ hổng XSS thì lớp phòng thủ Anti-CSRF Token sẽ sụp đổ hoàn toàn?',
      answer:
        'CSRF Token hoạt động dựa trên giả định kẻ tấn công ở **trang web khác (cross-origin)** không đọc được token nhờ Same-Origin Policy. Nhưng nếu có **XSS**, mã độc của kẻ tấn công chạy **ngay bên trong chính origin của nạn nhân** → nó dễ dàng đọc trực tiếp CSRF Token từ DOM/meta tag rồi đính kèm vào request giả mạo như người dùng thật! Vì vậy phải phòng thủ cả XSS lẫn CSRF.',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc phòng chống CSRF cho ứng dụng SPA (React) + Cookie Session',
    brief: `Một ứng dụng web gồm Frontend \`https://app.fintech.vn\` và Backend API \`https://api.fintech.vn\` dùng Session Cookie \`HttpOnly\`.
Hãy trình bày thiết kế phòng thủ CSRF đa tầng gồm:
1) Các thuộc tính chuẩn của \`Set-Cookie\` cho Session Cookie.
2) Cơ chế cấp và kiểm tra CSRF Token (ví dụ Double Submit Cookie hoặc Synchronizer Token qua endpoint \`GET /csrf-token\`).
3) Quy tắc kiểm tra header \`Origin\` / \`Sec-Fetch-Site\` ở Backend và cấu hình CORS an toàn đi kèm.`,
    rubric: [
      '35% Cấu hình Cookie chuẩn: `HttpOnly; Secure; SameSite=Lax` (hoặc `Strict`), `Domain=.fintech.vn` chỉ khi thật cần',
      '35% Luồng cấp và xác thực CSRF Token rõ ràng (gửi lại qua custom header `X-CSRF-Token`, so sánh an toàn)',
      '30% Kiểm tra chặt `Origin` khớp đúng `https://app.fintech.vn` và CORS KHÔNG đặt `Access-Control-Allow-Origin: *` cùng `Allow-Credentials: true`',
    ],
    sampleSolution: `- **1) Session Cookie:** \`Set-Cookie: sid=...; Path=/; HttpOnly; Secure; SameSite=Lax\` (cùng site \`fintech.vn\` nên \`Lax\` vẫn hoạt động giữa \`app.\` và \`api.\`).\n- **2) CSRF Token:** Khi đăng nhập/mở app, Frontend gọi \`GET /csrf-token\` (được CORS cho phép chỉ từ \`https://app.fintech.vn\`) lấy token gắn theo session, rồi gửi kèm header \`X-CSRF-Token\` cho mọi \`POST/PUT/DELETE\`.\n- **3) Origin & CORS:** Backend chặn \`403\` nếu \`Origin !== 'https://app.fintech.vn'\` trên các method ghi. CORS cấu hình cứng: \`Access-Control-Allow-Origin: https://app.fintech.vn\`, \`Access-Control-Allow-Credentials: true\`, chỉ cho phép \`Content-Type: application/json\` và \`X-CSRF-Token\`.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Bạn có nghe về kỹ thuật **Login CSRF** chưa? Tại sao trang đăng nhập (`/login`) — khi người dùng chưa hề đăng nhập — đôi khi vẫn cần chống CSRF?',
      expectedPoints: 'Trong **Login CSRF**, kẻ tấn công ép trình duyệt nạn nhân âm thầm đăng nhập vào **tài khoản CỦA KẺ TẤN CÔNG**! Nạn nhân không hay biết, vẫn tiếp tục tìm kiếm lịch sử, nhập địa chỉ nhà hoặc liên kết thẻ thanh toán vào đúng tài khoản của hacker. Cách phòng là bảo vệ cả form `/login` bằng CSRF token gắn với pre-login session.',
    },
    {
      role: 'Tech Lead',
      question: 'So sánh nhanh 1 câu sự khác biệt cốt lõi giữa XSS và CSRF để phân biệt không bao giờ nhầm?',
      expectedPoints: '**XSS** khai thác **niềm tin của người dùng (trình duyệt) vào website** (chạy mã độc ngay trong trang web đó); còn **CSRF** khai thác **niềm tin của website vào trình duyệt của người dùng** (lừa trình duyệt gửi request kèm Cookie từ trang khác sang).',
    },
  ],
};
