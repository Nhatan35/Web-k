import type { Lesson } from '../../types';

export const m10_03_sqli: Lesson = {
  slug: 'm10-03-sqli',
  module: 10,
  order: 3,
  code: '10.3',
  simulator: 'sqli-demo',
  title: 'SQL Injection & Injection',
  subtitle:
    'Hiểu vì sao cộng chuỗi SQL (hay truyền thẳng input vào raw query ORM) dẫn đến thảm họa `\' OR 1=1 --` đánh cắp sạch Database, và nắm vững phòng thủ gốc rễ: Parameterized Queries (Prepared Statements), Allow-list cột động, DB Least Privilege cùng phòng chống NoSQL / Command Injection.',
  minutes: 22,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Sau bài học này, bạn loại bỏ được 100% nguy cơ SQL Injection, NoSQL Injection và OS Command Injection trong code Backend — kể cả ở các chỗ phức tạp như `ORDER BY` động, tìm kiếm nhiều bộ lọc tùy chọn hay hàm raw query trong ORM.',
    applications: [
      {
        situation: 'Viết API tìm kiếm, lọc và sắp xếp sản phẩm phức tạp trên PostgreSQL / MySQL (Prisma, Drizzle, TypeORM, SQL thuần)',
        howYouUseIt: 'Dùng Parameterized Queries (`$1`, `?`) cho toàn bộ giá trị lọc và dùng bảng ánh xạ Allow-list cứng cho tên cột `ORDER BY` — không bao giờ nối `${req.query.sort}` vào SQL.',
      },
      {
        situation: 'Review code Backend Node.js + MongoDB hoặc tính năng gọi tiến trình hệ điều hành (xuất PDF, ping, xử lý ảnh FFmpeg)',
        howYouUseIt: 'Phát hiện ngay bẫy NoSQL Injection khi truyền thẳng `req.body` chưa validate kiểu vào `findOne()` và bẫy Command Injection khi dùng `exec()` nối chuỗi thay vì `execFile()`.',
      },
      {
        situation: 'Thiết lập tài khoản Database Production (PostgreSQL / MySQL) cùng đội DevOps/SRE',
        howYouUseIt: 'Tách riêng tài khoản `app_rw` (chỉ có `SELECT, INSERT, UPDATE` trên đúng bảng nghiệp vụ) khỏi tài khoản `migrator` (chỉ chạy lúc deploy) để khóa chặt bán kính thiệt hại.',
      },
    ],
    usedBy: ['Backend Developer', 'Database Engineer (DBA)', 'Security Engineer', 'DevOps / SRE'],
  },
  outcomes: [
    'Giải thích chính xác bản chất SQL Injection: trộn lẫn dữ liệu người dùng vào cú pháp câu lệnh SQL khiến Database hiểu nhầm dữ liệu là mã thực thi',
    'Nhận diện 3 dạng SQLi nguy hiểm nhất: Auth Bypass (`\' OR \'1\'=\'1\' --`), UNION-based (rút sạch bảng khác) và Blind SQLi (dò từng ký tự không cần hiện lỗi)',
    'Áp dụng phòng thủ đúng gốc 100%: Parameterized Queries / Prepared Statements, Allow-list cho định danh động (`ORDER BY`, tên cột) và nhận diện bẫy raw query trong ORM',
    'Mở rộng cùng một nguyên lý phòng thủ sang NoSQL Injection (MongoDB), OS Command Injection và lớp chiều sâu DB Least Privilege',
  ],
  nodes: [
    { id: 'attacker', kind: 'attacker', label: 'Kẻ tấn công', sublabel: "Nhập: admin' --", x: 145, y: 130 },
    { id: 'user', kind: 'browser', label: 'Khách bình thường', sublabel: 'Nhập: an@shop.vn', x: 145, y: 340 },
    { id: 'api', kind: 'server', label: 'Backend API', sublabel: 'Nối chuỗi vs Prepared Stmt', x: 495, y: 235 },
    { id: 'db', kind: 'db', label: 'SQL Database', sublabel: 'Bảng users / orders', x: 840, y: 235 },
  ],
  edges: [
    { from: 'attacker', to: 'api', label: 'Input chứa cú pháp SQL' },
    { from: 'user', to: 'api', label: 'POST /login bình thường' },
    { from: 'api', to: 'db', label: 'Gửi truy vấn SQL' },
  ],
  steps: [
    {
      title: 'Bước 1 — Luồng bình thường: Khách nhập email sạch, SQL chạy đúng ý đồ',
      shortTitle: 'Đăng nhập gốc',
      phase: 'setup',
      body: 'Khi bạn An đăng nhập bằng `an@shop.vn` và mật khẩu `matkhau123`, Backend tạo câu truy vấn kiểm tra đúng 2 điều kiện: `WHERE email = \'an@shop.vn\' AND pass = \'...\'`. Database đối chiếu thấy khớp thì trả về hồ sơ bạn An. Mọi thứ trông có vẻ hoàn toàn bình thường!',
      visibleNodes: ['user', 'api', 'db'],
      highlight: ['user', 'api'],
      packets: [
        { from: 'user', to: 'api', type: 'request', label: 'POST /login (email=an@shop.vn)' },
        { from: 'api', to: 'db', type: 'request', label: "WHERE email='an@shop.vn' AND pass='...'" },
        { from: 'db', to: 'api', type: 'response', label: '1 dòng khớp → Đăng nhập hợp lệ' },
      ],
      metrics: { 'Đầu vào': 'Chữ bình thường', 'Cấu trúc SQL': 'Nguyên vẹn' },
    },
    {
      title: 'Bước 2 — Sai lầm chết người: Nối chuỗi dữ liệu user thẳng vào câu lệnh SQL',
      shortTitle: 'Cộng chuỗi SQL',
      phase: 'problem',
      body: 'Lập trình viên viết: `"SELECT * FROM users WHERE email = \'" + email + "\' AND pass = \'" + pass + "\'"` (hoặc dùng template string trong JS). Vì **cú pháp SQL (Code)** và **giá trị khách nhập (Data)** bị trộn chung thành 1 chuỗi chữ, một dấu nháy đơn `\'` từ khách có thể phá vỡ khung câu lệnh!',
      callouts: [
        {
          kind: 'key',
          title: 'Cùng 1 gốc rễ với XSS!',
          text: 'Nếu XSS là trộn lẫn **HTML/JS Code + Data** khiến trình duyệt chạy nhầm, thì SQL Injection là trộn lẫn **SQL Code + Data** khiến Database chạy nhầm lệnh của kẻ tấn công!',
        },
      ],
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['api'],
      packets: [
        { from: 'attacker', to: 'api', type: 'error', label: "email = admin@shop.vn' --" },
      ],
      metrics: { 'Lỗi thiết kế': 'Trộn lẫn SQL Code & Data', 'Ký tự phá rào': 'Dấu nháy đơn \' và --' },
    },
    {
      title: 'Bước 3 — Khai thác Auth Bypass: Đăng nhập tài khoản Admin KHÔNG cần mật khẩu!',
      shortTitle: 'Vượt đăng nhập',
      phase: 'problem',
      body: 'Kẻ tấn công gõ `admin@shop.vn\' --` vào ô Email (mật khẩu bỏ trống). Câu SQL ghép ra biến thành: `SELECT * FROM users WHERE email = \'admin@shop.vn\' --\' AND pass = \'\'`. Dấu `--` biến toàn bộ phần kiểm tra mật khẩu phía sau thành **chú thích (comment)** bị Database bỏ qua hoàn toàn!',
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'api', to: 'db', type: 'error', label: "WHERE email='admin@shop.vn' -- (bỏ qua pass!)" },
        { from: 'db', to: 'api', type: 'error', label: 'Trả thẳng bản ghi Super Admin!' },
        { from: 'api', to: 'attacker', type: 'error', label: '200 OK — Vào thẳng trang Admin!' },
      ],
      metrics: { 'Cần biết mật khẩu?': 'KHÔNG!', 'Hậu quả': 'Chiếm toàn quyền quản trị' },
    },
    {
      title: 'Bước 4 — Khai thác `UNION SELECT`: Hút sạch toàn bộ bảng khách hàng qua ô Tìm kiếm!',
      shortTitle: 'Hút sạch DB',
      phase: 'problem',
      body: 'Ở ô tìm kiếm sản phẩm `GET /search?q=...`, kẻ tấn công nhập `\' UNION SELECT email, password_hash FROM users --`. Toán tử `UNION` bảo Database nối thêm toàn bộ bảng `users` vào ngay sau danh sách sản phẩm — trả thẳng hàng triệu email và mật khẩu ra trình duyệt hacker!',
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['db', 'attacker'],
      packets: [
        { from: 'attacker', to: 'api', type: 'error', label: "GET /search?q=' UNION SELECT email,pass FROM users--" },
        { from: 'api', to: 'db', type: 'error', label: 'Chạy UNION đọc bảng users nhạy cảm!' },
        { from: 'db', to: 'attacker', type: 'error', label: 'Rò rỉ 1.000.000 tài khoản khách!' },
      ],
      metrics: { 'Mức độ rủi ro': 'Critical (CVSS 9.8)', 'Phạm vi': 'Toàn bộ bảng DB' },
    },
    {
      title: 'Bước 5 — Blind SQLi: Tắt thông báo lỗi SQL rồi nhưng Hacker VẪN hút sạch DB!',
      shortTitle: 'Blind SQLi',
      phase: 'problem',
      body: 'Nhiều người nghĩ chỉ cần ẩn thông báo lỗi SQL (chỉ trả `200 OK` hoặc `404`) là an toàn. Sai! Trong **Blind SQLi**, công cụ tự động hỏi Database hàng nghìn câu Đúng/Sai kiểu `AND SUBSTRING(pass,1,1)=\'a\'` hoặc câu làm trễ thời gian `AND pg_sleep(5)` — đo độ trễ 5 giây là biết chính xác từng ký tự mật khẩu!',
      callouts: [
        {
          kind: 'myth',
          title: 'Ẩn lỗi SQL KHÔNG chống được SQL Injection!',
          text: 'Tắt stack trace SQL chỉ là bước vệ sinh tốt để tránh lộ tên bảng/cột; nó hoàn toàn không ngăn được Boolean-based hay Time-based Blind SQLi!',
        },
      ],
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'attacker', to: 'api', type: 'error', label: "id=1 AND (CASE WHEN pass LIKE 'a%' THEN pg_sleep(5) END)" },
        { from: 'db', to: 'attacker', type: 'error', label: 'Trả lời chậm đúng 5.0s → Ký tự đầu là "a"!' },
      ],
      metrics: { 'Cần thấy lỗi SQL?': 'KHÔNG (dò qua thời gian)', 'Tốc độ tool tự động': 'Vài phút ra toàn bộ bảng' },
    },
    {
      title: 'Bước 6 — Phòng thủ ĐÚNG GỐC: Parameterized Queries (Prepared Statements)',
      shortTitle: 'Prepared Stmt',
      phase: 'solution',
      body: 'Backend gửi **khung câu lệnh SQL cố định có dấu giữ chỗ (`$1`, `$2` hoặc `?`)** tách biệt hoàn toàn với **mảng tham số dữ liệu**. Database biên dịch cây cú pháp (Query Plan) TRƯỚC, rồi mới đặt chuỗi `admin\' --` vào đúng vị trí dữ liệu thuần — nó vĩnh viễn KHÔNG thể đổi logic SQL!',
      callouts: [
        {
          kind: 'good',
          title: 'Tách biệt Code và Data ngay ở giao thức Database!',
          text: 'Dù kẻ tấn công có nhập `\' OR 1=1; DROP TABLE users; --`, Database cũng chỉ đi tìm xem có ai đặt email kỳ quặc y hệt chuỗi đó không — không thấy nên trả về 0 dòng, an toàn 100%!',
        },
      ],
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'api', to: 'db', type: 'request', label: 'SQL: WHERE email=$1 AND pass=$2 | Params: ["admin\' --", ""]' },
        { from: 'db', to: 'api', type: 'response', label: 'Tìm đúng chữ "admin\' --" → 0 dòng (An toàn!)' },
        { from: 'api', to: 'attacker', type: 'response', label: '401 Sai email hoặc mật khẩu' },
      ],
      metrics: { 'Tách Code / Data': '100% ở tầng giao thức DB', 'Khả năng bị SQLi': '0%' },
    },
    {
      title: 'Bước 7 — Cẩn thận điểm mù của Prepared Statement: `ORDER BY` và tên cột động!',
      shortTitle: 'ORDER BY động',
      phase: 'solution',
      body: 'Prepared Statement chỉ tham số hóa được **giá trị dữ liệu (literals)** — không dùng được `$1` cho tên bảng (`FROM $1`), tên cột (`ORDER BY $1`) hay hướng `ASC/DESC`. Vì thế nhiều dev lỡ nối thẳng `ORDER BY ${req.query.sort}` và dính SQLi trở lại! Cách vá duy nhất: ánh xạ qua **Allow-list cứng** trong code!',
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['api'],
      packets: [
        { from: 'attacker', to: 'api', type: 'error', label: 'GET /products?sort=(CASE WHEN ...)' },
        { from: 'api', to: 'db', type: 'response', label: 'Allow-list fallback → ORDER BY created_at DESC' },
      ],
      metrics: { 'Tham số $1 hỗ trợ': 'Chỉ giá trị WHERE/VALUES', 'Cột động ORDER BY': 'Bắt buộc Allow-list' },
    },
    {
      title: 'Bước 8 — Phòng thủ chiều sâu: Quyền tối thiểu DB (Least Privilege) & tách tài khoản',
      shortTitle: 'Giảm quyền DB',
      phase: 'solution',
      body: 'Tuyệt đối không để Backend kết nối DB bằng tài khoản siêu quản trị `root` / `postgres` / `sa`! Hãy cấp cho ứng dụng một tài khoản riêng `app_rw` chỉ có quyền `SELECT, INSERT, UPDATE` trên đúng schema nghiệp vụ (không có `DROP`, `ALTER`, đọc file OS). Tách riêng tài khoản `migrator` chỉ dùng khi chạy migration deploy!',
      callouts: [
        {
          kind: 'changed',
          title: 'Least Privilege giới hạn tối đa bán kính thiệt hại!',
          text: 'Ngay cả trong kịch bản tồi tệ nhất có 1 lỗi SQLi bị lọt ra Production, kẻ tấn công cũng không thể chạy `DROP TABLE`, không tạo được tài khoản DB mới và không thể leo thang chạy lệnh hệ điều hành!',
        },
      ],
      visibleNodes: ['api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'api', to: 'db', type: 'request', label: 'Connect as app_rw (SELECT/INSERT/UPDATE only)' },
        { from: 'db', to: 'api', type: 'response', label: 'Chặn mọi lệnh DROP / COPY TO PROGRAM / SUPER' },
      ],
      metrics: { 'Tài khoản Web App': 'app_rw (không DROP/SUPER)', 'Tài khoản Migration': 'Tách riêng chỉ lúc CI/CD' },
    },
    {
      title: 'Bước 9 — Tóm tắt: Một quy tắc vàng cho mọi loại Injection (SQL, NoSQL, OS Command)',
      shortTitle: 'Tổng kết SQLi',
      phase: 'recap',
      body: 'Dù là **SQL Injection**, **NoSQL Injection** (truyền object `{"$ne": null}` vào MongoDB) hay **OS Command Injection** (`exec("ping " + host)`), nguyên nhân luôn là một: **để dữ liệu người dùng xâm nhập vào cú pháp lệnh**. Giải pháp luôn là một: **API tham số hóa + Validate kiểu dữ liệu + Allow-list + Least Privilege**!',
      visibleNodes: ['attacker', 'user', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'api', to: 'db', type: 'response', label: 'Parameterized Query + Allow-list + Least Privilege' },
      ],
      metrics: { 'Xếp hạng OWASP': 'A03: Injection', 'Hiệu quả': 'Diệt tận gốc 100%' },
    },
  ],
  theory: {
    intro:
      'SQL Injection (SQLi) đã tồn tại hơn 25 năm nhưng vẫn thường xuyên gây ra những vụ rò rỉ dữ liệu lớn nhất thế giới (như chiến dịch MOVEit ảnh hưởng hàng nghìn tổ chức). Chỉ một điểm cộng chuỗi sơ suất duy nhất cũng đủ để kẻ tấn công vượt qua đăng nhập, hút sạch toàn bộ cơ sở dữ liệu khách hàng hoặc chiếm quyền máy chủ.',
    beginnerAnalogy: {
      headline: 'Prepared Statement giống như "tờ đơn mẫu có ô đóng khung" so với việc viết tự do nối tiếp trên giấy trắng!',
      story:
        '- Nếu bạn ra lệnh cho thủ kho bằng cách **cộng chuỗi trên một dòng văn bản tự do**: *"Hãy lấy hồ sơ có tên là `___`"* rồi để khách tự điền vào chỗ trống câu: *"`An` HOẶC `toàn bộ hồ sơ trong kho`"*, thủ kho đọc liền một mạch và bê sạch cả kho hồ sơ ra đưa cho kẻ gian!\n- Còn **Prepared Statement** hoạt động theo **2 bước tách biệt tuyệt đối**:\n  - *Bước 1 (Biên dịch khung lệnh):* Bạn giao tờ quy trình đóng mộc cứng cho thủ kho: *"Tìm đúng 1 ngăn tủ có nhãn khớp 100% từng ký tự với tấm thẻ rời mà tôi sắp đưa"*.\n  - *Bước 2 (Nạp dữ liệu rời):* Bạn mới đưa tấm thẻ ghi chữ `"An OR 1=1"`. Thủ kho không bao giờ xem chữ `OR 1=1` là mệnh lệnh — anh ta chỉ đi tìm xem có vị khách nào có cái tên kỳ dị y hệt `"An OR 1=1"` hay không, không thấy nên báo trống!\n- Còn **DB Least Privilege** giống như việc thủ kho tiếp khách chỉ được cầm chìa khóa phòng hồ sơ công khai, tuyệt đối không được cầm chìa khóa phòng két sắt tổng hay quyền đốt tủ hồ sơ!',
      mapping: [
        { realLife: 'Ghép chữ khách tự viết vào giữa câu mệnh lệnh', techConcept: 'String Concatenation SQL', meaning: 'Trộn lẫn cú pháp SQL và dữ liệu → kẻ xấu bẻ lái logic câu truy vấn.' },
        { realLife: 'Tách riêng tờ quy trình cố định và tấm thẻ dữ liệu rời', techConcept: 'Parameterized Query / Prepared Statement', meaning: 'DB biên dịch khung SQL trước, sau đó nạp tham số như dữ liệu thuần 100%.' },
        { realLife: 'Bảng chọn sẵn 3 kiểu sắp xếp (Giá tăng / Giá giảm / Mới nhất)', techConcept: 'Strict Allow-list (`ORDER BY`)', meaning: 'Ánh xạ tên cột động qua từ điển cứng do lập trình viên định nghĩa sẵn.' },
        { realLife: 'Thủ kho chỉ mở được ngăn được giao, không có quyền đốt tủ', techConcept: 'DB Least Privilege', meaning: 'User DB của app không có quyền `DROP`, `ALTER`, `SUPERUSER` hay đọc file OS.' },
      ],
    },
    sections: [
      {
        heading: '1. Các kỹ thuật khai thác SQL Injection phổ biến (để nhận diện khi kiểm toán)',
        paragraphs: [
          'Hiểu cách kẻ tấn công khai thác giúp kỹ sư Backend không bị lừa bởi các biện pháp đối phó nửa vời như "tắt thông báo lỗi" hay "xóa từ khóa `DROP`".',
        ],
        table: {
          headers: ['Dạng SQLi', 'Cơ chế khai thác', 'Ví dụ payload minh họa', 'Điều kiện để xảy ra'],
          rows: [
            ['**Auth Bypass / In-band**', 'Phá dấu nháy đơn, thêm điều kiện luôn ĐÚNG hoặc comment phần kiểm tra mật khẩu phía sau.', '`admin@shop.vn\' --` hoặc `\' OR \'1\'=\'1\' --`', 'Nối chuỗi trực tiếp trong câu `WHERE` xác thực đăng nhập.'],
            ['**UNION-based SQLi**', 'Ghép kết quả từ một bảng nhạy cảm khác (`users`, `cards`) vào ngay kết quả hiển thị ra màn hình.', '`\' UNION SELECT email, password_hash FROM users --`', 'Ứng dụng in trực tiếp kết quả truy vấn (ví dụ danh sách tìm kiếm) ra giao diện.'],
            ['**Error-based SQLi**', 'Cố tình kích hoạt lỗi chuyển kiểu (type conversion) để ép Database in dữ liệu bí mật ngay trong dòng báo lỗi.', '`1 AND CAST((SELECT version()) AS INT)=1`', 'Backend trả thẳng thông báo lỗi chi tiết của Database ra HTTP response.'],
            ['**Blind SQLi (Boolean / Time)**', 'Không cần thấy dữ liệu hay lỗi — hỏi từng câu Đúng/Sai hoặc ép DB ngủ 5 giây để dò từng ký tự mật khẩu.', '`1 AND (SELECT CASE WHEN (1=1) THEN pg_sleep(5) END)`', 'Xảy ra ngay cả khi ứng dụng đã ẩn hoàn toàn thông báo lỗi SQL!'],
          ],
        },
      },
      {
        heading: '2. Code chết người vs Code Parameterized 100% (kể cả ORM & `ORDER BY` động)',
        paragraphs: [
          'Một cạm bẫy cực kỳ phổ biến ở các dự án dùng ORM hiện đại (Prisma, TypeORM, Sequelize, Hibernate, SQLAlchemy) là lập trình viên mặc định tưởng "dùng ORM thì hết SQLi". Thực tế, khi cần viết báo cáo phức tạp, rất nhiều người gọi hàm raw query (`prisma.$queryRawUnsafe(...)`, `sequelize.query(...)`) kèm template literal `${input}` — mở toang cửa SQL Injection ngay lập tức!',
          'Hãy nhớ: ngay cả với hàm raw query của Prisma, phải dùng tagged template **`prisma.$queryRaw` với cú pháp template literal chuẩn** (Prisma tự biến các biến nội suy thành `$1`, `$2`) thay vì `$queryRawUnsafe`, và luôn dùng Allow-list cho tên cột `ORDER BY`!',
        ],
        code: {
          language: 'javascript',
          caption: 'So sánh Code dính SQLi (kể cả ORM) với Code chuẩn Parameterized + Allow-list (Node.js / PostgreSQL)',
          content: `// ❌ CHẾT NGƯỜI 1: Template string vẫn là CỘNG CHUỖI!
const badSql = "SELECT id, name FROM products WHERE name ILIKE '%" + req.query.q + "%' ORDER BY " + req.query.sort;
await db.query(badSql);

// ❌ CHẾT NGƯỜI 2: Dùng Prisma nhưng gọi $queryRawUnsafe với biến nối chuỗi!
// await prisma.$queryRawUnsafe("SELECT * FROM users WHERE email = '" + email + "'");

// ✅ AN TOÀN 100%: Parameterized Query ($1) + Allow-list cứng cho ORDER BY
const ALLOWED_SORT = Object.freeze({
  price_asc: 'price ASC',
  price_desc: 'price DESC',
  newest: 'created_at DESC',
});

const orderByClause = ALLOWED_SORT[req.query.sort] || 'created_at DESC';
const keyword = '%' + String(req.query.q || '').trim() + '%';

const result = await db.query(
  'SELECT id, name, price FROM products WHERE name ILIKE $1 ORDER BY ' + orderByClause,
  [keyword] // Toàn bộ dữ liệu người dùng nằm tách biệt hoàn toàn trong mảng tham số!
);

// ✅ AN TOÀN VỚI BỘ LỌC ĐỘNG NHIỀU ĐIỀU KIỆN (xây mệnh đề tĩnh + mảng params riêng):
const conditions = ['1 = 1'];
const params = [];
if (req.query.brand) {
  params.push(String(req.query.brand));
  conditions.push('brand = $' + params.length);
}
if (req.query.maxPrice) {
  params.push(Number(req.query.maxPrice));
  conditions.push('price <= $' + params.length);
}
const dynamicSql = 'SELECT id, name FROM products WHERE ' + conditions.join(' AND ');
await db.query(dynamicSql, params);`,
        },
      },
      {
        heading: '3. Không chỉ SQL — Mở rộng sang NoSQL Injection & OS Command Injection',
        paragraphs: [
          'Nguyên lý gốc rễ **"tách biệt tuyệt đối dữ liệu khỏi ngữ pháp lệnh"** áp dụng cho toàn bộ hệ thống Backend chứ không riêng gì SQL. Hai người anh em cực kỳ nguy hiểm của SQLi trong thực tế là **NoSQL Injection** (thường gặp ở Node.js + MongoDB) và **OS Command Injection** (khi gọi công cụ dòng lệnh như `ping`, `ffmpeg`, `wkhtmltopdf`).',
        ],
        table: {
          headers: ['Loại Injection', 'Đoạn code dính lỗ hổng điển hình', 'Payload khai thác', 'Cách phòng thủ chuẩn gốc'],
          rows: [
            ['**SQL Injection**', '`"WHERE email = \'" + email + "\'"`', '`admin\' OR \'1\'=\'1\' --`', 'Dùng **Parameterized Queries** (`$1`, `?`) 100% + Allow-list cho định danh động.'],
            ['**NoSQL Injection** (MongoDB)', '`db.users.findOne({ email: req.body.email, pass: req.body.pass })`', 'JSON body: `{"email": "admin@shop.vn", "pass": {"$ne": ""}}`', 'Validate schema nghiêm ngặt bằng **Zod / Joi** ép cứng `email`, `pass` phải là kiểu `string` nguyên thủy; bật `sanitizeFilter` trong Mongoose; không truyền thẳng `req.body` vào query!'],
            ['**OS Command Injection**', '`child_process.exec("ping -c 1 " + userHost)`', '`8.8.8.8; cat /etc/passwd` hoặc `8.8.8.8 && whoami`', 'KHÔNG gọi qua shell (`exec`); dùng `execFile("ping", ["-c", "1", host])` truyền mảng đối số rời + validate regex Allow-list chặt IP/hostname!'],
          ],
        },
      },
      {
        heading: '4. Phòng thủ chiều sâu: DB Least Privilege & Quét tự động SAST trong CI/CD',
        paragraphs: [
          'Để một dự án đông người không bao giờ vô tình đẩy một câu SQL cộng chuỗi lên Production, đội ngũ kỹ sư chuyên nghiệp luôn triển khai 3 lớp bảo vệ đi kèm:',
          '**Lớp 1 — Tách biệt tài khoản Database (Least Privilege):** Ứng dụng chạy hằng ngày dùng role `app_rw` chỉ được `SELECT, INSERT, UPDATE, DELETE` trên đúng các bảng nghiệp vụ — tuyệt đối không có quyền `DROP`, `ALTER`, `CREATE`, `SUPERUSER`, hay đọc/ghi file hệ điều hành (`pg_read_file`, `INTO OUTFILE`). Tài khoản `db_migrator` chỉ được dùng trong bước migration của CI/CD.',
          '**Lớp 2 — Quét mã nguồn tự động (SAST):** Tích hợp công cụ như **Semgrep**, **CodeQL** hoặc **ESLint security rules** ngay trên Pull Request để tự động báo đỏ và chặn merge nếu phát hiện `db.query(...)` ghép chuỗi hay `$queryRawUnsafe(...)`.',
          '**Lớp 3 — Input Schema Validation & WAF:** Luôn kiểm tra kiểu dữ liệu ngay cửa ngõ API bằng Zod/Joi (ví dụ `id` bắt buộc là số nguyên dương hoặc UUID hợp lệ) và dùng WAF như lớp cảnh báo/giảm nhiễu bổ sung — nhưng luôn nhớ WAF không bao giờ thay thế được Parameterized Queries!',
        ],
        code: {
          language: 'sql',
          caption: 'Phân quyền DB Least Privilege chuẩn trên PostgreSQL cho tài khoản ứng dụng',
          content: `-- ❌ KHÔNG BAO GIỜ để Web App kết nối bằng user 'postgres' hoặc 'root'!
-- ✅ Tạo role riêng chỉ có quyền tối thiểu trên đúng bảng nghiệp vụ:
CREATE ROLE shop_app_rw LOGIN PASSWORD 'strong_vault_managed_secret';
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO shop_app_rw;
GRANT SELECT, INSERT, UPDATE ON TABLE orders, products TO shop_app_rw;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO shop_app_rw;
-- Không cấp DROP, TRUNCATE, ALTER, SUPERUSER hay quyền truy cập bảng audit nhạy cảm!`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Second-Order SQL Injection (SQLi bậc hai — "mìn ngủ đông trong Database")',
        scenario: 'Lúc đăng ký tài khoản, API `/register` dùng Prepared Statement rất chuẩn nên lưu an toàn tên hiển thị `admin\' --` vào bảng `users`. Nhưng ở một cron job xuất báo cáo chạy mỗi đêm, lập trình viên khác đọc `user.name` từ chính Database ra — chủ quan nghĩ "dữ liệu trong DB mình là sạch rồi" — rồi nối chuỗi thẳng vào câu `UPDATE reports SET owner = \'` + `user.name` + `\'`!',
        impact: 'Payload nằm im lặng trong DB nhiều tuần bỗng nhiên kích hoạt và phá hỏng/rò rỉ dữ liệu ở một service hoàn toàn khác!',
        mitigation: 'Dùng **Parameterized Queries cho 100% truy vấn**, kể cả khi dữ liệu đầu vào được đọc từ chính Database nội bộ, Redis hay Message Queue của mình.',
      },
      {
        title: 'Stored Procedure vẫn bị dính SQL Injection nếu bên trong viết Dynamic SQL!',
        scenario: 'Một lập trình viên chuyển truy vấn sang Stored Procedure trong PostgreSQL / SQL Server rồi khẳng định chắc nịch "dùng Stored Procedure là tự động chống 100% SQLi".',
        impact: 'Bên trong Stored Procedure đó lại viết câu Dynamic SQL nối chuỗi kiểu `EXECUTE \'SELECT * FROM users WHERE name = \'\'\' || p_name || \'\'\'\'` → vẫn dính SQL Injection y hệt cộng chuỗi ở Backend!',
        mitigation: 'Stored Procedure chỉ an toàn khi chính câu lệnh bên trong nó cũng dùng tham số hóa (như `EXECUTE ... USING p_name` trong PostgreSQL hoặc `sp_executesql` có tham số trong SQL Server).',
      },
      {
        title: 'SQLi ở toán tử `IN (...)` hoặc mệnh đề `LIKE` tìm kiếm có ký tự đại diện `%` / `_`',
        scenario: 'Lập trình viên muốn lọc danh sách sản phẩm theo mảng ID từ client (`ids = [1, 2, 3]`) nên ghép `WHERE id IN (${ids.join(",")})`. Hoặc dùng `WHERE name ILIKE $1` nhưng không xử lý trường hợp user nhập toàn dấu `%%%%%%`.',
        impact: 'Với `ids.join(",")`, kẻ tấn công gửi `ids = ["1) UNION SELECT ... --"]` là dính SQLi ngay! Còn với `LIKE` chứa nhiều dấu `%` không kiểm soát trên bảng triệu dòng có thể gây chậm truy vấn (ReDoS/Query DoS).',
        mitigation: 'Dùng toán tử mảng tham số hóa chuẩn của PostgreSQL `WHERE id = ANY($1::int[])` (hoặc sinh đúng số lượng placeholder `?, ?, ?` khớp số phần tử đã ép kiểu số nguyên); giới hạn độ dài và escape ký tự `%`, `_` nếu muốn tìm nguyên văn.',
      },
      {
        title: 'NoSQL Injection khi API Express dùng `express.json()` mà không validate kiểu dữ liệu',
        scenario: 'API đăng nhập Node.js + MongoDB viết `User.findOne({ email: req.body.email, password: req.body.password })` với giả định khách luôn gửi chuỗi text từ form HTML.',
        impact: 'Kẻ tấn công dùng `curl.exe` gửi JSON `{"email": "admin@shop.vn", "password": {"$ne": null}}`. Vì `express.json()` tự parse thành Object lồng nhau, MongoDB hiểu là "mật khẩu khác null" → luôn ĐÚNG → đăng nhập Admin không cần mật khẩu!',
        mitigation: 'Validate toàn bộ `req.body` bằng **Zod / Joi** ép kiểu `z.string()` ở cửa ngõ API, và tuyệt đối không so sánh mật khẩu trực tiếp trong câu query DB (phải lấy `password_hash` ra rồi đối chiếu bằng `bcrypt.compare` / `argon2.verify` ở tầng ứng dụng!).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách chống SQL Injection ở đầu vào người dùng',
        junior: 'Viết hàm lọc `replace("\'", "")` hoặc chặn các từ khóa `SELECT`, `UNION`, `DROP` trong middleware (vừa làm gãy tên khách hàng hợp lệ như `O\'Brien`, vừa bị hacker lách qua cực dễ bằng bình luận nội dòng `UN/**/ION` hay mã hóa hex).',
        senior: 'Không bao giờ dùng blacklist từ khóa SQL! Áp dụng **Parameterized Queries / Prepared Statements** 100% ở tầng truy cập DB, **Allow-list cứng** cho tên cột/bảng động, **Schema Validation** và **DB Least Privilege**.',
      },
      {
        topic: 'Kiểm tra mật khẩu trong câu truy vấn đăng nhập',
        junior: 'Viết `SELECT * FROM users WHERE email = $1 AND password = $2` (thậm chí lưu mật khẩu rõ hoặc MD5 trong DB).',
        senior: 'Chỉ truy vấn theo định danh duy nhất `SELECT id, password_hash FROM users WHERE email = $1` rồi đối chiếu mật khẩu ở tầng ứng dụng bằng **`argon2.verify()` / `bcrypt.compare()`** — vừa an toàn mật khẩu vừa thu hẹp bề mặt truy vấn!',
      },
      {
        topic: 'Vai trò của WAF (Web Application Firewall) đối với SQLi',
        junior: 'Nghĩ đã mua Cloudflare WAF / AWS WAF đặt trước server rồi thì code cũ cộng chuỗi SQL khỏi cần sửa cho đỡ tốn công.',
        senior: 'Xem WAF là lớp phòng thủ bổ sung giảm nhiễu (defense-in-depth) chứ **KHÔNG BAO GIỜ thay thế code an toàn** — WAF dựa trên chữ ký/heuristic luôn có thể bị bypass, còn Parameterized Queries khóa chặt ở tầng ngữ nghĩa không thể bị bypass.',
      },
      {
        topic: 'Dùng ORM (Prisma / Sequelize / TypeORM / Hibernate)',
        junior: 'Tin tuyệt đối "dùng ORM là 100% không có SQLi" nên thoải mái gọi hàm raw query truyền template string khi viết báo cáo phức tạp.',
        senior: 'Hiểu rõ hàm nào của ORM tự tham số hóa và hàm nào là "cửa thoát hiểm không an toàn" (`$queryRawUnsafe`, `sequelize.query`, `createQueryBuilder().where("name = " + x)`), đồng thời cài rule Semgrep/ESLint cấm các hàm đó trên CI/CD.',
      },
    ],
    myths: [
      {
        myth: 'Dùng MongoDB (NoSQL) hoặc dùng ORM (Prisma / TypeORM / Hibernate) thì chắc chắn miễn nhiễm 100% với Injection.',
        truth: 'Sai! MongoDB vẫn dính **NoSQL Injection** nếu truyền thẳng object chưa kiểm tra kiểu từ `req.body` (chứa toán tử `$ne`, `$gt`, `$where`) vào `findOne()`. Còn mọi ORM đều có hàm raw query không an toàn — chỉ cần 1 chỗ nối chuỗi là dính SQLi ngay lập tức!',
      },
      {
        myth: 'Tắt hiển thị lỗi SQL trên giao diện người dùng là hacker hết đường khai thác SQL Injection.',
        truth: 'Sai! Kẻ tấn công vẫn dễ dàng hút sạch từng ký tự trong Database bằng kỹ thuật **Blind SQL Injection** (dựa vào phản hồi Đúng/Sai hoặc độ trễ thời gian như `pg_sleep(5)` / `WAITFOR DELAY`).',
      },
      {
        myth: 'Chỉ cần dùng Stored Procedure là tự động chống được SQL Injection.',
        truth: 'Chỉ đúng nếu bên trong Stored Procedure không viết Dynamic SQL cộng chuỗi! Nếu Stored Procedure tự nối chuỗi `EXECUTE \'SELECT ... \' || input`, nó vẫn dính SQLi y hệt code ứng dụng.',
      },
      {
        myth: 'Đổi tên bảng `users` thành `tbl_x92k_secret` sẽ giúp ngăn chặn kẻ tấn công đọc dữ liệu qua SQLi.',
        truth: 'Đó chỉ là "bảo mật bằng cách giấu tên" (Security through Obscurity) vô tác dụng! Trong mọi hệ quản trị SQL đều có bảng siêu dữ liệu chuẩn `information_schema.tables` và `information_schema.columns` — hacker chỉ mất đúng 1 câu `UNION SELECT table_name FROM information_schema.tables` là liệt kê sạch tên mọi bảng trong 1 giây!',
      },
    ],
    references: [
      { label: 'OWASP — SQL Injection Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html' },
      { label: 'PortSwigger Web Security Academy — SQL Injection', url: 'https://portswigger.net/web-security/sql-injection' },
      { label: 'OWASP — OS Command Injection Defense Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html' },
      { label: 'PostgreSQL Official Docs — PREPARE & Parameterized Queries', url: 'https://www.postgresql.org/docs/current/sql-prepare.html' },
    ],
  },
  realWorld: [
    {
      app: 'Chiến dịch tấn công MOVEit Transfer (2023)',
      tag: 'SQL Injection diện rộng',
      title: 'Một lỗ hổng SQL Injection duy nhất ảnh hưởng hơn 2.700 tổ chức và 95 triệu người dùng toàn cầu!',
      story:
        'Tháng 5/2023, một lỗ hổng **SQL Injection (CVE-2023-34362)** trong phần mềm truyền file doanh nghiệp MOVEit Transfer đã bị nhóm tấn công khai thác tự động trên quy mô toàn cầu. Từ điểm khởi phát SQLi, kẻ tấn công chiếm quyền truy cập Database, tạo phiên giả mạo và leo thang tải lên web shell chiếm quyền máy chủ, ảnh hưởng tới hàng loạt hãng hàng không, ngân hàng, cơ quan chính phủ và các tập đoàn lớn với tổng thiệt hại ước tính hàng trăm triệu USD. Sự cố chấn động này nhắc nhở cả ngành phần mềm: một lỗi cộng chuỗi SQL tưởng chừng "cổ điển" vẫn có sức tàn phá khủng khiếp nhất hiện nay.',
      takeaway: 'Cài đặt quét mã nguồn tĩnh (SAST như Semgrep/CodeQL) chặn ngay từ Pull Request mọi truy vấn SQL không tham số hóa và áp dụng DB Least Privilege.',
    },
    {
      app: 'Các cổng bán hàng & tra cứu vừa và nhỏ tại Việt Nam',
      tag: 'UNION SQLi & Rò rỉ SĐT',
      title: 'Hàng trăm nghìn số điện thoại và địa chỉ khách hàng bị rao bán chỉ từ 1 tham số `?id=123`',
      story:
        'Trong nhiều đợt cảnh báo an toàn thông tin tại Việt Nam, nguyên nhân phổ biến nhất khiến các website bán lẻ, trung tâm đào tạo hay cổng tra cứu bị đánh cắp sạch bảng `customers` vẫn là các đường dẫn cũ kiểu `/san-pham.php?id=123` hoặc `/tra-cuu?ma=...` ghép thẳng tham số vào câu SQL. Kẻ tấn công dùng công cụ tự động rà quét hàng loạt website chỉ trong vài phút, thấy điểm nào trả khác nhau khi thêm dấu `\'` là lập tức dùng `UNION SELECT` hoặc Blind SQLi rút toàn bộ bảng khách hàng mang đi lừa đảo giả mạo shipper/ngân hàng.',
      takeaway: 'Luôn kiểm tra kiểu dữ liệu ngay đầu vào (như ép `id` phải là số nguyên dương / UUID) VÀ bắt buộc dùng Prepared Statement cho mọi truy vấn không ngoại lệ.',
    },
    {
      app: 'Ứng dụng Node.js + MongoDB Startup (NoSQL Injection thực chiến)',
      tag: 'NoSQL Auth Bypass',
      title: 'Đăng nhập thẳng vào tài khoản Admin chỉ bằng 1 lệnh `curl.exe` gửi JSON `{"$ne": null}`',
      story:
        'Một startup Fintech viết Backend bằng Express + MongoDB đã tự tin chọn NoSQL một phần vì nghĩ "không dùng SQL thì khỏi lo SQL Injection". Ở endpoint `POST /api/login`, lập trình viên viết thẳng `User.findOne({ email: req.body.email, token: req.body.token })`. Trong buổi kiểm thử xâm nhập trước ngày ra mắt, chuyên gia bảo mật chỉ cần gửi một JSON đơn giản chứa `{"email": "admin@startup.vn", "token": {"$ne": ""}}` bằng `curl.exe` và vượt qua xác thực trong vòng 5 giây! Sau sự cố, cả đội áp dụng bắt buộc Zod schema validation cho mọi route và cấm truyền trực tiếp `req.body` vào hàm truy vấn.',
      takeaway: 'Không có công nghệ DB nào "tự động an toàn 100%" — mọi dữ liệu JSON từ client đều phải đi qua lớp xác thực kiểu dữ liệu chặt chẽ (Schema Validation).',
    },
  ],
  lab: {
    folderPath: 'labs/m10-03-sqli-parameterized',
    summary:
      'Thực hành trực quan với **SQLi Interactive Demo** ngay bên trên, kết hợp chạy thực nghiệm trên Windows PowerShell + Node.js để chứng kiến câu SQL bị bẻ lái khi cộng chuỗi vs an toàn tuyệt đối khi dùng Parameterized Query, xây Allow-list cho `ORDER BY` và kiểm thử bẫy NoSQL / Command Injection.',
    tools: ['PowerShell (Windows 10/11)', 'Node.js', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Chứng kiến câu SQL bị phá cấu trúc khi cộng chuỗi vs Parameterized Query',
        instruction:
          'Mở Windows PowerShell và chạy đoạn lệnh Node.js sau để so sánh trực tiếp câu lệnh sinh ra từ cộng chuỗi với cấu trúc tách bạch `(sql, params)` của Parameterized Query.',
        command:
          'node -e "const email=\'admin@shop.vn\\\' --\';console.log(\'[LOI] Cong chuoi:\',\'SELECT * FROM users WHERE email=\\\'\'+email+\'\\\' AND pass=\\\'123\\\'\');console.log(\'[AN TOAN] Prepared:\',{sql:\'SELECT * FROM users WHERE email=$1 AND pass=$2\',params:[email,\'123\']});"',
        expectedOutput: `[LOI] Cong chuoi: SELECT * FROM users WHERE email='admin@shop.vn' --' AND pass='123'
[AN TOAN] Prepared: { sql: 'SELECT * FROM users WHERE email=$1 AND pass=$2', params: [ "admin@shop.vn' --", '123' ] }`,
        tip: 'Nhìn kỹ dòng `[LOI]`: phần `AND pass=\'123\'` đã nằm gọn sau dấu `--` nên bị Database bỏ qua hoàn toàn!',
      },
      {
        title: 'Bước 2: Kiểm thử Allow-list cứng chống SQLi cho mệnh đề `ORDER BY` động',
        instruction:
          'Chạy đoạn script sau trên PowerShell để kiểm chứng cách bảng ánh xạ `ALLOWED_SORT` vô hiệu hóa mọi payload chèn vào tham số `?sort=`.',
        command:
          'node -e "const MAP=Object.freeze({price:\'price ASC\',newest:\'created_at DESC\'});const pick=s=>Object.prototype.hasOwnProperty.call(MAP,s)?MAP[s]:\'created_at DESC\';[\'price\',\'newest\',\'price; DROP TABLE users;--\',\'toString\'].forEach(x=>console.log(x,\'=>\',pick(x)));"',
        expectedOutput: `price => price ASC
newest => created_at DESC
price; DROP TABLE users;-- => created_at DESC
toString => created_at DESC`,
        tip: 'Chú ý cả trường hợp `toString`! Dùng `Object.prototype.hasOwnProperty.call` (hoặc `new Map()`) giúp chặn luôn bẫy prototype lookup trong JavaScript!',
      },
      {
        title: 'Bước 3: Mô phỏng bẫy NoSQL Injection (`{"$ne": null}`) và cách chặn bằng kiểm tra kiểu dữ liệu',
        instruction:
          'Chạy lệnh Node.js sau để thấy vì sao truyền thẳng `req.body` vào MongoDB bị lách và kiểm tra kiểu `typeof === "string"` chặn đứng ra sao.',
        command:
          'node -e "const malicious={email:\'admin@shop.vn\',pass:{$ne:null}};const isSafe=typeof malicious.email===\'string\'&&typeof malicious.pass===\'string\';console.log(\'Payload tu client:\',JSON.stringify(malicious));console.log(\'Vuot qua kiem tra kieu string?\',isSafe);"',
        expectedOutput: `Payload tu client: {"email":"admin@shop.vn","pass":{"$ne":null}}
Vuot qua kiem tra kieu string? false`,
      },
      {
        title: 'Bước 4: Kiểm thử validate đầu vào chống OS Command Injection trước khi gọi `execFile`',
        instruction:
          'Chạy lệnh Node.js sau để kiểm tra regex allow-list hostname chặn đứng các ký tự nối lệnh shell (`;`, `&`, `|`, `$()`).',
        command:
          'node -e "const isHost=h=>typeof h===\'string\'&&/^[a-zA-Z0-9.-]{1,253}$/.test(h)&&!h.startsWith(\'-\');[\'8.8.8.8\',\'shop.vn\',\'8.8.8.8; whoami\',\'8.8.8.8 && dir\',\'-c\'].forEach(h=>console.log(h,\'=>\',isHost(h)));"',
        expectedOutput: `8.8.8.8 => true
shop.vn => true
8.8.8.8; whoami => false
8.8.8.8 && dir => false
-c => false`,
        tip: 'Ngay cả dấu `-` ở đầu (`-c`) cũng bị chặn để tránh Argument Injection khi truyền vào `execFile`!',
      },
    ],
    reflectionQuestions: [
      'Tại sao Prepared Statements không thể dùng dấu giữ chỗ `$1` cho tên bảng (`FROM $1`) hoặc tên cột sắp xếp (`ORDER BY $1`), và ta xử lý thế nào?',
      'Nếu ứng dụng web cần chạy migration tạo/sửa bảng lúc deploy và chạy phục vụ khách hàng hằng ngày, vì sao tuyệt đối nên tách thành 2 tài khoản Database riêng biệt?',
      'Tại sao ngay cả khi dữ liệu được đọc từ chính bảng `users` trong Database của mình (không phải trực tiếp từ `req.body`), ta vẫn bắt buộc phải dùng Parameterized Query khi đưa nó vào câu SQL khác?',
      'Trong Node.js, sự khác biệt cốt lõi về bảo mật giữa `child_process.exec("ping " + host)` và `child_process.execFile("ping", [host])` là gì?',
    ],
  },
  quiz: [
    {
      id: 'm10-03-q1',
      kind: 'single',
      prompt: 'Biện pháp phòng thủ **ĐÚNG GỐC và triệt để nhất** chống lại SQL Injection là gì?',
      options: [
        'Tắt hoàn toàn thông báo lỗi SQL chi tiết trên giao diện người dùng và trả về cùng một mã trạng thái `500` chung chung',
        'Dùng Parameterized Queries / Prepared Statements để tách biệt khung câu lệnh SQL với dữ liệu',
        'Viết middleware dùng Regex lọc bỏ toàn bộ từ khóa `SELECT`, `UNION`, `DROP` và ký tự dấu nháy đơn ở đầu vào',
        'Mã hóa tên toàn bộ bảng và cột trong Database thành chuỗi ngẫu nhiên khó đoán kết hợp tường lửa WAF ở tầng biên',
      ],
      correctIndex: 1,
      explanation:
        'Parameterized Queries gửi khung SQL và mảng tham số tách biệt ở giao thức DB, đảm bảo dữ liệu không bao giờ được diễn giải thành mã SQL. Tắt lỗi không chống được Blind SQLi, regex dễ bị bypass và tên bảng vẫn lộ qua `information_schema`.',
    },
    {
      id: 'm10-03-q2',
      kind: 'single',
      prompt: 'Trong payload tấn công `admin@shop.vn\' --`, chuỗi ký tự `--` trong SQL có tác dụng gì?',
      options: [
        'Kích hoạt chế độ thực thi đa câu lệnh (stacked queries) để kẻ tấn công nối thêm lệnh xóa bảng ở phía sau',
        'Biến phần câu lệnh SQL đứng sau (như `AND password = ...`) thành chú thích để DB bỏ qua',
        'Ép trình tối ưu hóa truy vấn bỏ qua chỉ mục B-Tree Index và trả về bản ghi đầu tiên tìm thấy trong bảng',
        'Đóng dấu ngoặc kép của chuỗi email hiện tại rồi so sánh mật khẩu với giá trị rỗng mặc định của hệ quản trị DB',
      ],
      correctIndex: 1,
      explanation:
        'Dấu `--` (nhớ có dấu cách sau nó trong MySQL, hoặc `#`) đánh dấu chú thích đến hết dòng, cho phép kẻ tấn công cắt bỏ điều kiện kiểm tra mật khẩu đứng phía sau.',
    },
    {
      id: 'm10-03-q3',
      kind: 'incident',
      context:
        'Một API tìm kiếm sản phẩm đã dùng Prepared Statement rất chuẩn cho từ khóa `WHERE name ILIKE $1`, nhưng riêng phần sắp xếp lập trình viên viết `ORDER BY ${req.query.sort}` vì thư viện PostgreSQL không cho truyền tên cột vào `$2`. Đội Pentest phát hiện vẫn khai thác được SQL Injection qua tham số `sort`!',
      prompt: 'Cách xử lý chuẩn và an toàn 100% cho phần `ORDER BY` động là gì?',
      options: [
        'Dùng hàm thay thế xóa sạch dấu chấm phẩy `;`, chuỗi `--` và khoảng trắng khỏi `req.query.sort` trước khi ghép vào SQL',
        'Ánh xạ `sort` qua bảng Allow-list cứng ở Backend (như `"price" → "price ASC"`), fallback mặc định nếu sai',
        'Chuyển endpoint tìm kiếm sang `POST` kèm JSON body để dữ liệu không đi qua URL và được thư viện PostgreSQL tự thoát ký tự',
        'Bọc trực tiếp biến `req.query.sort` trong cặp dấu nháy kép định danh của PostgreSQL rồi truyền thẳng vào mệnh đề `ORDER BY`',
      ],
      correctIndex: 1,
      explanation:
        'Prepared Statement chỉ tham số hóa được giá trị (literals), không tham số hóa được định danh (tên cột/bảng/từ khóa). Mọi phần động ngoài giá trị dữ liệu bắt buộc đi qua Allow-list cố định (và cẩn thận với `ORDER BY (CASE WHEN ...)` không hề cần dấu `;`!).',
    },
    {
      id: 'm10-03-q4',
      kind: 'incident',
      context:
        'Đội phát triển dùng Prisma ORM nên rất tự tin hệ thống miễn nhiễm SQLi. Nhưng trong trang báo cáo doanh thu cuối quý, một kỹ sư viết truy vấn phức tạp bằng `prisma.$queryRawUnsafe("SELECT * FROM orders WHERE region = \'" + req.query.region + "\'")`. Cuối tuần đó, hệ thống bị hút sạch toàn bộ lịch sử giao dịch!',
      prompt: 'Bài học quan trọng nhất từ sự cố Production này là gì?',
      options: [
        'Mọi ORM hiện đại đều ẩn chứa lỗi biên dịch SQL ở báo cáo phức tạp nên phải chuyển toàn bộ truy vấn sang Stored Procedure',
        'Hàm raw nối chuỗi như `$queryRawUnsafe` vẫn mở lỗ hổng SQLi — phải dùng `$queryRaw` tham số hóa và bật SAST chặn',
        'Chỉ cần bật mã hóa TLS giữa Backend và PostgreSQL kết hợp đặt giới hạn kích thước tham số URL để vô hiệu hóa `$queryRawUnsafe`',
        'Nên chạy hàm `escape()` của JavaScript lên `req.query.region` trước khi ghép chuỗi vào `$queryRawUnsafe` để giữ hiệu năng cao',
      ],
      correctIndex: 1,
      explanation:
        'Hầu như mọi ORM đều có các "cửa thoát hiểm" raw query không tự tham số hóa. Bắt buộc dùng đúng API tham số hóa (`$queryRaw` tagged template) và cài rule SAST tự động chặn các hàm unsafe trên Pull Request.',
    },
    {
      id: 'm10-03-q5',
      kind: 'single',
      prompt: 'Một API Node.js + MongoDB viết `db.users.findOne({ email: req.body.email, pass: req.body.pass })` mà không kiểm tra kiểu dữ liệu. Kẻ tấn công gửi JSON `{"email": "admin@shop.vn", "pass": {"$ne": ""}}` và đăng nhập thành công! Đây là lỗi gì?',
      options: ['CORS Misconfiguration', 'NoSQL Injection', 'Cross-Site Request Forgery (CSRF)', 'Clickjacking UI Redress'],
      correctIndex: 1,
      explanation:
        'Do không ép kiểu `pass` bắt buộc phải là `string` (bằng Zod/Joi), MongoDB diễn giải object `{"$ne": ""}` thành toán tử "mật khẩu khác rỗng" (luôn ĐÚNG!) và cho vượt qua đăng nhập.',
    },
    {
      id: 'm10-03-q6',
      kind: 'single',
      prompt: 'Áp dụng **Nguyên tắc tối thiểu quyền (Least Privilege)** cho tài khoản Database mà Web Backend sử dụng hằng ngày nghĩa là gì?',
      options: [
        'Dùng chung một tài khoản `postgres` toàn quyền nhưng xoay vòng mật khẩu hàng tháng và đặt sau mạng VPC nội bộ để thuận tiện vận hành',
        'Chỉ cấp quyền tối thiểu (`SELECT/INSERT/UPDATE` trên bảng cần thiết), tách riêng tài khoản migration, không cấp `DROP`/`SUPERUSER`',
        'Tạo một tài khoản Database riêng cho từng người dùng đăng ký trên ứng dụng web rồi gán quyền đọc ghi trực tiếp trên từng dòng dữ liệu',
        'Chỉ tắt quyền xóa bảng `DROP` ở tầng ORM của Backend trong khi vẫn giữ nguyên quyền `SUPERUSER` ở PostgreSQL để dễ xử lý sự cố',
      ],
      correctIndex: 1,
      explanation:
        'Least Privilege giúp khóa chặt bán kính thiệt hại (blast radius): ngay cả khi có lỗ hổng không ngờ tới, kẻ tấn công không thể phá hủy cấu trúc bảng hay leo thang ra hệ điều hành.',
    },
  ],
  interview: [
    {
      question:
        'Tại sao dùng **WAF (Web Application Firewall)** đứng trước Server chỉ nên coi là lớp bảo vệ phụ chứ KHÔNG BAO GIỜ thay thế được Parameterized Queries?',
      answer:
        'WAF hoạt động dựa trên chữ ký (signatures) và quy tắc nhận diện mẫu chuỗi tấn công (như dò `UNION SELECT`, `OR 1=1`). Kẻ tấn công có kinh nghiệm luôn tìm được cách vượt mặt (bypass) WAF bằng mã hóa lồng nhau, bình luận SQL nội dòng (`UN/**/ION`), cú pháp đặc thù của từng hệ quản trị DB, hoặc chia nhỏ payload. Hơn nữa WAF dễ gây chặn nhầm người dùng thật (false positives). Trong khi đó **Parameterized Queries** xử lý triệt để ở tầng ngữ nghĩa (giao thức Database tách hẳn Code và Data) nên không thể bị bypass bằng bất kỳ chuỗi đầu vào nào.',
    },
    {
      question:
        'Nếu trang tìm kiếm sản phẩm có 5 bộ lọc tùy chọn (`brand`, `category`, `minPrice`, `maxPrice`, `keyword`) mà người dùng có thể bỏ trống bất kỳ ô nào, làm sao bạn xây câu SQL động mà vẫn giữ 100% Parameterized?',
      answer:
        'Ta tuyệt đối không nối giá trị người dùng vào chuỗi SQL. Có 2 cách chuẩn Production: (1) Dùng Query Builder an toàn kiểu Drizzle / Kysely / Knex / Prisma vốn tự sinh placeholder; (2) Nếu viết SQL thuần, tạo 2 mảng song song — mảng `conditions` chỉ chứa các khung điều kiện tĩnh do lập trình viên định nghĩa (`"brand = $1"`, `"price >= $2"`) và mảng `params` chứa giá trị tương ứng (`[brand, minPrice]`). Cuối cùng ghép `WHERE ` + `conditions.join(" AND ")` và truyền `params` rời vào `db.query(sql, params)`. Mọi giá trị người dùng đều 100% đi qua tham số!',
    },
    {
      question:
        'Giải thích sự khác nhau giữa **First-Order SQLi** và **Second-Order SQLi**, và cho 1 ví dụ thực tế để chứng minh vì sao không được tin dữ liệu lấy ra từ chính Database của mình?',
      answer:
        'Trong **First-Order SQLi**, payload độc hại kích hoạt ngay trong chính HTTP request mà kẻ tấn công gửi lên. Trong **Second-Order SQLi**, payload được lưu an toàn vào Database ở bước 1 (vì API đăng ký/cập nhật đã dùng Prepared Statement chuẩn — ví dụ tên người dùng lưu đúng chữ `admin\' --`), nhưng ở bước 2 tại một chức năng khác (như job xuất báo cáo, tính năng đổi mật khẩu, hoặc bảng thống kê Admin), lập trình viên đọc trường `username` từ DB ra và chủ quan cộng chuỗi thẳng vào câu SQL mới → payload lúc này mới bùng nổ! Bài học: luôn dùng Parameterized Queries cho MỌI câu truy vấn bất kể nguồn dữ liệu đến từ đâu.',
    },
  ],
  deliverable: {
    title: 'Tái cấu trúc 1 endpoint báo cáo đang dính 3 lỗ hổng Injection + thiết kế phân quyền DB',
    brief: `Bạn nhận bàn giao đoạn API Express + PostgreSQL đang chạy trên Production sau:
\`\`\`js
app.get('/api/orders', async (req, res) => {
  const { status, sort, exportHost } = req.query;
  const rows = await db.query("SELECT * FROM orders WHERE status = '" + status + "' ORDER BY " + sort);
  if (exportHost) exec("ping -c 1 " + exportHost);
  res.json(rows);
});
\`\`\`
Hãy lập tài liệu vá lỗi gồm 4 mục:
1) Chỉ rõ cả 3 lỗ hổng Injection trong đoạn code trên và 1 payload minh họa cho mỗi lỗi.
2) Viết lại phiên bản an toàn 100% (Parameterized Query + Allow-list \`ORDER BY\` + chống Command Injection).
3) Viết câu lệnh SQL phân quyền Least Privilege trên PostgreSQL cho role \`orders_app_ro\`.
4) Đề xuất 1 quy tắc kiểm soát tự động trong CI/CD để lỗi tương tự không tái diễn.`,
    rubric: [
      '25% Xác định đủ 3 lỗi + payload đúng: (1) SQLi tại `status`, (2) SQLi tại `ORDER BY sort`, (3) OS Command Injection tại `exec("ping ... " + exportHost)`',
      '30% Viết lại code vá chuẩn: dùng `$1` cho `status`, Allow-list map cứng (có `hasOwnProperty`/`Map`) cho `sort`, thay `exec` bằng `execFile` + regex validate hostname chặt (hoặc loại bỏ hoàn toàn shell)',
      '25% Viết đúng SQL phân quyền Least Privilege: tạo role `orders_app_ro` chỉ có `GRANT USAGE ON SCHEMA` và `GRANT SELECT ON TABLE orders` (không `DROP`, `ALTER`, `SUPERUSER`)',
      '20% Đề xuất cơ chế chặn tái diễn hợp lý trong CI/CD (SAST Semgrep/CodeQL, ESLint security plugin cấm nối chuỗi trong `db.query` và cấm `child_process.exec`)',
    ],
    sampleSolution: `- **1) 3 lỗ hổng Injection:**
  - *SQLi tại \`status\`:* Payload \`?status=paid' UNION SELECT email,password_hash,role FROM users --\`
  - *SQLi tại \`ORDER BY sort\`:* Payload \`?sort=(CASE WHEN (SELECT 1)=1 THEN id ELSE total END)\`
  - *OS Command Injection tại \`exportHost\`:* Payload \`?exportHost=8.8.8.8; cat /etc/passwd\`
- **2) Code vá an toàn 100%:**
  - Dùng \`new Map([['id', 'id DESC'], ['total', 'total_amount DESC']])\` cho \`sort\` (mặc định \`'id DESC'\`).
  - Truy vấn tham số hóa: \`await db.query('SELECT id, status, total_amount FROM orders WHERE status = $1 ORDER BY ' + orderCol, [String(status || 'paid')])\` (chỉ chọn đúng cột cần thiết thay vì \`SELECT *\`).
  - Chống Command Injection: kiểm tra chặt \`/^[a-zA-Z0-9.-]{1,253}$/\` không bắt đầu bằng \`-\` và dùng \`execFile('ping', ['-c', '1', exportHost], { shell: false })\` (hoặc tốt hơn: dùng thư viện mạng gốc thay vì gọi tiến trình OS!).
- **3) SQL Least Privilege (PostgreSQL):**
  - \`CREATE ROLE orders_app_ro LOGIN PASSWORD '<vault-secret>';\`
  - \`REVOKE ALL ON SCHEMA public FROM PUBLIC;\`
  - \`GRANT USAGE ON SCHEMA public TO orders_app_ro;\`
  - \`GRANT SELECT ON TABLE orders TO orders_app_ro;\`
- **4) Tự động hóa CI/CD:**
  - Bật **Semgrep** (\`p/sql-injection\`, \`p/command-injection\`) + rule ESLint cấm \`child_process.exec\` và cấm truyền biểu thức động vào \`db.query(arg0)\` ngay trên GitHub Actions PR check.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'Nếu bảng `products` cần tìm kiếm kết hợp 6 bộ lọc tùy chọn (danh mục, khoảng giá, hãng, màu sắc, tồn kho, từ khóa) mà người dùng có thể bật/tắt bất kỳ bộ lọc nào, làm sao xây câu truy vấn động gọn sạch mà vẫn đảm bảo 100% Parameterized?',
      expectedPoints:
        'Sử dụng Query Builder có type-safety như Drizzle / Kysely / Knex / Prisma, hoặc tự xây 2 mảng song song: mảng `conditions` chỉ chứa các mệnh đề tĩnh có placeholder tăng dần (`brand = $1`, `price >= $2`) và mảng `params` chứa toàn bộ giá trị từ người dùng. Với `ORDER BY`, ánh xạ qua `Map` allow-list cố định — tuyệt đối không nội suy trực tiếp input vào chuỗi SQL.',
    },
    {
      role: 'Security Lead',
      question:
        'Một lập trình viên chuyển truy vấn sang Stored Procedure trong PostgreSQL/SQL Server rồi khẳng định: "Dùng Stored Procedure là tự động chống 100% SQL Injection". Bạn đánh giá câu nói này đúng hay sai?',
      expectedPoints:
        'SAI nếu bên trong Stored Procedure đó vẫn viết **Dynamic SQL cộng chuỗi** (ví dụ `EXECUTE \'SELECT * FROM users WHERE name = \'\'\' || p_name || \'\'\'\'`)! Stored Procedure chỉ an toàn khi các câu lệnh bên trong nó cũng dùng tham số hóa chuẩn (`EXECUTE ... USING p_name` trong PostgreSQL hoặc `sp_executesql` có khai báo tham số trong SQL Server).',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Lúc 2 giờ sáng, cảnh báo Database CPU tăng vọt lên 100% và log ghi nhận hàng trăm câu truy vấn lạ chứa `pg_sleep(5)` cùng `UNION SELECT` đang bắn vào API tìm kiếm cũ! Là người trực sự cố (On-call), bạn xử lý theo trình tự ưu tiên nào trong 15 phút đầu và sau sự cố làm gì?',
      expectedPoints:
        '(1) **Cầm máu khẩn cấp (Containment):** Bật quy tắc chặn khẩn cấp trên WAF/Cloudflare/Nginx (rate-limit + chặn IP/mẫu `pg_sleep`/`UNION` vào endpoint bị khai thác) hoặc tạm tắt feature flag của endpoint tìm kiếm cũ để cứu Database khỏi sập và ngăn rò rỉ thêm dữ liệu; (2) **Thu thập bằng chứng & kiểm tra quyền DB:** Kiểm tra log query xem dữ liệu bảng nào đã bị truy cập (may mắn nếu đã áp dụng DB Least Privilege thì giới hạn được phạm vi), xoay vòng mật khẩu DB và vô hiệu hóa phiên/key nghi lộ; (3) **Vá tận gốc & Post-mortem:** Vá ngay thành Parameterized Query, viết regression test, cài rule Semgrep trong CI/CD quét toàn bộ repo tìm các chỗ cộng chuỗi còn sót lại, và rà soát lại phân quyền tất cả tài khoản DB.',
    },
  ],
};
