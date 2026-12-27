import type { Lesson } from '../../types';

export const m0_03_js_node: Lesson = {
  slug: 'm0-03-js-node',
  module: 0,
  order: 3,
  code: '0.3',
  title: 'JavaScript & Node.js tối thiểu để làm lab',
  subtitle: 'Hiểu từng bước từ số 0: Object, JSON, Event Loop, async/await, bẫy fetch() và Event Listener đủ để đọc – sửa – chạy toàn bộ 21 bài lab mạng.',
  minutes: 22,
  level: 'beginner',
  practicalGoal: {
    goal: 'Trang bị vừa đủ 4 kiến thức nền tảng của JavaScript/Node.js (`JSON`, `async/await`, `fetch()`, `.on()`) để bạn tự đọc hiểu, chỉnh sửa và chạy mượt toàn bộ 21 bài lab mạng trong khóa học.',
    applications: [
      {
        situation: 'Đọc hiểu dữ liệu JSON trao đổi giữa App Mobile, Website và Backend',
        howYouUseIt: 'Nhìn payload trong DevTools hoặc tài liệu API là biết ngay cấu trúc Object/Array, tránh các lỗi cú pháp JSON (nháy đơn, dấu phẩy thừa).',
      },
      {
        situation: 'Viết script nhỏ tự gọi API kiểm thử hoặc lấy dữ liệu tự động',
        howYouUseIt: 'Dùng `fetch()` có sẵn trong Node.js kèm `AbortSignal.timeout()` và kiểm tra `res.ok` để gọi API an toàn không bị treo hay sập do parse nhầm HTML.',
      },
      {
        situation: 'Tăng tốc màn hình gọi nhiều API và tránh làm đơ Server Node.js',
        howYouUseIt: 'Dùng `Promise.all` / `Promise.allSettled` gọi song song các API độc lập (giảm thời gian tải gấp 2–3×) và tránh chạy tác vụ nặng CPU trên Event Loop.',
      },
    ],
    usedBy: ['Người mới học Web', 'Frontend / Backend', 'Automation QA', 'Full-stack'],
  },
  outcomes: [
    'Phân biệt chính xác JavaScript Object trong RAM với chuỗi văn bản `JSON` truyền qua mạng',
    'Hiểu tận gốc vì sao gọi mạng cần `async/await` + Event Loop thay vì đứng chờ đồng bộ',
    'Biết 3 lớp bảo vệ bắt buộc khi gọi `fetch()`: kiểm tra `res.ok`, đặt `AbortSignal.timeout()` và `try/catch`',
    'Hiểu mô hình Event Listener (`.on(...)`), đuôi file `.mjs` và tự chạy được bài lab Node.js đầu tiên',
  ],
  nodes: [
    { id: 'script', kind: 'terminal', label: 'file.mjs', sublabel: 'Code Node.js của bạn', x: 170, y: 230 },
    { id: 'loop', kind: 'router', label: 'Event Loop', sublabel: 'Điều phối không chặn', x: 500, y: 230 },
    { id: 'api', kind: 'server', label: 'API Server', sublabel: 'Nhận & trả JSON', x: 830, y: 230 },
  ],
  edges: [
    { from: 'script', to: 'loop', label: 'await / .on()' },
    { from: 'loop', to: 'api', label: 'HTTP + JSON' },
  ],
  steps: [
    {
      title: 'Bước 1: Không cần học lập trình cả năm mới làm được bài lab mạng!',
      shortTitle: '4 mảnh ghép',
      phase: 'setup',
      body: 'Để tự dựng `Server` TCP, HTTP, CORS, SSE hay Rate Limiter trong 21 bài lab của khóa này, bạn **không** cần biết cả hệ sinh thái JavaScript. Bạn chỉ cần hiểu thấu đúng 4 mảnh ghép: **Object & JSON**, **Hàm**, **`async/await`** và **Event Listener**.',
      visibleNodes: ['script'],
      highlight: ['script'],
      packets: [],
      metrics: { 'Số khái niệm': 'Đúng 4 phần', 'Môi trường': 'Node.js LTS' },
      callouts: [
        {
          kind: 'key',
          text: 'Mỗi file lab trong `labs/*/start/` đều có sẵn khung code và dòng `// TODO` ngắn gọn — bạn chỉ cần đọc hiểu 4 mảnh ghép này là làm được!',
        },
      ],
    },
    {
      title: 'Bước 2: Object & Array — cách dữ liệu sống trong bộ nhớ RAM',
      shortTitle: 'Object/RAM',
      phase: 'setup',
      body: 'Trong bộ nhớ máy tính, thông tin một đơn hàng được gom thành một **Object** gồm các cặp `tên: giá trị`, ví dụ `{ id: 101, mon: "Trà sữa", gia: 45000 }`. Nhiều đơn hàng xếp liền nhau tạo thành danh sách (**Array**) đặt trong ngoặc vuông `[ ... ]`.',
      visibleNodes: ['script'],
      highlight: ['script'],
      packets: [],
      metrics: { 'Object': '{ key: value }', 'Array': '[ item1, item2 ]' },
    },
    {
      title: 'Bước 3: Vì sao phải chuyển Object thành chuỗi `JSON` trước khi gửi?',
      shortTitle: 'Chuỗi JSON',
      phase: 'solution',
      body: 'Dây cáp mạng và sóng Wi-Fi **chỉ truyền được từng byte chữ/nhị phân**, không thể bốc nguyên cấu trúc RAM từ máy Node.js sang máy Java hay Python! Vì vậy bên gửi đóng gói thành chuỗi văn bản chuẩn **`JSON`** bằng `JSON.stringify()`, còn bên nhận mở hộp ngược lại bằng `JSON.parse()`.',
      visibleNodes: ['script', 'api'],
      packets: [
        { from: 'script', to: 'api', type: 'request', label: 'JSON.stringify → "{\\"id\\":101}"' },
        { from: 'api', to: 'script', type: 'response', label: 'JSON.parse ← {"ok":true}' },
      ],
      metrics: { 'Đóng gói': 'JSON.stringify()', 'Mở hộp': 'JSON.parse()' },
      callouts: [
        {
          kind: 'good',
          text: 'Quy tắc vàng của chuẩn `JSON` (RFC 8259): mọi tên khóa (key) **bắt buộc dùng dấu ngoặc kép `"..."`** và **không** được viết dấu phẩy thừa cuối dòng hay comment `//`.',
        },
      ],
    },
    {
      title: 'Bước 4: Vấn đề tốc độ — gọi mạng chậm gấp 1,5 triệu lần đọc RAM!',
      shortTitle: 'Mạng rất chậm',
      phase: 'problem',
      body: 'CPU đọc 1 biến trong RAM chỉ tốn khoảng **0,0001 ms** (100 nano-giây), nhưng gửi 1 gói tin sang server Singapore chờ trả lời tốn **150 ms**. Nếu chương trình **đứng chết dí chờ đồng bộ (Blocking)** suốt 150 ms đó, hàng nghìn khách hàng khác gọi tới sẽ bị kẹt cứng bên ngoài!',
      visibleNodes: ['script', 'loop', 'api'],
      highlight: ['api'],
      packets: [{ from: 'script', to: 'api', type: 'error', label: 'Đứng im chờ 150 ms...' }],
      metrics: { 'Đọc RAM': '0.0001 ms', 'Gọi mạng': '~150 ms (×1.500.000)' },
      callouts: [
        {
          kind: 'changed',
          title: 'Vì sao khoảng cách 1,5 triệu lần lại quan trọng?',
          text: 'Trong 150 ms đứng chờ 1 gói tin mạng, CPU có thể thực thi hàng trăm triệu phép tính! Thiết kế Non-blocking I/O giúp Server không bao giờ lãng phí khoảng trống đó.',
        },
      ],
    },
    {
      title: 'Bước 5: Giải pháp của Node.js — Event Loop và `async / await`',
      shortTitle: 'async/await',
      phase: 'solution',
      body: 'Khi gặp dòng `const res = await fetch(url)`, Node.js gửi request ra card mạng rồi **tạm cất hàm hiện tại sang một bên**. Bộ điều phối **Event Loop** rảnh tay đi phục vụ hàng trăm việc khác; khi nào server trả dữ liệu về, Event Loop gọi lại đúng dòng tiếp theo để chạy tiếp!',
      visibleNodes: ['script', 'loop', 'api'],
      highlight: ['loop'],
      packets: [
        { from: 'script', to: 'loop', type: 'event', label: '1. Giao việc chờ cho Event Loop' },
        { from: 'loop', to: 'api', type: 'request', label: '2. GET /todos/1 (nền)' },
        { from: 'api', to: 'loop', type: 'response', label: '3. 200 OK JSON trả về' },
        { from: 'loop', to: 'script', type: 'response', label: '4. Đánh thức hàm chạy tiếp!' },
      ],
      metrics: { 'Mô hình': 'Non-blocking I/O', 'Sức tải': '10.000+ kết nối/server' },
    },
    {
      title: 'Bước 6: 2 cái bẫy kinh điển khi dùng `fetch()` mà người mới hay dính',
      shortTitle: 'Bẫy fetch()',
      phase: 'problem',
      body: '**Bẫy 1:** Quên chữ `await` trước `fetch()` → biến `res` chỉ là "tờ giấy hẹn" (`Promise { <pending> }`), đọc `res.status` ra `undefined`! **Bẫy 2:** Server trả lỗi `404` hoặc `500` nhưng `fetch()` **KHÔNG tự nhảy vào `catch`** — phải luôn tự kiểm tra `if (!res.ok)` trước khi gọi `res.json()`!',
      visibleNodes: ['script', 'api'],
      highlight: ['script'],
      packets: [
        { from: 'api', to: 'script', type: 'error', label: '500 HTML (fetch vẫn KHÔNG reject!)' },
      ],
      metrics: { 'Bẫy 1': 'Quên await → undefined', 'Bẫy 2': 'Phải tự check res.ok' },
      callouts: [
        {
          kind: 'myth',
          title: 'Rất hay hiểu lầm!',
          text: '`fetch()` chỉ ném lỗi (reject) khi **đứt mạng hoặc hết timeout**, còn server trả `404`/`500` vẫn được coi là "liên lạc thành công"!',
        },
      ],
    },
    {
      title: 'Bước 7: Event Listener (`.on(...)`) — cách Server lắng nghe khách gọi',
      shortTitle: 'Event .on()',
      phase: 'solution',
      body: 'Khi viết **Server** (từ bài 1.3 trở đi), bạn không biết trước giây nào có khách kết nối. Thay vì chạy vòng lặp hỏi liên tục làm cháy CPU, ta đăng ký một hàm lắng nghe sự kiện (`server.on("request", ...)` hoặc `socket.on("data", ...)`) — hễ có gói tin bay tới là Node tự gọi hàm đó!',
      visibleNodes: ['script', 'loop', 'api'],
      highlight: ['loop', 'script'],
      packets: [
        { from: 'api', to: 'loop', type: 'event', label: 'Có khách kết nối cổng 4000!' },
        { from: 'loop', to: 'script', type: 'response', label: 'Kích hoạt hàm .on("connection")' },
      ],
      metrics: { 'Cú pháp': 'emitter.on(tên, hàm)', 'CPU lúc rảnh': '0%' },
      callouts: [
        {
          kind: 'good',
          title: 'Mẫu hình chung của cả Web lẫn Backend',
          text: 'Dù là nút bấm trình duyệt (`button.addEventListener("click", ...)`), ổ cắm TCP (`socket.on("data", ...)`) hay WebSocket (`ws.on("message", ...)`), tất cả đều dùng chung tư duy Event-Driven!',
        },
      ],
    },
    {
      title: 'Bước 8: Sẵn sàng chạy file lab `.mjs` đầu tiên bằng `node`!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Node.js bản mới (v18+) đã tích hợp sẵn hàm `fetch()` và dùng đuôi **`.mjs`** cho phép viết cú pháp `import` hiện đại gọn sạch mà không cần cài bất kỳ thư viện ngoài nào. Hãy sang Tab ④ Thực hành để chạy ngay Lab 0.3!',
      visibleNodes: ['script', 'loop', 'api'],
      packets: [
        { from: 'script', to: 'api', type: 'request', label: 'node fetch-demo.mjs' },
        { from: 'api', to: 'script', type: 'response', label: 'HTTP 200 + JSON ✓' },
      ],
      metrics: { 'Thư viện ngoài': '0 (Built-in)', 'Thư mục lab': 'labs/m0-03-js-basics' },
    },
  ],
  theory: {
    intro:
      'Bạn **không** cần trở thành lập trình viên JavaScript chuyên nghiệp mới học được kiến trúc giao tiếp web. Trong toàn bộ khóa học này, JavaScript và Node.js đóng vai trò như "bộ thí nghiệm mini" giúp bạn tự mở cổng TCP, tự tạo HTTP Server và tự kiểm chứng từng gói tin ngay trên máy Windows.',
    beginnerAnalogy: {
      headline: 'Hiểu trọn vẹn `JSON`, `async/await`, `Event Loop` và `.on()` qua câu chuyện Quán Phở 1 người phục vụ!',
      story:
        'Hãy tưởng tượng một quán phở siêu đông khách nhưng chỉ thuê đúng **1 anh phục vụ siêu nhanh** (đó chính là **Node.js đơn luồng**):\n- **Tờ phiếu gọi món (`JSON`):** Khi bàn số 1 gọi món, anh ấy ghi vào tờ phiếu theo mẫu thống nhất ai cũng đọc được: `{"ban": 1, "mon": "Pho tai", "soLuong": 2}`. Bếp người Việt hay bếp người Nhật cầm tờ phiếu đó đều hiểu ngay.\n- **Chạy đồng bộ (Blocking — cách làm dở):** Nếu anh ấy đưa phiếu vào bếp rồi **đứng khoanh tay chờ 5 phút** tới khi nấu chín mới ra đón bàn 2, cả quán ùn tắc ngay lập tức.\n- **`async / await` + Event Loop (bí quyết của Node.js):** Thay vào đó, anh ấy đưa phiếu cho bếp, kẹp vào bảng nhắc việc *"Khi nào xong bàn 1 thì gõ chuông nhé"* (`await`), rồi **chạy ngay ra nhận đơn bàn 2, bàn 3, bàn 4**! Bếp (tức Mạng / Database) mất 5 phút nấu, nhưng trong 5 phút đó anh phục vụ nhận xong cả trăm bàn.\n- **Tiếng chuông bếp (`.on("done", ...)` — Event Listener):** Bếp nấu xong gõ *"Keng!"*, anh phục vụ lập tức quay lại bưng phở ra bàn 1. Nhờ vậy 1 nhân viên duy nhất phục vụ được cả trăm khách cùng lúc — miễn là anh ấy **không tự nhảy vào bếp băm thịt mất 10 phút** (tác vụ nặng CPU)!',
      mapping: [
        {
          realLife: 'Tờ phiếu gọi món viết theo mẫu chuẩn',
          techConcept: '`JSON` (`JSON.stringify` / `JSON.parse`)',
          meaning: 'Chuỗi văn bản chuẩn hóa giúp mọi ngôn ngữ (JS, Python, Java, Go) trao đổi dữ liệu qua mạng.',
        },
        {
          realLife: 'Đứng khoanh tay chờ bếp nấu xong mới làm việc khác',
          techConcept: 'Đồng bộ (Synchronous / Blocking)',
          meaning: 'Làm đứng hình toàn bộ chương trình trong lúc chờ mạng Internet trả lời.',
        },
        {
          realLife: 'Gửi phiếu xong tranh thủ đi phục vụ 10 bàn khác',
          techConcept: '`async / await` + Event Loop',
          meaning: 'Cho phép Node.js không lãng phí CPU khi chờ I/O mạng (50–300 ms).',
        },
        {
          realLife: 'Tờ giấy hẹn "phở đang nấu, chưa có ngay"',
          techConcept: '`Promise`',
          meaning: 'Đối tượng đại diện cho kết quả sẽ có trong tương lai — phải dùng `await` để mở lấy dữ liệu thật.',
        },
        {
          realLife: 'Tiếng chuông bếp reo báo có món / có khách mới',
          techConcept: 'Event Listener (`.on("connection", ...)`)',
          meaning: 'Cách server ngồi trực sẵn để tự động xử lý mỗi khi có kết nối mạng mới gọi tới.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Giải phẫu JS Object vs chuỗi `JSON` (4 lỗi cú pháp JSON người mới hay gặp)',
        paragraphs: [
          'Nhìn bên ngoài JS Object và `JSON` trông gần giống hệt nhau, nhưng `JSON` chặt hơn nhiều vì là chuẩn trao đổi dữ liệu giữa mọi ngôn ngữ lập trình (RFC 8259):',
        ],
        table: {
          headers: ['Tiêu chí', 'JavaScript Object (trong RAM)', 'Chuỗi `JSON` chuẩn (trên đường mạng)'],
          rows: [
            ['Dấu ngoặc cho tên khóa (key)', 'Có thể bỏ ngoặc hoặc dùng nháy đơn: `{ id: 1, \'ten\': "An" }`', '**Bắt buộc** ngoặc kép `"..."`: `{"id": 1, "ten": "An"}`'],
            ['Dấu ngoặc cho chuỗi chữ', 'Nháy đơn `\'...\'` hay nháy kép `"..."` đều được', '**Bắt buộc** nháy kép `"..."`'],
            ['Dấu phẩy cuối (trailing comma)', 'Được phép: `{ a: 1, }`', '**CẤM** — `JSON.parse()` sẽ văng `SyntaxError` ngay!'],
            ['Ghi chú (`// comment`) & Hàm', 'Viết thoải mái', '**CẤM** hoàn toàn trong JSON chuẩn'],
          ],
        },
      },
      {
        heading: '2. Giải phẫu từng dòng 1 hàm gọi API chuẩn bằng `async / await` và `fetch()`',
        paragraphs: [
          'Hãy đọc thật chậm từng dòng chú thích trong đoạn code 12 dòng dưới đây — đây là khuôn mẫu chuẩn dùng được cho mọi bài lab và cả dự án đi làm thật:',
        ],
        code: {
          language: 'javascript',
          caption: 'Khuôn mẫu gọi API chuẩn an toàn trong Node.js (v18+)',
          content: `// "async" đánh dấu hàm này có thể dùng "await" bên trong
async function layDonHang(id) {
  const url = \`https://jsonplaceholder.typicode.com/todos/\${id}\`;

  // 1) "await" chờ mạng trả về Header (có đặt Timeout 5 giây chống treo!)
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });

  // 2) BẮT BUỘC tự kiểm tra res.ok (true nếu mã 200..299, false nếu 4xx/5xx)
  if (!res.ok) {
    throw new Error(\`Server báo lỗi HTTP \${res.status}\`);
  }

  // 3) Đọc tiếp phần Body và tự động JSON.parse() thành Object
  const data = await res.json();
  console.log('Mã đơn:', data.id, '| Tiêu đề:', data.title);
  return data;
}

// Bọc try/catch bên ngoài để bắt mọi lỗi mạng, timeout hoặc HTTP 4xx/5xx
try {
  await layDonHang(1);
} catch (err) {
  console.error('Gọi API thất bại:', err.message);
}`,
        },
      },
      {
        heading: '3. Sơ đồ Event Loop & sự khác biệt giữa gọi nối tiếp (`await`) và gọi song song (`Promise.all`)',
        paragraphs: [
          'Một lỗi hiệu năng cực phổ biến khi mới dùng `async/await` là xếp nhiều lệnh `await` độc lập nối đuôi nhau khiến tổng thời gian cộng dồn lãng phí:',
        ],
        code: {
          language: 'text',
          caption: 'So sánh 3 API độc lập (mỗi API mất 150 ms)',
          content: `✕ Gọi NỐI TIẾP (3 dòng await riêng):
  const sp   = await fetch('/san-pham');   [===== 150ms =====]
  const dg   = await fetch('/danh-gia');                      [===== 150ms =====]
  const km   = await fetch('/khuyen-mai');                                       [===== 150ms =====]
  → Tổng thời gian chờ: 450 ms!

✓ Gọi SONG SONG (Promise.all — bắn cả 3 cùng 1 lúc):
  const [sp, dg, km] = await Promise.all([
    fetch('/san-pham'),                    [===== 150ms =====]
    fetch('/danh-gia'),                    [===== 150ms =====]
    fetch('/khuyen-mai'),                  [===== 150ms =====]
  ]);
  → Tổng thời gian chờ: chỉ ~150 ms (Nhanh gấp 3 lần!)`,
        },
      },
      {
        heading: '4. Event Listener (`.on(...)`) — cách Server thức chờ kết nối',
        paragraphs: [
          'Mọi máy chủ mạng trong Node.js (`node:net` cho TCP, `node:dgram` cho UDP, `node:http` cho HTTP) đều hoạt động theo mô hình hướng sự kiện (**Event-driven**). Bạn chỉ cần viết 2 bước: (1) gắn hàm xử lý cho sự kiện, (2) mở cổng lắng nghe (`listen`):',
        ],
        code: {
          language: 'javascript',
          caption: 'Cấu trúc khung của mọi Server trong các bài Lab (Module 1 → 10)',
          content: `import http from 'node:http';

// Đăng ký hàm chạy mỗi khi có sự kiện "request" bay vào
const server = http.createServer((req, res) => {
  console.log('Có khách gọi:', req.method, req.url);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: true, time: Date.now() }));
});

// Mở cổng 3000 trên máy nội bộ 127.0.0.1
server.listen(3000, '127.0.0.1', () => {
  console.log('Server đang nghe tại http://127.0.0.1:3000');
});`,
        },
      },
      {
        heading: '5. Tại sao các bài lab dùng đuôi `.mjs` thay vì `.js`?',
        paragraphs: [
          'Trong lịch sử Node.js có 2 kiểu nạp thư viện: kiểu cũ **CommonJS** (`const http = require("http")`) và kiểu mới chuẩn quốc tế **ES Modules** (`import http from "node:http"`).',
        ],
        bullets: [
          'Khi đặt tên file là **`.mjs`** (Module JS), Node.js lập tức hiểu đây là ES Module — cho phép dùng `import ... from "node:..."` và cả **`await` trực tiếp ở ngoài cùng file** (top-level await) mà không cần tạo `package.json`!',
          'Tiền tố **`node:`** (ví dụ `node:http`, `node:crypto`) báo rõ đây là module tích hợp sẵn trong Node.js, không cần chạy `npm install`.',
        ],
      },
    ],
    edgeCases: [
      {
        title: '`fetch()` KHÔNG ném lỗi (reject) khi server trả mã 404 hoặc 500!',
        scenario: 'Bạn bọc `await fetch(url)` trong `try/catch` và tin rằng hễ server lỗi 500 thì chương trình sẽ tự nhảy vào `catch`.',
        impact: 'Code vẫn đi tiếp sang dòng `await res.json()` trong khi server trả về trang HTML báo lỗi `<html>500 Internal Server Error...` → chương trình sập với lỗi khó hiểu `Unexpected token "<" is not valid JSON`!',
        mitigation: 'Luôn luôn viết `if (!res.ok) throw new Error("HTTP " + res.status)` ngay sau `await fetch(...)` trước khi đọc body.',
      },
      {
        title: 'Gọi `fetch()` quên đặt Timeout khiến tiến trình treo mãi không giải phóng RAM',
        scenario: 'API của đối tác gặp sự cố treo kết nối TCP (không trả lời nhưng cũng không gửi gói ngắt FIN).',
        impact: 'Hàm `await fetch(...)` treo vô thời hạn, giữ chặt socket và bộ nhớ RAM. Khi có hàng trăm request như vậy, server Node.js sẽ cạn RAM (OOM) hoặc cạn số lượng File Descriptor và chết theo!',
        mitigation: 'Mọi lời gọi mạng ra ngoài bắt buộc truyền `signal: AbortSignal.timeout(5000)` để tự động cắt bỏ sau ngưỡng thời gian định trước.',
      },
      {
        title: 'Tác vụ nặng CPU (Blocking Event Loop) làm đơ cả 10.000 kết nối',
        scenario: 'Một lập trình viên viết vòng lặp tính toán/mã hóa nặng hoặc dùng `JSON.parse()` trên chuỗi JSON khổng lồ 200 MB ngay trên luồng chính Node.js.',
        impact: 'Vì Node.js chỉ có 1 luồng chạy JS, suốt thời gian tính toán đó (ví dụ 3 giây), toàn bộ các request mạng khác đều bị đứng hình không ai nhận được phản hồi!',
        mitigation: 'Tuyệt đối không dùng các hàm đồng bộ (`readFileSync`, `pbkdf2Sync`) trong đường dẫn xử lý request; đẩy tác vụ nặng CPU sang `Worker Threads` hoặc dịch vụ nền qua Message Queue.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách gọi `fetch()` lấy dữ liệu JSON',
        junior: 'Viết 1 dòng `const data = await (await fetch(url)).json()` — mặc định tin mạng luôn thông và API luôn trả 200 JSON đẹp.',
        senior: 'Luôn có đủ 3 lớp: `AbortSignal.timeout()`, kiểm tra `if (!res.ok)`, bọc `try/catch` và xử lý tình huống body rỗng hoặc sai định dạng.',
      },
      {
        topic: 'Khi cần gọi 3 API không phụ thuộc nhau',
        junior: 'Viết 3 dòng `await fetch(...)` xếp dọc nối tiếp nhau → tổng thời gian chờ tăng gấp 3 lần.',
        senior: 'Gom bằng `Promise.all([...])` (hoặc `Promise.allSettled` nếu 1 API phụ lỗi vẫn muốn hiện phần còn lại) để chạy song song.',
      },
      {
        topic: 'Xử lý tác vụ đọc file / mật mã trên Server',
        junior: 'Gọi `fs.readFileSync()` hoặc `crypto.scryptSync()` cho gọn code khỏi cần `await`.',
        senior: 'Luôn dùng bản bất đồng bộ (`fs.promises.readFile`, `crypto.scrypt`) để không bao giờ khóa Event Loop của máy chủ.',
      },
    ],
    myths: [
      {
        myth: 'JavaScript chỉ chạy được trong trình duyệt để làm hiệu ứng nút bấm.',
        truth: 'Từ năm 2009, Node.js đưa động cơ V8 của Chrome ra chạy độc lập trên máy chủ. Rất nhiều hệ thống quy mô hàng trăm triệu người dùng (Netflix, PayPal, LinkedIn, Shopee) dùng Node.js ở tầng API Gateway/BFF.',
      },
      {
        myth: 'Node.js đơn luồng nghĩa là tại 1 thời điểm chỉ phục vụ được đúng 1 người dùng.',
        truth: 'Chỉ phần chạy mã JavaScript là đơn luồng; còn toàn bộ thao tác chờ mạng/ổ đĩa được đẩy xuống hệ điều hành xử lý song song rồi báo lại qua Event Loop, nên 1 tiến trình Node.js xử lý mượt hàng chục nghìn kết nối đồng thời.',
      },
      {
        myth: 'Cứ thêm từ khóa `async` vào hàm là code tự động chạy nhanh hơn.',
        truth: '`async/await` giúp code không chặn luồng khác khi chờ I/O, nhưng nếu bạn gọi 5 request nối tiếp nhau bằng 5 `await` riêng thì tổng thời gian vẫn cộng dồn — muốn nhanh hơn phải kết hợp `Promise.all`.',
      },
    ],
    references: [
      { label: 'MDN — Làm việc với JSON', url: 'https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Objects/JSON' },
      { label: 'MDN — Sử dụng Fetch API & kiểm tra res.ok', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch' },
      { label: 'Node.js Official — The Node.js Event Loop', url: 'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick' },
    ],
  },
  realWorld: [
    {
      app: 'Ứng dụng đặt đồ ăn / Thương mại điện tử',
      tag: 'JSON & fetch()',
      title: 'Mỗi cú bấm nút "Đặt hàng" thực chất là một chuỗi JSON nhỏ bay qua mạng',
      story:
        'Khi bạn bấm đặt 2 ly trà sữa trên app GrabFood/ShopeeFood, ứng dụng gom mã món, topping, địa chỉ thành 1 chuỗi `JSON` vài trăm byte rồi gửi đi qua HTTP POST. Máy chủ Backend `JSON.parse()` chuỗi đó, kiểm tra tồn kho, lưu Database rồi trả ngược lại mã đơn hàng cũng bằng chuỗi `JSON`.',
      takeaway: 'Hiểu `JSON` và `async/await` là chìa khóa đọc hiểu hơn 90% cuộc giao tiếp giữa Frontend, Mobile và Backend.',
    },
    {
      app: 'Trang chi tiết sản phẩm Shopee',
      tag: 'Promise.all song song',
      title: 'Tải cùng lúc thông tin sản phẩm, đánh giá và mã giảm giá trong đúng 1 nhịp chờ',
      story:
        'Màn hình chi tiết một chiếc điện thoại cần lấy dữ liệu từ 3 dịch vụ riêng: Thông tin sản phẩm (120 ms), Đánh giá người mua (160 ms), và Voucher shop (140 ms). Nếu gọi nối tiếp 3 `await` sẽ mất 420 ms; gom vào `Promise.allSettled` chạy song song giúp toàn bộ dữ liệu về trong 160 ms — và nếu dịch vụ Voucher bị lỗi thì khách vẫn xem được sản phẩm bình thường!',
      takeaway: 'Kỹ sư giỏi không chỉ biết dùng `await`, mà biết dùng `Promise.all` / `Promise.allSettled` để tối ưu độ trễ và chịu lỗi.',
    },
  ],
  lab: {
    summary: 'Tự tay chạy bài lab Node.js đầu tiên trong `labs/m0-03-js-basics`, gọi một API thật, đọc JSON và tự sửa code trong thư mục `start/`.',
    tools: ['PowerShell', 'Node.js', 'VS Code'],
    folderPath: 'labs/m0-03-js-basics',
    steps: [
      {
        title: 'Bước 1: Di chuyển vào thư mục đáp án Lab 0.3',
        instruction: 'Mở PowerShell (hoặc bấm đúp file `mo-terminal-lab.bat` trong thư mục khóa học) rồi di chuyển vào thư mục `solution` của Lab 0.3.',
        command: 'cd C:\\Projects\\web-communication-course\\labs\\m0-03-js-basics\\solution',
        expectedOutput: 'Đã chuyển thư mục làm việc sang labs\\m0-03-js-basics\\solution',
      },
      {
        title: 'Bước 2: Chạy file `fetch-demo.mjs` gọi API thật lấy dữ liệu JSON',
        instruction: 'Dùng lệnh `node` chạy file `fetch-demo.mjs`. Quan sát mã trạng thái HTTP `200`, đối tượng JS sau khi `res.json()`, và chuỗi văn bản sau khi `JSON.stringify()`.',
        command: 'node fetch-demo.mjs',
        expectedOutput: 'Trạng thái HTTP: 200\nDữ liệu nhận được: { userId: 1, id: 1, title: "...", completed: false }\nChuỗi JSON: {"userId":1,"id":1,...}',
      },
      {
        title: 'Bước 3: Chạy bộ kiểm thử tự động `verify.mjs` của Lab 0.3',
        instruction: 'Mọi bài lab trong khóa đều có sẵn `solution/verify.mjs` chạy kiểm chứng tự động (không cần Internet). Chạy thử để thấy quy trình kiểm tra bài làm.',
        command: 'node verify.mjs',
        expectedOutput: 'PASS: Lab m0-03-js-basics verified!',
      },
      {
        title: 'Bước 4: Tự tay sửa code trong `start/fetch-demo.mjs` và thử bẫy quên `await`',
        instruction: 'Mở `labs/m0-03-js-basics/start/fetch-demo.mjs` bằng VS Code: (1) đổi `/todos/1` thành `/todos/5` rồi chạy lại; (2) thử xóa tạm chữ `await` trước `fetch(url)` để tận mắt thấy `res.status` in ra `undefined`, sau đó hoàn tác lại và thêm kiểm tra `if (!res.ok)`.',
        tip: 'Chủ động làm hỏng 1 dòng rồi quan sát lỗi là cách nhớ nhanh nhất khi học lập trình mạng!',
      },
    ],
    reflectionQuestions: [
      'Khi bạn cố tình xóa chữ `await` trước `fetch(...)`, vì sao `res.status` lại in ra `undefined` thay vì số `200`?',
      'Tại sao không thể truyền trực tiếp một Object nằm trong RAM máy tính sang máy khác qua dây mạng mà phải gọi `JSON.stringify()`?',
      'Điều gì xảy ra nếu URL bạn gọi trả về mã `404 Not Found` (một trang HTML báo lỗi) nhưng code của bạn lại quên kiểm tra `if (!res.ok)` trước khi gọi `res.json()`?',
    ],
  },
  quiz: [
    {
      id: 'm0-03-q1',
      kind: 'single',
      prompt: 'Hàm nào chuyển một JavaScript Object trong RAM thành chuỗi văn bản `JSON` để gửi qua mạng?',
      options: ['JSON.parse()', 'JSON.stringify()', 'JSON.serialize()', 'Object.toJSONString()'],
      correctIndex: 1,
      explanation: '`JSON.stringify()` đóng gói Object thành chuỗi JSON; còn `JSON.parse()` chuyển chuỗi JSON ngược về Object.',
    },
    {
      id: 'm0-03-q2',
      kind: 'single',
      prompt: 'Từ khóa `await` bên trong hàm `async` hoạt động như thế nào?',
      options: [
        'Khóa luồng chính CPU chờ kết quả mạng trả về xong rồi mới nhận request tiếp theo',
        'Tự động tạo thêm một luồng hệ điều hành (OS Thread) riêng để chạy tác vụ nền',
        'Tạm dừng riêng hàm hiện tại chờ Promise, Event Loop vẫn chạy việc khác',
        'Chuyển lời gọi mạng sang chế độ đồng bộ và tự thử lại khi gặp lỗi timeout',
      ],
      correctIndex: 2,
      explanation: '`await` chỉ tạm dừng ngữ cảnh hàm `async` hiện tại; Event Loop không bị chặn và tiếp tục phục vụ mọi kết nối khác.',
    },
    {
      id: 'm0-03-q3',
      kind: 'incident',
      context: 'Bạn viết:\nconst res = fetch("https://api.shop.vn/products");\nconsole.log(res.status);\nMàn hình in ra `undefined`.',
      prompt: 'Nguyên nhân chính xác là gì?',
      options: [
        'Thiếu `await` nên `res` là đối tượng `Promise`, chưa phải `Response`',
        'Phải gọi `res.json()` trước rồi mới đọc được thuộc tính `res.status` từ phản hồi',
        'Server trả về mã `204 No Content` nên thuộc tính `.status` không được khởi tạo',
        'Hàm `fetch()` trong Node.js chỉ trả mã trạng thái qua thuộc tính `res.statusCode`',
      ],
      correctIndex: 0,
      explanation: '`fetch()` luôn trả về một `Promise`. Phải `await fetch(...)` thì mới nhận được đối tượng `Response` chứa `.status`.',
    },
    {
      id: 'm0-03-q4',
      kind: 'incident',
      context: 'API `GET /users/999` trả về mã `404 Not Found` kèm trang HTML `"<h1>Not Found</h1>"`. Code bạn viết `try { const r = await fetch(url); const data = await r.json(); } catch (e) { console.log(e.message); }`.',
      prompt: 'Lỗi nào sẽ bị in ra trong khối `catch`?',
      options: [
        'Lỗi `"HTTP 404 Not Found"` vì `fetch()` tự động reject khi gặp mã 4xx hoặc 5xx',
        'Không nhảy vào `catch`; `r.json()` tự bỏ qua thẻ HTML và trả về giá trị `null`',
        'Lỗi `TypeError: Failed to fetch` do máy chủ không trả header `application/json`',
        'Lỗi parse JSON (`Unexpected token "<"`) do `r.json()` đọc trang HTML',
      ],
      correctIndex: 3,
      explanation: '`fetch()` không reject khi gặp mã 4xx/5xx! Vì vậy phải luôn kiểm tra `if (!r.ok)` trước khi gọi `r.json()`.',
    },
    {
      id: 'm0-03-q5',
      kind: 'single',
      prompt: 'Chuỗi nào sau đây là `JSON` hợp lệ 100% theo chuẩn RFC 8259?',
      options: [
        '{ id: 1, name: "An" }',
        '{ "id": 1, "name": \'An\' }',
        '{ "id": 1, "name": "An" }',
        '{ "id": 1, "name": "An", }',
      ],
      correctIndex: 2,
      explanation: 'JSON chuẩn bắt buộc dấu ngoặc kép `"..."` cho cả key lẫn chuỗi string, và không cho phép dấu phẩy thừa ở cuối.',
    },
    {
      id: 'm0-03-q6',
      kind: 'single',
      prompt: 'Một màn hình cần gọi 3 API hoàn toàn độc lập nhau, mỗi API mất 200 ms. Cách nào giúp tổng thời gian chờ ngắn nhất (~200 ms thay vì 600 ms)?',
      options: [
        'Viết 3 dòng `await fetch(...)` liên tiếp trong cùng một hàm `async`',
        'Gom vào `await Promise.all([fetch(a), fetch(b), fetch(c)])`',
        'Bọc cả 3 lệnh `await fetch(...)` bên trong một khối `try/catch` duy nhất',
        'Thêm `async` vào 3 hàm con rồi gọi lần lượt từng hàm bằng `await` riêng',
      ],
      correctIndex: 1,
      explanation: '`Promise.all` khởi chạy cả 3 request cùng thời điểm nên tổng thời gian chỉ xấp xỉ bằng request chậm nhất (~200 ms).',
    },
  ],
  interview: [
    {
      question: 'Vì sao Node.js chạy JavaScript trên 1 luồng (single-threaded) nhưng vẫn xử lý được hàng chục nghìn kết nối mạng cùng lúc?',
      answer:
        'Nhờ mô hình **Non-blocking I/O** kết hợp **Event Loop**: khi gặp tác vụ mạng hoặc ổ đĩa chậm, Node.js giao việc chờ cho tầng hệ điều hành (libuv/epoll/IOCP) rồi rảnh tay chuyển sang phục vụ kết nối tiếp theo. Khi I/O xong, sự kiện báo về Event Loop để chạy tiếp phần xử lý nhanh bằng JS.',
    },
    {
      question: 'Sự khác nhau giữa `Promise.all` và `Promise.allSettled` khi gọi nhiều API song song?',
      answer:
        '`Promise.all` sẽ **thất bại (reject) ngay lập tức** nếu chỉ 1 trong 3 API gặp lỗi — phù hợp khi thiếu bất kỳ dữ liệu nào cũng không thể tiếp tục. Ngược lại, `Promise.allSettled` luôn chờ tất cả chạy xong và trả trạng thái `fulfilled`/`rejected` từng cái — lý tưởng cho trang chủ (dù API Gợi ý lỗi thì vẫn hiện Sản phẩm bình thường).',
    },
    {
      question: 'Tại sao gọi `fetch()` trong hệ thống production bắt buộc phải gắn thêm `AbortSignal.timeout()`?',
      answer:
        'Mặc định một kết nối TCP bị treo (half-open) có thể giữ nguyên không đóng hàng phút liền. Không có timeout sẽ khiến các request treo tích tụ dần, chiếm sạch RAM và giới hạn socket/file descriptor của máy chủ Node.js gây sập dây chuyền.',
    },
  ],
  deliverable: {
    title: 'Viết hàm `fetchJsonSafe(url, timeoutMs)` và kịch bản gọi song song đạt chuẩn Production',
    brief: `Viết đoạn mã JavaScript ngắn (khoảng 15–20 dòng) hoàn thiện 2 yêu cầu:
1) Hàm \`fetchJsonSafe(url, timeoutMs = 5000)\` có đủ 3 lớp bảo vệ: Timeout bằng \`AbortSignal.timeout(timeoutMs)\`, kiểm tra \`res.ok\` (ném lỗi rõ mã HTTP), và trả về \`await res.json()\`.
2) Ví dụ gọi song song 2 endpoint \`/profile\` và \`/notifications\` sao cho nếu \`/notifications\` lỗi thì vẫn hiển thị được \`/profile\` mà không làm sập cả trang.`,
    rubric: [
      '35% Đặt đúng `signal: AbortSignal.timeout(timeoutMs)` trong `fetch()`',
      '35% Kiểm tra `if (!res.ok)` trước khi gọi `res.json()` và báo rõ mã `res.status`',
      '30% Dùng `Promise.allSettled` (thay vì `Promise.all`) để cô lập lỗi ở API phụ `/notifications`',
    ],
    sampleSolution: `\`\`\`javascript
async function fetchJsonSafe(url, timeoutMs = 5000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) {
    throw new Error(\`API trả lỗi HTTP \${res.status} tại \${url}\`);
  }
  return await res.json();
}

// Gọi song song nhưng chịu lỗi độc lập (notifications chết vẫn hiện profile!)
const [profileRes, notiRes] = await Promise.allSettled([
  fetchJsonSafe('https://api.shop.vn/profile', 3000),
  fetchJsonSafe('https://api.shop.vn/notifications', 2000),
]);

const profile = profileRes.status === 'fulfilled' ? profileRes.value : null;
const notifications = notiRes.status === 'fulfilled' ? notiRes.value : [];
\`\`\``,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu một lập trình viên viết vòng lặp tính toán nặng chiếm CPU mất 5 giây ngay bên trong handler HTTP của Node.js, điều gì xảy ra với 1.000 người dùng khác đang gọi vào server đó?',
      expectedPoints: 'Toàn bộ 1.000 người dùng bị ĐỨNG HÌNH hoàn toàn suốt 5 giây! Event Loop chỉ không chặn khi chờ I/O; tác vụ nặng CPU khóa chặt luồng chính (blocking the event loop) — phải tách sang `Worker Threads` hoặc đẩy qua Message Queue cho worker riêng xử lý.',
    },
    {
      role: 'Security Lead',
      question: 'Khi nhận chuỗi JSON từ người dùng gửi lên rồi gọi `JSON.parse(body)`, có rủi ro bảo mật/ổn định nào nếu không giới hạn dung lượng body trước không?',
      expectedPoints: 'Kẻ tấn công có thể gửi một payload JSON nặng 500 MB hoặc lồng ngoặc sâu hàng chục nghìn tầng khiến `JSON.parse()` khóa cứng CPU và làm tràn RAM (Denial of Service — DoS). Luôn giới hạn kích thước body tối đa (ví dụ 100 KB–1 MB) và kiểm tra cấu trúc (schema validation như Zod) trước khi dùng dữ liệu.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Backend gọi sang API cổng thanh toán mà quên đặt timeout. Cổng thanh toán bị nghẽn mạng treo cứng 10 phút — chuyện gì xảy ra với server Node.js của ta?',
      expectedPoints: 'Mỗi request đang treo giữ chặt 1 socket, bộ đệm mạng và biến closure trong RAM. Với lưu lượng bình thường, chỉ sau vài phút hàng nghìn request tồn đọng sẽ làm đầy RAM (OOM crash) hoặc chạm trần File Descriptor, kéo sập cả dịch vụ chính theo hiệu ứng domino!',
    },
  ],
};
