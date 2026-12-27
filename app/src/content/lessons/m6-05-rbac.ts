import type { Lesson } from '../../types';

export const m6_05_rbac: Lesson = {
  slug: 'm6-05-rbac',
  module: 6,
  order: 5,
  code: '6.5',
  title: 'Phân quyền: RBAC, ABAC & API Key',
  subtitle: 'Làm chủ các mô hình phân quyền thực chiến: RBAC (Shopee Seller: Chủ shop, Nhân viên, Kế toán), ABAC theo ngữ cảnh, ReBAC (Google Drive), quản trị API Key an toàn (Scoping & Rotation) và phòng chống lỗ hổng số 1 OWASP API — IDOR / BOLA.',
  minutes: 22,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Thiết kế hệ thống phân quyền chặt chẽ cho ứng dụng Multi-tenant SaaS & B2B API — chọn đúng giữa RBAC, ABAC và ReBAC, bịt triệt để lỗ hổng số 1 OWASP (IDOR / BOLA & Mass Assignment), và vận hành API Key không gián đoạn (Zero-Downtime Rotation).',
    applications: [
      {
        situation: 'Xây dựng hệ thống bán hàng nhiều gian hàng / nhiều chi nhánh (như Shopee Seller Center, KiotViet, Haravan)',
        howYouUseIt: 'Thiết kế 4 bảng RBAC chuẩn hóa gắn `tenant_id`, viết code kiểm tra theo Permission (`orders:refund`) thay vì tên Role, và khóa chặt `WHERE tenant_id = req.auth.tenantId` trên mọi truy vấn DB để diệt sạch IDOR.',
      },
      {
        situation: 'Review code Pull Request (PR) hoặc Pentest các API nhạy cảm (`GET /orders/:id`, `PATCH /users/me`, `GET /invoices/export`)',
        howYouUseIt: 'Phát hiện ngay lỗi chỉ ẩn nút trên Frontend mà quên kiểm tra ở Backend (BFLA), lỗi nhận thẳng `req.body` gây leo thang đặc quyền (Mass Assignment), hoặc lỗi tin `shop_id` do Client tự gửi lên thay vì lấy từ Token.',
      },
      {
        situation: 'Cấp phát API Key tích hợp cho đối tác vận chuyển / thanh toán (GHN, GHTK, VNPay, Stripe)',
        howYouUseIt: 'Áp dụng chuẩn Production: gắn Prefix dễ quét rò rỉ (`sk_live_...`), chỉ hiện 1 lần và lưu băm SHA-256 trong DB, giới hạn Scope tối thiểu + IP Allowlist và hỗ trợ 2 Key chạy song song để xoay khóa không downtime.',
      },
    ],
    usedBy: ['Backend Developer', 'Security Engineer', 'Tech Lead / Solution Architect', 'QA / Pentester'],
  },
  outcomes: [
    'Thiết kế mô hình RBAC chuẩn hóa (`User → Role → Permission`) và biết cách tách biệt logic kiểm tra Permission khỏi tên Role để mở rộng không cần sửa code',
    'Nhận diện hiện tượng "Bùng nổ vai trò" (Role Explosion) và biết khi nào cần nâng cấp sang ABAC (theo thuộc tính ngữ cảnh) hoặc ReBAC (theo đồ thị quan hệ kiểu Google Drive)',
    'Phát hiện và vá triệt để lỗ hổng số 1 OWASP API Top 10: IDOR / BOLA, cùng Mass Assignment & BFLA ở cả tầng ứng dụng lẫn tầng Database (PostgreSQL RLS)',
    'Xây dựng quy chuẩn quản trị API Key B2B an toàn: Prefix nhận diện, lưu dạng băm SHA-256, giới hạn Scope tối thiểu và xoay vòng (Zero-Downtime Rotation)',
  ],
  nodes: [
    { id: 'staff', kind: 'browser', label: 'Nhân viên Shop #10', sublabel: 'role: warehouse / accountant', x: 125, y: 210 },
    { id: 'partner', kind: 'server', label: 'Đối tác B2B', sublabel: 'Header: Bearer sk_live_...', x: 125, y: 365 },
    { id: 'gateway', kind: 'lb', label: 'Policy Enforcement', sublabel: 'AuthN + AuthZ Middleware', x: 400, y: 210 },
    { id: 'attacker', kind: 'attacker', label: 'Kẻ thử IDOR / BFLA', sublabel: 'Đổi URL /orders/1002', x: 400, y: 365 },
    { id: 'policy', kind: 'cache', label: 'RBAC / ABAC Engine', sublabel: 'Permission + Owner + Env', x: 650, y: 110 },
    { id: 'db', kind: 'db', label: 'Orders & Keys DB', sublabel: 'WHERE id=? AND shop_id=?', x: 865, y: 225 },
  ],
  edges: [
    { from: 'staff', to: 'gateway', label: 'Request + Token' },
    { from: 'partner', to: 'gateway', label: 'Scoped API Key' },
    { from: 'attacker', to: 'gateway', label: 'Sửa ID / Payload', dashed: true },
    { from: 'gateway', to: 'policy', label: 'Đánh giá chính sách' },
    { from: 'gateway', to: 'db', label: 'Truy vấn cô lập Tenant' },
  ],
  steps: [
    {
      title: 'Cạm bẫy #1: Đã đăng nhập (AuthN) ≠ Có quyền làm mọi thứ (AuthZ)!',
      shortTitle: 'Ẩn nút chưa đủ',
      phase: 'problem',
      body: 'Nhiều lập trình viên mới chỉ ẩn nút "Rút tiền" hoặc "Xóa sản phẩm" trên giao diện React đối với Nhân viên, nhưng lại quên kiểm tra quyền ở API Backend. Kẻ xấu chỉ cần mở DevTools hoặc dùng `curl.exe` gọi thẳng `POST /api/finance/withdraw` là rút tiền thành công — gọi là lỗi **BFLA (Broken Function Level Authorization)**!',
      callouts: [
        {
          kind: 'myth',
          title: 'Frontend chỉ là trải nghiệm (UX), KHÔNG phải bảo mật!',
          text: 'Mọi quy tắc phân quyền BẮT BUỘC phải thực thi ở **Backend / API Gateway** theo nguyên tắc **Deny by Default** (mặc định CẤM mọi thứ trừ khi được cấp phép tường minh).',
        },
      ],
      visibleNodes: ['attacker', 'gateway', 'db'],
      highlight: ['attacker', 'gateway'],
      packets: [
        { from: 'attacker', to: 'gateway', type: 'error', label: 'Bỏ qua UI → gọi thẳng POST /finance/withdraw' },
        { from: 'gateway', to: 'db', type: 'error', label: 'Quên kiểm tra quyền ở Backend → 200 OK!' },
      ],
      metrics: { 'Xếp hạng OWASP Web': '#1 Broken Access Control', 'Nguyên tắc vàng': 'Deny by Default' },
    },
    {
      title: 'Mô hình 1: RBAC — Phân quyền theo Vai trò (như Shopee Seller Center)',
      shortTitle: 'Mô hình RBAC',
      phase: 'setup',
      body: 'Thay vì gán lẻ tẻ 50 quyền cho từng nhân viên (rất dễ nhầm khi tuyển/sa thải), **RBAC (Role-Based Access Control)** nhóm các quyền (`orders:read`, `orders:pack`, `finance:withdraw`) vào từng **Vai trò (Role)**: *Chủ Shop* (toàn quyền), *Nhân viên kho* (chỉ đóng gói), *Kế toán* (xem báo cáo, không sửa sản phẩm).',
      visibleNodes: ['staff', 'gateway', 'policy'],
      highlight: ['policy'],
      packets: [
        { from: 'staff', to: 'gateway', type: 'request', label: 'POST /finance/withdraw (role: warehouse)' },
        { from: 'gateway', to: 'policy', type: 'request', label: 'Role warehouse có quyền finance:withdraw?' },
        { from: 'policy', to: 'gateway', type: 'error', label: 'KHÔNG! → 403 Forbidden' },
      ],
      metrics: { 'Cấu trúc RBAC': 'User → Role → Permission', 'Phù hợp': '~80% ứng dụng SaaS/CMS' },
    },
    {
      title: 'Kỹ thuật viết code RBAC chuẩn: Kiểm tra Permission, KHÔNG hardcode tên Role!',
      shortTitle: 'Check quyền',
      phase: 'setup',
      body: 'Đừng bao giờ viết `if (user.role === "owner" || user.role === "manager")` rải rác khắp 100 file code! Thay vào đó, code nghiệp vụ chỉ hỏi **Permission (năng lực hành động)**: `if (can(user, "orders:refund"))`. Khi sếp thêm vai trò mới "Trưởng ca", bạn chỉ cần cấu hình gán quyền trong DB mà **không sửa 1 dòng code nào**!',
      callouts: [
        {
          kind: 'key',
          title: 'Quy ước đặt tên Permission: resource:action',
          text: 'Dùng chuẩn thống nhất như `orders:read`, `orders:pack`, `orders:refund`, `finance:withdraw` giúp bảng phân quyền siêu rõ ràng và dễ kiểm toán (Audit).',
        },
      ],
      visibleNodes: ['staff', 'gateway', 'policy'],
      highlight: ['gateway', 'policy'],
      packets: [
        { from: 'staff', to: 'gateway', type: 'request', label: 'POST /orders/1001/refund' },
        { from: 'gateway', to: 'policy', type: 'event', label: 'Kiểm tra can(user, "orders:refund") → Độc lập tên Role!' },
      ],
      metrics: { 'Thêm Role mới': '0 dòng code cần sửa', 'Quản trị': 'Cấu hình động trong DB' },
    },
    {
      title: 'Lỗ hổng số 1 OWASP API: IDOR / BOLA (Đổi ID trên URL xem trộm shop khác!)',
      shortTitle: 'Lỗ hổng IDOR',
      phase: 'problem',
      body: 'Nhân viên kho của Shop #10 **CÓ quyền `orders:read`** (qua cửa RBAC trót lọt!). Nhưng kẻ xấu chỉ việc đổi URL từ `GET /api/orders/1001` thành **`GET /api/orders/1002`** (đơn hàng của đối thủ Shop #25). Nếu Backend chỉ truy vấn `SELECT * FROM orders WHERE id = 1002` mà quên kiểm tra chủ sở hữu → **LỘ SẠCH DỮ LIỆU ĐỐI THỦ!**',
      callouts: [
        {
          kind: 'myth',
          title: 'Đổi ID sang UUID vẫn KHÔNG vá được IDOR!',
          text: 'UUID chỉ làm khó việc đoán số thứ tự (`1001, 1002`), chứ KHÔNG phải cơ chế phân quyền! Nếu UUID bị lộ qua log hay link chia sẻ, lỗ hổng IDOR vẫn bị khai thác nguyên vẹn.',
        },
      ],
      visibleNodes: ['attacker', 'gateway', 'db'],
      highlight: ['attacker', 'db'],
      packets: [
        { from: 'attacker', to: 'gateway', type: 'error', label: 'GET /api/orders/1002 (Thuộc Shop #25!)' },
        { from: 'gateway', to: 'db', type: 'error', label: 'SELECT * FROM orders WHERE id=1002 (Thiếu shop_id!)' },
        { from: 'db', to: 'attacker', type: 'error', label: '200 OK — Lộ đơn hàng đối thủ!' },
      ],
      metrics: { 'OWASP API Top 10': '#1 BOLA / IDOR', 'Nguyên nhân': 'Thiếu kiểm tra chủ sở hữu' },
    },
    {
      title: 'Vá triệt để IDOR: Khóa cứng Object Ownership từ Token đáng tin cậy!',
      shortTitle: 'Vá IDOR chuẩn',
      phase: 'solution',
      body: 'Lấy `shop_id` từ **Token / Session đã xác thực trên Server** (TUYỆT ĐỐI không tin `shop_id` trong `req.body` hay `req.query` do Client gửi!), rồi ép thẳng vào điều kiện truy vấn DB: `WHERE id = 1002 AND shop_id = 10` (kết hợp **PostgreSQL Row-Level Security**). DB trả 0 dòng → trả `404` ngay lập tức!',
      visibleNodes: ['attacker', 'gateway', 'policy', 'db'],
      highlight: ['gateway', 'db'],
      packets: [
        { from: 'attacker', to: 'gateway', type: 'request', label: 'GET /api/orders/1002 (Token thật: shop #10)' },
        { from: 'gateway', to: 'db', type: 'request', label: 'WHERE id=1002 AND shop_id=10 → 0 rows' },
        { from: 'gateway', to: 'attacker', type: 'response', label: '404 Not Found (Chặn đứng IDOR!)' },
      ],
      metrics: { 'Nguồn tin cậy': 'Chỉ lấy từ Session/JWT', 'Chốt chặn tầng 2': 'PostgreSQL RLS' },
    },
    {
      title: 'Giới hạn của RBAC: Hiện tượng "Bùng nổ vai trò" (Role Explosion)',
      shortTitle: 'Bùng nổ Role',
      phase: 'problem',
      body: 'Công ty mở rộng ra 20 chi nhánh với quy chế: *"Kế toán chỉ duyệt phiếu chi ≤ 50 triệu, thuộc đúng chi nhánh của mình, trong giờ hành chính và không tự duyệt phiếu mình tạo"*. Nếu cố nhét tất cả vào RBAC (như `ketoan_hn_50tr`, `ketoan_hcm_100tr`...), hệ thống lập tức phình to thành **hàng trăm Role hỗn loạn không thể kiểm soát!**',
      visibleNodes: ['staff', 'gateway', 'policy'],
      highlight: ['policy'],
      packets: [
        { from: 'gateway', to: 'policy', type: 'error', label: '20 chi nhánh × 3 hạn mức × 4 ca = 240 Roles!' },
      ],
      metrics: { 'Vấn đề': 'Role Explosion', 'Nguyên nhân': 'RBAC không hiểu ngữ cảnh động' },
    },
    {
      title: 'Mô hình 2: ABAC — Đánh giá chính sách động theo 4 nhóm thuộc tính!',
      shortTitle: 'Mô hình ABAC',
      phase: 'solution',
      body: '**ABAC (Attribute-Based Access Control)** giải quyết gọn gàng bài toán trên bằng 1 quy tắc logic đánh giá đồng thời 4 nhóm thuộc tính: **Subject** (vai trò, chi nhánh user), **Resource** (số tiền, người tạo hóa đơn), **Action** (duyệt chi), và **Environment** (giờ hành chính, IP văn phòng).',
      callouts: [
        {
          kind: 'changed',
          title: 'RBAC + ABAC kết hợp — Cặp bài trùng thực chiến',
          text: 'Hầu hết hệ thống doanh nghiệp giữ **RBAC** làm lớp lọc thô nhanh gọn, sau đó chạy thêm quy tắc **ABAC** cho các nghiệp vụ nhạy cảm phụ thuộc hạn mức, chi nhánh và thời gian.',
        },
      ],
      visibleNodes: ['staff', 'gateway', 'policy', 'db'],
      highlight: ['policy'],
      packets: [
        { from: 'staff', to: 'gateway', type: 'request', label: 'Duyệt chi 35tr (CN Hà Nội, 10:00 AM)' },
        { from: 'gateway', to: 'policy', type: 'event', label: 'amount ≤ 50tr && branch khớp && 8h..17h → ALLOW!' },
        { from: 'gateway', to: 'db', type: 'response', label: '200 OK (Đạt đủ 4 nhóm thuộc tính)' },
      ],
      metrics: { 'ABAC xét': 'Subject + Resource + Action + Env', 'Số lượng Role': 'Chỉ cần 1 Role Kế toán!' },
    },
    {
      title: 'Mô hình 3: ReBAC — Phân quyền theo đồ thị quan hệ (như Google Drive / Notion)',
      shortTitle: 'Mô hình ReBAC',
      phase: 'solution',
      body: 'Khi An chia sẻ *Thư mục Dự án* cho Bình với quyền `editor`, Bình tự động có quyền sửa mọi *Tệp con* bên trong thư mục đó! **ReBAC (Relationship-Based Access Control)** (tiêu biểu là **Google Zanzibar**, OpenFGA, SpiceDB) lưu quyền dưới dạng **đồ thị quan hệ** `(User → Quan hệ → Tài nguyên)` để suy diễn phân quyền lồng nhau cực chuẩn.',
      visibleNodes: ['staff', 'gateway', 'policy', 'db'],
      highlight: ['policy', 'db'],
      packets: [
        { from: 'staff', to: 'gateway', type: 'request', label: 'Sửa File_B (nằm trong Folder_A)' },
        { from: 'gateway', to: 'policy', type: 'event', label: 'Đồ thị: An → editor → Folder_A → parent → File_B → ALLOW!' },
      ],
      metrics: { 'Ứng dụng điển hình': 'Google Drive, Notion, GitHub', 'Kiến trúc chuẩn': 'Google Zanzibar / OpenFGA' },
    },
    {
      title: 'Quản trị API Key an toàn cho đối tác B2B: Prefix + Hash + Scope + Rotation',
      shortTitle: 'API Key B2B',
      phase: 'solution',
      body: 'Khi cấp **API Key** cho đối tác (giao vận GHN, thanh toán VNPay/Stripe), cấm cấp 1 key toàn quyền lưu plaintext! Chuẩn Production: (1) Gắn **Prefix** dễ quét rò rỉ (`sk_live_...`), (2) Chỉ hiện 1 lần và **lưu băm SHA-256** trong DB, (3) Giới hạn **Scope tối thiểu** (`orders:read`) + IP Allowlist, (4) Hỗ trợ **2 key song song** để xoay khóa không downtime!',
      callouts: [
        {
          kind: 'good',
          title: 'Zero-Downtime Key Rotation bằng 2 khóa chồng lấn',
          text: 'Tạo Key #2 song song → đối tác cập nhật cấu hình sang Key #2 → theo dõi lượng gọi của Key #1 về 0 → thu hồi Key #1 mà không gián đoạn 1 giây nào!',
        },
      ],
      visibleNodes: ['partner', 'gateway', 'policy', 'db'],
      highlight: ['partner', 'gateway', 'db'],
      packets: [
        { from: 'partner', to: 'gateway', type: 'request', label: 'Authorization: Bearer sk_live_9f8a...' },
        { from: 'gateway', to: 'db', type: 'request', label: 'Tra SHA-256(key) + Kiểm tra Scope & IP Allowlist' },
        { from: 'gateway', to: 'partner', type: 'response', label: '200 OK (Chỉ đúng Scope được cấp!)' },
      ],
      metrics: { 'Lưu DB': 'SHA-256 Hash (0 plaintext)', 'Xoay khóa': 'Dual-key 0s Downtime' },
    },
    {
      title: 'Tổng kết: Phòng thủ nhiều lớp cho hệ thống phân quyền Production',
      shortTitle: 'Phòng thủ sâu',
      phase: 'recap',
      body: 'Hệ thống vững chắc luôn kết hợp: **Deny by Default** (mặc định cấm) + **Least Privilege** (quyền tối thiểu) + **RBAC theo Permission** + **Object Ownership Check & RLS** (diệt IDOR) + **ABAC/ReBAC** cho quy tắc phức tạp + **Scoped & Rotatable API Key** cho đối tác B2B.',
      visibleNodes: ['staff', 'partner', 'gateway', 'policy', 'db'],
      highlight: ['gateway', 'policy', 'db'],
      packets: [
        { from: 'staff', to: 'gateway', type: 'request', label: 'Mọi User Request qua Policy Engine' },
        { from: 'partner', to: 'gateway', type: 'request', label: 'Mọi B2B API Key kiểm Scope + Hash' },
        { from: 'gateway', to: 'db', type: 'response', label: 'Truy vấn cô lập 100% theo Tenant!' },
      ],
      metrics: { 'Nguyên tắc vàng': 'Deny by Default + Least Privilege' },
    },
  ],
  theory: {
    intro:
      'Xác thực thành công (**Authentication — biết bạn là ai**) mới chỉ là cánh cửa đầu tiên. Suốt nhiều năm liên tiếp, **Broken Access Control (Lỗi phân quyền)** luôn giữ vị trí **#1 trên bảng xếp hạng OWASP Top 10** cả Web lẫn API, bởi chỉ một câu truy vấn quên lọc chủ sở hữu hay một API quên middleware kiểm tra quyền cũng đủ làm rò rỉ dữ liệu hàng triệu khách hàng.',
    beginnerAnalogy: {
      headline: 'RBAC giống "Thẻ chức danh trong công ty", ABAC giống "Quy chế duyệt chi theo hạn mức & giờ làm", ReBAC giống "Sơ đồ chia sẻ chìa khóa phòng ban", còn IDOR giống "Bảo vệ thấy có thẻ hội viên liền cho mở trộm ngăn tủ người khác"!',
      story:
        '- **RBAC (Shopee Seller Center):** Bạn mở một shop lớn có 10 nhân viên. Thay vì viết nội quy riêng lẻ cho từng người, bạn phát 3 loại thẻ chức danh: **Chủ Shop** (mở két tiền + sửa giá + đóng gói), **Nhân viên đóng hàng** (chỉ xem đơn cần gói, không thấy doanh thu), **Kế toán** (xem báo cáo tiền, không xóa sản phẩm).\n- **ABAC (Quy chế thông minh):** Khi công ty mở 20 chi nhánh, sếp thêm quy chế: *"Kế toán chỉ được duyệt phiếu chi dưới 50 triệu, thuộc đúng chi nhánh mình phụ trách, trong giờ hành chính và không được tự duyệt phiếu do mình lập"* — quyền phụ thuộc trực tiếp vào ngữ cảnh thực tế!\n- **ReBAC (Google Drive):** Nếu bạn đưa cho đồng nghiệp chìa khóa vào **Tủ hồ sơ Dự án A**, họ tự động được đọc mọi tệp giấy tờ đặt trong tủ đó mà bạn không cần phát chìa khóa riêng cho từng tờ giấy!\n- **Lỗi IDOR (BOLA):** Phòng gym có 100 ngăn tủ đồ. Bảo vệ kiểm tra thấy bạn đúng là hội viên đang tập (RBAC đậu!), nhưng lại **quên đối chiếu xem bạn có đang mở đúng ngăn `#12` của mình hay đang thò tay mở ngăn `#13` của người bên cạnh**!',
      mapping: [
        { realLife: 'Thẻ chức danh: Chủ shop / Nhân viên kho / Kế toán', techConcept: 'RBAC (Role-Based Access Control)', meaning: 'Gán quyền thông qua vai trò — đơn giản, dễ hiểu, bao phủ ~80% nhu cầu.' },
        { realLife: 'Quy chế: ≤ 50tr + đúng chi nhánh + giờ hành chính', techConcept: 'ABAC (Attribute-Based Access Control)', meaning: 'Đánh giá chính sách động dựa trên thuộc tính Subject, Resource, Action và Environment.' },
        { realLife: 'Mở được tủ Dự án A thì đọc được mọi tệp bên trong tủ', techConcept: 'ReBAC (Relationship-Based Access Control)', meaning: 'Phân quyền theo đồ thị quan hệ lồng nhau (Google Zanzibar, OpenFGA, SpiceDB).' },
        { realLife: 'Có thẻ hội viên nhưng mở trộm ngăn tủ số bên cạnh', techConcept: 'IDOR / BOLA (Broken Object Level AuthZ)', meaning: 'Lỗ hổng đổi ID (`order_id`, `user_id`) để đọc/sửa dữ liệu người khác — #1 OWASP API!' },
        { realLife: 'Chìa khóa tạm cho nhà giao vận chỉ mở đúng cửa kho sau', techConcept: 'Scoped & Rotatable API Key', meaning: 'Khóa tích hợp máy-với-máy giới hạn phạm vi tối thiểu, lưu hash và thay thế không downtime.' },
      ],
    },
    sections: [
      {
        heading: '1. Phân biệt AuthN vs AuthZ & Hai nguyên tắc bất di bất dịch',
        paragraphs: [
          'Nhiều sự cố bảo mật nghiêm trọng bắt nguồn từ sự nhầm lẫn giữa **Authentication (AuthN — 401 Unauthorized)** và **Authorization (AuthZ — 403 Forbidden)**. Khi middleware `requireLogin` kiểm tra JWT/Session hợp lệ, hệ thống mới biết người gọi *là tài khoản #42*, hoàn toàn chưa trả lời được câu hỏi: *tài khoản #42 có được phép xem hóa đơn #999 hoặc thực hiện lệnh hoàn tiền hay không?*',
          'Mọi hệ thống phân quyền chuyên nghiệp đều xây dựng trên hai nguyên tắc cốt lõi: **Deny by Default (Mặc định từ chối)** — mọi endpoint mới tạo ra phải bị khóa mặc định cho tới khi lập trình viên khai báo tường minh quyền được phép, và **Least Privilege (Đặc quyền tối thiểu)** — mỗi nhân viên, service hay API Key chỉ nhận đúng tập quyền nhỏ nhất đủ để hoàn thành công việc, không thừa một quyền nào.',
        ],
      },
      {
        heading: '2. So sánh 3 mô hình phân quyền hiện đại: RBAC vs ABAC vs ReBAC',
        paragraphs: [
          'Không có một mô hình duy nhất hoàn hảo cho mọi sản phẩm. Chọn đúng mô hình theo cấu trúc dữ liệu và mức độ phức tạp nghiệp vụ giúp hệ thống dễ mở rộng và dễ kiểm toán (Audit):',
        ],
        table: {
          headers: ['Mô hình', 'Cơ chế cốt lõi', 'Ưu điểm nổi bật', 'Giới hạn / Khi nào nên dùng?'],
          rows: [
            ['**RBAC** (Role-Based)', '`User → Role → Permission`', 'Đơn giản, dễ làm giao diện bảng phân quyền, dễ audit ai có quyền gì', 'Bị **Role Explosion** nếu có nhiều điều kiện động; phù hợp Shopee Seller, CMS, Admin Portal'],
            ['**ABAC** (Attribute-Based)', 'Quy tắc logic trên `(Subject, Resource, Action, Environment)`', 'Cực kỳ linh hoạt, không cần đẻ hàng trăm Role cho từng chi nhánh/hạn mức', 'Khó trả lời nhanh câu hỏi "Liệt kê mọi thứ User X xem được"; phù hợp Ngân hàng, Bệnh viện, ERP đa chi nhánh'],
            ['**ReBAC** (Relationship-Based)', 'Đồ thị quan hệ (`User` → `editor` → `Folder` → `File`)', 'Giải quyết trọn vẹn phân quyền chia sẻ lồng nhau và thừa kế tài nguyên', 'Cần hạ tầng lưu đồ thị quan hệ riêng (Google Zanzibar, SpiceDB, OpenFGA); phù hợp Google Drive, Notion, GitHub'],
          ],
        },
      },
      {
        heading: '3. Giải phẫu lỗ hổng #1 OWASP API: IDOR / BOLA & Mass Assignment',
        paragraphs: [
          'Ngay cả khi bạn đã cài middleware RBAC rất kỹ, lỗ hổng **IDOR / BOLA (Broken Object Level Authorization)** vẫn xảy ra nếu Backend kiểm tra quyền ở cấp *chức năng* (`orders:read`) nhưng quên kiểm tra quyền ở cấp *đối tượng cụ thể* (đơn hàng `#1002` có thực sự thuộc `shop_id` của người gọi không?).',
          'Một anh em song sinh cực kỳ nguy hiểm khác là **Mass Assignment (BOPLA)**: khi API `PATCH /api/users/me` đổ thẳng `req.body` vào lệnh cập nhật Database, kẻ tấn công chỉ việc chèn thêm `"role": "admin"` hoặc `"balance": 999999999` vào JSON để tự leo thang đặc quyền!',
          'Cách phòng thủ triệt để đòi hỏi kết hợp 3 lớp: (1) Middleware kiểm tra **Permission (RBAC)**; (2) Khóa chặt **Tenant/Owner ID lấy từ Token đã xác thực** ngay trong mệnh đề `WHERE` của truy vấn DB; và (3) Dùng **Allowlist Schema (Zod / DTO)** chỉ cho phép nhận đúng các trường dữ liệu được phép sửa.',
        ],
        code: {
          language: 'typescript',
          caption: 'So sánh Endpoint dính lỗi IDOR + Mass Assignment và Code phòng thủ chuẩn Production',
          content: `// ❌ NGUY HIỂM 1 (IDOR / BOLA): Quên kiểm tra shopId của đối tượng mục tiêu!
app.get('/api/orders/:orderId', requireLogin, async (req, res) => {
  const order = await db.orders.findUnique({ where: { id: req.params.orderId } });
  return res.json(order); // Đổi orderId = 1002 là xem sạch đơn hàng của shop khác!
});

// ❌ NGUY HIỂM 2 (Mass Assignment): Ném thẳng req.body vào DB → hacker gửi { "role": "admin" }!
app.patch('/api/users/me', requireLogin, async (req, res) => {
  await db.users.update({ where: { id: req.auth.userId }, data: req.body });
  return res.json({ ok: true });
});

// ✅ AN TOÀN 1: Kiểm tra Permission (RBAC) + Khóa cứng shopId từ Token (Chống IDOR)
app.get('/api/orders/:orderId', requireLogin, requirePermission('orders:read'), async (req, res) => {
  const order = await db.orders.findFirst({
    where: {
      id: req.params.orderId,
      shopId: req.auth.shopId, // TUYỆT ĐỐI lấy từ Token đã verify, KHÔNG lấy từ req.query/body!
    },
  });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  return res.json(order);
});

// ✅ AN TOÀN 2: Chặn Mass Assignment bằng Allowlist Schema (chỉ nhận đúng field được phép)
const UpdateProfileSchema = z.object({ fullName: z.string().min(2), avatarUrl: z.string().url().optional() });
app.patch('/api/users/me', requireLogin, async (req, res) => {
  const safeData = UpdateProfileSchema.parse(req.body); // Mọi trường lạ như "role" bị loại bỏ hoàn toàn!
  await db.users.update({ where: { id: req.auth.userId }, data: safeData });
  return res.json({ ok: true });
});`,
        },
      },
      {
        heading: '4. Thiết kế bảng RBAC Multi-tenant & Phòng thủ tầng Database với PostgreSQL RLS',
        paragraphs: [
          'Trong ứng dụng SaaS có hàng nghìn công ty dùng chung một Database (**Multi-tenant**), chỉ cần một lập trình viên mới vô tình quên viết `AND tenant_id = ?` ở 1 trong 200 API là xảy ra thảm họa lộ dữ liệu chéo giữa các khách hàng doanh nghiệp. Để không phụ thuộc vào trí nhớ con người, các kỹ sư Senior bổ sung lớp phòng thủ chiều sâu ngay tại tầng Database bằng **PostgreSQL Row-Level Security (RLS)**.',
          'Với RLS, mỗi khi nhận Request, lớp kết nối DB sẽ gắn biến phiên `SET LOCAL app.current_tenant_id = ...` lấy từ JWT/Session. Kể cả khi câu lệnh `SELECT * FROM orders` trong code ứng dụng quên mất mệnh đề `WHERE tenant_id`, chính PostgreSQL Engine vẫn tự động lọc và chặn sạch mọi dòng dữ liệu không thuộc công ty đó!',
        ],
        code: {
          language: 'sql',
          caption: 'Sơ đồ 4 bảng RBAC chuẩn hóa + Chính sách PostgreSQL RLS chống IDOR ở tầng DB',
          content: `-- 1) Khung 4 bảng RBAC chuẩn Multi-tenant
CREATE TABLE permissions (id SERIAL PRIMARY KEY, code TEXT UNIQUE NOT NULL); -- vd: 'orders:refund'
CREATE TABLE roles (id UUID PRIMARY KEY, tenant_id UUID NOT NULL, name TEXT NOT NULL);
CREATE TABLE role_permissions (role_id UUID REFERENCES roles(id), permission_id INT REFERENCES permissions(id), PRIMARY KEY (role_id, permission_id));
CREATE TABLE user_roles (user_id UUID NOT NULL, role_id UUID REFERENCES roles(id), tenant_id UUID NOT NULL, PRIMARY KEY (user_id, role_id));

-- 2) Bật Row-Level Security (RLS) trên bảng orders: DB tự động ép lọc tenant_id!
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY orders_tenant_isolation ON orders
  USING (tenant_id = current_setting('app.current_tenant_id', true)::uuid);`,
        },
      },
      {
        heading: '5. Chuẩn quản trị API Key B2B: Prefix, SHA-256 Hash, Scope & Zero-Downtime Rotation',
        paragraphs: [
          'Khác với người dùng đăng nhập qua trình duyệt, các hệ thống đối tác (ví dụ website thương mại điện tử gọi API của Giao Hàng Nhanh hoặc Stripe) thường xác thực máy-với-máy bằng **API Key**. Sai lầm chết người ở nhiều đội ngũ là sinh một chuỗi ngẫu nhiên, lưu dạng chữ rõ (plaintext) trong Database, cấp toàn quyền Admin và không hỗ trợ đổi khóa.',
          'Chuẩn quản trị API Key của Stripe, GitHub và AWS gồm 5 chốt chặn bắt buộc: (1) **Gắn Prefix rõ ràng** (`vnshop_live_...`, `vnshop_test_...`) để phân biệt môi trường và giúp GitHub Secret Scanning tự phát hiện nếu lập trình viên lỡ push nhầm lên kho công khai; (2) **Sinh ngẫu nhiên ≥ 256 bit (32 byte)** và chỉ hiển thị 1 lần duy nhất lúc tạo; (3) **Lưu bản băm `SHA-256` + 4 ký tự cuối** trong DB (không dùng `Argon2id` vì API Key đã đủ 256-bit entropy và cần xác minh cực nhanh dưới 0.01 ms cho hàng nghìn request/giây); (4) **Gắn Scope tối thiểu + IP Allowlist + Rate Limit**; và (5) **Hỗ trợ tối thiểu 2 Key hoạt động song song** để xoay vòng định kỳ không downtime.',
        ],
      },
      {
        heading: '6. Hướng dẫn từng bước (Bước 1 → Bước 5): Ma trận Phân quyền Production, Duyệt 2 bước (Maker-Checker) & Checklist chống IDOR',
        paragraphs: [
          'Để phân quyền không bị vá víu chắp vá khi sản phẩm phình to, cả đội sản phẩm lẫn kỹ sư cần lập chung một **Ma trận Phân quyền chuẩn Production** trước khi bắt tay vào code. Dưới đây là quy trình 5 bước áp dụng ngay được cho mọi hệ thống ERP, Fintech, E-commerce hay SaaS:',
          '**Bước 1 — Liệt kê đủ Tài nguyên & Hành động (`Resource × Action`):** Đừng chỉ ghi chung chung "Quản lý đơn hàng"! Hãy bóc tách rõ từng hành động: `read`, `create`, `update`, `delete`, `approve` và **đặc biệt là `export`** (nút xuất Excel/CSV là nơi rò rỉ dữ liệu nội bộ nhiều nhất nhưng hay bị bỏ sót khỏi đặc tả).',
          '**Bước 2 — Khóa chặt Phạm vi Dữ liệu (`Data Scope`):** Cùng quyền `orders:read`, nhưng phạm vi xem phải tách rạch ròi theo 4 tầng: **`Own`** (chỉ hồ sơ do mình tạo), **`Branch`** (chỉ thuộc chi nhánh mình quản lý), **`Tenant`** (toàn bộ gian hàng/công ty của mình) và **`Global`** (quản trị nền tảng có ghi Audit Log bắt buộc).',
          '**Bước 3 — Áp dụng Duyệt 2 bước (`Maker ≠ Checker` / Separation of Duties):** Với mọi thao tác rủi ro cao như hoàn tiền, giải ngân, đổi tài khoản nhận tiền hay nâng quyền Admin, bắt buộc tách 2 người: **Maker** (tạo lệnh `PENDING`) và **Checker** (phê duyệt). Backend phải kiểm tra cứng `request.createdBy !== currentUser.id` ngay trong cùng Transaction!',
          '**Bước 4 & 5 — Chốt Anti-IDOR mọi Endpoint & Ghi Audit Trail bất biến:** Trước khi merge PR, kiểm tra mọi endpoint (kể cả Export/PDF/Webhook) đều ép `WHERE id = $1 AND tenant_id = $2` từ Token tin cậy. Đồng thời ghi **Audit Log bất biến (append-only)** đủ 6 trường: `who`, `what`, `before`, `after`, `ip`, `trace_id` để truy vết 100% khi có sự cố.',
        ],
        table: {
          headers: ['Vai trò (Role)', 'Tài nguyên (Resource)', 'Hành động được phép (Action)', 'Phạm vi dữ liệu (Data Scope)', 'Quy tắc đặc biệt & Audit'],
          rows: [
            [
              '**Nhân viên bán hàng** (`sales`)',
              'Đơn hàng (`orders`)',
              '`read`, `create`, `update` (khi nháp)',
              '**`Own`** (chỉ đơn do mình tạo)',
              'Cấm `export`, cấm `approve`; khóa `WHERE created_by = req.auth.userId`.',
            ],
            [
              '**Kế toán chi nhánh** (`accountant`)',
              'Phiếu chi / Hoàn tiền (`payouts`)',
              '`read`, `create` (lập lệnh), `export`',
              '**`Branch`** (đúng `branch_id`)',
              'Đóng vai **Maker** lập phiếu `PENDING`; mọi lượt `export` ghi Audit Log.',
            ],
            [
              '**Kế toán trưởng** (`chief_acc`)',
              'Phiếu chi / Hoàn tiền (`payouts`)',
              '`read`, `approve`, `reject`',
              '**`Tenant`** (toàn công ty)',
              'Đóng vai **Checker**: bắt buộc **`created_by ≠ current_user_id`** + OTP nếu > 50 triệu.',
            ],
            [
              '**Chủ doanh nghiệp** (`tenant_owner`)',
              'Người dùng & Phân quyền (`roles`)',
              '`read`, `create`, `update`, `delete`',
              '**`Tenant`** (cô lập bằng RLS)',
              'Thay đổi quyền phải tăng `permission_version` + ghi `before`/`after` Audit Log.',
            ],
            [
              '**Quản trị nền tảng** (`platform_ops`)',
              'Cấu hình & Hỗ trợ (`tenants`)',
              '`read` (hạn chế), `update` (có ticket)',
              '**`Global`** (xuyên Tenant)',
              'Bắt buộc cấp quyền tạm theo Ticket + ghi Audit Log bất biến không thể sửa/xóa.',
            ],
          ],
        },
        code: {
          language: 'typescript',
          caption: 'Quy tắc Duyệt 2 bước (Maker != Checker) + Chống IDOR + Ghi Audit Trail bất biến chuẩn Production',
          content: `// Bước 3 + 4 + 5: Duyệt lệnh hoàn tiền / giải ngân trong cùng 1 Database Transaction
app.post('/api/payouts/:id/approve', requireLogin, requirePermission('payouts:approve'), async (req, res) => {
  await db.transaction(async (tx) => {
    // 1) Anti-IDOR: Khóa cứng tenant_id từ Token tin cậy + khóa dòng FOR UPDATE tránh duyệt đúp!
    const payout = await tx.queryOne(
      'SELECT * FROM payouts WHERE id = $1 AND tenant_id = $2 FOR UPDATE',
      [req.params.id, req.auth.tenantId]
    );
    if (!payout) throw new HttpError(404, 'PAYOUT_NOT_FOUND');
    if (payout.status !== 'PENDING') throw new HttpError(409, 'ALREADY_PROCESSED');

    // 2) Separation of Duties (Maker != Checker): Cấm tự duyệt lệnh do chính mình tạo!
    if (payout.created_by === req.auth.userId) {
      throw new HttpError(403, 'MAKER_CANNOT_BE_CHECKER');
    }

    const beforeState = { status: payout.status, approved_by: payout.approved_by };
    const afterState  = { status: 'APPROVED', approved_by: req.auth.userId };

    await tx.execute(
      'UPDATE payouts SET status = $1, approved_by = $2, approved_at = now() WHERE id = $3 AND tenant_id = $4',
      ['APPROVED', req.auth.userId, payout.id, req.auth.tenantId]
    );

    // 3) Immutable Audit Trail (bảng append-only, DB user ứng dụng chỉ có quyền INSERT + SELECT):
    await tx.insert('audit_logs', {
      who:      req.auth.userId,        // Ai thực hiện?
      tenant:   req.auth.tenantId,      // Thuộc công ty nào?
      what:     'payouts:approve',      // Hành động gì trên tài nguyên nào?
      target:   payout.id,
      before:   beforeState,            // Trạng thái trước khi đổi
      after:    afterState,             // Trạng thái sau khi đổi
      ip:       req.ip,                 // Địa chỉ IP nguồn
      trace_id: req.headers['x-trace-id'], // Mã truy vết liên kết toàn bộ log hệ thống
    });
  });

  return res.json({ status: 'APPROVED' });
});`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Mass Assignment & BFLA (Ẩn nút Frontend nhưng quên khóa API Backend)',
        scenario: 'Frontend ẩn ô chọn `role` và nút "Hoàn tiền" đối với nhân viên thường. Tuy nhiên API `PATCH /api/users/me` nhận thẳng toàn bộ `req.body` cập nhật vào bảng `users` mà không lọc trường cho phép.',
        impact: 'Nhân viên chỉ cần mở `curl.exe` gửi `PATCH /api/users/me` kèm JSON `{"name":"An","role":"admin"}` → tự nâng quyền lên Quản trị viên tối cao trong 3 giây!',
        mitigation: 'Không bao giờ tin dữ liệu từ Frontend! Luôn định nghĩa **Allowlist DTO / Zod Schema** chỉ nhận đúng trường cho phép sửa, đặt middleware kiểm tra Permission cho MỌI endpoint và viết Integration Test kiểm tra cả kịch bản bị từ chối (`403`).',
      },
      {
        title: 'Lộ API Key lên GitHub công khai & Không thể xoay vòng (Single-Key Trap)',
        scenario: 'Lập trình viên vô tình commit API Key `sk_live_...` lên GitHub công khai. Nền tảng chỉ cho phép mỗi đối tác có đúng 1 API Key duy nhất nên nếu thu hồi ngay sẽ đánh sập hệ thống thanh toán của khách hàng!',
        impact: 'Các bot tự động quét GitHub 24/7 chỉ mất chưa tới 60 giây để phát hiện API Key bị lộ và rút cạn hạn mức hoặc đánh cắp dữ liệu đối tác.',
        mitigation: 'Dùng **Prefix định danh riêng** để tham gia GitHub Secret Scanning Partner Program (tự báo và tự thu hồi key khi lộ), lưu key dạng **Hash SHA-256**, và luôn thiết kế bảng `api_keys` cho phép **tối thiểu 2 Key chạy song song** để thực hiện Zero-Downtime Rotation.',
      },
      {
        title: 'Quyền cũ "bị kẹt" trong JWT sau khi nhân viên bị giáng chức hoặc sa thải',
        scenario: 'Hệ thống nhét toàn bộ danh sách `permissions` vào bên trong JWT Access Token có thời hạn sống 7 ngày để khỏi phải hỏi Database.',
        impact: 'Sáng thứ Hai công ty sa thải nhân viên kế toán và gỡ quyền trên trang Admin, nhưng suốt 7 ngày tiếp theo người này vẫn dùng chiếc JWT cũ để tải báo cáo tài chính và duyệt lệnh!',
        mitigation: 'Giữ JWT Access Token sống **cực ngắn (5–15 phút)**, hoặc lưu `permission_version` (bộ đếm phiên bản quyền) trong Redis/Cache: mỗi khi thay đổi vai trò hoặc thu hồi quyền nhân viên, tăng `permission_version` để ép kiểm tra lại quyền ngay lập tức!',
      },
      {
        title: 'IDOR ẩn mình trong tính năng Export CSV / Tải hóa đơn PDF / Background Job',
        scenario: 'Endpoint `GET /api/orders/1002` đã được vá IDOR rất kỹ, nhưng endpoint `GET /api/reports/download?file=invoice_1002.pdf` hoặc `GET /api/exports/job_885` lại quên kiểm tra `tenant_id`!',
        impact: 'Kẻ tấn công không đọc được JSON nhưng vẫn tải được file PDF hóa đơn chứa đầy đủ họ tên, số điện thoại, địa chỉ và doanh thu của đối thủ!',
        mitigation: 'Kiểm tra Object Ownership trên **MỌI kênh truy cập tài nguyên** (REST, GraphQL, WebSocket, Export Job, Pre-signed S3 URL có thời hạn ngắn 60 giây) và lưu tệp theo đường dẫn cô lập kèm kiểm tra quyền trước khi ký URL tải về.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách viết điều kiện kiểm tra quyền trong mã nguồn nghiệp vụ',
        junior: 'Code cứng tên vai trò khắp nơi: `if (user.role === "owner" || user.role === "manager" || user.role === "sub_manager")`. Mỗi lần Product Manager thêm vai trò mới là phải sửa hàng chục file và deploy lại.',
        senior: 'Code chỉ kiểm tra **Permission cụ thể**: `if (can(user, "orders:refund"))`. Việc ánh xạ `Role ↔ Permission` nằm trong Database/Policy Engine nên thêm hay sửa vai trò không cần đụng 1 dòng code.',
      },
      {
        topic: 'Phòng chống lỗ hổng IDOR / BOLA trên API đa khách hàng',
        junior: 'Đổi ID đơn hàng từ số nguyên sang UUID rồi nghĩ rằng đã an toàn; đôi khi lấy `shop_id` từ `req.query.shopId` do Frontend gửi lên để lọc truy vấn.',
        senior: 'Dùng UUID để tránh lộ quy mô kinh doanh nhưng BẮT BUỘC lấy `shop_id`/`tenant_id` từ **Token/Session đã xác thực ở Server**, khóa cứng vào mọi câu `WHERE` qua lớp Repository chung và bật thêm **PostgreSQL RLS** làm tuyến phòng thủ tầng DB.',
      },
      {
        topic: 'Quản lý API Key tích hợp cho đối tác B2B',
        junior: 'Sinh 1 chuỗi UUID lưu dạng plaintext trong DB, cho toàn quyền đọc/ghi toàn hệ thống và truyền qua query string `?api_key=...` (dễ lộ sạch trong Nginx access log và lịch sử trình duyệt!).',
        senior: 'Truyền qua HTTP Header (`Authorization: Bearer sk_live_...`), gắn Prefix nhận diện, chỉ hiện 1 lần và lưu **SHA-256 Hash + 4 ký tự cuối**, bắt buộc giới hạn **Scope tối thiểu + IP Allowlist + Rate Limit**, có ngày hết hạn và hỗ trợ **Dual-key Rotation**.',
      },
      {
        topic: 'Lựa chọn mã trạng thái HTTP `403 Forbidden` hay `404 Not Found` khi chặn IDOR',
        junior: 'Luôn trả `500 Internal Server Error` hoặc trả `403 Forbidden` kèm thông báo chi tiết *"Bạn không có quyền xem đơn hàng #1002 của Shop ABC"* (vô tình làm lộ sự tồn tại và chủ sở hữu thật của đơn hàng!).',
        senior: 'Cân nhắc ngữ cảnh bảo mật: với tài nguyên riêng tư nhạy cảm (như Private Repo trên GitHub hay đơn hàng khách khác), trả **`404 Not Found`** để giấu hoàn toàn sự tồn tại (tránh Existence Oracle); chỉ trả **`403 Forbidden`** cho tính năng/tài nguyên nội bộ đã công khai danh sách để người dùng biết cần xin cấp quyền.',
      },
    ],
    myths: [
      {
        myth: 'Chuyển ID đơn hàng từ số tự tăng (`1001, 1002`) sang UUID ngẫu nhiên (`550e8400-e29b-...`) là đã vá xong 100% lỗ hổng IDOR!',
        truth: 'SAI! UUID chỉ chống được việc kẻ xấu **đoán mò hàng loạt theo thứ tự** (Enumeration — Security through Obscurity), chứ KHÔNG phải cơ chế phân quyền! UUID vẫn có thể rò rỉ qua log, header `Referer`, email chia sẻ hoặc phản hồi API khác — nếu Backend thiếu kiểm tra `order.shopId === req.auth.shopId`, lỗ hổng IDOR vẫn còn nguyên!',
      },
      {
        myth: 'Chỉ cần ẩn nút "Xóa / Rút tiền" trên giao diện React/Vue là nhân viên không thể thao tác được!',
        truth: 'SAI HOÀN TOÀN! Giao diện trình duyệt nằm hoàn toàn trong tay người dùng — bất kỳ ai cũng có thể mở DevTools sửa HTML hoặc gửi thẳng request bằng `curl.exe`/Postman tới API Backend. Mọi chốt chặn phân quyền PHẢI đặt ở Backend!',
      },
      {
        myth: 'API Key lưu trong Database cũng phải băm chậm bằng `Argon2id` giống như mật khẩu người dùng!',
        truth: 'SAI! Mật khẩu con người đặt thường yếu (entropy thấp ~30–50 bit) và chỉ kiểm tra 1 lần lúc đăng nhập nên cần `Argon2id` chậm (~200 ms). Ngược lại, API Key do máy sinh ngẫu nhiên chuẩn **256 bit** (`2²⁵⁶` tổ hợp — bất khả thi để vét cạn) và phải kiểm tra trên **hàng nghìn API request/giây** nên dùng `SHA-256` (hoặc HMAC-SHA256) vừa cực nhanh (< 0.01 ms) vừa tuyệt đối an toàn!',
      },
      {
        myth: 'Chỉ cần dùng RBAC là giải quyết gọn gàng mọi bài toán phân quyền cho mọi sản phẩm!',
        truth: 'RBAC rất tuyệt ở giai đoạn đầu và bao phủ ~80% nghiệp vụ, nhưng khi quyền phụ thuộc hạn mức tiền, chi nhánh, giờ làm việc (**ABAC**) hoặc cây thư mục chia sẻ lồng nhau kiểu Google Drive (**ReBAC**), cố ép RBAC sẽ gây ra **Role Explosion** (hàng trăm vai trò hỗn loạn).',
      },
    ],
    references: [
      { label: 'OWASP API Security Top 10 — API1:2023 Broken Object Level Authorization (BOLA / IDOR)', url: 'https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/' },
      { label: 'OWASP Cheat Sheet — Authorization (RBAC, ABAC & Deny by Default)', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html' },
      { label: 'Google Research — Zanzibar: Google\'s Consistent, Global Authorization System (ReBAC)', url: 'https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/' },
      { label: 'PostgreSQL Official Docs — Row Security Policies (RLS)', url: 'https://www.postgresql.org/docs/current/ddl-rowsecurity.html' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee Seller Center / KiotViet / Haravan',
      tag: 'Multi-tenant RBAC',
      title: 'Phân quyền chặt chẽ giữa Chủ Shop, CSKH, Nhân viên kho và Kế toán xuyên suốt hàng triệu gian hàng',
      story:
        'Các nền tảng thương mại điện tử và quản lý bán hàng tại Việt Nam cho phép mỗi Chủ Shop tạo nhiều tài khoản phụ (Sub-account) cùng vận hành một gian hàng (`shop_id`). Nhân viên CSKH chỉ nhận quyền `chat:reply` và `orders:read`; nhân viên kho chỉ có `orders:pack` và in vận đơn; kế toán có `finance:view` nhưng **chỉ duy nhất Chủ Shop** mới nắm quyền `finance:withdraw` (rút doanh thu về tài khoản ngân hàng) đi kèm xác thực OTP. Toàn bộ truy vấn dữ liệu đơn hàng, tồn kho và khách hàng đều bị cô lập chặt theo `shop_id` (Multi-tenant Isolation) để nhân viên một shop không bao giờ chạm được vào dữ liệu của hàng trăm nghìn gian hàng khác.',
      takeaway: 'Kết hợp **RBAC theo Permission chi tiết + Cô lập dữ liệu theo `shop_id`** vừa bảo vệ chủ doanh nghiệp khỏi thất thoát nội bộ, vừa chặn đứng thảm họa IDOR xuyên khách hàng.',
    },
    {
      app: 'Google Drive / YouTube / Notion (Kiến trúc Google Zanzibar — ReBAC)',
      tag: 'Global ReBAC Scale',
      title: 'Cách Google trả lời hàng chục triệu câu hỏi phân quyền mỗi giây với độ trễ dưới 10 ms',
      story:
        'Trên Google Drive hay Notion, một tài liệu có thể nằm trong một thư mục con thuộc thư mục nhóm, được chia sẻ cho 1 nhóm người dùng và đồng thời chặn riêng 1 cá nhân. RBAC truyền thống hoàn toàn bất lực trước cấu trúc chia sẻ lồng nhau này. Google đã xây dựng hệ thống **Zanzibar (ReBAC)** lưu trữ hàng nghìn tỷ bộ ba quan hệ (`object#relation@user`, ví dụ `doc:readme#viewer@group:eng#member`) trên Spanner toàn cầu. Zanzibar xử lý hơn **10 triệu yêu cầu kiểm tra quyền/giây** với độ trễ P95 dưới **10 ms** và độ sẵn sàng > 99.999% — trở thành nguồn cảm hứng cho các công cụ mã nguồn mở phổ biến ngày nay như **OpenFGA** và **SpiceDB**.',
      takeaway: 'Khi sản phẩm có tính năng cộng tác và chia sẻ tài nguyên lồng nhau (Folder → File, Workspace → Project → Task), hãy nghĩ ngay đến **ReBAC** thay vì tự chế logic đệ quy SQL chậm chạp dễ lỗi!',
    },
    {
      app: 'Các vụ rò rỉ dữ liệu thương mại điện tử, viễn thông & y tế do IDOR / BOLA',
      tag: 'OWASP #1 Incident',
      title: 'Chỉ 1 endpoint quên kiểm tra chủ sở hữu đủ làm lộ dữ liệu hàng triệu khách hàng!',
      story:
        'Trong hàng loạt vụ rò rỉ dữ liệu đình đám trên toàn cầu — từ sự cố lộ thông tin gần 10 triệu khách hàng nhà mạng Optus (Úc) qua một API không kiểm tra quyền truy cập, cho tới các lỗi IDOR từng được các nhà nghiên cứu bảo mật báo cáo trên cổng đặt lịch khám bệnh, hóa đơn điện tử và ứng dụng giao hàng — điểm chung đáng kinh ngạc là **kẻ tấn công không cần kỹ thuật hack siêu phàm nào**: họ chỉ đăng nhập tài khoản bình thường rồi viết một vòng lặp tăng dần `id` từ `100000` đến `999999` trên URL `GET /api/v1/customers/{id}` hoặc `GET /api/v1/medical-records/{id}`. Vì Backend chỉ kiểm tra "đã đăng nhập" mà thiếu dòng đối chiếu chủ sở hữu, toàn bộ dữ liệu cá nhân nhạy cảm bị cào sạch chỉ trong vài giờ!',
      takeaway: 'Lỗ hổng IDOR cực dễ viết nhầm nhưng hậu quả thuộc hàng thảm khốc nhất — hãy đưa **Object Ownership Check + Integration Test 403/404 + PostgreSQL RLS** vào danh sách kiểm duyệt bắt buộc của mọi dự án!',
    },
  ],
  lab: {
    summary: 'Thực hành viết bộ máy kiểm tra phân quyền kết hợp RBAC + ABAC + chống IDOR, kiểm chứng lỗ hổng Mass Assignment bằng Allowlist, và tự sinh/xác minh API Key B2B chuẩn SHA-256 + Zero-Downtime Rotation ngay trên Windows PowerShell.',
    tools: ['Windows PowerShell', 'Node.js (v18+)', 'curl.exe (tích hợp sẵn Windows 10/11)'],
    steps: [
      {
        title: 'Chạy bộ kiểm tra chính sách 3 lớp: RBAC + Chống IDOR + Quy tắc ABAC',
        instruction: 'Mở **PowerShell** và chạy đoạn Node.js dưới đây để kiểm chứng 4 tình huống thực tế trên hệ thống duyệt phiếu chi kế toán đa chi nhánh (hạn mức ≤ 50 triệu, đúng chi nhánh, không tự duyệt phiếu mình tạo):',
        command: 'node -e "const perms={accountant:[\'invoice:read\',\'invoice:approve\'],staff:[\'invoice:read\']}; function canApprove(u,inv){ if(!perms[u.role]?.includes(\'invoice:approve\')) return \'403: Thieu RBAC perm\'; if(inv.branch!==u.branch) return \'404: Chan IDOR sai chi nhanh\'; if(inv.createdBy===u.id) return \'403: ABAC cam tu duyet phieu\'; if(inv.amount>50_000_000) return \'403: ABAC vuot han muc 50M\'; return \'200: ALLOWED\'; } const an={id:\'u1\',role:\'accountant\',branch:\'HN\'}; console.log(\'Case 1 (30M HN, nguoi khac tao):\', canApprove(an,{branch:\'HN\',amount:30_000_000,createdBy:\'u2\'})); console.log(\'Case 2 (80M HN):\', canApprove(an,{branch:\'HN\',amount:80_000_000,createdBy:\'u2\'})); console.log(\'Case 3 (10M HCM - IDOR):\', canApprove(an,{branch:\'HCM\',amount:10_000_000,createdBy:\'u2\'})); console.log(\'Case 4 (Tu duyet phieu minh):\', canApprove(an,{branch:\'HN\',amount:5_000_000,createdBy:\'u1\'}));"',
        expectedOutput: 'Case 1 (30M HN, nguoi khac tao): 200: ALLOWED\nCase 2 (80M HN): 403: ABAC vuot han muc 50M\nCase 3 (10M HCM - IDOR): 404: Chan IDOR sai chi nhanh\nCase 4 (Tu duyet phieu minh): 403: ABAC cam tu duyet phieu',
      },
      {
        title: 'Sinh API Key 256-bit có Prefix, lưu SHA-256 Hash & mô phỏng Dual-Key Rotation',
        instruction: 'Tạo cùng lúc Key #1 (cũ) và Key #2 (mới) đều có tiền tố `vnshop_live_`, chỉ lưu bản băm SHA-256 trong kho khóa, rồi kiểm chứng việc xác minh không gián đoạn khi chuyển từ Key #1 sang Key #2:',
        command: 'node -e "const c=require(\'crypto\'); const makeKey=()=>{const raw=\'vnshop_live_\'+c.randomBytes(32).toString(\'base64url\'); const hash=c.createHash(\'sha256\').update(raw).digest(\'hex\'); return {raw, hash, hint: raw.slice(0,16)+\'...\'+raw.slice(-4)};}; const k1=makeKey(); const k2=makeKey(); const activeDb=new Map([[k1.hash,{scope:[\'orders:read\'],ver:1}],[k2.hash,{scope:[\'orders:read\'],ver:2}]]); const verify=(raw)=>activeDb.get(c.createHash(\'sha256\').update(raw).digest(\'hex\'))||\'401 INVALID\'; console.log(\'Key 1 hint:\', k1.hint, \'->\', verify(k1.raw)); console.log(\'Key 2 hint:\', k2.hint, \'->\', verify(k2.raw)); activeDb.delete(k1.hash); console.log(\'Sau khi thu hoi Key 1 -> Key 1:\', verify(k1.raw), \'| Key 2:\', verify(k2.raw));"',
        expectedOutput: 'Key 1 hint: vnshop_live_...a9f2 -> { scope: [ \'orders:read\' ], ver: 1 }\nKey 2 hint: vnshop_live_...4c8e -> { scope: [ \'orders:read\' ], ver: 2 }\nSau khi thu hoi Key 1 -> Key 1: 401 INVALID | Key 2: { scope: [ \'orders:read\' ], ver: 2 }',
        tip: 'Nhờ băm bằng `SHA-256`, tra cứu trên `Map` / Database Index chỉ tốn chưa tới 0.01 ms kể cả khi hệ thống nhận hàng nghìn request đối tác mỗi giây!',
      },
      {
        title: 'Mô phỏng chặn lỗ hổng Mass Assignment bằng Allowlist',
        instruction: 'Xem chuyện gì xảy ra khi hacker cố chèn trường `"role": "admin"` vào payload cập nhật hồ sơ cá nhân, và cách hàm lọc Allowlist loại sạch trường độc hại trước khi ghi Database:',
        command: 'node -e "const payload={fullName:\'Nguyen Van An\', phone:\'0901234567\', role:\'admin\', isVerified:true}; const ALLOW=[\'fullName\',\'phone\']; const safeUpdate=Object.fromEntries(Object.entries(payload).filter(([k])=>ALLOW.includes(k))); console.log(\'Payload hacker gui:\', payload); console.log(\'Du lieu an toan ghi DB:\', safeUpdate);"',
        expectedOutput: 'Payload hacker gui: { fullName: \'Nguyen Van An\', phone: \'0901234567\', role: \'admin\', isVerified: true }\nDu lieu an toan ghi DB: { fullName: \'Nguyen Van An\', phone: \'0901234567\' }',
      },
      {
        title: 'Kiểm thử phản hồi `401` vs `403` thực tế bằng `curl.exe` trên Windows',
        instruction: 'Chạy `curl.exe` gọi thử một API công khai yêu cầu xác thực (GitHub API `/user`) khi thiếu Token để quan sát mã trạng thái `401 Unauthorized` và tiêu đề chuẩn từ máy chủ thực tế:',
        command: 'curl.exe -i -s https://api.github.com/user',
        expectedOutput: 'HTTP/1.1 401 Unauthorized\ncontent-type: application/json; charset=utf-8\n\n{\n  "message": "Requires authentication",\n  "documentation_url": "https://docs.github.com/rest/users/users#get-the-authenticated-user"\n}',
        tip: 'Trên Windows PowerShell luôn gõ `curl.exe` (có đuôi `.exe`) để tránh bị bí danh `Invoke-WebRequest` của PowerShell chặn các tham số `-i -s`!',
      },
    ],
    reflectionQuestions: [
      'Tại sao đối với mật khẩu người dùng ta BẮT BUỘC dùng hàm băm chậm `Argon2id`, còn đối với API Key ngẫu nhiên 256-bit ta lại dùng `SHA-256` siêu nhanh?',
      'Khi User A cố truy cập `GET /api/invoices/999` thuộc về User B, khi nào hệ thống nên trả `404 Not Found` và khi nào nên trả `403 Forbidden`?',
      'Nếu công ty bạn dùng JWT Access Token sống 24 giờ có nhúng sẵn `role: "admin"`, điều gì nguy hiểm xảy ra khi một nhân viên bị sa thải đột xuất lúc 9 giờ sáng?',
      'Tại sao PostgreSQL Row-Level Security (RLS) được coi là lưới an toàn (Safety Net) cực kỳ đáng giá trong các ứng dụng SaaS Multi-tenant?',
    ],
  },
  quiz: [
    {
      id: 'm6-05-q1',
      kind: 'single',
      prompt: 'Lỗ hổng **IDOR / BOLA** (đứng #1 OWASP API Security Top 10) xảy ra trong tình huống nào sau đây?',
      options: [
        'Trình duyệt cho phép gửi Cookie phiên đăng nhập sang tên miền độc hại khi thiếu cờ `SameSite=Strict`',
        'Backend chấp nhận trực tiếp các trường nhạy cảm như `role: "admin"` từ JSON body của người dùng gửi lên',
        'Đổi ID trên URL (`/orders/1002`) xem được dữ liệu người khác do thiếu kiểm tra chủ sở hữu',
        'API không đặt giới hạn tốc độ (Rate Limit) khiến botnet gọi hàng triệu request làm cạn tài nguyên DB',
      ],
      correctIndex: 2,
      explanation: 'IDOR/BOLA xảy ra khi Backend chỉ kiểm tra đã đăng nhập hoặc có quyền chức năng chung (`orders:read`) nhưng quên đối chiếu xem đối tượng mục tiêu có thực sự thuộc quyền sở hữu của người gọi hay không.',
    },
    {
      id: 'm6-05-q2',
      kind: 'single',
      prompt: 'Trong thiết kế hệ thống **RBAC** chuẩn, mã nguồn xử lý nghiệp vụ ở Backend nên kiểm tra điều gì để dễ mở rộng khi Product Manager thêm vai trò mới?',
      options: [
        'Kiểm tra **Permission** (`orders:refund`), còn ánh xạ `Role ↔ Permission` lưu trong DB',
        'Kiểm tra trực tiếp tên vai trò `if (user.role === "admin" || user.role === "manager")` ở từng handler',
        'Gửi danh sách cờ ẩn/hiện nút bấm từ Backend để Frontend tự quyết định chặn các API nhạy cảm',
        'Nhúng toàn bộ câu truy vấn SQL lọc quyền trực tiếp vào phần Payload của JWT Access Token',
      ],
      correctIndex: 0,
      explanation: 'Kiểm tra theo Permission tách biệt hoàn toàn logic nghiệp vụ khỏi tên vai trò, giúp tạo/sửa vai trò động trong DB mà không cần sửa code và deploy lại.',
    },
    {
      id: 'm6-05-q3',
      kind: 'incident',
      context: 'Một hệ thống kế toán doanh nghiệp ban đầu dùng RBAC với 3 vai trò. Nay công ty mở rộng ra 20 chi nhánh với yêu cầu: "Kế toán chỉ được duyệt phiếu chi ≤ 50 triệu, thuộc đúng chi nhánh của mình, trong giờ hành chính và không được tự duyệt phiếu do chính mình lập". Đội ngũ cố tạo thêm Role riêng cho từng chi nhánh và hạn mức dẫn đến có hơn 120 Role hỗn loạn!',
      prompt: 'Hiện tượng này gọi là gì và mô hình phân quyền nào giải quyết gọn gàng bài toán trên?',
      options: [
        'Hiện tượng **Broken Object Level Auth** → cần đổi toàn bộ ID phiếu chi sang UUID ngẫu nhiên 128-bit',
        'Hiện tượng **Privilege Escalation** → cần tách mỗi chi nhánh ra một cơ sở dữ liệu vật lý riêng biệt',
        'Hiện tượng **Token Bloat** → chỉ cần chuyển danh sách 120 Role từ JWT sang lưu trong Redis Session',
        'Hiện tượng **Role Explosion** → nâng cấp sang **ABAC** đánh giá điều kiện động theo thuộc tính',
      ],
      correctIndex: 3,
      explanation: 'Khi quyền phụ thuộc nhiều yếu tố ngữ cảnh động (số tiền, chi nhánh, người tạo, khung giờ), ABAC giải quyết bằng một vài quy tắc logic sạch sẽ thay vì đẻ hàng trăm Role.',
    },
    {
      id: 'm6-05-q4',
      kind: 'incident',
      context: 'Trên trang cài đặt cá nhân, giao diện Frontend chỉ hiển thị 2 ô nhập "Họ tên" và "Số điện thoại" rồi gửi `PATCH /api/users/me`. Tuy nhiên một nhân viên thử dùng `curl.exe` gửi thêm trường `"role": "admin"` vào JSON body, và bất ngờ tài khoản đó trở thành Quản trị viên toàn hệ thống!',
      prompt: 'Đây là lỗ hổng bảo mật gì và cách vá triệt để ở Backend là gì?',
      options: [
        'Lỗ hổng **IDOR / BOLA** → cần kiểm tra lại xem `userId` trong JWT có khớp với đường dẫn `/me` hay không',
        'Lỗ hổng **Mass Assignment (BOPLA)** → dùng **Allowlist Schema** chỉ cho sửa `fullName`, `phone`',
        'Lỗ hổng **Cross-Site Scripting (XSS)** → cần bật `Content-Security-Policy` và mã hóa HTML trên trang cài đặt',
        'Lỗ hổng **Login CSRF** → cần bắt buộc gửi kèm `X-CSRF-Token` trên mọi yêu cầu `PATCH` từ trình duyệt',
      ],
      correctIndex: 1,
      explanation: 'Không bao giờ được ném thẳng `req.body` vào ORM/Database (`db.users.update(req.body)`). Luôn lọc dữ liệu qua Allowlist Schema để mọi trường nhạy cảm như `role`, `tenantId`, `balance` bị loại bỏ hoàn toàn.',
    },
    {
      id: 'm6-05-q5',
      kind: 'single',
      prompt: 'Thực hành nào sau đây là ĐÚNG NHẤT khi cấp phát và lưu trữ **API Key** cho đối tác tích hợp B2B?',
      options: [
        'Băm API Key bằng thuật toán chậm `Argon2id` (~200 ms) rồi lưu trong DB để chống vét cạn ngoại tuyến tối đa',
        'Truyền API Key qua query string `?api_key=...` để dễ kiểm tra nhanh trên thanh địa chỉ và log Nginx',
        'Sinh key ≥ 256-bit có prefix, lưu hash `SHA-256`, gắn Scope tối thiểu và hỗ trợ Dual-key',
        'Lưu API Key dạng mã hóa đối xứng trong DB để đội CSKH có thể gửi lại đúng key cũ khi đối tác quên',
      ],
      correctIndex: 2,
      explanation: 'Lưu Hash chống lộ DB, gắn Scope tuân thủ Least Privilege, Prefix hỗ trợ quét rò rỉ tự động, và Dual-key giúp xoay vòng khóa mà không downtime đối tác.',
    },
    {
      id: 'm6-05-q6',
      kind: 'single',
      prompt: 'Tại sao việc chỉ đổi ID đơn hàng từ số nguyên tăng dần (`101, 102`) sang `UUID` ngẫu nhiên vẫn KHÔNG được coi là đã vá xong lỗ hổng IDOR?',
      options: [
        'UUID chỉ chống đoán mò; nếu UUID lộ mà thiếu kiểm tra chủ sở hữu thì vẫn bị truy cập lậu',
        'Vì chuẩn UUID v4 sử dụng dấu thời gian hiện tại ở các bit đầu nên kẻ tấn công vẫn tính ra ID kế tiếp',
        'Vì trình duyệt tự động ghi lại mọi chuỗi UUID vào Cookie công khai và gửi sang các tên miền bên thứ 3',
        'Vì cơ sở dữ liệu PostgreSQL không thể áp dụng Row-Level Security (RLS) trên các cột khóa chính UUID',
      ],
      correctIndex: 0,
      explanation: 'UUID rất nên dùng để che giấu quy mô đơn hàng kinh doanh, nhưng tuyến phòng thủ bắt buộc để diệt IDOR vẫn phải là kiểm tra quyền sở hữu đối tượng (`shopId === req.auth.shopId`) ở Backend.',
    },
  ],
  interview: [
    {
      question: 'Tại sao với mật khẩu người dùng ta cấm dùng `SHA-256` thô (phải dùng `Argon2id`), nhưng với **API Key** lưu trong Database thì các nền tảng lớn như Stripe, GitHub lại dùng `SHA-256` (hoặc HMAC-SHA256) thay vì `Argon2id`?',
      answer:
        'Có 2 lý do cốt lõi: (1) **Độ ngẫu nhiên (Entropy):** Mật khẩu do con người đặt thường ngắn và theo quy luật (~30–50 bit entropy) nên bắt buộc băm chậm bằng `Argon2id` để cản phá vét cạn ngoại tuyến; ngược lại API Key do máy sinh ngẫu nhiên hoàn toàn **256 bit** (`2²⁵⁶` tổ hợp — lớn hơn số nguyên tử trong vũ trụ quan sát được!) nên bất khả thi để brute-force kể cả với SHA-256! (2) **Hiệu năng:** Mật khẩu chỉ xác minh 1 lần lúc đăng nhập, còn API Key phải kiểm tra trên **hàng nghìn request mỗi giây** — nếu băm `Argon2id` tốn 200 ms trên mọi request API thì CPU máy chủ sẽ cháy sạch ngay lập tức!',
    },
    {
      question: 'Một nền tảng SaaS đang dùng JWT Access Token có nhúng danh sách `permissions`. Làm thế nào để khi Quản trị viên thu hồi quyền của một nhân viên vừa nghỉ việc, quyền đó bị vô hiệu hóa gần như ngay lập tức mà không mất ưu điểm hiệu năng của JWT?',
      answer:
        'Có 3 kỹ thuật phổ biến kết hợp nhau: (1) **Giữ Access Token sống rất ngắn (5–10 phút)** và kiểm tra lại quyền thật trong DB mỗi khi dùng Refresh Token xin cấp mới; (2) **Bộ đếm `perm_version` trong Redis:** lưu thêm trường `pv: 3` trong JWT và lưu `user:{id}:pv = 3` trên Redis (truy xuất < 1 ms). Khi Admin đổi quyền hoặc sa thải nhân viên, tăng `pv` lên `4` — mọi request dùng JWT mang `pv: 3` bị từ chối ngay và buộc làm mới quyền; (3) Với các thao tác siêu nhạy cảm (rút tiền, đổi API Key, xóa tổ chức), luôn **truy vấn trực tiếp quyền mới nhất từ Database** thay vì tin hoàn toàn vào cache trong JWT.',
    },
    {
      question: 'Khi nào bạn chọn RBAC, khi nào nâng cấp lên ABAC, và khi nào nên đầu tư sang ReBAC (như OpenFGA / SpiceDB)?',
      answer:
        'Tôi luôn đi theo nguyên tắc **chọn mô hình đơn giản nhất giải quyết đúng cấu trúc nghiệp vụ**: (1) Bắt đầu bằng **RBAC (`User → Role → Permission`) + Object Ownership Check** cho ~80% hệ thống SaaS/Thương mại điện tử (dễ hiểu, dễ xây UI quản trị, dễ audit); (2) Bổ sung lớp **ABAC** ngay khi nghiệp vụ xuất hiện quy tắc động theo thuộc tính (hạn mức duyệt chi, đúng chi nhánh, giờ hành chính, không tự duyệt phiếu mình tạo) để tránh Role Explosion; (3) Đầu tư **ReBAC (Zanzibar/OpenFGA)** khi sản phẩm có mô hình chia sẻ đồ thị sâu kiểu Google Drive, Notion hay GitHub Organizations — nơi quyền thừa kế qua nhiều tầng Folder/Team/Project.',
    },
  ],
  deliverable: {
    title: 'Thiết kế hệ thống phân quyền RBAC + ABAC & API Key cho Nền tảng Quản lý Chuỗi Cửa hàng Multi-tenant',
    brief: 'Một nền tảng SaaS quản lý chuỗi cửa hàng (nhiều Công ty / Multi-tenant, mỗi Công ty có nhiều Chi nhánh) cần phân quyền cho: Chủ doanh nghiệp, Quản lý chi nhánh, Thu ngân, Kế toán, và Đối tác giao hàng (tích hợp máy-với-máy qua API Key). Hãy thiết kế tài liệu kỹ thuật gồm: (1) Sơ đồ 4 bảng RBAC Multi-tenant và danh sách ít nhất 6 Permission theo quy ước `resource:action`; (2) Cơ chế chống IDOR xuyên công ty/chi nhánh (kèm lớp phòng thủ PostgreSQL RLS) và 2 quy tắc ABAC cụ thể; (3) Thiết kế bảng `api_keys` hỗ trợ Scope, Hash SHA-256 và quy trình Zero-Downtime Rotation; (4) Bộ kịch bản kiểm thử bảo mật (Test Cases) bắt buộc chạy trong CI/CD.',
    rubric: [
      '30% Thiết kế đúng 4 bảng RBAC chuẩn hóa gắn `tenant_id` + đặt tên ≥ 6 Permission nhất quán (`orders:read`, `orders:refund`, `finance:approve`, `apikeys:manage`...)',
      '25% Đề xuất đầy đủ chốt chặn chống IDOR (lấy `tenant_id`/`allowed_branch_ids` từ Token đã xác thực, ép vào mọi truy vấn + PostgreSQL RLS) và 2 quy tắc ABAC cụ thể',
      '25% Thiết kế bảng `api_keys` chuẩn Production (`key_prefix`, `key_hash` SHA-256, `scopes`, `ip_allowlist`, `expires_at`, `revoked_at`, `last_used_at`) + quy trình Dual-key Rotation 0s downtime',
      '20% Có ít nhất 4 Test Case bảo mật tự động (IDOR chéo công ty, BFLA nhân viên gọi API rút tiền, Mass Assignment tự gửi `role: "admin"`, API Key gọi vượt Scope)',
    ],
    sampleSolution: '1) Bảng RBAC Multi-tenant & Quy ước Permission:\n- 4 bảng: `permissions(id, code)`, `roles(id, tenant_id, name)`, `role_permissions(role_id, permission_id)`, `user_roles(user_id, role_id, tenant_id)`.\n- 8 Permission chuẩn `resource:action`: `orders:create`, `orders:read`, `orders:refund`, `inventory:edit`, `reports:view`, `finance:approve`, `staff:manage`, `apikeys:manage`.\n- Code Backend chỉ kiểm tra `requirePermission("orders:refund")`, tuyệt đối không hardcode tên Role.\n\n2) Chống IDOR 2 tầng & 2 Quy tắc ABAC:\n- Tầng 1 (Application Repository): Mọi truy vấn bắt buộc lấy `tenant_id` và `allowed_branch_ids` từ `req.auth` (JWT/Session đã verify), ép `WHERE tenant_id = $1`.\n- Tầng 2 (Database): Bật PostgreSQL RLS (`USING (tenant_id = current_setting(\'app.current_tenant_id\', true)::uuid)`) làm lưới an toàn nếu dev quên viết `WHERE`.\n- Quy tắc ABAC 1 (Phạm vi chi nhánh): Quản lý chi nhánh chỉ đọc/sửa đơn thỏa `order.branch_id IN req.auth.allowed_branch_ids`.\n- Quy tắc ABAC 2 (Duyệt hoàn tiền/phiếu chi): Yêu cầu `hasPermission("orders:refund") AND (order.amount <= 2_000_000 OR req.auth.isOwner) AND order.created_by !== req.auth.userId` (chống tự tạo tự duyệt!).\n\n3) Bảng `api_keys` & Zero-Downtime Rotation:\n- Schema: `api_keys(id, tenant_id, name, key_prefix, key_hint, key_hash UNIQUE, scopes_json, ip_allowlist, rate_limit_rpm, expires_at, last_used_at, revoked_at)`.\n- Đối tác giao hàng chỉ nhận scope tối thiểu `["orders:read", "shipping:update"]`, key tiền tố `chain_live_` 256-bit, lưu băm `SHA-256`.\n- Quy trình Rotation không downtime: (a) Sinh Key #2 song song → (b) Đối tác cập nhật Key #2 lên môi trường Production → (c) Theo dõi cột `last_used_at` của Key #1 ngừng cập nhật sau 24h → (d) Đặt `revoked_at = NOW()` để vô hiệu hóa Key #1.\n\n4) 4 Security Test Cases tự động trong CI/CD:\n- Test IDOR: User thuộc Tenant A gọi `GET /api/orders/{order_of_tenant_B}` → bắt buộc trả `404`.\n- Test BFLA: Tài khoản Thu ngân gọi `POST /api/apikeys` → bắt buộc trả `403`.\n- Test Mass Assignment: Nhân viên gửi `PATCH /api/users/me` với `{"role":"owner"}` → DB không đổi `role`.\n- Test API Key Scope: Key đối tác giao hàng (chỉ có `orders:read`) gọi `POST /api/orders/123/refund` → bắt buộc trả `403`.',
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Trong thiết kế phản hồi chống IDOR khi User A cố truy cập `GET /api/invoices/999` (thuộc về User B), bạn trả về `403 Forbidden` hay `404 Not Found`? Hãy giải thích sự đánh đổi.',
      expectedPoints: 'Nếu trả **`403 Forbidden`**, kẻ tấn công biết chắc chắn rằng *hóa đơn `#999` CÓ TỒN TẠI* trong hệ thống (lỗ hổng rò rỉ thông tin tồn tại — Existence Oracle). Trả **`404 Not Found`** giấu hoàn toàn sự tồn tại của tài nguyên riêng tư (giống cách GitHub trả `404` khi bạn mở URL một Private Repo không thuộc về mình!). Ngược lại, trong ứng dụng nội bộ nơi danh sách tài nguyên là công khai với mọi nhân viên, trả `403` giúp nhân viên hiểu rõ họ cần xin cấp quyền thay vì tưởng dữ liệu bị xóa nhầm.',
    },
    {
      role: 'Security Lead',
      question: 'Tại sao nhiều nền tảng SaaS lớn lại chọn bật **PostgreSQL Row-Level Security (RLS)** thay vì chỉ tin tưởng lập trình viên nhớ viết `WHERE tenant_id = ?` ở từng câu truy vấn? Và cần lưu ý rủi ro gì khi dùng RLS với Connection Pooler (như PgBouncer)?',
      expectedPoints: 'Lợi ích cốt lõi của RLS là **Defense in Depth**: chỉ cần 1 lập trình viên quên viết `AND tenant_id = ?` ở 1 trong 200 API là xảy ra thảm họa IDOR lộ dữ liệu chéo giữa các khách hàng; RLS ép điều kiện cô lập ngay trong Database Engine nên không bao giờ trả nhầm dữ liệu Tenant khác. Tuy nhiên khi chạy qua **Connection Pooler (PgBouncer ở chế độ Transaction Pooling)**, bắt buộc phải dùng `SET LOCAL app.current_tenant_id = ...` bên trong transaction (tự động xóa sạch khi kết thúc transaction!) — nếu dùng `SET` ở cấp Session sẽ bị rò rỉ ngữ cảnh Tenant sang request tiếp theo dùng lại kết nối đó!',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Hệ thống của bạn nhận 15.000 API request/giây từ hàng trăm đối tác B2B dùng API Key. Nếu mỗi request đều phải truy vấn bảng `api_keys` trong PostgreSQL để xác minh hash + scope và cập nhật cột `last_used_at`, Database sẽ quá tải nặng. Bạn tối ưu kiến trúc xác thực API Key này thế nào để vừa nhanh vừa thu hồi khóa tức thì khi bị lộ?',
      expectedPoints: 'Tách rõ luồng đọc và ghi: (1) **Cache xác minh (Read Path):** Lưu `sha256(api_key) → {tenant_id, scopes, ip_allowlist, status}` trên **Redis** (hoặc In-memory cache ngắn 30s kèm Redis Pub/Sub invalidation). Khi đối tác bấm "Revoke Key", phát sự kiện Pub/Sub xóa cache ngay lập tức (< 100 ms toàn cụm) để thu hồi tức thì! (2) **Ghi bất đồng bộ `last_used_at` (Write Path):** TUYỆT ĐỐI không `UPDATE api_keys SET last_used_at = NOW()` đồng bộ trên mỗi request (gây khóa dòng DB nặng); chỉ ghi nhận timestamp trên Redis và chạy background worker gom cập nhật xuống PostgreSQL mỗi 1–5 phút/lần!',
    },
  ],
};
