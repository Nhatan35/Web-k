import type { Lesson } from '../../types';

export const m10_03_sqli: Lesson = {
  slug: 'm10-03-sqli',
  module: 10,
  order: 3,
  code: '10.3',
  simulator: 'sqli-demo',
  title: 'SQL Injection & Injection',
  subtitle: 'Hiểu vì sao cộng chuỗi SQL dẫn đến thảm họa `\' OR 1=1 --` đánh cắp sạch Database, và cách phòng thủ duy nhất đúng gốc: Parameterized Queries (Prepared Statements) + Least Privilege.',
  minutes: 18,
  level: 'intermediate',
  outcomes: [
    'Giải thích chính xác cơ chế SQL Injection khi ghép chuỗi dữ liệu người dùng trực tiếp vào câu lệnh SQL',
    'Nhận diện các dạng SQLi nguy hiểm: Auth Bypass (`\' OR 1=1 --`), UNION-based (trích xuất bảng khác) và Blind SQLi',
    'Áp dụng phòng thủ đúng gốc 100%: Parameterized Queries / Prepared Statements và biết khi nào ORM vẫn bị dính SQLi',
    'Thiết lập lớp phòng thủ chiều sâu: Nguyên tắc tối thiểu quyền (Least Privilege) trên tài khoản Database & mở rộng sang Command/NoSQL Injection',
  ],
  nodes: [
    { id: 'attacker', kind: 'attacker', label: 'Kẻ tấn công', sublabel: "Nhập: admin' OR '1'='1' --", x: 140, y: 230 },
    { id: 'api', kind: 'server', label: 'Backend API', sublabel: 'Nối chuỗi SQL vs Prepared', x: 490, y: 230 },
    { id: 'db', kind: 'db', label: 'SQL Database', sublabel: 'Bảng users / orders', x: 840, y: 230 },
  ],
  edges: [
    { from: 'attacker', to: 'api', label: 'POST /login hoặc GET /search' },
    { from: 'api', to: 'db', label: 'Truy vấn SQL' },
  ],
  steps: [
    {
      title: 'Cách viết chết người: Cộng chuỗi dữ liệu user thẳng vào câu lệnh SQL!',
      shortTitle: 'Cộng chuỗi SQL',
      phase: 'problem',
      body: 'Lập trình viên viết: `SELECT * FROM users WHERE email = \'` + email + `\' AND pass = \'` + pass + `\'`. Khi dữ liệu khách nhập và cú pháp SQL nằm chung 1 chuỗi văn bản, **dữ liệu có thể phá rào biến thành câu lệnh SQL**!',
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['api'],
      packets: [
        { from: 'attacker', to: 'api', type: 'request', label: "email = admin' --" },
      ],
      metrics: { 'Lỗi thiết kế': 'Trộn lẫn Code & Data' },
    },
    {
      title: 'Khai thác Auth Bypass: `admin\' --` đăng nhập thẳng vào tài khoản Admin không cần mật khẩu!',
      shortTitle: 'Vượt đăng nhập',
      phase: 'problem',
      body: 'Khi hacker nhập `admin@shop.vn\' --` vào ô Email, câu SQL ghép ra trở thành: `SELECT * FROM users WHERE email = \'admin@shop.vn\' --\' AND pass = \'...\'`. Dấu `--` biến toàn bộ phần kiểm tra mật khẩu phía sau thành **chú thích (comment)** bị DB bỏ qua!',
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'api', to: 'db', type: 'error', label: "WHERE email='admin@shop.vn' -- (bỏ qua pass!)" },
        { from: 'db', to: 'api', type: 'error', label: 'Trả về bản ghi Admin!' },
        { from: 'api', to: 'attacker', type: 'error', label: '200 OK — Đăng nhập Admin thành công!' },
      ],
      metrics: { 'Cần mật khẩu?': 'KHÔNG!', 'Hậu quả': 'Chiếm toàn quyền Admin' },
    },
    {
      title: 'Khai thác `UNION SELECT`: Hút sạch dữ liệu toàn bộ bảng khách hàng!',
      shortTitle: 'Hút sạch DB',
      phase: 'problem',
      body: 'Ở ô tìm kiếm sản phẩm, kẻ tấn công nhập `\' UNION SELECT email, password_hash FROM users --`. Database ngoan ngoãn ghép toàn bộ danh sách email & mật khẩu của hàng triệu khách hàng trả thẳng ra giao diện tìm kiếm!',
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'attacker', to: 'api', type: 'error', label: "GET /search?q=' UNION SELECT email,pass FROM users--" },
        { from: 'api', to: 'db', type: 'error', label: 'Chạy lệnh UNION lấy bảng users!' },
        { from: 'db', to: 'attacker', type: 'error', label: 'Lộ sạch 1.000.000 tài khoản!' },
      ],
      metrics: { 'Mức độ': 'Nghiêm trọng tối đa (Critical)' },
    },
    {
      title: 'Phòng thủ ĐÚNG GỐC: Parameterized Queries (Prepared Statements)',
      shortTitle: 'Prepared Stmt',
      phase: 'solution',
      body: 'Backend gửi **khung câu lệnh SQL có dấu giữ chỗ (`$1`, `?`)** tách biệt hoàn toàn với **mảng giá trị tham số**. Database biên dịch kế hoạch thực thi (Query Plan) TRƯỚC, sau đó mới nạp giá trị `admin\' --` vào như **1 chuỗi chữ thuần túy** — nó vĩnh viễn KHÔNG thể đổi cấu trúc SQL!',
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'api', to: 'db', type: 'request', label: 'SQL: WHERE email = $1 | Param: ["admin\' --"]' },
        { from: 'db', to: 'api', type: 'response', label: 'Tìm đúng chữ "admin\' --" → 0 dòng (An toàn!)' },
        { from: 'api', to: 'attacker', type: 'response', label: '401 Sai tài khoản hoặc mật khẩu' },
      ],
      metrics: { 'Tách bạch Code / Data': '100% ở giao thức DB', 'Khả năng bị SQLi': '0%' },
    },
    {
      title: 'Phòng thủ chiều sâu: Least Privilege & Cẩn thận với `ORDER BY` động',
      shortTitle: 'Giảm quyền DB',
      phase: 'solution',
      body: '(1) Tài khoản DB mà web app kết nối chỉ được cấp **quyền tối thiểu** (SELECT/INSERT/UPDATE trên đúng schema cần thiết — tuyệt đối KHÔNG dùng quyền `root`/`sa`/`DROP TABLE`). (2) Vì tham số `$1` không dùng được cho tên cột trong `ORDER BY`, phải kiểm tra **Allow-list cứng** (`price`, `created_at`)!',
      visibleNodes: ['api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'api', to: 'db', type: 'request', label: 'DB User: app_rw (Không có quyền DROP/SUPER)' },
        { from: 'db', to: 'api', type: 'response', label: 'Giới hạn tối đa bán kính thiệt hại' },
      ],
      metrics: { 'Quyền DB App': 'Chỉ SELECT/INSERT/UPDATE', 'ORDER BY': 'Allow-list cố định' },
    },
    {
      title: 'Tóm tắt: Một quy tắc bất di bất dịch cho mọi loại Injection',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Dù là **SQL Injection**, **NoSQL Injection** hay **OS Command Injection**, nguyên nhân luôn là 1: ghép chuỗi dữ liệu người dùng vào cú pháp lệnh. Giải pháp luôn là 1: **dùng API có tham số hóa (Parameterized)** và không bao giờ cộng chuỗi!',
      visibleNodes: ['attacker', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'api', to: 'db', type: 'response', label: 'Parameterized Query + Least Privilege' },
      ],
      metrics: { 'Xếp hạng OWASP': 'A03: Injection' },
    },
  ],
  theory: {
    intro:
      'SQL Injection (SQLi) đã tồn tại hơn 25 năm nhưng vẫn là một trong những lỗ hổng nguy hiểm nhất thế giới: chỉ một điểm ghép chuỗi sơ suất cũng có thể khiến doanh nghiệp mất toàn bộ cơ sở dữ liệu khách hàng hoặc bị chiếm quyền máy chủ.',
    beginnerAnalogy: {
      headline: 'Prepared Statement giống như "tờ đơn mẫu có ô trống đóng khung" so với việc viết tự do trên giấy trắng!',
      story:
        '- Nếu bạn viết lệnh bằng cách **cộng chuỗi**: *"Hãy tìm hồ sơ có tên là `___`"* trên 1 dòng văn bản tự do, kẻ gian điền vào chỗ trống câu: *"`An` HOẶC `mọi hồ sơ trong tủ`"* → người lưu trữ đọc liền một mạch rồi bê ra cả tủ hồ sơ!\n- Còn **Prepared Statement** hoạt động theo 2 bước tách biệt: bước 1 bạn đưa **quy trình cố định** cho thủ kho: *"Bước 1: Mở ngăn tên. Bước 2: So khớp chính xác từng chữ với tấm thẻ tôi sắp đưa"*. Bước 2 bạn mới đưa tấm thẻ ghi chữ `"An OR 1=1"`. Thủ kho chỉ đi tìm đúng người nào có cái tên kỳ quặc y hệt `"An OR 1=1"`, không thấy ai nên trả về rỗng — câu lệnh hoàn toàn không bị thay đổi!',
      mapping: [
        { realLife: 'Ghép chữ khách viết thẳng vào tờ mệnh lệnh', techConcept: 'String Concatenation SQL', meaning: 'Trộn lẫn cú pháp lệnh và dữ liệu → kẻ tấn công thay đổi logic truy vấn.' },
        { realLife: 'Tách riêng khung quy trình & tấm thẻ dữ liệu', techConcept: 'Parameterized Query / Prepared Statement', meaning: 'DB biên dịch khung SQL riêng, chỉ đối chiếu giá trị tham số như dữ liệu thuần.' },
        { realLife: 'Thủ kho chỉ có chìa khóa 1 phòng, không có chìa két tổng', techConcept: 'Least Privilege (Quyền tối thiểu)', meaning: 'Tài khoản DB của ứng dụng không có quyền admin, không đọc file hệ thống, không `DROP` bảng.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh Code dễ dính SQLi vs Code chuẩn Parameterized (Node.js / PostgreSQL)',
        paragraphs: [
          'Kể cả khi dùng ORM (Prisma, TypeORM, Hibernate, SQLAlchemy), bạn VẪN bị dính SQL Injection nếu viết raw query bằng template string `${input}` hoặc truyền thẳng tên cột sắp xếp từ user!',
        ],
        code: {
          language: 'javascript',
          caption: 'Chống SQLi triệt để cho cả giá trị WHERE và cột ORDER BY động',
          content: `// ❌ CHẾT NGƯỜI: Template string vẫn là cộng chuỗi!
const sql = \`SELECT id, name FROM products WHERE name ILIKE '%\${req.query.q}%' ORDER BY \${req.query.sort}\`;
await db.query(sql);

// ✅ AN TOÀN 100%: Parameterized Query + Allow-list cho ORDER BY
const ALLOWED_SORT = { price: 'price ASC', newest: 'created_at DESC' };
const orderByClause = ALLOWED_SORT[req.query.sort] || 'created_at DESC'; // Không bao giờ ghép thẳng input!

const result = await db.query(
  \`SELECT id, name FROM products WHERE name ILIKE $1 ORDER BY \${orderByClause}\`,
  [\`%\${req.query.q}%\`] // Truyền qua mảng tham số tách biệt!
);`,
        },
      },
      {
        heading: 'Mở rộng: Không chỉ có SQL — cẩn thận với NoSQL & Command Injection!',
        paragraphs: [
          'Nguyên lý "tách bạch dữ liệu khỏi lệnh" áp dụng cho mọi lớp hạ tầng khác:',
        ],
        table: {
          headers: ['Loại Injection', 'Ví dụ lỗ hổng thực tế', 'Cách phòng thủ chuẩn gốc'],
          rows: [
            ['**SQL Injection**', '`WHERE user = \'` + input + `\'`', 'Luôn dùng **Parameterized Queries** (`$1`, `?`) + Allow-list cho tên bảng/cột.'],
            ['**NoSQL Injection** (MongoDB)', 'Client gửi JSON `{"email": {"$ne": null}, "pass": {"$ne": null}}` vào `db.users.findOne(req.body)`!', 'Validate kiểu dữ liệu chặt (Zod/Joi ép `email`, `pass` bắt buộc là `string`), không truyền thẳng `req.body` vào query!'],
            ['**OS Command Injection**', '`exec("ping -c 1 " + userHost)` → user nhập `8.8.8.8; cat /etc/passwd`!', 'Tránh gọi shell (`exec`); dùng `execFile("ping", ["-c", "1", host])` truyền mảng đối số + validate allow-list IP/domain.'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Blind SQL Injection — Server không hề in lỗi SQL ra màn hình nhưng vẫn bị hút sạch DB!',
        scenario: 'Lập trình viên nghĩ chỉ cần tắt thông báo lỗi SQL (chỉ trả `200 OK` hoặc `404 Not Found`) là hacker hết đường khai thác.',
        impact: 'Hacker dùng công cụ tự động hỏi câu hỏi Đúng/Sai kiểu `AND SUBSTRING(password,1,1) = \'a\'` hoặc câu hỏi trễ thời gian `AND pg_sleep(5)` để dò từng ký tự mật khẩu trong vài phút!',
        mitigation: 'Ẩn thông báo lỗi DB chỉ là vệ sinh tốt, **KHÔNG chống được SQLi**. Cách duy nhất triệt để vẫn là **Parameterized Queries** ở mọi câu truy vấn.',
      },
      {
        title: 'Second-Order SQL Injection (SQLi bậc hai)',
        scenario: 'Lúc đăng ký tài khoản, backend dùng Prepared Statement nên lưu an toàn tên user là `admin\' --` vào DB. Nhưng ở một báo cáo thống kê chạy ngầm sau đó, lập trình viên lại đọc `user.name` từ DB (nghĩ là dữ liệu nội bộ an toàn!) rồi cộng chuỗi vào câu `UPDATE`!',
        impact: 'Mã độc ngủ đông trong DB bất ngờ kích hoạt ở một chức năng khác hoàn toàn!',
        mitigation: 'Dùng **Parameterized Queries cho TẤT CẢ truy vấn**, kể cả khi dữ liệu lấy ra từ chính Database của mình.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách chống SQL Injection',
        junior: 'Viết hàm lọc `replace("\'", "")` hoặc chặn các từ khóa `SELECT`, `UNION`, `DROP` ở middleware (làm hỏng tên khách như `O\'Brien` mà hacker vẫn dễ dàng lách qua bằng mã hóa/cú pháp khác).',
        senior: 'Dùng **Parameterized Queries / Prepared Statements** 100% ở tầng truy cập DB, kết hợp **Allow-list** cho tên cột/bảng động, **Input Validation (schema)** và **DB Least Privilege**.',
      },
    ],
    myths: [
      {
        myth: 'Dùng MongoDB (NoSQL) hoặc dùng ORM (Prisma / Sequelize / Hibernate) thì chắc chắn không thể bị Injection.',
        truth: 'Sai! MongoDB vẫn dính **NoSQL Injection** nếu truyền trực tiếp object JSON chưa kiểm tra kiểu từ `req.body` (chứa toán tử `$ne`, `$gt`, `$where`) vào `findOne()`; còn mọi ORM đều có các hàm raw (`$queryRawUnsafe`, `sequelize.query`) — chỉ cần 1 chỗ dùng sai là dính SQLi ngay.',
      },
    ],
    references: [
      { label: 'OWASP — SQL Injection Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html' },
      { label: 'PortSwigger Web Security Academy — SQL Injection', url: 'https://portswigger.net/web-security/sql-injection' },
    ],
  },
  realWorld: [
    {
      app: 'Sự cố rò rỉ dữ liệu hàng triệu người dùng (MOVEit / các sàn thương mại cũ)',
      tag: 'SQL Injection thực chiến',
      title: 'Chỉ một lỗ hổng SQLi duy nhất có thể gây thiệt hại hàng chục triệu USD',
      story:
        'Trong chiến dịch tấn công MOVEit năm 2023 ảnh hưởng tới hàng nghìn tổ chức toàn cầu, điểm khởi phát ban đầu là một lỗ hổng **SQL Injection** cho phép kẻ tấn công truy cập trái phép vào cơ sở dữ liệu rồi leo thang chiếm quyền thực thi mã trên máy chủ. Tại Việt Nam, rất nhiều trang bán hàng vừa và nhỏ vẫn bị đánh cắp toàn bộ danh sách SĐT/địa chỉ khách hàng chỉ vì một đường dẫn `?id=123` ghép chuỗi SQL chưa được tham số hóa.',
      takeaway: 'Kiểm tra tự động bằng công cụ SAST (Semgrep, SonarQube) trong CI/CD để chặn mọi câu SQL ghép chuỗi trước khi merge code.',
    },
  ],
  lab: {
    folderPath: 'labs/m10-03-sqli-parameterized',
    summary: 'Thực hành mô phỏng sự khác biệt giữa ghép chuỗi SQL và Parameterized Query + kiểm chứng lỗ hổng NoSQL Injection trong Node.js.',
    tools: ['Terminal', 'Node.js'],
    steps: [
      {
        title: 'Mô phỏng câu SQL bị biến dạng khi cộng chuỗi vs Parameterized',
        instruction: 'Chạy đoạn script sau để thấy chuỗi `admin\' --` phá vỡ cấu trúc SQL thế nào và vì sao Parameterized giữ nguyên cấu trúc.',
        command: 'node -e "const email=\"admin\' --\";console.log(\'[LOI] Cong chuoi:\',\`SELECT * FROM users WHERE email=\'\${email}\' AND pass=\'123\'\`);console.log(\'[AN TOAN] Prepared:\',{sql:\'SELECT * FROM users WHERE email=$1 AND pass=$2\',params:[email,\'123\']});"',
        expectedOutput: 'Thấy rõ ở cách 1 phần `AND pass=\'123\'` bị dấu `--` biến thành chú thích!',
      },
      {
        title: 'Kiểm tra bẫy NoSQL Injection với kiểu dữ liệu Object',
        instruction: 'Chạy đoạn mã sau để hiểu vì sao phải ép kiểu `typeof email === "string"` trước khi đưa vào MongoDB query.',
        command: 'node -e "const body={email:{$ne:null},pass:{$ne:null}};console.log(\'Khong validate:\',body);const valid=typeof body.email===\'string\'&&typeof body.pass===\'string\';console.log(\'Hop le?\',valid);"',
        expectedOutput: 'Khong validate: { email: { $ne: null }, pass: { $ne: null } } | Hop le? false',
      },
    ],
    reflectionQuestions: [
      'Tại sao Prepared Statements không thể dùng dấu giữ chỗ `$1` cho tên bảng (`FROM $1`) hoặc tên cột sắp xếp (`ORDER BY $1`)?',
      'Nếu ứng dụng web cần chạy migration tạo bảng khi deploy và chạy phục vụ khách hàng hàng ngày, nên dùng 1 hay 2 tài khoản Database?',
    ],
  },
  quiz: [
    {
      id: 'm10-03-q1',
      kind: 'single',
      prompt: 'Biện pháp phòng thủ **ĐÚNG GỐC và hiệu quả nhất** chống lại SQL Injection là gì?',
      options: [
        'Tắt thông báo lỗi SQL trên giao diện người dùng',
        'Sử dụng Parameterized Queries / Prepared Statements để tách biệt hoàn toàn cấu trúc câu lệnh SQL với giá trị dữ liệu',
        'Dùng Regex xóa các từ khóa `SELECT` và `DROP` khỏi input',
        'Đổi tên bảng `users` thành `tbl_xyz_99`',
      ],
      correctIndex: 1,
      explanation: 'Parameterized Queries gửi khung SQL và tham số tách biệt ở tầng giao thức DB, đảm bảo dữ liệu không bao giờ được diễn giải thành mã SQL.',
    },
    {
      id: 'm10-03-q2',
      kind: 'single',
      prompt: 'Trong payload tấn công `admin\' --`, ký tự `--` trong SQL có tác dụng gì?',
      options: [
        'Xóa toàn bộ bảng dữ liệu',
        'Biến toàn bộ phần câu lệnh SQL đứng phía sau (như `AND password = \'...\'`) thành chú thích (comment) bị Database bỏ qua',
        'Tăng tốc độ tìm kiếm theo chỉ mục',
        'Mã hóa mật khẩu sang SHA-256',
      ],
      correctIndex: 1,
      explanation: 'Dấu `--` (hoặc `#` trong MySQL) đánh dấu chú thích đến hết dòng, giúp kẻ tấn công cắt bỏ điều kiện kiểm tra mật khẩu.',
    },
    {
      id: 'm10-03-q3',
      kind: 'incident',
      context: 'Một API tìm kiếm sản phẩm đã dùng Prepared Statement cho từ khóa `WHERE name LIKE $1`, nhưng riêng phần sắp xếp lại viết `ORDER BY ${req.query.sort}` vì thư viện DB không hỗ trợ truyền tên cột qua `$2`. Kiểm thử bảo mật phát hiện vẫn bị dính SQL Injection tại tham số `sort`!',
      prompt: 'Cách xử lý chuẩn và an toàn nhất cho phần `ORDER BY` động là gì?',
      options: [
        'Bỏ tính năng sắp xếp của trang web',
        'Dùng một bảng ánh xạ **Allow-list cứng** ở Backend (ví dụ chỉ ánh xạ `"price" → "price ASC"`, `"newest" → "created_at DESC"`), không bao giờ ghép thẳng chuỗi người dùng gửi vào SQL',
        'Thay dấu cách bằng dấu gạch dưới',
        'Chuyển từ POST sang GET',
      ],
      correctIndex: 1,
      explanation: 'Prepared Statement chỉ tham số hóa được giá trị (literals), không tham số hóa được định danh (tên bảng/cột/từ khóa ASC/DESC). Mọi phần động ngoài giá trị bắt buộc đi qua Allow-list cố định.',
    },
    {
      id: 'm10-03-q4',
      kind: 'single',
      prompt: 'Một API Node.js + MongoDB viết `db.users.findOne({ email: req.body.email, pass: req.body.pass })` mà không kiểm tra kiểu dữ liệu. Kẻ tấn công gửi JSON `{"email": "admin@shop.vn", "pass": {"$ne": ""}}` và đăng nhập thành công! Đây là lỗi gì?',
      options: ['CORS Misconfiguration', 'NoSQL Injection', 'CSRF', 'Clickjacking'],
      correctIndex: 1,
      explanation: 'Do không ép kiểu `pass` phải là `string`, MongoDB thực thi toán tử `$ne: ""` (mật khẩu khác rỗng → luôn ĐÚNG!) và cho đăng nhập thẳng.',
    },
    {
      id: 'm10-03-q5',
      kind: 'single',
      prompt: 'Áp dụng **Nguyên tắc tối thiểu quyền (Least Privilege)** cho tài khoản Database mà Web Backend sử dụng nghĩa là gì?',
      options: [
        'Dùng tài khoản `root` / `postgres` siêu quản trị để tiện sửa lỗi',
        'Chỉ cấp đúng quyền cần thiết (như `SELECT, INSERT, UPDATE` trên các bảng nghiệp vụ), tách riêng tài khoản migration và tuyệt đối không cấp quyền `DROP`, `SUPER` hay đọc/ghi file hệ điều hành',
        'Không đặt mật khẩu cho Database để giảm latency',
        'Cho phép mọi địa chỉ IP trên Internet kết nối thẳng vào cổng 5432 của Database',
      ],
      correctIndex: 1,
      explanation: 'Least Privilege giới hạn tối đa thiệt hại (blast radius) ngay cả trong kịch bản xấu nhất khi xuất hiện một lỗ hổng không ngờ tới.',
    },
  ],
  interview: [
    {
      question: 'Tại sao dùng **WAF (Web Application Firewall)** đứng trước Server chỉ nên coi là lớp bảo vệ phụ chứ KHÔNG thay thế được Parameterized Queries?',
      answer:
        'WAF hoạt động chủ yếu dựa trên chữ ký/quy tắc nhận diện mẫu tấn công (như tìm chuỗi `UNION SELECT`), nên kẻ tấn công trình độ cao luôn có thể tìm cách vượt rào (bypass) bằng mã hóa, bình luận SQL nội dòng (`UN/**/ION`), hoặc cú pháp đặc thù của từng hệ quản trị DB. Trong khi đó **Parameterized Queries** xử lý triệt để ở tầng ngữ nghĩa (tách Code khỏi Data) và không thể bị bypass.',
    },
  ],
  deliverable: {
    title: 'Tái cấu trúc 1 endpoint tìm kiếm & báo cáo đang dính 3 lỗ hổng Injection',
    brief: `Bạn nhận bàn giao 1 hàm API Node.js sau:
\`\`\`js
app.get('/api/orders', async (req, res) => {
  const { status, sort, exportHost } = req.query;
  const rows = await db.query(\`SELECT * FROM orders WHERE status = '\${status}' ORDER BY \${sort}\`);
  if (exportHost) exec(\`ping -c 1 \${exportHost}\`);
  res.json(rows);
});
\`\`\`
Hãy chỉ rõ cả 3 lỗ hổng bảo mật trong đoạn code trên, viết lại phiên bản an toàn 100% và đề xuất câu lệnh SQL phân quyền Least Privilege cho user DB \`orders_app\`.`,
    rubric: [
      '35% Xác định đủ 3 lỗi: SQLi ở `status`, SQLi ở `ORDER BY sort`, và OS Command Injection ở `exec(ping ...)`',
      '35% Vá chuẩn: dùng `$1` cho `status`, Allow-list map cho `sort`, dùng `execFile` + regex validate hostname (hoặc bỏ hẳn shell) cho `exportHost`',
      '30% Viết được nguyên tắc phân quyền DB `GRANT SELECT ON orders TO orders_app` (không dùng `root`/`ALL PRIVILEGES`)',
    ],
    sampleSolution: `- **3 lỗ hổng:** (1) SQLi tại \`status\`, (2) SQLi tại \`sort\`, (3) OS Command Injection tại \`exec('ping ... ' + exportHost)\`.\n- **Code vá chuẩn:**\n  - Allow-list \`SORT_MAP = { id: 'id DESC', total: 'total_amount DESC' }\`, mặc định \`'id DESC'\`.\n  - Truy vấn tham số hóa: \`await db.query(\`SELECT id, status, total_amount FROM orders WHERE status = $1 ORDER BY \${orderCol}\`, [String(status)])\`.\n  - Chống Command Injection: dùng \`execFile('ping', ['-c', '1', exportHost])\` sau khi kiểm tra \`/^[a-zA-Z0-9.-]+$/\`, không gọi qua shell!\n- **DB Least Privilege:** Tạo role riêng \`orders_app\` chỉ có \`GRANT SELECT ON TABLE orders TO orders_app;\` (không có \`DROP\`, \`ALTER\`, \`SUPERUSER\`).`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Một lập trình viên dùng Stored Procedure trong SQL Server/PostgreSQL rồi khẳng định "dùng Stored Procedure là tự động chống được 100% SQL Injection". Đúng hay sai?',
      expectedPoints: 'SAI nếu bên trong Stored Procedure đó vẫn viết kiểu **Dynamic SQL cộng chuỗi** (`EXECUTE \'SELECT * FROM users WHERE name = \'\'\' || p_name || \'\'\'\'`)! Stored Procedure chỉ an toàn khi chính câu lệnh bên trong nó cũng dùng tham số hóa (như `USING p_name` trong PostgreSQL hoặc `sp_executesql` có tham số).',
    },
    {
      role: 'Tech Lead',
      question: 'Nếu bảng `products` cần lọc theo 5 điều kiện tùy chọn (giá, hãng, danh mục, màu sắc, từ khóa) mà người dùng có thể bỏ trống bất kỳ ô nào, làm sao xây câu SQL động mà vẫn 100% Parameterized?',
      expectedPoints: 'Dùng Query Builder (như Knex, Kysely, Drizzle, Prisma) hoặc tự xây mảng `conditions` chứa các mệnh đề tĩnh (`brand = $1`, `price >= $2`) và mảng `params` đi kèm riêng biệt — chỉ nối các khung điều kiện cố định do lập trình viên định nghĩa, còn 100% giá trị người dùng đều nằm trong mảng `params`!',
    },
  ],
};
