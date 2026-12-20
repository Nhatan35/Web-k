import type { Lesson } from '../../types';

export const m6_01_authn_authz: Lesson = {
  slug: 'm6-01-authn-authz',
  module: 6,
  order: 1,
  code: '6.1',
  title: 'Authentication & Authorization',
  subtitle: 'Phân biệt rạch ròi Xác thực (AuthN — bạn là ai?) và Phân quyền (AuthZ — bạn được làm gì?), đồng thời hiểu vì sao mật khẩu PHẢI băm chậm có Salt bằng Argon2/bcrypt.',
  minutes: 15,
  level: 'beginner',
  outcomes: [
    'Phân biệt chính xác Authentication (AuthN — mã lỗi `401`) và Authorization (AuthZ — mã lỗi `403`)',
    'Giải thích vì sao tuyệt đối KHÔNG lưu mật khẩu dạng chữ rõ (Plaintext), mã hóa 2 chiều (AES) hay băm nhanh (MD5/SHA-256 thô)',
    'Hiểu cơ chế Salt ngẫu nhiên chống Rainbow Table và tính chất "chậm có chủ đích" (Work Factor / Memory-Hard) của Argon2id và bcrypt',
    'Nhận diện các lỗ hổng đăng nhập phổ biến: Brute-force, Credential Stuffing, Timing Attack và User Enumeration',
  ],
  nodes: [
    { id: 'user', kind: 'browser', label: 'Người dùng', sublabel: 'Email + Password', x: 130, y: 225 },
    { id: 'authn', kind: 'server', label: 'Cổng AuthN', sublabel: 'Xác thực danh tính', x: 380, y: 145 },
    { id: 'authz', kind: 'lb', label: 'Cổng AuthZ', sublabel: 'Kiểm tra quyền hạn', x: 635, y: 145 },
    { id: 'db', kind: 'db', label: 'Users DB', sublabel: 'Lưu Argon2id + Salt', x: 510, y: 335 },
    { id: 'resource', kind: 'server', label: 'Tài nguyên VIP', sublabel: '/admin/salary', x: 865, y: 225 },
  ],
  edges: [
    { from: 'user', to: 'authn', label: '1. Đăng nhập' },
    { from: 'authn', to: 'db', label: 'So khớp Hash' },
    { from: 'authn', to: 'authz', label: '2. Đã biết là An' },
    { from: 'authz', to: 'db', label: 'Tra Role/Quyền' },
    { from: 'authz', to: 'resource', label: '3. Cho phép / Chặn' },
  ],
  steps: [
    {
      title: 'Phân biệt cốt lõi: AuthN (Bạn là ai?) luôn đi TRƯỚC AuthZ (Bạn được làm gì?)',
      shortTitle: 'AuthN vs AuthZ',
      phase: 'setup',
      body: '**Authentication (AuthN — Xác thực)** là bước chứng minh danh tính (đăng nhập bằng mật khẩu, OTP, vân tay). **Authorization (AuthZ — Phân quyền)** là bước kiểm tra xem người đã xác thực đó có quyền thực hiện hành động cụ thể hay không.',
      visibleNodes: ['user', 'authn', 'authz', 'resource'],
      highlight: ['authn', 'authz'],
      packets: [
        { from: 'user', to: 'authn', type: 'request', label: 'AuthN: "Tôi là An (pass: 123...)"' },
        { from: 'authn', to: 'authz', type: 'event', label: 'AuthZ: "An có được xem lương không?"' },
      ],
      metrics: { 'AuthN thất bại': '401 Unauthorized', 'AuthZ thất bại': '403 Forbidden' },
    },
    {
      title: 'Tình huống lỗi: Chưa đăng nhập (`401`) khác hẳn Đã đăng nhập nhưng thiếu quyền (`403`)!',
      shortTitle: '401 vs 403',
      phase: 'problem',
      body: 'Anh An (nhân viên bình thường) đăng nhập thành công (AuthN = Đậu!), rồi bấm mở trang `/admin/salary` của Giám đốc. Cổng AuthZ kiểm tra thấy An không phải Admin → trả về **`403 Forbidden`** (Tôi biết bạn là An, nhưng bạn KHÔNG CÓ QUYỀN vào đây!).',
      visibleNodes: ['user', 'authn', 'authz', 'resource'],
      highlight: ['authz'],
      packets: [
        { from: 'user', to: 'authn', type: 'request', label: 'Cookie của nhân viên An' },
        { from: 'authn', to: 'authz', type: 'event', label: 'Danh tính hợp lệ: An (role: staff)' },
        { from: 'authz', to: 'user', type: 'error', label: '403 Forbidden — Không đủ quyền!' },
      ],
      metrics: { '401': 'Chưa chứng minh danh tính', '403': 'Đã biết danh tính nhưng bị cấm' },
    },
    {
      title: 'Thảm họa bảo mật: Lưu mật khẩu Plaintext hoặc băm bằng MD5/SHA-256 thô!',
      shortTitle: 'Lộ DB mật khẩu',
      phase: 'problem',
      body: 'Nếu hacker xâm nhập (SQL Injection / lộ file backup) và lấy được bảng `users`: lưu chữ rõ (plaintext) = mất sạch ngay lập tức. Còn dùng **MD5 hoặc SHA-256 thô** thì GPU hiện đại thử **hàng chục tỷ mật khẩu mỗi giây** và tra bảng cầu vồng (Rainbow Table) giải ra trong vài phút!',
      callouts: [
        {
          kind: 'myth',
          title: 'SHA-256 là hàm băm mật mã an toàn — sao lại CẤM dùng băm mật khẩu?',
          text: 'SHA-256 được thiết kế để chạy **CỰC NHANH** (kiểm tra tính toàn vẹn file). Nhưng với mật khẩu, **nhanh chính là tử huyệt** vì giúp kẻ tấn công vét cạn hàng tỷ tổ hợp mỗi giây!',
        },
      ],
      visibleNodes: ['authn', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'db', to: 'authn', type: 'error', label: 'MD5("123456") = e10adc... (Bẻ trong 0.001s!)' },
      ],
      metrics: { 'GPU bẻ SHA-256': '≈ 100 tỷ thử/giây', 'An toàn': 'KHÔNG!' },
    },
    {
      title: 'Giải pháp 1: Thêm Salt ngẫu nhiên duy nhất cho TỪNG người dùng',
      shortTitle: 'Thêm Salt',
      phase: 'solution',
      body: 'Trước khi băm, Server sinh một chuỗi ngẫu nhiên dài 16 byte (**Salt**) riêng cho mỗi tài khoản. Nhờ vậy, dù anh An và chị Bình cùng đặt mật khẩu `"HaNoi2026"`, hai chuỗi băm trong DB **hoàn toàn khác nhau** — vô hiệu hóa 100% bảng tra sẵn (Rainbow Table)!',
      visibleNodes: ['user', 'authn', 'db'],
      highlight: ['authn', 'db'],
      packets: [
        { from: 'user', to: 'authn', type: 'request', label: 'Mật khẩu: "HaNoi2026"' },
        { from: 'authn', to: 'db', type: 'event', label: 'Salt riêng + Password → Hash duy nhất' },
      ],
      metrics: { 'Salt cần bí mật?': 'Không (lưu chung trong chuỗi Hash)', 'Chống': 'Rainbow Table & trùng hash' },
    },
    {
      title: 'Giải pháp 2: Băm CHẬM có chủ đích (Memory-Hard) bằng Argon2id / bcrypt',
      shortTitle: 'Băm Argon2id',
      phase: 'solution',
      body: 'Thay vì mất 0,000001 giây như SHA-256, ta cấu hình **Argon2id** (hoặc **bcrypt**) cố tình chạy mất khoảng **100–250 ms** và ngốn hàng chục MB RAM cho MỖI lần tính. Người dùng thật đăng nhập chậm 0,2 giây không hề nhận ra, nhưng hacker muốn thử 1 tỷ mật khẩu sẽ mất **hàng trăm năm**!',
      visibleNodes: ['user', 'authn', 'db'],
      highlight: ['authn', 'db'],
      packets: [
        { from: 'user', to: 'authn', type: 'request', label: 'Đăng nhập: An + Pass' },
        { from: 'authn', to: 'db', type: 'request', label: 'Lấy chuỗi $argon2id$v=19$...' },
        { from: 'authn', to: 'user', type: 'response', label: 'Khớp sau 180 ms → 200 OK!' },
      ],
      metrics: { 'Thời gian 1 lần băm': '100 – 250 ms', 'Chuẩn OWASP #1': 'Argon2id' },
    },
    {
      title: 'Tóm tắt: Xác thực chắc chắn + Băm chậm có Salt + Kiểm quyền mọi Request',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Một hệ thống an toàn luôn tách bạch 2 lớp: (1) **AuthN** bảo vệ mật khẩu bằng **Argon2id/bcrypt + Salt** kèm giới hạn số lần thử sai (Rate Limit); (2) **AuthZ** kiểm tra quyền ở phía Server trên TỪNG yêu cầu tài nguyên và trả đúng `401` / `403`.',
      visibleNodes: ['user', 'authn', 'authz', 'db', 'resource'],
      packets: [
        { from: 'user', to: 'authn', type: 'request', label: 'AuthN (Argon2id)' },
        { from: 'authn', to: 'authz', type: 'event', label: 'AuthZ (Role check)' },
        { from: 'authz', to: 'resource', type: 'response', label: '200 OK (Đủ quyền!)' },
      ],
      metrics: { 'Ưu tiên #1': 'Argon2id', 'Dự phòng tốt': 'bcrypt / scrypt' },
    },
  ],
  theory: {
    intro:
      'Hai thuật ngữ Authentication và Authorization rất hay bị dùng lẫn lộn, thậm chí chuẩn HTTP còn đặt tên mã `401 Unauthorized` dễ gây hiểu nhầm (thực chất `401` nghĩa là *Unauthenticated* — chưa xác thực!). Nắm chắc ranh giới AuthN/AuthZ và cách lưu trữ mật khẩu đúng chuẩn là nền tảng sống còn của bảo mật web.',
    beginnerAnalogy: {
      headline: 'AuthN giống "Soi Căn cước công dân ở cổng sân bay", còn AuthZ giống "Kiểm tra vé hạng Thương gia ở cửa phòng chờ VIP"!',
      story:
        '- **Authentication (AuthN — Xác thực):** Bạn đưa CCCD/Hộ chiếu cho an ninh sân bay đối chiếu khuôn mặt để chứng minh *"Đúng, bạn chính là Nguyễn Văn An"*. Nếu quên mang giấy tờ → bị chặn ngay cửa an ninh (**`401`**).\n- **Authorization (AuthZ — Phân quyền):** Sau khi qua cổng an ninh (đã biết chắc bạn là anh An), bạn bước tới cửa **Phòng chờ VIP Bông Sen Vàng**. Nhân viên xem vé thấy bạn chỉ mua vé Phổ thông → họ mỉm cười mời bạn ra ngoài (**`403`**): *"Tôi biết anh là anh An rồi, nhưng vé của anh không có quyền vào phòng VIP!"*.\n- **Băm mật khẩu Argon2id:** Giống việc biến quả táo thành sinh tố (một chiều, không thể ép ngược lại thành quả táo), trộn thêm một nhúm gia vị ngẫu nhiên riêng từng ly (**Salt**) và cố tình phải xay bằng cối đá mất 0,2 giây để tên trộm không thể thử 1 triệu quả táo trong 1 giây!',
      mapping: [
        { realLife: 'Soi CCCD chứng minh đúng là anh An', techConcept: 'Authentication (AuthN)', meaning: 'Xác minh danh tính người dùng; thất bại trả mã `401`.' },
        { realLife: 'Soi vé hạng Thương gia mới cho vào phòng VIP', techConcept: 'Authorization (AuthZ)', meaning: 'Kiểm tra quyền truy cập tài nguyên; thất bại trả mã `403`.' },
        { realLife: 'Nhúm gia vị ngẫu nhiên riêng từng tài khoản', techConcept: 'Cryptographic Salt (≥ 16 byte)', meaning: 'Làm hai mật khẩu giống hệt nhau sinh ra 2 chuỗi hash hoàn toàn khác nhau.' },
        { realLife: 'Cối xay đá nặng cố tình mất ~200 ms', techConcept: 'Key Stretching (Argon2id / bcrypt)', meaning: 'Làm chậm tốc độ dò mật khẩu ngoại tuyến của hacker gấp hàng tỷ lần.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh 5 cách lưu mật khẩu — từ thảm họa đến chuẩn OWASP',
        paragraphs: [
          'Đọc kỹ bảng dưới đây để thấy sự khác biệt một trời một vực nếu Database bị rò rỉ ra ngoài:',
        ],
        table: {
          headers: ['Phương pháp lưu trong DB', 'Mức độ an toàn', 'Phân tích kỹ thuật'],
          rows: [
            ['Plaintext (Chữ rõ)', '**Thảm họa (Cấm tuyệt đối)**', 'Lộ DB hoặc nhân viên nội bộ xem bảng là mất toàn bộ tài khoản (kể cả mật khẩu dùng chung ở ngân hàng của khách!)'],
            ['Mã hóa 2 chiều (AES-256)', '**Không nên dùng**', 'Mật khẩu chỉ cần xác minh 1 chiều; nếu kẻ tấn công lấy được cả DB lẫn khóa AES thì giải mã toàn bộ trong 1 giây'],
            ['MD5 / SHA-1 / SHA-256 thô', '**Nguy hiểm (Cấm dùng)**', 'Chạy siêu nhanh trên GPU (hàng chục tỷ lần/giây) + dễ dính Rainbow Table nếu không có Salt'],
            ['`bcrypt` (cost = 12) / `PBKDF2`', '**Tốt (Đạt chuẩn)**', 'Tự tích hợp Salt ngẫu nhiên + Work Factor điều chỉnh được; lưu ý `bcrypt` tự cắt bỏ ký tự sau byte thứ 72'],
            ['**`Argon2id`** (OWASP khuyên dùng #1)', '**Xuất sắc nhất**', 'Vô địch cuộc thi PHC: vừa **chậm CPU** vừa **tốn RAM (Memory-Hard)** nên chống được cả dàn GPU lẫn chip chuyên dụng ASIC!'],
          ],
        },
      },
      {
        heading: 'Giải phẫu một chuỗi Hash Argon2id lưu trong Database',
        paragraphs: [
          'Bạn **không cần tạo cột riêng** để lưu Salt hay thông số cấu hình! Cả `bcrypt` lẫn `Argon2id` đều đóng gói thuật toán, tham số, Salt và kết quả Hash gọn gàng trong đúng 1 chuỗi văn bản chuẩn PHC:',
        ],
        code: {
          language: 'text',
          caption: 'Cấu trúc 1 dòng password_hash chuẩn Argon2id (OWASP Recommendation)',
          content: `$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHQxMjM0NTY$RdescudvJCsgt3ub+b+dWRWJTmaaJObG
 │        │    │              │                   └─ Kết quả Hash (Base64)
 │        │    │              └─ Salt ngẫu nhiên 16 byte (riêng từng user!)
 │        │    └─ Tham số: m=19 MB RAM, t=2 vòng lặp, p=1 luồng
 │        └─ Phiên bản Argon2 (19 = v1.3)
 └─ Biến thể Argon2id (kết hợp chống GPU + chống tấn công kênh kề Side-channel)`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'User Enumeration & Timing Attack trên màn hình Đăng nhập',
        scenario: 'API `/login` trả về *"Email không tồn tại"* (trong 5 ms) nếu sai email, và trả về *"Sai mật khẩu"* (sau 200 ms băm Argon2id) nếu đúng email nhưng sai pass.',
        impact: 'Kẻ tấn công dễ dàng quét danh sách 1 triệu email để biết chính xác ai có tài khoản ngân hàng/bệnh viện (qua câu thông báo hoặc thậm chí chỉ cần **đo thời gian phản hồi 5 ms vs 200 ms**)!',
        mitigation: 'Luôn trả về một thông báo chung duy nhất (*"Email hoặc mật khẩu không đúng"*), đồng thời **băm một chuỗi giả (dummy hash)** khi không tìm thấy email để thời gian phản hồi luôn đồng đều ~200 ms, và dùng hàm so sánh thời gian hằng số (`crypto.timingSafeEqual`).',
      },
      {
        title: 'DoS bằng mật khẩu dài 10 MB hoặc Brute-force làm cháy CPU Server',
        scenario: 'Vì Argon2id/bcrypt cố tình nặng CPU và RAM, kẻ tấn công gửi 500 request `/login` mỗi giây với mật khẩu dài 10 MB.',
        impact: 'Toàn bộ CPU và RAM của Auth Server tăng vọt lên 100%, làm tê liệt đăng nhập của toàn bộ người dùng thật!',
        mitigation: 'Giới hạn độ dài mật khẩu hợp lý (ví dụ tối đa 128 ký tự — nhưng vẫn cho phép cụm mật khẩu dài/passphrase), áp dụng **Rate Limiting** chặt theo IP + tài khoản, và thêm bước khóa tạm hoặc CAPTCHA sau 5 lần sai liên tiếp.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách trả mã lỗi khi kiểm tra quyền truy cập API',
        junior: 'Cứ lỗi xác thực hay lỗi phân quyền đều trả chung `401` (hoặc tệ hơn là trả `200 OK` kèm `{ "error": "no permission" }`).',
        senior: 'Phân biệt chính xác: chưa đăng nhập / token hết hạn → **`401 Unauthorized`** (để Frontend tự động gọi Refresh Token hoặc đẩy về trang Login); đã đăng nhập nhưng không đủ quyền → **`403 Forbidden`** (Frontend hiện màn hình "Bạn không có quyền truy cập").',
      },
      {
        topic: 'Nâng cấp hệ thống cũ đang lưu mật khẩu bằng MD5',
        junior: 'Bắt toàn bộ 2 triệu khách hàng bấm "Quên mật khẩu" để đặt lại mật khẩu mới cùng một lúc (gây hỗn loạn CSKH).',
        senior: 'Áp dụng **Transparent Migration (Di trú trong suốt)**: (1) Bọc toàn bộ hash MD5 cũ trong DB bằng `Argon2id(MD5_cũ)` ngay lập tức để bảo vệ DB nếu lộ; (2) Mỗi khi khách đăng nhập thành công bằng mật khẩu gốc, tính lại `Argon2id(password)` thuần và cập nhật đè vào DB một cách âm thầm!',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần dùng SHA-256 cộng thêm 1 chuỗi Salt là đã đủ an toàn để lưu mật khẩu.',
        truth:
          'CHƯA ĐỦ! Salt chỉ chống được Rainbow Table và chống lộ 2 người dùng trùng mật khẩu, nhưng **không làm chậm tốc độ tính toán của GPU**. Kẻ tấn công vẫn dễ dàng thử hàng tỷ mật khẩu trên từng tài khoản bằng `SHA256(pass + salt)`. Bắt buộc phải dùng hàm băm chậm chuyên dụng như **Argon2id** hoặc **bcrypt**.',
      },
      {
        myth: 'Nên bắt người dùng đặt mật khẩu có chữ hoa, số, ký tự đặc biệt và bắt đổi định kỳ mỗi 90 ngày.',
        truth:
          'Theo chuẩn mới của **NIST SP 800-63B**, việc ép đổi mật khẩu 90 ngày/lần thực tế làm bảo mật **YẾU ĐI** (vì người dùng sẽ chỉ đổi `Pass2026!` thành `Pass2027!` hoặc dán giấy nhớ lên màn hình). Thay vào đó hãy ưu tiên **độ dài** (≥ 12 ký tự / passphrase), kiểm tra danh sách mật khẩu từng bị lộ (breached passwords) và bật **MFA / Passkey**!',
      },
    ],
    references: [
      { label: 'OWASP Cheat Sheet — Password Storage (Argon2id / bcrypt)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html' },
      { label: 'MDN — HTTP 401 Unauthorized vs 403 Forbidden', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/403' },
    ],
  },
  realWorld: [
    {
      app: 'LinkedIn (2012) & Các vụ lộ dữ liệu lớn',
      tag: 'Bài học lịch sử Password Hash',
      title: 'Vì sao 6,5 triệu mật khẩu băm SHA-1 không Salt bị bẻ khóa trong vài ngày?',
      story:
        'Năm 2012, cơ sở dữ liệu mật khẩu của LinkedIn bị rò rỉ. Do hệ thống cũ chỉ băm bằng **SHA-1 không có Salt**, chỉ trong vòng 72 giờ cộng đồng hacker đã giải mã thành công hơn 90% số mật khẩu bằng card đồ họa thông thường. Sự cố kinh điển này trở thành bước ngoặt buộc toàn ngành phần mềm chuyển dịch sang `bcrypt`, `scrypt` và sau này là `Argon2id` kèm Salt ngẫu nhiên.',
      takeaway: 'Luôn thiết kế Database với giả định **"Một ngày nào đó file backup DB sẽ rơi vào tay hacker"** — Argon2id + Salt là tuyến phòng thủ cuối cùng bảo vệ khách hàng của bạn.',
    },
  ],
  lab: {
    summary: 'Thực hành đo thời gian chạy giữa `SHA-256` siêu nhanh và hàm băm chậm `scrypt` (tích hợp sẵn trong Node.js) để cảm nhận trực tiếp khái niệm "Work Factor" và "Salt ngẫu nhiên".',
    tools: ['Terminal', 'Node.js (module `crypto` tích hợp sẵn)'],
    steps: [
      {
        title: 'So sánh tốc độ băm SHA-256 vs scrypt (Memory-Hard)',
        instruction: 'Chạy lệnh Node.js dưới đây để xem 2 cùng mật khẩu `"HaNoi2026"` tạo ra 2 hash hoàn toàn khác nhau nhờ Salt, đồng thời so sánh thời gian tính toán.',
        command: 'node -e "const c=require(\'crypto\'); console.time(\'SHA256\'); c.createHash(\'sha256\').update(\'HaNoi2026\').digest(\'hex\'); console.timeEnd(\'SHA256\'); console.time(\'scrypt\'); const s1=c.randomBytes(16).toString(\'hex\'), s2=c.randomBytes(16).toString(\'hex\'); const h1=c.scryptSync(\'HaNoi2026\',s1,32,{N:16384}).toString(\'hex\'); console.timeEnd(\'scrypt\'); const h2=c.scryptSync(\'HaNoi2026\',s2,32,{N:16384}).toString(\'hex\'); console.log({h1:h1.slice(0,24), h2:h2.slice(0,24), same: h1===h2});"',
        expectedOutput: 'SHA256: ~0.15ms | scrypt: ~45ms | { h1: "...", h2: "...", same: false }',
        tip: 'Thử tăng `N` lên `65536` (tốn RAM gấp 4 lần) để thấy thời gian tính tăng lên ~180 ms — đạt chuẩn độ chậm an toàn!',
      },
      {
        title: 'Kiểm chứng sự khác biệt 401 vs 403 bằng `curl`',
        instruction: 'Gọi thử 2 mã trạng thái mẫu từ `httpbin.org` để quan sát Header `WWW-Authenticate` đặc trưng của mã `401`.',
        command: 'curl.exe -i https://httpbin.org/status/401 && curl -i https://httpbin.org/status/403',
        expectedOutput: '401 Unauthorized (chưa xác thực) vs 403 Forbidden (không đủ quyền).',
      },
    ],
    reflectionQuestions: [
      'Tại sao Salt KHÔNG cần phải giấu bí mật (có thể lưu ngay trong cùng chuỗi hash ở Database) mà vẫn chống được tấn công Rainbow Table?',
      'Nếu bạn phát hiện hệ thống công ty đang dùng `bcrypt` nhưng quên giới hạn độ dài mật khẩu ở 72 byte, điều gì bất ngờ có thể xảy ra?',
    ],
  },
  quiz: [
    {
      id: 'm6-01-q1',
      kind: 'single',
      prompt: 'Sự khác biệt chính xác nhất giữa Authentication (AuthN) và Authorization (AuthZ) là gì?',
      options: [
        'AuthN dùng cho Frontend, AuthZ dùng cho Backend',
        'AuthN xác minh danh tính ("bạn là ai?"), còn AuthZ kiểm tra quyền hạn ("bạn được phép làm gì?")',
        'AuthN chỉ dùng mật khẩu, AuthZ chỉ dùng OTP',
        'Hai khái niệm này hoàn toàn giống nhau',
      ],
      correctIndex: 1,
      explanation: 'AuthN xác định danh tính người dùng; AuthZ quyết định người dùng đó có quyền thực hiện thao tác trên tài nguyên cụ thể hay không.',
    },
    {
      id: 'm6-01-q2',
      kind: 'incident',
      context: 'Một nhân viên kế toán đã đăng nhập thành công vào hệ thống nội bộ và có Cookie phiên hợp lệ. Khi cô ấy vô tình truy cập URL `/api/admin/delete-user`, Backend trả về mã lỗi `401 Unauthorized` khiến Frontend tự động đăng xuất cô ấy ra màn hình Login!',
      prompt: 'Lỗi thiết kế ở đây là gì và Backend phải trả về mã HTTP nào mới đúng chuẩn?',
      options: [
        'Trả về `200 OK` kèm chuỗi rỗng',
        'Phải trả về **`403 Forbidden`** vì nhân viên ĐÃ xác thực thành công (AuthN đậu), chỉ là không có quyền xóa tài khoản (AuthZ trượt)',
        'Trả về `404 Not Found` cho mọi lỗi bảo mật',
        'Trả về `500 Internal Server Error`',
      ],
      correctIndex: 1,
      explanation: '`401` chỉ dùng khi chưa đăng nhập hoặc token hết hạn; khi đã xác thực nhưng thiếu quyền bắt buộc phải trả `403 Forbidden`.',
    },
    {
      id: 'm6-01-q3',
      kind: 'single',
      prompt: 'Vì sao các chuyên gia bảo mật CẤM dùng `SHA-256` thô để lưu mật khẩu người dùng trong Database?',
      options: [
        'Vì SHA-256 là mã hóa 2 chiều giải mã ngược lại được',
        'Vì SHA-256 chạy quá NHANH — kẻ tấn công dùng GPU có thể thử hàng chục tỷ mật khẩu mỗi giây nếu DB bị lộ',
        'Vì chuỗi SHA-256 quá dài không lưu được trong SQL',
        'Vì trình duyệt không hỗ trợ SHA-256',
      ],
      correctIndex: 1,
      explanation: 'Hàm băm mật khẩu cần CHẬM và tốn RAM có chủ đích (Argon2id/bcrypt/scrypt) để vô hiệu hóa tấn công brute-force bằng GPU/ASIC.',
    },
    {
      id: 'm6-01-q4',
      kind: 'single',
      prompt: 'Vai trò của chuỗi **Salt ngẫu nhiên duy nhất cho từng tài khoản** khi băm mật khẩu là gì?',
      options: [
        'Rút ngắn độ dài mật khẩu của người dùng',
        'Đảm bảo hai người đặt cùng mật khẩu vẫn cho ra 2 chuỗi hash khác nhau hoàn toàn, vô hiệu hóa bảng tra sẵn (Rainbow Table)',
        'Giúp Admin có thể khôi phục lại mật khẩu gốc khi khách quên',
        'Thay thế cho kết nối HTTPS',
      ],
      correctIndex: 1,
      explanation: 'Salt độc nhất cho mỗi user buộc hacker phải bẻ khóa riêng từng tài khoản một thay vì tra bảng tính sẵn cho hàng triệu tài khoản cùng lúc.',
    },
    {
      id: 'm6-01-q5',
      kind: 'single',
      prompt: 'Thuật toán băm mật khẩu nào hiện được OWASP khuyến nghị ưu tiên số 1 nhờ vừa tốn CPU vừa tốn RAM (Memory-Hard)?',
      options: ['MD5', 'SHA-1', 'Base64', 'Argon2id'],
      correctIndex: 3,
      explanation: 'Argon2id là thuật toán hiện đại nhất được OWASP khuyến nghị hàng đầu vì khả năng kháng cả dàn GPU lẫn phần cứng chuyên dụng ASIC.',
    },
  ],
  interview: [
    {
      question: 'Phân biệt nhanh **Salt** và **Pepper** trong lưu trữ mật khẩu?',
      answer:
        '**Salt** là chuỗi ngẫu nhiên công khai, **duy nhất cho từng người dùng** và được lưu chung ngay trong cột `password_hash` của Database (chống Rainbow Table). Còn **Pepper** là một **khóa bí mật chung toàn hệ thống** lưu bên ngoài Database (trong HSM/Vault hoặc biến môi trường), dùng để trộn/HMAC thêm trước hoặc sau khi băm: nếu kẻ tấn công chỉ đánh cắp được file backup SQL (SQL Injection) mà không chiếm được máy chủ ứng dụng (không có Pepper), chúng gần như không thể bẻ khóa mật khẩu ngoại tuyến được!',
    },
  ],
  deliverable: {
    title: 'Viết kế hoạch nâng cấp bảo mật mật khẩu từ MD5 cũ sang Argon2id không gây gián đoạn người dùng',
    brief: `Bạn tiếp nhận một hệ thống thương mại điện tử có 1.500.000 tài khoản đang lưu mật khẩu bằng \`MD5(password)\` không Salt. Hãy lập kế hoạch kỹ thuật chi tiết gồm:
1) Hành động khẩn cấp ngay đêm nay (offline migration) để bảo vệ DB mà không cần biết mật khẩu gốc
2) Luồng nâng cấp âm thầm (lazy upgrade) khi người dùng đăng nhập lại
3) 3 biện pháp bảo vệ endpoint \`POST /api/login\` chống Brute-force và Timing Attack.`,
    rubric: [
      '35% Biết cách bọc hash cũ ngay lập tức: `password_hash = Argon2id(md5_cũ)` kèm cờ `hash_version = "md5+argon2id"`',
      '35% Mô tả đúng luồng Lazy Upgrade lúc đăng nhập: xác minh bằng `Argon2id(MD5(input))` → nếu đúng thì lập tức tính lại `Argon2id(input)` thuần và cập nhật `hash_version = "argon2id"`',
      '30% Nêu đủ chống Brute-force (Rate limit IP + account), thông báo lỗi đồng nhất + dummy hash chống Timing Attack / User Enumeration',
    ],
    sampleSolution: `- **1) Bảo vệ tức thì (Batch Offline):** Viết script chạy nền đọc từng dòng \`md5_hash\` cũ, băm bọc thêm lớp \`Argon2id(md5_hash)\` và gắn cột \`hash_algo = "legacy_md5_argon2id"\`. Kể từ đêm nay nếu DB lộ, hacker không còn dùng được Rainbow Table MD5 nữa.\n- **2) Di trú trong suốt lúc Login:** Khi user đăng nhập: nếu \`hash_algo === "legacy_md5_argon2id"\`, tính \`MD5(input)\` rồi verify với \`Argon2id\`. Nếu khớp, lập tức băm mới \`Argon2id(input)\` thuần và cập nhật DB sang \`hash_algo = "argon2id"\` mà khách không phải đặt lại mật khẩu!\n- **3) Gia cố \`POST /api/login\`:** (a) Rate Limit theo cả IP và Email (ví dụ sai 5 lần khóa 15 phút / bật CAPTCHA); (b) Luôn trả 1 thông báo chung *"Sai thông tin đăng nhập"* và chạy dummy Argon2id hash khi email không tồn tại để triệt tiêu Timing Attack; (c) Giới hạn độ dài mật khẩu ≤ 128 byte để chống DoS CPU.`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Một lập trình viên đề xuất băm mật khẩu ngay trên trình duyệt bằng `SHA-256(password)` trước khi gửi lên Server để "bảo mật hơn trên đường truyền". Bạn đồng ý hay phản đối?',
      expectedPoints: 'Phản đối nếu làm thay thế cho băm phía Server! Vì (1) Đường truyền ĐÃ được bảo vệ bởi HTTPS/TLS; (2) Nếu Server lưu thẳng chuỗi `SHA-256` từ Client gửi lên thì chuỗi `SHA-256` đó **trở thành mật khẩu mới luôn** (kẻ lộ DB chỉ cần gửi thẳng chuỗi hash đó là đăng nhập được — lỗi Pass-the-Hash)! Nếu có băm phía Client thì Server VẪN bắt buộc phải băm lại bằng Argon2id + Salt ở phía Server.',
    },
    {
      role: 'Tech Lead',
      question: 'Tại sao nhiều hệ thống lại cố tình giới hạn cấu hình Argon2id sao cho mỗi lần đăng nhập mất khoảng ~150–250 ms thay vì chỉnh chậm hẳn 3 giây cho "siêu an toàn"?',
      expectedPoints: 'Đó là bài toán cân bằng bảo mật và khả năng chịu tải (DoS): nếu 1 lần băm mất 3 giây và ngốn 256 MB RAM, chỉ cần 50 người đăng nhập cùng lúc (hoặc 1 đợt bot nhỏ) là CPU và RAM máy chủ Auth sập hoàn toàn! Ngưỡng ~150–250 ms với ~19–64 MB RAM theo chuẩn OWASP đủ làm nản lòng mọi cuộc tấn công brute-force ngoại tuyến mà vẫn đảm bảo Server phục vụ hàng trăm lượt đăng nhập/giây.',
    },
  ],
};
