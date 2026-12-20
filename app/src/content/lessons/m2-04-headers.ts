import type { Lesson } from '../../types';

export const m2_04_headers: Lesson = {
  slug: 'm2-04-headers',
  module: 2,
  order: 4,
  code: '2.4',
  title: 'Headers quan trọng & Content Negotiation',
  subtitle: 'Hiểu những "chiếc nhãn quyền lực" điều khiển định dạng dữ liệu, nén Brotli/Gzip, xác thực và cache trên web.',
  minutes: 13,
  level: 'intermediate',
  simulator: 'http-builder',
  outcomes: [
    'Phân loại Request Headers và Response Headers cốt lõi nhất',
    'Hiểu cơ chế Content Negotiation qua Accept, Content-Type và Accept-Encoding',
    'Biết cách nén Gzip / Brotli giảm 70–85% dung lượng truyền tải qua mạng',
    'Tránh lỗi tiếng Việt bị vỡ font do thiếu `charset=utf-8` trong Content-Type',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Client', sublabel: 'Accept: json · br', x: 180, y: 230 },
    { id: 'server', kind: 'server', label: 'API Server', sublabel: 'Đọc Headers & nén', x: 820, y: 230 },
  ],
  edges: [{ from: 'client', to: 'server', label: 'Thương lượng định dạng' }],
  steps: [
    {
      title: 'Cùng 1 đường dẫn `/products` — App mobile cần JSON, trình duyệt cần HTML!',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Ngoài phần nội dung chính (Body), Client và Server cần trao đổi rất nhiều "thỏa thuận ngầm": Bạn muốn nhận JSON hay HTML? Máy bạn có biết giải nén Brotli không? Bạn nói tiếng Việt hay tiếng Anh?',
      visibleNodes: ['client', 'server'],
      packets: [{ from: 'client', to: 'server', type: 'request', label: 'GET /products (nhận dạng gì?)' }],
      metrics: { 'Cơ chế': 'HTTP Headers', 'Định dạng': 'Key: Value' },
    },
    {
      title: 'Content Negotiation: Accept ↔ Content-Type',
      shortTitle: 'Accept / Type',
      phase: 'solution',
      body: 'Client gửi `Accept: application/json` ("tôi muốn JSON"). Server đọc header đó, đóng gói JSON rồi gắn nhãn `Content-Type: application/json; charset=utf-8` trả về để Client biết cách mở hộp.',
      visibleNodes: ['client', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Accept: application/json' },
        { from: 'server', to: 'client', type: 'response', label: 'Content-Type: application/json' },
      ],
      metrics: { 'Client đề nghị': 'Accept', 'Server xác nhận': 'Content-Type' },
    },
    {
      title: 'Nén siêu nhẹ: Accept-Encoding ↔ Content-Encoding',
      shortTitle: 'Nén br / gzip',
      phase: 'solution',
      body: 'Client báo `Accept-Encoding: br, gzip` ("tôi biết giải nén Brotli và Gzip"). Server nén file JS/JSON từ `500 KB` xuống chỉ còn **`110 KB`** rồi gắn nhãn `Content-Encoding: br` — tiết kiệm ~78% băng thông!',
      visibleNodes: ['client', 'server'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Accept-Encoding: br, gzip' },
        { from: 'server', to: 'client', type: 'response', label: 'Content-Encoding: br (110 KB!)' },
      ],
      metrics: { 'Trước nén': '500 KB', 'Sau nén Brotli': '110 KB (-78%)' },
    },
    {
      title: 'Nhóm Headers định danh, xác thực & điều khiển',
      shortTitle: 'Headers cốt lõi',
      phase: 'solution',
      body: '`Host` (tên miền đích), `Authorization` (gửi Bearer token đăng nhập), `User-Agent` (trình duyệt/thiết bị nào đang gọi), `Cache-Control` (lưu cache bao lâu), `Location` (URL đích khi chuyển hướng 301/302/201).',
      visibleNodes: ['client', 'server'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'server', type: 'request', label: 'Authorization + Host + UA' },
        { from: 'server', to: 'client', type: 'response', label: 'Cache-Control + Set-Cookie' },
      ],
      metrics: { 'Không phân biệt hoa thường': 'Case-insensitive' },
    },
    {
      title: 'Tóm tắt bài 2.4',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'HTTP Headers chính là bảng điều khiển thông minh của web. Nhớ cặp đôi kinh điển: `Accept` ↔ `Content-Type`, `Accept-Encoding` ↔ `Content-Encoding`, và `Authorization` cho bảo mật!',
      visibleNodes: ['client', 'server'],
      packets: [{ from: 'server', to: 'client', type: 'response', label: 'Headers chuẩn RFC!' }],
      metrics: { 'Thử ngay': 'HTTP Builder (JSON vs HTML)' },
    },
  ],
  theory: {
    intro:
      'Nếu Body là "món hàng bên trong hộp", thì HTTP Headers là **toàn bộ nhãn vận chuyển dán bên ngoài thùng** — ghi rõ hàng dễ vỡ, cách mở hộp, trọng lượng, và chữ ký người gửi.',
    beginnerAnalogy: {
      headline: 'Content Negotiation giống như dặn quán ăn trước khi giao hàng!',
      story:
        'Khi đặt đồ ăn online, ngoài món chính bạn luôn ghi chú:\n- **"Tôi ăn bằng đũa, cho hộp giấy nhé"** (`Accept: application/json`) → Quán đóng đúng hộp giấy và dán tem bên ngoài *"Bên trong là hộp giấy"* (`Content-Type: application/json`).\n- **"Hút chân không cho gọn nhé, nhà tôi có kéo cắt"** (`Accept-Encoding: br, gzip`) → Quán hút chân không túi đồ nhỏ lại còn 1/4 để shipper chở siêu nhanh, dán tem *"Đã hút chân không"* (`Content-Encoding: br`).\n- **"Tôi là thành viên VIP mã #9988"** (`Authorization: Bearer ...`) → Quán kiểm tra mã rồi phục vụ ngay!',
      mapping: [
        { realLife: 'Ghi chú "Cho tôi định dạng JSON / HTML"', techConcept: '`Accept`', meaning: 'Client nói định dạng dữ liệu mình muốn nhận.' },
        { realLife: 'Tem dán ngoài hộp "Bên trong là JSON UTF-8"', techConcept: '`Content-Type`', meaning: 'Báo chính xác kiểu MIME của phần Body để bên nhận đọc đúng.' },
        { realLife: 'Đề nghị hút chân không cho nhẹ khi vận chuyển', techConcept: '`Accept-Encoding` / `Content-Encoding`', meaning: 'Thương lượng nén dữ liệu (`br` Brotli hoặc `gzip`) giúp tải web nhanh gấp 3–4 lần.' },
        { realLife: 'Thẻ thành viên VIP kẹp cùng đơn hàng', techConcept: '`Authorization`', meaning: 'Mang theo Token/API key để xác thực danh tính.' },
      ],
    },
    sections: [
      {
        heading: 'Bảng các HTTP Headers bạn sẽ gặp mỗi ngày',
        paragraphs: ['Tên Header trong HTTP **không phân biệt chữ hoa/thường** (`Content-Type` và `content-type` là một — trong HTTP/2 & HTTP/3 bắt buộc viết thường toàn bộ):'],
        table: {
          headers: ['Header', 'Chiều', 'Tác dụng chính'],
          rows: [
            ['`Host`', 'Request', 'Bắt buộc trong HTTP/1.1 — chỉ định tên miền đích'],
            ['`Authorization`', 'Request', 'Chứa thông tin xác thực (ví dụ `Bearer <jwt_token>`)'],
            ['`Content-Type`', 'Cả hai', 'Kiểu dữ liệu của Body (`application/json; charset=utf-8`, `multipart/form-data`)'],
            ['`Accept` / `Accept-Language`', 'Request', 'Định dạng và ngôn ngữ ưu tiên (`vi-VN,vi;q=0.9`)'],
            ['`Accept-Encoding` / `Content-Encoding`', 'Req / Res', 'Nén dữ liệu bằng `br` (Brotli) hoặc `gzip`'],
            ['`Cache-Control`', 'Cả hai', 'Điều khiển cách lưu cache (`max-age=3600`, `no-store`)'],
            ['`User-Agent`', 'Request', 'Thông tin trình duyệt/HĐH (dễ bị giả mạo!)'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Nén ảnh JPEG/PNG/MP4 bằng Gzip — vừa tốn CPU vừa làm file TO HƠN!',
        scenario: 'Cấu hình Nginx bật `gzip on` cho tất cả mọi loại file kể cả `.jpg`, `.png`, `.mp4`, `.zip`.',
        impact: 'Ảnh JPEG và video MP4 vốn **đã được nén sẵn rồi** — chạy Gzip đè lên vừa đốt CPU server vô ích vừa tăng thêm vài byte header.',
        mitigation: 'Chỉ bật nén `br`/`gzip` cho dữ liệu dạng văn bản (HTML, CSS, JS, JSON, SVG, XML).',
      },
      {
        title: 'Lỗi vỡ chữ tiếng Việt (`Ã¡o dÃ i`) hoặc trình duyệt tải file JSON thay vì hiển thị',
        scenario: 'Server trả HTML/JSON tiếng Việt nhưng quên ghi `; charset=utf-8` hoặc ghi sai `Content-Type: application/octet-stream`.',
        impact: 'Trình duyệt đoán nhầm bảng mã Latin-1 làm toàn bộ chữ tiếng Việt có dấu biến thành ký tự rác.',
        mitigation: 'Luôn trả rõ `Content-Type: text/html; charset=utf-8` và `application/json; charset=utf-8`, kèm `X-Content-Type-Options: nosniff`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Tin vào header `User-Agent` để phân quyền bảo mật',
        junior: 'Kiểm tra `if (req.headers["user-agent"].includes("MyMobileApp"))` rồi cho qua không cần kiểm tra bảo mật.',
        senior: 'Biết bất kỳ ai cũng giả mạo `User-Agent` trong 1 giây bằng `curl.exe -A "MyMobileApp"` — không bao giờ dùng `User-Agent` làm lớp bảo mật!',
      },
    ],
    myths: [
      {
        myth: 'Gửi dữ liệu JSON lên server không cần ghi `Content-Type: application/json`, server tự hiểu.',
        truth:
          'Rất nhiều framework (như Express `express.json()`) chỉ kích hoạt bộ phân tích JSON khi thấy đúng header `Content-Type: application/json`; thiếu header này thì `req.body` sẽ bị `undefined`!',
      },
    ],
    references: [
      { label: 'MDN — HTTP Headers Reference', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers' },
      { label: 'RFC 9110 Section 12 — Content Negotiation', url: 'https://datatracker.ietf.org/doc/html/rfc9110#name-content-negotiation' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Shopee',
      tag: 'Tiết kiệm 75% băng thông',
      title: 'Bật Brotli (`br`) giảm kích thước file JS từ 500 KB xuống 120 KB',
      story:
        'Khi mở DevTools cột Size trên hầu hết các website lớn, bạn thấy số trên (transferred qua mạng) nhỏ hơn số dưới (kích thước thật sau giải nén) tới 3–4 lần nhờ cặp `Accept-Encoding: br` ↔ `Content-Encoding: br`.',
      takeaway: 'Chỉ 1 dòng cấu hình header nén có thể giúp web tải nhanh hơn gấp 3 lần trên mạng 4G.',
    },
  ],
  lab: {
    summary: 'Thử đổi `Accept` giữa `application/json` và `text/html` trong HTTP Builder phía trên, rồi chạy lệnh `curl.exe -H` trong Terminal.',
    tools: ['HTTP Builder', 'Terminal', 'curl.exe'],
    steps: [
      {
        title: 'Yêu cầu Server trả về JSON bằng header Accept',
        instruction: 'Chạy lệnh dưới trong Terminal để thấy Server trả `Content-Type: application/json`.',
        command: 'curl.exe -H "Accept: application/json" https://api.shop.vn/products',
      },
      {
        title: 'Gọi đúng URL đó nhưng xin định dạng HTML',
        instruction: 'Đổi header sang `Accept: text/html` và quan sát Server đổi kiểu phản hồi trên cùng 1 đường dẫn.',
        command: 'curl.exe -H "Accept: text/html" https://api.shop.vn/products',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng CDN caching cùng với `Accept-Encoding` (hoặc `Accept-Language`), Server cần gửi thêm header `Vary: Accept-Encoding`?',
      'Điều gì xảy ra với `req.body` ở backend Express nếu client gửi chuỗi JSON nhưng quên header `Content-Type: application/json`?',
    ],
  },
  quiz: [
    {
      id: 'm2-04-q1',
      kind: 'single',
      prompt: 'Cặp Header nào dùng để thực hiện nén dữ liệu (Brotli / Gzip) giữa Client và Server?',
      options: [
        'Accept và Content-Type',
        'Accept-Encoding và Content-Encoding',
        'Host và Location',
        'Cookie và Set-Cookie',
      ],
      correctIndex: 1,
      explanation: 'Client khai báo thuật toán nén hỗ trợ qua `Accept-Encoding`, Server nén và báo lại qua `Content-Encoding`.',
    },
    {
      id: 'm2-04-q2',
      kind: 'single',
      prompt: 'Loại tài nguyên nào **KHÔNG NÊN** bật nén Gzip/Brotli trên server web?',
      options: ['HTML', 'JSON API', 'JavaScript / CSS', 'Ảnh JPEG và video MP4 (đã nén sẵn)'],
      correctIndex: 3,
      explanation: 'File media như JPEG, WebP, MP4 đã được nén sẵn nên chạy Gzip chỉ lãng phí CPU.',
    },
    {
      id: 'm2-04-q3',
      kind: 'incident',
      context: 'Frontend gọi `fetch("/api/orders", { method: "POST", body: JSON.stringify({ id: 1 }) })` nhưng backend Express luôn nhận `req.body = undefined`.',
      prompt: 'Khả năng cao nhất Frontend đang quên điều gì?',
      options: [
        'Quên cài Node.js',
        'Quên đính kèm header `Content-Type: application/json` nên middleware JSON của backend bỏ qua phần body',
        'Quên dùng chữ viết hoa cho URL',
        'Quên bật DNS Cache',
      ],
      correctIndex: 1,
      explanation: 'Middleware `express.json()` chỉ parse body khi header `Content-Type` là `application/json`.',
    },
    {
      id: 'm2-04-q4',
      kind: 'single',
      prompt: 'Header `Vary: Accept-Encoding` trên phản hồi từ Server có tác dụng gì khi đi qua CDN?',
      options: [
        'Đổi màu giao diện trang web',
        'Báo cho CDN biết phải lưu tách riêng bản cache nén `br`/`gzip` và bản không nén để không gửi nhầm file nén cho client cũ không hiểu',
        'Xóa sạch toàn bộ cache',
        'Bật mã hóa TLS',
      ],
      correctIndex: 1,
      explanation: '`Vary` quy định khóa phân biệt các phiên bản cache khác nhau theo request header tương ứng.',
    },
    {
      id: 'm2-04-q5',
      kind: 'single',
      prompt: 'Tên của HTTP Header có phân biệt chữ hoa / chữ thường không?',
      options: [
        'Có, bắt buộc viết hoa chữ cái đầu',
        'Không phân biệt (case-insensitive), và trong HTTP/2–3 chuẩn hóa viết thường toàn bộ',
        'Chỉ phân biệt trên Windows',
        'Chỉ phân biệt với header Authorization',
      ],
      correctIndex: 1,
      explanation: 'Theo RFC 9110, tên header HTTP không phân biệt hoa thường.',
    },
  ],
  interview: [
    {
      question: 'Tại sao Brotli (`br`) ngày càng được ưa chuộng hơn Gzip cho website hiện đại?',
      answer:
        'Brotli nén văn bản (HTML, CSS, JS, JSON) nhỏ hơn Gzip khoảng 15–25% nhờ từ điển tĩnh tích hợp sẵn cho từ khóa web, và tốc độ giải nén trên trình duyệt rất nhanh. Lưu ý Brotli chỉ được trình duyệt hỗ trợ qua HTTPS.',
    },
  ],
  deliverable: {
    title: 'Chọn đúng bộ Response Headers tối ưu cho 2 loại tài nguyên khác nhau',
    brief: `Bạn cần cấu hình Response Headers cho:
1) File JSON kết quả tìm kiếm sản phẩm tiếng Việt (\`/api/products?q=áo\`)
2) File ảnh đã băm tên bất biến (\`/assets/banner.8f91a2.webp\`).
Ghi rõ cho mỗi loại: \`Content-Type\`, có dùng \`Content-Encoding: br\` không, và \`Cache-Control\` gợi ý.`,
    rubric: [
      '35% Khai báo đúng MIME `Content-Type` (có `charset=utf-8` cho JSON, `image/webp` cho ảnh)',
      '35% Chỉ bật nén `br` cho JSON, KHÔNG nén lại `image/webp`',
      '30% Cấu hình `Cache-Control` hợp lý (ngắn hạn cho API tìm kiếm, dài hạn `immutable` cho file ảnh có hash)',
    ],
    sampleSolution: `- **1) API tìm kiếm JSON:**\n  - \`Content-Type: application/json; charset=utf-8\`\n  - \`Content-Encoding: br\` + \`Vary: Accept-Encoding\` (nén tốt vì là văn bản)\n  - \`Cache-Control: public, max-age=60\` (hoặc \`no-store\` nếu có giá cá nhân hóa)\n- **2) Ảnh có hash trong tên file:**\n  - \`Content-Type: image/webp\`\n  - **Không dùng** \`Content-Encoding: br\` (WebP đã nén sẵn)\n  - \`Cache-Control: public, max-age=31536000, immutable\` (lưu cache 1 năm!)`,
  },
  viva: [
    {
      role: 'Security Lead',
      question: 'Tại sao không nên để server trả về header `Server: Express/4.18.2` hay `X-Powered-By: PHP/7.4.3` một cách công khai?',
      expectedPoints: 'Tiết lộ chính xác tên và phiên bản phần mềm giúp kẻ tấn công tra ngay danh sách lỗ hổng CVE tương ứng để khai thác tự động. Nên ẩn hoặc tắt `X-Powered-By`.',
    },
    {
      role: 'Tech Lead',
      question: 'Nếu 1 file lớn truyền theo kiểu streaming chưa biết trước tổng kích thước, làm sao gửi được khi không có `Content-Length`?',
      expectedPoints: 'Trong HTTP/1.1 dùng `Transfer-Encoding: chunked` (gửi từng khúc kèm độ dài khúc, kết thúc bằng khúc độ dài `0`). Trong HTTP/2 và HTTP/3, cấu trúc DATA frame nhị phân đã tự đánh dấu độ dài và cờ `END_STREAM`.',
    },
  ],
};
