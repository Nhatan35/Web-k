import type { Lesson } from '../../types';

export const m3_02_fetch_ajax: Lesson = {
  slug: 'm3-02-fetch-ajax',
  module: 3,
  order: 2,
  code: '3.2',
  title: 'Fetch API & AJAX',
  subtitle: 'Gọi API mượt mà không cần tải lại trang: Promise/async-await, bẫy res.ok, hủy request bằng AbortController và debounce tìm kiếm.',
  minutes: 15,
  level: 'beginner',
  outcomes: [
    'Hiểu cơ chế AJAX giúp cập nhật một phần trang web mà không làm chớp trắng cả trình duyệt',
    'Viết hàm gọi API an toàn bằng `fetch` + `async/await` và xử lý đúng bẫy HTTP 404/500 không tự throw lỗi',
    'Dùng `AbortController` để hủy request cũ chống Race Condition và đặt timeout',
    'Áp dụng `debounce` cho ô tìm kiếm để giảm 80–90% số request thừa gửi lên server',
  ],
  nodes: [
    { id: 'ui', kind: 'browser', label: 'Giao diện (UI)', sublabel: 'Ô tìm kiếm / Nút bấm', x: 140, y: 230 },
    { id: 'js', kind: 'terminal', label: 'Fetch + Debounce', sublabel: 'AbortController', x: 480, y: 230 },
    { id: 'api', kind: 'server', label: 'Backend API', sublabel: 'GET /api/search?q=...', x: 830, y: 150 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'Tra cứu sản phẩm', x: 830, y: 340 },
  ],
  edges: [
    { from: 'ui', to: 'js', label: 'Sự kiện gõ / click' },
    { from: 'js', to: 'api', label: 'HTTP Fetch (JSON)' },
    { from: 'api', to: 'db', label: 'Query' },
  ],
  steps: [
    {
      title: 'Vấn đề: Web cổ điển — bấm "Thích" 1 cái là tải lại cả trang!',
      shortTitle: 'Tải lại trang',
      phase: 'problem',
      body: 'Trước khi có AJAX, mỗi lần người dùng bấm nút lọc giá hay thả tim, trình duyệt phải gửi form, xóa sạch màn hình và tải lại toàn bộ HTML, CSS, ảnh từ đầu — vừa tốn băng thông vừa mất vị trí cuộn trang.',
      visibleNodes: ['ui', 'api'],
      highlight: ['ui'],
      packets: [
        { from: 'ui', to: 'api', type: 'request', label: 'POST /like (Tải lại cả trang)' },
        { from: 'api', to: 'ui', type: 'response', label: 'Trả lại nguyên trang HTML 200 KB!' },
      ],
      metrics: { 'Trải nghiệm': 'Chớp trắng màn hình', 'Dung lượng': '~200 KB / cú bấm' },
    },
    {
      title: 'Giải pháp AJAX & `fetch()`: Chỉ lấy đúng mảnh JSON cần thiết',
      shortTitle: 'Fetch JSON',
      phase: 'solution',
      body: 'JavaScript gọi `fetch("/api/search?q=ao")` chạy **bất đồng bộ** ở nền. Người dùng vẫn cuộn trang bình thường; khi gói JSON nhỏ xíu (2 KB) trả về, JS chỉ cập nhật đúng danh sách kết quả.',
      visibleNodes: ['ui', 'js', 'api', 'db'],
      highlight: ['js', 'api'],
      packets: [
        { from: 'ui', to: 'js', type: 'event', label: 'onClick / onInput' },
        { from: 'js', to: 'api', type: 'request', label: 'GET /api/search?q=ao' },
        { from: 'api', to: 'db', type: 'request', label: 'SELECT ... LIMIT 10' },
        { from: 'api', to: 'js', type: 'response', label: '200 OK (2 KB JSON)' },
      ],
      metrics: { 'Tải lại trang': 'Không!', 'Dung lượng': 'Chỉ ~2 KB JSON' },
    },
    {
      title: 'Cái bẫy kinh điển của `fetch`: Lỗi 404 / 500 KHÔNG nhảy vào `catch`!',
      shortTitle: 'Bẫy res.ok',
      phase: 'problem',
      body: 'Khác với Axios, `fetch()` chỉ ném lỗi (reject Promise) khi **rớt mạng hoặc bị chặn CORS**. Nếu server trả `404 Not Found` hay `500 Internal Server Error`, Promise vẫn thành công — bạn BẮT BUỘC phải tự kiểm tra `if (!res.ok)`.',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc vàng với Fetch',
          text: 'Luôn kiểm tra `if (!res.ok) throw new Error("HTTP " + res.status)` trước khi gọi `await res.json()`.',
        },
      ],
      visibleNodes: ['js', 'api'],
      highlight: ['js'],
      packets: [
        { from: 'js', to: 'api', type: 'request', label: 'GET /api/orders/999' },
        { from: 'api', to: 'js', type: 'error', label: '404 Not Found (res.ok === false!)' },
      ],
      metrics: { 'res.ok (200–299)': 'true', 'res.ok (404/500)': 'false (KHÔNG tự throw)' },
    },
    {
      title: 'Gõ tìm kiếm nhanh gây bão request & lỗi "kết quả cũ đè kết quả mới"',
      shortTitle: 'Race Condition',
      phase: 'problem',
      body: 'Khách gõ `"ip"` → gửi request #1 (chậm 900 ms). Chưa đầy 0.1 giây sau khách gõ tiếp `"iphone 16"` → gửi request #2 (nhanh 200 ms). Request #2 trả về trước, rồi #1 mới lò dò về sau **đè mất kết quả đúng**!',
      visibleNodes: ['ui', 'js', 'api'],
      highlight: ['js', 'api'],
      packets: [
        { from: 'js', to: 'api', type: 'request', label: '#1 ?q=ip (chậm 900ms)' },
        { from: 'js', to: 'api', type: 'request', label: '#2 ?q=iphone (nhanh 200ms)' },
        { from: 'api', to: 'js', type: 'error', label: '#1 về sau đè mất #2!' },
      ],
      metrics: { 'Lỗi': 'Stale response (Race Condition)', 'Tốn tải': 'Gõ 9 ký tự = 9 request' },
    },
    {
      title: 'Bộ đôi phòng thủ: `Debounce` (300 ms) + `AbortController`',
      shortTitle: 'Debounce+Abort',
      phase: 'solution',
      body: '**Debounce** đợi người dùng ngừng gõ 300 ms mới gửi 1 request duy nhất. Nếu request trước vẫn đang bay mà người dùng gõ tiếp, gọi `controller.abort()` để **hủy hẳn request cũ** ở cấp trình duyệt!',
      visibleNodes: ['ui', 'js', 'api'],
      highlight: ['js'],
      packets: [
        { from: 'ui', to: 'js', type: 'event', label: 'Ngừng gõ 300ms → mới gọi' },
        { from: 'js', to: 'api', type: 'lost', label: 'Abort #1 cũ!' },
        { from: 'js', to: 'api', type: 'request', label: 'GET ?q=iphone 16 (signal)' },
        { from: 'api', to: 'js', type: 'response', label: '200 OK (Đúng 100%)' },
      ],
      metrics: { 'Số request': 'Giảm ~85%', 'Race Condition': 'Triệt tiêu hoàn toàn' },
    },
    {
      title: 'Tóm tắt: Mẫu gọi Fetch chuẩn Production',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Một hàm gọi API chuyên nghiệp luôn hội tụ đủ 4 yếu tố: `async/await` + `try/catch`, kiểm tra `res.ok`, có `AbortController` (hủy request cũ & timeout), và hiển thị trạng thái `loading / error / empty` rõ ràng cho người dùng.',
      visibleNodes: ['ui', 'js', 'api', 'db'],
      packets: [
        { from: 'ui', to: 'js', type: 'event', label: 'Loading...' },
        { from: 'js', to: 'api', type: 'request', label: 'fetch(url, { signal })' },
        { from: 'api', to: 'js', type: 'response', label: 'res.ok → JSON → Render UI' },
      ],
      metrics: { 'Tiêu chuẩn': 'res.ok + Abort + Debounce' },
    },
  ],
  theory: {
    intro:
      '**AJAX** (Asynchronous JavaScript and XML) là kỹ thuật giúp trình duyệt trao đổi dữ liệu với máy chủ ở hậu trường mà không tải lại toàn bộ trang. Ngày nay định dạng JSON gần như thay thế hoàn toàn XML, và **`fetch()`** là chuẩn hiện đại thay thế cho `XMLHttpRequest` cũ kỹ.',
    beginnerAnalogy: {
      headline: 'Gọi API bằng Fetch giống như ngồi tại bàn gọi thêm món qua phục vụ thay vì phải ra khỏi quán xếp hàng lại từ đầu!',
      story:
        '- **Web cổ điển (tải lại trang)**: Bạn đang ăn phở, muốn gọi thêm đĩa quẩy → quán bắt bạn đứng dậy, dọn sạch bàn, đi ra ngoài cửa rồi vào xếp hàng ngồi bàn mới từ đầu.\n- **AJAX / `fetch()`**: Bạn vẫn ngồi yên ăn tiếp (không bị mất đoạn đang đọc), chỉ giơ tay gọi phục vụ (JavaScript) chạy vào bếp lấy đúng đĩa quẩy (**JSON**) mang ra đặt lên bàn.\n- **Debounce**: Nếu bạn đổi ý liên tục *"cho anh trà đá... à thôi trà chanh... à thôi nước cam!"* trong 1 giây, người phục vụ tinh ý sẽ đợi bạn nói dứt câu 300 ms rồi mới chạy vào bếp báo đúng 1 món cuối cùng.\n- **`AbortController`**: Nếu bếp đang làm ly trà đá nhưng bạn đổi sang nước cam, phục vụ bấm bộ đàm báo bếp *"Hủy ly trà đá ngay, đừng bưng ra làm khách nhầm!"*.',
      mapping: [
        { realLife: 'Phục vụ chạy vào bếp lấy thêm 1 đĩa quẩy', techConcept: '`fetch(url)` (AJAX)', meaning: 'Gửi HTTP request ở nền, nhận về dữ liệu JSON mà không reload trang.' },
        { realLife: 'Đợi khách chốt xong món mới chạy vào bếp', techConcept: '`Debounce` (300 ms)', meaning: 'Gom nhiều lần gõ liên tiếp thành 1 lần gọi API duy nhất.' },
        { realLife: 'Báo bếp hủy đơn cũ khi khách đổi món', techConcept: '`AbortController`', meaning: 'Hủy request đang chạy dở để tiết kiệm mạng và tránh dữ liệu cũ đè dữ liệu mới.' },
        { realLife: 'Bếp báo "Hết món" (404) chứ không phải mất điện', techConcept: 'Kiểm tra `res.ok`', meaning: 'Server có trả lời bằng mã lỗi 4xx/5xx thì `fetch` không tự báo lỗi mạng — phải tự kiểm tra `res.ok`.' },
      ],
    },
    sections: [
      {
        heading: 'Mẫu code `fetch` chuẩn Production (có `res.ok`, `AbortController` & `Timeout`)',
        paragraphs: [
          'Dưới đây là đoạn code thực chiến kết hợp Debounce + AbortController + `AbortSignal.timeout()` mà bạn có thể dùng ngay trong mọi dự án Frontend:',
        ],
        code: {
          language: 'typescript',
          caption: 'Tìm kiếm sản phẩm an toàn không bị Race Condition và không treo vô hạn',
          content: `let activeController: AbortController | null = null;
let debounceTimer: number | undefined;

function onSearchInput(keyword: string) {
  clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(async () => {
    // 1. Hủy ngay request tìm kiếm trước đó nếu vẫn đang chạy
    activeController?.abort();
    activeController = new AbortController();

    try {
      // 2. Kết hợp tín hiệu hủy tay + timeout 5 giây
      const signal = AbortSignal.any([
        activeController.signal,
        AbortSignal.timeout(5000),
      ]);

      const res = await fetch(\`/api/search?q=\${encodeURIComponent(keyword)}\`, { signal });

      // 3. BẮT BUỘC kiểm tra res.ok vì 404/500 không tự nhảy vào catch!
      if (!res.ok) {
        throw new Error(\`Server trả lỗi HTTP \${res.status}\`);
      }

      const items = await res.json();
      renderResults(items);
    } catch (err: any) {
      if (err.name === 'AbortError') return; // Bị hủy có chủ đích → bỏ qua êm đẹp
      if (err.name === 'TimeoutError') showToast('Mạng chậm quá 5 giây, vui lòng thử lại!');
      else showToast('Không thể tải dữ liệu: ' + err.message);
    }
  }, 300);
}`,
        },
      },
      {
        heading: 'So sánh `fetch` thuần với `XMLHttpRequest` và thư viện `Axios`',
        paragraphs: ['Khi phỏng vấn Frontend, bạn rất hay bị hỏi nên dùng `fetch` gốc hay cài thêm `axios`. Bảng dưới tóm tắt sự khác biệt cốt lõi:'],
        table: {
          headers: ['Tiêu chí', 'Fetch API (Trình duyệt gốc)', 'Axios (Thư viện ngoài)', 'XMLHttpRequest (Cũ)'],
          rows: [
            ['Kích thước cài thêm', '**0 KB** (có sẵn trên Browser & Node 18+)', '~13 KB gzipped', '0 KB (nhưng API rườm rà)'],
            ['Lỗi HTTP 4xx / 5xx', '**Không tự reject** (phải check `res.ok`)', 'Tự động reject vào `catch`', 'Tự check `xhr.status`'],
            ['Gửi Cookie tự động', 'Same-origin: có; Cross-origin: cần `credentials: "include"`', 'Cần `withCredentials: true`', 'Cần `withCredentials = true`'],
            ['Hủy Request & Timeout', '`AbortController` + `AbortSignal.timeout(ms)`', 'Hỗ trợ `signal` & option `timeout`', '`xhr.abort()` & `xhr.timeout`'],
            ['Theo dõi tiến độ Upload (%)', 'Hạn chế (cần Stream phức tạp)', '**Rất dễ** (`onUploadProgress`)', '**Hỗ trợ gốc** (`xhr.upload.onprogress`)'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Quên `encodeURIComponent()` khi ghép Query String',
        scenario: 'Người dùng tìm kiếm từ khóa `"C++ & C#"` và code nối chuỗi thẳng: `fetch("/api/search?q=" + keyword)`.',
        impact: 'Dấu `&` bị hiểu nhầm là tách tham số mới, dấu `+` bị biến thành dấu cách, dấu `#` cắt cụt toàn bộ phần sau URL — API nhận được `"C "` thay vì `"C++ & C#"`!',
        mitigation: 'Luôn dùng `new URLSearchParams({ q: keyword })` hoặc `encodeURIComponent(keyword)` để mã hóa an toàn mọi ký tự đặc biệt.',
      },
      {
        title: 'Bấm nút "Thanh toán" 2 lần liên tiếp (Double Submit)',
        scenario: 'Mạng 4G hơi chậm nên khách tưởng chưa ăn nút, bấm "Đặt hàng" 3 lần trong 2 giây → gửi 3 request `POST /api/orders` song song.',
        impact: 'Nếu cả Frontend lẫn Backend không phòng thủ, khách bị tạo 3 đơn hàng trùng nhau và bị trừ tiền 3 lần!',
        mitigation: 'Frontend phải khóa nút (`disabled={isSubmitting}`) ngay khi bắt đầu fetch và gắn thêm `Idempotency-Key` trong header để Backend chống xử lý trùng.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Gọi 3 API độc lập nhau trên trang Dashboard',
        junior: 'Viết 3 dòng `await` nối đuôi nhau (`await getUser()`, rồi `await getOrders()`, rồi `await getNotifs()`) — tổng thời gian = 300 + 400 + 300 = **1000 ms** (Request Waterfall).',
        senior: 'Chạy song song bằng `Promise.allSettled([getUser(), getOrders(), getNotifs()])` — tổng thời gian chỉ bằng thằng chậm nhất (**400 ms**), và nếu 1 widget lỗi thì 2 widget kia vẫn hiển thị bình thường!',
      },
      {
        topic: 'Gọi `fetch` trong React `useEffect`',
        junior: 'Không dọn dẹp khi component unmount hoặc đổi `id` — dẫn đến cảnh báo rò rỉ hoặc hiển thị nhầm dữ liệu trang trước.',
        senior: 'Luôn tạo `const ac = new AbortController()` trong `useEffect` và `return () => ac.abort()` ở hàm cleanup (hoặc dùng TanStack Query / SWR quản lý cache & hủy tự động).',
      },
    ],
    myths: [
      {
        myth: 'Dùng `async/await` sẽ biến JavaScript thành đa luồng (multi-threaded) chạy song song trên nhiều nhân CPU.',
        truth:
          'JavaScript vẫn chạy trên **1 luồng chính (Single Thread)**. `async/await` chỉ là cú pháp gọn gàng cho `Promise` và **Event Loop**: khi gặp `await fetch()`, JS giao việc chờ mạng cho nhân trình duyệt rồi đi vẽ giao diện khác; khi mạng xong mới xếp callback vào hàng đợi Microtask để chạy tiếp.',
      },
      {
        myth: 'Chỉ cần dùng `fetch()` mà không đặt `Content-Type`, server vẫn tự hiểu body là JSON.',
        truth:
          'Nếu bạn truyền `body: JSON.stringify(data)` mà quên header `"Content-Type": "application/json"`, mặc định trình duyệt gửi `text/plain;charset=UTF-8` khiến nhiều server (như Express `express.json()`) bỏ qua không parse `req.body`!',
      },
    ],
    references: [
      { label: 'MDN — Using the Fetch API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch' },
      { label: 'MDN — AbortController & AbortSignal', url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Tiki',
      tag: 'Ô tìm kiếm gợi ý',
      title: 'Gõ "tai nghe bluetooth" chỉ tốn 2–3 API call thay vì 18 call',
      story:
        'Khi bạn gõ liên tục vào thanh tìm kiếm Shopee, hệ thống áp dụng **debounce ~250–300 ms** kết hợp hủy request trước đó. Nếu mỗi lần nhấn 1 phím đều gọi backend (18 phím = 18 truy vấn Elasticsearch cho hàng triệu khách hàng cùng lúc), cụm máy chủ tìm kiếm sẽ sập ngay trong ngày hội sale 11.11.',
      takeaway: 'Debounce là kỹ thuật nhỏ ở Frontend nhưng tiết kiệm hàng trăm triệu đồng chi phí server mỗi tháng.',
    },
  ],
  lab: {
    summary: 'Mở Console trong Chrome DevTools để tự tay thử nghiệm bẫy `res.ok`, hủy request bằng `AbortController` và quan sát tab Network.',
    tools: ['Chrome DevTools (Console & Network)'],
    steps: [
      {
        title: 'Kiểm chứng bẫy 404 không rơi vào `catch`',
        instruction: 'Mở DevTools (`F12`) → tab **Console** → chạy đoạn lệnh sau để gọi một đường dẫn không tồn tại.',
        command: `fetch('https://jsonplaceholder.typicode.com/posts/999999')
  .then(res => console.log('VÀO THEN! status:', res.status, 'ok:', res.ok))
  .catch(err => console.error('VÀO CATCH:', err));`,
        expectedOutput: 'VÀO THEN! status: 404 ok: false (HOÀN TOÀN KHÔNG nhảy vào catch!)',
      },
      {
        title: 'Hủy một request đang chạy bằng `AbortController`',
        instruction: 'Chạy đoạn code dưới đây và xem trạng thái `(canceled)` màu đỏ trong tab **Network**.',
        command: `const ac = new AbortController();
fetch('https://jsonplaceholder.typicode.com/photos', { signal: ac.signal })
  .catch(err => console.log('Tên lỗi:', err.name));
ac.abort();`,
        expectedOutput: 'Console in ra "Tên lỗi: AbortError" và tab Network báo Status = "(canceled)".',
        tip: 'Bạn có thể thử bật mạng Slow 3G trong tab Network để thấy request bị ngắt giữa chừng rõ hơn.',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong khối `catch`, ta nên kiểm tra `if (err.name === "AbortError") return;` thay vì hiện thông báo lỗi đỏ cho người dùng?',
      'Khi nào nên dùng **Throttle** (giới hạn tần suất cố định, ví dụ sự kiện cuộn trang) thay vì **Debounce** (chờ ngừng hẳn)?',
    ],
  },
  quiz: [
    {
      id: 'm3-02-q1',
      kind: 'single',
      prompt: 'Khi server trả về mã `500 Internal Server Error`, hàm `fetch()` sẽ xử lý Promise như thế nào?',
      options: [
        'Tự động reject Promise và nhảy thẳng vào khối `catch`',
        'Vẫn **resolve** bình thường với `res.ok === false` và `res.status === 500`',
        'Tự động gọi lại (retry) 3 lần rồi mới báo lỗi',
        'Treo Promise mãi mãi không trả về',
      ],
      correctIndex: 1,
      explanation: '`fetch()` chỉ reject khi xảy ra lỗi tầng mạng (mất Internet, DNS lỗi, CORS chặn, hoặc bị `abort()`). Mọi phản hồi HTTP dù là 404 hay 500 đều resolve với `res.ok === false`.',
    },
    {
      id: 'm3-02-q2',
      kind: 'incident',
      context: 'Một ứng dụng bán sách có ô tìm kiếm gọi API mỗi khi người dùng gõ. Khách gõ nhanh "harry potter", màn hình chớp hiện đúng sách Harry Potter rồi 1 giây sau bỗng biến thành danh sách sách bắt đầu bằng chữ "ha"!',
      prompt: 'Nguyên nhân gốc rễ của lỗi này là gì và cách khắc phục chuẩn nhất?',
      options: [
        'Database bị mất index nên trả sai sách',
        'Lỗi Race Condition do request `"ha"` gửi trước nhưng về sau đè lên kết quả `"harry potter"` → dùng `AbortController` hủy request cũ + thêm `debounce`',
        'Do thiếu header `Content-Type: application/json`',
        'Do trình duyệt tự cache sai kết quả',
      ],
      correctIndex: 1,
      explanation: 'Các request bất đồng bộ trên mạng KHÔNG đảm bảo về đúng thứ tự gửi đi. Gọi `controller.abort()` trước khi bắn request mới đảm bảo kết quả cũ không bao giờ ghi đè giao diện.',
    },
    {
      id: 'm3-02-q3',
      kind: 'single',
      prompt: 'Để gửi dữ liệu JSON bằng `POST` với `fetch()`, cần cấu hình những gì?',
      options: [
        'Chỉ cần truyền `body: { name: "An" }` là đủ',
        'Đặt `method: "POST"`, header `"Content-Type": "application/json"` và `body: JSON.stringify({ name: "An" })`',
        'Đặt `method: "GET"` và nhét JSON vào `body`',
        'Gọi `fetch.post(url, data)`',
      ],
      correctIndex: 1,
      explanation: '`fetch` không tự chuyển Object thành chuỗi JSON cũng không tự đặt header `Content-Type`. Bạn phải gọi `JSON.stringify()` và khai báo rõ `"Content-Type": "application/json"`.',
    },
    {
      id: 'm3-02-q4',
      kind: 'single',
      prompt: 'Tại sao gọi `Promise.all([fetchA(), fetchB()])` nhanh hơn việc viết hai dòng `await fetchA(); await fetchB();` liên tiếp?',
      options: [
        'Vì `Promise.all` tự nén dữ liệu Gzip mạnh hơn',
        'Vì 2 request được bắn đi **song song cùng lúc** thay vì chờ request A xong hẳn mới bắt đầu gửi request B',
        'Vì `Promise.all` bỏ qua bước bắt tay TCP',
        'Vì `Promise.all` chạy trên máy chủ chứ không chạy trên trình duyệt',
      ],
      correctIndex: 1,
      explanation: 'Hai dòng `await` tuần tự tạo ra thác nước mạng (waterfall), tổng thời gian là `T(A) + T(B)`. `Promise.all` bắn song song nên tổng thời gian chỉ là `max(T(A), T(B))`.',
    },
    {
      id: 'm3-02-q5',
      kind: 'single',
      prompt: 'Tác dụng chính của kỹ thuật `debounce(fn, 300)` trên ô tìm kiếm là gì?',
      options: [
        'Mã hóa từ khóa tìm kiếm trước khi gửi lên server',
        'Chỉ thực thi hàm gọi API sau khi người dùng ngừng gõ đủ 300 ms, tránh gửi hàng loạt request thừa ở từng ký tự',
        'Lưu lại lịch sử tìm kiếm vào Cookie',
        'Tự động tăng tốc độ mạng lên 300 Mbps',
      ],
      correctIndex: 1,
      explanation: 'Mỗi khi người dùng nhấn phím mới trong khoảng 300 ms, bộ đếm thời gian được reset lại; chỉ khi họ dừng tay đủ 300 ms thì 1 request duy nhất mới được gửi đi.',
    },
  ],
  interview: [
    {
      question: 'Nếu một API chậm bất thường (treo 60 giây không trả lời), mặc định `fetch()` có tự timeout không? Cách đặt timeout sạch sẽ nhất hiện nay là gì?',
      answer:
        'Mặc định `fetch()` KHÔNG có timeout ngắn (phụ thuộc timeout TCP rất lâu của trình duyệt, thường vài phút). Cách hiện đại và gọn nhất là truyền `{ signal: AbortSignal.timeout(5000) }` (hoặc kết hợp với `AbortController` bằng `AbortSignal.any([...])`).',
    },
    {
      question: 'Khi nào nên dùng `Promise.all` và khi nào nên dùng `Promise.allSettled` khi tải dữ liệu Dashboard?',
      answer:
        '`Promise.all` thất bại toàn bộ ngay khi CHỈ 1 request lỗi (fail-fast) — phù hợp khi các dữ liệu bắt buộc phải có đủ mới vẽ được trang. `Promise.allSettled` luôn chờ tất cả hoàn thành và trả về trạng thái riêng của từng request (`fulfilled`/`rejected`) — lý tưởng cho Dashboard nhiều widget độc lập để 1 widget lỗi không làm sập cả trang.',
    },
  ],
  deliverable: {
    title: 'Viết hàm tiện ích `fetchJsonWithRetry` an toàn cho dự án Frontend',
    brief: `Thiết kế 1 hàm TypeScript/JavaScript \`fetchJson(url, { timeoutMs, retries })\` đáp ứng:
1) Tự kiểm tra \`res.ok\` và phân biệt lỗi 4xx (không retry) vs lỗi mạng/5xx (có retry).
2) Có timeout bằng \`AbortSignal.timeout(timeoutMs)\`.
3) Nếu bị người dùng chủ động hủy (\`AbortError\`) thì dừng ngay, không retry.`,
    rubric: [
      '35% Kiểm tra đúng `res.ok`, parse JSON an toàn và không retry các lỗi client 4xx (như 400/401/404)',
      '35% Tích hợp timeout bằng `AbortSignal` và xử lý đúng trường hợp `AbortError` không bị retry nhầm',
      '30% Có khoảng chờ giữa các lần retry (backoff) và báo lỗi rõ ràng khi hết lượt thử',
    ],
    sampleSolution: `\`\`\`ts
async function fetchJson<T>(url: string, opts: { timeoutMs?: number; retries?: number } = {}): Promise<T> {
  const { timeoutMs = 5000, retries = 2 } = opts;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (res.status >= 400 && res.status < 500) {
        throw Object.assign(new Error(\`Client error \${res.status}\`), { noRetry: true });
      }
      if (!res.ok) throw new Error(\`Server error \${res.status}\`);
      return (await res.json()) as T;
    } catch (err: any) {
      if (err.noRetry || err.name === 'AbortError' || attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
    }
  }
  throw new Error('Unreachable');
}
\`\`\``,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao gọi `abort()` trên `AbortController` ở Frontend nhưng đôi khi nhìn log Backend vẫn thấy câu query Database chạy xong?',
      expectedPoints: '`abort()` đóng kết nối HTTP phía trình duyệt và báo hủy nhận kết quả. Nếu Backend không lắng nghe sự kiện `req.on("close")` (hoặc `Context` hủy trong Go) để truyền signal hủy xuống Database driver, câu query nặng trên DB vẫn tiếp tục chạy xong rồi mới phát hiện không gửi được kết quả về.',
    },
    {
      role: 'Security Lead',
      question: 'Mặc định khi gọi `fetch("https://api.shop.vn/me")` từ `https://shop.vn` (khác subdomain), trình duyệt có tự gửi kèm Cookie đăng nhập không?',
      expectedPoints: 'KHÔNG! Theo chuẩn Fetch hiện đại, giá trị mặc định là `credentials: "same-origin"`. Vì `api.shop.vn` khác Origin với `shop.vn`, bạn bắt buộc phải cấu hình `credentials: "include"` ở `fetch()` VÀ phía Backend phải trả đúng CORS header `Access-Control-Allow-Credentials: true` cùng origin cụ thể.',
    },
  ],
};
