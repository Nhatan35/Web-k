import type { Lesson } from '../../types';

export const m6_05_rbac: Lesson = {
  slug: 'm6-05-rbac',
  module: 6,
  order: 5,
  code: '6.5',
  title: 'Phân quyền: RBAC, ABAC & API Key',
  subtitle: 'Làm chủ các mô hình phân quyền thực chiến: RBAC (Shopee Seller: Chủ shop, Nhân viên, Kế toán), ABAC theo ngữ cảnh, quản trị API Key an toàn (Scoping & Rotation) và phòng chống lỗ hổng số 1 OWASP API — IDOR / BOLA.',
  minutes: 17,
  level: 'intermediate',
  outcomes: [
    'Thiết kế mô hình RBAC (User → Role → Permission) chuẩn hóa, tách biệt rõ vai trò và quyền hạn chi tiết',
    'Biết khi nào RBAC bị "bùng nổ vai trò" (Role Explosion) và cách nâng cấp sang ABAC / ReBAC theo thuộc tính tài nguyên',
    'Nhận diện và vá triệt để lỗ hổng số 1 OWASP API Top 10: **IDOR / BOLA** (thay đổi ID trên URL để xem trộm đơn hàng/dữ liệu người khác)',
    'Áp dụng quy chuẩn quản lý API Key an toàn: Prefix nhận diện, lưu dạng Hash, giới hạn Scope tối thiểu và xoay vòng (Rotation) không gián đoạn',
  ],
  nodes: [
    { id: 'staff', kind: 'browser', label: 'Nhân viên / Khách', sublabel: 'role: staff (shop #10)', x: 125, y: 225 },
    { id: 'gateway', kind: 'lb', label: 'Policy Enforcement', sublabel: 'Kiểm tra AuthN + AuthZ', x: 400, y: 225 },
    { id: 'policy', kind: 'cache', label: 'RBAC / ABAC Engine', sublabel: 'Role + Owner + Scope', x: 660, y: 125 },
    { id: 'db', kind: 'db', label: 'Orders / Shop DB', sublabel: 'WHERE id=? AND shop_id=?', x: 865, y: 225 },
    { id: 'attacker', kind: 'attacker', label: 'Kẻ thử IDOR', sublabel: 'GET /orders/999 (của người khác!)', x: 400, y: 365 },
  ],
  edges: [
    { from: 'staff', to: 'gateway', label: 'Request + Token' },
    { from: 'attacker', to: 'gateway', label: 'Sửa ID trên URL', dashed: true },
    { from: 'gateway', to: 'policy', label: 'Hỏi quyền' },
    { from: 'gateway', to: 'db', label: 'Truy vấn có điều kiện' },
  ],
  steps: [
    {
      title: 'Mô hình 1: RBAC — Phân quyền theo Vai trò (như Shopee Seller Center)',
      shortTitle: 'Mô hình RBAC',
      phase: 'setup',
      body: 'Thay vì gán lẻ tẻ 50 quyền cho từng nhân viên (rất dễ nhầm lẫn!), **RBAC (Role-Based Access Control)** nhóm các quyền (`orders:read`, `orders:pack`, `finance:withdraw`) vào từng **Vai trò (Role)**: *Chủ Shop* (full quyền), *Nhân viên kho* (chỉ đóng gói), *Kế toán* (xem doanh thu, không sửa sản phẩm).',
      visibleNodes: ['staff', 'gateway', 'policy'],
      highlight: ['policy'],
      packets: [
        { from: 'staff', to: 'gateway', type: 'request', label: 'POST /finance/withdraw (role: warehouse)' },
        { from: 'gateway', to: 'policy', type: 'request', label: 'Role warehouse có quyền finance:withdraw?' },
        { from: 'policy', to: 'gateway', type: 'error', label: 'KHÔNG! → 403 Forbidden' },
      ],
      metrics: { 'Cấu trúc RBAC': 'User → Role → Permission', 'Code kiểm tra': 'Check Permission, không check tên Role!' },
    },
    {
      title: 'Lỗ hổng kinh điển số 1 thế giới: IDOR / BOLA (Đổi ID xem trộm dữ liệu người khác!)',
      shortTitle: 'Lỗ hổng IDOR',
      phase: 'problem',
      body: 'Nhân viên kho của Shop #10 **CÓ quyền `orders:read`** (RBAC cho qua!). Nhưng kẻ tấn công chỉ việc đổi URL từ `GET /api/orders/1001` thành **`GET /api/orders/1002`** (đơn hàng của đối thủ Shop #25). Nếu Backend chỉ query `SELECT * FROM orders WHERE id = 1002` mà quên kiểm tra chủ sở hữu → **LỘ SẠCH DỮ LIỆU!**',
      callouts: [
        {
          kind: 'myth',
          title: 'BOLA (Broken Object Level Authorization) — #1 OWASP API Top 10!',
          text: 'Dùng UUID khó đoán thay cho số tự tăng (`1001, 1002`) chỉ giúp **giấu nhẹm (obscurity)** chứ **KHÔNG vá được IDOR** — vẫn bắt buộc kiểm tra chủ sở hữu ở Backend!',
        },
      ],
      visibleNodes: ['attacker', 'gateway', 'db'],
      highlight: ['attacker', 'db'],
      packets: [
        { from: 'attacker', to: 'gateway', type: 'error', label: 'GET /api/orders/1002 (Thuộc Shop #25!)' },
        { from: 'gateway', to: 'db', type: 'error', label: 'SELECT * FROM orders WHERE id=1002 (Thiếu shop_id!)' },
        { from: 'db', to: 'attacker', type: 'error', label: '200 OK — Lộ đơn hàng đối thủ!' },
      ],
      metrics: { 'Xếp hạng OWASP': '#1 Lỗ hổng API phổ biến nhất' },
    },
    {
      title: 'Vá triệt để IDOR: Luôn kiểm tra quyền ở cấp độ Đối tượng (Object-Level AuthZ)!',
      shortTitle: 'Vá IDOR chuẩn',
      phase: 'solution',
      body: 'Lấy `shop_id` từ **Token/Session đã xác thực trên Server** (tuyệt đối KHÔNG lấy `shop_id` từ body/query Client gửi lên!), rồi khóa cứng vào điều kiện truy vấn: `WHERE id = 1002 AND shop_id = 10` → DB không trả về dòng nào → trả `404` hoặc `403` ngay lập tức!',
      visibleNodes: ['attacker', 'gateway', 'policy', 'db'],
      highlight: ['gateway', 'db'],
      packets: [
        { from: 'attacker', to: 'gateway', type: 'request', label: 'GET /api/orders/1002 (Token: shop #10)' },
        { from: 'gateway', to: 'db', type: 'request', label: 'WHERE id=1002 AND shop_id=10 → 0 rows' },
        { from: 'gateway', to: 'attacker', type: 'response', label: '403 / 404 (Chặn đứng IDOR!)' },
      ],
      metrics: { 'Nguồn tin cậy': 'Chỉ lấy user_id/shop_id từ Session/JWT' },
    },
    {
      title: 'Mô hình 2: ABAC — Khi RBAC quá cứng nhắc (quyền phụ thuộc ngữ cảnh!)',
      shortTitle: 'Mô hình ABAC',
      phase: 'solution',
      body: 'Khi sếp yêu cầu: *"Kế toán chỉ được duyệt chi hóa đơn `< 50 triệu`, vào `giờ hành chính`, và chỉ của `chi nhánh Hà Nội`"* — nếu cố dùng RBAC sẽ đẻ ra hàng trăm Role rối loạn (**Role Explosion**)! **ABAC (Attribute-Based Access Control)** đánh giá quy tắc linh hoạt dựa trên 4 nhóm thuộc tính: *Chủ thể + Tài nguyên + Hành động + Môi trường*.',
      visibleNodes: ['staff', 'gateway', 'policy', 'db'],
      highlight: ['policy'],
      packets: [
        { from: 'staff', to: 'gateway', type: 'request', label: 'Duyệt chi 35tr (CN Hà Nội, 10:00 AM)' },
        { from: 'gateway', to: 'policy', type: 'event', label: 'amount < 50tr && branch == user.branch && 8h..17h → ALLOW!' },
        { from: 'gateway', to: 'db', type: 'response', label: '200 OK (Đạt mọi điều kiện ngữ cảnh)' },
      ],
      metrics: { 'ABAC dùng': 'Subject + Resource + Action + Env' },
    },
    {
      title: 'Quản trị API Key an toàn cho đối tác (B2B): Scope + Prefix + Hash + Rotation',
      shortTitle: 'API Key chuẩn',
      phase: 'solution',
      body: 'Khi cấp **API Key** cho đối tác tích hợp (như Stripe, VNPay, GHN), tuyệt đối không cấp 1 "chìa khóa vạn năng" sống vĩnh viễn! Chuẩn Production: (1) Gắn **Prefix** dễ nhận diện (`sk_live_...`), (2) Chỉ hiển thị 1 lần và **lưu Hash trong DB**, (3) Gắn **Scope tối thiểu** (`orders:read`), (4) Hỗ trợ **2 key song song** để xoay vòng (Rotation) không downtime!',
      visibleNodes: ['staff', 'gateway', 'policy', 'db'],
      highlight: ['gateway', 'db'],
      packets: [
        { from: 'staff', to: 'gateway', type: 'request', label: 'Header: Authorization: Bearer sk_live_9f8a...' },
        { from: 'gateway', to: 'db', type: 'request', label: 'Tra SHA-256(key) + Kiểm tra Scope & IP Allowlist' },
        { from: 'gateway', to: 'staff', type: 'response', label: '200 OK (Chỉ đúng Scope được cấp!)' },
      ],
      metrics: { 'Lưu DB': 'Hash SHA-256 (không lưu plaintext)', 'Rotation': 'Hỗ trợ 2 key chồng lấn' },
    },
    {
      title: 'Tóm tắt: Phòng thủ nhiều lớp — RBAC nền tảng + Kiểm tra Object + ABAC linh hoạt',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Trong thực tế, hầu hết hệ thống thành công đều kết hợp: **RBAC** cho khung quyền cơ bản (nhanh, dễ quản trị), **Object Ownership Check** ở mọi truy vấn DB (diệt sạch IDOR), bổ sung **ABAC** cho nghiệp vụ phức tạp theo điều kiện, và **Scoped API Key có Rotation** cho tích hợp hệ thống.',
      visibleNodes: ['staff', 'gateway', 'policy', 'db'],
      packets: [
        { from: 'staff', to: 'gateway', type: 'request', label: 'Mọi Request đều qua lớp AuthZ' },
        { from: 'gateway', to: 'db', type: 'response', label: 'Deny by Default (Mặc định CẤM!)' },
      ],
      metrics: { 'Nguyên tắc vàng': 'Deny by Default + Least Privilege' },
    },
  ],
  theory: {
    intro:
      'Xác thực thành công (biết bạn là ai) mới chỉ là nửa chặng đường. Thực tế cho thấy **Broken Access Control (Lỗi phân quyền)** đã đứng vững vị trí **#1 trên bảng xếp hạng OWASP Top 10** suốt nhiều năm liền vì các lập trình viên thường kiểm tra quyền sơ sài hoặc chỉ ẩn nút bấm ở Frontend!',
    beginnerAnalogy: {
      headline: 'RBAC giống "Chức danh trong công ty", ABAC giống "Quy chế duyệt chi theo hạn mức & giờ làm", còn IDOR giống "Bảo vệ thấy có thẻ nhân viên liền cho vào lục bàn làm việc của người khác"!',
      story:
        '- **RBAC (Shopee Seller Center):** Bạn mở một shop lớn có 10 nhân viên. Thay vì viết nội quy riêng cho từng người, bạn chia 3 thẻ chức danh: **Chủ Shop** (mở két tiền + sửa giá + đóng gói), **Nhân viên đóng hàng** (chỉ xem đơn cần gói, không thấy doanh thu), **Kế toán** (xem báo cáo tiền, không xóa sản phẩm).\n- **ABAC (Quy chế thông minh):** Khi công ty mở 5 chi nhánh, quy định thêm: *"Kế toán chỉ được duyệt phiếu chi dưới 50 triệu, thuộc đúng chi nhánh mình quản lý và phải ngồi trong văn phòng (IP công ty)"* — đó là phân quyền dựa trên thuộc tính & ngữ cảnh!\n- **Lỗi IDOR (BOLA):** Tủ đồ ở phòng gym có 100 ngăn. Bảo vệ kiểm tra thấy bạn đúng là hội viên có quyền mở tủ (RBAC đậu!), nhưng lại **quên kiểm tra xem bạn có đang mở đúng số ngăn `#12` của mình hay đang thò tay mở ngăn `#13` của người bên cạnh**!',
      mapping: [
        { realLife: 'Thẻ chức danh: Chủ shop / Nhân viên kho / Kế toán', techConcept: 'RBAC (Role-Based Access Control)', meaning: 'Gán quyền thông qua vai trò — đơn giản, dễ hiểu, bao phủ 80% nhu cầu.' },
        { realLife: 'Quy chế: dưới 50tr + đúng chi nhánh + giờ hành chính', techConcept: 'ABAC (Attribute-Based Access Control)', meaning: 'Đánh giá chính sách động dựa trên thuộc tính chủ thể, tài nguyên và môi trường.' },
        { realLife: 'Có thẻ hội viên nhưng mở trộm ngăn tủ số bên cạnh', techConcept: 'IDOR / BOLA (Broken Object Level AuthZ)', meaning: 'Lỗ hổng đổi ID (`order_id`, `user_id`) để đọc/sửa dữ liệu người khác.' },
        { realLife: 'Chìa khóa tạm cho nhà cung cấp chỉ mở đúng cửa kho sau', techConcept: 'Scoped & Rotatable API Key', meaning: 'Khóa tích hợp máy-với-máy có giới hạn quyền, lưu dạng hash và thay thế định kỳ.' },
      ],
    },
    sections: [
      {
        heading: 'So sánh 3 mô hình phân quyền hiện đại: RBAC vs ABAC vs ReBAC',
        paragraphs: [
          'Chọn đúng mô hình theo độ phức tạp của sản phẩm giúp code sạch và dễ kiểm toán (audit):',
        ],
        table: {
          headers: ['Mô hình', 'Cơ chế cốt lõi', 'Ưu điểm', 'Khi nào nên dùng?'],
          rows: [
            ['**RBAC** (Role-Based)', '`User → Role → Permission`', 'Rất đơn giản, dễ quản lý UI bảng phân quyền, dễ audit', 'Shopee Seller, CMS, Admin Portal, hầu hết ứng dụng SaaS giai đoạn đầu'],
            ['**ABAC** (Attribute-Based)', 'Biểu thức điều kiện trên `(Subject, Resource, Action, Environment)`', 'Siêu linh hoạt, tránh bùng nổ vai trò (Role Explosion)', 'Ngân hàng (hạn mức duyệt tiền), Bệnh viện (chỉ bác sĩ phụ trách ca), Doanh nghiệp đa chi nhánh'],
            ['**ReBAC** (Relationship-Based)', 'Đồ thị quan hệ (`User` là `editor` của `Folder A` chứa `File B`)', 'Giải quyết hoàn hảo phân quyền lồng nhau (Google Drive / Notion)', 'Ứng dụng cộng tác chia sẻ tài liệu (Google Zanzibar, SpiceDB, OpenFGA)'],
          ],
        },
      },
      {
        heading: 'Code mẫu: Lỗi IDOR kinh điển vs Cách viết phòng thủ chuẩn Production',
        paragraphs: [
          'Đặt nguyên tắc **Deny by Default** (Mặc định từ chối mọi thứ trừ khi có quy tắc cho phép rõ ràng) và luôn kiểm tra ở **cả 2 tầng**: Quyền chức năng (RBAC Permission) + Quyền sở hữu đối tượng (Object Ownership):',
        ],
        code: {
          language: 'typescript',
          caption: 'So sánh Endpoint dính lỗ hổng IDOR và Endpoint đã vá triệt để',
          content: `// ❌ NGUY HIỂM: Dính lỗ hổng IDOR / BOLA & chỉ kiểm tra Role chung chung!
app.get('/api/orders/:orderId', requireLogin, async (req, res) => {
  // Bất kỳ user nào đã đăng nhập chỉ cần thử /api/orders/1001, 1002, 1003 là lấy sạch!
  const order = await db.orders.findUnique({ where: { id: req.params.orderId } });
  return res.json(order);
});

// ✅ AN TOÀN: Kiểm tra Permission (RBAC) + Khóa cứng chủ sở hữu từ Token (Chống IDOR)
app.get('/api/orders/:orderId', requireLogin, requirePermission('orders:read'), async (req, res) => {
  // Luôn lấy shopId từ req.auth (Token đã verify), TUYỆT ĐỐI không lấy từ req.query/req.body!
  const order = await db.orders.findFirst({
    where: {
      id: req.params.orderId,
      shopId: req.auth.shopId, // Chốt chặn Object-Level Authorization tại tầng DB!
    },
  });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  return res.json(order);
});`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Mass Assignment & BFLA (Ẩn nút trên Frontend nhưng quên khóa API Backend!)',
        scenario: 'Frontend ẩn nút "Sửa giá" và ô input `role` đối với tài khoản Nhân viên. Nhưng API `PATCH /api/users/me` ở Backend lại nhận thẳng `req.body` ném vào `db.users.update(req.body)`!',
        impact: 'Nhân viên chỉ cần mở `curl` hoặc Postman gửi `PATCH /api/users/me` với payload `{ "name": "An", "role": "admin" }` → tự phong mình làm Giám đốc hệ thống trong 3 giây!',
        mitigation: 'Không bao giờ tin Frontend (Frontend chỉ là UX, KHÔNG phải bảo mật!). Luôn dùng **Allowlist Schema (Zod/DTO)** chỉ cho phép cập nhật đúng các trường được phép (`name`, `avatar`) và kiểm tra phân quyền ở tầng Middleware/Service Backend cho MỌI endpoint.',
      },
      {
        title: 'Lộ API Key lên GitHub công khai & Không thể xoay vòng (Zero-Downtime Rotation)',
        scenario: 'Lập trình viên vô tình commit API Key `sk_live_...` vào repo GitHub công khai. Công ty chỉ hỗ trợ đúng 1 API Key mỗi đối tác nên nếu xóa key ngay sẽ đánh sập toàn bộ hệ thống thanh toán của khách hàng!',
        impact: 'Trong vòng 60 giây sau khi push lên GitHub, bot tự động của hacker quét thấy key và khai thác sạch hạn mức/dữ liệu!',
        mitigation: 'Thiết kế API Key có **Prefix đặc trưng** (ví dụ `vnshop_live_...`) để GitHub Secret Scanning tự phát hiện và cảnh báo ngay; **lưu dạng Hash (`SHA-256`)** trong DB; và luôn hỗ trợ **tối thiểu 2 API Key hoạt động song song** để tạo Key mới → cập nhật App → thu hồi Key cũ mà không downtime 1 giây nào!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách viết điều kiện kiểm tra quyền trong code nghiệp vụ',
        junior: 'Code cứng tên vai trò khắp nơi: `if (user.role === "owner" || user.role === "manager" || user.role === "sub_manager")`. Mỗi lần PM thêm vai trò mới "Trưởng ca" là phải đi sửa hàng trăm file code!',
        senior: 'Code chỉ kiểm tra **Permission (năng lực hành động)**: `if (can(user, "orders:refund"))`. Khi PM thêm vai trò "Trưởng ca", chỉ cần cấu hình gán quyền `orders:refund` cho vai trò đó trong DB mà **không sửa 1 dòng code nào**!',
      },
      {
        topic: 'Quản lý API Key tích hợp cho đối tác B2B',
        junior: 'Sinh 1 chuỗi UUID lưu dạng chữ rõ (plaintext) trong DB, cho toàn quyền đọc/ghi toàn hệ thống và không có hạn sử dụng.',
        senior: 'Gắn Prefix (`sk_live_`/`sk_test_`), chỉ hiển thị 1 lần duy nhất lúc tạo, lưu **Hash + 4 ký tự cuối** trong DB, bắt buộc gắn **Scope tối thiểu**, giới hạn **IP Allowlist + Rate Limit**, có ngày hết hạn và hỗ trợ **Dual-key Rotation**.',
      },
    ],
    myths: [
      {
        myth: 'Chuyển ID đơn hàng từ số tự tăng (`1001, 1002`) sang UUID ngẫu nhiên (`550e8400-e29b-...`) là đã hoàn toàn hết lỗ hổng IDOR!',
        truth:
          'SAI! UUID chỉ chống việc kẻ xấu **đoán mò hàng loạt** (enumeration), chứ KHÔNG phải cơ chế phân quyền! UUID vẫn có thể lộ qua lịch sử trình duyệt, link chia sẻ, log hệ thống hoặc phản hồi API khác — nếu thiếu kiểm tra `order.ownerId === req.auth.userId` ở Backend, lỗ hổng IDOR vẫn tồn tại nguyên vẹn!',
      },
    ],
    references: [
      { label: 'OWASP API Security Top 10 — API1:2023 Broken Object Level Authorization (BOLA/IDOR)', url: 'https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/' },
      { label: 'OWASP Cheat Sheet — Authorization (RBAC & ABAC)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee Seller Center / KiotViet / Haravan',
      tag: 'Multi-tenant RBAC',
      title: 'Phân quyền chặt chẽ giữa Chủ Shop, Nhân viên chat, Nhân viên kho và Kế toán',
      story:
        'Các nền tảng bán hàng tại Việt Nam cho phép một Chủ Shop tạo nhiều tài khoản phụ (Sub-account) gắn vào cùng một gian hàng (`shop_id`). Nhân viên CSKH chỉ có quyền `chat:reply` và `orders:read`; nhân viên kho chỉ có `orders:pack`; kế toán chỉ có `finance:view` nhưng **chỉ duy nhất Chủ Shop** mới có quyền `finance:withdraw` (rút tiền về ngân hàng) đi kèm xác thực OTP. Mọi truy vấn dữ liệu đều bị cô lập chặt theo `shop_id` (Multi-tenant Isolation) để một shop không bao giờ thấy dữ liệu doanh thu của shop khác.',
      takeaway: 'Kết hợp **RBAC theo Permission + Multi-tenant `shop_id` Isolation** vừa bảo vệ chủ shop khỏi thất thoát nội bộ, vừa bảo vệ nền tảng khỏi lỗ hổng IDOR xuyên gian hàng.',
    },
  ],
  lab: {
    summary: 'Thực hành phát hiện lỗ hổng IDOR và tự xây dựng bộ hàm kiểm tra phân quyền kết hợp RBAC + ABAC + băm lưu trữ API Key bằng Node.js.',
    tools: ['Terminal', 'Node.js'],
    steps: [
      {
        title: 'Chạy thử bộ kiểm tra chính sách RBAC + ABAC + chống IDOR',
        instruction: 'Chạy đoạn script Node.js sau để kiểm chứng 3 tình huống: Kế toán duyệt hóa đơn hợp lệ (cho phép), duyệt vượt hạn mức 50 triệu (bị chặn ABAC), và xem trộm hóa đơn chi nhánh khác (bị chặn IDOR):',
        command: 'node -e "const perms={accountant:[\'invoice:read\',\'invoice:approve\']}; function canApprove(u,inv){ if(!perms[u.role]?.includes(\'invoice:approve\')) return \'403: No RBAC perm\'; if(inv.branch!==u.branch) return \'403: Blocked IDOR/Branch\'; if(inv.amount>50_000_000) return \'403: Over ABAC limit 50M\'; return \'200: ALLOWED\'; } const an={role:\'accountant\',branch:\'HN\'}; console.log(\'Case 1 (30M HN):\', canApprove(an,{branch:\'HN\',amount:30_000_000})); console.log(\'Case 2 (80M HN):\', canApprove(an,{branch:\'HN\',amount:80_000_000})); console.log(\'Case 3 (10M HCM):\', canApprove(an,{branch:\'HCM\',amount:10_000_000}));"',
        expectedOutput: 'Case 1 (30M HN): 200: ALLOWED | Case 2 (80M HN): 403: Over ABAC limit 50M | Case 3 (10M HCM): 403: Blocked IDOR/Branch',
      },
      {
        title: 'Sinh API Key có Prefix & Lưu Hash SHA-256 chuẩn Production',
        instruction: 'Tạo một API Key ngẫu nhiên 256-bit có tiền tố `sk_live_` và chỉ lưu bản băm SHA-256 + 4 ký tự cuối vào Database:',
        command: 'node -e "const c=require(\'crypto\'); const raw=\'sk_live_\'+c.randomBytes(32).toString(\'base64url\'); const hash=c.createHash(\'sha256\').update(raw).digest(\'hex\'); console.log({showOnceToUser: raw, saveToDb_hash: hash, saveToDb_hint: raw.slice(0,12)+\'...\'+raw.slice(-4)})"',
        expectedOutput: '{ showOnceToUser: "sk_live_...", saveToDb_hash: "...", saveToDb_hint: "sk_live_...a9f2" }',
        tip: 'Vì API Key đã đủ 256 bit ngẫu nhiên tuyệt đối (không phải mật khẩu ngắn do người đặt), băm bằng `SHA-256` vừa cực nhanh (< 0.01 ms cho mỗi API call) vừa bất khả thi để vét cạn!',
      },
    ],
    reflectionQuestions: [
      'Tại sao đối với mật khẩu người dùng ta BẮT BUỘC dùng hàm băm chậm `Argon2id`, còn đối với API Key ngẫu nhiên 256-bit ta lại có thể dùng `SHA-256` nhanh?',
      'Khi phát hiện người dùng thử truy cập `GET /api/orders/999` thuộc về người khác, khi nào nên trả `403 Forbidden` và khi nào nên trả `404 Not Found`?',
    ],
  },
  quiz: [
    {
      id: 'm6-05-q1',
      kind: 'single',
      prompt: 'Lỗ hổng **IDOR / BOLA** (đứng #1 OWASP API Security Top 10) xảy ra trong tình huống nào sau đây?',
      options: [
        'Mật khẩu của người dùng quá ngắn',
        'Người dùng đã đăng nhập thay đổi mã ID trên URL (ví dụ `/orders/1001` → `/orders/1002`) và xem/sửa được dữ liệu của người khác do Server quên kiểm tra quyền sở hữu đối tượng',
        'Trang web không bật nén Gzip',
        'Cookie thiếu thuộc tính `Path=/`',
      ],
      correctIndex: 1,
      explanation: 'IDOR/BOLA xảy ra khi Backend chỉ kiểm tra đã đăng nhập/có vai trò chung nhưng quên đối chiếu xem đối tượng mục tiêu có thực sự thuộc quyền sở hữu của người gọi hay không.',
    },
    {
      id: 'm6-05-q2',
      kind: 'single',
      prompt: 'Trong thiết kế hệ thống **RBAC** chuẩn, câu lệnh kiểm tra trong mã nguồn ứng dụng nên kiểm tra điều gì để dễ mở rộng khi thêm vai trò mới?',
      options: [
        'Kiểm tra thẳng tên vai trò: `if (user.role === "admin" || user.role === "super_staff")`',
        'Kiểm tra **quyền hạn cụ thể (Permission)**: `if (hasPermission(user, "orders:refund"))` rồi ánh xạ `Role ↔ Permission` trong cấu hình/Database',
        'Kiểm tra địa chỉ email của người dùng',
        'Chỉ cần ẩn nút bấm trên giao diện React là đủ',
      ],
      correctIndex: 1,
      explanation: 'Kiểm tra theo Permission tách biệt logic nghiệp vụ khỏi tên vai trò, giúp tạo/chỉnh sửa vai trò linh hoạt mà không cần sửa code và deploy lại.',
    },
    {
      id: 'm6-05-q3',
      kind: 'incident',
      context: 'Một hệ thống kế toán doanh nghiệp ban đầu dùng RBAC với 3 vai trò. Nay công ty mở rộng ra 20 chi nhánh với yêu cầu: "Kế toán chỉ được duyệt phiếu chi ≤ 50 triệu, thuộc đúng chi nhánh của mình, trong giờ hành chính và không được tự duyệt phiếu do chính mình tạo". Team cố tạo thêm Role riêng cho từng chi nhánh và hạn mức dẫn đến có hơn 120 Role hỗn loạn!',
      prompt: 'Hiện tượng này gọi là gì và mô hình phân quyền nào giải quyết gọn gàng bài toán trên?',
      options: [
        'Hiện tượng SQL Injection → đổi sang NoSQL',
        'Hiện tượng **Role Explosion (Bùng nổ vai trò)** → nâng cấp sang **ABAC (Attribute-Based Access Control)** đánh giá điều kiện động theo thuộc tính chủ thể, tài nguyên và thời gian',
        'Hiện tượng CORS Preflight → tắt kiểm tra Origin',
        'Cứ tạo đủ 500 Role là được',
      ],
      correctIndex: 1,
      explanation: 'Khi quyền phụ thuộc nhiều yếu tố động (số tiền, chi nhánh, người tạo, thời gian), ABAC giải quyết bằng vài quy tắc logic sạch sẽ thay vì đẻ hàng trăm Role.',
    },
    {
      id: 'm6-05-q4',
      kind: 'single',
      prompt: 'Thực hành nào sau đây là ĐÚNG NHẤT khi cấp phát và lưu trữ **API Key** cho đối tác tích hợp B2B?',
      options: [
        'Lưu API Key dạng chữ rõ trong Database để khách quên thì Admin mở ra đọc lại giúp',
        'Cấp 1 key duy nhất toàn quyền Admin cho mọi đối tác dùng chung',
        'Tạo key ngẫu nhiên ≥ 256 bit có prefix (`sk_live_`), chỉ hiển thị 1 lần lúc tạo, lưu **bản băm (Hash)** trong DB, gắn **Scope tối thiểu** và hỗ trợ **2 key song song** để Rotation không gián đoạn',
        'Đính kèm API Key trực tiếp vào URL query string `?api_key=...` cho mọi trình duyệt',
      ],
      correctIndex: 2,
      explanation: 'Lưu Hash chống lộ DB, gắn Scope theo nguyên tắc Least Privilege, Prefix giúp quét rò rỉ tự động, và hỗ trợ 2 key song song giúp xoay khóa không downtime.',
    },
    {
      id: 'm6-05-q5',
      kind: 'single',
      prompt: 'Tại sao việc chỉ đổi ID đơn hàng từ số nguyên tăng dần (`101, 102`) sang `UUID` ngẫu nhiên vẫn KHÔNG được coi là đã vá xong lỗ hổng IDOR?',
      options: [
        'Vì UUID dài hơn nên tốn băng thông',
        'Vì UUID chỉ là biện pháp làm khó đoán mò (Security through Obscurity); nếu UUID bị lộ qua log/link chia sẻ mà Backend không kiểm tra quyền sở hữu thì kẻ tấn công vẫn truy cập trái phép được',
        'Vì Database không đánh index được UUID',
        'Vì trình duyệt tự đổi UUID về số nguyên',
      ],
      correctIndex: 1,
      explanation: 'UUID nên dùng kết hợp để tránh lộ quy mô kinh doanh (số lượng đơn hàng), nhưng tuyến phòng thủ bắt buộc vẫn phải là kiểm tra quyền sở hữu ở Backend.',
    },
  ],
  interview: [
    {
      question: 'Tại sao với mật khẩu người dùng ta cấm dùng `SHA-256` thô (phải dùng `Argon2id`), nhưng với **API Key** lưu trong Database thì các nền tảng lớn như Stripe, GitHub lại dùng `SHA-256` (hoặc HMAC-SHA256) thay vì `Argon2id`?',
      answer:
        'Có 2 lý do cốt lõi: (1) **Độ ngẫu nhiên (Entropy):** Mật khẩu do con người đặt thường yếu và dễ đoán (chỉ ~30–50 bit entropy) nên phải băm chậm `Argon2id` để chống vét cạn; ngược lại API Key do máy sinh ngẫu nhiên hoàn toàn **256 bit** (`2²⁵⁶` tổ hợp — nhiều hơn số nguyên tử trong vũ trụ!) nên bất khả thi để brute-force kể cả bằng SHA-256! (2) **Hiệu năng:** Mật khẩu chỉ kiểm tra 1 lần lúc đăng nhập, còn API Key phải xác minh trên **HÀNG NGHÌN request mỗi giây** — nếu băm Argon2id mất 200 ms trên mọi request API thì hệ thống sẽ sập ngay tức khắc!',
    },
  ],
  deliverable: {
    title: 'Thiết kế hệ thống phân quyền RBAC + ABAC & API Key cho Nền tảng Quản lý Chuỗi Cửa hàng',
    brief: `Một nền tảng SaaS quản lý chuỗi cửa hàng (nhiều Công ty / Multi-tenant, mỗi Công ty có nhiều Chi nhánh) cần phân quyền cho: Chủ doanh nghiệp, Quản lý chi nhánh, Thu ngân, Kế toán, và Đối tác giao hàng (tích hợp qua API Key). Hãy thiết kế:
1) Sơ đồ các bảng RBAC cơ bản (\`roles\`, \`permissions\`, \`role_permissions\`, \`user_roles\`) và danh sách 6 Permission mẫu theo quy ước \`resource:action\`
2) 2 quy tắc ABAC cụ thể (ví dụ giới hạn chi nhánh & hoàn tiền) để chặn lỗ hổng IDOR xuyên chi nhánh/công ty
3) Thiết kế bảng \`api_keys\` hỗ trợ Scope và Zero-downtime Rotation.`,
    rubric: [
      '35% Thiết kế đúng 4 bảng RBAC chuẩn hóa + đặt tên Permission nhất quán (`orders:read`, `orders:refund`, `reports:view`...), gắn chặt `tenant_id`',
      '35% Đề xuất đủ chốt chặn chống IDOR (lấy `tenant_id`/`branch_ids` từ Token/Session gắn vào mọi câu truy vấn DB) + quy tắc ABAC (hạn mức hoàn tiền / không tự duyệt phiếu mình tạo)',
      '30% Bảng `api_keys` lưu `key_hash` (SHA-256), `key_prefix`, `scopes`, `expires_at`, `revoked_at` và mô tả đúng quy trình Rotation 2 key chồng lấn',
    ],
    sampleSolution: `- **1) Bảng RBAC Multi-tenant:** \`roles(id, tenant_id, name)\`, \`permissions(id, code)\` gồm: \`orders:create\`, \`orders:read\`, \`orders:refund\`, \`inventory:edit\`, \`reports:view\`, \`apikeys:manage\`; \`role_permissions(role_id, permission_id)\`; \`user_roles(user_id, role_id, tenant_id)\`.\n- **2) Chống IDOR & Quy tắc ABAC:** Mọi truy vấn DB bắt buộc đi qua lớp Repository ép điều kiện \`WHERE tenant_id = req.auth.tenantId\` (chống IDOR xuyên công ty). Bổ sung 2 quy tắc ABAC: (a) *Quản lý chi nhánh* chỉ đọc/sửa đơn thỏa \`order.branch_id IN req.auth.allowedBranchIds\`; (b) *Hoàn tiền* yêu cầu \`hasPermission("orders:refund") AND (order.amount <= 2_000_000 OR req.auth.isOwner) AND order.created_by !== req.auth.userId\`.\n- **3) Bảng \`api_keys\` & Rotation:** \`api_keys(id, tenant_id, name, key_prefix, key_hash UNIQUE, scopes_json, ip_allowlist, expires_at, revoked_at)\`. Đối tác giao hàng chỉ được cấp scope \`["orders:read", "shipping:update"]\`. Khi cần đổi key: tạo Key #2 song song → đối tác cập nhật cấu hình sang Key #2 → theo dõi cột \`last_used_at\` của Key #1 về 0 → set \`revoked_at\` xóa Key #1 không downtime!`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Một ứng dụng SaaS lớn quyết định dùng tính năng **Row-Level Security (RLS)** của PostgreSQL thay vì chỉ dựa vào lập trình viên nhớ viết `WHERE tenant_id = ?` ở từng câu truy vấn. Lợi ích bảo mật của RLS là gì?',
      expectedPoints: 'Chỉ cần 1 lập trình viên mới vô tình quên viết `AND tenant_id = ?` ở 1 trong 200 API là xảy ra thảm họa IDOR lộ dữ liệu chéo giữa các khách hàng doanh nghiệp! **PostgreSQL RLS** ép chính sách cô lập `tenant_id = current_setting("app.current_tenant_id")` ở **ngay tầng Database Engine**: kể cả khi code ứng dụng quên lọc `WHERE`, Database vẫn tự động chặn không bao giờ trả dữ liệu của công ty khác ra ngoài (Defense in Depth)!',
    },
    {
      role: 'Tech Lead',
      question: 'Trong thiết kế phản hồi chống IDOR khi User A cố truy cập `GET /api/invoices/999` (thuộc về User B), bạn trả về `403 Forbidden` hay `404 Not Found`? Giải thích sự đánh đổi.',
      expectedPoints: 'Nếu trả **`403 Forbidden`**, kẻ tấn công biết chắc chắn rằng *hóa đơn `#999` CÓ TỒN TẠI* trong hệ thống (rò rỉ thông tin tồn tại — Existence Oracle). Trả **`404 Not Found`** giấu hoàn toàn sự tồn tại của tài nguyên nhạy cảm (giống cách GitHub trả `404` khi bạn truy cập URL một Private Repo không thuộc về bạn!). Tuy nhiên trong hệ thống nội bộ doanh nghiệp nơi danh sách đối tượng công khai, trả `403` lại giúp nhân viên hiểu rõ họ thiếu quyền để xin cấp thay vì tưởng bị xóa nhầm.',
    },
  ],
};
