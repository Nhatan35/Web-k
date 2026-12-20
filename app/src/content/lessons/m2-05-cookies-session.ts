import type { Lesson } from '../../types';

export const m2_05_cookies_session: Lesson = {
  slug: 'm2-05-cookies-session',
  module: 2,
  order: 5,
  code: '2.5',
  title: 'Cookies & Session — làm sao web nhớ bạn đã đăng nhập?',
  subtitle: 'Hiểu cơ chế Set-Cookie ↔ Cookie, cách lưu Session trên server và 3 lá chắn bảo mật bắt buộc: HttpOnly, Secure, SameSite.',
  minutes: 15,
  level: 'intermediate',
  simulator: 'cookie-inspector',
  outcomes: [
    'Giải thích vòng đời đăng nhập bằng Cookie + Session phía server',
    'Hiểu chính xác tác dụng của 3 cờ bảo mật: HttpOnly, Secure và SameSite (Strict/Lax/None)',
    'Phân biệt First-party Cookie (đăng nhập) và Third-party Cookie (theo dõi quảng cáo)',
    'Tự chạy được server đăng nhập bằng Session trong Node.js',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'Hộp lưu Cookie', x: 170, y: 230 },
    { id: 'server', kind: 'server', label: 'Web Server', sublabel: 'Cấp Set-Cookie', x: 520, y: 230 },
    { id: 'redis', kind: 'cache', label: 'Session Store', sublabel: 'sid → userId: An', x: 840, y: 230 },
  ],
  edges: [
    { from: 'browser', to: 'server', label: 'Cookie / Set-Cookie' },
    { from: 'server', to: 'redis', label: 'Lưu / Tra Session' },
  ],
  steps: [
    {
      title: 'Vấn đề: HTTP bị "mất trí nhớ" — bấm sang trang giỏ hàng là bị bắt đăng nhập lại!',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Vì `HTTP` là `Stateless`, ngay sau khi bạn gửi mật khẩu đăng nhập thành công, sang cú bấm chuột tiếp theo Server lại quên sạch bạn là ai.',
      visibleNodes: ['browser', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'POST /login (đúng pass!)' },
        { from: 'browser', to: 'server', type: 'request', label: 'GET /orders' },
        { from: 'server', to: 'browser', type: 'error', label: '401 — Bạn là ai?' },
      ],
      metrics: { 'Trạng thái': 'Bị đá ra màn login' },
    },
    {
      title: 'Bước 1: Đăng nhập xong, Server tạo Session & phát thẻ `Set-Cookie`',
      shortTitle: 'Set-Cookie',
      phase: 'solution',
      body: 'Server sinh 1 mã ngẫu nhiên khó đoán (`sid=s_9f82a1`), lưu vào `Session Store` (Redis): `s_9f82a1 → user An`, rồi gửi về header `Set-Cookie: sid=s_9f82a1; HttpOnly; Secure; SameSite=Lax`.',
      visibleNodes: ['browser', 'server', 'redis'],
      highlight: ['server', 'redis'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'POST /login' },
        { from: 'server', to: 'redis', type: 'event', label: 'SET s_9f82a1 = An' },
        { from: 'server', to: 'browser', type: 'response', label: 'Set-Cookie: sid=s_9f82a1' },
      ],
      metrics: { 'Lưu trên trình duyệt': 'Chỉ 1 mã ngẫu nhiên', 'Dữ liệu thật': 'Nằm ở Server/Redis' },
    },
    {
      title: 'Bước 2: Mọi lần sau, trình duyệt TỰ ĐỘNG đính kèm Cookie!',
      shortTitle: 'Tự gửi Cookie',
      phase: 'solution',
      body: 'Ở mọi request tiếp theo tới cùng tên miền, trình duyệt tự gắn header `Cookie: sid=s_9f82a1`. Server lấy mã đó tra Redis thấy ngay `"Đây là bạn An!"` và trả về đúng đơn hàng của An.',
      visibleNodes: ['browser', 'server', 'redis'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET /orders + Cookie: sid=s_9f82a1' },
        { from: 'server', to: 'redis', type: 'request', label: 'GET s_9f82a1 → An' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK (Đơn hàng của An)' },
      ],
      metrics: { 'Đóng tab mở lại': 'Vẫn còn đăng nhập (nhờ Max-Age)' },
    },
    {
      title: '3 lá chắn bảo mật sống còn của Cookie',
      shortTitle: '3 lá chắn',
      phase: 'solution',
      body: '**`HttpOnly`** chặn JavaScript đọc trộm Cookie (chống XSS). **`Secure`** chỉ gửi Cookie qua HTTPS (chống nghe lén Wi-Fi). **`SameSite=Lax`** chặn web lừa đảo tự gửi form kèm Cookie của bạn (chống CSRF).',
      visibleNodes: ['browser', 'server'],
      highlight: ['browser'],
      packets: [{ from: 'server', to: 'browser', type: 'response', label: 'HttpOnly; Secure; SameSite=Lax' }],
      metrics: { 'Chống XSS': 'HttpOnly', 'Chống nghe lén': 'Secure', 'Chống CSRF': 'SameSite' },
    },
    {
      title: 'Đăng xuất = Xóa Session khỏi Redis!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Ưu điểm lớn của Session + Cookie: khi bấm "Đăng xuất khỏi mọi thiết bị", Server chỉ cần xóa khóa `s_9f82a1` trong Redis là kẻ cầm trộm cookie lập tức bị đá văng ngay trong 1 mili-giây!',
      visibleNodes: ['browser', 'server', 'redis'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'POST /logout' },
        { from: 'server', to: 'redis', type: 'error', label: 'DEL s_9f82a1 (Thu hồi ngay!)' },
      ],
      metrics: { 'Thử ngay': 'Cookie Inspector ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Cookie là phát minh nhỏ bé (tối đa chỉ ~4 KB) nhưng giữ vai trò trụ cột cho đăng nhập, giỏ hàng và bảo mật trên toàn bộ Internet hiện đại.',
    beginnerAnalogy: {
      headline: 'Cookie & Session giống hệt chiếc "Thẻ gửi xe" ở trung tâm thương mại!',
      story:
        '- Khi bạn lái xe vào bãi (Đăng nhập thành công), bảo vệ cất chiếc xe của bạn vào bãi riêng (`Session Store` trên Server) rồi phát cho bạn một **chiếc thẻ nhựa chỉ in 1 dãy số ngẫu nhiên `s_9f82a1`** (`Cookie`).\n- Chiếc thẻ nhựa KHÔNG chứa cả chiếc xe, cũng không ghi mật khẩu hay số dư tài khoản của bạn — nó chỉ là **mã số để đối chiếu**!\n- Mỗi lần bạn quay lại quầy, bạn chìa chiếc thẻ `s_9f82a1` ra → bảo vệ tra sổ biết ngay đúng xe của bạn.\n- Còn 3 lá chắn bảo mật?\n  - **`HttpOnly`** = dán băng keo trong chống máy ảnh chụp trộm mã vạch trên thẻ.\n  - **`Secure`** = chỉ cho phép đưa thẻ trong phòng kín có cửa khóa (HTTPS), tuyệt đối không giơ thẻ giữa đường.\n  - **`SameSite`** = chỉ xuất trình thẻ khi chính bạn tự đi vào bãi xe, không đưa thẻ nếu bị kẻ lạ ngoài đường lừa kéo tay!',
      mapping: [
        { realLife: 'Thẻ gửi xe in mã số ngẫu nhiên trên tay bạn', techConcept: '`Cookie` (`sid=s_9f82a1`)', meaning: 'Mẩu chữ nhỏ lưu trên trình duyệt, tự động gửi lên server ở mỗi request.' },
        { realLife: 'Bãi giữ xe & sổ ghi "thẻ #9f82a1 = anh An"', techConcept: 'Session (lưu ở Redis/DB)', meaning: 'Thông tin thật về người dùng được giữ an toàn phía máy chủ.' },
        { realLife: 'Chống người lạ đọc trộm mã thẻ bằng script', techConcept: '`HttpOnly`', meaning: 'JavaScript không đọc được `document.cookie`, chống mất phiên khi bị XSS.' },
        { realLife: 'Chống bị lừa chìa thẻ từ trang web khác', techConcept: '`SameSite=Lax / Strict`', meaning: 'Chặn trình duyệt tự đính kèm cookie trong các POST request từ website lừa đảo (CSRF).' },
      ],
    },
    sections: [
      {
        heading: 'So sánh đầy đủ 6 thuộc tính của Set-Cookie (RFC 6265)',
        paragraphs: ['Mỗi thuộc tính kiểm soát một khía cạnh khác nhau về phạm vi, tuổi thọ và bảo mật của Cookie:'],
        table: {
          headers: ['Thuộc tính', 'Tác dụng', 'Giá trị khuyên dùng cho Session'],
          rows: [
            ['`HttpOnly`', 'Chặn `document.cookie` từ JS', '**Bắt buộc bật**'],
            ['`Secure`', 'Chỉ gửi qua kết nối `https://`', '**Bắt buộc bật** trên production'],
            ['`SameSite`', 'Kiểm soát gửi cookie từ trang ngoài', '`Lax` (cân bằng UX & chống CSRF) hoặc `Strict` (ngân hàng)'],
            ['`Max-Age` / `Expires`', 'Tuổi thọ cookie (không đặt = xóa khi đóng trình duyệt)', 'Ví dụ `Max-Age=604800` (7 ngày)'],
            ['`Path`', 'Đường dẫn được gửi cookie', '`Path=/`'],
            ['`Domain`', 'Tên miền áp dụng (không đặt = chỉ đúng domain hiện tại — an toàn hơn!)', 'Bỏ trống trừ khi cần chia sẻ subdomain'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Session Fixation (Tấn công gắn sẵn mã Session)',
        scenario: 'Server giữ nguyên `sid` cũ trước khi đăng nhập cho phiên sau khi đăng nhập.',
        impact: 'Kẻ tấn công dụ nạn nhân dùng sẵn 1 mã `sid` biết trước; khi nạn nhân đăng nhập vào mã đó, kẻ tấn công cũng có quyền đăng nhập luôn!',
        mitigation: 'Bắt buộc **tạo mới hoàn toàn Session ID (regenerate)** ngay sau khi người dùng đăng nhập thành công.',
      },
      {
        title: 'Cookie quá 4 KB hoặc gửi kèm ảnh tĩnh làm phình mọi Request',
        scenario: 'Lưu cả dữ liệu giỏ hàng nặng 3 KB vào Cookie gắn trên domain gốc `shop.vn` (nơi phục vụ cả 50 tấm ảnh).',
        impact: 'Mỗi request tải 1 tấm ảnh nhỏ đều phải tải kèm 3 KB Cookie lên server (50 × 3 KB = 150 KB upload thừa mỗi trang)!',
        mitigation: 'Cookie chỉ lưu 1 ID ngắn (~32 byte) và đặt ảnh tĩnh lên domain CDN riêng (cookie-free domain) như `cdn.shop.vn`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Lưu gì vào trong Cookie?',
        junior: 'Lưu thẳng `user_id=5; is_admin=true` vào Cookie — khách chỉ cần mở DevTools sửa thành `is_admin=true` là chiếm quyền quản trị!',
        senior: 'Chỉ lưu một **Session ID ngẫu nhiên ≥ 128 bit** (không thể đoán) trong Cookie, còn toàn bộ quyền hạn (`is_admin`) luôn tra từ Session Store phía server.',
      },
    ],
    myths: [
      {
        myth: 'Cookie là phần mềm theo dõi/virus cài vào máy tính.',
        truth:
          'Cookie chỉ là **một dòng văn bản thuần** (tối đa 4 KB) lưu trong trình duyệt. Thứ khiến quảng cáo "đi theo" bạn là **Third-party Cookie** của các mạng quảng cáo nhúng trên nhiều website (và hiện các trình duyệt đang dần chặn loại này).',
      },
    ],
    references: [
      { label: 'RFC 6265 — HTTP State Management Mechanism (Cookies)', url: 'https://datatracker.ietf.org/doc/html/rfc6265' },
      { label: 'MDN — Using HTTP cookies', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Facebook',
      tag: 'Cookie bền bỉ',
      title: 'Tại sao tắt Chrome rồi hôm sau mở lại vẫn còn đăng nhập?',
      story:
        'Vì Cookie phiên của họ có thuộc tính `Max-Age` dài (ví dụ 30 ngày) nên trình duyệt lưu xuống ổ đĩa thay vì xóa khi đóng cửa sổ. Khi bạn bấm Đăng xuất, server xóa Session đó và gửi lại `Set-Cookie` với `Max-Age=0` để xóa sạch trên máy bạn.',
      takeaway: 'Không đặt `Max-Age` = Session Cookie (mất khi tắt trình duyệt); có `Max-Age` = Persistent Cookie.',
    },
  ],
  lab: {
    summary: 'Bật/tắt 3 lá chắn bảo mật trên **Cookie Inspector** phía trên để thử nghiệm tấn công XSS/CSRF trực tiếp, sau đó chạy server Session bằng Node.js trong `labs/m2-05-session-login`.',
    tools: ['Cookie Inspector', 'Terminal', 'Node.js'],
    folderPath: 'labs/m2-05-session-login',
    steps: [
      {
        title: 'Thử nghiệm 3 kịch bản tấn công trong Cookie Inspector',
        instruction: 'Bật lần lượt `HttpOnly`, `Secure` và đổi `SameSite` sang `Lax` ở bộ mô phỏng phía trên để thấy cả 3 hộp bảo mật chuyển sang xanh lá.',
      },
      {
        title: 'Chạy server Session Login mẫu trong Terminal',
        instruction: 'Chạy lệnh dưới đây để xem header `Set-Cookie` chuẩn sinh ra khi đăng nhập.',
        command: 'node session-server.mjs',
        expectedOutput: 'Header trả về: Set-Cookie: sid=s_9f82a1; HttpOnly; Secure; SameSite=Lax; Path=/',
      },
    ],
    reflectionQuestions: [
      'Tại sao `SameSite=Strict` tuy an toàn nhất nhưng nhiều trang web bán hàng lại chọn `SameSite=Lax`?',
      'Nếu kẻ xấu đánh cắp được cookie phiên trên một máy tính, làm sao người dùng vô hiệu hóa chiếc cookie đó ngay lập tức?',
    ],
  },
  quiz: [
    {
      id: 'm2-05-q1',
      kind: 'single',
      prompt: 'Cờ nào của `Cookie` ngăn không cho mã JavaScript độc hại (XSS) đọc giá trị cookie qua `document.cookie`?',
      options: ['Secure', 'HttpOnly', 'Path=/', 'Max-Age'],
      correctIndex: 1,
      explanation: '`HttpOnly` khóa hoàn toàn quyền truy cập cookie từ phía JavaScript trình duyệt.',
    },
    {
      id: 'm2-05-q2',
      kind: 'single',
      prompt: 'Cờ `Secure` trên `Set-Cookie` có tác dụng gì?',
      options: [
        'Tự mã hóa mật khẩu người dùng',
        'Chỉ cho phép trình duyệt gửi Cookie qua đường truyền HTTPS được mã hóa',
        'Ngăn người dùng xóa Cookie',
        'Tự động đăng xuất sau 5 phút',
      ],
      correctIndex: 1,
      explanation: 'Có cờ `Secure`, trình duyệt tuyệt đối không gửi cookie qua kết nối `http://` không mã hóa.',
    },
    {
      id: 'm2-05-q3',
      kind: 'incident',
      context: 'Một web bán hàng đặt `SameSite=Strict` cho cookie đăng nhập. Khách hàng đang đăng nhập sẵn, bấm vào link khuyến mãi Shopee gửi trong Gmail thì bị bắt đăng nhập lại từ đầu khiến họ rất bực mình.',
      prompt: 'Vì sao xảy ra hiện tượng này và đổi sang cấu hình nào hợp lý hơn?',
      options: [
        'Do Gmail chặn cookie',
        'Do `SameSite=Strict` không gửi cookie kể cả khi bấm link điều hướng GET từ trang ngoài → nên đổi sang `SameSite=Lax`',
        'Do thiếu cờ HttpOnly',
        'Do cổng 443 bị đóng',
      ],
      correctIndex: 1,
      explanation: '`SameSite=Lax` vẫn chặn form POST giả mạo (chống CSRF) nhưng vẫn cho phép gửi cookie khi người dùng chủ động bấm link GET từ bên ngoài vào web.',
    },
    {
      id: 'm2-05-q4',
      kind: 'single',
      prompt: 'Điều gì xảy ra với một Cookie nếu Server KHÔNG đặt cả `Max-Age` lẫn `Expires`?',
      options: [
        'Cookie tồn tại mãi mãi',
        'Trở thành Session Cookie — trình duyệt tự xóa khi người dùng đóng toàn bộ trình duyệt',
        'Trình duyệt từ chối lưu Cookie đó',
        'Cookie hết hạn sau 1 giây',
      ],
      correctIndex: 1,
      explanation: 'Cookie không có hạn sử dụng gọi là Session Cookie, chỉ sống trong phiên làm việc hiện tại của trình duyệt.',
    },
    {
      id: 'm2-05-q5',
      kind: 'single',
      prompt: 'Nên lưu thông tin nào vào giá trị của Session Cookie?',
      options: [
        'Mật khẩu gốc của người dùng',
        'Chuỗi `role=admin&userId=1` dạng chữ rõ',
        'Một mã Session ID ngẫu nhiên dài (≥ 128 bit) không thể đoán, dùng để tra dữ liệu thật trên Server/Redis',
        'Số thẻ tín dụng của khách',
      ],
      correctIndex: 2,
      explanation: 'Cookie nằm trên máy người dùng nên có thể bị xem/sửa; chỉ lưu 1 mã định danh ngẫu nhiên (opaque ID) và lưu dữ liệu nhạy cảm ở phía server.',
    },
  ],
  interview: [
    {
      question: 'Tại sao nếu đặt `SameSite=None`, trình duyệt bắt buộc phải đi kèm cờ `Secure`?',
      answer:
        'Bởi vì `SameSite=None` cho phép gửi cookie trong ngữ cảnh bên thứ ba (cross-site) vốn tiềm ẩn nhiều rủi ro nghe lén/rò rỉ; Chrome và các trình duyệt hiện đại từ chối lưu cookie `SameSite=None` nếu thiếu `Secure` (bắt buộc HTTPS).',
    },
  ],
  deliverable: {
    title: 'Viết header `Set-Cookie` chuẩn cho 2 hệ thống: Web Ngân hàng vs Web Thương mại điện tử',
    brief: `Viết dòng header \`Set-Cookie\` hoàn chỉnh cho:
1) Phiên đăng nhập Internet Banking (ưu tiên bảo mật tối đa, hết hạn sau 15 phút)
2) Phiên đăng nhập Web bán hàng (giữ đăng nhập 7 ngày, bấm link từ Facebook/Email vào không bị mất phiên).
Giải thích lý do chọn từng cờ.`,
    rubric: [
      '35% Đều có đủ `HttpOnly` và `Secure` cho cả hai hệ thống',
      '35% Phân biệt đúng `SameSite=Strict` + `Max-Age=900` cho Ngân hàng vs `SameSite=Lax` + `Max-Age=604800` cho Web bán hàng',
      '30% Giải thích mạch lạc trade-off giữa bảo mật và trải nghiệm người dùng (UX)',
    ],
    sampleSolution: `- **1) Internet Banking:**\n  - \`Set-Cookie: __Host-sid=9a8f...; Path=/; Max-Age=900; HttpOnly; Secure; SameSite=Strict\`\n  - *Lý do:* \`SameSite=Strict\` chặn triệt để mọi tương tác từ trang ngoài; \`Max-Age=900\` (15 phút); tiền tố \`__Host-\` khóa chặt không cho subdomain nào ghi đè.\n- **2) Web bán hàng:**\n  - \`Set-Cookie: sid=7c21...; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax\`\n  - *Lý do:* \`SameSite=Lax\` vẫn chống CSRF dạng POST nhưng khách bấm link sản phẩm từ Facebook/Zalo vào vẫn giữ nguyên trạng thái đăng nhập suốt 7 ngày.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Nếu một trang web đã đặt `HttpOnly` cho Cookie phiên, nhưng trang vẫn bị lỗi XSS, kẻ tấn công còn làm hại được người dùng không?',
      expectedPoints: 'CÓ! Dù kẻ tấn công không đọc trộm được chuỗi `sid` mang về máy chúng, mã JS độc hại đang chạy ngay trong trình duyệt nạn nhân vẫn có thể gọi `fetch("/api/transfer", { method: "POST", ... })` và trình duyệt sẽ TỰ ĐỘNG đính kèm Cookie `HttpOnly` đó! `HttpOnly` giảm thiệt hại nhưng vẫn phải vá triệt để XSS.',
    },
    {
      role: 'Tech Lead',
      question: 'So sánh nhanh ưu điểm lớn nhất của Session Cookie truyền thống so với JWT tự chứa (stateless token)?',
      expectedPoints: 'Khả năng **thu hồi tức thì (Instant Revocation)**: khi phát hiện tài khoản bị hack hoặc bấm đăng xuất, xóa 1 dòng trong Redis là vô hiệu hóa ngay lập tức, trong khi JWT tự chứa rất khó thu hồi trước khi nó tự hết hạn.',
    },
  ],
};
