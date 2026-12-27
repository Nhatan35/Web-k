import type { Lesson } from '../../types';

export const m10_02_csrf: Lesson = {
  slug: 'm10-02-csrf',
  module: 10,
  order: 2,
  code: '10.2',
  title: 'CSRF (Cross-Site Request Forgery)',
  subtitle:
    'Hiểu cơ chế kẻ xấu lợi dụng thói quen tự động gửi Cookie của trình duyệt để giả mạo lệnh chuyển tiền từ trang web khác mà không cần trộm mật khẩu, cùng 3 lá chắn triệt để: SameSite Cookie, Anti-CSRF Token và kiểm tra Origin / Sec-Fetch-Site.',
  minutes: 20,
  level: 'intermediate',
  simulator: 'cookie-inspector',
  practicalGoal: {
    goal: 'Sau bài học này, bạn phân biệt rành mạch CSRF với XSS và CORS, nhận ra ngay các endpoint đổi dữ liệu dễ bị giả mạo từ trang ngoài, và thiết kế được cơ chế phòng thủ CSRF đa tầng chuẩn Production cho cả web truyền thống (SSR) lẫn SPA dùng Cookie.',
    applications: [
      {
        situation: 'Thiết kế hệ thống xác thực bằng Session Cookie `HttpOnly` cho ứng dụng Fintech / E-commerce (Next.js + Express/NestJS)',
        howYouUseIt: 'Cấu hình đúng `Set-Cookie: HttpOnly; Secure; SameSite=Lax`, bổ sung Synchronizer/Double-Submit CSRF Token và kiểm tra cứng header `Origin` / `Sec-Fetch-Site`.',
      },
      {
        situation: 'Review API Backend khi đồng nghiệp vô tình dùng `GET` để duyệt đơn, hủy tài khoản hoặc đổi cài đặt',
        howYouUseIt: 'Phát hiện ngay lỗ hổng vượt mặt `SameSite=Lax` qua link điều hướng `<a href="...">` và yêu cầu chuyển toàn bộ hành động ghi sang `POST`/`PUT`/`DELETE`.',
      },
      {
        situation: 'Tranh luận kiến trúc bảo mật khi có người đề xuất "bật CORS là đủ chống CSRF rồi"',
        howYouUseIt: 'Giải thích rõ Simple Request (`<form method="POST">`) vẫn chạy tới server thực thi xong trước khi trình duyệt chặn đọc response — chứng minh CORS không thay thế phòng thủ CSRF.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'Security Engineer', 'Solution Architect'],
  },
  outcomes: [
    'Giải thích chính xác cách tấn công CSRF hoạt động mà KHÔNG hề đánh cắp Cookie hay mật khẩu của nạn nhân',
    'Phân biệt rạch ròi sự khác nhau giữa XSS, CSRF và vì sao CORS không tự động chặn được tấn công CSRF qua Simple Form Request',
    'Cấu hình đúng 3 lá chắn phòng thủ chiều sâu: `SameSite=Lax/Strict`, Anti-CSRF Token và kiểm tra header `Origin` / `Sec-Fetch-Site`',
    'Tuân thủ quy tắc HTTP an toàn: tuyệt đối KHÔNG dùng `GET` cho hành động làm thay đổi trạng thái và áp dụng xác thực lại (OTP/mật khẩu) cho thao tác nhạy cảm',
  ],
  nodes: [
    { id: 'attacker', kind: 'attacker', label: 'Kẻ tấn công', sublabel: 'Tạo trang web bẫy', x: 150, y: 105 },
    { id: 'victim', kind: 'browser', label: 'Trình duyệt bạn An', sublabel: 'Đang đăng nhập bank.vn', x: 150, y: 275 },
    { id: 'evil', kind: 'attacker', label: 'Web trúng thưởng giả', sublabel: 'qua-tang-free.xyz', x: 495, y: 105 },
    { id: 'bank', kind: 'server', label: 'Server bank.vn', sublabel: 'POST /transfer', x: 830, y: 200 },
    { id: 'db', kind: 'db', label: 'Sổ cái ngân hàng', sublabel: 'Số dư tài khoản An', x: 830, y: 365 },
  ],
  edges: [
    { from: 'attacker', to: 'evil', label: 'Đặt Form ẩn' },
    { from: 'victim', to: 'evil', label: 'Mở link lạ', dashed: true },
    { from: 'victim', to: 'bank', label: 'POST + Cookie tự động!' },
    { from: 'bank', to: 'db', label: 'Cập nhật số dư' },
  ],
  steps: [
    {
      title: 'Bước 1 — Bối cảnh: Bạn An đã đăng nhập `bank.vn` và trình duyệt giữ sẵn Cookie',
      shortTitle: 'Đăng nhập bank',
      phase: 'setup',
      body: 'Buổi sáng bạn An đăng nhập `bank.vn` để kiểm tra lương về rồi giữ nguyên tab đó. Server cấp `Set-Cookie: sid=an_123` (chưa cấu hình `SameSite`). Từ giây phút này, trình duyệt nhớ quy tắc: **hễ có request nào gửi tới `bank.vn`, tự động gắn kèm `Cookie: sid=an_123`!**',
      visibleNodes: ['victim', 'bank', 'db'],
      highlight: ['victim', 'bank'],
      packets: [
        { from: 'victim', to: 'bank', type: 'request', label: 'POST /login (Đúng mật khẩu)' },
        { from: 'bank', to: 'victim', type: 'response', label: 'Set-Cookie: sid=an_123 (Không SameSite!)' },
      ],
      metrics: { 'Cookie trên máy An': 'sid=an_123', 'Trạng thái': 'Đang đăng nhập bank.vn' },
    },
    {
      title: 'Bước 2 — Kẻ tấn công dựng sẵn một trang web bẫy chứa `<form>` ẩn',
      shortTitle: 'Dựng trang bẫy',
      phase: 'problem',
      body: 'Kẻ tấn công biết `bank.vn` dùng API `POST /transfer` nhận 2 tham số `to` và `amount`. Hắn lập trang `qua-tang-free.xyz` chứa một thẻ `<form action="https://bank.vn/transfer" method="POST">` giấu kín, điền sẵn `to=hacker&amount=50000000`, kèm dòng JS tự bấm `form.submit()`!',
      callouts: [
        {
          kind: 'key',
          title: 'Hacker KHÔNG hề biết Cookie hay mật khẩu của bạn An!',
          text: 'Điểm đáng sợ nhất của CSRF là kẻ tấn công **không cần hack vào `bank.vn` và không cần trộm `sid=an_123`**. Hắn chỉ cần biết địa chỉ endpoint và tên các trường form của ngân hàng!',
        },
      ],
      visibleNodes: ['attacker', 'evil', 'bank'],
      highlight: ['attacker', 'evil'],
      packets: [
        { from: 'attacker', to: 'evil', type: 'error', label: 'Nhúng <form action="https://bank.vn/transfer">' },
      ],
      metrics: { 'Hacker có Cookie của An?': 'KHÔNG!', 'Công cụ tấn công': 'Chỉ 4 dòng HTML' },
    },
    {
      title: 'Bước 3 — Bạn An bấm vào link "Nhận voucher 500k" ở một tab khác',
      shortTitle: 'Mở tab web lạ',
      phase: 'problem',
      body: 'Đang lướt mạng xã hội trên cùng trình duyệt đó, bạn An bấm vào link `https://qua-tang-free.xyz`. Trang bẫy tải về máy bạn An chỉ trong 0.2 giây và lập tức âm thầm kích hoạt `document.getElementById("f").submit()` bắn request POST sang `https://bank.vn/transfer`!',
      visibleNodes: ['victim', 'evil', 'bank'],
      highlight: ['victim', 'evil'],
      packets: [
        { from: 'victim', to: 'evil', type: 'request', label: 'GET qua-tang-free.xyz' },
        { from: 'evil', to: 'victim', type: 'error', label: 'Trả HTML chứa Form ẩn tự động POST!' },
      ],
      metrics: { 'Nạn nhân có thấy Form?': 'Không (ẩn hoàn toàn)', 'Tab bank.vn': 'Vẫn đang mở bên cạnh' },
    },
    {
      title: 'Bước 4 — Thảm họa CSRF: Trình duyệt TỰ ĐỘNG gắn Cookie `sid=an_123` sang `bank.vn`!',
      shortTitle: 'Tự gửi Cookie!',
      phase: 'problem',
      body: 'Trình duyệt thấy request đi tới `bank.vn` nên ngoan ngoãn đính kèm `Cookie: sid=an_123` vào đúng tờ Form giả mạo đó! Server `bank.vn` kiểm tra Cookie thấy hợp lệ 100% là của bạn An → không phân biệt được đây là lệnh từ trang lạ → **trừ bay 50 triệu chuyển sang tài khoản Hacker**!',
      visibleNodes: ['victim', 'evil', 'bank', 'db'],
      highlight: ['bank', 'db'],
      packets: [
        { from: 'victim', to: 'bank', type: 'error', label: 'POST /transfer (to=hacker) + Cookie: sid=an_123!' },
        { from: 'bank', to: 'db', type: 'error', label: 'Trừ 50.000.000đ của An!' },
      ],
      metrics: { 'Tiền bị mất': '50.000.000đ', 'Gốc rễ lỗi': 'Server tin mù quáng vào Cookie' },
    },
    {
      title: 'Bước 5 — Cái bẫy chết người: Tại sao bật CORS chặt rồi mà CSRF VẪN thành công?',
      shortTitle: 'Bẫy CORS giả',
      phase: 'problem',
      body: 'Nhiều lập trình viên tưởng bật CORS chỉ cho `https://bank.vn` là an toàn. Sai lầm! Thẻ `<form method="POST">` mặc định là **Simple Request** — trình duyệt **KHÔNG gửi OPTIONS Preflight**, mà bắn thẳng request + Cookie vào server chuyển tiền xong xuôi rồi mới chặn `qua-tang-free.xyz` đọc response!',
      callouts: [
        {
          kind: 'myth',
          title: 'CORS KHÔNG chặn việc gửi Simple Request!',
          text: 'Kẻ tấn công CSRF **không thèm đọc response** của ngân hàng — hắn chỉ cần server thực thi xong lệnh chuyển tiền là đủ! Vì vậy CORS không bao giờ thay thế được phòng thủ CSRF.',
        },
      ],
      visibleNodes: ['victim', 'evil', 'bank', 'db'],
      highlight: ['bank'],
      packets: [
        { from: 'victim', to: 'bank', type: 'error', label: 'Simple POST (Không cần Preflight!)' },
        { from: 'bank', to: 'victim', type: 'lost', label: 'CORS chặn đọc response (nhưng tiền ĐÃ MẤT!)' },
      ],
      metrics: { 'Preflight OPTIONS?': 'KHÔNG chạy', 'Tiền đã chuyển?': 'ĐÃ CHUYỂN XONG!' },
    },
    {
      title: 'Bước 6 — Lá chắn 1: Thuộc tính Cookie `SameSite=Lax` hoặc `SameSite=Strict`',
      shortTitle: 'SameSite Lax',
      phase: 'solution',
      body: 'Khi `bank.vn` đặt `Set-Cookie: sid=an_123; HttpOnly; Secure; SameSite=Lax` (hoặc `Strict` cho ngân hàng), trình duyệt nhận ra lệnh `POST /transfer` xuất phát từ trang ngoài `qua-tang-free.xyz` nên **CẮT BỎ Cookie `sid=an_123`** trước khi gửi đi → Server trả `401 Unauthorized`, chặn gọn cuộc tấn công!',
      callouts: [
        {
          kind: 'good',
          title: 'Quy tắc vàng đi kèm `SameSite=Lax`',
          text: '`SameSite=Lax` VẪN gửi Cookie khi người dùng bấm vào link điều hướng `<a href="...">` (method `GET`). Vì thế tuyệt đối không bao giờ viết API xóa/chuyển tiền bằng method `GET`!',
        },
      ],
      visibleNodes: ['victim', 'evil', 'bank'],
      highlight: ['victim', 'bank'],
      packets: [
        { from: 'victim', to: 'bank', type: 'request', label: 'POST /transfer (KHÔNG CÓ Cookie!)' },
        { from: 'bank', to: 'victim', type: 'response', label: '401 Unauthorized — Chặn gọn!' },
      ],
      metrics: { 'Cookie gửi kèm?': 'KHÔNG (bị SameSite chặn)', 'Hiệu quả': 'Chặn sạch Cross-Site POST' },
    },
    {
      title: 'Bước 7 — Lá chắn 2: Anti-CSRF Token (Synchronizer Token Pattern)',
      shortTitle: 'CSRF Token',
      phase: 'solution',
      body: 'Phòng trường hợp trình duyệt cũ hoặc cấu hình subdomain phức tạp, Server sinh thêm một **CSRF Token ngẫu nhiên** gắn theo phiên và nhúng vào Form/Header `X-CSRF-Token`. Nhờ **Same-Origin Policy (SOP)**, trang `qua-tang-free.xyz` KHÔNG thể đọc DOM hay response của `bank.vn` để lấy token này — nên Form giả mạo luôn thiếu token hợp lệ!',
      visibleNodes: ['victim', 'evil', 'bank'],
      highlight: ['bank', 'victim'],
      packets: [
        { from: 'victim', to: 'bank', type: 'request', label: 'POST /transfer + X-CSRF-Token: t_9a2k8' },
        { from: 'bank', to: 'victim', type: 'response', label: '200 OK — Khớp Token chính chủ!' },
      ],
      metrics: { 'Web ngoài đọc được Token?': 'Không (SOP chặn)', 'Cơ chế so sánh': 'Constant-time compare' },
    },
    {
      title: 'Bước 8 — Lá chắn 3: Kiểm tra Header `Origin` và `Sec-Fetch-Site` phía Backend',
      shortTitle: 'Origin & Fetch',
      phase: 'solution',
      body: 'Trình duyệt hiện đại tự động gắn hai header khóa cứng (JS trang ngoài không thể sửa giả): `Origin: https://qua-tang-free.xyz` và `Sec-Fetch-Site: cross-site`. Backend chỉ cần 5 dòng middleware: nếu là request ghi (`POST/PUT/DELETE`) mà `Origin` không phải `https://bank.vn` hoặc `Sec-Fetch-Site === "cross-site"` → từ chối `403 Forbidden` ngay!',
      callouts: [
        {
          kind: 'changed',
          title: 'Kiểm tra Fetch Metadata không tốn bộ nhớ Server!',
          text: 'Khác với Synchronizer Token phải lưu trong Session/Redis, kiểm tra `Sec-Fetch-Site` và `Origin` hoàn toàn **Stateless**, nhẹ tênh và hoạt động như tầng lọc cực nhanh ngay ở API Gateway!',
        },
      ],
      visibleNodes: ['victim', 'evil', 'bank'],
      highlight: ['bank'],
      packets: [
        { from: 'victim', to: 'bank', type: 'error', label: 'POST + Sec-Fetch-Site: cross-site' },
        { from: 'bank', to: 'victim', type: 'response', label: '403 Forbidden — Sai nguồn gửi!' },
      ],
      metrics: { 'Header chống giả mạo': 'Origin + Sec-Fetch-Site', 'Chi phí lưu trữ': '0 byte (Stateless)' },
    },
    {
      title: 'Bước 9 — Tóm tắt: Phòng thủ CSRF đa tầng & xác nhận lại cho hành động nhạy cảm',
      shortTitle: 'Tổng kết CSRF',
      phase: 'recap',
      body: '4 nguyên tắc vàng chống CSRF: (1) Bật **`SameSite=Lax/Strict`** cho mọi Session Cookie; (2) Dùng **Anti-CSRF Token** (gửi qua `X-CSRF-Token` hoặc input ẩn); (3) Kiểm tra **`Origin` / `Sec-Fetch-Site`**; (4) Cấm đổi dữ liệu bằng `GET` và yêu cầu **OTP / mật khẩu lại** cho hành động chuyển tiền, đổi email.',
      visibleNodes: ['victim', 'bank', 'db'],
      highlight: ['victim', 'bank'],
      packets: [
        { from: 'victim', to: 'bank', type: 'response', label: 'SameSite + CSRF Token + Origin + OTP' },
      ],
      metrics: { 'API dùng Bearer Header?': 'Tự miễn nhiễm CSRF', 'Kết hợp XSS?': 'Phải chặn cả XSS!' },
    },
  ],
  theory: {
    intro:
      'CSRF (Cross-Site Request Forgery — Giả mạo yêu cầu liên trang) khai thác một đặc tính lịch sử của trình duyệt web: trình duyệt luôn tự động đính kèm Cookie của domain đích vào mọi request gửi tới domain đó, bất kể request được khởi phát từ trang web chính chủ hay từ một trang web lừa đảo ở tab bên cạnh.',
    beginnerAnalogy: {
      headline: 'CSRF giống như kẻ xấu lén kẹp tờ giấy "Chuyển nhượng nhà" dưới tờ phiếu rút thăm để bạn tự đóng con dấu của chính mình!',
      story:
        '- Bạn đang ngồi tại phòng công chứng (đã đăng nhập `bank.vn`, con dấu chữ ký `Cookie` đang cầm sẵn trên tay).\n- Một kẻ lạ mặt đưa cho bạn tờ giấy "Điền tên nhận quà trúng thưởng" (`qua-tang-free.xyz`), nhưng lén lót bên dưới một tờ giấy than có in sẵn lệnh chuyển 50 triệu.\n- Hắn **chưa từng ăn trộm con dấu của bạn** — hắn chỉ lợi dụng lúc bạn còn cầm con dấu trên tay để lừa bạn đóng dấu lên tờ lệnh của hắn!\n- **`SameSite=Strict/Lax`** giống như quy định của ngân hàng: *"Tuyệt đối không chấp nhận con dấu đóng trên giấy mang từ ngoài đường vào — chỉ nhận lệnh ký tại quầy"*.\n- **CSRF Token** giống như **mã số giao dịch ngẫu nhiên chỉ hiện trên màn hình máy tính bên trong quầy ngân hàng**: kẻ đứng ngoài đường không bao giờ nhìn thấy màn hình đó để chép mã vào tờ giấy giả mạo!',
      mapping: [
        { realLife: 'Con dấu chữ ký bạn đang cầm sẵn trên tay', techConcept: 'Session Cookie tự động đính kèm', meaning: 'Trình duyệt tự gắn `Cookie: sid=...` tới domain đích nếu không bị `SameSite` ngăn lại.' },
        { realLife: 'Tờ giấy than giấu lệnh chuyển tiền của kẻ lạ', techConcept: 'Cross-Site Form / Forged Request', meaning: 'Trang web ngoài tự submit `<form>` ẩn hoặc kích hoạt request sang `bank.vn`.' },
        { realLife: 'Chỉ đóng dấu khi đang đứng trong sảnh ngân hàng', techConcept: '`SameSite=Lax / Strict`', meaning: 'Trình duyệt không gắn Cookie cho các request phát sinh từ trang web khác.' },
        { realLife: 'Mã xác nhận bí mật chỉ hiện trong màn hình ngân hàng', techConcept: 'Anti-CSRF Token', meaning: 'Chuỗi ngẫu nhiên chỉ trang cùng Origin đọc được nhờ Same-Origin Policy (SOP).' },
        { realLife: 'Bảo vệ kiểm tra xem hồ sơ đến từ cửa trong hay ngoài đường', techConcept: 'Header `Origin` & `Sec-Fetch-Site`', meaning: 'Server kiểm tra nguồn khởi phát request do trình duyệt đóng dấu không thể giả mạo.' },
      ],
    },
    sections: [
      {
        heading: '1. So sánh 4 cơ chế phòng thủ CSRF (và khi nào hệ thống tự miễn nhiễm?)',
        paragraphs: [
          'Không bao giờ nên dựa vào một lớp phòng thủ đơn lẻ. Các hệ thống tài chính, thương mại điện tử lớn luôn phối hợp ít nhất 2 lớp phòng thủ độc lập (ví dụ `SameSite=Lax` + Synchronizer Token + kiểm tra `Origin`).',
          'Một câu hỏi rất hay gặp: *Nếu API chỉ xác thực bằng header `Authorization: Bearer <jwt>` (không dùng Cookie), có bị CSRF không?* Câu trả lời là **KHÔNG**, vì trình duyệt không bao giờ tự động đính kèm header `Authorization` cho trang web ngoài. Tuy nhiên, nếu bạn lưu JWT đó trong `localStorage` thì lại mở ra rủi ro cực lớn khi gặp **XSS** — đó là lý do kiến trúc web hiện đại hay dùng Cookie `HttpOnly; SameSite=Lax` kết hợp chống CSRF!',
        ],
        table: {
          headers: ['Cơ chế phòng thủ', 'Cách hoạt động cốt lõi', 'Ưu điểm & Lưu ý triển khai'],
          rows: [
            ['**`SameSite=Lax` / `Strict`**', 'Trình duyệt cắt bỏ Cookie khi request POST xuất phát từ trang ngoài (`Lax`) hoặc cắt bỏ trên MỌI cross-site request (`Strict`).', 'Bật chỉ bằng 1 dòng `Set-Cookie`. *Lưu ý:* `Lax` vẫn gửi Cookie khi bấm link `GET` → cấm thay đổi dữ liệu ở route `GET`!'],
            ['**Synchronizer CSRF Token**', 'Server tạo token ngẫu nhiên gắn vào Session, trả cho trang cùng Origin gắn vào Form/Header `X-CSRF-Token`, rồi đối chiếu khi ghi.', 'Chuẩn vàng cho SSR & SPA dùng Cookie; trang ngoài bị SOP chặn không đọc được token. Nhớ dùng so sánh hằng thời gian (`timingSafeEqual`).'],
            ['**Double Submit Cookie**', 'Server gửi 1 cookie không HttpOnly chứa token (hoặc HMAC token); Frontend đọc cookie đó và gửi lại vào header `X-CSRF-Token`.', 'Stateless (không cần lưu token trong Redis). *Lưu ý:* Cần ký HMAC token với session ID để tránh lỗ hổng Cookie Tossing từ subdomain khác!'],
            ['**Kiểm tra `Origin` & `Sec-Fetch-Site`**', 'Backend kiểm tra `Origin` khớp đúng domain tin cậy và từ chối nếu `Sec-Fetch-Site` là `cross-site`.', 'Cực nhanh, không tốn bộ nhớ; trình duyệt cấm JS sửa 2 header này. Nên bật sẵn làm lớp chắn đầu tiên ở API Gateway.'],
          ],
        },
      },
      {
        heading: '2. So sánh rõ ràng 3 mức `SameSite`: `Strict` vs `Lax` vs `None`',
        paragraphs: [
          'Từ năm 2020, Chrome, Edge và Firefox đã đặt mặc định là `SameSite=Lax` nếu server không khai báo, giúp giảm mạnh lượng lỗ hổng CSRF cũ. Tuy nhiên lập trình viên vẫn bắt buộc khai báo tường minh thuộc tính `SameSite` để tránh hành vi khác nhau giữa các trình duyệt và phiên bản cũ.',
        ],
        table: {
          headers: ['Giá trị `SameSite`', 'Bấm link `<a>` từ ngoài vào (`GET`)', 'Form `POST` từ web ngoài', 'Trường hợp sử dụng phù hợp'],
          rows: [
            ['**`Strict`**', 'KHÔNG gửi Cookie (người dùng bị hỏi đăng nhập lại khi bấm link từ Email/Zalo)', 'KHÔNG gửi Cookie', 'Internet Banking, trang quản trị tài chính siêu nhạy cảm (nơi bảo mật ưu tiên hơn tiện lợi).'],
            ['**`Lax`** (Khuyên dùng mặc định)', 'CÓ gửi Cookie (giữ trải nghiệm mượt khi bấm link từ Facebook/Email vào Shopee)', 'KHÔNG gửi Cookie', 'Đa số ứng dụng web, sàn TMĐT, mạng xã hội (bắt buộc đảm bảo mọi route `GET` chỉ đọc).'],
            ['**`None; Secure`**', 'CÓ gửi Cookie', 'CÓ gửi Cookie (Nguy hiểm nếu thiếu CSRF Token!)', 'Chỉ dùng khi thật sự cần nhúng iframe/SSO xuyên domain khác nhau; bắt buộc phải đi kèm `Secure` (HTTPS) và Anti-CSRF Token.'],
          ],
        },
      },
      {
        heading: '3. Giải phẫu trang bẫy CSRF vs Middleware chặn CSRF chuẩn ở Backend',
        paragraphs: [
          'Nhìn vào đoạn code dưới đây bạn sẽ thấy tấn công CSRF đơn giản đáng sợ đến mức nào — chỉ cần 4 dòng HTML bình thường không cần công cụ hack cao siêu. Ngược lại, chỉ cần viết đúng một middleware kiểm tra `Sec-Fetch-Site` + `Origin` + `CSRF Token` (bằng `crypto.timingSafeEqual`) là chặn đứng hoàn toàn.',
        ],
        code: {
          language: 'javascript',
          caption: 'So sánh trang bẫy CSRF (4 dòng HTML) và Middleware phòng thủ đa tầng (Node.js/Express)',
          content: `// ❌ TRANG BẪY tại https://qua-tang-free.xyz (chỉ cần 4 dòng HTML!):
// <form id="f" action="https://bank.vn/api/transfer" method="POST">
//   <input type="hidden" name="to" value="hacker_acc">
//   <input type="hidden" name="amount" value="50000000">
// </form>
// <script>document.getElementById('f').submit();</script>

// ✅ MIDDLEWARE CHỐNG CSRF ĐA TẦNG phía Backend (bank.vn)
const crypto = require('crypto');

const ALLOWED_ORIGINS = new Set(['https://bank.vn']);
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function csrfGuard(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  // Lớp 1: Chặn ngay nếu Fetch Metadata báo cross-site
  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'same-site') {
    return res.status(403).json({ error: 'Blocked cross-site mutation' });
  }

  // Lớp 2: Đối chiếu chặt Origin (bắt buộc có với request ghi từ trình duyệt)
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return res.status(403).json({ error: 'Invalid Origin header' });
  }

  // Lớp 3: Đối chiếu Anti-CSRF Token bằng so sánh hằng thời gian (chống timing attack)
  const sent = String(req.headers['x-csrf-token'] || req.body?._csrf || '');
  const expected = String(req.session?.csrfToken || '');
  const valid =
    sent.length > 0 &&
    sent.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(sent), Buffer.from(expected));

  if (!valid) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token' });
  }
  next();
}`,
        },
      },
      {
        heading: '4. Phân biệt dứt điểm XSS vs CSRF để không bao giờ nhầm khi đi làm & phỏng vấn',
        paragraphs: [
          'Hai lỗ hổng này luôn đi cặp với nhau trong các buổi phỏng vấn Backend/Frontend và kiểm toán bảo mật, nhưng bản chất niềm tin bị khai thác hoàn toàn ngược chiều nhau:',
          '- **XSS** khai thác **niềm tin của Trình duyệt (Người dùng) vào Website**: trình duyệt tin mã HTML/JS mà website trả về là sạch nên chạy luôn mã độc ngay trong nhà nạn nhân.\n- **CSRF** khai thác **niềm tin của Website vào Trình duyệt của Người dùng**: website tin mọi request mang đúng Cookie từ trình duyệt của bạn An là do chính tay bạn An bấm, dù thực ra lệnh đó bị một trang web lạ bên ngoài lén kích hoạt.',
          'Đặc biệt lưu ý mối quan hệ chết người giữa hai lỗi này: **nếu website đã bị dính XSS trên cùng domain, thì MỌI cơ chế chống CSRF (kể cả `SameSite=Strict`, kiểm tra `Origin` và CSRF Token) đều sụp đổ 100%!** Lý do: mã độc XSS chạy ngay trong chính Origin `https://bank.vn` nên nó tự đọc được CSRF Token trong DOM và gửi request mang đúng `Origin: https://bank.vn` như chính chủ!',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Bật `SameSite=Lax` nhưng lại viết chức năng đổi trạng thái bằng method `GET`',
        scenario: 'Lập trình viên thấy tiện nên tạo đường dẫn `GET /account/approve-loan?id=99` hoặc `GET /api/logout` và yên tâm vì đã bật `SameSite=Lax`.',
        impact: 'Khi nạn nhân bấm vào một đường link `<a href="https://bank.vn/account/approve-loan?id=99">Xem ảnh đẹp</a>` trong tin nhắn hoặc trang web ngoài, `SameSite=Lax` VẪN cho gửi Cookie vì đây là điều hướng top-level `GET`! Hành động vẫn bị kích hoạt trái phép.',
        mitigation: 'Tuân thủ tuyệt đối chuẩn HTTP: mọi endpoint `GET`, `HEAD`, `OPTIONS` chỉ được đọc dữ liệu (Safe & Idempotent). Mọi thao tác tạo/sửa/xóa/duyệt bắt buộc dùng `POST`, `PUT`, `PATCH`, `DELETE`.',
      },
      {
        title: 'Ngộ nhận "API của mình chỉ nhận JSON nên không thể bị CSRF bằng `<form>`"',
        scenario: 'Backend dùng Express với middleware tự parse body JSON ngay cả khi `Content-Type` là `text/plain` (hoặc không kiểm tra chặt `Content-Type === "application/json"`).',
        impact: 'Thẻ `<form method="POST" enctype="text/plain">` trên trang ngoài là Simple Request (KHÔNG kích hoạt CORS Preflight!). Hacker đặt `<input name=\'{"to":"hacker","amount":50000000,"x":"\' value=\'"}\'>` để ghép ra chuỗi JSON hợp lệ lọt thẳng vào server!',
        mitigation: 'Kiểm tra nghiêm ngặt `Content-Type` phải là `application/json` (buộc trình duyệt chạy CORS Preflight với mọi request cross-origin) VÀ luôn giữ lớp kiểm tra `SameSite` + `Origin` + CSRF Token.',
      },
      {
        title: 'Login CSRF — Tấn công CSRF ngay cả khi nạn nhân CHƯA đăng nhập!',
        scenario: 'Đội phát triển nghĩ form `POST /login` chưa có phiên đăng nhập nên bỏ qua không bảo vệ CSRF.',
        impact: 'Kẻ tấn công lừa trình duyệt nạn nhân tự động đăng nhập ngầm vào **tài khoản CỦA CHÍNH KẺ TẤN CÔNG**! Nạn nhân không hề biết, tiếp tục tìm kiếm thông tin nhạy cảm, lưu địa chỉ nhà hoặc liên kết thẻ ngân hàng vào đúng tài khoản mà hacker kiểm soát.',
        mitigation: 'Bảo vệ cả endpoint `/login` bằng Pre-login CSRF Token (gắn với session tạm trước đăng nhập) và kiểm tra header `Origin` / `Sec-Fetch-Site`.',
      },
      {
        title: 'Bẫy `SameSite` giữa các Subdomain (`same-site` khác với `same-origin`!)',
        scenario: 'Công ty có trang ngân hàng `app.fintech.vn` và một trang blog cũ `blog.fintech.vn` đang chạy plugin lỗi thời bị dính XSS.',
        impact: '`blog.fintech.vn` và `app.fintech.vn` có cùng **Site** (`fintech.vn`), nên trình duyệt xem request từ `blog.` sang `app.` là **`same-site`** — thuộc tính `SameSite=Strict` KHÔNG chặn Cookie trong trường hợp này!',
        mitigation: 'Dùng thêm lớp **Origin check cứng** (`origin === "https://app.fintech.vn"` — kiểm tra theo `Origin` chứ không chỉ `Site`), dùng prefix `__Host-` cho Session Cookie (`__Host-sid=...; Path=/; Secure; HttpOnly`) để không chia sẻ Cookie qua các subdomain khác.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Quan hệ giữa CORS và phòng chống CSRF',
        junior: 'Nghĩ rằng "trình duyệt báo lỗi đỏ CORS ở tab Console nghĩa là request bị chặn ở máy khách, chưa hề chạm tới server" nên không cần viết chống CSRF.',
        senior: 'Hiểu rõ Simple Request (`<form POST>`, `application/x-www-form-urlencoded`, `text/plain`) bay thẳng tới server và thực thi xong trước khi trình duyệt chặn đọc response. CORS kiểm soát quyền **ĐỌC**, còn CSRF cần chặn quyền **THỰC THI**.',
      },
      {
        topic: 'So sánh chuỗi CSRF Token ở Backend',
        junior: 'Dùng toán tử `if (req.headers["x-csrf-token"] !== req.session.csrfToken)` bình thường và sinh token bằng `Math.random().toString(36)`.',
        senior: 'Sinh token bằng bộ sinh số ngẫu nhiên mật mã học (`crypto.randomBytes(32).toString("hex")`) — không bao giờ dùng `Math.random()` vốn đoán được — và đối chiếu bằng `crypto.timingSafeEqual()` để tránh Timing Attack.',
      },
      {
        topic: 'Bảo vệ các giao dịch giá trị cao (chuyển tiền, đổi email, bật 2FA)',
        junior: 'Cho rằng đã có `SameSite=Lax` và CSRF Token là đủ an toàn tuyệt đối cho mọi chức năng trong app.',
        senior: 'Áp dụng phòng thủ chiều sâu kết hợp **Step-up Authentication (Xác thực lại)**: yêu cầu nhập lại mật khẩu hiện tại, Smart OTP hoặc sinh trắc học cho giao dịch chuyển tiền/đổi bảo mật để chặn cả CSRF, XSS lẫn trường hợp máy tính bị quên khóa màn hình.',
      },
      {
        topic: 'Cấu hình Cookie cho ứng dụng có nhiều subdomain',
        junior: 'Đặt bừa `Domain=.company.vn` cho mọi Cookie để các trang con dùng chung cho tiện.',
        senior: 'Tránh mở rộng phạm vi `Domain`; ưu tiên Cookie gắn chặt theo host (`__Host-sid`) để một subdomain bị xâm nhập (như `marketing.company.vn`) không thể đọc hay ghi đè (Cookie Tossing) lên Cookie của `app.company.vn`.',
      },
    ],
    myths: [
      {
        myth: 'Chỉ cần website bật HTTPS (có ổ khóa xanh) là miễn nhiễm với CSRF.',
        truth: 'Hoàn toàn sai! Kẻ tấn công dễ dàng mua chứng chỉ SSL miễn phí (Let\'s Encrypt) cho `https://qua-tang-free.xyz` và gửi form POST qua HTTPS sang `https://bank.vn`. HTTPS chỉ mã hóa đường truyền, không kiểm tra ý định của người dùng.',
      },
      {
        myth: 'Đổi toàn bộ form sang dùng `POST` (không dùng `GET`) là đã chống được CSRF.',
        truth: 'Sai! Một trang web độc hại có thể tự động gửi `POST` cực dễ bằng thẻ `<form method="POST">` ẩn và `form.submit()` trong JavaScript mà nạn nhân không cần bấm nút nào cả.',
      },
      {
        myth: 'Dùng Cookie có cờ `HttpOnly` sẽ chặn được CSRF.',
        truth: 'Nhầm lẫn giữa XSS và CSRF! `HttpOnly` chỉ cấm JavaScript đọc `document.cookie` (hỗ trợ chống rò rỉ khi có XSS), còn trình duyệt VẪN tự động gắn Cookie `HttpOnly` vào request cross-site nếu bạn không bật `SameSite` và chống CSRF!',
      },
      {
        myth: 'API dành cho ứng dụng Mobile (iOS/Android) gửi `Authorization: Bearer <token>` cũng cần phải làm CSRF Token cho chắc.',
        truth: 'Không cần thiết nếu API đó KHÔNG đọc Cookie! CSRF chỉ tồn tại khi trình duyệt tự động đính kèm chứng thực (Cookie, HTTP Basic Auth, Client Cert). Với header `Authorization: Bearer` gắn thủ công bằng code, trang web ngoài không thể tự gắn thay được.',
      },
    ],
    references: [
      { label: 'OWASP — Cross-Site Request Forgery (CSRF) Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html' },
      { label: 'MDN Web Docs — Fetch Metadata Request Headers (Sec-Fetch-Site)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Sec-Fetch-Site' },
      { label: 'web.dev — SameSite cookies explained', url: 'https://web.dev/articles/samesite-cookies-explained' },
      { label: 'MDN Web Docs — Using HTTP cookies (Cookie Prefixes __Host-)', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies#cookie_prefixes' },
    ],
  },
  realWorld: [
    {
      app: 'Internet Banking Việt Nam (Vietcombank / Techcombank / MB Bank)',
      tag: 'Defense in Depth + OTP',
      title: 'Vì sao chuyển tiền ngân hàng Việt Nam kết hợp tới 4 lớp chống giả mạo yêu cầu?',
      story:
        'Các ngân hàng lớn tại Việt Nam không bao giờ đặt niềm tin vào một lớp bảo vệ trình duyệt duy nhất. Ngoài việc khóa chặt Cookie phiên với `HttpOnly; Secure; SameSite=Strict`, chống CSRF Token trên từng phiên giao dịch và giới hạn thời gian timeout phiên rất ngắn (5–15 phút không thao tác), mọi giao dịch chuyển tiền còn bắt buộc bước xác thực ngoài băng tần (Out-of-band) bằng **Smart OTP** và (theo Quyết định 2345 của NHNN cho giao dịch lớn) **sinh trắc học khuôn mặt đối chiếu CCCD gắn chip**. Nhờ đó, dù một trình duyệt bị lỗi hoặc kẻ xấu có dựng được trang giả mạo hoàn hảo, lệnh chuyển tiền vẫn bị chặn cứng ở lớp xác nhận cuối.',
      takeaway: 'Với hành động không thể đảo ngược (chuyển tiền, xóa tài khoản, đổi email khôi phục), luôn kết hợp chống CSRF ở tầng HTTP + Step-up Authentication.',
    },
    {
      app: 'Sự cố CSRF trên Router Wi-Fi gia đình & mạng nội bộ (SOHO Routers)',
      tag: 'CSRF vào mạng LAN',
      title: 'Khi trang web ngoài Internet tự đổi mật khẩu và DNS của cục Wi-Fi ngay trong nhà bạn!',
      story:
        'Nhiều mẫu router Wi-Fi giá rẻ có trang quản trị nằm ở `http://192.168.1.1` sử dụng mật khẩu mặc định hoặc lưu phiên đăng nhập qua Cookie/HTTP Basic Auth mà không hề có CSRF Token hay `SameSite`. Một chiến dịch tấn công thực tế đã nhúng các form ẩn gửi tới `http://192.168.1.1/dns_setup` ngay trong trang web xem phim lậu. Khi người dùng ở nhà mở trang đó, trình duyệt tự gửi lệnh đổi máy chủ DNS của router sang DNS giả của hacker — từ đó toàn bộ điện thoại và laptop trong nhà khi vào ngân hàng đều bị điều hướng sang trang lừa đảo!',
      takeaway: 'CSRF không chỉ đe dọa website công cộng trên Internet mà còn có thể dùng trình duyệt nạn nhân làm cầu nối tấn công thẳng vào các dịch vụ mạng nội bộ (`localhost`, `192.168.x.x`).',
    },
    {
      app: 'TikTok & các nền tảng mạng xã hội lớn (Bug Bounty CSRF)',
      tag: 'SameSite + Origin Check',
      title: 'Chiếm quyền đổi liên kết tài khoản chỉ vì một endpoint API quên kiểm tra `Content-Type`',
      story:
        'Trong nhiều báo cáo lỗ hổng trả thưởng (Bug Bounty) giá trị hàng chục nghìn USD trên các nền tảng lớn, đội ngũ kỹ sư đã bật CORS chặt và yêu cầu payload JSON, nhưng vô tình bỏ sót 1 endpoint cũ cho phép nhận `Content-Type: text/plain` hoặc phương thức `GET` để tương thích với phiên bản web cũ. Kẻ nghiên cứu bảo mật chỉ cần gửi một thẻ `<form enctype="text/plain">` là vượt qua được kiểm tra CORS Preflight và kích hoạt hành động thay đổi cài đặt tài khoản từ một trang web ngoài. Các nền tảng sau đó đều chuyển sang ép kiểm tra Fetch Metadata (`Sec-Fetch-Site`) đồng bộ ngay tại tầng API Gateway.',
      takeaway: 'Áp dụng chống CSRF tập trung ở Middleware / API Gateway cho MỌI route ghi thay vì nhớ đâu kiểm tra đó từng controller lẻ tẻ.',
    },
  ],
  lab: {
    summary:
      'Thực hành soi trực tiếp header `Origin`, `Sec-Fetch-Site`, `Set-Cookie` (`SameSite`) bằng Chrome DevTools và `curl.exe`, sau đó chạy kịch bản kiểm thử Middleware chống CSRF (Origin + Fetch Metadata + Timing-safe Token) bằng Node.js trên Windows PowerShell.',
    tools: ['Chrome DevTools (Network Tab)', 'PowerShell (Windows 10/11)', 'curl.exe', 'Node.js'],
    steps: [
      {
        title: 'Bước 1: Soi thuộc tính `SameSite` và `HttpOnly` thật của các website lớn bằng `curl.exe`',
        instruction:
          'Mở Windows PowerShell và chạy `curl.exe -sI` tới `https://github.com/login` để quan sát cách GitHub thiết lập cờ `HttpOnly`, `Secure` và `SameSite=Lax` ngay từ lần cấp Cookie đầu tiên.',
        command: 'curl.exe -sI https://github.com/login | Select-String -Pattern "set-cookie"',
        expectedOutput: `set-cookie: _gh_sess=...; Path=/; HttpOnly; Secure; SameSite=Lax
set-cookie: __Host-user_session_same_site=...; Path=/; HttpOnly; Secure; SameSite=Strict`,
        tip: 'Chú ý prefix `__Host-` và `SameSite=Strict` trên cookie phiên của GitHub — chuẩn mực bảo mật hàng đầu thế giới!',
      },
      {
        title: 'Bước 2: Quan sát header `Sec-Fetch-Site` và `Origin` tự động gắn trong DevTools Console',
        instruction:
          'Mở trang web bất kỳ (ví dụ trang khóa học này) → nhấn F12 chọn tab **Network** → chuyển sang tab **Console** và chạy lệnh `fetch()` bên dưới → quay lại tab Network bấm vào request vừa xuất hiện và kiểm tra mục **Request Headers** (`Origin`, `Sec-Fetch-Site: same-origin`).',
        command: 'fetch(window.location.href, { method: "HEAD" }).then(r => console.log("Status:", r.status, "| URL:", r.url));',
        expectedOutput: 'Status: 200 | URL: https://...',
      },
      {
        title: 'Bước 3: Chạy kiểm thử Middleware chặn CSRF theo `Origin` và `Sec-Fetch-Site` bằng Node.js',
        instruction:
          'Trong Windows PowerShell, chạy đoạn kiểm thử Node.js sau để kiểm chứng 3 tình huống: (1) chính chủ `same-origin`, (2) trang bẫy `cross-site`, và (3) link `GET` bị lạm dụng.',
        command:
          'node -e "const guard=(m,orig,site)=>{if([\'GET\',\'HEAD\'].includes(m))return \'ALLOW_READ\';if(site!==\'same-origin\'||orig!==\'https://bank.vn\')return \'403_BLOCKED_CSRF\';return \'200_ALLOW_WRITE\';};console.log(\'Chinh chu POST:\',guard(\'POST\',\'https://bank.vn\',\'same-origin\'));console.log(\'Web bay POST:\',guard(\'POST\',\'https://qua-tang-free.xyz\',\'cross-site\'));console.log(\'Read GET:\',guard(\'GET\',\'https://google.com\',\'cross-site\'));"',
        expectedOutput: `Chinh chu POST: 200_ALLOW_WRITE
Web bay POST: 403_BLOCKED_CSRF
Read GET: ALLOW_READ`,
      },
      {
        title: 'Bước 4: Thực hành sinh và so sánh CSRF Token an toàn thời gian hằng (`timingSafeEqual`)',
        instruction:
          'Chạy lệnh Node.js sau trên PowerShell để thực hành sinh Anti-CSRF Token 256-bit bằng `crypto.randomBytes` và đối chiếu an toàn bằng `crypto.timingSafeEqual`.',
        command:
          'node -e "const c=require(\'crypto\');const tok=c.randomBytes(32).toString(\'hex\');const verify=(a,b)=>a.length===b.length&&c.timingSafeEqual(Buffer.from(a),Buffer.from(b));console.log(\'Token 64 hex:\',tok.slice(0,16)+\'...\');console.log(\'Dung token:\',verify(tok,tok));console.log(\'Sai token:\',verify(tok,\'0\'.repeat(64)));"',
        expectedOutput: `Token 64 hex: 9f4a21c8e30b77d1...
Dung token: true
Sai token: false`,
      },
    ],
    reflectionQuestions: [
      'Tại sao nếu một website đã bị dính lỗ hổng XSS trên chính domain `bank.vn` thì toàn bộ các lớp chống CSRF (`SameSite=Strict`, kiểm tra `Origin`, Anti-CSRF Token) đều bị vô hiệu hóa?',
      'Nếu ứng dụng Mobile (iOS/Android) gọi API bằng header `Authorization: Bearer <jwt>` và hoàn toàn không dùng Cookie, ứng dụng đó có thể bị tấn công CSRF không? Tại sao?',
      'Vì sao `SameSite=Lax` vẫn gửi Cookie khi người dùng bấm vào thẻ `<a href="https://shop.vn/...">` từ trang Facebook, và điều này đặt ra ràng buộc gì cho lập trình viên thiết kế API?',
      'Sự khác biệt giữa `same-site` và `same-origin` ảnh hưởng thế nào khi công ty bạn có nhiều subdomain như `blog.company.vn` và `app.company.vn`?',
    ],
  },
  quiz: [
    {
      id: 'm10-02-q1',
      kind: 'single',
      prompt: 'Bản chất cốt lõi của cuộc tấn công **CSRF (Cross-Site Request Forgery)** là gì?',
      options: [
        'Kẻ tấn công chèn trực tiếp thẻ `<script>` vào trang `bank.vn` để đọc trộm `document.cookie` và gửi về máy chủ bên ngoài',
        'Lừa trình duyệt nạn nhân (đã đăng nhập) tự gửi request giả kèm Cookie từ trang khác sang web đích',
        'Kẻ tấn công nghe lén trên mạng Wi-Fi công cộng để giải mã gói tin HTTPS và lấy nguyên bản mật khẩu đăng nhập của nạn nhân',
        'Kẻ tấn công dùng kỹ thuật cộng chuỗi tham số URL để vượt qua lớp xác thực phiên và đọc toàn bộ bảng số dư trong Database',
      ],
      correctIndex: 1,
      explanation:
        'CSRF không đánh cắp Cookie hay mật khẩu; nó lợi dụng hành vi tự động đính kèm Cookie của trình duyệt để thực hiện hành động trái phép dưới danh nghĩa nạn nhân từ một trang web khác.',
    },
    {
      id: 'm10-02-q2',
      kind: 'single',
      prompt: 'Vì sao trang web độc hại `qua-tang-free.xyz` KHÔNG thể tự đọc giá trị **Anti-CSRF Token** đang nằm trong trang `bank.vn` của nạn nhân?',
      options: [
        'Vì Anti-CSRF Token luôn được trình duyệt mã hóa bằng thuật toán TLS riêng và ẩn khỏi mọi công cụ kiểm tra phần tử DOM',
        'Vì Same-Origin Policy (SOP) cấm JS từ `qua-tang-free.xyz` đọc DOM hay response của `bank.vn`',
        'Vì trình duyệt hiện đại mặc định tắt hoàn toàn JavaScript trên các tên miền cấp cao mới như `.xyz` khi có tương tác chéo',
        'Vì thẻ `<form>` chỉ truyền được dữ liệu dạng văn bản thuần nên không thể gửi chuỗi token hệ thập lục phân dài 64 ký tự',
      ],
      correctIndex: 1,
      explanation:
        'Same-Origin Policy (SOP) là nền tảng giúp Anti-CSRF Token hoạt động: trang khác origin có thể bắn request mù (blind request) sang `bank.vn` nhưng tuyệt đối không thể đọc được token bí mật của `bank.vn` để đính kèm.',
    },
    {
      id: 'm10-02-q3',
      kind: 'incident',
      context:
        'Một lập trình viên tự tin bảo: "API `POST /api/transfer` của mình đã bật CORS chỉ cho phép `https://bank.vn`, nên trang `https://qua-tang-free.xyz` gửi thẻ `<form method="POST">` sang sẽ bị trình duyệt chặn ngay từ máy khách không tới được server!". Vài tuần sau, đội Pentest vẫn khai thác thành công CSRF chuyển tiền!',
      prompt: 'Lập trình viên đã hiểu sai điều gì về CORS và CSRF?',
      options: [
        'Cấu hình CORS trên máy chủ chỉ áp dụng cho lời gọi `fetch()` bất đồng bộ và bị tắt hoàn toàn khi tên miền đang chạy trên HTTPS',
        '`<form method="POST">` là Simple Request nên không có Preflight — trình duyệt vẫn bắn POST + Cookie vào server',
        'Trình duyệt chỉ kiểm tra header `Access-Control-Allow-Origin` khi server trả mã lỗi `4xx/5xx`, còn mã `200 OK` vẫn được bỏ qua',
        'Do server chưa bật `Access-Control-Allow-Credentials: false` nên trình duyệt mặc định coi mọi domain khác đều là cùng nguồn gốc',
      ],
      correctIndex: 1,
      explanation:
        'CORS chủ yếu kiểm soát quyền **ĐỌC** response ở phía trình duyệt, không chặn việc gửi Simple Request (`<form POST>`). Kẻ tấn công CSRF chẳng cần đọc response — chỉ cần server thực thi xong lệnh chuyển tiền là đủ!',
    },
    {
      id: 'm10-02-q4',
      kind: 'incident',
      context:
        'Một sàn thương mại điện tử đã bật `Set-Cookie: sid=...; HttpOnly; Secure; SameSite=Lax` cho toàn bộ người dùng. Tuy nhiên, một thực tập sinh lại viết tính năng hủy đơn hàng bằng route `GET /orders/cancel?id=8821` cho gọn code. Kẻ xấu gửi link ảnh/quà tặng dẫn tới URL đó qua tin nhắn và hàng loạt khách hàng bị hủy đơn hàng loạt!',
      prompt: 'Vì sao cờ `SameSite=Lax` đã bật mà cuộc tấn công CSRF này vẫn thành công?',
      options: [
        'Vì `SameSite=Lax` chỉ bảo vệ các Cookie có tiền tố `__Host-`, còn các Cookie tên thông thường như `sid` vẫn gửi cho mọi request',
        '`SameSite=Lax` vẫn gửi Cookie với điều hướng top-level `GET` — nên route `GET` không được phép thay đổi dữ liệu',
        'Vì tham số query string `?id=8821` khiến trình duyệt tự động hạ cấp chính sách từ `SameSite=Lax` xuống `SameSite=None` để tương thích',
        'Vì `SameSite=Lax` chỉ chặn yêu cầu gửi từ thẻ `<iframe>` nhúng ẩn, còn mọi yêu cầu mở trên tab mới đều được miễn kiểm tra hoàn toàn',
      ],
      correctIndex: 1,
      explanation:
        '`SameSite=Lax` cố tình giữ lại Cookie cho điều hướng top-level `GET` để người dùng bấm link từ email/mạng xã hội vào website không bị đăng xuất. Vì vậy mọi hành động thay đổi dữ liệu bắt buộc phải dùng `POST`/`PUT`/`DELETE` kèm CSRF Token.',
    },
    {
      id: 'm10-02-q5',
      kind: 'single',
      prompt: 'Header nào do trình duyệt hiện đại tự động gắn (và khóa cứng không cho JavaScript giả mạo) giúp Backend nhận biết ngay request đến từ cùng nguồn (`same-origin`) hay từ trang ngoài (`cross-site`)?',
      options: [
        'User-Agent (kết hợp X-Requested-With)',
        'Sec-Fetch-Site (kết hợp Origin)',
        'Access-Control-Request-Method (Preflight)',
        'X-Forwarded-For (kết hợp Host header)',
      ],
      correctIndex: 1,
      explanation:
        '`Sec-Fetch-Site` là Fetch Metadata Header thuộc nhóm Forbidden Header Name mà JavaScript không thể sửa đổi, cho server biết chính xác ngữ cảnh `same-origin`, `same-site` hay `cross-site`.',
    },
    {
      id: 'm10-02-q6',
      kind: 'single',
      prompt: 'Cờ `HttpOnly` trên Session Cookie có tác dụng ngăn chặn tấn công CSRF không?',
      options: [
        'Có — vì `HttpOnly` chặn toàn bộ mã JavaScript ở trang web độc hại không thể tạo request mang theo Cookie sang tên miền khác',
        'Không — `HttpOnly` chỉ cấm JS đọc `document.cookie`, trình duyệt vẫn tự gửi Cookie trong request cross-site',
        'Có — nhưng chỉ phát huy tác dụng khi đi kèm cờ `Secure` để trình duyệt khóa Cookie lại trong duy nhất tab đang mở',
        'Không — trừ khi Cookie đó được lưu song song trong `localStorage` để server đối chiếu ngược lại trước khi xử lý',
      ],
      correctIndex: 1,
      explanation:
        'Đây là nhầm lẫn rất phổ biến! `HttpOnly` bảo vệ Cookie khỏi bị JS đọc trộm khi có XSS, hoàn toàn KHÔNG ngăn trình duyệt tự gửi Cookie đó đi trong một request CSRF.',
    },
  ],
  interview: [
    {
      question:
        'Tại sao nếu website có lỗ hổng XSS ngay trên domain `bank.vn` thì mọi lớp phòng thủ chống CSRF (kể cả `SameSite=Strict` và Anti-CSRF Token) đều sụp đổ hoàn toàn?',
      answer:
        'Toàn bộ các cơ chế phòng thủ CSRF đều dựa trên giả định kẻ tấn công đang đứng ở **một trang web khác (Cross-Origin / Cross-Site)**. Nhưng khi có **XSS**, mã JavaScript của kẻ tấn công chạy **ngay bên trong chính Origin `https://bank.vn`**: (1) Mọi request nó gửi đi đều là `same-origin` nên `SameSite=Strict` và `Origin` check đều cho qua 100%; (2) Nó đọc trực tiếp Anti-CSRF Token từ DOM hoặc gọi `GET /csrf-token` rồi đính kèm vào lệnh chuyển tiền y hệt người dùng thật. Do đó chống XSS luôn là điều kiện tiên quyết để bảo vệ tính nguyên vẹn của phòng thủ CSRF.',
    },
    {
      question:
        'Trong mô hình SPA React (`https://app.fintech.vn`) gọi API (`https://api.fintech.vn`) bằng Session Cookie `HttpOnly`, bạn sẽ kết hợp CORS, SameSite và CSRF Token như thế nào cho chuẩn?',
      answer:
        'Vì `app.fintech.vn` và `api.fintech.vn` là **khác Origin** nhưng **cùng Site** (`fintech.vn`), ta thiết kế 4 điểm ăn khớp: (1) Session Cookie đặt `HttpOnly; Secure; SameSite=Lax` (vẫn gửi được giữa `app.` và `api.` vì cùng site, nhưng chặn mọi trang ngoài như `evil.xyz`); (2) API bật CORS tường minh `Access-Control-Allow-Origin: https://app.fintech.vn` (tuyệt đối không dùng `*`) và `Access-Control-Allow-Credentials: true`; (3) Frontend gọi `GET /csrf-token` lấy token gắn theo phiên, gửi lại qua custom header `X-CSRF-Token` kèm `Content-Type: application/json` (buộc chạy CORS Preflight); (4) Backend kiểm tra chặt `Origin === "https://app.fintech.vn"` và xác thực token bằng `crypto.timingSafeEqual`.',
    },
    {
      question:
        'So sánh ưu nhược điểm giữa **Synchronizer Token Pattern** và **Double Submit Cookie Pattern** trong hệ thống có nhiều server chạy sau Load Balancer?',
      answer:
        '**Synchronizer Token** lưu token bí mật trong Session Store dùng chung (như Redis) phía server — độ bảo mật cao nhất, không sợ subdomain khác cấy cookie giả, nhưng yêu cầu hạ tầng lưu trạng thái (Redis/DB). **Double Submit Cookie** không cần lưu state phía server (gửi token vừa trong Cookie vừa trong header `X-CSRF-Token` rồi so hai giá trị khớp nhau), giúp scale rất nhẹ. Tuy nhiên Double Submit Cookie bản thô dễ bị tấn công *Cookie Tossing* nếu có một subdomain khác bị dính XSS và ghi đè cookie lên `.company.vn`; vì vậy bản nâng cấp chuẩn OWASP là **Signed Double-Submit Cookie** (ký HMAC bằng khóa bí mật của server gắn kèm `sessionId`).',
    },
  ],
  deliverable: {
    title: 'Thiết kế kiến trúc phòng chống CSRF đa tầng cho SPA Fintech dùng Cookie Session',
    brief: `Một ứng dụng ví điện tử gồm Frontend \`https://app.fintech.vn\` và Backend API \`https://api.fintech.vn\` sử dụng Session Cookie \`HttpOnly\`. Công ty còn có một trang blog Marketing đặt tại \`https://blog.fintech.vn\`.
Hãy trình bày bản thiết kế phòng thủ CSRF đầy đủ gồm 4 phần:
1) Thuộc tính chi tiết của \`Set-Cookie\` cho Session Cookie (giải thích vì sao chọn \`Lax\` hay \`Strict\` và cách tránh rủi ro từ \`blog.fintech.vn\`).
2) Luồng cấp và xác thực Anti-CSRF Token giữa Frontend và Backend.
3) Quy tắc kiểm tra \`Origin\`, \`Sec-Fetch-Site\`, \`Content-Type\` và cấu hình CORS chuẩn phía Backend.
4) Biện pháp bổ sung cho endpoint cực nhạy cảm \`POST /api/transfer\`.`,
    rubric: [
      '25% Cấu hình Cookie chuẩn: `HttpOnly; Secure; SameSite=Lax`, giới hạn phạm vi host/domain hợp lý, nhận diện rủi ro `same-site` từ `blog.fintech.vn`',
      '25% Thiết kế rõ ràng luồng Anti-CSRF Token (sinh bằng CSPRNG, gửi qua header `X-CSRF-Token`, so sánh `timingSafeEqual`)',
      '25% Kiểm tra chặt `Origin === "https://app.fintech.vn"`, ép `Content-Type: application/json`, cấu hình CORS tường minh (KHÔNG `*` cùng `Allow-Credentials: true`)',
      '25% Bổ sung Step-up Authentication (Smart OTP / re-auth) cho `POST /api/transfer` và khẳng định nguyên tắc cấm dùng `GET` để đổi trạng thái',
    ],
    sampleSolution: `- **1) Session Cookie:**
  - \`Set-Cookie: __Host-sid=<random>; Path=/; HttpOnly; Secure; SameSite=Lax\` (hoặc gắn đúng \`Domain=api.fintech.vn\` để \`blog.fintech.vn\` không thể đọc hay ghi đè Cookie Tossing). Vì \`app.fintech.vn\` và \`api.fintech.vn\` cùng site \`fintech.vn\`, \`SameSite=Lax\` vẫn hoạt động bình thường nhưng chặn sạch các domain ngoài.
- **2) Luồng Anti-CSRF Token (Synchronizer Token):**
  - Khi user đăng nhập thành công, server sinh \`csrfToken = crypto.randomBytes(32).toString('hex')\` lưu kèm session trong Redis.
  - Frontend gọi \`GET https://api.fintech.vn/csrf-token\` (với \`credentials: 'include'\`) để lấy token giữ trong bộ nhớ RAM (không lưu \`localStorage\`), rồi gắn vào header \`X-CSRF-Token\` cho mọi request \`POST/PUT/PATCH/DELETE\`.
  - Backend đối chiếu bằng \`crypto.timingSafeEqual\`, đồng thời xoay vòng (rotate) token mới mỗi lần đăng nhập lại.
- **3) Origin, Fetch Metadata & CORS cứng:**
  - Chặn \`403\` nếu \`req.headers.origin !== 'https://app.fintech.vn'\` (loại bỏ luôn rủi ro từ \`blog.fintech.vn\` dù cùng site!).
  - Ép cứng \`Content-Type: application/json\` (từ chối \`text/plain\` và \`x-www-form-urlencoded\` trên API JSON).
  - CORS chỉ mở đúng: \`Access-Control-Allow-Origin: https://app.fintech.vn\`, \`Access-Control-Allow-Credentials: true\`, \`Access-Control-Allow-Headers: Content-Type, X-CSRF-Token\`.
- **4) Bảo vệ tầng nghiệp vụ cho \`POST /api/transfer\`:**
  - Bắt buộc đính kèm mã Smart OTP / xác thực sinh trắc học theo từng giao dịch + Idempotency-Key chống gửi lặp; tuyệt đối cấm mọi route \`GET\` làm thay đổi trạng thái.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question:
        'So sánh thật ngắn gọn trong 1–2 câu sự khác biệt cốt lõi giữa XSS và CSRF để cả team junior không bao giờ nhầm lẫn khi review code?',
      expectedPoints:
        '**XSS** khai thác **niềm tin của trình duyệt (người dùng) vào website** — kẻ xấu chèn mã chạy ngay bên trong website đó; còn **CSRF** khai thác **niềm tin của website vào trình duyệt của người dùng** — kẻ xấu đứng ở trang web khác nhưng lừa trình duyệt tự gửi request kèm Cookie sang website đích.',
    },
    {
      role: 'Security Lead',
      question:
        'Trang đăng nhập `POST /login` xảy ra khi người dùng CHƯA hề đăng nhập — vậy tại sao các chuyên gia bảo mật vẫn cảnh báo về lỗ hổng **Login CSRF**?',
      expectedPoints:
        'Trong **Login CSRF**, kẻ tấn công lừa trình duyệt nạn nhân âm thầm gửi form đăng nhập bằng **tài khoản CỦA CHÍNH KẺ TẤN CÔNG**! Nạn nhân không nhận ra mình đang dùng nhầm tài khoản của hacker, nên mọi lịch sử tìm kiếm, địa chỉ nhà, hoặc thẻ thanh toán họ thêm vào sau đó đều rơi thẳng vào tay kẻ tấn công. Cách phòng là gắn Pre-login CSRF Token và kiểm tra `Origin` / `Sec-Fetch-Site` ngay cả cho route `/login`.',
    },
    {
      role: 'SRE / Vận hành',
      question:
        'Sau khi đội Backend bật Middleware kiểm tra CSRF Token + `Origin` lên Production, bỗng nhiên 15% yêu cầu thanh toán từ đối tác Webhook (VNPay/MoMo gọi server-to-server) và một số tab người dùng mở qua đêm bị lỗi `403 Invalid CSRF Token`! Bạn xử lý sự cố và khắc phục kiến trúc ra sao?',
      expectedPoints:
        '(1) **Webhook Server-to-Server** (VNPay/MoMo gọi tới Backend) KHÔNG dùng trình duyệt và KHÔNG dùng Session Cookie nên không bao giờ gửi `Origin` hay CSRF Token — phải tách riêng route `/webhooks/*`, bỏ qua CSRF middleware và xác thực bằng **chữ ký số HMAC-SHA256 + IP allow-list**! (2) **Tab mở qua đêm bị 403** xảy ra khi Redis session/CSRF token hết hạn trong lúc trang vẫn đang mở — Frontend cần bắt mã lỗi `403` do hết hạn CSRF, tự gọi lại `/csrf-token` (hoặc nhắc đăng nhập lại nếu session đã hết) và theo dõi metric `csrf_rejected_total` trên Grafana phân tách theo nguyên nhân (`origin_mismatch` vs `token_expired`) để phân biệt lỗi UX với cuộc tấn công thật.',
    },
  ],
};
