import type { Lesson } from '../../types';

export const m2_02_methods: Lesson = {
  slug: 'm2-02-methods',
  module: 2,
  order: 2,
  code: '2.2',
  title: 'Methods & ý nghĩa (GET, POST, PUT, PATCH, DELETE)',
  subtitle: 'Hiểu sâu bản chất Safe (an toàn) và Idempotent (lũy đẳng) — lý do sống còn khiến kỹ sư không bao giờ dùng GET để xóa dữ liệu hay tự động retry POST chuyển tiền.',
  minutes: 20,
  level: 'beginner',
  simulator: 'http-builder',
  practicalGoal: {
    goal: 'Chọn chính xác HTTP Method cho mọi API, hiểu sâu hai tính chất Safe và Idempotent để tránh mất dữ liệu do trình duyệt prefetch và ngăn chặn thảm họa trừ tiền 2 lần khi mạng chập chờn.',
    applications: [
      {
        situation: 'Thiết kế bộ API REST chuẩn cho tính năng Giỏ hàng, Hồ sơ, Quản lý đơn hàng',
        howYouUseIt: 'Dùng đúng bộ động từ `GET` (đọc), `POST` (tạo mới), `PUT` (ghi đè trọn bộ), `PATCH` (sửa 1 trường), `DELETE` (xóa) thay vì nhồi nhét mọi thứ vào `POST /doAction`.',
      },
      {
        situation: 'Cấu hình cơ chế tự động thử lại (Auto-Retry) khi app mobile mất mạng 4G',
        howYouUseIt: 'Chỉ tự động retry các lệnh **Idempotent** (`GET`, `PUT`, `DELETE`); tuyệt đối không tự retry `POST` trừ khi có đính kèm header **`Idempotency-Key`**.',
      },
      {
        situation: 'Review code bảo mật và kiểm thử QA cho các nút Hủy đơn / Xóa tài khoản',
        howYouUseIt: 'Bắt ngay lỗi chết người nếu thấy nút xóa/duyệt dùng thẻ `<a href="/delete?id=5">` (phương thức `GET`), ép đổi sang `POST`/`DELETE` kèm cơ chế chống CSRF.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'API Architect', 'QA / Security Tester'],
  },
  outcomes: [
    'Phân biệt rạch ròi ngữ nghĩa, khả năng cache và Request Body của 7 HTTP Methods chuẩn RFC 9110 (`GET`, `HEAD`, `OPTIONS`, `POST`, `PUT`, `PATCH`, `DELETE`)',
    'Giải thích chính xác hai tính chất vàng **Safe** (an toàn) và **Idempotent** (lũy đẳng) cùng tác động tới CDN, Bot và Retry',
    'Phân biệt đúng giữa `PUT` (thay thế toàn bộ tài nguyên) và `PATCH` (cập nhật cục bộ một phần — và khi nào `PATCH` không lũy đẳng)',
    'Áp dụng `Idempotency-Key` để biến `POST` thanh toán/đặt hàng thành thao tác an toàn trước lỗi bấm đúp và rớt mạng',
  ],
  nodes: [
    { id: 'app', kind: 'browser', label: 'App Shopee', sublabel: 'Chọn đúng Method', x: 155, y: 230 },
    { id: 'cdn', kind: 'cdn', label: 'CDN / Proxy', sublabel: 'Cache & Prefetch GET', x: 400, y: 120 },
    { id: 'api', kind: 'server', label: 'API Giỏ hàng', sublabel: '/cart/items', x: 565, y: 270 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'Trạng thái dữ liệu', x: 845, y: 230 },
  ],
  edges: [
    { from: 'app', to: 'cdn', label: 'Cache / Prefetch', dashed: true },
    { from: 'cdn', to: 'api', label: 'Chuyển tiếp', dashed: true },
    { from: 'app', to: 'api', label: 'HTTP Method' },
    { from: 'api', to: 'db', label: 'SELECT / INSERT / UPDATE' },
  ],
  steps: [
    {
      title: 'Bước 1: Cùng 1 đường dẫn `/cart/items` — làm sao Server biết bạn muốn làm gì?',
      shortTitle: 'Cần động từ',
      phase: 'problem',
      body: 'Nếu mọi yêu cầu đều chỉ gõ chung một địa chỉ `/cart/items`, Server không thể đoán bạn đang muốn **xem** giỏ hàng, **thêm** món mới, **sửa** số lượng hay **xóa** sạch giỏ. Thay vì đẻ ra hàng chục đường dẫn lộn xộn như `/xemGioHang`, `/xoaGioHang`, chuẩn HTTP gắn thêm **động từ (Method)** ngay đầu Request Line.',
      visibleNodes: ['app', 'api', 'db'],
      highlight: ['api'],
      packets: [{ from: 'app', to: 'api', type: 'error', label: '??? /cart/items' }],
      metrics: { 'Tài nguyên': '/cart/items', 'Thiếu': 'Động từ (HTTP Method)' },
    },
    {
      title: 'Bước 2: `GET` — chỉ đọc dữ liệu, vừa Safe (an toàn) vừa Idempotent (lũy đẳng)',
      shortTitle: 'GET (Safe)',
      phase: 'solution',
      body: '`GET /cart/items` chỉ dùng để **lấy dữ liệu**, tuyệt đối không làm thay đổi Database. Vì có tính **Safe** (an toàn — gọi 100 lần cũng không đổi trạng thái server), trình duyệt, Googlebot và **CDN** được phép thoải mái **lưu Cache** và **tự tải trước (Prefetch)** khi bạn chưa kịp bấm chuột!',
      visibleNodes: ['app', 'cdn', 'api', 'db'],
      highlight: ['cdn'],
      packets: [
        { from: 'app', to: 'cdn', type: 'request', label: 'GET /products (được Cache!)' },
        { from: 'cdn', to: 'api', type: 'request', label: 'Nếu miss → hỏi API' },
        { from: 'api', to: 'db', type: 'request', label: 'SELECT * (Chỉ đọc)' },
        { from: 'api', to: 'app', type: 'response', label: '200 OK (Danh sách)' },
      ],
      metrics: { 'Safe': 'Có ✓', 'Idempotent': 'Có ✓', 'Cacheable': 'Có ✓' },
      callouts: [
        {
          kind: 'myth',
          title: 'Bẫy chết người của người mới!',
          text: 'Nếu bạn lỡ tạo link `<a href="/orders/delete?id=5">Xóa</a>` bằng `GET`, tính năng **Prefetch** của Chrome hoặc công cụ quét link chống virus sẽ âm thầm gọi link đó và **xóa sạch dữ liệu** dù người dùng chưa bấm!',
        },
      ],
    },
    {
      title: 'Bước 3: `HEAD` & `OPTIONS` — hai trợ thủ "hỏi thăm trước" siêu nhẹ cũng là Safe',
      shortTitle: 'HEAD & OPT',
      phase: 'solution',
      body: '`HEAD` giống hệt `GET` nhưng Server chỉ trả **Status Line + Headers mà KHÔNG gửi Body** — cực kỳ hữu ích khi muốn kiểm tra file 4 GB có tồn tại không và nặng bao nhiêu (`Content-Length`) mà không tốn băng thông tải về. Còn `OPTIONS` dùng để hỏi trước Server hỗ trợ Method nào (trình duyệt tự bắn trong bước CORS Preflight).',
      visibleNodes: ['app', 'api'],
      highlight: ['app', 'api'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'HEAD /video-4gb.mp4' },
        { from: 'api', to: 'app', type: 'response', label: '200 OK (Content-Length: 4GB, Body rỗng)' },
      ],
      metrics: { 'HEAD Body': '0 byte', 'OPTIONS': 'CORS Preflight' },
    },
    {
      title: 'Bước 4: `POST` — tạo mới tài nguyên, KHÔNG Safe và KHÔNG Idempotent!',
      shortTitle: 'POST tạo mới',
      phase: 'problem',
      body: '`POST /orders` dùng để **tạo mới** bản ghi (đặt đơn, đăng bình luận, chuyển tiền). Vì mỗi lần gửi lên đều tạo ra một bản ghi mới tinh, nếu mạng 4G lag làm bạn sốt ruột bấm nút "Đặt hàng" 2 lần, Server sẽ tạo ra **2 đơn hàng khác nhau**! Đó gọi là **KHÔNG Idempotent**.',
      visibleNodes: ['app', 'api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'POST /orders (Lần 1)' },
        { from: 'app', to: 'api', type: 'request', label: 'POST /orders (Lần 2)' },
        { from: 'api', to: 'db', type: 'error', label: 'INSERT × 2 → Trùng 2 đơn!' },
      ],
      metrics: { 'Safe': 'Không ✕', 'Idempotent': 'Không ✕', 'Status chuẩn': '201 Created' },
      callouts: [
        {
          kind: 'key',
          text: 'Chính vì `POST` KHÔNG lũy đẳng, Load Balancer và trình duyệt **không bao giờ dám tự động retry `POST`** khi rớt mạng giữa chừng!',
        },
      ],
    },
    {
      title: 'Bước 5: `PUT` — thay thế trọn bộ tài nguyên tại 1 URL cụ thể (Idempotent)',
      shortTitle: 'PUT ghi đè',
      phase: 'solution',
      body: '`PUT /cart/items/5` mang nghĩa: **"Lấy nguyên bộ dữ liệu mới tôi gửi đây, ghi đè sạch lên món #5"** (nếu gửi thiếu trường `note` thì `note` sẽ bị xóa về rỗng!). Gửi đúng bản tin `PUT` đó 1 lần hay 10 lần liên tiếp, trạng thái cuối của món #5 trong Database vẫn **giống hệt nhau** → `PUT` có tính **Idempotent**!',
      visibleNodes: ['app', 'api', 'db'],
      highlight: ['api', 'db'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'PUT /cart/items/5 {name, qty:3, note:""}' },
        { from: 'api', to: 'db', type: 'event', label: 'Ghi đè toàn bộ dòng #5' },
        { from: 'api', to: 'app', type: 'response', label: '200 OK' },
      ],
      metrics: { 'Hành vi': 'Ghi đè toàn bộ', 'Idempotent': 'Có ✓' },
    },
    {
      title: 'Bước 6: `PATCH` — chỉ vá/sửa đúng 1 vài trường nhỏ mà không đụng phần còn lại',
      shortTitle: 'PATCH sửa nhỏ',
      phase: 'solution',
      body: 'Nếu hồ sơ khách hàng có 30 trường thông tin mà bạn chỉ muốn đổi mỗi **số lượng** từ 2 thành 3, gửi lại cả 30 trường bằng `PUT` rất thừa thãi. `PATCH /cart/items/5` với body `{"qty": 3}` chỉ sửa đúng trường `qty` và giữ nguyên 29 trường kia. Lưu ý: `PATCH` **có thể không Idempotent** nếu bạn gửi phép cộng dồn như `{"addQty": 1}`!',
      visibleNodes: ['app', 'api', 'db'],
      highlight: ['app', 'api'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'PATCH /cart/items/5 {"qty":3}' },
        { from: 'api', to: 'db', type: 'event', label: 'UPDATE qty = 3 (giữ trường khác)' },
        { from: 'api', to: 'app', type: 'response', label: '200 OK' },
      ],
      metrics: { 'Hành vi': 'Cập nhật 1 phần', 'Idempotent': 'Tùy thiết kế' },
    },
    {
      title: 'Bước 7: `DELETE` — xóa tài nguyên, và tại sao nó vẫn là Idempotent?',
      shortTitle: 'DELETE xóa',
      phase: 'solution',
      body: '`DELETE /cart/items/5` xóa món #5 và thường trả về `204 No Content`. Nhiều người thắc mắc: *"Lần 1 trả `204`, lần 2 gọi lại trả `404` (mã khác nhau), sao vẫn gọi là Idempotent?"* Bởi vì **Idempotent xét trên trạng thái cuối của Server**, không phải Status Code: sau 1 lần xóa hay 5 lần xóa, món #5 đều **không còn tồn tại như nhau**!',
      visibleNodes: ['app', 'api', 'db'],
      highlight: ['db'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'DELETE /cart/items/5' },
        { from: 'api', to: 'db', type: 'event', label: 'DELETE WHERE id = 5' },
        { from: 'api', to: 'app', type: 'response', label: '204 No Content (Body rỗng)' },
      ],
      metrics: { 'Idempotent': 'Có ✓', 'Status chuẩn': '204 No Content' },
      callouts: [
        {
          kind: 'good',
          text: 'Hiểu rõ câu *"Idempotent xét trên trạng thái tài nguyên phía Server, không bắt buộc Status Code mọi lần gọi phải giống hệt nhau"* là điểm cộng cực lớn khi phỏng vấn Backend!',
        },
      ],
    },
    {
      title: 'Bước 8: Bảo vệ `POST` thanh toán bằng chìa khóa vàng `Idempotency-Key`',
      shortTitle: 'Idempotency',
      phase: 'solution',
      body: 'Trong thực tế, API thanh toán `POST /payments` bắt buộc phải dùng `POST`, nhưng mạng 4G rớt đúng lúc server đang trả kết quả thì sao? App mobile sinh 1 mã ngẫu nhiên duy nhất cho mỗi lần bấm nút, gửi trong header **`Idempotency-Key: pay-8f91a2`**. Nếu App gửi lại cùng key đó, Server thấy đã xử lý rồi thì trả lại biên lai cũ — **tuyệt đối không trừ tiền lần 2!**',
      visibleNodes: ['app', 'api', 'db'],
      highlight: ['app', 'api', 'db'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'POST /payments + Idempotency-Key: k1' },
        { from: 'api', to: 'db', type: 'event', label: 'Kiểm tra key k1 → Đã trả rồi!' },
        { from: 'api', to: 'app', type: 'response', label: '200 OK (Biên lai cũ, không trừ đúp)' },
      ],
      metrics: { 'Header chuẩn': 'Idempotency-Key', 'Ứng dụng': 'Stripe, MoMo, VNPay' },
      callouts: [
        {
          kind: 'changed',
          text: 'Nhờ `Idempotency-Key`, đội thanh toán biến một thao tác `POST` nguy hiểm thành thao tác có thể **Retry an toàn 100%** khi mạng chập chờn!',
        },
      ],
    },
    {
      title: 'Bước 9: Tóm tắt bảng vàng HTTP Methods',
      shortTitle: 'Tóm tắt 2.2',
      phase: 'recap',
      body: 'Dùng đúng HTTP Method không phải để "làm đẹp hồ sơ": toàn bộ hạ tầng Internet (Chrome Prefetch, Googlebot, Cloudflare CDN, Load Balancer Auto-Retry) đều vận hành dựa trên hợp đồng **Safe** và **Idempotent** này. Nắm chắc bài 2.2, sang bài 2.3 ta sẽ giải mã toàn bộ 5 nhóm **Status Codes** (1xx–5xx)!',
      visibleNodes: ['app', 'cdn', 'api', 'db'],
      packets: [
        { from: 'app', to: 'api', type: 'request', label: 'GET / POST / PUT / PATCH / DELETE' },
        { from: 'api', to: 'app', type: 'response', label: 'Đúng ngữ nghĩa RFC 9110' },
      ],
      metrics: { 'Quy tắc số 1': 'Không dùng GET để ghi/xóa!', 'Bài tiếp': '2.3 Status Codes' },
    },
  ],
  theory: {
    intro:
      'Rất nhiều lập trình viên mới học nghĩ HTTP Method chỉ là cái nhãn đặt cho vui, nên dùng `POST` cho tất cả mọi thứ hoặc tệ hơn là dùng `GET` để xóa bài viết cho gọn. Thực chất, **HTTP Methods là bản hợp đồng kỹ thuật toàn cầu** giữa trình duyệt, CDN, công cụ tìm kiếm và máy chủ — hiểu sâu **Safe** và **Idempotent** giúp bạn thiết kế API an toàn và ngăn chặn những sự cố mất dữ liệu hay trừ tiền đúp ngoài đời thật.',
    beginnerAnalogy: {
      headline: 'Hiểu `Safe` & `Idempotent` qua nút bấm thang máy, thực đơn và quán trà sữa!',
      story:
        'Hãy hình dung 4 tình huống cực kỳ quen thuộc mỗi ngày:\n1) **Cầm thực đơn đọc giá (`GET` — Safe + Idempotent):** Bạn đọc thực đơn 1 lần hay 100 lần cũng chẳng có nồi cơm hay ly nước nào trong bếp bị thay đổi. Vì hoàn toàn vô hại (**Safe**), quán in sẵn bản sao dán ngay ngoài cửa (**CDN Cache**) cho khách tự xem cho nhanh!\n2) **Bấm nút gọi thang máy tầng 5 (`PUT` / `DELETE` — Idempotent nhưng KHÔNG Safe):** Bấm nút làm thay đổi trạng thái thang máy (nên không phải Safe), nhưng bạn bấm 1 lần hay sốt ruột bấm liên tiếp 15 lần, kết quả cuối cùng vẫn y hệt: **thang máy chỉ tới tầng 5 đúng 1 lần!**\n3) **Bấm nút "Đặt 1 ly trà sữa" (`POST` — KHÔNG Safe, KHÔNG Idempotent):** Bạn bấm 1 lần ra 1 ly; mạng lag bạn bấm thêm 2 lần nữa thì quán pha luôn **3 ly và tính tiền 3 ly**!\n4) **Phân biệt `PUT` vs `PATCH` khi sửa hồ sơ nhân sự:** Đổi số điện thoại bằng **`PUT`** giống như **xé bỏ tờ sơ yếu lý lịch cũ và nộp lại cả tờ mới đầy đủ** (nếu bạn quên điền mục Email thì Email bị xóa trắng!). Còn **`PATCH`** giống như **cầm bút sửa đúng duy nhất dòng số điện thoại**, mọi dòng khác giữ nguyên vẹn.',
      mapping: [
        {
          realLife: 'Đọc thực đơn không chạm vào bếp',
          techConcept: '`GET` / `HEAD` (Safe + Idempotent)',
          meaning: 'Chỉ đọc dữ liệu, không gây tác dụng phụ nên được phép cache và prefetch thoải mái.',
        },
        {
          realLife: 'Đặt thêm 1 ly trà sữa mới (bấm 3 lần ra 3 ly)',
          techConcept: '`POST` (Không Safe, Không Idempotent)',
          meaning: 'Tạo tài nguyên mới; gửi lặp sẽ sinh dữ liệu trùng nếu thiếu `Idempotency-Key`.',
        },
        {
          realLife: 'Bấm nút tầng 5 nhiều lần / nộp lại cả tờ hồ sơ mới',
          techConcept: '`PUT` (Không Safe, Có Idempotent)',
          meaning: 'Thay thế toàn bộ tài nguyên tại URL đích; gọi lặp lại cùng payload cho kết quả y hệt.',
        },
        {
          realLife: 'Dùng bút sửa đúng 1 dòng SĐT trên hồ sơ cũ',
          techConcept: '`PATCH` (Cập nhật một phần)',
          meaning: 'Gửi ít dữ liệu hơn `PUT`; chỉ Idempotent nếu dùng phép gán tuyệt đối.',
        },
        {
          realLife: 'Xóa tên khỏi danh sách (xóa 1 lần hay 5 lần đều không còn tên)',
          techConcept: '`DELETE` (Không Safe, Có Idempotent)',
          meaning: 'Trạng thái cuối trên server sau lần 1 hay lần N đều giống hệt nhau: tài nguyên đã bị xóa.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Bảng vàng 7 HTTP Methods chuẩn RFC 9110',
        paragraphs: [
          'Chuẩn **RFC 9110 Section 9** định nghĩa rõ ngữ nghĩa và 3 đặc tính hạ tầng (**Safe**, **Idempotent**, **Cacheable**) cho từng Method. Thuộc lòng bảng này giúp bạn tránh tới 90% lỗi thiết kế API và cấu hình hạ tầng:',
        ],
        table: {
          headers: ['Method', 'Mục đích chuẩn', 'Safe?', 'Idempotent?', 'Cacheable?', 'Request Body?'],
          rows: [
            ['`GET`', 'Đọc/lấy biểu diễn tài nguyên', 'Có ✓', 'Có ✓', 'Có ✓', 'Không dùng'],
            ['`HEAD`', 'Giống `GET` nhưng chỉ lấy Headers (Body rỗng)', 'Có ✓', 'Có ✓', 'Có ✓', 'Không dùng'],
            ['`OPTIONS`', 'Hỏi khả năng hỗ trợ & CORS Preflight', 'Có ✓', 'Có ✓', 'Không', 'Không dùng'],
            ['`POST`', 'Tạo tài nguyên mới hoặc kích hoạt xử lý nghiệp vụ', 'Không ✕', 'Không ✕', 'Hiếm khi', 'Có ✓'],
            ['`PUT`', 'Thay thế toàn bộ tài nguyên (hoặc tạo mới ở URL xác định)', 'Không ✕', 'Có ✓', 'Không', 'Có ✓'],
            ['`PATCH`', 'Cập nhật một phần tài nguyên (RFC 5789)', 'Không ✕', 'Tùy cách viết', 'Không', 'Có ✓'],
            ['`DELETE`', 'Xóa tài nguyên tại URL đích', 'Không ✕', 'Có ✓', 'Không', 'Thường không'],
          ],
        },
      },
      {
        heading: '2. Phân tích sâu 2 khái niệm cốt lõi: Safe vs Idempotent',
        paragraphs: [
          'Người mới rất hay đánh đồng **Safe** và **Idempotent**, nhưng đây là 2 vòng tròn lồng nhau rõ rệt: **mọi Method Safe đều là Idempotent, nhưng ngược lại thì KHÔNG!**',
        ],
        bullets: [
          '**Safe (An toàn — chỉ đọc):** Một Method là Safe nếu client **không yêu cầu và không kỳ vọng** bất kỳ sự thay đổi trạng thái nào trên server. (Server vẫn có thể ghi dòng log truy cập hay tăng bộ đếm lượt xem — điều đó không vi phạm Safe vì client không yêu cầu sửa đổi dữ liệu nghiệp vụ). Vì Safe, trình duyệt, CDN và crawler thoải mái gọi tự động mà không cần hỏi ý kiến người dùng.',
          '**Idempotent (Lũy đẳng — gọi N lần như 1 lần):** Xuất phát từ toán học `f(f(x)) = f(x)`. Thực thi cùng một request 1 lần hay 10 lần liên tiếp đều để lại **cùng một trạng thái tài nguyên trên server**. Điểm cực hay: `PUT` và `DELETE` **không phải Safe** (chúng làm thay đổi/xóa dữ liệu), nhưng chúng **là Idempotent** nên hệ thống mạng có thể tự động gửi lại (retry) nếu không chắc gói tin đầu đã tới server hay chưa!',
        ],
      },
      {
        heading: '3. So sánh thực chiến `PUT` vs `PATCH` qua bản tin HTTP thô',
        paragraphs: [
          'Giả sử trong Database đang có người dùng `#7`: `{"id": 7, "name": "Minh An", "phone": "0901111111", "email": "an@shop.vn"}`. Hãy xem sự khác biệt rõ rệt khi bạn muốn đổi số điện thoại sang `0989999999`:',
        ],
        code: {
          language: 'http',
          caption: 'So sánh trực tiếp PUT (thay toàn bộ) và PATCH (chỉ sửa 1 trường)',
          content: `=== CÁCH 1: DÙNG PUT (Phải gửi đủ mọi trường!) ===
PUT /api/users/7 HTTP/1.1
Host: api.shop.vn
Content-Type: application/json

{"name": "Minh An", "phone": "0989999999", "email": "an@shop.vn"}
# Lưu ý: Nếu bạn chỉ gửi {"phone": "0989999999"} bằng PUT,
# chuẩn RFC coi như bạn muốn xóa trắng name và email!

=== CÁCH 2: DÙNG PATCH (Chỉ gửi đúng trường thay đổi) ===
PATCH /api/users/7 HTTP/1.1
Host: api.shop.vn
Content-Type: application/merge-patch+json

{"phone": "0989999999"}
# Server chỉ cập nhật phone; giữ nguyên name và email cũ!`,
        },
        bullets: [
          '**Khi nào `PATCH` KHÔNG Idempotent?** Nếu body là `{"phone": "0989999999"}` (gán giá trị tuyệt đối) thì gọi 5 lần kết quả vẫn là `0989999999` → Idempotent. Nhưng nếu body là `{"op": "increment", "field": "points", "by": 100}` (cộng thêm 100 điểm) thì gọi 2 lần cộng thành 200 điểm → **KHÔNG Idempotent**!',
        ],
      },
      {
        heading: '4. Khi nào dùng `POST` cho hành động đặc biệt & kỹ thuật `Idempotency-Key`',
        paragraphs: [
          'Trong đời thực, không phải nghiệp vụ nào cũng vừa khít 4 khung CRUD (Create-Read-Update-Delete). Ví dụ: **Chuyển tiền**, **Gửi mã OTP**, **Tìm kiếm phức tạp với 20 bộ lọc JSON**, hay **Kích hoạt xuất file báo cáo Excel**. Với các hành động này, dùng `POST` (ví dụ `POST /api/transfers`, `POST /api/orders/99/cancel`) là hoàn toàn đúng chuẩn RFC 9110.',
          'Tuy nhiên, vì `POST` không tự động lũy đẳng, mọi API tài chính hoặc tạo đơn quan trọng ở môi trường Production (như Stripe, PayPal, MoMo, VNPay) đều áp dụng mẫu **`Idempotency-Key`**: mỗi lần người dùng bấm nút xác nhận, Client sinh 1 chuỗi UUID v4 (ví dụ `Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000`) và giữ nguyên mã đó nếu phải retry do rớt mạng.',
          'Server lưu khóa này vào Redis/DB với cơ chế khóa nguyên tử (atomic lock): lần đầu thấy key thì xử lý và lưu kết quả; nếu nhận lại cùng key trong 24 giờ, trả thẳng kết quả đã lưu mà không thực hiện lại nghiệp vụ!',
        ],
      },
      {
        heading: '5. Quy trình từng bước ánh xạ thao tác màn hình sang HTTP Method & quy tắc chống bấm đúp',
        paragraphs: [
          'Khi thiết kế màn hình mới hoặc rà soát đặc tả tính năng, câu hỏi cốt lõi luôn là: *"Nút bấm này phải gọi HTTP Method nào, và nếu khách bấm đúp hoặc rớt mạng 4G thì hệ thống có sinh dữ liệu trùng hay mất dữ liệu không?"* Hãy áp dụng quy trình 4 bước dưới đây cho mọi tương tác người dùng.',
          '**Bước 1 — Tách biệt Đọc vs Ghi:** Mọi thao tác xem danh sách, tìm kiếm, lọc bảng giá hay mở chi tiết đều chỉ đọc dữ liệu → luôn dùng `GET` (chỉ dùng `POST /.../search` khi bộ lọc quá dài vượt giới hạn URL). **Bước 2 — Tạo mới hay kích hoạt nghiệp vụ:** Đặt đơn, chuyển tiền, hủy đơn → dùng `POST`.',
          '**Bước 3 — Chọn `PUT` hay `PATCH` khi cập nhật:** Chỉ chọn `PUT` khi biểu mẫu gửi lại đầy đủ 100% trường để thay thế trọn bộ tài nguyên. Nếu màn hình chỉ cho sửa 1–2 trường (đổi SĐT, đổi trạng thái, cập nhật địa chỉ mặc định) → chọn `PATCH` để tránh lỡ tay xóa trắng các trường không gửi lên.',
          '**Bước 4 — Chốt quy tắc bấm đúp & Retry:** `GET`, `PUT`, `DELETE` có tính Idempotent nên hạ tầng có thể retry an toàn. Riêng mọi nút `POST` liên quan tiền bạc hoặc tồn kho bắt buộc khóa 2 lớp: vô hiệu hóa nút trên UI trong lúc gửi **VÀ** đính kèm `Idempotency-Key` để Backend chống trùng tuyệt đối.',
        ],
        table: {
          headers: ['Thao tác người dùng trên màn hình', 'Method & Endpoint chuẩn', 'Tính chất & Trạng thái', 'Quy tắc bấm đúp / Auto-Retry'],
          rows: [
            ['**Tìm kiếm / Lọc danh sách sản phẩm**', '`GET /v1/products?q=ao&page=1`', 'Safe + Idempotent (Chỉ đọc)', 'Cho phép CDN/Browser cache và tự động retry ngay khi mạng chập chờn.'],
            ['**Đặt đơn hàng / Chuyển khoản**', '`POST /v1/orders` · `POST /v1/transfers`', 'Không Safe · Không Idempotent', 'Disable nút trên UI + bắt buộc gửi `Idempotency-Key` (UUID v4) giữ nguyên khi retry.'],
            ['**Lưu lại toàn bộ hồ sơ cá nhân**', '`PUT /v1/users/{id}/profile`', 'Idempotent (Ghi đè trọn bộ)', 'Có thể retry cùng payload; Client bắt buộc gửi đủ mọi trường kể cả trường không sửa.'],
            ['**Đổi riêng SĐT / Cập nhật 1 trường**', '`PATCH /v1/users/{id}` (`{"phone":"..."}`)', 'Cập nhật cục bộ (1 phần)', 'Chỉ an toàn khi gán giá trị tuyệt đối; tránh gửi phép cộng dồn (`+1`) không lũy đẳng.'],
            ['**Xóa món khỏi giỏ / Xóa bản nháp**', '`DELETE /v1/cart/items/{id}`', 'Idempotent (Xóa tài nguyên)', 'Bấm đúp hoặc retry an toàn: lần 1 trả `204`, lần 2 trả `404` nhưng trạng thái cuối như nhau.'],
            ['**Hủy đơn hàng đã đặt (giữ lịch sử)**', '`POST /v1/orders/{id}/cancel`', 'Chuyển trạng thái sang `CANCELLED`', 'Dùng `Idempotency-Key` + kiểm tra state trên Server (đã hủy rồi thì trả `200`/`409`, không hoàn tiền 2 lần).'],
          ],
        },
        code: {
          language: 'json',
          caption: 'So sánh bẫy xóa trắng dữ liệu của PUT thiếu trường vs PATCH cập nhật cục bộ an toàn',
          content: `// === DỮ LIỆU GỐC TRONG DATABASE (user #42) ===
{
  "id": 42,
  "fullName": "Tran Minh An",
  "email": "an@shop.vn",
  "phone": "0901111111",
  "tier": "GOLD"
}

// === TÌNH HUỐNG A (LỖI NGUY HIỂM): Gửi PUT /v1/users/42 nhưng thiếu trường ===
// Request Body gửi lên:
{
  "phone": "0989999999"
}
// Kết quả trong Database sau PUT (fullName, email, tier bị XÓA TRẮNG!):
{
  "id": 42,
  "fullName": null,
  "email": null,
  "phone": "0989999999",
  "tier": null
}

// === TÌNH HUỐNG B (AN TOÀN): Gửi PATCH /v1/users/42 đúng trường cần đổi ===
// Request Body gửi lên:
{
  "phone": "0989999999"
}
// Kết quả trong Database sau PATCH (chỉ đổi phone, giữ nguyên 100% trường cũ!):
{
  "id": 42,
  "fullName": "Tran Minh An",
  "email": "an@shop.vn",
  "phone": "0989999999",
  "tier": "GOLD"
}`,
        },
        bullets: [
          '**Vì sao Hủy đơn dùng `POST /v1/orders/{id}/cancel` thay vì `DELETE /v1/orders/{id}`?** Trong hệ thống thương mại và tài chính, đơn hàng đã phát sinh không bao giờ được xóa mất dấu khỏi sổ cái đối soát — hủy đơn thực chất là một hành động chuyển trạng thái kèm hoàn kho/hoàn tiền có lịch sử kiểm toán.',
          '**Không bao giờ chỉ khóa nút bấm ở Frontend:** Người dùng có thể mở 2 tab cùng lúc hoặc mạng 4G tự gửi lại gói tin ở tầng ứng dụng — chỉ có `Idempotency-Key` kết hợp kiểm tra phía Server mới bảo vệ giao dịch 100%.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa dùng `GET /admin/posts/delete?id=12` để xóa dữ liệu!',
        scenario: 'Lập trình viên tạo danh sách bài viết trong trang quản trị với nút xóa là thẻ link `<a href="/admin/posts/delete?id=12">Xóa</a>` (mặc định thẻ `<a>` luôn gửi `GET`).',
        impact: 'Chrome có tính năng **Speculative Prefetch** (tự tải trước các link trên trang để bấm cho nhanh), các phần mềm bảo mật email/doanh nghiệp tự quét mọi link `GET` để kiểm tra mã độc, hoặc Googlebot bò qua → **hàng trăm bài viết và tài khoản bị xóa sạch trong tích tắc** mà quản trị viên chưa hề bấm nút!',
        mitigation: 'TUYỆT ĐỐI không bao giờ để `GET` thay đổi bất kỳ dữ liệu nào trên server. Mọi thao tác tạo/sửa/xóa/hủy bắt buộc dùng `POST`, `PUT`, `PATCH` hoặc `DELETE` kèm bảo vệ CSRF.',
      },
      {
        title: 'Form HTML thuần (`<form>`) chỉ hỗ trợ `GET` và `POST`!',
        scenario: 'Người mới viết `<form method="DELETE" action="/items/5">` trong HTML thuần và thắc mắc sao trình duyệt lại gửi lệnh `GET` thay vì `DELETE`.',
        impact: 'Theo chuẩn HTML5, thuộc tính `method` của thẻ `<form>` chỉ hỗ trợ duy nhất `GET` và `POST` — mọi giá trị khác như `PUT`/`DELETE` bị trình duyệt âm thầm chuyển về `GET`!',
        mitigation: 'Để gửi `PUT`/`PATCH`/`DELETE` từ trình duyệt, dùng JavaScript `fetch()` hoặc kỹ thuật Method Override trên form server-side (gửi `POST` kèm trường ẩn `_method=DELETE` như Laravel/Rails).',
      },
      {
        title: 'Proxy hoặc Tường lửa doanh nghiệp chặn `PUT`/`PATCH`/`DELETE`',
        scenario: 'Một số hệ thống mạng nội bộ ngân hàng hoặc proxy cũ chỉ mở cho phép `GET` và `POST`, trả `405 Method Not Allowed` cho `PATCH`/`DELETE`.',
        impact: 'Tính năng sửa và xóa bị lỗi hoàn toàn chỉ riêng với khách hàng ngồi trong mạng văn phòng công ty đó.',
        mitigation: 'Hỗ trợ chuẩn header `X-HTTP-Method-Override: PATCH` trên API Gateway khi cần tương thích ngược với hạ tầng legacy, đồng thời trả đúng mã `405 Method Not Allowed` kèm header `Allow: GET, POST` khi endpoint không hỗ trợ method.',
      },
      {
        title: 'Trình duyệt tự bắn thêm 1 request `OPTIONS` làm gấp đôi số request trên tab Network',
        scenario: 'Frontend ở `https://shop.vn` gọi `PUT` hoặc `DELETE` sang `https://api.shop.vn`, QA thấy trong tab Network xuất hiện 2 dòng cho mỗi cú bấm nút: 1 dòng `OPTIONS` và 1 dòng `DELETE`.',
        impact: 'Nếu Backend không xử lý `OPTIONS` hoặc trả sai CORS header, lệnh `DELETE` thật sẽ bị trình duyệt chặn đứng hoàn toàn.',
        mitigation: 'Hiểu đó là **CORS Preflight** bình thường của trình duyệt đối với các method không đơn giản (`PUT`, `PATCH`, `DELETE`); cấu hình `Access-Control-Max-Age` để trình duyệt cache kết quả `OPTIONS` và giảm độ trễ.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Thiết kế URL và Method cho thao tác hủy đơn hàng',
        junior: 'Tạo endpoint `GET /api/deleteOrder?id=99` để gọi trên thanh địa chỉ trình duyệt cho nhanh.',
        senior: 'Dùng `DELETE /api/orders/99` hoặc `POST /api/orders/99/cancel` (tùy xóa cứng hay chuyển trạng thái), tuyệt đối bảo vệ tính Safe của `GET`.',
      },
      {
        topic: 'Hiểu tính Idempotent của `DELETE`',
        junior: 'Khẳng định `DELETE` KHÔNG Idempotent vì gọi lần 1 server trả `204 No Content`, gọi lần 2 server trả `404 Not Found` (phản hồi khác nhau).',
        senior: 'Phân biệt chính xác: Idempotent định nghĩa theo **trạng thái cuối của tài nguyên trên server** (sau 1 lần hay 10 lần gọi, tài nguyên đều đã biến mất như nhau), không bắt buộc status code trả về phải giống nhau.',
      },
      {
        topic: 'Xử lý nút "Thanh toán" khi khách bấm đúp hoặc mất mạng 4G',
        junior: 'Chỉ disable nút bấm ở Frontend bằng CSS/JS và hy vọng không ai gửi 2 request `POST /payments`.',
        senior: 'Kết hợp disable nút ở UI **VÀ** bắt buộc kiểm tra `Idempotency-Key` + khóa giao dịch (DB unique constraint / Redis lock) ở Backend để chống tuyệt đối trừ tiền 2 lần.',
      },
      {
        topic: 'Kiểm tra file lớn có tồn tại hay đã cập nhật chưa',
        junior: 'Gửi `GET /files/backup-2gb.zip` rồi hủy stream giữa chừng để đọc `Content-Length` và `ETag`.',
        senior: 'Dùng `HEAD /files/backup-2gb.zip` để lấy trọn vẹn `Status`, `Content-Length`, `Last-Modified`, `ETag` mà không tốn 1 byte băng thông tải Body nào.',
      },
    ],
    myths: [
      {
        myth: '`POST` bảo mật hơn `GET` vì dữ liệu nằm trong Body chứ không lộ trên thanh địa chỉ.',
        truth: 'Nếu chạy trên `http://` không mã hóa, bất kỳ ai ngồi cùng quán cà phê Wi-Fi đều đọc được Body của `POST` dễ y hệt như đọc URL của `GET`! Chỉ có **HTTPS (TLS)** mới mã hóa dữ liệu trên đường truyền. (`POST` chỉ giúp mật khẩu không bị ghi vào lịch sử trình duyệt và log URL của proxy).',
      },
      {
        myth: '`PUT` chỉ dùng để cập nhật, còn `POST` chỉ dùng để tạo mới.',
        truth: 'Theo RFC 9110, `PUT` cũng có thể **tạo mới** tài nguyên nếu Client biết trước và chỉ định chính xác URL đích (ví dụ `PUT /files/avatar-user-5.png` — gọi nhiều lần vẫn ghi đè đúng file đó nên vẫn Idempotent). Còn `POST` giao quyền sinh ID mới cho Server (`POST /orders` → Server tự sinh `/orders/8899`).',
      },
      {
        myth: '`PATCH` lúc nào cũng là Idempotent giống như `PUT`.',
        truth: 'Sai! `PATCH` chỉ Idempotent khi payload là phép gán tuyệt đối (ví dụ `{"status": "shipped"}`). Nếu `PATCH` thực hiện phép biến đổi tương đối (như cộng thêm 50.000đ vào ví hay nối thêm phần tử vào mảng), gọi 2 lần sẽ cho kết quả khác nhau!',
      },
      {
        myth: 'Nếu chỉ dùng `GET` và `POST` cho cả dự án thì không bị ảnh hưởng gì đến hạ tầng.',
        truth: 'Dùng `POST` thay cho `GET` để đọc dữ liệu khiến **CDN và Browser Cache không thể tự cache** (mất cơ hội giảm 80% tải server và tăng tốc tải trang). Ngược lại dùng `GET` thay cho `POST`/`DELETE` sẽ bị lỗi bảo mật, giới hạn độ dài URL và bị Prefetch phá hỏng dữ liệu.',
      },
    ],
    references: [
      { label: 'RFC 9110 Section 9 — HTTP Methods (Safe & Idempotent)', url: 'https://datatracker.ietf.org/doc/html/rfc9110#name-methods' },
      { label: 'MDN — HTTP request methods', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods' },
      { label: 'RFC 5789 — PATCH Method for HTTP', url: 'https://datatracker.ietf.org/doc/html/rfc5789' },
      { label: 'Stripe Engineering — Designing robust and predictable APIs with Idempotency', url: 'https://stripe.com/blog/idempotency' },
    ],
  },
  realWorld: [
    {
      app: 'Giỏ hàng Shopee / Lazada',
      tag: 'Ánh xạ CRUD thực tế',
      title: '4 thao tác người dùng = đúng 4 HTTP Methods chuẩn RFC',
      story:
        'Mở màn hình Giỏ hàng gọi `GET /api/cart` (an toàn, có thể tự retry ngay khi 4G chập chờn). Bấm "Thêm vào giỏ" gọi `POST /api/cart/items` tạo dòng mới. Bấm dấu `+` đổi số lượng món #55 lên 3 gọi `PATCH /api/cart/items/55` với body `{"quantity": 3}` (chỉ gửi 15 byte thay vì gửi lại cả thông tin sản phẩm, ảnh, giá). Bấm biểu tượng thùng rác gọi `DELETE /api/cart/items/55` trả `204 No Content`.',
      takeaway: 'Chỉ cần nhìn cặp `Method + Đường dẫn danh từ`, mọi lập trình viên mới vào dự án đều đọc hiểu 100% ý đồ API mà không cần mở tài liệu dài hàng chục trang.',
    },
    {
      app: 'Stripe & Cổng thanh toán VNPay / MoMo',
      tag: 'Idempotency-Key chống trừ đúp',
      title: 'Xử lý hàng triệu giao dịch thanh toán khi mạng di động 4G rớt giữa đường',
      story:
        'Khi khách hàng đi vào thang máy đúng 0,5 giây sau khi bấm "Thanh toán 500.000đ", request `POST /v1/charges` đã tới ngân hàng và trừ tiền thành công, nhưng response trả về điện thoại bị rớt mạng. App mobile không biết đã trừ tiền hay chưa nên tự động gửi lại đúng request đó kèm header `Idempotency-Key: txn_9a8f...` đã sinh từ đầu. Cổng thanh toán tra khóa này trong database thấy giao dịch đã hoàn tất và trả lại nguyên vẹn biên lai cũ — khách hàng không bao giờ bị trừ 1.000.000đ oan uổng!',
      takeaway: 'Trong hệ thống phân tán, mạng luôn có thể rớt sau khi server đã xử lý xong — `Idempotency-Key` là chiếc dây bảo hiểm bắt buộc cho mọi `POST` quan trọng.',
    },
    {
      app: 'Sự cố lịch sử Google Web Accelerator (2005)',
      tag: 'Bài học máu về GET không Safe',
      title: 'Công cụ tăng tốc web của Google vô tình xóa sạch bài viết trên hàng loạt diễn đàn!',
      story:
        'Năm 2005, Google tung ra tiện ích **Google Web Accelerator** hoạt động bằng cách tự động tải trước (prefetch) mọi liên kết `<a href="...">` trên trang người dùng đang xem để khi bấm vào sẽ hiện ra ngay lập tức. Hậu quả là trên hàng loạt trang web quản trị và diễn đàn thời đó vốn thiết kế nút "Xóa bài" bằng link `GET /delete?post_id=123`, công cụ của Google đã **tự động bấm sạch mọi nút Xóa** trên trang mà quản trị viên đang mở! Sau sự cố chấn động này, cả ngành web rút ra kỷ luật sắt: `GET` tuyệt đối không được thay đổi trạng thái.',
      takeaway: 'Chuẩn RFC không viết ra cho vui — vi phạm tính Safe của `GET` là mời gọi thảm họa tự động hóa.',
    },
  ],
  lab: {
    summary: 'Sử dụng bộ mô phỏng **HTTP Builder** phía trên để lắp ráp và chạy thử đủ 5 Method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), sau đó thực hành gửi trực tiếp từng Method bằng `curl.exe -X` trên PowerShell Windows.',
    tools: ['HTTP Builder', 'PowerShell', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Dùng `HEAD` (`curl.exe -I`) kiểm tra thông tin file mà không tải Body',
        instruction: 'Chạy lệnh `curl.exe -I` để gửi request `HEAD` tới API công khai — chú ý server trả về đủ `HTTP/2 200` và Headers nhưng phần Body hoàn toàn trống (0 byte).',
        command: 'curl.exe -I https://jsonplaceholder.typicode.com/posts/1',
        expectedOutput: 'HTTP/2 200\ncontent-type: application/json; charset=utf-8\ncache-control: max-age=43200\netag: W/"124-yiKdLzqO5gfBrJFrcdJ8Yq0LGnU"',
        tip: 'Lệnh `curl.exe -I` chính là cách gửi Method `HEAD` nhanh nhất trên Terminal!',
      },
      {
        title: 'Bước 2: Gửi `POST` tạo bài viết mới (quan sát mã `201 Created`)',
        instruction: 'Chạy `curl.exe -i -X POST` kèm header `Content-Type: application/json` và payload JSON để tạo tài nguyên mới.',
        command: 'curl.exe -i -X POST -H "Content-Type: application/json" -d "{\\"title\\":\\"Hoc HTTP Methods\\",\\"userId\\":1}" https://jsonplaceholder.typicode.com/posts',
        expectedOutput: 'HTTP/2 201 Created\ncontent-type: application/json; charset=utf-8\n\n{\n  "title": "Hoc HTTP Methods",\n  "userId": 1,\n  "id": 101\n}',
      },
      {
        title: 'Bước 3: So sánh `PUT` (ghi đè toàn bộ) vs `PATCH` (chỉ sửa 1 trường `title`)',
        instruction: 'Gửi lệnh `PATCH` chỉ chứa duy nhất trường `title` tới `/posts/1` và xem các trường cũ (`body`, `userId`) vẫn được giữ nguyên vẹn.',
        command: 'curl.exe -i -X PATCH -H "Content-Type: application/json" -d "{\\"title\\":\\"Tieu de moi\\"}" https://jsonplaceholder.typicode.com/posts/1',
        expectedOutput: 'HTTP/2 200 OK\ncontent-type: application/json; charset=utf-8\n\n{\n  "userId": 1,\n  "id": 1,\n  "title": "Tieu de moi",\n  "body": "quia et suscipit..."\n}',
      },
      {
        title: 'Bước 4: Gửi `DELETE` xóa tài nguyên và kiểm tra mã phản hồi',
        instruction: 'Chạy lệnh `curl.exe -i -X DELETE` tới `/posts/1` — thử gọi lại 2 lần liên tiếp và suy ngẫm vì sao thao tác này có tính Idempotent.',
        command: 'curl.exe -i -X DELETE https://jsonplaceholder.typicode.com/posts/1',
        expectedOutput: 'HTTP/2 200 OK\ncontent-type: application/json; charset=utf-8\n\n{}',
        tip: 'Trên các API thực tế chuẩn REST, `DELETE` thường trả về `204 No Content` (Body rỗng hoàn toàn) hoặc `200 OK` kèm xác nhận.',
      },
      {
        title: 'Bước 5: Gửi `OPTIONS` để hỏi Server cho phép những Method nào',
        instruction: 'Dùng `curl.exe -i -X OPTIONS` để quan sát header `access-control-allow-methods` mà trình duyệt đọc trong bước CORS Preflight.',
        command: 'curl.exe -i -X OPTIONS https://jsonplaceholder.typicode.com/posts',
        expectedOutput: 'HTTP/2 204 No Content\naccess-control-allow-methods: GET,HEAD,PUT,PATCH,POST,DELETE',
      },
    ],
    reflectionQuestions: [
      'Tại sao `POST` không được coi là `Idempotent`, còn `PUT` và `DELETE` lại được coi là `Idempotent`?',
      'Nếu bạn chỉ muốn biết một file video 5 GB trên server có tồn tại không và lần sửa cuối là ngày nào mà không tải file về, bạn dùng Method nào và đọc header nào?',
      'Viết một ví dụ về request `PATCH` **là** Idempotent và một ví dụ về request `PATCH` **không phải** Idempotent.',
    ],
  },
  quiz: [
    {
      id: 'm2-02-q1',
      kind: 'single',
      prompt: 'Nhóm HTTP Methods nào sau đây có ĐỒNG THỜI cả hai tính chất **Safe** (an toàn) và **Idempotent** (lũy đẳng)?',
      options: [
        'POST, PATCH, DELETE',
        'GET, HEAD, OPTIONS',
        'PUT, DELETE, GET',
        'DELETE, PATCH, HEAD',
      ],
      correctIndex: 1,
      explanation: '`GET`, `HEAD` và `OPTIONS` chỉ đọc hoặc hỏi thông tin, không làm thay đổi trạng thái server nên vừa Safe vừa Idempotent. `PUT` và `DELETE` tuy Idempotent nhưng làm thay đổi/xóa dữ liệu nên KHÔNG phải Safe.',
    },
    {
      id: 'm2-02-q2',
      kind: 'single',
      prompt: 'Sự khác nhau cốt lõi theo chuẩn RFC giữa `PUT` và `PATCH` khi cập nhật hồ sơ `/users/7` là gì?',
      options: [
        '`PUT` chỉ dùng để tạo tài nguyên mới từ đầu, còn `PATCH` chỉ dùng để cập nhật bản ghi đã tồn tại sẵn',
        '`PUT` thay thế toàn bộ tài nguyên tại URL đích, còn `PATCH` chỉ cập nhật một phần trường được gửi',
        '`PUT` bắt buộc truyền tham số qua Query String, còn `PATCH` mới cho phép gửi dữ liệu trong JSON Body',
        '`PUT` không có tính Idempotent khi gọi lặp lại, trong khi mọi request `PATCH` đều đảm bảo Idempotent',
      ],
      correctIndex: 1,
      explanation: '`PUT` mang ngữ nghĩa ghi đè trọn bộ biểu diễn tài nguyên; `PATCH` chỉ áp dụng các thay đổi cục bộ lên những trường được chỉ định.',
    },
    {
      id: 'm2-02-q3',
      kind: 'incident',
      context: 'Một hệ thống quản trị cũ thiết kế nút "Xóa đơn rác" bằng thẻ link `<a href="/admin/orders/delete?id=88">Xóa</a>` dùng phương thức `GET`. Hôm nay nhân viên cài tiện ích trình duyệt giúp "tải nhanh link trước khi bấm (Prefetch)", và ngay khi mở danh sách thì 50 đơn hàng trên màn hình tự động biến mất sạch!',
      prompt: 'Nguyên nhân gốc rễ của sự cố mất dữ liệu này là gì?',
      options: [
        'Tiện ích trình duyệt bị lỗi vòng lặp sự kiện click nên tự động kích hoạt hàng loạt nút trên trang quản trị',
        'Vi phạm tính Safe của `GET`; trình duyệt và công cụ prefetch được quyền tự gọi trước mọi link `GET`',
        'Website thiếu chứng chỉ HTTPS và cơ chế xác thực CORS nên tiện ích ngoài có thể gọi API xóa dữ liệu',
        'Thiếu header `Cache-Control: no-store` khiến trình duyệt tự động gửi lại các yêu cầu xóa từ lịch sử cũ',
      ],
      correctIndex: 1,
      explanation: 'Theo hợp đồng chuẩn HTTP, `GET` là hành động chỉ đọc an toàn (Safe), nên trình duyệt và công cụ prefetch mặc định gọi trước `GET` mà không sợ gây hậu quả. Hành động xóa bắt buộc phải dùng `DELETE` hoặc `POST`.',
    },
    {
      id: 'm2-02-q4',
      kind: 'incident',
      context: 'Ứng dụng ví điện tử cài đặt tính năng tự động Retry 3 lần nếu API bị rớt mạng giữa chừng. Khách hàng đi vào thang máy đúng lúc bấm "Chuyển 2.000.000đ" (`POST /api/transfers`). Mạng chập chờn làm App tự gửi lại request lần 2 và tài khoản khách bị trừ tổng cộng 4.000.000đ!',
      prompt: 'Giải pháp thiết kế chuẩn Production để vừa cho phép Retry khi rớt mạng vừa tuyệt đối không trừ tiền 2 lần là gì?',
      options: [
        'Chuyển API chuyển tiền sang `GET` hoặc `HEAD` để tận dụng đặc tính Safe và Idempotent mặc định của HTTP',
        'Gắn mã giao dịch duy nhất qua `Idempotency-Key`; Backend lưu khóa và trả lại kết quả cũ nếu trùng',
        'Chỉ cần vô hiệu hóa nút bấm ở giao diện Frontend trong 5 giây sau khi người dùng chạm xác nhận chuyển tiền',
        'Tắt `Connection: keep-alive` trên máy chủ và hạ về HTTP/1.0 để trình duyệt không tự gửi lại gói tin',
      ],
      correctIndex: 1,
      explanation: '`POST` không tự động lũy đẳng. Header `Idempotency-Key` (kết hợp khóa nguyên tử trên Redis/DB) giúp Server nhận diện các request thử lại của cùng 1 giao dịch và chỉ thực hiện trừ tiền đúng 1 lần duy nhất.',
    },
    {
      id: 'm2-02-q5',
      kind: 'single',
      prompt: 'Bạn muốn kiểm tra xem file sao lưu 4 GB trên server có tồn tại không và dung lượng chính xác bao nhiêu (`Content-Length`) mà **không tải nội dung file về máy**. Bạn dùng Method nào?',
      options: ['OPTIONS', 'HEAD', 'GET', 'DELETE'],
      correctIndex: 1,
      explanation: '`HEAD` yêu cầu Server trả về đúng Status Line và toàn bộ Response Headers giống hệt `GET` (gồm `Content-Length`, `ETag`, `Last-Modified`) nhưng phần Body hoàn toàn trống (0 byte).',
    },
    {
      id: 'm2-02-q6',
      kind: 'single',
      prompt: 'Vì sao `DELETE /cart/items/5` vẫn được phân loại là **Idempotent** mặc dù lần gọi thứ 1 server trả `204 No Content` còn lần gọi thứ 2 trả `404 Not Found`?',
      options: [
        'Vì theo chuẩn HTTP, mã `404 Not Found` và `204 No Content` đều thuộc nhóm phản hồi thành công không cần Body',
        'Vì Idempotent xét theo trạng thái cuối của tài nguyên trên Server, không phụ thuộc mã trạng thái trả về',
        'Vì phương thức `DELETE` là thao tác Safe nên không tạo ra thay đổi trạng thái nào trong cơ sở dữ liệu',
        'Vì CDN và trình duyệt tự động lưu cache kết quả xóa lần đầu để trả về nhanh cho các lần gọi lặp lại',
      ],
      correctIndex: 1,
      explanation: 'RFC 9110 định nghĩa rõ Idempotent xét trên hiệu ứng lên trạng thái phía Server: xóa món #5 một lần hay mười lần đều đưa server về đúng một trạng thái cuối là món #5 không còn tồn tại.',
    },
  ],
  interview: [
    {
      question: 'Tại sao Load Balancer hoặc HTTP Client có thể tự động Retry `GET` và `PUT` khi gặp lỗi mạng, nhưng KHÔNG BAO GIỜ được phép mặc định Retry `POST`?',
      answer:
        'Vì `GET` và `PUT` có tính **Idempotent** — nếu gói tin lần 1 thực ra đã tới server và xử lý xong nhưng gói tin phản hồi bị mất trên đường về, việc gửi lại lần 2 vẫn giữ nguyên trạng thái cuối cùng của dữ liệu. Ngược lại, `POST` **không Idempotent**: tự động gửi lại có thể tạo 2 đơn hàng, gửi 2 email hoặc trừ tiền 2 lần, trừ khi hệ thống có triển khai cơ chế `Idempotency-Key` ở cả Client và Server.',
    },
    {
      question: 'Phân biệt chi tiết `PUT` và `PATCH`. Khi nào thì `PATCH` mất tính Idempotent?',
      answer:
        '`PUT` thay thế toàn bộ tài nguyên tại URL đích (nếu payload thiếu trường nào thì trường đó bị ghi đè thành rỗng/mặc định), nên luôn Idempotent. `PATCH` chỉ gửi tập hợp các thay đổi cục bộ lên tài nguyên. `PATCH` vẫn Idempotent nếu chỉ dùng phép gán giá trị tuyệt đối (ví dụ `{"price": 150000}`), nhưng sẽ **không Idempotent** nếu mô tả phép toán tương đối theo trạng thái hiện tại (ví dụ `{"op": "add", "value": 50000}` hoặc chèn thêm 1 mục vào cuối mảng).',
    },
    {
      question: 'Trong thực tế, `PUT` có dùng để tạo mới tài nguyên được không? Khi nào nên dùng `PUT` tạo mới thay vì `POST`?',
      answer:
        'Có! Theo RFC 9110, điểm phân biệt giữa tạo mới bằng `POST` và `PUT` nằm ở **ai quyết định đường dẫn URL cuối cùng của tài nguyên**: dùng `POST /orders` khi **Server** tự sinh ID mới (trả về `201 Created` + `Location: /orders/8899`); dùng `PUT /buckets/avatars/user-42.webp` khi **Client** đã biết chính xác URI đích muốn tạo hoặc ghi đè (giống cách Amazon S3 cho phép upload file bằng `PUT` vừa tạo mới vừa đảm bảo lũy đẳng).',
    },
  ],
  deliverable: {
    title: 'Thiết kế bộ 6 API chuẩn HTTP Methods cho tính năng "Quản lý địa chỉ giao hàng & Thanh toán"',
    brief: `Một ứng dụng thương mại điện tử cần 6 chức năng sau:
1) Xem danh sách toàn bộ địa chỉ giao hàng của tôi
2) Kiểm tra nhanh dung lượng ảnh bản đồ khu vực (\`/maps/hcm.png\`) mà không tải ảnh về
3) Thêm một địa chỉ giao hàng mới
4) Chỉ sửa duy nhất số điện thoại của địa chỉ #7 (giữ nguyên tên đường, quận, phường)
5) Ghi đè lại toàn bộ thông tin của địa chỉ #7
6) Xóa địa chỉ #7.
Hãy lập bảng thiết kế gồm 6 cột: Chức năng | Method | Đường dẫn URL | Safe? | Idempotent? | Status Code trả về chuẩn. Sau đó viết thêm 2 dòng giải thích cách chống trừ tiền 2 lần nếu thêm API thứ 7 là \`POST /payments\`.`,
    rubric: [
      '30% Chọn chính xác 100% HTTP Method cho cả 6 chức năng (`GET`, `HEAD`, `POST`, `PATCH`, `PUT`, `DELETE`)',
      '25% Đường dẫn URL chuẩn danh từ RESTful (`/addresses`, `/addresses/7`, không nhét động từ như `/deleteAddress`)',
      '25% Xác định chính xác cả 2 cột `Safe?` và `Idempotent?` cùng Status Code chuẩn (`200`, `201`, `204`)',
      '20% Giải thích đúng cơ chế `Idempotency-Key` (Client sinh UUID + Server lưu/khóa kết quả) cho `POST /payments`',
    ],
    sampleSolution: `| Chức năng | Method | Đường dẫn URL | Safe? | Idempotent? | Status chuẩn |
|---|---|---|---|---|---|
| 1) Xem danh sách địa chỉ | \`GET\` | \`/api/addresses\` | Có ✓ | Có ✓ | \`200 OK\` |
| 2) Kiểm tra kích thước ảnh | \`HEAD\` | \`/maps/hcm.png\` | Có ✓ | Có ✓ | \`200 OK\` (Body rỗng) |
| 3) Thêm địa chỉ mới | \`POST\` | \`/api/addresses\` | Không ✕ | Không ✕ | \`201 Created\` |
| 4) Sửa mỗi SĐT địa chỉ #7 | \`PATCH\` | \`/api/addresses/7\` | Không ✕ | Có (gán giá trị) | \`200 OK\` |
| 5) Ghi đè toàn bộ #7 | \`PUT\` | \`/api/addresses/7\` | Không ✕ | Có ✓ | \`200 OK\` |
| 6) Xóa địa chỉ #7 | \`DELETE\` | \`/api/addresses/7\` | Không ✕ | Có ✓ | \`204 No Content\` |

- **Bảo vệ \`POST /payments\`:** Mỗi lần khách bấm nút Thanh toán, Client sinh 1 mã duy nhất gửi trong header \`Idempotency-Key: <uuid-v4>\`. Backend lưu key này trong Redis/DB với unique constraint — nếu nhận lại đúng key khi app retry do rớt mạng 4G, server trả thẳng biên lai giao dịch cũ mà không gọi trừ tiền lần thứ hai.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu một hệ thống thanh toán bắt buộc dùng `POST /payments` (không idempotent), làm sao ta vẫn cho phép app mobile tự động retry an toàn khi mạng 4G chập chờn?',
      expectedPoints: 'Client tạo một mã duy nhất cho mỗi phiên bấm nút thanh toán và đính kèm trong header `Idempotency-Key: <uuid-v4>`. Server lưu trạng thái và kết quả gắn với key đó trong Redis/Database (có khóa nguyên tử tránh race condition) — nếu nhận lại cùng key, trả ngay kết quả cũ mà không trừ tiền lần 2.',
    },
    {
      role: 'Security Lead',
      question: 'Vì sao trình duyệt lại tự động gửi một request `OPTIONS` trước một số request `PUT`/`DELETE` gọi sang tên miền khác, và nếu Backend cấu hình sai thì có rủi ro gì?',
      expectedPoints: 'Đó là cơ chế **CORS Preflight**: vì `PUT`/`DELETE` (hoặc `POST` với `application/json`) không phải "simple request", trình duyệt dùng `OPTIONS` hỏi trước server đích xem Origin này có được phép gửi Method và Header đó không. Nếu server cấu hình bừa `Access-Control-Allow-Origin: *` kèm `Allow-Credentials: true` hoặc bỏ qua kiểm tra quyền, kẻ tấn công có thể lợi dụng gọi API trái phép.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Một dịch vụ thiết kế sai khi dùng `POST /api/products/list` chỉ để lấy danh sách sản phẩm trang chủ thay vì `GET /api/products`. Điều này gây hậu quả vận hành gì khi lượng truy cập tăng gấp 10 lần?',
      expectedPoints: 'Hầu hết CDN (Cloudflare, CloudFront) và trình duyệt **không cache mặc định các request `POST`**, đồng thời Load Balancer không dám tự động retry `POST` khi 1 node backend lỗi. Toàn bộ 100% lưu lượng sẽ dội thẳng vào cụm Backend & Database gây sập hệ thống thay vì được CDN gánh bớt 90% tải như khi dùng `GET`.',
    },
  ],
};
