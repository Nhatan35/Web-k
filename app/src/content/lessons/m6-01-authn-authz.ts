import type { Lesson } from '../../types';

export const m6_01_authn_authz: Lesson = {
  slug: 'm6-01-authn-authz',
  module: 6,
  order: 1,
  code: '6.1',
  title: 'Authentication & Authorization',
  subtitle:
    'Phân biệt rạch ròi Xác thực (AuthN — bạn là ai?) và Phân quyền (AuthZ — bạn được làm gì?), hiểu mô hình RBAC/ABAC và lý do mật khẩu PHẢI băm chậm có Salt bằng Argon2id/bcrypt.',
  minutes: 20,
  level: 'beginner',
  simulator: 'cookie-inspector',
  practicalGoal: {
    goal: 'Thiết kế đúng ranh giới giữa Xác thực (401) và Phân quyền (403) cho API Backend, triển khai lưu trữ mật khẩu đạt chuẩn OWASP bằng Argon2id + Salt và chặn đứng các đòn tấn công Brute-force, Rainbow Table, Timing Attack ngay trên màn hình đăng nhập.',
    applications: [
      {
        situation: 'Xây dựng hệ thống quản trị nội bộ có nhiều vai trò (Khách hàng, Nhân viên CSKH, Kế toán, Quản trị viên)',
        howYouUseIt:
          'Tách rõ middleware kiểm tra đăng nhập (trả `401` khi thiếu/hết hạn phiên) và middleware kiểm tra quyền hạn theo vai trò/chủ sở hữu (trả `403` khi nhân viên bấm vào API xóa dữ liệu của Admin hoặc xem đơn hàng của khách khác).',
      },
      {
        situation: 'Rà soát bảo mật Database người dùng trước khi Go-Live hoặc tiếp nhận dự án cũ đang lưu mật khẩu MD5/SHA-256',
        howYouUseIt:
          'Triển khai chuẩn băm mật khẩu chậm `Argon2id` (có Salt ngẫu nhiên 16 byte riêng từng tài khoản) và lập lộ trình Transparent Migration bọc hash cũ mà không bắt khách hàng phải đổi mật khẩu hàng loạt.',
      },
      {
        situation: 'Kiểm thử (QA / Pentest) màn hình Đăng nhập & Quên mật khẩu trên Web/Mobile',
        howYouUseIt:
          'Phát hiện lỗi User Enumeration (thông báo khác nhau giữa "Email không tồn tại" và "Sai mật khẩu"), đo chênh lệch thời gian phản hồi (Timing Attack) và kiểm chứng Rate Limit chống dò mật khẩu tự động.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'QA / Tester', 'Security Engineer'],
  },
  outcomes: [
    'Phân biệt chính xác Authentication (AuthN — mã lỗi `401`) và Authorization (AuthZ — mã lỗi `403`) cùng các mô hình phân quyền RBAC, ABAC và kiểm tra quyền sở hữu tài nguyên (chống IDOR)',
    'Giải thích từ nguyên lý gốc vì sao tuyệt đối KHÔNG lưu mật khẩu dạng chữ rõ (Plaintext), mã hóa 2 chiều (AES) hay hàm băm nhanh (MD5/SHA-256 thô)',
    'Hiểu cơ chế Salt ngẫu nhiên chống Rainbow Table, Pepper bảo vệ ngoài DB và tính chất chậm CPU + tốn RAM (Memory-Hard) của `Argon2id` và `bcrypt`',
    'Nhận diện và phòng thủ 4 lỗ hổng đăng nhập thực chiến: Brute-force, Credential Stuffing, Timing Attack và User Enumeration',
  ],
  nodes: [
    { id: 'user', kind: 'browser', label: 'Người dùng (An)', sublabel: 'Email + Password', x: 130, y: 150 },
    { id: 'attacker', kind: 'attacker', label: 'Kẻ tấn công', sublabel: 'GPU / Bot dò pass', x: 130, y: 355 },
    { id: 'authn', kind: 'server', label: 'Cổng AuthN', sublabel: 'Xác thực + Rate Limit', x: 380, y: 145 },
    { id: 'authz', kind: 'lb', label: 'Cổng AuthZ', sublabel: 'Kiểm tra Role & Owner', x: 635, y: 145 },
    { id: 'db', kind: 'db', label: 'Users DB', sublabel: 'Lưu Argon2id + Salt', x: 505, y: 355 },
    { id: 'resource', kind: 'server', label: 'Tài nguyên VIP', sublabel: '/admin/salary', x: 865, y: 235 },
  ],
  edges: [
    { from: 'user', to: 'authn', label: '1. Đăng nhập' },
    { from: 'attacker', to: 'authn', label: 'Dò pass / Bot', dashed: true },
    { from: 'attacker', to: 'db', label: 'Trộm bản sao DB', dashed: true },
    { from: 'authn', to: 'db', label: 'So khớp Hash' },
    { from: 'authn', to: 'authz', label: '2. Đã biết là An' },
    { from: 'authz', to: 'db', label: 'Tra Role / Quyền' },
    { from: 'authz', to: 'resource', label: '3. Cho phép / Chặn' },
  ],
  steps: [
    {
      title: 'Bước 1: Phân biệt cốt lõi — AuthN (Bạn là ai?) luôn đi TRƯỚC AuthZ (Bạn được làm gì?)',
      shortTitle: 'AuthN vs AuthZ',
      phase: 'setup',
      body: 'Khi anh An mở một ứng dụng công ty, hệ thống luôn đi qua 2 cánh cửa riêng biệt. **Authentication (AuthN — Xác thực)** là cánh cửa đầu tiên kiểm tra xem *"Người này có đúng là anh An không?"* (bằng mật khẩu, OTP, vân tay). Chỉ sau khi qua cửa AuthN, **Authorization (AuthZ — Phân quyền)** mới hỏi tiếp *"Anh An có quyền thực hiện hành động này không?"*.',
      visibleNodes: ['user', 'authn', 'authz', 'resource'],
      highlight: ['authn', 'authz'],
      packets: [
        { from: 'user', to: 'authn', type: 'request', label: 'AuthN: "Tôi là An (pass: ...)"' },
        { from: 'authn', to: 'authz', type: 'event', label: 'AuthZ: "An có quyền xem lương?"' },
      ],
      metrics: { 'Cửa 1 (AuthN)': 'Xác minh danh tính', 'Cửa 2 (AuthZ)': 'Kiểm tra quyền hạn' },
    },
    {
      title: 'Bước 2: Chưa đăng nhập (`401`) khác hẳn Đã đăng nhập nhưng thiếu quyền (`403`)!',
      shortTitle: '401 vs 403',
      phase: 'problem',
      body: 'Giả sử anh An chưa đăng nhập mà gọi thẳng `/admin/salary`: Cổng AuthN không biết người gọi là ai nên trả về **`401 Unauthorized`** (đúng nghĩa là *Unauthenticated* — hãy đăng nhập trước!). Ngược lại, khi An (nhân viên bình thường) đã đăng nhập thành công rồi cố mở `/admin/salary`, Cổng AuthZ nhận ra An nhưng thấy thiếu quyền Admin → trả về **`403 Forbidden`**.',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc vàng cho Frontend & Backend khi đọc mã 401 vs 403',
          text: 'Gặp **`401`** → Frontend tự động làm mới phiên hoặc đưa về màn hình Đăng nhập. Gặp **`403`** → KHÔNG đăng xuất người dùng! Chỉ hiển thị thông báo *"Bạn không có quyền truy cập mục này"*.',
        },
      ],
      visibleNodes: ['user', 'authn', 'authz', 'resource'],
      highlight: ['authz'],
      packets: [
        { from: 'user', to: 'authn', type: 'request', label: 'Cookie hợp lệ của An (staff)' },
        { from: 'authn', to: 'authz', type: 'event', label: 'AuthN Đậu: An (role: staff)' },
        { from: 'authz', to: 'user', type: 'error', label: '403 Forbidden — Cấm vào trang Admin!' },
      ],
      metrics: { '401 Unauthorized': 'Chưa xác thực danh tính', '403 Forbidden': 'Đã xác thực nhưng bị cấm' },
    },
    {
      title: 'Bước 3: AuthZ không chỉ kiểm tra Role (RBAC) mà còn phải kiểm tra quyền sở hữu (Owner)!',
      shortTitle: 'RBAC & ABAC',
      phase: 'setup',
      body: 'Nhiều lập trình viên kiểm tra đúng `role === "customer"` (RBAC) nhưng quên kiểm tra **quyền sở hữu (Ownership)**. Nếu An gọi `GET /api/orders/999` (đơn hàng của chị Bình) mà Server không kiểm tra `order.userId === currentUser.id`, An sẽ đọc sạch đơn hàng của người khác! Đây là lỗ hổng phân quyền phổ biến nhất web: **IDOR / BOLA**.',
      visibleNodes: ['user', 'authz', 'db', 'resource'],
      highlight: ['authz', 'db'],
      packets: [
        { from: 'user', to: 'authz', type: 'request', label: 'GET /orders/999 (của chị Bình)' },
        { from: 'authz', to: 'db', type: 'request', label: 'Kiểm tra order.ownerId === An?' },
        { from: 'authz', to: 'user', type: 'error', label: '403 Forbidden (Chống lỗi IDOR!)' },
      ],
      metrics: { 'RBAC': 'Theo vai trò (Admin/Staff)', 'ABAC / Owner': 'Theo thuộc tính & chủ sở hữu' },
    },
    {
      title: 'Bước 4: Thảm họa bảo mật #1 — Lưu mật khẩu dạng chữ rõ (Plaintext) trong Database',
      shortTitle: 'Bẫy Plaintext',
      phase: 'problem',
      body: 'Quay lại cổng AuthN: làm sao Server nhớ mật khẩu của An để lần sau kiểm tra? Cách ngây thơ nhất là lưu thẳng chuỗi `"AnYeuHaNoi99"` vào cột `password` của Database. Nếu một ngày file backup bị rò rỉ hoặc web dính SQL Injection, kẻ tấn công không chỉ chiếm tài khoản web bạn mà còn thử chính cặp email + mật khẩu đó lên Gmail, Shopee, ngân hàng của khách!',
      visibleNodes: ['attacker', 'db'],
      highlight: ['attacker', 'db'],
      packets: [
        { from: 'attacker', to: 'db', type: 'error', label: 'SQL Injection / Trộm file backup DB' },
        { from: 'db', to: 'attacker', type: 'error', label: 'Lộ sạch 100% mật khẩu chữ rõ!' },
      ],
      metrics: { 'Lưu Plaintext': 'CẤM TUYỆT ĐỐI', 'Hậu quả': 'Lộ dây chuyền sang Gmail/Bank' },
    },
    {
      title: 'Bước 5: Thảm họa bảo mật #2 — Dùng hàm băm nhanh MD5 hoặc SHA-256 thô!',
      shortTitle: 'Bẫy SHA-256',
      phase: 'problem',
      body: 'Nhiều bạn mới học biết phải "băm 1 chiều" nên dùng **MD5** hoặc **SHA-256** để băm mật khẩu. Trớ trêu thay, MD5 và SHA-256 được sinh ra để chạy **siêu nhanh** (kiểm tra tính toàn vẹn file). Nếu DB bị lộ, một dàn card đồ họa (GPU) giá rẻ có thể băm thử **hàng chục tỷ mật khẩu mỗi giây** và tra bảng cầu vồng (Rainbow Table) giải mã mật khẩu trong tích tắc!',
      callouts: [
        {
          kind: 'myth',
          title: 'SHA-256 rất an toàn trong TLS và Bitcoin — tại sao lại CẤM dùng băm mật khẩu?',
          text: 'Trong chữ ký số hay kiểm tra file tải về, tốc độ nhanh là ưu điểm. Nhưng với mật khẩu ngắn của con người, **nhanh chính là tử huyệt** vì kẻ tấn công được phép dò ngoại tuyến (offline) với tốc độ hàng chục tỷ lần/giây!',
        },
      ],
      visibleNodes: ['attacker', 'db'],
      highlight: ['attacker', 'db'],
      packets: [
        { from: 'db', to: 'attacker', type: 'error', label: 'SHA256("HaNoi2026") = 9c8a4f...' },
        { from: 'attacker', to: 'db', type: 'error', label: 'GPU thử 50 tỷ mật khẩu/giây → Bẻ xong!' },
      ],
      metrics: { 'Tốc độ bẻ SHA-256': '≈ 50–100 tỷ thử/giây', 'Đánh giá': 'KHÔNG AN TOÀN!' },
    },
    {
      title: 'Bước 6: Lớp giáp 1 — Trộn Salt ngẫu nhiên duy nhất cho TỪNG người dùng',
      shortTitle: 'Thêm Salt',
      phase: 'solution',
      body: 'Để vô hiệu hóa bảng tra sẵn (Rainbow Table) và giấu việc 2 người đặt trùng mật khẩu, trước khi băm Server tự sinh một chuỗi ngẫu nhiên dài ít nhất **16 byte** gọi là **Salt** riêng cho từng tài khoản. Dù anh An và chị Bình cùng đặt mật khẩu `"HaNoi2026"`, hai chuỗi hash trong DB sẽ khác nhau hoàn toàn 100%!',
      callouts: [
        {
          kind: 'good',
          title: 'Salt KHÔNG cần giữ bí mật — được lưu chung ngay trong chuỗi hash!',
          text: 'Mục đích của Salt là đảm bảo **tính duy nhất toàn cầu** cho từng dòng user. Kẻ tấn công buộc phải tốn công bẻ khóa riêng từng tài khoản một thay vì dùng chung 1 bảng tra sẵn cho cả triệu người.',
        },
      ],
      visibleNodes: ['user', 'authn', 'db'],
      highlight: ['authn', 'db'],
      packets: [
        { from: 'user', to: 'authn', type: 'request', label: 'Mật khẩu: "HaNoi2026"' },
        { from: 'authn', to: 'db', type: 'event', label: 'Salt ngẫu nhiên 16B + Pass → Hash độc nhất' },
      ],
      metrics: { 'Độ dài Salt': '≥ 16 byte ngẫu nhiên', 'Vô hiệu hóa': 'Rainbow Table 100%' },
    },
    {
      title: 'Bước 7: Lớp giáp 2 — Băm CHẬM & tốn RAM có chủ đích bằng Argon2id (hoặc bcrypt)',
      shortTitle: 'Băm Argon2id',
      phase: 'solution',
      body: 'Salt thôi vẫn chưa đủ nếu hàm băm chạy quá nhanh! Ta dùng thuật toán chuyên dụng cho mật khẩu là **`Argon2id`** (chuẩn #1 của OWASP) hoặc **`bcrypt`**. Ta cố tình cấu hình mỗi lần tính tốn khoảng **100–250 ms** và tiêu tốn **19–64 MB RAM (Memory-Hard)**. Người dùng thật đăng nhập chậm 0,2 giây không hề cảm nhận được, nhưng dàn GPU của hacker bị nghẽn RAM và tốc độ rơi từ 50 tỷ/giây xuống chỉ còn vài nghìn/giây!',
      visibleNodes: ['user', 'authn', 'db'],
      highlight: ['authn', 'db'],
      packets: [
        { from: 'user', to: 'authn', type: 'request', label: 'Đăng nhập: An + Pass' },
        { from: 'authn', to: 'db', type: 'request', label: 'Đọc chuỗi hash Argon2id từ DB' },
        { from: 'authn', to: 'user', type: 'response', label: 'Verify khớp sau 180 ms → 200 OK!' },
      ],
      metrics: { 'Thời gian 1 lần băm': '100 – 250 ms', 'Chuẩn OWASP #1': 'Argon2id (Memory-Hard)' },
    },
    {
      title: 'Bước 8: Lớp giáp 3 — Rate Limit + Thông báo đồng nhất chống Bot dò mật khẩu online',
      shortTitle: 'Chống dò pass',
      phase: 'solution',
      body: 'Ngoài bảo vệ DB khi bị lộ (offline), Cổng AuthN còn phải chống Bot tấn công trực tiếp (online): **Brute-force** (thử 1 triệu pass trên 1 tài khoản) và **Credential Stuffing** (lấy cặp email+pass bị lộ từ web khác mang sang thử). Giải pháp: áp dụng **Rate Limiting** theo cả IP lẫn tài khoản, khóa tạm / bật CAPTCHA sau 5 lần sai, và luôn trả 1 câu báo lỗi chung kèm **dummy hash** chống Timing Attack.',
      callouts: [
        {
          kind: 'changed',
          title: 'Đừng quên giới hạn độ dài mật khẩu tối đa (ví dụ 128 byte)!',
          text: 'Vì Argon2id/bcrypt cố tình nặng CPU và RAM, nếu hacker gửi mật khẩu dài 10 MB liên tục vào `/login`, Auth Server sẽ bị quá tải CPU/RAM (Denial of Service)!',
        },
      ],
      visibleNodes: ['attacker', 'authn', 'db'],
      highlight: ['authn'],
      packets: [
        { from: 'attacker', to: 'authn', type: 'error', label: 'Bot thử sai 5 lần liên tiếp' },
        { from: 'authn', to: 'attacker', type: 'error', label: '429 Too Many Requests (Chặn Rate Limit!)' },
      ],
      metrics: { 'Giới hạn sai': '5 lần → Khóa tạm / CAPTCHA', 'Mã lỗi chặn Bot': '429 Too Many Requests' },
    },
    {
      title: 'Bước 9: Tóm tắt luồng phòng thủ chiều sâu AuthN + AuthZ hoàn chỉnh',
      shortTitle: 'Tóm tắt 6.1',
      phase: 'recap',
      body: 'Một hệ thống web vững chắc luôn đi đúng trình tự: (1) Cổng **AuthN** bảo vệ đường vào bằng Rate Limit, thông báo đồng nhất và xác minh mật khẩu bằng **`Argon2id` + Salt**; (2) Cổng **AuthZ** kiểm tra cả **Vai trò (RBAC)** lẫn **Quyền sở hữu (Owner/ABAC)** trên MỌI request ở phía Server và trả đúng `401` (chưa đăng nhập) hoặc `403` (không đủ quyền).',
      visibleNodes: ['user', 'authn', 'authz', 'db', 'resource'],
      highlight: ['authn', 'authz', 'resource'],
      packets: [
        { from: 'user', to: 'authn', type: 'request', label: 'AuthN (Argon2id + Rate Limit)' },
        { from: 'authn', to: 'authz', type: 'event', label: 'AuthZ (RBAC + Owner check)' },
        { from: 'authz', to: 'resource', type: 'response', label: '200 OK (Đủ quyền truy cập!)' },
      ],
      metrics: { 'Ưu tiên băm #1': 'Argon2id', 'Dự phòng chuẩn': 'bcrypt / scrypt' },
    },
  ],
  theory: {
    intro:
      'Hai thuật ngữ Authentication và Authorization rất dễ bị dùng lẫn lộn, thậm chí chuẩn HTTP lịch sử còn đặt tên mã `401 Unauthorized` gây hiểu nhầm (thực chất `401` nghĩa là *Unauthenticated* — chưa chứng minh danh tính!). Nắm chắc ranh giới AuthN/AuthZ, cách thiết kế phân quyền và nguyên lý băm mật khẩu an toàn là nền móng bắt buộc của mọi kỹ sư web.',
    beginnerAnalogy: {
      headline:
        'AuthN giống "Soi Căn cước công dân ở cửa an ninh sân bay", còn AuthZ giống "Kiểm tra vé Thương gia ở cửa phòng chờ VIP"!',
      story:
        '- **Authentication (AuthN — Xác thực):** Bạn đưa CCCD/Hộ chiếu cho an ninh sân bay đối chiếu khuôn mặt để chứng minh *"Đúng, bạn chính là Nguyễn Văn An"*. Nếu quên mang giấy tờ hoặc thẻ hết hạn → bị chặn ngay cửa an ninh (**`401`**).\n- **Authorization (AuthZ — Phân quyền):** Sau khi qua cửa an ninh (đã biết chắc bạn là anh An), bạn tiến tới cửa **Phòng chờ VIP Bông Sen Vàng**. Nhân viên xem vé thấy bạn chỉ mua vé Phổ thông → họ mỉm cười từ chối (**`403`**): *"Tôi biết anh là anh An rồi, nhưng vé của anh không có quyền vào phòng VIP!"*.\n- **Kiểm tra quyền sở hữu (Ownership / chống IDOR):** Khi lên máy bay, dù bạn đã có vé hợp lệ, tiếp viên vẫn kiểm tra số ghế trên vé là `14A` chứ không cho phép bạn tự ý ngồi vào ghế `14B` của hành khách khác.\n- **Băm mật khẩu Argon2id:** Giống việc xay quả táo thành sinh tố (một chiều, không thể ép ngược lại thành quả táo nguyên vẹn), trộn thêm một nhúm gia vị ngẫu nhiên riêng cho từng ly (**Salt**) và cố tình dùng cối đá nặng tay xay mất đúng 0,2 giây (**Work Factor / Memory-Hard**) để kẻ trộm dù lấy được ly sinh tố cũng không thể thử xay 1 triệu quả táo trong 1 giây!',
      mapping: [
        {
          realLife: 'Soi CCCD chứng minh đúng là anh An ở cửa an ninh',
          techConcept: 'Authentication (AuthN)',
          meaning: 'Xác minh danh tính người dùng; thất bại trả mã `401 Unauthorized`.',
        },
        {
          realLife: 'Soi vé hạng Thương gia ở cửa phòng chờ VIP',
          techConcept: 'Authorization — RBAC (AuthZ)',
          meaning: 'Kiểm tra vai trò/quyền truy cập tài nguyên; thất bại trả mã `403 Forbidden`.',
        },
        {
          realLife: 'Đối chiếu đúng số ghế `14A` thuộc về hành khách An',
          techConcept: 'Ownership Check / ABAC',
          meaning: 'Kiểm tra tài nguyên có thuộc về người đang gọi API hay không (chống lỗ hổng IDOR/BOLA).',
        },
        {
          realLife: 'Nhúm gia vị ngẫu nhiên riêng từng ly sinh tố',
          techConcept: 'Cryptographic Salt (≥ 16 byte)',
          meaning: 'Làm hai mật khẩu giống hệt nhau sinh ra 2 chuỗi hash hoàn toàn khác nhau, vô hiệu hóa Rainbow Table.',
        },
        {
          realLife: 'Cối xay đá nặng cố tình mất ~200 ms và chiếm nhiều sức',
          techConcept: 'Key Stretching & Memory-Hard (`Argon2id`)',
          meaning: 'Làm chậm tốc độ dò mật khẩu ngoại tuyến trên GPU/ASIC xuống hàng triệu lần.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Ranh giới HTTP `401` vs `403` và các mô hình Phân quyền (RBAC, ABAC, ACL)',
        paragraphs: [
          'Trong thiết kế API REST/GraphQL, phân biệt rõ AuthN và AuthZ giúp Client xử lý đúng luồng trải nghiệm và ngăn chặn lỗ hổng leo thang đặc quyền (Privilege Escalation). Khi Request chưa mang thông tin xác thực hợp lệ (chưa đăng nhập, Cookie/Token bị thiếu, sai chữ ký hoặc đã hết hạn), Server phải trả về **`401 Unauthorized`** kèm header `WWW-Authenticate` để Client biết cần đăng nhập lại hoặc gọi Refresh Token.',
          'Ngược lại, khi Server đã biết chính xác danh tính người gọi nhưng người đó không được phép thực hiện thao tác, Server trả về **`403 Forbidden`** (hoặc đôi khi trả `404 Not Found` nếu muốn giấu sự tồn tại của một tài nguyên bí mật như tài liệu riêng tư của người khác).',
          'Về mặt kiến trúc phân quyền (AuthZ), có 3 mô hình cốt lõi mà mọi hệ thống từ nhỏ tới lớn đều sử dụng:',
        ],
        bullets: [
          '**RBAC (Role-Based Access Control):** Gán quyền cho **Vai trò** (Role: `admin`, `editor`, `customer`), sau đó gán người dùng vào vai trò. Dễ quản trị cho 80% ứng dụng doanh nghiệp, nhưng dễ bị "bùng nổ vai trò" nếu luật phân quyền phức tạp.',
          '**ABAC (Attribute-Based Access Control):** Quyết định dựa trên tổ hợp thuộc tính của Chủ thể (phòng ban, cấp bậc), Tài nguyên (`ownerId`, trạng thái `draft/published`) và Ngữ cảnh (giờ làm việc, dải IP văn phòng). Ví dụ: *"Nhân viên chỉ được sửa đơn hàng do chính mình tạo khi trạng thái chưa chốt thanh toán"*.',
          '**Nguyên tắc Deny-by-Default & Server-Side Enforcement:** Ẩn nút "Xóa" trên giao diện React/Vue chỉ là thẩm mỹ UX — tuyệt đối không phải bảo mật! Mọi quy tắc AuthZ bắt buộc phải kiểm tra lại ở phía Backend Server trên **từng endpoint**, mặc định là từ chối trừ khi khớp rõ ràng một quy tắc cho phép.',
        ],
      },
      {
        heading: '2. So sánh 5 cách lưu mật khẩu — từ thảm họa đến chuẩn OWASP',
        paragraphs: [
          'Tại sao không thể dùng mã hóa 2 chiều như AES-256 cho mật khẩu? Vì nguyên tắc **Tối thiểu đặc quyền**: bản thân hệ thống (và lập trình viên quản trị) **không bao giờ cần biết lại mật khẩu gốc** của người dùng! Hệ thống chỉ cần kiểm tra *"Mật khẩu khách vừa gõ có khớp với mật khẩu lúc đăng ký hay không?"* — đó là bài toán của hàm băm 1 chiều chậm (Password Hashing / KDF). Bảng dưới đây phân tích rõ hậu quả của từng phương pháp nếu file sao lưu Database bị rò rỉ:',
        ],
        table: {
          headers: ['Phương pháp lưu trong DB', 'Mức độ an toàn', 'Phân tích kỹ thuật khi DB bị lộ'],
          rows: [
            [
              'Plaintext (Chữ rõ)',
              '**Thảm họa (Cấm tuyệt đối)**',
              'Lộ DB hoặc nhân viên nội bộ xem bảng là mất toàn bộ tài khoản — kéo theo lộ mật khẩu dùng chung ở Gmail, ngân hàng của khách.',
            ],
            [
              'Mã hóa 2 chiều (AES-256)',
              '**Sai mục đích (Không dùng)**',
              'Mật khẩu không cần giải mã ngược; nếu kẻ tấn công chiếm được Server (có cả DB lẫn khóa AES), toàn bộ mật khẩu bị giải mã trong 1 giây.',
            ],
            [
              'MD5 / SHA-1 / SHA-256 thô',
              '**Nguy hiểm (Cấm dùng)**',
              'Chạy siêu nhanh trên GPU (50–100 tỷ phép băm/giây) và bị giải mã tức thì bằng Rainbow Table nếu thiếu Salt.',
            ],
            [
              '`bcrypt` (cost = 12) / `scrypt`',
              '**Tốt (Đạt chuẩn sản xuất)**',
              'Tự tích hợp Salt ngẫu nhiên + chỉnh được độ chậm; lưu ý `bcrypt` âm thầm cắt bỏ phần mật khẩu vượt quá 72 byte.',
            ],
            [
              '**`Argon2id`** (OWASP khuyên dùng #1)',
              '**Xuất sắc nhất hiện nay**',
              'Vô địch cuộc thi Password Hashing Competition: vừa chậm CPU vừa **ngốn RAM (Memory-Hard)** nên kháng hiệu quả cả GPU lẫn chip chuyên dụng ASIC.',
            ],
          ],
        },
      },
      {
        heading: '3. Giải phẫu chuỗi Hash Argon2id & phân biệt Salt vs Pepper',
        paragraphs: [
          'Một hiểu lầm phổ biến của người mới là nghĩ phải tạo thêm 3–4 cột phụ trong bảng `users` để lưu Salt, tên thuật toán và số vòng lặp. Thực tế, các thư viện chuẩn (`argon2`, `bcrypt`) đóng gói tất cả thành **đúng 1 chuỗi văn bản duy nhất** theo chuẩn PHC String Format lưu trong cột `password_hash`. Khi bạn nâng cấp cấu hình mạnh hơn (ví dụ tăng RAM từ 19 MB lên 64 MB), các tài khoản cũ vẫn xác minh bình thường nhờ tham số được ghi ngay trong chính chuỗi hash của họ!',
          'Ngoài **Salt** (công khai, ngẫu nhiên riêng từng user, lưu trong DB), các hệ thống tài chính còn bổ sung **Pepper**: một khóa bí mật chung lưu bên ngoài Database (trong AWS KMS, HashiCorp Vault hoặc biến môi trường máy chủ) dùng để trộn HMAC-SHA256 trước khi băm Argon2id. Nhờ Pepper, nếu kẻ tấn công chỉ khai thác SQL Injection để lấy bảng `users` mà không chiếm được máy chủ ứng dụng, chúng không thể dò mật khẩu ngoại tuyến được!',
        ],
        code: {
          language: 'text',
          caption: 'Cấu trúc 1 dòng password_hash chuẩn Argon2id (PHC Format — OWASP Recommendation)',
          content: `$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHQxMjM0NTY$RdescudvJCsgt3ub+b+dWRWJTmaaJObG
 │        │    │              │                   └─ Kết quả Hash (Base64)
 │        │    │              └─ Salt ngẫu nhiên 16 byte (riêng từng user, KHÔNG trùng lặp)
 │        │    └─ Tham số: m=19456 KiB (19 MB RAM), t=2 vòng lặp, p=1 luồng CPU
 │        └─ Phiên bản Argon2 (19 tương ứng v1.3)
 └─ Biến thể Argon2id (lai giữa Argon2i chống kênh kề + Argon2d chống GPU)`,
        },
      },
      {
        heading: '4. Phòng thủ toàn diện điểm nóng `POST /api/login` (Rate Limit, MFA & Passkey)',
        paragraphs: [
          'Băm mật khẩu tốt bảo vệ dữ liệu khi **Database bị đánh cắp (tấn công ngoại tuyến)**, nhưng thực tế phần lớn các vụ chiếm đoạt tài khoản hằng ngày diễn ra trực tuyến ngay trên API `/login`.',
          'Hai kỹ thuật phổ biến nhất là **Password Spraying** (thử 1 mật khẩu phổ biến như `"123456"` lên 100.000 tài khoản khác nhau để né giới hạn theo từng tài khoản) và **Credential Stuffing** (lấy hàng triệu cặp email/mật khẩu lộ từ các trang web bảo mật kém rồi chạy bot thử tự động lên trang của bạn).',
          'Để chặn đứng các đòn tấn công này, một cổng AuthN đạt chuẩn sản xuất kết hợp 4 lớp phòng thủ: (1) **Rate Limiting đa chiều** (theo cả IP, theo tài khoản đích và theo tổ hợp IP+tài khoản với thuật toán backoff tăng dần); (2) **Kiểm tra mật khẩu từng bị lộ (Breached Password Check)** theo khuyến nghị NIST SP 800-63B (ví dụ API k-Anonymity của Have I Been Pwned); (3) **Xác thực đa yếu tố (MFA)** như TOTP (Google Authenticator) và ưu tiên nhất hiện nay là **Passkey / WebAuthn** (khóa mật mã phần cứng gắn vân tay/FaceID, chống lừa đảo Phishing 100%); (4) **Ghi log kiểm toán (Audit Log)** mọi lần đăng nhập thất bại và thay đổi quyền hạn, tuyệt đối **KHÔNG BAO GIỜ ghi mật khẩu vào file log**.',
        ],
      },
      {
        heading: '5. Hướng dẫn từng bước: Đặc tả trọn vòng đời tài khoản & 6 luồng ngoại lệ an toàn',
        paragraphs: [
          'Trong dự án thực tế, phần lớn lỗ hổng bảo mật và lỗi trải nghiệm (UX) không nằm ở nút đăng nhập thành công mà nằm ở các **luồng ngoại lệ của vòng đời tài khoản**. Trước khi viết code hay kiểm thử, toàn đội cần chốt rõ 5 bước đặc tả từ lúc tạo tài khoản đến khi thu hồi phiên ngay lập tức:',
          '**Bước 1 (Đăng ký & Xác minh):** Chuẩn hóa email về chữ thường (`trim().toLowerCase()`), kiểm tra độ dài mật khẩu ≥ 12 ký tự và chặn mật khẩu từng lộ. Nếu email đã tồn tại, tránh báo *"Email đã đăng ký"* trên các hệ thống nhạy cảm; thay vào đó gửi email hướng dẫn đăng nhập hoặc khôi phục để chống lộ danh sách khách hàng.',
          '**Bước 2 (Đăng nhập sai 5 lần → Khóa tạm + Cảnh báo):** Đếm số lần sai trong cửa sổ 15 phút (Redis) theo từng tài khoản và IP. Chạm ngưỡng 5 lần thì khóa tạm 15 phút (hoặc bật CAPTCHA) kèm gửi email cảnh báo chủ tài khoản; **tuyệt đối không khóa vĩnh viễn** để tránh kẻ xấu cố tình nhập sai nhằm khóa sạch tài khoản khách hàng (Account Lockout DoS).',
          '**Bước 3 (Quên mật khẩu không lộ tài khoản):** Khi khách nhập email đặt lại mật khẩu, API luôn trả **`200 OK`** cùng câu thông báo trung tính bất kể email có tồn tại hay không. Sinh mã reset ngẫu nhiên 256-bit, chỉ lưu bản băm `SHA-256` vào DB với thời hạn 15 phút và đánh dấu đã dùng ngay sau 1 lần kích hoạt.',
          '**Bước 4 & 5 (Đổi mật khẩu & Admin khóa tài khoản ngay lập tức):** Ngay khi người dùng đổi mật khẩu thành công, tăng bộ đếm `token_version` trong DB/Redis để **thu hồi toàn bộ phiên đăng nhập trên các thiết bị khác**. Tương tự, khi Admin khóa tài khoản (`status = LOCKED`), hệ thống phải xóa toàn bộ Session/Refresh Token trong Redis và chặn ngay ở middleware AuthN — không được chờ JWT cũ tự hết hạn!',
        ],
        table: {
          headers: ['Luồng vòng đời tài khoản', 'Quy tắc bảo mật bắt buộc (Backend)', 'Thông điệp UX an toàn (Frontend)'],
          rows: [
            [
              '**1. Đăng ký tài khoản mới**',
              'Chuẩn hóa email, băm `Argon2id` + Salt, mật khẩu ≥ 12 ký tự, gửi link/OTP xác minh hạn 15 phút.',
              '*"Vui lòng kiểm tra hộp thư để hoàn tất xác minh tài khoản của bạn."*',
            ],
            [
              '**2. Đăng nhập sai (lần 1–4)**',
              'Tăng bộ đếm Redis (`TTL 15 phút`), chạy dummy hash nếu email không tồn tại để chống Timing Attack.',
              '*"Email hoặc mật khẩu chưa chính xác. Vui lòng thử lại."*',
            ],
            [
              '**3. Đăng nhập sai 5 lần liên tiếp**',
              'Đặt `locked_until = now + 15m`, trả `429 Too Many Requests`, gửi email cảnh báo kèm IP/thiết bị thử sai.',
              '*"Tài khoản tạm khóa 15 phút để bảo vệ an toàn. Vui lòng thử lại sau hoặc đặt lại mật khẩu."*',
            ],
            [
              '**4. Quên mật khẩu (Forgot Password)**',
              'Không kiểm tra lộ email; tạo token 256-bit, lưu `SHA-256(token)` hạn 15 phút, dùng đúng 1 lần; rate limit 3 lần/giờ.',
              '*"Nếu email hợp lệ, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu trong ít phút."*',
            ],
            [
              '**5. Đổi mật khẩu thành công**',
              'Yêu cầu nhập lại mật khẩu cũ, tăng `token_version = token_version + 1`, xóa mọi phiên/Refresh Token ở thiết bị khác, gửi email thông báo.',
              '*"Đổi mật khẩu thành công. Tất cả các thiết bị khác đã được đăng xuất tự động."*',
            ],
            [
              '**6. Admin khóa / Vô hiệu hóa tài khoản**',
              'Cập nhật `status = LOCKED`, xóa sạch Session trong Redis + đẩy `user_id` vào danh sách thu hồi tức thì; ghi Audit Log người khóa và lý do.',
              '*"Tài khoản của bạn đã tạm ngưng hoạt động. Vui lòng liên hệ bộ phận hỗ trợ."*',
            ],
          ],
        },
        code: {
          language: 'text',
          caption: 'Luồng trạng thái Khóa tạm (Account Lockout) & Thu hồi phiên tức thì (Session Revocation)',
          content: `[LUỒNG 1: ĐĂNG NHẬP SAI 5 LẦN -> KHÓA TẠM CHỐNG BRUTE-FORCE]
POST /api/login (email, password)
  ├─ 1) Kiểm tra Redis: lock:user:{email} còn hạn?
  │     └─ CÓ -> Trả 429 Too Many Requests + Retry-After: 900s (KHÔNG băm Argon2id!)
  ├─ 2) Kiểm tra users.status === 'ACTIVE'?
  │     └─ LOCKED -> Trả 403 ACCOUNT_LOCKED (Chặn ngay lập tức!)
  ├─ 3) Xác minh Argon2id (hoặc dummy hash nếu không tìm thấy email)
  │     ├─ KHỚP -> Xóa bộ đếm fail:user:{email} -> Tạo phiên mới -> 200 OK
  │     └─ SAI  -> INCR fail:user:{email} (EXPIRE 900s)
  │           ├─ count < 5  -> Trả 401 "Email hoặc mật khẩu chưa chính xác"
  │           └─ count >= 5 -> SET lock:user:{email} EX 900
  │                         -> Gửi email cảnh báo + Ghi Audit Log -> Trả 429

[LUỒNG 2: ĐỔI MẬT KHẨU / ADMIN KHÓA -> ĐÁ VĂNG MỌI THIẾT BỊ NGAY LẬP TỨC]
Thao tác nhạy cảm xảy ra:
  ├─ Đổi mật khẩu:  UPDATE users SET password_hash = $1, token_version = token_version + 1
  │                 DELETE FROM refresh_tokens WHERE user_id = $2 AND session_id != $current
  │                 SET redis["tv:" + user_id] = new_token_version
  │
  └─ Admin khóa:    UPDATE users SET status = 'LOCKED', token_version = token_version + 1
                    DELETE FROM sessions WHERE user_id = $1 (xóa sạch 100% thiết bị)
                    SET redis["revoked:" + user_id] = "LOCKED" (TTL >= max JWT exp)

Mọi API Request sau đó qua AuthN Middleware:
  -> Kiểm tra redis["revoked:" + user_id] VÀ jwt.tv === redis["tv:" + user_id]
  -> Sai lệch hoặc bị khóa -> Trả 401/403 NGAY TỨC THÌ (0 giây độ trễ)!`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'User Enumeration & Timing Attack trên màn hình Đăng nhập',
        scenario:
          'API `/login` trả về *"Email không tồn tại"* (trong 4 ms vì chỉ tra DB rồi thoát ngay) nếu sai email, và trả về *"Sai mật khẩu"* (sau 190 ms băm Argon2id) nếu đúng email nhưng sai mật khẩu.',
        impact:
          'Kẻ tấn công quét danh sách 1 triệu email để biết chính xác ai có tài khoản ngân hàng, phòng khám hay sàn tiền số — kể cả khi bạn đã sửa thông báo lỗi giống nhau, kẻ tấn công vẫn phân biệt được chỉ bằng cách **đo thời gian phản hồi 4 ms vs 190 ms**!',
        mitigation:
          'Luôn trả về một thông báo chung duy nhất (*"Email hoặc mật khẩu không đúng"*), đồng thời **chạy băm Argon2id với một chuỗi hash giả (dummy hash)** khi không tìm thấy email để thời gian phản hồi luôn đồng đều ~190 ms, và dùng so sánh thời gian hằng số (`crypto.timingSafeEqual`).',
      },
      {
        title: 'DoS tài nguyên CPU/RAM bằng mật khẩu dài 10 MB hoặc bão Request vào `/login`',
        scenario:
          'Vì Argon2id/bcrypt cố tình tiêu tốn ~200 ms CPU và ~20–64 MB RAM mỗi lần xác minh, kẻ tấn công gửi 500 request `/login` mỗi giây kèm mật khẩu dài 10 MB.',
        impact:
          'Toàn bộ CPU và RAM của Auth Server chạm trần 100% (OOM Kill), làm tê liệt chức năng đăng nhập của hàng trăm nghìn người dùng thật!',
        mitigation:
          'Kiểm tra và từ chối sớm mật khẩu vượt quá giới hạn hợp lý (ví dụ 128 ký tự — vẫn đủ dài cho cụm mật khẩu passphrase), áp dụng Rate Limit tại tầng Edge/WAF trước khi tới hàm băm, và tách riêng Worker Pool/Semaphore giới hạn số phép băm Argon2id chạy song song.',
      },
      {
        title: 'Cái bẫy 72 byte âm thầm của `bcrypt` với mật khẩu dài hoặc tiếng Việt UTF-8',
        scenario:
          'Người dùng đặt cụm mật khẩu dài 85 ký tự (hoặc chuỗi tiếng Việt có dấu chiếm 2–3 byte/ký tự) trên hệ thống dùng `bcrypt`.',
        impact:
          'Thuật toán `bcrypt` mặc định **âm thầm cắt bỏ mọi ký tự sau byte thứ 72**! Điều đó có nghĩa mật khẩu 85 ký tự với 13 ký tự cuối gõ bừa bất kỳ thứ gì vẫn đăng nhập thành công, gây bất ngờ và giảm độ entropy thực tế.',
        mitigation:
          'Ưu tiên chuyển sang **`Argon2id`** (không bị giới hạn 72 byte). Nếu hệ thống cũ bắt buộc dùng `bcrypt`, hãy giới hạn rõ độ dài tối đa 72 byte (tính theo UTF-8 `Buffer.byteLength`) hoặc tiền băm `SHA-256` (xuất Base64 44 byte) trước khi đưa vào `bcrypt`.',
      },
      {
        title: 'Quyền hạn bị sót khi bỏ quên kiểm tra AuthZ ở các API phụ (Batch / Export / Webhook)',
        scenario:
          'Đội phát triển gắn middleware `requireAdmin` rất cẩn thận cho màn hình danh sách người dùng `GET /api/admin/users`, nhưng lại quên gắn cho API xuất file `POST /api/admin/users/export` vừa viết vội trước ngày ra mắt.',
        impact:
          'Bất kỳ tài khoản khách hàng bình thường nào chỉ cần biết đường dẫn endpoint (đọc từ bundle JS Frontend) là xuất sạch toàn bộ danh sách dữ liệu khách hàng của công ty!',
        mitigation:
          'Áp dụng kiến trúc **Deny-by-Default**: gắn middleware xác thực & phân quyền ở cấp Router/Namespace (`/api/admin/*`) thay vì nhớ đâu gắn đó từng route lẻ, và viết bài kiểm thử tự động (Integration Test) xác nhận vai trò thấp luôn nhận `403` trên mọi route quản trị.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách trả mã lỗi HTTP khi kiểm tra xác thực và phân quyền API',
        junior: 'Cứ lỗi đăng nhập hay lỗi thiếu quyền đều trả chung `401` (hoặc tệ hơn là trả `200 OK` kèm `{ "error": "no permission" }`).',
        senior:
          'Phân biệt sắc nét: chưa đăng nhập / phiên hết hạn → **`401 Unauthorized`** (để Frontend tự gọi Refresh Token hoặc điều hướng sang Login); đã xác thực nhưng không đủ quyền → **`403 Forbidden`** (Frontend giữ nguyên phiên đăng nhập và hiển thị cảnh báo thiếu quyền).',
      },
      {
        topic: 'Nâng cấp hệ thống cũ đang lưu mật khẩu bằng MD5',
        junior: 'Bắt toàn bộ 2 triệu khách hàng bấm "Quên mật khẩu" để đặt lại mật khẩu mới cùng một ngày, gây quá tải tổng đài CSKH và sụt doanh thu.',
        senior:
          'Áp dụng **Transparent Migration (Di trú trong suốt)**: (1) Chạy batch bọc toàn bộ hash MD5 cũ trong DB thành `Argon2id(md5_cũ)` ngay đêm nay để bảo vệ DB nếu rò rỉ; (2) Mỗi khi khách đăng nhập thành công bằng mật khẩu gốc, tính lại `Argon2id(password)` thuần và cập nhật đè vào DB một cách âm thầm.',
      },
      {
        topic: 'Kiểm tra quyền hạn người dùng ở Frontend vs Backend',
        junior: 'Chỉ ẩn nút "Xóa bài viết" bằng `if (user.role === "admin")` trong React/Vue rồi tin rằng người dùng thường không thể xóa được.',
        senior:
          'Coi Frontend hoàn toàn không đáng tin (Untrusted Client): ẩn nút trên UI chỉ để tối ưu trải nghiệm, còn mọi quy tắc phân quyền RBAC + kiểm tra quyền sở hữu tài nguyên (Ownership) bắt buộc thực thi lại 100% tại Backend API.',
      },
      {
        topic: 'Thiết kế chính sách mật khẩu cho người dùng cuối',
        junior: 'Ép mật khẩu phải đủ 4 loại ký tự (hoa, thường, số, ký tự đặc biệt) tối đa 16 ký tự và bắt buộc đổi định kỳ mỗi 90 ngày.',
        senior:
          'Tuân thủ chuẩn **NIST SP 800-63B**: ưu tiên độ dài tối thiểu ≥ 12 ký tự (hỗ trợ passphrase có dấu cách), không bắt đổi mật khẩu định kỳ vô nghĩa, chặn mật khẩu nằm trong danh sách từng bị rò rỉ và khuyến khích bật MFA / Passkey.',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần dùng SHA-256 cộng thêm một chuỗi Salt ngẫu nhiên là đã đủ an toàn để lưu mật khẩu.',
        truth:
          'CHƯA ĐỦ! Salt chỉ chống được Rainbow Table và giấu việc 2 tài khoản trùng mật khẩu, nhưng **không hề làm chậm tốc độ tính toán của GPU**. Kẻ tấn công vẫn dễ dàng thử hàng chục tỷ mật khẩu mỗi giây trên từng tài khoản bằng `SHA256(pass + salt)`. Bắt buộc phải dùng hàm băm chậm tốn RAM chuyên dụng như **Argon2id** hoặc **bcrypt**.',
      },
      {
        myth: 'Mã lỗi `401 Unauthorized` có nghĩa là "Đã đăng nhập nhưng không có quyền (Authorization)".',
        truth:
          'Đây là "cú lừa đặt tên" nổi tiếng nhất của chuẩn HTTP năm 1997! Theo RFC 9110, **`401 Unauthorized`** thực chất mang nghĩa **Unauthenticated** (Chưa chứng minh danh tính). Còn "Đã đăng nhập nhưng không đủ quyền" phải là **`403 Forbidden`**.',
      },
      {
        myth: 'Nên bắt người dùng đổi mật khẩu mỗi 90 ngày để tăng cường bảo mật.',
        truth:
          'Theo nghiên cứu thực nghiệm và hướng dẫn hiện đại của **NIST SP 800-63B**, ép đổi mật khẩu định kỳ thực tế làm bảo mật **YẾU ĐI** vì người dùng chỉ sửa số cuối (`HaNoi2026!` → `HaNoi2027!`) hoặc ghi ra giấy dán lên màn hình. Chỉ bắt đổi mật khẩu khi có dấu hiệu nghi ngờ tài khoản bị xâm nhập.',
      },
      {
        myth: 'Nếu băm mật khẩu bằng SHA-256 ngay trên trình duyệt rồi gửi lên Server thì sẽ bảo mật hơn gấp đôi.',
        truth:
          'Nếu Server tin tưởng lưu thẳng chuỗi SHA-256 nhận từ trình duyệt mà không băm lại, chuỗi SHA-256 đó **biến thành mật khẩu gốc mới luôn** (lỗi Pass-the-Hash: kẻ trộm DB chỉ cần gửi thẳng chuỗi hash đó là đăng nhập thành công mà không cần biết mật khẩu thật!). Đường truyền đã được HTTPS/TLS bảo vệ; việc băm bằng Argon2id + Salt BẮT BUỘC phải thực hiện ở phía Server.',
      },
    ],
    references: [
      {
        label: 'OWASP Cheat Sheet — Password Storage (Argon2id / bcrypt / scrypt)',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',
      },
      {
        label: 'OWASP Cheat Sheet — Authorization & Chống IDOR/BOLA',
        url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html',
      },
      {
        label: 'NIST SP 800-63B — Digital Identity Guidelines (Authentication)',
        url: 'https://pages.nist.gov/800-63-3/sp800-63b.html',
      },
      {
        label: 'MDN Web Docs — HTTP 401 Unauthorized vs 403 Forbidden',
        url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/403',
      },
    ],
  },
  realWorld: [
    {
      app: 'LinkedIn (2012) & Adobe (2013)',
      tag: 'Bài học lịch sử Password Storage',
      title: '6,5 triệu mật khẩu SHA-1 không Salt bị bẻ khóa trong 72 giờ và bài học mã hóa AES 2 chiều',
      story:
        'Năm 2012, cơ sở dữ liệu của LinkedIn bị rò rỉ với hơn 6,5 triệu mật khẩu chỉ băm bằng **SHA-1 không có Salt** — chỉ trong 3 ngày, hơn 90% mật khẩu đã bị bẻ khóa bằng GPU phổ thông. Một năm sau, sự cố 153 triệu tài khoản Adobe còn gây chấn động hơn khi hệ thống dùng **mã hóa 2 chiều 3DES chế độ ECB** thay vì băm 1 chiều có Salt, khiến mọi người dùng trùng mật khẩu có cùng một khối mã hóa giống hệt nhau và bị giải mã hàng loạt chỉ từ cột gợi ý mật khẩu!',
      takeaway:
        'Luôn thiết kế Database với giả định **"Một ngày nào đó file sao lưu DB sẽ rơi vào tay kẻ tấn công"** — `Argon2id` + Salt ngẫu nhiên là tuyến phòng thủ cuối cùng bảo vệ khách hàng của bạn.',
    },
    {
      app: 'Vietcombank / Techcombank / MoMo (Ngân hàng số tại Việt Nam)',
      tag: 'AuthN Đa tầng + RBAC + Rate Limit',
      title: 'Cách ứng dụng tài chính Việt Nam kết hợp AuthN chặt chẽ và kiểm tra AuthZ theo hạn mức',
      story:
        'Trên các ứng dụng ngân hàng số tại Việt Nam, đăng nhập (AuthN) không chỉ dừng ở mật khẩu băm chậm mà còn gắn liền định danh thiết bị (Device Binding), sinh trắc học (FaceID/Vân tay) và khóa tạm tài khoản ngay sau 5 lần nhập sai liên tiếp để chống Brute-force. Khi thực hiện chuyển tiền, lớp phân quyền (AuthZ / ABAC) còn kiểm tra thêm thuộc tính ngữ cảnh: giao dịch vượt quá 10 triệu đồng hoặc tổng hạn mức trong ngày vượt 20 triệu đồng (theo Quyết định 2345 của Ngân hàng Nhà nước) bắt buộc phải xác thực bước nâng cao (Step-up Authentication) bằng quét khuôn mặt đối chiếu CCCD gắn chip.',
      takeaway:
        'Trong thực tế, AuthN và AuthZ không chỉ xảy ra 1 lần lúc bấm Login — các thao tác rủi ro cao luôn áp dụng Step-up AuthN và kiểm tra AuthZ theo ngữ cảnh (ABAC).',
    },
    {
      app: 'GitHub & các nền tảng SaaS lớn (Auth0 / Okta)',
      tag: 'Chống Credential Stuffing & Passkey',
      title: 'Chặn hàng triệu lượt dò mật khẩu tự động mỗi ngày và dịch chuyển sang Passkey',
      story:
        'Các nền tảng lớn như GitHub ghi nhận hàng triệu yêu cầu Credential Stuffing mỗi ngày từ các mạng botnet sử dụng danh sách email/mật khẩu bị rò rỉ từ những trang web nhỏ khác. Để bảo vệ người dùng, GitHub bắt buộc bật xác thực 2 lớp (2FA/TOTP/Passkey) cho mọi tài khoản đóng góp mã nguồn, kết hợp đối chiếu mật khẩu lúc đăng ký với cơ sở dữ liệu mật khẩu bị lộ và luôn giữ thời gian phản hồi đăng nhập ổn định để triệt tiêu Timing Attack.',
      takeaway:
        'Bảo vệ mật khẩu hiện đại là cuộc chiến tổng lực: Argon2id cho DB, Rate Limit + Breached Check cho API, và MFA/Passkey cho người dùng cuối.',
    },
  ],
  lab: {
    summary:
      'Thực hành ngay trên Windows PowerShell để đo sự chênh lệch tốc độ hàng trăm lần giữa `SHA-256` siêu nhanh và hàm băm chậm tốn RAM `scrypt` (tích hợp sẵn trong Node.js), kiểm chứng tác dụng của Salt ngẫu nhiên và so sánh phản hồi HTTP `401` vs `403` bằng `curl.exe`.',
    tools: ['Windows PowerShell', 'Node.js (module `crypto` tích hợp sẵn)', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Kiểm tra môi trường Node.js và `curl.exe` trên Windows',
        instruction:
          'Mở Windows PowerShell và kiểm tra xem máy bạn đã có sẵn Node.js để chạy các hàm mật mã tích hợp hay chưa.',
        command: 'node -v',
        expectedOutput: 'v20.11.0',
        tip: 'Mọi phiên bản Node.js từ v16 trở lên đều có sẵn module `crypto` hỗ trợ `scryptSync` và `timingSafeEqual` mà không cần cài thêm thư viện ngoài.',
      },
      {
        title: 'Bước 2: Đo tốc độ băm `SHA-256` vs `scrypt` (Memory-Hard) & kiểm chứng Salt ngẫu nhiên',
        instruction:
          'Chạy lệnh Node.js sau để so sánh thời gian tính toán giữa `SHA-256` và `scrypt`, đồng thời quan sát cùng mật khẩu `"HaNoi2026"` tạo ra 2 chuỗi hash hoàn toàn khác nhau nhờ Salt ngẫu nhiên 16 byte.',
        command:
          'node -e "const c=require(\'crypto\'); console.time(\'SHA256\'); c.createHash(\'sha256\').update(\'HaNoi2026\').digest(\'hex\'); console.timeEnd(\'SHA256\'); console.time(\'scrypt_N16384\'); const s1=c.randomBytes(16).toString(\'hex\'), s2=c.randomBytes(16).toString(\'hex\'); const h1=c.scryptSync(\'HaNoi2026\',s1,32,{N:16384}).toString(\'hex\'); console.timeEnd(\'scrypt_N16384\'); const h2=c.scryptSync(\'HaNoi2026\',s2,32,{N:16384}).toString(\'hex\'); console.log({h1:h1.slice(0,24), h2:h2.slice(0,24), same: h1===h2});"',
        expectedOutput:
          "SHA256: 0.214ms\nscrypt_N16384: 48.620ms\n{ h1: '8a4f91c20e7b115d39fa6c02', h2: 'd419e80b5c31a7f24409be11', same: false }",
        tip: 'Hãy thử tăng tham số `N` từ `16384` lên `65536` (tốn RAM và thời gian gấp 4 lần, khoảng ~180 ms) để cảm nhận trực tiếp khái niệm Work Factor!',
      },
      {
        title: 'Bước 3: Mô phỏng so sánh thời gian hằng số (`timingSafeEqual`) chống Timing Attack',
        instruction:
          'Chạy đoạn mã ngắn sau để xem cách Node.js dùng `crypto.timingSafeEqual` so sánh 2 Buffer hash một cách an toàn thay vì dùng toán tử `===` thông thường.',
        command:
          'node -e "const c=require(\'crypto\'); const salt=c.randomBytes(16).toString(\'hex\'); const stored=c.scryptSync(\'MatKhauManh2026!\',salt,32); const attempt=c.scryptSync(\'MatKhauManh2026!\',salt,32); const wrong=c.scryptSync(\'SaiMatKhau\',salt,32); console.log({match: c.timingSafeEqual(stored, attempt), wrongMatch: c.timingSafeEqual(stored, wrong)});"',
        expectedOutput: '{ match: true, wrongMatch: false }',
        tip: 'Lưu ý: `crypto.timingSafeEqual(a, b)` yêu cầu 2 Buffer phải có cùng độ dài `byteLength` (nếu khác độ dài hàm sẽ báo lỗi) — đây cũng là một lý do nên so sánh trên 2 chuỗi hash cố định 32 byte thay vì so sánh mật khẩu gốc!',
      },
      {
        title: 'Bước 4: Quan sát mã lỗi `401 Unauthorized` thật bằng `curl.exe`',
        instruction:
          'Gọi tới endpoint kiểm thử `401` của `httpbin.org` bằng `curl.exe -i` để xem tận mắt dòng trạng thái và header `WWW-Authenticate` đặc trưng của lỗi chưa xác thực.',
        command: 'curl.exe -i https://httpbin.org/status/401',
        expectedOutput:
          'HTTP/1.1 401 UNAUTHORIZED\nwww-authenticate: Basic realm="Fake Realm"\ncontent-length: 0',
        tip: 'Trên Windows PowerShell luôn gõ `curl.exe` (có đuôi `.exe`) để gọi đúng công cụ curl thật thay vì bí danh `Invoke-WebRequest` mặc định của PowerShell.',
      },
      {
        title: 'Bước 5: Đối chiếu với mã lỗi `403 Forbidden` bằng `curl.exe`',
        instruction:
          'Gọi tiếp endpoint kiểm thử `403` để thấy phản hồi `403 Forbidden` KHÔNG có header yêu cầu đăng nhập lại `WWW-Authenticate` như `401`.',
        command: 'curl.exe -i https://httpbin.org/status/403',
        expectedOutput:
          'HTTP/1.1 403 FORBIDDEN\ncontent-type: text/html; charset=utf-8\ncontent-length: 0',
        tip: 'Khi viết API, trả đúng `401` hay `403` giúp đội Frontend viết bộ chặn (Axios/Fetch Interceptor) tự động xử lý Refresh Token mà không bị vòng lặp vô tận.',
      },
    ],
    reflectionQuestions: [
      'Tại sao Salt KHÔNG cần phải giấu bí mật (có thể lưu công khai ngay trong chuỗi `password_hash` ở Database) mà vẫn chống được tấn công Rainbow Table 100%?',
      'Nếu hệ thống của bạn dùng `bcrypt` và một khách hàng đặt cụm mật khẩu tiếng Việt dài 90 byte, rủi ro bất ngờ nào sẽ xảy ra?',
      'Khi kiểm tra quyền truy cập vào API xem hóa đơn `GET /api/invoices/5024`, vì sao có lúc đội bảo mật cố tình trả `404 Not Found` thay vì `403 Forbidden`?',
      'Nếu bạn tăng thời gian chạy của Argon2id lên 2 giây/lần để "siêu bảo mật", điều gì sẽ xảy ra với máy chủ khi có 100 người dùng đăng nhập cùng lúc lúc 9 giờ sáng?',
    ],
  },
  quiz: [
    {
      id: 'm6-01-q1',
      kind: 'single',
      prompt: 'Sự khác biệt chính xác nhất giữa Authentication (AuthN) và Authorization (AuthZ) là gì?',
      options: [
        'AuthN thực thi bằng Cookie/JWT trên trình duyệt, còn AuthZ chỉ kiểm tra danh sách vai trò trong SQL',
        'AuthN kiểm tra quyền truy cập tài nguyên (RBAC), còn AuthZ xác minh chữ ký mã hóa của phiên',
        'AuthN xác minh danh tính ("bạn là ai?"), còn AuthZ kiểm tra quyền hạn tài nguyên',
        'AuthN chỉ chạy một lần duy nhất lúc đăng ký tài khoản, còn AuthZ chạy ở mỗi lần đăng nhập lại',
      ],
      correctIndex: 2,
      explanation:
        'AuthN trả lời câu hỏi danh tính (bạn có đúng là người bạn tự nhận không?), còn AuthZ trả lời câu hỏi quyền hạn (với danh tính đó, bạn có được phép đọc/sửa/xóa tài nguyên này không?).',
    },
    {
      id: 'm6-01-q2',
      kind: 'incident',
      context:
        'Một nhân viên kế toán đã đăng nhập thành công vào hệ thống nội bộ và đang có phiên hợp lệ. Khi cô ấy vô tình bấm vào đường link `/api/admin/delete-user` do đồng nghiệp gửi nhầm, Backend trả về mã lỗi `401 Unauthorized` khiến Frontend tự động xóa phiên và đá cô ấy văng ra màn hình Đăng nhập!',
      prompt: 'Lỗi thiết kế ở đây là gì và Backend phải trả về mã HTTP nào mới đúng chuẩn?',
      options: [
        'Trả về **`403 Forbidden`** vì đã xác thực danh tính, chỉ là thiếu quyền quản trị',
        'Trả về `200 OK` kèm trường `allowed: false` để Axios Interceptor không tự động đăng xuất phiên',
        'Trả về `401 Unauthorized` nhưng bỏ header `WWW-Authenticate` để trình duyệt giữ nguyên phiên cũ',
        'Trả về `400 Bad Request` kèm thông báo thiếu quyền để tránh kích hoạt luồng Refresh Token',
      ],
      correctIndex: 0,
      explanation:
        '`401` chỉ dành cho trường hợp chưa đăng nhập hoặc phiên/token đã hết hạn. Khi danh tính đã hợp lệ nhưng thiếu quyền hạn, bắt buộc trả `403 Forbidden` để Frontend giữ nguyên trạng thái đăng nhập.',
    },
    {
      id: 'm6-01-q3',
      kind: 'single',
      prompt: 'Vì sao các chuyên gia bảo mật CẤM dùng `SHA-256` thô (kể cả có thêm Salt) để lưu mật khẩu trong Database?',
      options: [
        'Vì SHA-256 là hàm mã hóa đối xứng 2 chiều nên kẻ trộm DB chỉ cần dùng Salt là giải mã ngược lại được',
        'Vì thuật toán SHA-256 chỉ xử lý được mật khẩu dài tối đa 32 ký tự và tự động cắt bỏ phần dư phía sau',
        'Vì SHA-256 dễ xảy ra đụng độ hash (collision) trên chuỗi ngắn khiến hai mật khẩu khác nhau cùng khớp',
        'Vì SHA-256 chạy quá nhanh, giúp GPU dò hàng chục tỷ mật khẩu mỗi giây nếu DB bị lộ',
      ],
      correctIndex: 3,
      explanation:
        'SHA-256 được thiết kế tối ưu tốc độ. Với mật khẩu, ta bắt buộc cần thuật toán băm CHẬM và tốn RAM có chủ đích (Memory-Hard) như `Argon2id` hoặc `bcrypt`/`scrypt` để chặn đứng brute-force bằng GPU/ASIC.',
    },
    {
      id: 'm6-01-q4',
      kind: 'incident',
      context:
        'Đội kiểm thử bảo mật (Pentest) thử gửi 2 request tới `POST /api/login`: (1) Với email chưa đăng ký `ghost@test.vn`, API phản hồi sau **5 ms**; (2) Với email thật của Giám đốc `ceo@company.vn` kèm mật khẩu sai, API phản hồi sau **210 ms** dù cả hai đều trả chung một câu thông báo `"Sai email hoặc mật khẩu"`.',
      prompt: 'Lỗ hổng đang tồn tại là gì và cách vá triệt để nhất là gì?',
      options: [
        'Lỗ hổng **Credential Stuffing** — cần giảm thời gian chạy Argon2id xuống dưới 5 ms để hai mốc bằng nhau',
        'Lỗ hổng **Timing Attack (User Enumeration)** — cần băm dummy hash khi không thấy email',
        'Lỗ hổng **Pass-the-Hash** — cần băm mật khẩu bằng SHA-256 ngay trên trình duyệt trước khi gửi lên',
        'Không có lỗ hổng nào vì thông báo lỗi trả về giống hệt nhau và đã chạy trên kết nối HTTPS',
      ],
      correctIndex: 1,
      explanation:
        'Chênh lệch 5 ms vs 210 ms đủ để kẻ tấn công viết script quét hàng trăm nghìn email và xác định chính xác tài khoản nào có thật trong hệ thống (Timing-based User Enumeration). Chạy dummy hash giúp cân bằng thời gian xử lý.',
    },
    {
      id: 'm6-01-q5',
      kind: 'single',
      prompt: 'Vai trò chính xác của **Salt ngẫu nhiên duy nhất cho từng tài khoản** khi băm mật khẩu là gì?',
      options: [
        'Giúp làm chậm tốc độ tính toán trên GPU tương đương việc tăng hệ số Work Factor của hàm băm',
        'Làm khóa bí mật tách biệt ngoài Database (như KMS/Vault) để kẻ trộm file SQL không thể thử dò',
        'Làm hai mật khẩu trùng nhau ra hai hash khác nhau, vô hiệu hóa bảng Rainbow Table',
        'Che giấu độ dài mật khẩu gốc khi truyền từ trình duyệt lên Backend trước khi vào lớp TLS',
      ],
      correctIndex: 2,
      explanation:
        'Salt độc nhất cho từng user buộc kẻ tấn công phải tốn công bẻ khóa riêng từng dòng tài khoản thay vì tra cứu 1 lần trên bảng tính sẵn (Rainbow Table) cho hàng triệu user.',
    },
    {
      id: 'm6-01-q6',
      kind: 'single',
      prompt: 'Thuật toán băm mật khẩu nào được OWASP khuyến nghị ưu tiên số 1 hiện nay nhờ vừa chậm CPU vừa tốn RAM (Memory-Hard)?',
      options: ['PBKDF2-SHA256', 'HMAC-SHA512', 'AES-256-GCM', 'Argon2id'],
      correctIndex: 3,
      explanation:
        'Argon2id là chuẩn hiện đại số 1 của OWASP vì thiết kế Memory-Hard kháng hiệu quả cả GPU lẫn phần cứng chuyên dụng ASIC, đồng thời không bị giới hạn cắt chuỗi 72 byte như bcrypt.',
    },
  ],
  interview: [
    {
      question: 'Phân biệt nhanh **Salt** và **Pepper** trong thiết kế lưu trữ mật khẩu an toàn?',
      answer:
        '**Salt** là chuỗi ngẫu nhiên công khai (≥ 16 byte), **duy nhất cho từng tài khoản** và được lưu chung ngay trong cột `password_hash` của Database — mục đích chống Rainbow Table và chống lộ việc 2 user dùng chung mật khẩu. **Pepper** là một **khóa bí mật chung toàn hệ thống** lưu tách biệt bên ngoài Database (trong HSM, AWS KMS/Vault hoặc biến môi trường ứng dụng), dùng để trộn HMAC trước khi đưa vào Argon2id: nếu kẻ tấn công chỉ lấy được file backup SQL (ví dụ qua SQL Injection) mà không chiếm được máy chủ ứng dụng để lấy Pepper, chúng gần như không thể bẻ khóa mật khẩu ngoại tuyến được!',
    },
    {
      question: 'Làm sao thiết kế phân quyền (AuthZ) cho một sàn thương mại điện tử để tránh lỗ hổng IDOR/BOLA?',
      answer:
        'Không chỉ kiểm tra vai trò (RBAC, ví dụ `role === "buyer"` hay `"seller"`), mọi API truy xuất/sửa/xóa tài nguyên phải kiểm tra **quyền sở hữu (Ownership / ABAC)** ngay ở tầng truy vấn dữ liệu (ví dụ `WHERE order_id = $1 AND buyer_id = $2` lấy `$2` từ phiên đã xác thực ở Server, tuyệt đối không tin `userId` gửi từ body/query Client). Ngoài ra áp dụng Deny-by-Default ở cấp router, sử dụng UUID thay vì ID tuần tự khi phù hợp (chỉ là lớp phòng thủ phụ, không thay thế kiểm tra quyền!) và viết automated test cho các kịch bản truy cập chéo tài khoản.',
    },
    {
      question: 'Theo chuẩn NIST SP 800-63B hiện đại, chính sách mật khẩu tốt nên thiết kế thế nào thay vì ép đổi mật khẩu 90 ngày/lần?',
      answer:
        'Ưu tiên **độ dài** (tối thiểu 12 ký tự, hỗ trợ cụm mật khẩu dài tới 64–128 ký tự có dấu cách và ký tự Unicode), bỏ các quy tắc phức tạp cứng nhắc dễ làm người dùng đặt mật khẩu dễ đoán (`P@ssw0rd1`), **không ép đổi mật khẩu định kỳ** trừ khi phát hiện lộ lọt, kiểm tra mật khẩu đăng ký với danh sách mật khẩu từng bị lộ (Breached Passwords), và kết hợp triển khai **MFA (TOTP) / Passkey (WebAuthn)**.',
    },
  ],
  deliverable: {
    title: 'Lập kế hoạch di trú mật khẩu từ MD5 sang Argon2id (Zero-Downtime) & gia cố cổng đăng nhập',
    brief: `Bạn tiếp nhận một hệ thống thương mại điện tử có 1.500.000 tài khoản đang lưu mật khẩu bằng \`MD5(password)\` không Salt. Hãy viết tài liệu kỹ thuật gồm 4 phần:
1) Kế hoạch bảo vệ khẩn cấp ngay đêm nay (Batch Offline Migration) để nếu DB bị rò rỉ vào ngày mai thì hacker không còn bẻ khóa được bằng Rainbow Table MD5
2) Luồng di trú trong suốt (Lazy Upgrade) khi người dùng đăng nhập lại mà không bắt khách hàng đặt lại mật khẩu
3) Thiết kế gia cố endpoint \`POST /api/login\` chống Brute-force, Credential Stuffing, Timing Attack và DoS CPU
4) Chiến lược xử lý nhóm tài khoản "ngủ đông" không đăng nhập sau 12 tháng.`,
    rubric: [
      '30% Bọc hash cũ tức thì bằng batch nền: `password_hash = Argon2id(md5_cũ)` kèm cột `hash_version = "md5_argon2id"` (chạy theo lô nhỏ tránh khóa bảng DB)',
      '30% Luồng Lazy Upgrade lúc đăng nhập: xác minh bằng `Argon2id(MD5(input))` → nếu khớp lập tức tính lại `Argon2id(input)` thuần và cập nhật `hash_version = "argon2id"`',
      '25% Gia cố `POST /api/login`: Rate limit đa chiều (IP + Email), thông báo lỗi đồng nhất + dummy hash chống Timing Attack, giới hạn độ dài mật khẩu ≤ 128 byte',
      '15% Xử lý tài khoản ngủ đông: giữ nguyên lớp bọc `md5_argon2id` an toàn hoặc ép đặt lại mật khẩu khi quay lại sau 12 tháng, có kế hoạch theo dõi tỷ lệ chuyển đổi qua metrics',
    ],
    sampleSolution: `- **1) Bảo vệ tức thì ngay đêm nay (Offline Batch Migration):**
  - Thêm cột \`hash_version\` (mặc định \`"md5"\`) vào bảng \`users\`.
  - Viết worker chạy theo lô nhỏ (ví dụ 500 dòng/lô có sleep 50 ms để không làm chậm DB sản xuất): đọc từng \`md5_hash\`, băm bọc thêm lớp \`Argon2id(md5_hash)\` (m=19456, t=2, p=1) với Salt ngẫu nhiên 16 byte rồi cập nhật \`hash_version = "md5_argon2id"\`.
  - Từ thời điểm hoàn tất batch, nếu file backup DB bị đánh cắp, toàn bộ bảng Rainbow Table MD5 trở nên vô dụng!
- **2) Di trú trong suốt lúc đăng nhập (Lazy Upgrade):**
  - Khi người dùng gửi \`email + input\` vào \`POST /api/login\`:
    - Nếu \`hash_version === "md5_argon2id"\`: tính \`legacy = MD5(input)\`, gọi \`argon2.verify(storedHash, legacy)\`. Nếu đúng, lập tức băm thuần \`newHash = await argon2.hash(input)\` và cập nhật \`password_hash = newHash, hash_version = "argon2id"\` trong DB. Người dùng hoàn toàn không phải đổi mật khẩu!
    - Nếu \`hash_version === "argon2id"\`: gọi trực tiếp \`argon2.verify(storedHash, input)\`.
- **3) Gia cố endpoint \`POST /api/login\`:**
  - **Rate Limit 2 lớp:** tối đa 5 lần sai/15 phút theo cặp \`(IP, email)\` và giới hạn theo IP/subnet để chặn Password Spraying.
  - **Chống Timing Attack & User Enumeration:** luôn trả đúng 1 chuỗi *"Email hoặc mật khẩu không đúng"* (HTTP \`401\`). Nếu email không tồn tại trong DB, vẫn gọi \`argon2.verify(DUMMY_HASH, input)\` để thời gian phản hồi luôn đồng đều ~180 ms.
  - **Chống DoS CPU/RAM:** từ chối ngay mật khẩu dài > 128 byte trước khi đưa vào Argon2id, đặt giới hạn concurrency worker cho phép băm.
- **4) Xử lý tài khoản ngủ đông & giám sát:**
  - Gắn metric đếm tỷ lệ user theo từng \`hash_version\` trên dashboard Grafana. Sau 12 tháng, các tài khoản chưa quay lại vẫn đang được bảo vệ chắc chắn bởi lớp bọc \`md5_argon2id\`, hoặc có thể đánh dấu yêu cầu xác minh email đặt mật khẩu mới khi kích hoạt lại.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Tại sao OWASP khuyến nghị chỉnh cấu hình Argon2id sao cho mỗi lần đăng nhập mất khoảng 150–250 ms thay vì chỉnh chậm hẳn 3 giây để "an toàn tuyệt đối"?',
      expectedPoints:
        'Đó là bài toán cân bằng giữa phòng thủ ngoại tuyến (offline cracking) và khả năng chịu tải trực tuyến (online DoS): nếu 1 phép băm mất 3 giây và tốn 256 MB RAM, chỉ cần 40–50 người đăng nhập đồng thời (hoặc một đợt bot nhỏ) là CPU và RAM máy chủ Auth sập hoàn toàn! Ngưỡng ~150–250 ms với 19–64 MB RAM đủ làm nản lòng mọi dàn GPU/ASIC dò ngoại tuyến mà vẫn đảm bảo trải nghiệm mượt mà và phục vụ tốt hàng trăm lượt đăng nhập/giây.',
    },
    {
      role: 'Security Lead',
      question:
        'Một lập trình viên đề xuất băm mật khẩu ngay trên trình duyệt bằng `SHA-256(password)` trước khi gửi lên Server để "bảo mật hơn trên đường truyền". Bạn đồng ý hay phản đối?',
      expectedPoints:
        'Phản đối nếu làm thay thế cho băm phía Server! Vì: (1) Đường truyền ĐÃ được mã hóa đầu cuối bởi HTTPS/TLS; (2) Nếu Server lưu thẳng chuỗi `SHA-256` từ Client gửi lên thì chuỗi đó **trở thành mật khẩu mới luôn** — kẻ trộm DB chỉ cần gửi thẳng chuỗi hash đó lên API là đăng nhập được mà không cần giải mã (lỗ hổng Pass-the-Hash)! Dù Client có làm gì, Server VẪN bắt buộc tự băm bằng Argon2id + Salt ở phía Server.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Sáng thứ Hai lúc 8h55, hệ thống chấm công của công ty có 15.000 nhân viên đăng nhập cùng lúc khiến cụm Auth Server tăng CPU lên 100% do hàm băm Argon2id quá nặng. Bạn xử lý sự cố và thiết kế lại hạ tầng thế nào?',
      expectedPoints:
        '(1) Xử lý tức thì: Scale ngang (Horizontal Autoscaling) thêm các Pod/Instance của Auth Service (vì băm mật khẩu là tác vụ CPU/RAM-bound không trạng thái, rất dễ scale ngang) và bật hàng đợi giới hạn concurrency để tránh OOM Kill do cấp phát RAM đồng thời; (2) Dài hạn: Tách riêng dịch vụ Auth/Login khỏi API nghiệp vụ để bão đăng nhập không kéo sập toàn hệ thống, sử dụng session/token hợp lý để nhân viên không phải nhập lại mật khẩu mỗi sáng, và thiết lập Load Testing thực tế cho ngưỡng RAM/CPU của Argon2id trước giờ cao điểm.',
    },
  ],
};
