import type { Lesson } from '../../types';

export const m2_08_url_encoding: Lesson = {
  slug: 'm2-08-url-encoding',
  module: 2,
  order: 8,
  code: '2.8',
  title: 'URL đầy đủ & mã hóa ký tự (Percent-Encoding)',
  subtitle: 'Mổ xẻ 6 phần của một URL, bí mật dấu `#fragment` không bao giờ gửi lên server, và cách xử lý tiếng Việt có dấu an toàn.',
  minutes: 12,
  level: 'beginner',
  simulator: 'http-builder',
  outcomes: [
    'Tách chính xác 6 phần của URL: Scheme, Host, Port, Path, Query String và Fragment (#)',
    'Hiểu vì sao phần #Fragment chỉ dùng trên trình duyệt và KHÔNG BAO GIỜ gửi lên server',
    'Hiểu Percent-Encoding (%20, tiếng Việt UTF-8) và phân biệt encodeURI vs encodeURIComponent',
    'Phân biệt Path Parameter (/products/101) và Query Parameter (?sort=price&page=2)',
  ],
  nodes: [
    { id: 'bar', kind: 'browser', label: 'Thanh địa chỉ', sublabel: 'https://shop.vn/s?q=áo#top', x: 170, y: 230 },
    { id: 'enc', kind: 'router', label: 'Bộ mã hóa URL', sublabel: 'Cắt #top · Mã hóa %C3%A1o', x: 500, y: 230 },
    { id: 'srv', kind: 'server', label: 'Web Server', sublabel: 'Chỉ nhận /s?q=%C3%A1o', x: 840, y: 230 },
  ],
  edges: [
    { from: 'bar', to: 'enc', label: 'Phân tích URL' },
    { from: 'enc', to: 'srv', label: 'Gửi HTTP Request' },
  ],
  steps: [
    {
      title: '1 đường link Shopee chứa tới 6 thông tin khác nhau!',
      shortTitle: '6 phần URL',
      phase: 'setup',
      body: 'Xét `https://shopee.vn:443/search?keyword=áo dài&page=2#reviews`: gồm **Scheme** (`https`), **Host** (`shopee.vn`), **Port** (`443`), **Path** (`/search`), **Query** (`?keyword=...&page=2`) và **Fragment** (`#reviews`).',
      visibleNodes: ['bar', 'enc', 'srv'],
      highlight: ['bar'],
      packets: [],
      metrics: { 'Tổng thành phần': '6 phần', 'Phân cách Query': '? và &' },
    },
    {
      title: 'Vấn đề: Dấu cách, tiếng Việt có dấu và ký tự `&` làm hỏng URL!',
      shortTitle: 'Vấn đề ký tự',
      phase: 'problem',
      body: 'HTTP Request Line phân cách bằng dấu cách (`GET /search?q=áo dài HTTP/1.1`). Nếu URL có dấu cách thật ở giữa `"áo dài"`, server sẽ tưởng `dài` là phiên bản HTTP và báo lỗi `400 Bad Request` ngay!',
      visibleNodes: ['bar', 'enc'],
      highlight: ['enc'],
      packets: [{ from: 'bar', to: 'enc', type: 'error', label: 'Dấu cách & dấu & làm gãy URL!' }],
      metrics: { 'Ký tự an toàn': 'A-Z, 0-9, - _ . ~' },
    },
    {
      title: 'Giải pháp: Percent-Encoding (`%20`, `%C3%A1o`)',
      shortTitle: 'Percent-Encoding',
      phase: 'solution',
      body: 'Trình duyệt chuyển các ký tự đặc biệt/tiếng Việt thành mã byte UTF-8 viết dạng `%XX`: dấu cách thành `%20`, chữ `á` thành `%C3%A1`, dấu `&` (nếu nằm trong tên sản phẩm `"H&M"`) thành `%26` để không bị nhầm là tham số mới!',
      visibleNodes: ['bar', 'enc', 'srv'],
      highlight: ['enc'],
      packets: [
        { from: 'bar', to: 'enc', type: 'request', label: 'áo dài → %C3%A1o%20d%C3%A0i' },
        { from: 'enc', to: 'srv', type: 'request', label: 'GET /s?q=%C3%A1o%20d%C3%A0i' },
      ],
      metrics: { 'Dấu cách': '%20 (hoặc +)', 'Chữ "á" UTF-8': '%C3%A1' },
    },
    {
      title: 'Bí mật lớn: Phần `#Fragment` KHÔNG BAO GIỜ bay lên Server!',
      shortTitle: '#Fragment',
      phase: 'solution',
      body: 'Phần sau dấu `#` (như `#reviews`, hoặc `#/m2-08-url-encoding/4` ngay trên website khóa học này!) bị trình duyệt **giữ lại 100% ở phía Client** để cuộn trang hoặc điều hướng SPA — server hoàn toàn không nhìn thấy nó!',
      visibleNodes: ['bar', 'enc', 'srv'],
      highlight: ['srv'],
      packets: [
        { from: 'bar', to: 'enc', type: 'event', label: 'Giữ lại #reviews ở trình duyệt' },
        { from: 'enc', to: 'srv', type: 'request', label: 'Server chỉ thấy /search?q=...' },
      ],
      metrics: { 'Gửi lên Server?': 'KHÔNG ✕' },
    },
    {
      title: 'Tóm tắt bài 2.8',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Khi ghép giá trị người dùng nhập vào URL Query, luôn dùng `encodeURIComponent()` (hoặc `new URLSearchParams()`), không bao giờ cộng chuỗi thủ công!',
      visibleNodes: ['bar', 'enc', 'srv'],
      packets: [{ from: 'enc', to: 'srv', type: 'response', label: 'new URLSearchParams() ✓' }],
      metrics: { 'Thử ngay': 'Gõ tiếng Việt ở HTTP Builder!' },
    },
  ],
  theory: {
    intro:
      'URL (Uniform Resource Locator) là thứ bạn nhìn thấy hàng trăm lần mỗi ngày, nhưng hiểu sai chỉ 1 chi tiết (như quên mã hóa dấu `&` hay tưởng server đọc được `#hash`) sẽ sinh ra những lỗi cực kỳ khó tìm.',
    beginnerAnalogy: {
      headline: 'URL giống như một lá thư có ghi rõ cả "Trang cần mở ra đọc sau khi nhận"!',
      story:
        'Xét địa chỉ `https://thuvien.vn/sach/42?ngon_ngu=vi#chuong-3`:\n- `https://` = gửi bằng xe bọc thép bảo mật.\n- `thuvien.vn` = tên thư viện.\n- `/sach/42` = kệ sách số 42 (**Path** — định danh cuốn sách).\n- `?ngon_ngu=vi` = yêu cầu phụ gửi thủ thư: *"Lấy cho tôi bản tiếng Việt nhé"* (**Query**).\n- `#chuong-3` = **tờ giấy kẹp riêng của riêng bạn**: thủ thư KHÔNG cần biết bạn định đọc chương mấy — sau khi thủ thư mang cả cuốn sách số 42 ra, tự tay bạn mở thẳng tới Chương 3!',
      mapping: [
        { realLife: 'Kệ sách số 42 (định danh duy nhất món đồ)', techConcept: 'Path Parameter (`/sach/42`)', meaning: 'Xác định chính xác tài nguyên cụ thể cần lấy.' },
        { realLife: 'Yêu cầu phụ "bản tiếng Việt, sắp xếp mới nhất"', techConcept: 'Query String (`?lang=vi&sort=new`)', meaning: 'Lọc, tìm kiếm, phân trang, hoặc mã theo dõi quảng cáo (`utm_source`).' },
        { realLife: 'Ghi chú riêng "mở thẳng tới chương 3"', techConcept: 'Fragment (`#chuong-3`)', meaning: 'Chỉ trình duyệt dùng (cuộn tới mục / Hash Router), không gửi lên Server.' },
        { realLife: 'Đổi tên "H&M" thành mã an toàn để không hiểu nhầm dấu &', techConcept: '`Percent-Encoding` (`H%26M`)', meaning: 'Mã hóa an toàn dấu cách, tiếng Việt và ký tự đặc biệt.' },
      ],
    },
    sections: [
      {
        heading: 'Cạm bẫy kinh điển: `encodeURI` vs `encodeURIComponent`',
        paragraphs: [
          'Trong JavaScript, nếu khách tìm thương hiệu `"H&M"` hoặc `"C++ / Java"`, dùng nhầm hàm sẽ cắt đứt từ khóa:',
        ],
        code: {
          language: 'javascript',
          caption: 'Luôn dùng URLSearchParams hoặc encodeURIComponent cho từng giá trị tham số',
          content: `const brand = 'H&M áo dài';
// ❌ SAI: encodeURI KHÔNG mã hóa dấu '&' → server tưởng 'M' là tham số mới!
encodeURI('https://shop.vn/s?q=' + brand);
// → "https://shop.vn/s?q=H&M%20%C3%A1o%20d%C3%A0i" (Gãy ở dấu &!)

// ✅ ĐÚNG: encodeURIComponent mã hóa cả '&' thành '%26'
const url = 'https://shop.vn/s?q=' + encodeURIComponent(brand);
// → "https://shop.vn/s?q=H%26M%20%C3%A1o%20d%C3%A0i"

// ✅ ĐẸP NHẤT: dùng URLSearchParams
const params = new URLSearchParams({ q: brand, page: '1' });
// → "q=H%26M+%C3%A1o+d%C3%A0i&page=1"`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Double Encoding (`%2520`) làm tìm kiếm ra 0 kết quả',
        scenario: 'Frontend mã hóa `"áo dài"` thành `%C3%A1o%20d%C3%A0i`, rồi một thư viện gọi API lại tự mã hóa thêm lần nữa biến dấu `%` thành `%25` (`%2520`).',
        impact: 'Server giải mã 1 lần ra chuỗi lạ `%C3%A1o%20d%C3%A0i` và không tìm thấy sản phẩm nào!',
        mitigation: 'Chỉ dùng 1 lớp tạo URL chuẩn (`new URL` + `URLSearchParams`) thay vì tự gọi `encodeURIComponent` chồng chéo nhiều lần.',
      },
      {
        title: 'Giới hạn độ dài URL (~2.000–8.000 ký tự) và lỗi `414 URI Too Long`',
        scenario: 'Gửi danh sách 500 mã sản phẩm vào Query String `?ids=1,2,3,...,500`.',
        impact: 'Proxy/Nginx hoặc trình duyệt chặn với mã `414 URI Too Long`.',
        mitigation: 'Với danh sách lọc quá lớn, chuyển sang `POST /products/batch-get` và đưa mảng IDs vào Request Body JSON.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Ghép tham số vào URL',
        junior: 'Cộng chuỗi tay: `"/search?q=" + input + "&page=1"` → gãy ngay khi khách gõ chữ `H&M` hoặc `#sale`.',
        senior: 'Luôn dùng `new URL()` và `URLSearchParams` để tự động mã hóa chuẩn RFC 3986.',
      },
    ],
    myths: [
      {
        myth: 'Server backend có thể đọc được đoạn `#token=...` sau dấu `#` trong URL.',
        truth:
          'Tuyệt đối KHÔNG! Trình duyệt cắt bỏ hoàn toàn từ dấu `#` trở về sau trước khi gửi HTTP Request ra mạng. Chỉ JavaScript chạy trên trình duyệt (`window.location.hash`) mới đọc được nó.',
      },
    ],
    references: [
      { label: 'RFC 3986 — Uniform Resource Identifier (URI)', url: 'https://datatracker.ietf.org/doc/html/rfc3986' },
      { label: 'MDN — URL Web API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/URL' },
    ],
  },
  realWorld: [
    {
      app: 'Link chia sẻ Shopee / Facebook có `?utm_source=facebook`',
      tag: 'Query String thật',
      title: 'Những đuôi dài loằng ngoằng sau dấu `?` dùng để làm gì?',
      story:
        'Các tham số `utm_source`, `utm_campaign`, `fbclid` trong Query String không làm thay đổi nội dung sản phẩm bạn xem — chúng chỉ giúp hệ thống phân tích của shop biết bạn bấm vào từ quảng cáo Facebook hay từ email khuyến mãi.',
      takeaway: 'Bạn có thể xóa sạch từ dấu `?` trở đi trên hầu hết link báo chí để chia sẻ link gọn và riêng tư hơn.',
    },
  ],
  lab: {
    summary: 'Gõ chữ tiếng Việt như `"H&M áo dài đỏ"` vào ô Query của **HTTP Builder** phía trên để xem URL sau mã hóa, rồi chạy `node url-parse.mjs` trong Terminal.',
    tools: ['HTTP Builder', 'Terminal', 'Node.js'],
    steps: [
      {
        title: 'Thử mã hóa "H&M áo dài" trong HTTP Builder',
        instruction: 'Nhập `H&M áo dài` vào ô **Từ khóa Query** của mô phỏng phía trên và nhìn dòng `URL sau mã hóa` thấy `&` biến thành `%26` và `á` thành `%C3%A1`.',
      },
      {
        title: 'Phân tích 6 phần của một URL trong Terminal',
        instruction: 'Chạy lệnh `node url-parse.mjs` để tách từng thành phần và giải mã tiếng Việt.',
        command: 'node url-parse.mjs',
      },
    ],
    reflectionQuestions: [
      'Tại sao khi dùng `encodeURI("H&M")` dấu `&` lại KHÔNG được mã hóa?',
      'Nếu bạn truy cập `https://shop.vn/products#specs`, dòng Request Line mà server nhận được là gì?',
    ],
  },
  quiz: [
    {
      id: 'm2-08-q1',
      kind: 'single',
      prompt: 'Phần nào của URL `https://shop.vn/item/5?color=red#reviews` **KHÔNG BAO GIỜ** được gửi lên server trong HTTP Request?',
      options: ['/item/5', '?color=red', '#reviews', 'shop.vn'],
      correctIndex: 2,
      explanation: 'Fragment (`#reviews`) chỉ dùng ở phía trình duyệt và luôn bị cắt trước khi gửi HTTP request.',
    },
    {
      id: 'm2-08-q2',
      kind: 'single',
      prompt: 'Để mã hóa an toàn một giá trị từ khóa tìm kiếm như `"H&M 50%"` trước khi gắn vào Query String, ta nên dùng hàm nào trong JavaScript?',
      options: ['encodeURI()', 'encodeURIComponent() hoặc URLSearchParams', 'JSON.parse()', 'toLowerCase()'],
      correctIndex: 1,
      explanation: '`encodeURIComponent()` mã hóa cả các ký tự cấu trúc như `&`, `=`, `?`, `#`, `%` để không làm hỏng URL.',
    },
    {
      id: 'm2-08-q3',
      kind: 'incident',
      context: 'Khách hàng gõ từ khóa `"C# developer"` vào ô tìm kiếm của trang tuyển dụng. Code frontend viết: `fetch("/api/jobs?q=" + keyword)`. Server chỉ tìm kiếm mỗi chữ `"C"` còn phần `"# developer"` biến mất hoàn toàn!',
      prompt: 'Tại sao chữ `# developer` biến mất trên đường tới server?',
      options: [
        'Database không lưu được ký tự #',
        'Vì không mã hóa `#` thành `%23`, trình duyệt hiểu `# developer` là Fragment nên tự cắt bỏ trước khi gửi lên server',
        'Vì ký tự # bị Firewall chặn',
        'Vì thiếu HTTPS',
      ],
      correctIndex: 1,
      explanation: 'Mọi thứ đứng sau dấu `#` chưa mã hóa đều bị coi là Fragment cục bộ. Dùng `encodeURIComponent("C# developer")` → `C%23%20developer` sẽ sửa triệt để!',
    },
    {
      id: 'm2-08-q4',
      kind: 'single',
      prompt: 'Khi gửi một URL quá dài (ví dụ 20.000 ký tự chứa 1.000 ID trong Query String), server thường trả về mã lỗi nào?',
      options: ['200 OK', '414 URI Too Long', '304 Not Modified', '206 Partial Content'],
      correctIndex: 1,
      explanation: '`414 URI Too Long` báo độ dài URL vượt giới hạn cấu hình của server/proxy.',
    },
    {
      id: 'm2-08-q5',
      kind: 'single',
      prompt: 'Dấu cách trong Percent-Encoding chuẩn RFC 3986 được biểu diễn là gì?',
      options: ['%00', '%20', '%99', '#space'],
      correctIndex: 1,
      explanation: 'Mã ASCII thập lục phân của dấu cách (32) là `20`, nên được viết là `%20` (trong form query đôi khi viết `+`).',
    },
  ],
  interview: [
    {
      question: 'Khi nào nên dùng Path Parameter (`/users/42/orders`) và khi nào nên dùng Query Parameter (`/orders?userId=42&status=paid`)?',
      answer:
        'Dùng **Path Parameter** để định danh bắt buộc một tài nguyên cụ thể hoặc quan hệ cha–con chặt chẽ. Dùng **Query Parameter** cho các tùy chọn lọc, sắp xếp, tìm kiếm, phân trang không bắt buộc.',
    },
  ],
  deliverable: {
    title: 'Sửa lỗi tìm kiếm "C# & H&M" và tách chuẩn 6 phần của một URL',
    brief: `Cho URL: \`https://api.shop.vn:8443/v1/search?q=C%23%20%26%20H%26M&page=2#top\`.
1) Liệt kê đủ 6 thành phần của URL này (Scheme, Host, Port, Path, Query đã giải mã, Fragment).
2) Cho biết đúng dòng Request Line mà server thực sự nhận được.`,
    rubric: [
      '40% Tách chính xác 6 phần và giải mã đúng `q = "C# & H&M"`',
      '40% Viết đúng Request Line KHÔNG có `#top` và vẫn giữ nguyên phần đã Percent-Encoded',
      '20% Trình bày sạch sẽ',
    ],
    sampleSolution: `- **6 thành phần:**\n  - Scheme: \`https\` · Host: \`api.shop.vn\` · Port: \`8443\`\n  - Path: \`/v1/search\`\n  - Query đã giải mã: \`q = "C# & H&M"\`, \`page = "2"\`\n  - Fragment: \`#top\` (chỉ ở trình duyệt)\n- **Request Line server nhận được:**\n  - \`GET /v1/search?q=C%23%20%26%20H%26M&page=2 HTTP/1.1\``,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu một URL có đường dẫn tương đối `../images/logo.png` so với `/blog/2026/bai-1`, trình duyệt sẽ phân giải ra đường dẫn tuyệt đối nào?',
      expectedPoints: '`/blog/images/logo.png` (`..` lùi lên 1 thư mục cha từ `/blog/2026/` về `/blog/`). Hiểu rõ URL tương đối vs tuyệt đối giúp tránh lỗi vỡ ảnh/CSS khi triển khai web dưới subpath.',
    },
  ],
};
