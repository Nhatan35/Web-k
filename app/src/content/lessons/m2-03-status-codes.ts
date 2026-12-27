import type { Lesson } from '../../types';

export const m2_03_status_codes: Lesson = {
  slug: 'm2-03-status-codes',
  module: 2,
  order: 3,
  code: '2.3',
  title: 'Status codes — ngôn ngữ báo trạng thái',
  subtitle: 'Hiểu tận gốc 5 nhóm mã 1xx–5xx và phân biệt rạch ròi các cặp kinh điển khi đi làm: 401 vs 403, 502 vs 503 vs 504, 301 vs 302/307 và 304 Cache.',
  minutes: 20,
  level: 'beginner',
  simulator: 'status-detective',
  practicalGoal: {
    goal: 'Đọc đúng 3 chữ số HTTP Status Code để khoanh vùng lập tức lỗi nằm ở Client, Gateway hay Backend/Database, và thiết kế quy ước mã lỗi chuẩn cho cả team Frontend – Backend – SRE.',
    applications: [
      {
        situation: 'Trực sự cố lúc 2 giờ sáng khi trang web bán hàng hoặc bán vé gặp lỗi hàng loạt',
        howYouUseIt: 'Nhìn mã trả về tại Nginx/Cloudflare: `502` → kiểm tra App crash/OOM; `504` → kiểm tra câu SQL/API bên thứ ba chạy quá chậm; `503` → server quá tải hoặc đang bảo trì.',
      },
      {
        situation: 'Lập trình bộ chặn lỗi tự động (Axios / Fetch Interceptor) ở Frontend',
        howYouUseIt: 'Gặp `401` → tự gọi Refresh Token hoặc đưa về màn hình Đăng nhập; gặp `403` → hiện thông báo "Không có quyền", tuyệt đối KHÔNG logout; gặp `429` → đọc `Retry-After` để đếm ngược.',
      },
      {
        situation: 'Cấu hình chuyển hướng tên miền, chiến dịch Marketing hoặc trang bảo trì',
        howYouUseIt: 'Chỉ dùng `301`/`308` khi đổi URL vĩnh viễn (`http` → `https`); mọi trang bảo trì tạm thời hay chuyển hướng đăng nhập bắt buộc dùng `302`/`307` để tránh trình duyệt cache chết!',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'DevOps / SRE', 'QA / SEO Specialist'],
  },
  outcomes: [
    'Thuộc lòng ý nghĩa 5 nhóm mã trạng thái HTTP chuẩn RFC 9110 (`1xx`, `2xx`, `3xx`, `4xx`, `5xx`) và các mã xuất hiện hằng ngày',
    'Phân biệt rạch ròi cặp `401 Unauthorized` (chưa xác thực) vs `403 Forbidden` (đã xác thực nhưng không đủ quyền)',
    'Phân biệt chính xác bộ ba sự cố `502 Bad Gateway`, `503 Service Unavailable` và `504 Gateway Timeout` khi vận hành hệ thống',
    'Hiểu bẫy Cache vĩnh viễn của `301`, sự khác nhau giữa `302` vs `307`, và sức mạnh tiết kiệm băng thông của `304 Not Modified`',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client / App', sublabel: 'Đọc mã 3 chữ số', x: 145, y: 230 },
    { id: 'gw', kind: 'lb', label: 'Nginx / Gateway', sublabel: '429 · 502 · 503 · 504', x: 425, y: 230 },
    { id: 'app', kind: 'server', label: 'Backend App', sublabel: '200 · 401 · 403 · 500', x: 695, y: 155 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'Truy vấn dữ liệu', x: 850, y: 330 },
  ],
  edges: [
    { from: 'client', to: 'gw', label: 'HTTP Request' },
    { from: 'gw', to: 'app', label: 'Reverse Proxy' },
    { from: 'app', to: 'db', label: 'SQL / Redis', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Vì sao máy tính cần mã 3 chữ số thay vì câu chữ "Lỗi rồi bạn ơi"?',
      shortTitle: 'Cần mã 3 số',
      phase: 'problem',
      body: 'Con người có thể đọc câu chữ tiếng Việt hay tiếng Anh trong JSON, nhưng **Trình duyệt, CDN, Googlebot và Load Balancer là máy móc** — chúng cần một con số 3 chữ số thống nhất toàn cầu để tự động hành động: có nên chuyển hướng không, có nên lưu cache không, hay phải nổ còi báo động cho kỹ sư trực đêm!',
      visibleNodes: ['client', 'gw', 'app'],
      highlight: ['client', 'gw'],
      packets: [{ from: 'app', to: 'client', type: 'response', label: '1xx · 2xx · 3xx · 4xx · 5xx' }],
      metrics: { 'Tổng cộng': '5 nhóm (1xx → 5xx)', 'Chuẩn': 'RFC 9110 Sec 15' },
    },
    {
      title: 'Bước 2: Nhóm `1xx` (Thông báo tạm) — "Đợi một chút, đường dây đang chuyển!"',
      shortTitle: '1xx Đang chờ',
      phase: 'setup',
      body: 'Nhóm **`1xx` (Informational)** hiếm gặp với người mới nhưng rất quan trọng ở tầng sâu: phổ biến nhất là **`101 Switching Protocols`** khi trình duyệt nâng cấp kết nối HTTP thường lên **WebSocket** cho ứng dụng chat thời gian thực (Zalo, Messenger), hoặc `100 Continue` trước khi tải file cực lớn.',
      visibleNodes: ['client', 'gw', 'app'],
      highlight: ['gw'],
      packets: [
        { from: 'client', to: 'app', type: 'request', label: 'Upgrade: websocket' },
        { from: 'app', to: 'client', type: 'event', label: '101 Switching Protocols' },
      ],
      metrics: { '100': 'Continue', '101': 'Đổi sang WebSocket' },
    },
    {
      title: 'Bước 3: Nhóm `2xx` (Xanh lá) — Mọi thứ đã xử lý thành công!',
      shortTitle: '2xx Ngon lành',
      phase: 'solution',
      body: 'Đầu **`2`** là tín hiệu xanh ngon lành: **`200 OK`** (đọc/cập nhật xong), **`201 Created`** (tạo mới đơn hàng/tài khoản kèm header `Location`), **`202 Accepted`** (đã nhận việc đưa vào hàng đợi xử lý nền), **`204 No Content`** (xóa thành công, Body trống 0 byte), và **`206 Partial Content`** (tải từng đoạn video YouTube).',
      visibleNodes: ['client', 'gw', 'app', 'db'],
      highlight: ['app'],
      packets: [
        { from: 'client', to: 'app', type: 'request', label: 'POST /orders' },
        { from: 'app', to: 'db', type: 'event', label: 'INSERT order #8899' },
        { from: 'app', to: 'client', type: 'response', label: '201 Created ✓' },
      ],
      metrics: { '200': 'OK', '201': 'Created', '204': 'No Content' },
    },
    {
      title: 'Bước 4: Nhóm `3xx` chuyển hướng — cẩn thận bẫy `301` (vĩnh viễn) vs `302` (tạm thời)!',
      shortTitle: '301 vs 302',
      phase: 'solution',
      body: 'Khi đổi địa chỉ URL, Server trả đầu **`3`** kèm header `Location`. **`301 Moved Permanently`** báo dời nhà vĩnh viễn (trình duyệt & Google **nhớ chết vào ổ đĩa**!). **`302 Found`** và **`307 Temporary Redirect`** chỉ chuyển hướng tạm thời (dùng cho trang bảo trì, đăng nhập). Riêng `307`/`308` cam kết **giữ nguyên Method `POST`** không bị đổi thành `GET`!',
      visibleNodes: ['client', 'gw'],
      highlight: ['gw'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'GET http://shop.vn' },
        { from: 'gw', to: 'client', type: 'event', label: '301 → Location: https://shop.vn' },
      ],
      metrics: { '301 / 308': 'Vĩnh viễn (Cache mạnh)', '302 / 307': 'Tạm thời' },
      callouts: [
        {
          kind: 'myth',
          title: 'Sai lầm đau thương nhất với 301!',
          text: 'Lỡ cấu hình `301` chuyển trang chủ sang `/bao-tri` trong 5 phút rồi tắt đi, nhưng trình duyệt của khách đã **lưu cứng 301 trong ổ đĩa** — nhiều ngày sau họ vẫn bị đẩy sang trang bảo trì dù server đã chạy lại!',
        },
      ],
    },
    {
      title: 'Bước 5: Ngôi sao tăng tốc web trong nhóm `3xx` — `304 Not Modified`',
      shortTitle: '304 Cache',
      phase: 'solution',
      body: '`304` không phải chuyển hướng mà là **phép màu tiết kiệm băng thông**! Trình duyệt hỏi: *"File `app.js` 500 KB tôi tải hôm qua (mã `ETag: v1`) nay có đổi không?"*. Server kiểm tra thấy y hệt, chỉ trả **`304 Not Modified`** (không gửi Body — tốn vài trăm byte) để trình duyệt lấy ngay bản cũ trên ổ cứng dùng tiếp!',
      visibleNodes: ['client', 'gw'],
      highlight: ['client', 'gw'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'If-None-Match: "v1"' },
        { from: 'gw', to: 'client', type: 'response', label: '304 Not Modified (0 byte Body!)' },
      ],
      metrics: { 'Body trả về': '0 byte', 'Lợi ích': 'Tiết kiệm > 95% băng thông' },
      callouts: [
        {
          kind: 'changed',
          text: 'Thấy mã `304` màu xám trong tab Network là dấu hiệu **rất tốt** — trang web đang tận dụng Cache thông minh thay vì bắt bạn tải lại hàng megabyte dữ liệu cũ!',
        },
      ],
    },
    {
      title: 'Bước 6: Nhóm `4xx` (Cam) — phân biệt sống còn `401 Unauthorized` vs `403 Forbidden`',
      shortTitle: '401 vs 403',
      phase: 'problem',
      body: 'Thấy đầu **`4`** là lỗi từ phía **Client gửi lên** (hệ thống server vẫn khỏe!). Cặp dễ nhầm nhất: **`401 Unauthorized`** thực chất nghĩa là **chưa xác thực (Unauthenticated)** — bạn chưa đăng nhập hoặc Token đã hết hạn → App tự gọi Refresh Token hoặc hiện form Login. Còn **`403 Forbidden`** là **đã biết bạn là ai**, nhưng tài khoản thường không đủ quyền vào trang Admin!',
      visibleNodes: ['client', 'gw', 'app'],
      highlight: ['client', 'app'],
      packets: [
        { from: 'client', to: 'app', type: 'request', label: 'GET /admin (User thường)' },
        { from: 'app', to: 'client', type: 'error', label: '403 Forbidden (Không có quyền!)' },
      ],
      metrics: { '401': 'Chưa đăng nhập / Hết hạn', '403': 'Đã login nhưng bị cấm' },
      callouts: [
        {
          kind: 'key',
          text: 'Mẹo nhớ suốt đời: **`401` = "Bạn là ai?" (Who are you?)**, còn **`403` = "Tôi biết bạn là An, nhưng bạn không được vào phòng này!" (No permission!)**.',
        },
      ],
    },
    {
      title: 'Bước 7: Bộ mã `4xx` gặp hằng ngày — `400`, `404`, `409`, `422` và `429`',
      shortTitle: '404 409 429',
      phase: 'problem',
      body: 'Ngoài 401/403, hãy nắm chắc 5 mã sau: **`400 Bad Request`** (JSON lỗi cú pháp/thiếu trường), **`404 Not Found`** (URL không tồn tại — server vẫn đang sống!), **`409 Conflict`** (trùng email đã đăng ký hoặc trùng tồn kho), **`422 Unprocessable Content`** (JSON đúng cú pháp nhưng sai logic, ví dụ tuổi = -5), và **`429 Too Many Requests`** (spam quá nhanh bị Rate Limit chặn kèm `Retry-After`).',
      visibleNodes: ['client', 'gw', 'app'],
      highlight: ['gw'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'Bấm gửi OTP 20 lần / phút' },
        { from: 'gw', to: 'client', type: 'error', label: '429 Too Many Requests (Retry-After: 60)' },
      ],
      metrics: { '409': 'Xung đột dữ liệu', '429': 'Rate Limiting' },
    },
    {
      title: 'Bước 8: Nhóm `5xx` (Đỏ báo động) — giải phẫu bộ ba `500`, `502`, `503` và `504`!',
      shortTitle: '500 502 504',
      phase: 'problem',
      body: 'Đầu **`5`** nghĩa là **lỗi nằm ở phía Server** — chuông trực đêm lập tức reo! **`500 Internal Server Error`** là code Backend văng lỗi chưa bắt (`NullPointerException`). **`502 Bad Gateway`** nghĩa là Nginx sống nhưng Backend phía sau đã **sập/crash**! **`503 Service Unavailable`** là quá tải hoặc đang bảo trì. Còn **`504 Gateway Timeout`** là Backend vẫn sống nhưng câu SQL chạy chậm 90s khiến Nginx chờ quá 60s phải tự ngắt!',
      visibleNodes: ['client', 'gw', 'app', 'db'],
      highlight: ['gw', 'app', 'db'],
      packets: [
        { from: 'client', to: 'gw', type: 'request', label: 'Mua vé concert 20:00' },
        { from: 'gw', to: 'app', type: 'request', label: 'Chuyển tiếp tới Backend' },
        { from: 'app', to: 'db', type: 'lost', label: 'DB treo 90s / App crash OOM!' },
        { from: 'gw', to: 'client', type: 'error', label: '502 (Chết) hoặc 504 (Quá chậm)' },
      ],
      metrics: { '502': 'Backend crash', '503': 'Quá tải/Bảo trì', '504': 'Backend quá chậm' },
      callouts: [
        {
          kind: 'good',
          text: 'Thấy `502` hay `504` là biết ngay **cửa trước (Nginx/Cloudflare) vẫn khỏe** — kỹ sư chạy thẳng vào xem log App Server (`502`) hoặc Slow Query Database (`504`)!',
        },
      ],
    },
    {
      title: 'Bước 9: Tóm tắt 5 nhóm Status Code & thử sức với Thám tử Status Code',
      shortTitle: 'Tóm tắt 2.3',
      phase: 'recap',
      body: 'Nhớ nhanh bản đồ 5 chữ số đầu: **1xx** Đang chuyển tiếp · **2xx** Ngon lành · **3xx** Đi hướng khác / Dùng Cache · **4xx** Lỗi phía Client gửi · **5xx** Lỗi hệ thống Server hỏng! Sang Tab ④ để chơi ngay mô phỏng **Thám tử Status Code** xử lý 6 sự cố thực chiến.',
      visibleNodes: ['client', 'gw', 'app', 'db'],
      packets: [{ from: 'app', to: 'client', type: 'response', label: 'Đọc đúng mã — bắt đúng bệnh!' }],
      metrics: { 'Thực hành': 'Thám tử Status Code', 'Bài kế tiếp': '2.4 HTTP Headers' },
    },
  ],
  theory: {
    intro:
      'HTTP Status Code là ngôn ngữ chẩn đoán nhanh nhất nối liền Frontend, Backend, QA và đội Vận hành (SRE). Một con số 3 chữ số chính xác không chỉ giúp trình duyệt và CDN tự xử lý thông minh (chuyển hướng, cache, retry), mà còn quyết định lúc 2 giờ sáng hệ thống giám sát có đánh thức đúng kỹ sư dậy sửa sự cố hay không.',
    beginnerAnalogy: {
      headline: '5 nhóm Status Code giống hệt 5 kiểu phản hồi khi bạn gọi điện đặt bàn nhà hàng!',
      story:
        'Hãy tưởng tượng bạn (Client) gọi điện tới lễ tân nhà hàng (`Nginx / Gateway`), và lễ tân liên lạc xuống khu bếp (`Backend + Database`):\n- **1xx (Chờ một lát nhé):** *"Alo lễ tân nghe rồi, anh giữ máy 1 giây em chuyển sang đường dây riêng phục vụ trực tiếp nhé!"* (`101 Switching Protocols`).\n- **2xx (Xong xuôi!):** *"Dạ đặt bàn thành công rồi ạ!"* (`200 OK`), *"Em đã tạo mới mã đặt bàn #8899 cho anh!"* (`201 Created`), *"Em đã hủy bàn xong, không có hóa đơn nào cần trả thêm!"* (`204 No Content`).\n- **3xx (Đổi địa chỉ / Dùng lại menu cũ):** *"Nhà hàng chuyển vĩnh viễn sang số 88 đối diện rồi ạ!"* (`301`), *"Hôm nay sảnh A sửa điện nên tạm mời anh sang sảnh B"* (`302`), *"Thực đơn hôm nay y hệt tờ anh đang cầm trong túi, không cần in lại đâu!"* (`304 Not Modified`).\n- **4xx (Lỗi do khách yêu cầu sai):** *"Anh nói không rõ ngày giờ"* (`400`), *"Anh chưa xuất trình thẻ thành viên"* (`401`), *"Thẻ thường không vào được phòng VIP"* (`403`), *"Nhà hàng không có món Phở Cá Mập"* (`404`), *"Bàn số 5 vừa có người đặt trùng giây rồi"* (`409`), *"Anh gọi liên tục 50 cuộc trong 1 phút, xin đợi 60 giây nữa nhé!"* (`429`).\n- **5xx (Bếp nhà hàng gặp sự cố):** *"Bếp trưởng lỡ tay làm rơi chảo rồi"* (`500`), *"Lễ tân gọi bộ đàm xuống bếp không thấy ai nhấc máy vì bếp mất điện!"* (`502`), *"Quán đang sửa ống nước tạm đóng cửa 10 phút"* (`503`), *"Lễ tân chờ bếp nấu món này hơn 1 tiếng chưa thấy bưng ra nên đành báo hết giờ chờ!"* (`504`).',
      mapping: [
        { realLife: 'Lễ tân chuyển máy sang đường dây riêng', techConcept: '`1xx` (`100`, `101`)', meaning: 'Phản hồi trung gian báo yêu cầu đang tiếp tục hoặc nâng cấp giao thức.' },
        { realLife: 'Đặt bàn / tạo đơn / hủy bàn thành công', techConcept: '`2xx` (`200`, `201`, `204`, `206`)', meaning: 'Server đã tiếp nhận và thực thi thành công yêu cầu.' },
        { realLife: 'Chuyển sang chi nhánh khác / dùng thực đơn cũ', techConcept: '`3xx` (`301`, `302`, `304`, `307`)', meaning: 'Chuyển hướng sang URL mới hoặc báo tái sử dụng bản Cache cục bộ.' },
        { realLife: 'Khách thiếu thẻ, sai quyền, gọi spam', techConcept: '`4xx` (`400`, `401`, `403`, `404`, `409`, `429`)', meaning: 'Lỗi từ phía Client — sửa yêu cầu, đăng nhập lại hoặc đợi hết Rate Limit.' },
        { realLife: 'Bếp cháy, bếp sập điện hoặc nấu quá lâu', techConcept: '`5xx` (`500`, `502`, `503`, `504`)', meaning: 'Lỗi từ phía hệ thống Server/Gateway/DB — đội kỹ sư cần vào cuộc ngay.' },
      ],
    },
    sections: [
      {
        heading: '1. Bản đồ toàn cảnh các Status Code thực chiến nhất theo RFC 9110',
        paragraphs: [
          'Chuẩn HTTP định nghĩa hơn 60 mã trạng thái, nhưng đi làm thực tế bạn chỉ cần thuộc lòng và dùng đúng khoảng **18 mã cốt lõi** dưới đây để xử lý trơn tru 99% mọi tình huống:',
        ],
        table: {
          headers: ['Nhóm', 'Mã tiêu biểu', 'Ý nghĩa kỹ thuật & cách ứng xử chuẩn'],
          rows: [
            ['**1xx**', '`101 Switching Protocols`', 'Nâng cấp kết nối từ HTTP sang WebSocket (`Upgrade: websocket`).'],
            ['**2xx**', '`200 OK` · `201 Created` · `204 No Content` · `206 Partial`', '`200` đọc/sửa xong; `201` tạo mới thành công (kèm `Location`); `204` xóa xong không có body; `206` tải từng khúc video/file lớn.'],
            ['**3xx**', '`301`/`308` · `302`/`307` · `304 Not Modified`', '`301`/`308` chuyển vĩnh viễn (SEO & Cache mạnh); `302`/`307` chuyển tạm thời; `304` báo file chưa đổi để trình duyệt dùng Cache.'],
            ['**4xx**', '`400` · `401` · `403` · `404` · `405` · `409` · `422` · `429`', 'Lỗi phía Client: sai cú pháp (`400`), chưa xác thực (`401`), không đủ quyền (`403`), sai URL (`404`), sai Method (`405`), trùng dữ liệu (`409`), sai nghiệp vụ (`422`), spam quá nhanh (`429`).'],
            ['**5xx**', '`500` · `502` · `503` · `504`', 'Lỗi phía Server: code crash (`500`), backend sau Gateway chết (`502`), quá tải/bảo trì (`503`), backend phản hồi quá chậm (`504`).'],
          ],
        },
      },
      {
        heading: '2. Giải phẫu bộ ba trực sự cố: `502 Bad Gateway` vs `503` vs `504 Gateway Timeout`',
        paragraphs: [
          'Khi hệ thống chạy qua Reverse Proxy / Load Balancer (như Nginx, Cloudflare, AWS ALB) đặt phía trước cụm Backend, ba mã lỗi `502`, `503`, `504` là manh mối vàng giúp kỹ sư SRE xác định nguyên nhân chỉ trong 10 giây đầu tiên:',
        ],
        table: {
          headers: ['Mã lỗi', 'Tình trạng Reverse Proxy', 'Tình trạng Backend phía sau', 'Hướng kiểm tra ngay lập tức'],
          rows: [
            ['`502 Bad Gateway`', 'Sống khỏe', 'Bị crash (OOM Kill, lỗi cú pháp, chưa bật port) hoặc đóng socket đột ngột giữa chừng', 'Kiểm tra tiến trình Node/Java/Docker có bị restart liên tục không; xem `dmesg` tìm OOM Kill.'],
            ['`503 Service Unavailable`', 'Sống khỏe', 'Đang bảo trì, quá tải cạn pool kết nối, hoặc không có instance nào vượt qua Health Check', 'Xem trang trạng thái bảo trì, tăng số replica/Auto-Scaling, kiểm tra header `Retry-After`.'],
            ['`504 Gateway Timeout`', 'Sống khỏe', 'Vẫn đang chạy nhưng xử lý quá chậm (ví dụ SQL chạy 75s vượt mức `proxy_read_timeout 60s`)', 'Kiểm tra Slow Query Database, khóa bảng (DB deadlock) hoặc API bên thứ ba bị treo không phản hồi.'],
          ],
        },
      },
      {
        heading: '3. Cách Nginx phản ứng sinh ra `502` và `504` trong cấu hình thực tế',
        paragraphs: [
          'Nhìn trực tiếp đoạn cấu hình Nginx kinh điển dưới đây sẽ giúp bạn hiểu vì sao cùng 1 cụm Backend nhưng có lúc khách thấy `502`, có lúc lại thấy `504`:',
        ],
        code: {
          language: 'nginx',
          caption: 'Cấu hình Reverse Proxy Nginx và ranh giới sinh mã 502 / 503 / 504',
          content: `location /api/ {
    proxy_pass http://backend_cluster;

    # Thời gian tối đa Nginx chờ bắt tay kết nối tới Backend (mặc định 60s)
    proxy_connect_timeout 5s;

    # Thời gian tối đa chờ Backend xử lý xong và trả dữ liệu
    # Nếu câu SQL chạy 35 giây -> Nginx tự cắt và trả: 504 Gateway Timeout!
    proxy_read_timeout 30s;
}

# Nếu tiến trình Backend ở cổng 3000 bị sập (Connection refused)
# hoặc trả gói tin hỏng -> Nginx trả ngay lập tức: 502 Bad Gateway!
# Nếu kích hoạt giới hạn tốc độ (limit_req) -> Nginx trả: 429 Too Many Requests!`,
        },
      },
      {
        heading: '4. Chi tiết tinh tế giữa `301`/`302` và `307`/`308` khi chuyển hướng',
        paragraphs: [
          'Một câu hỏi phỏng vấn rất hay phân loại Senior: **Tại sao HTTP đã có `301` (vĩnh viễn) và `302` (tạm thời) rồi mà còn sinh thêm `308` và `307`?**',
          'Trong lịch sử web thập niên 1990, hầu hết trình duyệt đã triển khai sai nhẹ chuẩn ban đầu: khi người dùng gửi `POST /login` và server trả `302 Found` chuyển hướng sang `/dashboard`, trình duyệt **tự động đổi Method từ `POST` thành `GET`** và bỏ phần Body (điều này rất tiện cho mô hình Post-Redirect-Get sau khi gửi form).',
          'Nhưng với các API hiện đại (như gọi `POST /v1/orders` chuyển sang `POST /v2/orders`), việc bị đổi thành `GET` làm **mất sạch dữ liệu JSON Body**! Vì thế chuẩn mới tạo ra **`307 Temporary Redirect`** (tạm thời) và **`308 Permanent Redirect`** (vĩnh viễn) với cam kết cứng: **tuyệt đối giữ nguyên 100% HTTP Method và Request Body** khi chuyển hướng.',
        ],
      },
      {
        heading: '5. Quy trình thiết kế xử lý lỗi & bản đồ ánh xạ UI theo từng Status Code',
        paragraphs: [
          'Backend trả đúng Status Code mới chỉ hoàn thành một nửa bài toán. Nửa quyết định trải nghiệm người dùng là thống nhất rõ: ứng với từng mã trạng thái, giao diện Web/App phải hiển thị gì, tự động làm gì tiếp theo và tuyệt đối tránh hành động nguy hiểm nào.',
          '**Bước 1 — Thống nhất khung JSON lỗi duy nhất toàn hệ thống:** Mọi phản hồi `4xx`/`5xx` nên dùng chung một cấu trúc cố định gồm `code` (mã nghiệp vụ nội bộ), `message` (thông điệp an toàn cho người dùng), `fields` (lỗi chi tiết từng ô nhập liệu) và `requestId` (mã tra log).',
          '**Bước 2 — Thiết lập phản xạ tập trung ở Client Interceptor:** Xử lý tự động các mã hạ tầng: `401` tự làm mới token âm thầm tối đa 1 lần rồi mới đẩy về Đăng nhập; `403` báo thiếu quyền mà không đăng xuất; `429` khóa nút bấm và đếm ngược đúng số giây trong header `Retry-After`.',
          '**Bước 3 — Nguyên tắc vàng cho `504` ở luồng thanh toán:** Khi gặp `504 Gateway Timeout`, giao dịch có thể đã trừ tiền thành công ở Backend trước khi Gateway ngắt kết nối. UI PHẢI báo *"Đang xử lý, hãy kiểm tra lại lịch sử giao dịch"* — **TUYỆT ĐỐI KHÔNG** báo *"Thất bại, bấm thanh toán lại!"*.',
        ],
        table: {
          headers: ['Status Code', 'Chuyện gì thực sự xảy ra?', 'Hành vi UI / UX chuẩn', 'Lưu ý kỹ thuật & Ghi log'],
          rows: [
            ['`200 OK`', 'Đọc hoặc cập nhật tài nguyên thành công', 'Hiển thị dữ liệu mới hoặc thông báo thành công gọn nhẹ', 'Không bật cảnh báo; `GET` được phép tận dụng HTTP Cache.'],
            ['`201 Created`', 'Tạo mới bản ghi thành công (đơn hàng, tài khoản)', 'Chuyển tới màn hình chi tiết bản ghi mới (theo `Location`/`id`)', 'Xóa nháp form và tạo `Idempotency-Key` mới cho lần tạo tiếp theo.'],
            ['`204 No Content`', 'Xóa hoặc lưu thành công, Response Body rỗng 0 byte', 'Gỡ mục đã xóa khỏi UI; KHÔNG gọi `response.json()`', 'Gọi `res.json()` trên `204` sẽ văng lỗi cú pháp ở Frontend!'],
            ['`400 Bad Request`', 'JSON lỗi cú pháp, sai kiểu dữ liệu hoặc thiếu tham số bắt buộc', 'Hiện thông báo dữ liệu gửi lên không hợp lệ để kiểm tra lại', 'Ghi log phía Client để bắt lỗi lệch contract giữa Frontend và Backend.'],
            ['`401 Unauthorized`', 'Chưa đăng nhập hoặc Access Token đã hết hạn', 'Âm thầm gọi Refresh Token (tối đa 1 lần); thất bại thì về màn hình Login và giữ nguyên URL hiện tại', 'Không nổ chuông sự cố server; chặn tuyệt đối vòng lặp refresh vô hạn.'],
            ['`403 Forbidden`', 'Đã đăng nhập hợp lệ nhưng không đủ quyền truy cập', 'Hiện thông báo "Bạn không có quyền truy cập" — KHÔNG đăng xuất và KHÔNG lộ dữ liệu nội bộ', 'Với tài nguyên riêng tư của người khác, cân nhắc trả `404` để chống dò ID.'],
            ['`404 Not Found`', 'URL sai hoặc tài nguyên không còn tồn tại', 'Hiện màn hình trống thân thiện kèm nút quay về trang chủ / danh sách', 'Server vẫn khỏe; chỉ theo dõi thống kê để phát hiện link gãy.'],
            ['`409 Conflict`', 'Xung đột trạng thái dữ liệu (hết tồn kho, trùng email, đơn đã bị sửa trước)', 'Báo rõ nguyên nhân xung đột kèm nút "Tải lại trạng thái mới nhất"', 'Dùng mã nội bộ (`OUT_OF_STOCK`, `VERSION_CONFLICT`) để hướng dẫn đúng.'],
            ['`422 Unprocessable`', 'JSON đúng cú pháp nhưng vi phạm luật nghiệp vụ (tuổi ≤ 0, mã giảm giá hết hạn)', 'Tô viền đỏ và gắn thông báo lỗi chính xác ngay dưới từng ô nhập liệu (`fields[]`)', 'Giữ nguyên dữ liệu người dùng vừa nhập để sửa nhanh, không xóa trắng form.'],
            ['`429 Too Many Req`', 'Gửi quá tốc độ cho phép (spam gửi OTP, bấm liên tục)', 'Vô hiệu hóa nút bấm và chạy đồng hồ đếm ngược theo header `Retry-After`', 'Không cho Client tự retry ngay lập tức tránh làm nghẽn thêm Gateway.'],
            ['`500 Internal Error`', 'Lỗi ngoại lệ chưa bắt bên trong code Backend', 'Hiện thông báo "Hệ thống gặp sự cố tạm thời" kèm mã `requestId` để gửi hỗ trợ', 'TUYỆT ĐỐI không lộ stack trace/SQL ra UI; kích hoạt cảnh báo kỹ sư ngay.'],
            ['`502 / 503 / 504`', '`502` Backend crash; `503` quá tải/bảo trì; `504` Backend xử lý vượt timeout', '`502/503`: báo hệ thống bận, thử lại sau; riêng `504` khi thanh toán: báo "Đang xử lý, kiểm tra lại lịch sử"', 'KHÔNG BAO GIỜ xúi khách bấm thanh toán lại khi gặp `504` để tránh trừ tiền 2 lần!'],
          ],
        },
        code: {
          language: 'json',
          caption: 'Khung JSON báo lỗi chuẩn hóa dùng chung cho cả lỗi form (422) và lỗi xung đột/hệ thống (409 / 500)',
          content: `// === VÍ DỤ 1: HTTP 422 Unprocessable Content (Highlight đúng ô nhập liệu) ===
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Vui lòng kiểm tra lại thông tin đơn hàng.",
    "fields": [
      { "field": "quantity", "reason": "Số lượng phải lớn hơn hoặc bằng 1." },
      { "field": "voucherCode", "reason": "Mã giảm giá SALE50 đã hết hạn sử dụng." }
    ],
    "requestId": "req_8a12f0c4-91b7-4e2d",
    "timestamp": "2026-12-23T08:20:15Z"
  }
}

// === VÍ DỤ 2: HTTP 409 Conflict (Xung đột tồn kho lúc đặt hàng) ===
{
  "error": {
    "code": "OUT_OF_STOCK",
    "message": "Sản phẩm AO-XL-01 chỉ còn 1 chiếc trong kho. Vui lòng cập nhật giỏ hàng.",
    "details": { "sku": "AO-XL-01", "availableQty": 1 },
    "requestId": "req_3c90e1a2-55d1-4a8f",
    "timestamp": "2026-12-23T08:21:02Z"
  }
}

// === VÍ DỤ 3: HTTP 500 Internal Server Error (Che chi tiết kỹ thuật, giữ requestId) ===
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "Hệ thống đang gặp sự cố tạm thời. Vui lòng thử lại sau hoặc gửi mã hỗ trợ.",
    "requestId": "req_f41d2e77-0b3a-4c19",
    "timestamp": "2026-12-23T08:22:40Z"
  }
}`,
        },
        bullets: [
          '**Tách bạch mã máy đọc (`code`) và câu chữ cho người dùng (`message`):** Giao diện luôn rẽ nhánh logic dựa trên mã ổn định như `OUT_OF_STOCK` hay `TOKEN_EXPIRED`, không bao giờ so sánh chuỗi tiếng Việt trong `message` (vì câu chữ có thể đổi khi dịch ngôn ngữ).',
          '**Luôn hiển thị `requestId` trên hộp thoại lỗi `5xx`:** Khi khách chụp màn hình gửi tổng đài CSKH, kỹ sư chỉ cần tìm đúng mã `req_...` trên hệ thống log tập trung là thấy ngay nguyên nhân gốc trong vòng 10 giây.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Bẫy Cache vĩnh viễn của `301 Moved Permanently`',
        scenario: 'Kỹ sư triển khai bảo trì web 15 phút nhưng lỡ viết `return 301 https://shop.vn/maintenance;` thay vì `302` trong Nginx rồi sửa lại ngay sau đó.',
        impact: 'Theo RFC 9110, `301` được trình duyệt cache mặc định rất lâu trên ổ cứng. Mọi khách hàng lỡ truy cập trong 15 phút đó sẽ tiếp tục bị chuyển về trang bảo trì suốt nhiều ngày sau dù server đã hoạt động bình thường, trừ khi họ tự xóa bộ nhớ đệm trình duyệt!',
        mitigation: 'Chỉ dùng `301`/`308` khi chắc chắn 100% đổi địa chỉ vĩnh viễn (ví dụ chuyển từ `http://` sang `https://` hoặc đổi tên miền cũ sang mới). Mọi chuyển hướng tạm thời (bảo trì, flash sale, A/B test, đăng nhập) bắt buộc dùng `302` hoặc `307`.',
      },
      {
        title: 'Anti-pattern "Mọi lỗi đều trả HTTP `200 OK`" (`{"success": false, "code": 500}`)',
        scenario: 'Đội Backend quy ước mọi API đều trả HTTP Status `200 OK` kể cả khi sai mật khẩu, không có quyền hay sập Database, chỉ ghi dòng `"success": false` trong JSON.',
        impact: 'Toàn bộ hạ tầng xung quanh (Prometheus, Datadog, Cloudflare Analytics, AWS ALB Health Check, HTTP Cache) chỉ nhìn vào HTTP Status Code nên báo hệ thống **100% xanh mượt (0% error rate)** trong khi khách hàng không thanh toán được đơn nào suốt 2 tiếng!',
        mitigation: 'Luôn trả đúng HTTP Status Code chuẩn RFC (`4xx` cho lỗi client, `5xx` cho lỗi server) kết hợp JSON chi tiết mã lỗi nghiệp vụ nội bộ (ví dụ HTTP `409` kèm `{"errorCode": "OUT_OF_STOCK"}`).',
      },
      {
        title: 'Lộ thông tin tồn tại tài nguyên bí mật khi trả `403 Forbidden` thay vì `404 Not Found`',
        scenario: 'Người dùng A thử gõ URL `/api/invoices/10052` (hóa đơn của công ty đối thủ). Server kiểm tra thấy hóa đơn đó có tồn tại nhưng không thuộc về A nên trả `403 Forbidden`, còn số không tồn tại thì trả `404`.',
        impact: 'Kẻ tấn công chỉ cần quét vòng lặp ID từ 1 đến 100.000 để biết chính xác hệ thống có bao nhiêu hóa đơn hoặc tài khoản bí mật nào đang tồn tại (lỗ hổng Enumeration)!',
        mitigation: 'Với tài nguyên riêng tư nhạy cảm (như Private Repository trên GitHub hay hóa đơn cá nhân), RFC 9110 cho phép chủ động trả **`404 Not Found`** thay vì `403` để che giấu sự tồn tại của tài nguyên đó.',
      },
      {
        title: 'Bẫy vòng lặp Refresh Token vô hạn do trả nhầm `401` cho lỗi thiếu quyền',
        scenario: 'Frontend cấu hình Interceptor: hễ thấy `401` là tự động gọi `/refresh-token` rồi gọi lại API cũ. Backend lại lỡ trả `401` khi user thường bấm vào trang Admin (đáng ra phải trả `403`).',
        impact: 'Trình duyệt rơi vào vòng lặp vô tận: gọi `/admin` → nhận `401` → refresh token thành công → gọi lại `/admin` → lại nhận `401` → làm treo trình duyệt và tự DDoS chính Auth Server!',
        mitigation: 'Tách bạch nghiêm ngặt `401` (hết hạn/chưa đăng nhập) với `403` (thiếu quyền) ở Backend, đồng thời giới hạn tối đa 1 lần retry refresh token ở Frontend.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Phân biệt `401` và `403` trong luồng xác thực',
        junior: 'Thấy chữ `401 Unauthorized` tưởng là "không có quyền" nên trả bừa `401` và `403` lẫn lộn nhau.',
        senior: 'Hiểu `401` mang nghĩa lịch sử là *Unauthenticated* (chưa xác thực danh tính → kích hoạt refresh/login), còn `403` là *Unauthorized/Forbidden* (đã biết danh tính nhưng không có quyền → hiện thông báo từ chối).',
      },
      {
        topic: 'Thiết lập cảnh báo (Alerting) cho hệ thống giám sát 24/7',
        junior: 'Cài chuông báo thức PagerDuty reo inh ỏi mỗi khi hệ thống xuất hiện lỗi `400` hoặc `404`.',
        senior: 'Chỉ đánh động kỹ sư trực đêm khi tỷ lệ **`5xx`** tăng đột biến (hệ thống đang hỏng thật); còn `4xx` chỉ theo dõi trên dashboard để phát hiện bot quét hoặc lỗi UX phía Frontend.',
      },
      {
        topic: 'Chẩn đoán lỗi `502` và `504` ngoài thực tế',
        junior: 'Thấy `502` hoặc `504` là vội vàng khởi động lại Nginx mà không xem log phía sau.',
        senior: 'Nhìn mã biết ngay Nginx vẫn khỏe: `502` kiểm tra ngay tiến trình App có bị crash/OOM hoặc sai upstream port không; `504` soi ngay Slow Query DB, deadlock hoặc API đối tác bị treo.',
      },
      {
        topic: 'Trả mã lỗi khi vi phạm giới hạn gửi yêu cầu (Rate Limiting)',
        junior: 'Trả mã `500` hoặc `403` chung chung khiến khách hàng tưởng tài khoản bị khóa hoặc server sập.',
        senior: 'Trả chuẩn **`429 Too Many Requests`** kèm header **`Retry-After: 60`** để app mobile/web biết tự động hiển thị đồng hồ đếm ngược 60 giây thân thiện.',
      },
    ],
    myths: [
      {
        myth: 'Thấy trang web báo `404 Not Found` nghĩa là máy chủ web đã bị sập hoặc mất mạng.',
        truth: 'Hoàn toàn ngược lại! Để gửi được dòng `HTTP/1.1 404 Not Found` về cho bạn, máy chủ web đang chạy hoàn toàn khỏe mạnh — nó chỉ thông báo đường dẫn URL bạn gõ không tồn tại trên hệ thống.',
      },
      {
        myth: 'Mã `401 Unauthorized` là viết tắt cho lỗi "Đã đăng nhập nhưng không có quyền Admin".',
        truth: 'Đây là cái tên gây hiểu nhầm nổi tiếng nhất lịch sử HTTP! Theo RFC 9110, `401` thực chất là **Unauthenticated** (thiếu hoặc sai thông tin đăng nhập/token hết hạn). Lỗi thiếu quyền sau khi đã đăng nhập phải là **`403 Forbidden`**.',
      },
      {
        myth: 'Mã `502 Bad Gateway` nghĩa là phần mềm Nginx hoặc Cloudflare bị lỗi hỏng.',
        truth: 'Trong 99% trường hợp, chính Nginx/Cloudflare đang hoạt động bình thường nên mới tạo ra được trang báo `502` đó! Thủ phạm thực sự nằm ở **Upstream Server (Backend App)** phía sau bị sập hoặc từ chối kết nối.',
      },
      {
        myth: 'Mã `200 OK` luôn là lựa chọn tốt nhất cho mọi thao tác thành công kể cả xóa dữ liệu hay tạo mới.',
        truth: 'Dùng đúng `201 Created` (khi tạo mới, kèm header `Location`) và `204 No Content` (khi xóa thành công không cần trả body) giúp giảm dữ liệu thừa và để các thư viện API/HTTP client hiểu chính xác kết quả.',
      },
    ],
    references: [
      { label: 'RFC 9110 Section 15 — HTTP Status Codes', url: 'https://datatracker.ietf.org/doc/html/rfc9110#name-status-codes' },
      { label: 'MDN — HTTP response status codes', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status' },
      { label: 'RFC 6585 — Additional HTTP Status Codes (429 Too Many Requests)', url: 'https://datatracker.ietf.org/doc/html/rfc6585' },
      { label: 'HTTP Cats / HTTP Status Dogs — Ghi nhớ Status Code trực quan', url: 'https://http.cat/' },
    ],
  },
  realWorld: [
    {
      app: 'Web bán vé concert (Ticketbox / Vé bóng đá Mỹ Đình)',
      tag: '502 & 504 thực chiến',
      title: 'Tại sao đúng 20:00 giờ mở bán vé hay hiện màn hình trắng "502 Bad Gateway"?',
      story:
        'Đúng 20:00, hơn 200.000 người hâm mộ đồng loạt bấm F5 tràn vào hệ thống. Lớp Cloudflare và Nginx phía ngoài chịu tải hàng trăm nghìn kết nối cực tốt, nhưng cụm Backend và Database phía sau cạn kiệt kết nối hoặc hết RAM bị Linux OOM Killer giết tiến trình. Khi Backend ngắt kết nối đột ngột, Nginx nhận được gói tin lỗi nên trả thẳng **`502 Bad Gateway`** về trình duyệt bạn. Còn nếu Backend chưa sập mà chỉ kẹt chờ hàng đợi Database quá 60 giây, bạn sẽ thấy **`504 Gateway Timeout`**.',
      takeaway: 'Giải pháp chuẩn là chặn trước bằng hàng đợi ảo (Virtual Waiting Room) và trả `503 Service Unavailable` kèm `Retry-After` hoặc `429` thay vì để Backend gục hẳn ra `502`.',
    },
    {
      app: 'GitHub & Hệ thống bảo mật doanh nghiệp',
      tag: '404 che giấu 403',
      title: 'Tại sao truy cập Private Repo của người khác trên GitHub lại hiện `404` chứ không phải `403`?',
      story:
        'Nếu bạn mở đường dẫn `https://github.com/ten-cong-ty/du-an-mat` mà bạn không có quyền truy cập, GitHub cố tình trả về **`404 Not Found`** giống hệt như một dự án không tồn tại. Lý do bảo mật cực kỳ tinh tế: nếu trả `403 Forbidden`, đối thủ hoặc hacker sẽ biết chắc chắn rằng dự án tên `du-an-mat` đang thực sự tồn tại trong công ty đó!',
      takeaway: 'Đôi khi chọn `404` thay cho `403` là một quyết định kiến trúc bảo mật thông minh theo đúng tinh thần RFC 9110.',
    },
    {
      app: 'VNExpress / Shopee / Facebook',
      tag: 'Sức mạnh 304 Not Modified',
      title: 'Tải lại trang tiết kiệm tới 85% dữ liệu di động nhờ phản hồi `304` 0-byte',
      story:
        'Mở Chrome DevTools tab Network rồi bấm F5 tải lại một trang báo quen thuộc (không bật Disable cache). Bạn sẽ thấy hàng chục file CSS, JavaScript và logo hiện mã **`304`** với dung lượng truyền tải chỉ vài trăm byte thay vì hàng trăm KB. Máy chủ xác nhận mã vân tay `ETag` trùng khớp nên không gửi lại nội dung cũ — giúp tiết kiệm hàng chục Terabyte băng thông CDN mỗi ngày.',
      takeaway: 'Phối hợp tốt `ETag` và `304 Not Modified` là cách tối ưu chi phí băng thông hiệu quả nhất cho mọi website lớn.',
    },
  ],
  lab: {
    summary: 'Chơi trọn 6 tình huống thực tế trên bộ mô phỏng **Thám tử Status Code** ngay phía trên, sau đó dùng `curl.exe` trên PowerShell để tận mắt kiểm chứng đủ 4 nhóm mã `2xx`, `3xx`, `4xx` và `5xx` từ máy chủ thật.',
    tools: ['Status Detective', 'PowerShell', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Hoàn thành 6/6 tình huống trong trò chơi Thám tử Status Code',
        instruction: 'Mở mô phỏng **Thám tử Status Code** ngay phía trên và giải quyết cả 6 vụ án thực chiến để phản xạ nhanh với `401 vs 403`, `409`, `429`, `502 vs 504` và `304`.',
        expectedOutput: 'Đạt 6/6 tình huống đúng — nắm vững lý do vì sao chọn từng mã và hành vi tương ứng của Client/SRE.',
      },
      {
        title: 'Bước 2: Tận mắt thấy mã `301 Moved Permanently` khi gọi `http://` thay vì `https://`',
        instruction: 'Dùng `curl.exe -I` gọi bản `http://` (không có chữ `s`) của `shopee.vn` để thấy server trả `301` kèm header `location: https://...`. (Chú ý: chưa có cờ `-L` nên curl sẽ dừng lại ở bước 301 cho bạn quan sát!).',
        command: 'curl.exe -I http://shopee.vn',
        expectedOutput: 'HTTP/1.1 301 Moved Permanently\nLocation: https://shopee.vn/\nServer: cloudflare',
        tip: 'Nếu bạn thêm cờ `-L` (`curl.exe -I -L http://shopee.vn`), curl sẽ tự động đi theo chuỗi chuyển hướng cho tới khi nhận `200 OK`!',
      },
      {
        title: 'Bước 3: Kiểm chứng mã `200 OK` và `404 Not Found` trên API thật',
        instruction: 'Thử gọi một đường dẫn cố tình không tồn tại trên `jsonplaceholder.typicode.com` để quan sát dòng Status Line `404` — chứng minh server vẫn sống khỏe khi trả `404`.',
        command: 'curl.exe -I https://jsonplaceholder.typicode.com/posts/999999',
        expectedOutput: 'HTTP/2 404\ncontent-type: application/json; charset=utf-8\ncache-control: max-age=43200',
      },
      {
        title: 'Bước 4: Thử nghiệm các mã `401`, `403`, `429`, `502`, `504` qua dịch vụ kiểm thử `httpbin.org`',
        instruction: 'Chạy `curl.exe -i` tới endpoint kiểm thử mã `429` hoặc `503` của `httpbin.org` để xem cấu trúc phản hồi lỗi chuẩn HTTP.',
        command: 'curl.exe -i https://httpbin.org/status/503',
        expectedOutput: 'HTTP/2 503\ndate: Wed, 23 Dec 2026 09:00:00 GMT\ncontent-length: 0',
      },
      {
        title: 'Bước 5: Đo nhanh chỉ riêng con số Status Code bằng cờ `-w` (cực tiện viết script kiểm tra sức khỏe server)',
        instruction: 'Dùng tham số định dạng `-s -o NUL -w "%{http_code}"` trên Windows PowerShell để in ra duy nhất mã 3 chữ số.',
        command: 'curl.exe -s -o NUL -w "Status: %{http_code} | Time: %{time_total}s\\n" https://example.com',
        expectedOutput: 'Status: 200 | Time: 0.245s',
        tip: 'Trên Windows dùng `-o NUL` (tương đương `/dev/null` trên Linux/macOS) để ẩn phần thân HTML và chỉ in dòng thống kê gọn gàng.',
      },
    ],
    reflectionQuestions: [
      'Khi hệ thống giám sát báo tăng vọt `504 Gateway Timeout` nhưng số lỗi `502` vẫn bằng 0, bạn nghi ngờ Backend bị crash hay Database đang bị truy vấn chậm?',
      'Tại sao lỡ cấu hình `301` cho trang thông báo bảo trì tạm thời lại gây hậu quả kéo dài ngay cả sau khi bạn đã sửa lại cấu hình Nginx?',
      'Nếu đội Backend nhất quyết trả `200 OK` cho mọi lỗi kèm JSON `{"ok": false}`, hệ thống giám sát (Monitoring) và CDN Cache sẽ gặp vấn đề gì?',
    ],
  },
  quiz: [
    {
      id: 'm2-03-q1',
      kind: 'single',
      prompt: 'Người dùng đã đăng nhập hợp lệ bằng tài khoản khách hàng thường, nhưng cố truy cập API quản trị `GET /api/admin/revenue`. Server nên trả mã trạng thái nào?',
      options: ['401 Unauthorized', '403 Forbidden', '500 Internal Server Error', '405 Method Not Allowed'],
      correctIndex: 1,
      explanation: 'Server đã xác thực được danh tính người dùng nhưng tài khoản đó không có quyền truy cập tài nguyên Admin → chuẩn là `403 Forbidden`. (`401` chỉ dùng khi chưa đăng nhập hoặc token hết hạn).',
    },
    {
      id: 'm2-03-q2',
      kind: 'single',
      prompt: 'Mã trạng thái nào chuẩn RFC 6585 dùng để báo Client đang gửi quá nhiều request trong thời gian ngắn (Rate Limiting)?',
      options: ['409 Conflict', '422 Unprocessable Content', '429 Too Many Requests', '503 Service Unavailable'],
      correctIndex: 2,
      explanation: '`429 Too Many Requests` là mã tiêu chuẩn dành riêng cho Rate Limiting, thường đi kèm header `Retry-After` báo thời gian cần chờ.',
    },
    {
      id: 'm2-03-q3',
      kind: 'incident',
      context: 'Giờ cao điểm Flash Sale, hệ thống giám sát tại Nginx báo tăng vọt lỗi `504 Gateway Timeout`, trong khi kiểm tra Docker thấy các container Node.js vẫn đang chạy (uptime bình thường, không bị crash/restart) và biểu đồ CPU của PostgreSQL Database đang chạm đỉnh 100%.',
      prompt: 'Nguyên nhân chính xác của lỗi `504` này là gì?',
      options: [
        'Tiến trình Nginx Reverse Proxy đã bị sập đột ngột do hết RAM nên không thể tiếp nhận lưu lượng từ Client',
        'Backend vẫn sống nhưng truy vấn DB quá chậm khiến Nginx chờ vượt `proxy_read_timeout` rồi ngắt',
        'Các container Node.js đã bị Linux OOM Killer chấm dứt tiến trình và đóng kết nối TCP với tầng Proxy',
        'Hệ thống phân giải tên miền DNS bị hết hạn bản ghi khiến trình duyệt chờ phản hồi quá thời gian quy định',
      ],
      correctIndex: 1,
      explanation: '`504 Gateway Timeout` xảy ra khi Reverse Proxy (Nginx) chờ phản hồi từ server phía sau lâu hơn ngưỡng timeout cho phép — nguyên nhân kinh điển là Slow Query hoặc Lock Database.',
    },
    {
      id: 'm2-03-q4',
      kind: 'incident',
      context: 'Lúc 10h sáng, đội DevOps cấu hình tạm chuyển hướng `301 Moved Permanently` từ trang chủ `https://shop.vn` sang `https://shop.vn/bao-tri` để nâng cấp Database trong 10 phút. Đến 10h10 đã gỡ bỏ dòng chuyển hướng này, nhưng tới tận 16h chiều nhiều khách hàng vẫn gọi tổng đài kêu cứ gõ `shop.vn` là bị nhảy sang `/bao-tri`!',
      prompt: 'Nguyên nhân nào gây ra sự cố "ám ảnh" kéo dài suốt nhiều giờ này?',
      options: [
        'Do Nginx chưa chạy lệnh reload cấu hình mới vào bộ nhớ nên vẫn giữ nguyên quy tắc chuyển hướng cũ',
        'Trình duyệt đã cache cứng chuyển hướng vĩnh viễn `301`; bảo trì tạm phải dùng `302` hoặc `307`',
        'Do hệ thống DNS của nhà mạng vẫn lưu bản ghi IP trang bảo trì trong bộ nhớ đệm suốt 24 giờ qua',
        'Do chứng chỉ TLS/SSL trên trang bảo trì chưa hết hạn nên trình duyệt tự giữ nguyên phiên chuyển hướng',
      ],
      correctIndex: 1,
      explanation: '`301` mang ngữ nghĩa dời địa chỉ vĩnh viễn nên trình duyệt tự cache mạnh và bỏ qua việc hỏi lại server. Mọi chuyển hướng tạm thời phải dùng `302` hoặc `307`.',
    },
    {
      id: 'm2-03-q5',
      kind: 'single',
      prompt: 'Sự khác biệt quan trọng giữa `302 Found` và `307 Temporary Redirect` khi chuyển hướng một request `POST` là gì?',
      options: [
        '`302` dùng cho chuyển hướng vĩnh viễn có cache cứng, còn `307` chỉ dùng cho chuyển hướng tạm thời',
        '`307` buộc giữ nguyên Method `POST` và Body, còn `302` có thể bị trình duyệt đổi thành `GET`',
        '`307` tự động bỏ qua header `Location` để giữ bảo mật, còn `302` bắt buộc kèm URL đích công khai',
        '`302` chỉ áp dụng cho API trả về JSON, còn `307` chỉ áp dụng khi chuyển hướng các file tĩnh media',
      ],
      correctIndex: 1,
      explanation: '`307` (tạm thời) và `308` (vĩnh viễn) ra đời để khắc phục hành vi lịch sử đổi `POST` → `GET` của `302`/`301`, đảm bảo giữ nguyên 100% Method và Body.',
    },
    {
      id: 'm2-03-q6',
      kind: 'single',
      prompt: 'Mã `304 Not Modified` giúp tăng tốc website và tiết kiệm băng thông bằng cách nào?',
      options: [
        'Tự động nén phần Body bằng thuật toán Brotli mức cao nhất trước khi gửi về trình duyệt của khách',
        'Báo tài nguyên chưa đổi để trình duyệt dùng lại bản Cache cục bộ mà không cần tải lại Body',
        'Chuyển toàn bộ lưu lượng tải tài nguyên tĩnh sang giao thức UDP để bỏ qua bước bắt tay TCP và TLS',
        'Gộp nhiều file CSS và JavaScript vào chung một phản hồi duy nhất để giảm số lượng request HTTP',
      ],
      correctIndex: 1,
      explanation: 'Khi server xác nhận tài nguyên khớp `ETag`/`Last-Modified`, nó trả về `304 Not Modified` không kèm Body, tiết kiệm tối đa thời gian tải và băng thông mạng.',
    },
  ],
  interview: [
    {
      question: 'Phân biệt chính xác `500`, `502`, `503` và `504` khi hệ thống của bạn chạy sau Nginx hoặc AWS ALB.',
      answer:
        '`500 Internal Server Error` là lỗi ngoại lệ bên trong code ứng dụng Backend. `502 Bad Gateway` là Reverse Proxy/LB nhận phản hồi hỏng hoặc không kết nối được tới Backend (thường do tiến trình app bị crash, OOM Kill hoặc đóng socket đột ngột). `503 Service Unavailable` là dịch vụ tạm thời không sẵn sàng (đang bảo trì, quá tải cạn kết nối hoặc fail health check — thường kèm `Retry-After`). `504 Gateway Timeout` là Backend vẫn sống nhưng xử lý quá lâu vượt quá timeout của Proxy (thường do SQL chậm, deadlock hoặc gọi API ngoài bị treo).',
    },
    {
      question: 'Phân biệt `302 Found` và `307 Temporary Redirect` (cũng như cặp `301` và `308`). Khi nào chọn mã nào?',
      answer:
        'Cả `302` và `307` đều là chuyển hướng tạm thời, nhưng vì lý do lịch sử trình duyệt thường tự đổi `POST` thành `GET` (bỏ Body) khi nhận `302` — rất hợp cho mẫu Post-Redirect-Get sau khi gửi form HTML (gửi `POST /checkout` → `302` chuyển sang `GET /thank-you`). Còn với API chuyển hướng mà cần giữ nguyên vẹn Method `POST`/`PUT` và JSON Body, bắt buộc dùng **`307`** (tạm thời) hoặc **`308`** (vĩnh viễn).',
    },
    {
      question: 'Một API trả `400 Bad Request` hay `422 Unprocessable Content` khi dữ liệu gửi lên không hợp lệ? Chúng khác nhau ở điểm nào?',
      answer:
        '`400 Bad Request` dùng khi bản tin bị lỗi ngay ở tầng cú pháp hoặc cấu trúc (JSON thiếu dấu ngoặc nhọn không parse được, thiếu header `Host`, kiểu dữ liệu sai hoàn toàn). `422 Unprocessable Content` (chuẩn hóa trong RFC 9110) dùng khi JSON hoàn toàn đúng cú pháp nhưng vi phạm quy tắc nghiệp vụ/validation (ví dụ email sai định dạng, ngày kết thúc nhỏ hơn ngày bắt đầu, số lượng đặt hàng = -3). Nhiều đội thống nhất dùng `400` cho lỗi cú pháp và `422` cho lỗi validation form.',
    },
  ],
  deliverable: {
    title: 'Xây dựng "Bảng hợp đồng mã lỗi" (API Error Contract) cho đội Backend, Frontend & SRE',
    brief: `Bạn là Tech Lead cần viết bảng quy chuẩn xử lý cho 7 tình huống thực tế sau trên ứng dụng thương mại điện tử:
1) Access Token đã hết hạn sau 15 phút
2) Khách hàng thường cố mở màn hình Quản trị doanh thu
3) Chuỗi JSON gửi lên bị sai cú pháp thiếu dấu ngoặc
4) Email đăng ký tài khoản đã tồn tại trong hệ thống
5) Khách bấm nút "Gửi lại mã OTP" 10 lần liên tiếp trong 30 giây
6) Database chạy câu truy vấn báo cáo quá 65 giây (Nginx timeout ở 60 giây)
7) Tiến trình Node.js Backend vừa bị hết RAM crash (OOM Kill) phía sau Nginx.
Lập bảng gồm 4 cột: Tình huống | HTTP Status Code | Hành vi chuẩn phía Frontend | Có nổ chuông trực đêm SRE không?`,
    rubric: [
      '35% Chọn đúng 100% HTTP Status Code chuẩn RFC cho cả 7 tình huống (`401`, `403`, `400`, `409`, `429`, `504`, `502`)',
      '35% Mô tả chính xác hành vi phản ứng ở Frontend (Refresh Token, báo cấm không logout, báo lỗi form, đếm ngược `Retry-After`, hiện thông báo thân thiện)',
      '30% Phân tách chính xác cột cảnh báo SRE (KHÔNG báo thức với `4xx`, CÓ báo động khẩn với `502`/`504`) và trình bày bảng mạch lạc',
    ],
    sampleSolution: `| Tình huống | HTTP Code | Hành vi chuẩn phía Frontend | Báo động SRE? |
|---|---|---|---|
| 1) Access Token hết hạn | \`401\` | Tự động gọi Refresh Token ngầm; nếu refresh cũng lỗi mới chuyển về trang Đăng nhập. | Không (chỉ log) |
| 2) User thường vào trang Admin | \`403\` | Hiện thông báo "Bạn không có quyền truy cập", tuyệt đối KHÔNG tự logout. | Không (log audit) |
| 3) JSON sai cú pháp | \`400\` | Ghi nhận lỗi client / hiện thông báo dữ liệu không hợp lệ. | Không |
| 4) Email đã tồn tại | \`409\` | Tô đỏ ô Email: "Email này đã có tài khoản — bạn muốn đăng nhập không?". | Không |
| 5) Spam nút gửi OTP | \`429\` | Đọc header \`Retry-After\` và khóa nút kèm đồng hồ đếm ngược (ví dụ 60s). | Không (theo dõi bot) |
| 6) SQL chạy 65s > Nginx 60s | \`504\` | Hiện "Hệ thống phản hồi chậm, vui lòng thử lại" + không auto-retry nếu là POST. | **CÓ (Khẩn cấp!)** |
| 7) Node.js bị crash OOM Kill | \`502\` | Hiện màn hình bảo trì thân thiện + cho phép người dùng bấm Thử lại. | **CÓ (Khẩn cấp!)** |`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Một API GraphQL thường trả về HTTP `200 OK` ngay cả khi truy vấn thất bại và có mảng `errors` bên trong JSON. Điều này tạo ra thách thức gì cho hạ tầng web?',
      expectedPoints: 'Các công cụ giám sát chuẩn, Load Balancer health check, CDN Cache và APM đều đọc HTTP Status Code trước tiên mà không giải mã body JSON → khó đo tỷ lệ lỗi thật (SLI/SLO), khó phân biệt lỗi 4xx vs 5xx và dễ vô tình cache nhầm phản hồi lỗi nếu không cấu hình plugin giám sát riêng cho GraphQL.',
    },
    {
      role: 'Security Lead',
      question: 'Trong tình huống người dùng A đổi ID trên URL để thử xem đơn hàng của người dùng B (`/api/orders/99999`), khi nào bạn chọn trả `403 Forbidden` và khi nào nên trả `404 Not Found`?',
      expectedPoints: 'Nếu muốn chống lỗ hổng quét dò sự tồn tại ID (Resource Enumeration) đối với tài nguyên riêng tư, nên trả `404 Not Found` (giống cách GitHub bảo vệ Private Repo) để kẻ tấn công không phân biệt được ID nào có thật hay không. `403` chỉ nên dùng cho các trang/chức năng công khai tên đường dẫn (như `/admin`) mà ai cũng biết là có tồn tại.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao khi một API trả lỗi `400 Bad Request` hoặc `404 Not Found` tăng nhẹ, ta KHÔNG NÊN đánh thức kỹ sư trực đêm (PagerDuty), nhưng khi `5xx` vượt 1% thì bắt buộc phải gọi dậy ngay?',
      expectedPoints: '`4xx` xuất phát từ dữ liệu hoặc hành vi phía Client (người dùng gõ sai URL, bot quét mạng, nhập sai form) — hạ tầng server vẫn khỏe mạnh. Còn `5xx` (`500`/`502`/`503`/`504`) chứng tỏ bản thân hệ thống Backend/Database đang thực sự hỏng hoặc quá tải, ảnh hưởng trực tiếp tới doanh thu và SLA.',
    },
  ],
};
