import type { Lesson } from '../../types';

export const m0_03_js_node: Lesson = {
  slug: 'm0-03-js-node',
  module: 0,
  order: 3,
  code: '0.3',
  title: 'JavaScript & Node.js tối thiểu để làm lab',
  subtitle: 'Chỉ học đúng phần cốt lõi (object, JSON, async/await, event) đủ để đọc và sửa mọi bài lab mạng.',
  minutes: 14,
  level: 'beginner',
  outcomes: [
    'Đọc hiểu biến, hàm, object, array và định dạng JSON',
    'Hiểu vì sao gọi mạng cần async/await thay vì chạy đồng bộ',
    'Biết tạo dự án nhỏ bằng npm và chạy file .js bằng node',
    'Tự gọi một API công khai bằng hàm fetch có sẵn trong Node.js',
  ],
  nodes: [
    { id: 'script', kind: 'terminal', label: 'file.mjs', sublabel: 'Code Node.js của bạn', x: 180, y: 230 },
    { id: 'loop', kind: 'router', label: 'Event Loop', sublabel: 'Không chặn luồng chính', x: 500, y: 230 },
    { id: 'api', kind: 'server', label: 'API công khai', sublabel: 'Trả về JSON', x: 820, y: 230 },
  ],
  edges: [
    { from: 'script', to: 'loop', label: 'await fetch()' },
    { from: 'loop', to: 'api', label: 'HTTP GET' },
  ],
  steps: [
    {
      title: 'Không cần thành lập trình viên chuyên nghiệp mới làm được lab',
      shortTitle: 'Mục tiêu',
      phase: 'setup',
      body: 'Để tự tay dựng một `Server` TCP, HTTP hay WebSocket trong các module sau, bạn chỉ cần nắm đúng 4 thứ trong JavaScript: **Object/JSON**, **Hàm**, **async/await** và **Event**.',
      visibleNodes: ['script'],
      highlight: ['script'],
      packets: [],
      metrics: { 'Ngôn ngữ': 'JavaScript', 'Môi trường': 'Node.js' },
    },
    {
      title: 'JSON: ngôn ngữ dữ liệu chung của web',
      shortTitle: 'JSON',
      phase: 'setup',
      body: 'Khi hai máy tính giao tiếp, chúng không truyền "object trong RAM" trực tiếp được — phải chuyển thành chuỗi văn bản `JSON` (dùng `JSON.stringify`) rồi bên kia đọc lại (`JSON.parse`).',
      visibleNodes: ['script', 'api'],
      packets: [
        { from: 'script', to: 'api', type: 'request', label: '{"user":"an"}' },
        { from: 'api', to: 'script', type: 'response', label: '{"ok":true}' },
      ],
      metrics: { 'Chuyển thành chuỗi': 'JSON.stringify', 'Đọc lại': 'JSON.parse' },
    },
    {
      title: 'Vấn đề: gọi mạng chậm gấp triệu lần đọc RAM',
      shortTitle: 'Vấn đề chờ',
      phase: 'problem',
      body: 'Đọc biến trong RAM tốn nano-giây, nhưng gửi request qua mạng tốn 50–300 ms. Nếu chương trình đứng im chờ mạng trả lời, server sẽ không phục vụ được ai khác.',
      visibleNodes: ['script', 'loop', 'api'],
      highlight: ['loop'],
      packets: [{ from: 'script', to: 'api', type: 'request', label: 'Đợi 150 ms...' }],
      metrics: { 'Đọc RAM': '0.0001 ms', 'Gọi mạng': '~150 ms' },
    },
    {
      title: 'Giải pháp: async/await và Event Loop',
      shortTitle: 'async/await',
      phase: 'solution',
      body: 'Từ khóa `await` báo cho Node.js: "Trong lúc chờ mạng trả lời, cứ rảnh tay đi xử lý việc khác đi; khi nào có response thì quay lại chạy tiếp dòng sau."',
      visibleNodes: ['script', 'loop', 'api'],
      highlight: ['loop'],
      packets: [
        { from: 'script', to: 'loop', type: 'event', label: 'Đăng ký chờ' },
        { from: 'loop', to: 'api', type: 'request', label: 'GET /todos/1' },
        { from: 'api', to: 'loop', type: 'response', label: '200 OK JSON' },
        { from: 'loop', to: 'script', type: 'response', label: 'Chạy dòng tiếp!' },
      ],
      metrics: { 'Mô hình': 'Bất đồng bộ', 'Ưu điểm': '1 server phục vụ nghìn kết nối' },
      callouts: [
        {
          kind: 'key',
          text: 'Hầu hết các bài lab mạng trong Node.js đều dựa trên Event (`server.on("connection", ...)`) hoặc `async/await`.',
        },
      ],
    },
    {
      title: 'Chạy thử lệnh đầu tiên bằng Node.js',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Node.js bản mới (v18+) đã tích hợp sẵn hàm `fetch`, không cần cài thêm thư viện nào để gọi thử một API thật. Hãy qua tab Thực hành để chạy ngay file lab đầu tiên!',
      visibleNodes: ['script', 'loop', 'api'],
      packets: [
        { from: 'script', to: 'api', type: 'request', label: 'fetch(url)' },
        { from: 'api', to: 'script', type: 'response', label: 'JSON data' },
      ],
      metrics: { 'Thư viện cần cài': '0', 'Sẵn sàng': '✓' },
    },
  ],
  theory: {
    intro:
      'Bạn KHÔNG cần học lập trình cả năm mới hiểu được phần này. Trong cả khóa học về giao tiếp web, JavaScript và Node.js chỉ đóng vai trò công cụ nhỏ giúp bạn tự tay giả lập máy chủ và gửi yêu cầu thử nghiệm.',
    beginnerAnalogy: {
      headline: 'Hiểu `JSON` và `async/await` qua câu chuyện quán phở đông khách',
      story:
        'Hãy tưởng tượng quán phở có **1 anh phục vụ duy nhất** (đó chính là Node.js):\n- Khi khách bàn 1 gọi món, anh ấy ghi ra một **tờ phiếu chuẩn** có tên món và số lượng (`{"mon": "Pho bo", "soLuong": 2}`) — tờ phiếu gọn gàng dễ đọc cho cả khách lẫn bếp đó chính là `JSON`.\n- Nếu anh phục vụ đưa phiếu vào bếp rồi **đứng khoanh tay chờ 5 phút** tới khi nấu xong mới ra nhận bàn 2, cả quán sẽ ùn tắc (đó là chạy **đồng bộ**).\n- Thay vào đó, anh ấy đưa phiếu xong dặn bếp *"Khi nào xong thì gõ chuông nhé"* (`await`), rồi chạy ngay ra nhận tiếp bàn 2, bàn 3, bàn 4! Bếp gõ chuông (Event) thì anh quay lại bưng phở ra. Đó chính là bí quyết giúp 1 máy chủ Node.js phục vụ hàng chục nghìn người cùng lúc!',
      mapping: [
        {
          realLife: 'Tờ phiếu gọi món ghi rõ tên món & số lượng',
          techConcept: '`JSON`',
          meaning: 'Định dạng chữ gọn nhẹ giúp điện thoại và máy chủ gửi dữ liệu qua lại mà cả hai đều đọc hiểu ngay.',
        },
        {
          realLife: 'Đứng chết dí chờ bếp nấu xong mới làm việc khác',
          techConcept: 'Đồng bộ (Blocking)',
          meaning: 'Gây treo chương trình khi phải chờ mạng Internet trả lời.',
        },
        {
          realLife: 'Đưa phiếu vào bếp rồi tranh thủ phục vụ bàn khác',
          techConcept: '`async / await` + Event Loop',
          meaning: 'Trong lúc chờ mạng (50–200 ms), máy chủ rảnh tay xử lý hàng trăm yêu cầu của người khác.',
        },
        {
          realLife: 'Tiếng chuông bếp reo báo có món mới',
          techConcept: 'Event Listener (`.on(...)`)',
          meaning: 'Cách máy chủ lắng nghe: hễ có khách mới kết nối là tự động chạy hàm xử lý.',
        },
      ],
    },
    sections: [
      {
        heading: '4 khái niệm JS đủ dùng cho cả khóa',
        paragraphs: ['Chỉ cần đọc hiểu đoạn code mẫu dưới đây là bạn đủ sức theo sát mọi bài lab:'],
        code: {
          language: 'javascript',
          caption: 'Mẫu đọc JSON và gọi API bằng async/await trong Node.js',
          content: `// 1. Object và JSON
const donHang = { id: 101, sanPham: 'Áo thun', gia: 199000 };
const text = JSON.stringify(donHang); // Chuyển thành chuỗi để gửi qua mạng
const obj = JSON.parse(text);         // Chuyển ngược về object

// 2. Hàm bất đồng bộ (async/await) để gọi mạng
async function layThongTin() {
  const res = await fetch('https://jsonplaceholder.typicode.com/todos/1');
  const data = await res.json();
  console.log('Tiêu đề:', data.title);
}

layThongTin();`,
        },
      },
      {
        heading: 'Event Listener — cách server lắng nghe kết nối',
        paragraphs: [
          'Khi làm server (như bài 1.3), bạn không biết lúc nào khách hàng mới gọi tới. Thay vì hỏi liên tục, ta đăng ký một hàm lắng nghe sự kiện (`on`): hễ có sự kiện `connection` hay `data`, Node sẽ tự động gọi hàm đó.',
        ],
      },
    ],
    edgeCases: [
      {
        title: '`fetch()` KHÔNG ném lỗi (reject) khi server trả mã 404 hoặc 500!',
        scenario: 'Bạn bọc `await fetch(url)` trong `try/catch` và tin rằng hễ API lỗi 500 thì sẽ nhảy vào `catch`.',
        impact: 'Code chạy thẳng sang `res.json()` trên một trang HTML báo lỗi 500 → văng lỗi khó hiểu `Unexpected token < in JSON`!',
        mitigation: 'Luôn kiểm tra `if (!res.ok) throw new Error("HTTP " + res.status)` trước khi đọc JSON.',
      },
      {
        title: 'Gọi `fetch` không có Timeout khiến tiến trình treo vĩnh viễn',
        scenario: 'Server đích bị treo mạng không trả lời cũng không ngắt kết nối.',
        impact: 'Hàm `await fetch(...)` chờ mãi làm rò rỉ bộ nhớ và cạn kết nối.',
        mitigation: 'Luôn truyền `signal: AbortSignal.timeout(5000)` để tự động hủy nếu quá 5 giây.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Xử lý lỗi gọi API',
        junior: 'Chỉ `const data = await (await fetch(url)).json()` — giả định mạng và API lúc nào cũng trả 200 OK JSON đẹp.',
        senior: 'Luôn bọc `try/catch`, đặt `AbortSignal.timeout()`, kiểm tra `res.ok`, và xác thực định dạng dữ liệu nhận về.',
      },
      {
        topic: 'Chạy nhiều request độc lập',
        junior: 'Viết 3 dòng `await fetch(...)` nối tiếp nhau → tốn tổng `100 + 100 + 100 = 300 ms`.',
        senior: 'Dùng `await Promise.all([fetch(a), fetch(b), fetch(c)])` chạy song song → tổng chỉ còn `~100 ms`!',
      },
    ],
    myths: [
      {
        myth: 'JavaScript chỉ chạy được trong trình duyệt web.',
        truth:
          'Từ năm 2009, Node.js đưa động cơ V8 của Chrome ra chạy độc lập trên máy chủ. Rất nhiều hệ thống backend lớn (PayPal, Netflix, Shopee) dùng Node.js.',
      },
    ],
    references: [
      { label: 'MDN JavaScript Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' },
      { label: 'Node.js Documentation', url: 'https://nodejs.org/docs/latest/api/' },
    ],
  },
  realWorld: [
    {
      app: 'API Backend hiện đại',
      tag: 'JSON & async',
      title: 'Mỗi cú bấm nút trên app đều là một chuỗi JSON bay qua mạng',
      story:
        'Khi bạn đặt ly trà sữa trên app giao đồ ăn, điện thoại đóng gói món, số lượng, địa chỉ thành chuỗi `JSON` rồi gửi bằng `fetch`. Backend nhận chuỗi đó, `JSON.parse()` ra object, lưu vào database rồi trả lại mã đơn hàng dưới dạng JSON.',
      takeaway: 'Hiểu JSON và async/await là chìa khóa đọc hiểu 90% giao tiếp web hiện đại.',
    },
    {
      app: 'Trang chi tiết sản phẩm Shopee',
      tag: 'Promise.all song song',
      title: 'Tải cùng lúc thông tin sản phẩm, đánh giá và mã giảm giá trong 1 nhịp',
      story:
        'Một màn hình sản phẩm cần gọi 3 API độc lập. Nếu gọi tuần tự từng cái bằng `await` riêng lẻ thì tổng thời gian cộng dồn (450 ms); dùng `Promise.all` gọi song song cả 3 cùng lúc giúp trang hiện ra nhanh gấp 3 lần.',
      takeaway: 'Không chỉ biết `await`, mà cần biết khi nào nên chạy song song bằng `Promise.all`.',
    },
  ],
  lab: {
    summary: 'Chạy file Node.js đầu tiên gọi một API thật trên Internet và in kết quả ra PowerShell.',
    tools: ['PowerShell', 'Node.js'],
    folderPath: 'labs/m0-03-js-basics',
    steps: [
      {
        title: 'Đi tới thư mục lab 0.3',
        instruction: 'Mở PowerShell và di chuyển vào thư mục `labs/m0-03-js-basics/solution`.',
        command: 'cd C:\\Projects\\web-communication-course\\labs\\m0-03-js-basics\\solution',
      },
      {
        title: 'Chạy script gọi API',
        instruction: 'Chạy file `fetch-demo.mjs` bằng Node.js.',
        command: 'node fetch-demo.mjs',
        expectedOutput: 'Trạng thái HTTP: 200\nDữ liệu nhận được: { userId: 1, id: 1, title: "...", completed: false }',
      },
      {
        title: 'Tự sửa code trong thư mục start/',
        instruction: 'Mở file `labs/m0-03-js-basics/start/fetch-demo.mjs`, đổi số `/1` thành `/5` và tự viết thêm phần in `JSON.stringify` ra màn hình.',
      },
    ],
    reflectionQuestions: [
      'Nếu bỏ từ khóa `await` trước `fetch(...)`, điều gì sẽ được in ra màn hình?',
      'Vì sao không thể gửi trực tiếp một object JavaScript qua dây mạng mà phải chuyển sang chuỗi JSON?',
    ],
  },
  quiz: [
    {
      id: 'm0-03-q1',
      kind: 'single',
      prompt: 'Hàm nào chuyển một object JavaScript thành chuỗi `JSON` để gửi qua mạng?',
      options: ['JSON.parse()', 'JSON.stringify()', 'JSON.send()', 'Object.toString()'],
      correctIndex: 1,
      explanation: '`JSON.stringify()` biến object thành chuỗi văn bản JSON; còn `JSON.parse()` làm chiều ngược lại.',
    },
    {
      id: 'm0-03-q2',
      kind: 'single',
      prompt: 'Từ khóa `await` trong JavaScript dùng để làm gì?',
      options: [
        'Tạm dừng toàn bộ máy tính trong 1 giây',
        'Đợi một tác vụ bất đồng bộ (như gọi mạng) hoàn tất mà không chặn Event Loop',
        'Tạo vòng lặp vô hạn',
        'Xóa bộ nhớ RAM',
      ],
      correctIndex: 1,
      explanation: '`await` tạm dừng riêng hàm `async` hiện tại cho tới khi Promise xong, trong khi Event Loop vẫn tự do xử lý việc khác.',
    },
    {
      id: 'm0-03-q3',
      kind: 'incident',
      context: 'Bạn viết code:\nconst res = fetch("https://example.com");\nconsole.log(res.status);\nKết quả in ra `undefined`.',
      prompt: 'Nguyên nhân là gì?',
      options: [
        'Trang example.com bị sập',
        'Thiếu từ khóa `await` trước `fetch(...)` nên `res` chỉ là một Promise chưa xong',
        'Node.js không hỗ trợ console.log',
        'URL phải dùng http thay vì https',
      ],
      correctIndex: 1,
      explanation: '`fetch()` trả về một `Promise`. Phải `await fetch(...)` mới nhận được đối tượng `Response` có thuộc tính `.status`.',
    },
    {
      id: 'm0-03-q4',
      kind: 'single',
      prompt: 'Để chạy một file JavaScript tên `server.mjs` trên máy tính, bạn gõ lệnh gì?',
      options: ['chrome server.mjs', 'node server.mjs', 'npm server.mjs', 'curl server.mjs'],
      correctIndex: 1,
      explanation: 'Lệnh `node <tên-file>` dùng để thực thi file JavaScript bằng Node.js.',
    },
    {
      id: 'm0-03-q5',
      kind: 'single',
      prompt: 'Dữ liệu JSON hợp lệ phải tuân theo quy tắc nào sau đây?',
      options: [
        'Tên khóa (key) phải đặt trong dấu ngoặc kép "..."',
        'Có thể viết chú thích // thoải mái bên trong',
        'Chỉ được chứa số, không được chứa chữ',
        'Phải kết thúc bằng dấu chấm phẩy ;',
      ],
      correctIndex: 0,
      explanation: 'Chuẩn JSON (RFC 8259) bắt buộc mọi key đều dùng dấu ngoặc kép và không cho phép comment.',
    },
  ],
  interview: [
    {
      question: 'Vì sao Node.js đơn luồng (single-threaded) nhưng vẫn xử lý được hàng chục nghìn kết nối mạng đồng thời?',
      answer:
        'Nhờ mô hình I/O bất đồng bộ (non-blocking) kết hợp Event Loop: khi chờ mạng hoặc ổ đĩa, Node không giữ chết CPU mà chuyển sang phục vụ kết nối khác, đến khi I/O xong thì nhận thông báo qua sự kiện.',
    },
  ],
  deliverable: {
    title: 'Viết hàm `fetchJsonSafe(url, timeoutMs)` đạt chuẩn production',
    brief: 'Viết một hàm JavaScript nhỏ dùng `fetch` có đủ 3 lớp bảo vệ: 1) Timeout bằng `AbortSignal.timeout(timeoutMs)`, 2) Kiểm tra `res.ok` (ném lỗi kèm HTTP status nếu 4xx/5xx), 3) Bắt lỗi mạng/parse JSON rõ ràng.',
    rubric: [
      '35% Có kiểm tra `res.ok` trước khi gọi `res.json()`',
      '35% Có cài timeout chống treo kết nối',
      '30% Xử lý lỗi `try/catch` sạch sẽ, thông báo rõ nguyên nhân',
    ],
    sampleSolution: `\`\`\`javascript
async function fetchJsonSafe(url, timeoutMs = 5000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) {
    throw new Error(\`API trả lỗi HTTP \${res.status}\`);
  }
  return await res.json();
}
\`\`\``,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu trong Node.js có một vòng lặp `while` tính toán nặng chiếm CPU mất 5 giây, điều gì xảy ra với 1.000 request mạng khác đang gọi tới?',
      expectedPoints: 'Toàn bộ 1.000 request đều bị ĐỨNG HÌNH suốt 5 giây! Event Loop chỉ rảnh khi chờ I/O; tác vụ nặng CPU sẽ khóa chặt luồng chính (blocking the event loop) và phải tách sang Worker Threads hoặc service riêng.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Backend gọi tới API đối tác mà quên đặt timeout. Đối tác bị treo mạng không phản hồi trong 10 phút — chuyện gì xảy ra với server Node.js của ta?',
      expectedPoints: 'Mỗi request treo giữ chặt 1 socket, bộ nhớ RAM cho closure/buffer và slot kết nối. Chỉ vài phút lượng request tích tụ sẽ làm cạn RAM (OOM) hoặc cạn File Descriptor kéo sập toàn bộ server của ta theo hiệu ứng domino!',
    },
  ],
};
