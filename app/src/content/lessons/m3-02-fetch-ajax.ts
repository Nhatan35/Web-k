import type { Lesson } from '../../types';

export const m3_02_fetch_ajax: Lesson = {
  slug: 'm3-02-fetch-ajax',
  module: 3,
  order: 2,
  code: '3.2',
  title: 'Fetch API & AJAX',
  subtitle: 'Gọi API mượt mà không cần tải lại trang: Promise/async-await, bẫy res.ok, hủy request bằng AbortController và debounce tìm kiếm.',
  minutes: 20,
  level: 'beginner',
  practicalGoal: {
    goal: 'Tự tin viết tầng gọi API bằng `fetch()` đạt chuẩn Production: không bị sót lỗi HTTP 404/500, không bị dữ liệu cũ đè dữ liệu mới (Race Condition), có timeout rõ ràng và giảm 80–90% request thừa lên máy chủ.',
    applications: [
      {
        situation: 'Xây dựng ô tìm kiếm gợi ý sản phẩm theo thời gian thực trên web thương mại điện tử',
        howYouUseIt: 'Kết hợp `debounce` (300 ms) để gom thao tác gõ phím và `AbortController` để hủy ngay request cũ khi người dùng gõ thêm ký tự mới, vừa mượt UI vừa tránh sập backend.',
      },
      {
        situation: 'Gọi API bị lỗi 404 hoặc 500 nhưng giao diện cứ quay vòng vô tận hoặc hiện lỗi `Unexpected token < in JSON`',
        howYouUseIt: 'Kiểm tra `if (!res.ok)` trước khi gọi `await res.json()`, đồng thời đặt `AbortSignal.timeout()` để mạng chậm không bao giờ làm treo ứng dụng mãi mãi.',
      },
      {
        situation: 'Trang Dashboard cần tải song song thông tin người dùng, đơn hàng và thông báo nhưng mất tới 1.5 giây mới hiện',
        howYouUseIt: 'Thay chuỗi `await` nối đuôi (Request Waterfall) bằng `Promise.allSettled([...])` để các API bay song song và 1 widget lỗi không làm sập toàn trang.',
      },
    ],
    usedBy: ['Frontend Developer', 'Fullstack Developer', 'Mobile Web / Hybrid App Dev', 'QA Automation Engineer'],
  },
  outcomes: [
    'Giải thích cơ chế bất đồng bộ (AJAX + Event Loop) giúp cập nhật từng phần giao diện mà không làm chớp trắng cả trình duyệt',
    'Viết hàm gọi `fetch()` chuẩn chỉnh với `async/await`, xử lý đúng bẫy HTTP 404/500 không tự nhảy vào `catch` và gắn đúng header JSON',
    'Sử dụng `AbortController` và `AbortSignal.timeout()` để hủy request cũ chống Race Condition và ngăn request treo vô hạn',
    'Áp dụng `debounce`, chống bấm đúp (Double Submit) và gọi song song bằng `Promise.all` / `Promise.allSettled`',
  ],
  nodes: [
    { id: 'ui', kind: 'browser', label: 'Giao diện (UI)', sublabel: 'Ô tìm kiếm / Nút bấm', x: 140, y: 240 },
    { id: 'js', kind: 'terminal', label: 'JS & Fetch Logic', sublabel: 'Debounce / async-await', x: 470, y: 150 },
    { id: 'net', kind: 'browser', label: 'Browser Network', sublabel: 'Event Loop / Abort', x: 470, y: 345 },
    { id: 'api', kind: 'server', label: 'Backend API', sublabel: 'GET /api/search?q=...', x: 830, y: 150 },
    { id: 'db', kind: 'db', label: 'Database', sublabel: 'Tra cứu sản phẩm', x: 830, y: 345 },
  ],
  edges: [
    { from: 'ui', to: 'js', label: 'Sự kiện gõ / click' },
    { from: 'js', to: 'net', label: 'Gửi / Hủy (signal)' },
    { from: 'net', to: 'api', label: 'HTTP Fetch (JSON)' },
    { from: 'api', to: 'db', label: 'Query' },
    { from: 'js', to: 'ui', label: 'Cập nhật 1 phần DOM', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Web cổ điển — bấm "Thả tim" một cái là tải lại cả trang!',
      shortTitle: 'Tải lại trang',
      phase: 'problem',
      body: 'Trước khi có AJAX, mỗi lần bạn bấm lọc giá, thả tim hay chuyển trang bình luận, trình duyệt phải gửi form, xóa trắng toàn bộ màn hình rồi tải lại nguyên cả file HTML, CSS, logo từ đầu. Người dùng vừa bị chớp màn hình, vừa mất sạch vị trí đang cuộn dở!',
      visibleNodes: ['ui', 'api'],
      highlight: ['ui'],
      packets: [
        { from: 'ui', to: 'api', type: 'request', label: 'POST /like (Reload cả trang)' },
        { from: 'api', to: 'ui', type: 'response', label: 'Trả lại nguyên trang HTML 200 KB!' },
      ],
      metrics: { 'Trải nghiệm': 'Chớp trắng màn hình', 'Dung lượng': '~200 KB / mỗi cú bấm' },
    },
    {
      title: 'Giải pháp AJAX & `fetch()`: Gọi API ở hậu trường không khóa giao diện',
      shortTitle: 'Fetch nền',
      phase: 'setup',
      body: 'Với `fetch("/api/search?q=ao")`, JavaScript giao việc chờ mạng cho nhân mạng của trình duyệt (**Browser Network**) rồi lập tức trả quyền cho giao diện. Trong lúc chờ server trả lời, người dùng vẫn cuộn trang, gõ chữ mượt mà không bị đơ — đó là sức mạnh của bất đồng bộ (Asynchronous)!',
      callouts: [
        {
          kind: 'key',
          title: 'Bất đồng bộ không có nghĩa là đa luồng JS',
          text: 'JavaScript vẫn chạy trên **1 luồng chính**. Khi gặp `await fetch()`, JS tạm nhường luồng để trình duyệt vẽ UI; khi gói tin mạng về, Event Loop mới đưa phần code phía sau vào chạy tiếp.',
        },
      ],
      visibleNodes: ['ui', 'js', 'net', 'api'],
      highlight: ['js', 'net'],
      packets: [
        { from: 'ui', to: 'js', type: 'event', label: 'onInput("ao")' },
        { from: 'js', to: 'net', type: 'request', label: 'fetch() → giao cho tầng mạng' },
        { from: 'net', to: 'api', type: 'request', label: 'GET /api/search?q=ao' },
      ],
      metrics: { 'Giao diện lúc chờ': 'Vẫn cuộn/bấm mượt', 'Tải lại trang': 'Không!' },
    },
    {
      title: 'Chỉ nhận đúng mảnh JSON nhỏ gọn rồi cập nhật đúng vùng DOM cần thiết',
      shortTitle: 'Nhận JSON',
      phase: 'solution',
      body: 'Backend truy vấn Database rồi trả về chỉ 2 KB dữ liệu **JSON** thuần túy (chỉ chứa tên, giá và ảnh sản phẩm). Hàm `await res.json()` giải mã chuỗi JSON thành mảng Object trong JS, sau đó Frontend chỉ vẽ lại đúng danh sách kết quả tìm kiếm mà giữ nguyên toàn bộ phần còn lại của trang.',
      visibleNodes: ['ui', 'js', 'net', 'api', 'db'],
      highlight: ['api', 'js'],
      packets: [
        { from: 'api', to: 'db', type: 'request', label: 'SELECT ... LIMIT 10' },
        { from: 'db', to: 'api', type: 'response', label: '10 sản phẩm khớp' },
        { from: 'api', to: 'net', type: 'response', label: '200 OK (2 KB JSON)' },
        { from: 'js', to: 'ui', type: 'event', label: 'Cập nhật danh sách kết quả' },
      ],
      metrics: { 'Dung lượng': 'Chỉ ~2 KB JSON', 'Tiết kiệm': '~99% so với reload HTML' },
    },
    {
      title: 'Cái bẫy kinh điển #1 của `fetch`: Lỗi 404 / 500 KHÔNG nhảy vào `catch`!',
      shortTitle: 'Bẫy res.ok',
      phase: 'problem',
      body: 'Khác với thư viện Axios, `fetch()` chỉ ném lỗi (reject Promise) khi **đứt mạng, DNS lỗi, CORS chặn hoặc bị hủy**. Nếu máy chủ trả về `404 Not Found` hay `500 Internal Server Error`, `fetch` vẫn coi là "có phản hồi HTTP" nên đi tiếp bình thường — bạn BẮT BUỘC phải tự kiểm tra `if (!res.ok)`!',
      callouts: [
        {
          kind: 'key',
          title: 'Quy tắc sống còn với mọi lệnh `fetch()`',
          text: 'Luôn viết `if (!res.ok) throw new Error("HTTP " + res.status)` **trước khi** gọi `await res.json()` — nếu không, khi server trả trang HTML lỗi 502, `res.json()` sẽ nổ lỗi khó hiểu!',
        },
      ],
      visibleNodes: ['js', 'net', 'api'],
      highlight: ['js', 'api'],
      packets: [
        { from: 'net', to: 'api', type: 'request', label: 'GET /api/orders/999' },
        { from: 'api', to: 'net', type: 'error', label: '404 Not Found (res.ok === false!)' },
        { from: 'net', to: 'js', type: 'event', label: 'Promise vẫn RESOLVE!' },
      ],
      metrics: { 'res.ok (200–299)': 'true', 'res.ok (404 / 500)': 'false (KHÔNG tự throw)' },
    },
    {
      title: 'Cái bẫy #2: Gửi `POST` JSON nhưng quên `Content-Type` & `JSON.stringify`',
      shortTitle: 'POST JSON',
      phase: 'problem',
      body: 'Khi tạo đơn hàng bằng `POST`, `fetch` không tự biến Object JS thành chuỗi JSON cũng không tự gắn header. Nếu truyền thẳng `body: data`, JS ép thành chuỗi vô nghĩa `"[object Object]"`. Nếu quên `"Content-Type": "application/json"`, server gửi mặc định `text/plain` khiến Express/FastAPI không parse được `req.body`!',
      visibleNodes: ['js', 'net', 'api'],
      highlight: ['js'],
      packets: [
        { from: 'js', to: 'net', type: 'request', label: 'POST + Content-Type: application/json' },
        { from: 'net', to: 'api', type: 'request', label: 'body: JSON.stringify(payload)' },
        { from: 'api', to: 'net', type: 'response', label: '201 Created' },
      ],
      metrics: { 'Header bắt buộc': 'Content-Type: application/json', 'Body': 'JSON.stringify(obj)' },
    },
    {
      title: 'Cái bẫy #3: Gõ tìm kiếm nhanh gây bão request & lỗi "kết quả cũ đè kết quả mới"',
      shortTitle: 'Race Condition',
      phase: 'problem',
      body: 'Khách gõ `"ip"` → gửi request #1 (chậm 900 ms vì từ ngắn khớp 100,000 sản phẩm). Chỉ 0.1 giây sau khách gõ tiếp `"iphone 16"` → gửi request #2 (nhanh 200 ms vì khớp ít). Request #2 về trước hiện đúng iPhone 16, rồi 700 ms sau request #1 lò dò về **đè sạch màn hình về kết quả `"ip"` sai bét**!',
      callouts: [
        {
          kind: 'myth',
          title: 'Request gửi trước KHÔNG đảm bảo về trước',
          text: 'Trên mạng Internet và Database, câu truy vấn gửi sau hoàn toàn có thể trả về nhanh hơn câu gửi trước — đây chính là lỗi kinh điển **Race Condition (Stale Response)**.',
        },
      ],
      visibleNodes: ['ui', 'js', 'net', 'api'],
      highlight: ['net', 'api'],
      packets: [
        { from: 'net', to: 'api', type: 'request', label: '#1 ?q=ip (chậm 900ms)' },
        { from: 'net', to: 'api', type: 'request', label: '#2 ?q=iphone (nhanh 200ms)' },
        { from: 'api', to: 'net', type: 'error', label: '#1 về sau đè mất kết quả #2!' },
      ],
      metrics: { 'Lỗi': 'Race Condition (Stale Data)', 'Lãng phí': 'Gõ 9 chữ = 9 request' },
    },
    {
      title: 'Phòng thủ lớp 1: `Debounce` (300 ms) — đợi ngừng tay mới gọi API',
      shortTitle: 'Debounce',
      phase: 'solution',
      body: '**Debounce** đặt một đồng hồ đếm ngược 300 ms mỗi khi người dùng nhấn phím. Nếu họ gõ phím tiếp theo trước khi hết 300 ms, đồng hồ cũ bị hủy và đếm lại từ đầu. Nhờ vậy, gõ cả cụm `"tai nghe bluetooth"` 18 ký tự chỉ bắn đi đúng **1–2 request** thay vì 18 request!',
      visibleNodes: ['ui', 'js', 'net'],
      highlight: ['js'],
      packets: [
        { from: 'ui', to: 'js', type: 'event', label: 'Gõ liên tục: i → ip → iph → iphone' },
        { from: 'js', to: 'net', type: 'request', label: 'Ngừng 300ms → Gửi 1 request duy nhất!' },
      ],
      metrics: { 'Số request': 'Giảm 80–90%', 'Tải Server': 'Nhẹ hơn gấp 10 lần' },
    },
    {
      title: 'Phòng thủ lớp 2: `AbortController` + `AbortSignal.timeout()` hủy sạch request cũ & treo',
      shortTitle: 'Abort+Timeout',
      phase: 'solution',
      body: 'Nếu request trước vẫn đang bay trên mạng mà người dùng gõ từ khóa mới, gọi `controller.abort()` sẽ **cắt đứt kết nối ngay ở tầng trình duyệt** và ném `AbortError` (ta bỏ qua êm đẹp). Kết hợp thêm `AbortSignal.timeout(5000)` đảm bảo mạng lag cũng không bao giờ làm nút quay vòng treo mãi mãi!',
      callouts: [
        {
          kind: 'good',
          title: 'Dọn dẹp trong React `useEffect`',
          text: 'Luôn gắn `AbortController` trong hàm cleanup `return () => ac.abort()` để khi người dùng chuyển trang nhanh, request trang cũ tự động bị hủy sạch.',
        },
      ],
      visibleNodes: ['js', 'net', 'api'],
      highlight: ['net'],
      packets: [
        { from: 'js', to: 'net', type: 'lost', label: 'ac.abort() → Hủy #1 đang bay!' },
        { from: 'net', to: 'api', type: 'request', label: 'GET ?q=iphone 16 (timeout 5s)' },
        { from: 'api', to: 'net', type: 'response', label: '200 OK — Hiển thị chính xác 100%' },
      ],
      metrics: { 'Race Condition': 'Triệt tiêu 100%', 'Timeout tối đa': '5 giây' },
    },
    {
      title: 'Tóm tắt: Bộ 4 tiêu chuẩn vàng cho mọi hàm `fetch()` ngoài đời thực',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Một hàm gọi API chuyên nghiệp luôn hội tụ đủ 4 mảnh ghép: (1) `async/await` + `try/catch` rõ trạng thái `loading / error / empty`, (2) luôn kiểm tra `if (!res.ok)`, (3) gắn `AbortController` + timeout để chống Race Condition và treo mạng, và (4) dùng `debounce` cho tìm kiếm, `Promise.allSettled` cho nhiều API độc lập.',
      visibleNodes: ['ui', 'js', 'net', 'api', 'db'],
      highlight: ['js', 'net'],
      packets: [
        { from: 'ui', to: 'js', type: 'event', label: 'Loading + Khóa nút tránh bấm đúp' },
        { from: 'js', to: 'net', type: 'request', label: 'fetch(url, { signal })' },
        { from: 'api', to: 'net', type: 'response', label: 'res.ok → JSON → Render UI' },
      ],
      metrics: { 'Chuẩn Production': 'res.ok + Abort + Debounce + Timeout' },
    },
  ],
  theory: {
    intro:
      '**AJAX** (Asynchronous JavaScript and XML) là kỹ thuật nền tảng tạo nên web hiện đại: cho phép trình duyệt trao đổi dữ liệu với máy chủ ở hậu trường mà không phải tải lại toàn bộ trang. Ngày nay JSON gần như thay thế hoàn toàn XML, và **`fetch()`** (dựa trên Promise) đã trở thành chuẩn bản địa trên cả trình duyệt lẫn Node.js 18+ thay cho `XMLHttpRequest` cũ kỹ.',
    beginnerAnalogy: {
      headline: 'Gọi API bằng Fetch giống như ngồi tại bàn gọi thêm món qua phục vụ thay vì phải ra khỏi quán xếp hàng lại từ đầu!',
      story:
        '- **Web cổ điển (Reload cả trang)**: Bạn đang ăn phở rất ngon, muốn gọi thêm đĩa quẩy → quán bắt bạn đứng dậy, dọn sạch bàn, bước ra ngoài đường rồi vào xếp hàng ngồi bàn mới từ đầu.\n- **AJAX / `fetch()`**: Bạn vẫn ngồi yên tại bàn thưởng thức tiếp (không mất vị trí đọc), chỉ giơ tay nhờ phục vụ (JavaScript) chạy vào bếp lấy đúng đĩa quẩy (**JSON 2 KB**) đặt lên bàn.\n- **Kiểm tra `res.ok`**: Phục vụ quay ra nói *"Dạ bếp báo hết quẩy rồi (`404 Not Found`)!"* — nhà bếp vẫn mở cửa trả lời đàng hoàng chứ không phải bị cúp điện (lỗi mạng), nên bạn phải chủ động nghe câu trả lời (`res.ok`) chứ không đợi cúp điện mới biết.\n- **Debounce**: Nếu bạn đổi ý liên tục *"cho anh trà đá... khoan trà chanh... thôi nước cam!"* trong nửa giây, phục vụ tinh ý đợi bạn dứt câu 300 ms mới báo bếp đúng 1 ly cuối cùng.\n- **`AbortController`**: Nếu bếp đang pha trà đá nhưng bạn đổi ý sang nước cam, phục vụ bấm bộ đàm báo bếp *"Hủy ly trà đá ngay kẻo lát bưng ra làm khách uống nhầm!"*.',
      mapping: [
        { realLife: 'Phục vụ chạy vào bếp lấy đúng 1 đĩa quẩy', techConcept: '`fetch(url)` (AJAX)', meaning: 'Gửi HTTP request ở hậu trường, chỉ nhận mảnh JSON nhỏ và cập nhật đúng 1 phần giao diện.' },
        { realLife: 'Bếp trả lời "Hết món" (không phải mất điện)', techConcept: 'Kiểm tra `if (!res.ok)`', meaning: '`fetch` không tự throw lỗi khi server trả 404/500 — lập trình viên bắt buộc tự kiểm tra `res.ok`.' },
        { realLife: 'Đợi khách nói dứt câu mới ghi đơn vào bếp', techConcept: '`Debounce` (300 ms)', meaning: 'Gom chuỗi thao tác gõ phím liên tiếp thành 1 lần gọi API duy nhất.' },
        { realLife: 'Bấm bộ đàm hủy món cũ khi khách đổi ý', techConcept: '`AbortController`', meaning: 'Hủy request đang chạy dở để tránh dữ liệu cũ về sau ghi đè dữ liệu mới (Race Condition).' },
        { realLife: 'Hẹn giờ quá 5 phút không thấy món thì báo khách', techConcept: '`AbortSignal.timeout(5000)`', meaning: 'Đặt hạn chờ tối đa để request không bị treo vô hạn khi mạng chập chờn.' },
      ],
    },
    sections: [
      {
        heading: '1. Bản chất bất đồng bộ: Tại sao `fetch()` trả về 2 lớp Promise?',
        paragraphs: [
          'Nhiều người mới thắc mắc tại sao gọi API bằng `fetch` lại phải dùng tới **2 lần `await`**: lần 1 cho `const res = await fetch(url)` và lần 2 cho `const data = await res.json()`. Đây không phải sự rườm rà mà là thiết kế cực kỳ thông minh của chuẩn Streams API.',
          'Promise đầu tiên (`fetch`) hoàn thành ngay khoảnh khắc trình duyệt nhận xong **HTTP Status và Headers** từ máy chủ — lúc này phần thân (Body) nặng hàng MB có thể vẫn đang chảy về trên đường mạng. Nhờ tách 2 bước, bạn có thể kiểm tra ngay `res.status`, `res.ok` và `Content-Type` để quyết định nên đọc kiểu JSON (`res.json()`), văn bản (`res.text()`), file nhị phân (`res.blob()`), đọc từng mẩu stream (`res.body`), hay hủy luôn không thèm tải phần thân nếu status là 403/404!',
        ],
        bullets: [
          'Một Response Body chỉ đọc được **đúng 1 lần** vì nó là dòng dữ liệu (ReadableStream). Nếu cần đọc 2 lần (ví dụ vừa log vừa parse), hãy gọi `res.clone()`.',
          'Mặc định `fetch()` gửi `credentials: "same-origin"`: tự gắn Cookie khi gọi cùng Origin, nhưng **KHÔNG** tự gắn Cookie khi gọi Cross-Origin (phải thêm `credentials: "include"`).',
        ],
      },
      {
        heading: '2. Mẫu code `fetch` chuẩn Production (có `res.ok`, `AbortController`, `Timeout` & `Debounce`)',
        paragraphs: [
          'Dưới đây là đoạn code thực chiến kết hợp đầy đủ 4 lớp phòng thủ cho một ô tìm kiếm sản phẩm. Hãy chú ý cách dùng `URLSearchParams` (hoặc `encodeURIComponent`) và cách tách riêng `AbortError` khỏi lỗi mạng thật:',
        ],
        code: {
          language: 'typescript',
          caption: 'Tìm kiếm sản phẩm chuẩn Production — không Race Condition, không treo mạng',
          content: `let activeController: AbortController | null = null;
let debounceTimer: number | undefined;

function onSearchInput(keyword: string) {
  clearTimeout(debounceTimer);
  const trimmed = keyword.trim();
  if (!trimmed) return renderResults([]);

  debounceTimer = window.setTimeout(async () => {
    // 1. Hủy ngay request tìm kiếm trước đó nếu vẫn đang chạy
    activeController?.abort();
    activeController = new AbortController();

    try {
      // 2. Kết hợp tín hiệu hủy chủ động + giới hạn timeout 5 giây
      const signal = AbortSignal.any([
        activeController.signal,
        AbortSignal.timeout(5000),
      ]);

      const query = new URLSearchParams({ q: trimmed });
      const res = await fetch(\`/api/search?\${query.toString()}\`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal,
      });

      // 3. BẮT BUỘC kiểm tra res.ok vì 404/500 không tự nhảy vào catch!
      if (!res.ok) {
        throw new Error(\`Server trả lỗi HTTP \${res.status}\`);
      }

      const items = await res.json();
      renderResults(items);
    } catch (err: any) {
      if (err.name === 'AbortError') return; // Bị hủy có chủ đích -> bỏ qua êm đẹp
      if (err.name === 'TimeoutError') showToast('Mạng chậm quá 5 giây, vui lòng thử lại!');
      else showToast('Không thể tải dữ liệu: ' + err.message);
    }
  }, 300);
}`,
        },
      },
      {
        heading: '3. So sánh `fetch` gốc với `Axios` và `XMLHttpRequest` cũ',
        paragraphs: [
          'Trong phỏng vấn Frontend, câu hỏi kinh điển là: *"Khi nào dùng `fetch` thuần, khi nào cài thêm `Axios`?"*. Bảng dưới so sánh sòng phẳng 5 khía cạnh thực tế:',
        ],
        table: {
          headers: ['Tiêu chí', 'Fetch API (Chuẩn gốc)', 'Axios (Thư viện ngoài)', 'XMLHttpRequest (Cũ)'],
          rows: [
            ['Dung lượng thêm vào bundle', '**0 KB** (có sẵn trên Browser & Node 18+)', '~13 KB gzipped', '0 KB (cú pháp callback rườm rà)'],
            ['Lỗi HTTP 4xx / 5xx', '**Không tự reject** (phải check `res.ok`)', 'Tự động reject vào `catch`', 'Tự check `xhr.status`'],
            ['Gửi Cookie Cross-Origin', 'Đặt `credentials: "include"`', 'Đặt `withCredentials: true`', 'Đặt `withCredentials = true`'],
            ['Hủy Request & Timeout', '`AbortController` + `AbortSignal.timeout(ms)`', 'Hỗ trợ `signal` và thuộc tính `timeout`', '`xhr.abort()` và `xhr.timeout`'],
            ['Theo dõi tiến độ Upload (%)', 'Hạn chế (cần Upload Streams phức tạp)', '**Rất dễ** (`onUploadProgress`)', '**Hỗ trợ gốc** (`xhr.upload.onprogress`)'],
          ],
        },
      },
      {
        heading: '4. Tránh "Thác nước mạng" (Request Waterfall) bằng `Promise.all` và `Promise.allSettled`',
        paragraphs: [
          'Một sai lầm cực kỳ phổ biến của người mới dùng `async/await` là viết nối đuôi nhau 3 lệnh `await` cho 3 API hoàn toàn không phụ thuộc nhau. Nếu mỗi API mất 300 ms, viết nối đuôi tốn `300 + 300 + 300 = 900 ms`, trong khi bắn song song chỉ tốn đúng **300 ms**!',
          'Hãy nhớ phân biệt 2 công cụ: dùng **`Promise.all`** khi tất cả dữ liệu đều bắt buộc phải có đủ mới vẽ được trang (1 cái lỗi là hủy hết); dùng **`Promise.allSettled`** cho trang Dashboard gồm nhiều khối độc lập (khối thông báo lỗi thì khối đơn hàng và số dư vẫn hiện bình thường).',
        ],
        code: {
          language: 'typescript',
          caption: 'So sánh Waterfall (chậm 1000 ms) vs Song song an toàn với Promise.allSettled (400 ms)',
          content: `// ❌ CHẬM (Waterfall - 1000 ms): chờ từng API xong mới gọi API tiếp
const user = await fetchJson('/api/me');       // 300 ms
const orders = await fetchJson('/api/orders'); // +400 ms
const notifs = await fetchJson('/api/notifs'); // +300 ms

// ✅ NHANH & BỀN BỈ (Song song - 400 ms): 1 API lỗi không sập cả trang
const [userRes, ordersRes, notifsRes] = await Promise.allSettled([
  fetchJson('/api/me'),
  fetchJson('/api/orders'),
  fetchJson('/api/notifs'),
]);
if (ordersRes.status === 'fulfilled') renderOrders(ordersRes.value);
if (notifsRes.status === 'rejected') renderNotifFallback();`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Quên `encodeURIComponent()` / `URLSearchParams` khi ghép Query String',
        scenario: 'Người dùng tìm kiếm từ khóa `"C++ & C#"` và code ghép chuỗi trực tiếp: `fetch("/api/search?q=" + keyword)`.',
        impact: 'Dấu `&` bị hiểu là bắt đầu tham số mới, dấu `+` bị biến thành khoảng trắng, dấu `#` cắt cụt toàn bộ phần sau URL — Backend nhận được `"C  "` thay vì `"C++ & C#"`!',
        mitigation: 'Tuyệt đối không cộng chuỗi thủ công; luôn dùng `new URLSearchParams({ q: keyword })` hoặc `encodeURIComponent(keyword)`.',
      },
      {
        title: 'Bấm nút "Thanh toán" liên tục khi mạng chậm (Double Submit)',
        scenario: 'Mạng 4G lag 2 giây khiến khách tưởng nút chưa ăn, bấm "Đặt hàng" 3 lần liên tiếp → trình duyệt gửi 3 request `POST /api/orders` song song.',
        impact: 'Nếu cả Frontend lẫn Backend không phòng thủ, khách bị tạo 3 đơn hàng trùng hệt nhau và bị trừ tiền ví 3 lần!',
        mitigation: 'Frontend khóa ngay nút (`disabled={isSubmitting}`) trong lúc chờ phản hồi và gắn thêm header `Idempotency-Key` (UUID tạo sẵn cho mỗi phiên đặt hàng) để Backend đảm bảo chỉ tạo đúng 1 đơn.',
      },
      {
        title: 'Gọi `res.json()` trên phản hồi `204 No Content` hoặc trang lỗi HTML 502 của Nginx',
        scenario: 'Endpoint `DELETE /api/cart/5` thành công trả về `204 No Content` (body rỗng), hoặc khi server quá tải Nginx trả về trang HTML `502 Bad Gateway`, nhưng Frontend gọi thẳng `await res.json()`.',
        impact: 'Ứng dụng ném lỗi `SyntaxError: Unexpected end of JSON input` hoặc `Unexpected token <`, hiển thị thông báo lỗi kỹ thuật khó hiểu cho khách hàng dù thao tác xóa đã thành công!',
        mitigation: 'Kiểm tra `if (!res.ok)` trước, sau đó kiểm tra `if (res.status === 204)` hoặc kiểm tra header `res.headers.get("content-type")?.includes("application/json")` trước khi gọi `res.json()`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Gọi 3 API độc lập nhau trên trang Dashboard',
        junior: 'Viết 3 dòng `await` nối đuôi nhau (`await getUser()`, rồi `await getOrders()`, rồi `await getNotifs()`) — tạo thác nước mạng tốn 1000 ms và chỉ cần 1 API lỗi là sập trắng cả Dashboard.',
        senior: 'Bắn song song bằng `Promise.allSettled([getUser(), getOrders(), getNotifs()])` — tổng thời gian chỉ bằng API chậm nhất (400 ms), và nếu widget thông báo lỗi thì các widget khác vẫn hiển thị bình thường.',
      },
      {
        topic: 'Gọi `fetch` trong React `useEffect` khi đổi ID sản phẩm',
        junior: 'Không dọn dẹp request cũ — khi khách bấm nhanh từ sản phẩm A sang sản phẩm B, đôi khi dữ liệu sản phẩm A về chậm hơn đè lên màn hình sản phẩm B.',
        senior: 'Luôn tạo `const ac = new AbortController()` trong `useEffect` và `return () => ac.abort()` ở hàm cleanup (hoặc dùng TanStack Query / SWR quản lý cache, dedupe và hủy request tự động).',
      },
      {
        topic: 'Phân biệt Debounce và Throttle cho sự kiện người dùng',
        junior: 'Dùng Debounce cho mọi thứ, kể cả thanh cuộn tải thêm (infinite scroll) khiến người dùng cuộn mãi đến khi dừng hẳn mới chịu tải.',
        senior: 'Hiểu đúng bản chất: **Debounce** (chờ ngừng hẳn mới gọi) dành cho ô tìm kiếm và kiểm tra trùng username; **Throttle** (gọi tối đa 1 lần mỗi X ms) dành cho cuộn trang (scroll), kéo thả (drag) và đổi kích thước cửa sổ (resize).',
      },
    ],
    myths: [
      {
        myth: 'Dùng `async/await` biến JavaScript thành đa luồng (multi-threaded) chạy song song trên nhiều nhân CPU.',
        truth:
          'JavaScript trong trình duyệt vẫn chạy trên **1 luồng chính duy nhất**. `async/await` chỉ là cú pháp dễ đọc cho `Promise` và **Event Loop**: khi gặp `await fetch()`, JS giao việc chờ mạng cho nhân mạng của trình duyệt rồi đi vẽ giao diện khác; khi mạng xong mới đẩy phần tiếp theo vào Microtask Queue để chạy.',
      },
      {
        myth: 'Chỉ cần truyền `body: JSON.stringify(data)` vào `fetch()` mà không đặt `Content-Type` thì server vẫn tự hiểu là JSON.',
        truth:
          'Sai! Nếu bạn quên `"Content-Type": "application/json"`, trình duyệt mặc định gửi `Content-Type: text/plain;charset=UTF-8`. Nhiều backend framework (như `express.json()` của Node.js hay Spring Boot) sẽ bỏ qua không parse thân request khiến `req.body` bị `undefined` hoặc trả `415 Unsupported Media Type`!',
      },
      {
        myth: 'Chỉ cần bọc `try { await fetch(...) } catch (e) {}` là bắt được mọi lỗi API kể cả 401, 404, 500.',
        truth:
          'Không! `fetch()` chỉ nhảy vào `catch` khi gặp lỗi mạng, CORS hoặc bị hủy (`AbortError`). Mọi phản hồi HTTP 4xx/5xx đều không tự ném lỗi — bạn bắt buộc phải kiểm tra `if (!res.ok)` và chủ động `throw`.',
      },
    ],
    references: [
      { label: 'MDN — Using the Fetch API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch' },
      { label: 'MDN — AbortController & AbortSignal.timeout()', url: 'https://developer.mozilla.org/en-US/docs/Web/API/AbortController' },
      { label: 'WHATWG — Fetch Living Standard', url: 'https://fetch.spec.whatwg.org/' },
    ],
  },
  realWorld: [
    {
      app: 'Shopee / Tiki',
      tag: 'Ô tìm kiếm gợi ý',
      title: 'Gõ "tai nghe bluetooth" chỉ tốn 2–3 API call thay vì 18 call',
      story:
        'Khi bạn gõ liên tục vào thanh tìm kiếm Shopee, hệ thống áp dụng **debounce ~250–300 ms** kết hợp hủy request trước đó bằng `AbortController`. Nếu mỗi lần gõ 1 phím đều bắn truy vấn thẳng vào cụm Elasticsearch (18 phím = 18 query nhân cho hàng triệu người mua trong ngày sale 11.11), hạ tầng tìm kiếm sẽ sập ngay lập tức do bão request.',
      takeaway: 'Debounce là kỹ thuật chỉ 5 dòng code ở Frontend nhưng tiết kiệm hàng trăm triệu đồng chi phí server mỗi tháng.',
    },
    {
      app: 'Zalo Web / Facebook Messenger',
      tag: 'Chống gửi trùng & Optimistic UI',
      title: 'Tin nhắn hiện ngay trong 0 ms và không bao giờ bị gửi nhân đôi khi mạng chập chờn',
      story:
        'Khi bạn bấm gửi tin nhắn trên Zalo Web, giao diện hiện ngay bóng chat ở trạng thái "Đang gửi" (Optimistic UI) trong khi `fetch` gửi request kèm một `clientMessageId` duy nhất ở hậu trường. Nếu mạng 4G rớt giữa chừng và client tự thử gửi lại (retry), máy chủ đối chiếu `clientMessageId` để đảm bảo người nhận chỉ thấy đúng 1 tin nhắn chứ không bị lặp 2–3 lần.',
      takeaway: 'Kết hợp cập nhật UI lạc quan (Optimistic UI), trạng thái chờ rõ ràng và khóa chống trùng (Idempotency) tạo nên cảm giác nhanh mượt vượt trội.',
    },
    {
      app: 'GitHub Web',
      tag: 'Hủy request thừa khi chuyển tab',
      title: 'Chuyển nhanh giữa các tab Code, Issues, Pull Requests mà không bị nhầm dữ liệu',
      story:
        'Trên các kho mã nguồn lớn, người dùng thường bấm liên tục qua nhiều tab hoặc chuyển nhánh nhanh. GitHub gắn `AbortController` cho từng lượt điều hướng: ngay khi người dùng bấm sang tab mới, toàn bộ các yêu cầu `fetch` đang tải dở của tab cũ bị ngắt ngay lập tức — giải phóng băng thông, tiết kiệm kết nối HTTP và loại bỏ hoàn toàn lỗi dữ liệu tab cũ hiển thị đè lên tab mới.',
      takeaway: 'Hủy request không còn cần thiết là thói quen bắt buộc của ứng dụng Single Page App (SPA) chuyên nghiệp.',
    },
  ],
  lab: {
    summary: 'Thực hành trực tiếp trong **Chrome DevTools Console + Network** và **Windows PowerShell (`curl.exe`)** để tận mắt kiểm chứng bẫy `res.ok`, hủy request bằng `AbortController`, đo timeout và so sánh Waterfall vs `Promise.all`.',
    tools: ['Chrome DevTools (Console & Network)', 'Windows PowerShell (curl.exe)'],
    steps: [
      {
        title: 'Kiểm chứng bẫy HTTP 404 không nhảy vào `catch` trong DevTools Console',
        instruction: 'Mở bất kỳ trang web nào trên Chrome → nhấn `F12` → mở tab **Console** → dán và chạy đoạn lệnh sau để gọi một bài viết không tồn tại (404).',
        command: `fetch('https://jsonplaceholder.typicode.com/posts/999999')
  .then((res) => console.log('VÀO THEN! status:', res.status, 'ok:', res.ok))
  .catch((err) => console.error('VÀO CATCH:', err));`,
        expectedOutput: 'VÀO THEN! status: 404 ok: false',
        tip: 'Bạn thấy rõ 404 hoàn toàn KHÔNG rơi vào `catch`! Hãy thử sửa lại bằng cách thêm `if (!res.ok) throw new Error("HTTP " + res.status)` ở dòng `.then`.',
      },
      {
        title: 'Hủy một request đang chạy dở bằng `AbortController` và soi tab Network',
        instruction: 'Mở song song tab **Network** và **Console** trong DevTools → chạy đoạn code dưới đây để gửi yêu cầu tải 5,000 ảnh mẫu rồi hủy ngay lập tức.',
        command: `const ac = new AbortController();
fetch('https://jsonplaceholder.typicode.com/photos', { signal: ac.signal })
  .then((res) => res.json())
  .catch((err) => console.log('Đã hủy êm đẹp — Tên lỗi:', err.name));
ac.abort();`,
        expectedOutput: 'Đã hủy êm đẹp — Tên lỗi: AbortError (Trong tab Network, dòng /photos hiện Status = "(canceled)" màu đỏ)',
        tip: 'Khi thấy `err.name === "AbortError"`, ta chủ động `return` êm đẹp chứ không hiện thông báo lỗi đỏ làm người dùng hoang mang.',
      },
      {
        title: 'Đo tốc độ Waterfall (tuần tự) so với `Promise.all` (song song)',
        instruction: 'Chạy đoạn code dưới đây trong tab **Console** để đo thực tế thời gian gọi 3 API độc lập nối đuôi nhau so với bắn song song cùng lúc.',
        command: `const urls = [1, 2, 3].map((id) => 'https://jsonplaceholder.typicode.com/posts/' + id);
const run = async () => {
  const t1 = performance.now();
  for (const u of urls) { await fetch(u).then((r) => r.json()); }
  console.log('Tuần tự (Waterfall):', Math.round(performance.now() - t1), 'ms');

  const t2 = performance.now();
  await Promise.all(urls.map((u) => fetch(u).then((r) => r.json())));
  console.log('Song song (Promise.all):', Math.round(performance.now() - t2), 'ms');
};
run();`,
        expectedOutput: `Tuần tự (Waterfall): 620 ms
Song song (Promise.all): 215 ms`,
        tip: 'Mạng có độ trễ (RTT) càng cao như 4G di động thì chênh lệch giữa Waterfall và `Promise.all` càng lớn gấp 3–5 lần!',
      },
      {
        title: 'Gửi `POST` JSON chuẩn bằng `curl.exe` trên Windows PowerShell để kiểm tra header',
        instruction: 'Mở Windows PowerShell và dùng `curl.exe` gửi thử một yêu cầu `POST` kèm đúng `Content-Type: application/json` để quan sát phản hồi `201 Created` từ API.',
        command: 'curl.exe -i -X POST https://jsonplaceholder.typicode.com/posts -H "Content-Type: application/json" -d "{\\"title\\":\\"Hoc Fetch\\",\\"body\\":\\"Chuan Production\\",\\"userId\\":1}"',
        expectedOutput: `HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8

{
  "title": "Hoc Fetch",
  "body": "Chuan Production",
  "userId": 1,
  "id": 101
}`,
        tip: 'Trên Windows PowerShell, luôn dùng `curl.exe` (không dùng `curl` trơn vì đó là alias của `Invoke-WebRequest`) và thoát dấu ngoặc kép JSON bằng `\\"`.',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong khối `catch` khi gọi `fetch`, ta nên kiểm tra `if (err.name === "AbortError") return;` thay vì hiện thông báo lỗi đỏ cho người dùng?',
      'Khi nào nên dùng **Throttle** (giới hạn tần suất cố định, ví dụ sự kiện cuộn trang) thay vì **Debounce** (chờ ngừng gõ hẳn)?',
      'Nếu bạn gửi `POST /api/orders` để tạo đơn hàng nhưng mạng bị timeout ở giây thứ 5, liệu có nên tự động retry vô điều kiện mà không có `Idempotency-Key` không? Vì sao?',
    ],
  },
  quiz: [
    {
      id: 'm3-02-q1',
      kind: 'single',
      prompt: 'Khi máy chủ trả về mã lỗi `500 Internal Server Error`, hàm `fetch()` sẽ xử lý Promise như thế nào?',
      options: [
        'Tự động reject Promise kèm lỗi `HTTPResponseError` và nhảy thẳng vào khối `catch`',
        'Vẫn **resolve** bình thường với `res.ok === false` và `res.status === 500`',
        'Tự động thử gửi lại tối đa 3 lần theo cơ chế backoff rồi mới reject nếu vẫn lỗi',
        'Tự động hủy kết nối hiện tại bằng `AbortError` để tránh trình duyệt chờ treo vô hạn',
      ],
      correctIndex: 1,
      explanation: '`fetch()` chỉ reject khi xảy ra lỗi tầng mạng (mất Internet, DNS lỗi, CORS chặn, hoặc bị `abort()`). Mọi phản hồi HTTP dù là 404 hay 500 đều resolve với `res.ok === false`, nên bạn bắt buộc tự kiểm tra `if (!res.ok)`.',
    },
    {
      id: 'm3-02-q2',
      kind: 'incident',
      context: 'Một ứng dụng bán sách có ô tìm kiếm gọi API mỗi khi người dùng gõ. Khách gõ nhanh "harry potter", màn hình chớp hiện đúng sách Harry Potter rồi 0.8 giây sau bỗng biến thành danh sách sách bắt đầu bằng chữ "ha"!',
      prompt: 'Nguyên nhân gốc rễ của sự cố này là gì và cách khắc phục chuẩn nhất?',
      options: [
        'Cơ sở dữ liệu thiếu chỉ mục toàn văn nên câu truy vấn sau cùng bị trả nhầm dữ liệu từ bộ nhớ đệm cũ',
        'Race Condition do request `"ha"` về sau đè kết quả mới; cần `AbortController` và `debounce`',
        'Trình duyệt tự động lưu nhầm phản hồi `"ha"` vào HTTP Cache và ghi đè lên các lần tìm kiếm sau đó',
        'Frontend thiếu header `Content-Type: application/json` khiến phản hồi mới bị bỏ qua không hiển thị',
      ],
      correctIndex: 1,
      explanation: 'Các request bất đồng bộ trên mạng KHÔNG đảm bảo về đúng thứ tự gửi đi. Gọi `controller.abort()` trước khi bắn request mới đảm bảo kết quả cũ không bao giờ ghi đè giao diện.',
    },
    {
      id: 'm3-02-q3',
      kind: 'single',
      prompt: 'Để gửi dữ liệu JSON bằng phương thức `POST` với `fetch()`, cần cấu hình đầy đủ những gì?',
      options: [
        'Chỉ cần truyền thẳng `method: "POST"` và `body: { name: "An" }` vì `fetch` tự chuyển sang chuỗi JSON',
        'Đặt `method: "POST"`, header `"Content-Type": "application/json"` và `body: JSON.stringify(...)`',
        'Gọi `fetch.post(url, { name: "An" })` kèm tùy chọn `responseType: "json"` giống thư viện HTTP khác',
        'Đặt `method: "POST"`, header `"Accept": "application/json"` và gửi trực tiếp đối tượng trong `params`',
      ],
      correctIndex: 1,
      explanation: '`fetch` không tự chuyển Object thành chuỗi JSON cũng không tự đặt header `Content-Type`. Bạn phải gọi `JSON.stringify()` và khai báo rõ `"Content-Type": "application/json"`.',
    },
    {
      id: 'm3-02-q4',
      kind: 'single',
      prompt: 'Tại sao gọi `Promise.all([fetchA(), fetchB()])` nhanh hơn việc viết hai dòng `await fetchA(); await fetchB();` nối đuôi nhau?',
      options: [
        'Vì `Promise.all` tự động gộp hai yêu cầu thành một gói tin HTTP duy nhất để giảm số lần bắt tay TLS',
        'Vì hai request được bắn đi **song song cùng lúc** thay vì chờ A xong hẳn mới gửi B',
        'Vì `Promise.all` tạo thêm luồng CPU nền (Web Worker) để giải mã JSON song song trên nhiều nhân máy',
        'Vì `Promise.all` tự động bỏ qua các request bị lỗi 4xx/5xx và trả ngay kết quả của request nhanh hơn',
      ],
      correctIndex: 1,
      explanation: 'Hai dòng `await` tuần tự tạo ra thác nước mạng (Request Waterfall), tổng thời gian là `T(A) + T(B)`. `Promise.all` bắn song song nên tổng thời gian chỉ còn `max(T(A), T(B))`.',
    },
    {
      id: 'm3-02-q5',
      kind: 'single',
      prompt: 'Tác dụng chính của kỹ thuật `debounce(fn, 300)` trên ô tìm kiếm là gì?',
      options: [
        'Giới hạn hàm gọi API chạy đều đặn đúng 1 lần mỗi 300 ms xuyên suốt thời gian người dùng đang gõ phím',
        'Chỉ gọi API sau khi người dùng ngừng gõ đủ 300 ms, tránh gửi request thừa theo từng ký tự',
        'Tự động lưu kết quả tìm kiếm vào bộ nhớ đệm trong 300 ms để không cần gọi lại cùng một từ khóa cũ',
        'Thiết lập thời gian chờ tối đa 300 ms cho mỗi request và tự hủy bằng `AbortController` nếu quá hạn',
      ],
      correctIndex: 1,
      explanation: 'Mỗi khi người dùng nhấn phím mới trong khoảng 300 ms, bộ đếm thời gian được reset lại; chỉ khi họ dừng tay đủ 300 ms thì 1 request duy nhất mới được bắn đi.',
    },
    {
      id: 'm3-02-q6',
      kind: 'incident',
      context: 'Một sàn thương mại điện tử bị sự cố: khi mạng 4G chậm, khách bấm nút "Xác nhận thanh toán" 3 lần liên tiếp trong 2 giây. Kết quả khách bị tạo 3 đơn hàng giống hệt nhau và bị trừ tiền ví điện tử 3 lần!',
      prompt: 'Cặp biện pháp phòng thủ chuẩn nhất ở Frontend và Backend để triệt tiêu lỗi này là gì?',
      options: [
        'Chỉ cần bọc nút thanh toán bằng `debounce` 5 giây ở Frontend để gom toàn bộ cú bấm đúp thành 1 lần gọi',
        'Frontend khóa nút khi đang gửi, kết hợp gửi `Idempotency-Key` để Backend chống xử lý trùng lặp',
        'Chuyển API thanh toán từ `POST` sang `GET` để trình duyệt và CDN tự động lưu cache chống trừ tiền lặp',
        'Gom các yêu cầu thanh toán bằng `Promise.allSettled` ở Frontend để tự động hủy hai đơn hàng tạo sau',
      ],
      correctIndex: 1,
      explanation: 'Khóa nút ở Frontend ngăn đa số cú bấm đúp vô tình, nhưng không chống được retry mạng hay mở nhiều tab. Gửi kèm `Idempotency-Key` giúp Backend nhận diện yêu cầu trùng lặp và trả về đúng đơn hàng đầu tiên thay vì trừ tiền lần thứ 2.',
    },
  ],
  interview: [
    {
      question: 'Nếu một API chậm bất thường (treo 60 giây không trả lời), mặc định `fetch()` có tự timeout không? Cách đặt timeout sạch sẽ nhất hiện nay là gì?',
      answer:
        'Mặc định `fetch()` KHÔNG có timeout ngắn — nó chờ theo timeout kết nối TCP rất lâu của trình duyệt (có thể kéo dài vài phút). Cách hiện đại và gọn nhất hiện nay là truyền `{ signal: AbortSignal.timeout(5000) }`. Nếu cần vừa hủy thủ công (khi chuyển trang/gõ lại) vừa có timeout, hãy kết hợp bằng `AbortSignal.any([controller.signal, AbortSignal.timeout(5000)])`.',
    },
    {
      question: 'Khi nào nên dùng `Promise.all` và khi nào nên dùng `Promise.allSettled` khi tải dữ liệu Dashboard?',
      answer:
        '`Promise.all` thất bại toàn bộ ngay khi CHỈ 1 request lỗi (fail-fast) — phù hợp khi các dữ liệu bắt buộc phải có đủ mới hiển thị được trang (ví dụ hồ sơ + quyền hạn). `Promise.allSettled` luôn chờ tất cả hoàn thành và trả về mảng trạng thái riêng (`fulfilled` / `rejected`) cho từng request — lý tưởng cho Dashboard gồm nhiều widget độc lập để 1 widget lỗi không kéo sập cả trang.',
    },
    {
      question: 'Tại sao gọi `fetch()` xong phải `await` hai lần (1 lần cho `fetch`, 1 lần cho `res.json()`)?',
      answer:
        'Vì `fetch()` trả về Promise ngay khi trình duyệt nhận xong **HTTP Status và Headers**, lúc phần thân (Body) vẫn có thể đang truyền dưới dạng Stream. Tách làm 2 bước giúp lập trình viên kiểm tra ngay `res.ok`, `res.status`, `Content-Type` để chọn cách đọc phù hợp (`json()`, `text()`, `blob()`, đọc Stream từng phần) hoặc dừng sớm không tốn công giải mã body khi gặp lỗi 4xx/5xx.',
    },
  ],
  deliverable: {
    title: 'Viết hàm tiện ích `fetchJson` có Timeout, Retry thông minh và chống nuốt lỗi 4xx',
    brief: `Thiết kế 1 hàm TypeScript/JavaScript \`fetchJson(url, { timeoutMs, retries, signal })\` đạt chuẩn Production đáp ứng đủ 4 yêu cầu:
1) Kiểm tra \`res.ok\` và phân biệt rõ lỗi client \`4xx\` (KHÔNG retry trừ \`429\`) với lỗi mạng / \`5xx\` (CÓ retry).
2) Kết hợp timeout bằng \`AbortSignal.timeout(timeoutMs)\` với \`signal\` hủy bên ngoài (nếu có).
3) Nếu người dùng chủ động hủy (\`AbortError\`) thì dừng ngay lập tức, tuyệt đối không retry.
4) Áp dụng Exponential Backoff (ví dụ 300 ms → 600 ms → 1200 ms) giữa các lần thử lại.`,
    rubric: [
      '30% Kiểm tra đúng `res.ok`, xử lý an toàn mã `204 No Content` và không retry các lỗi client 4xx (trừ 429 nếu có)',
      '30% Tích hợp đúng `AbortSignal.timeout` + `AbortSignal.any` và không retry nhầm khi gặp `AbortError`',
      '25% Cài đặt đúng Exponential Backoff giữa các lần retry và ném lỗi rõ ràng khi hết lượt thử',
      '15% Code sạch, có type rõ ràng và giải thích ngắn gọn tại sao không nên tự ý retry yêu cầu `POST` không có Idempotency-Key',
    ],
    sampleSolution: `\`\`\`ts
interface FetchJsonOptions {
  timeoutMs?: number;
  retries?: number;
  signal?: AbortSignal;
}

async function fetchJson<T>(url: string, opts: FetchJsonOptions = {}): Promise<T> {
  const { timeoutMs = 5000, retries = 2, signal: userSignal } = opts;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const timeoutSignal = AbortSignal.timeout(timeoutMs);
    const combinedSignal = userSignal
      ? AbortSignal.any([userSignal, timeoutSignal])
      : timeoutSignal;

    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: combinedSignal,
      });

      // Không retry các lỗi từ phía client (400, 401, 403, 404...) trừ 429 Too Many Requests
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        throw Object.assign(new Error(\`Client error HTTP \${res.status}\`), { noRetry: true });
      }
      if (!res.ok) {
        throw new Error(\`Server error HTTP \${res.status}\`);
      }
      if (res.status === 204) return undefined as T;
      return (await res.json()) as T;
    } catch (err: any) {
      // Nếu lỗi 4xx, bị người dùng chủ động hủy, hoặc đã hết lượt thử -> ném lỗi ngay
      if (err.noRetry || userSignal?.aborted || attempt === retries) {
        throw err;
      }
      const backoffMs = 300 * 2 ** attempt; // 300ms -> 600ms -> 1200ms
      await new Promise((r) => setTimeout(r, backoffMs));
    }
  }
  throw new Error('Unreachable');
}
\`\`\`

**Lưu ý kiến trúc:** Hàm trên lý tưởng cho các yêu cầu đọc an toàn (\`GET\`). Chỉ nên bật retry cho \`POST\`/\`PUT\` khi API đã hỗ trợ \`Idempotency-Key\` để tránh tạo trùng đơn hàng hay trừ tiền nhiều lần.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao Frontend đã gọi `ac.abort()` và tab Network báo `(canceled)`, nhưng nhìn log Backend vẫn thấy câu truy vấn Database nặng chạy xong đến hết?',
      expectedPoints: '`ac.abort()` chỉ đóng kết nối HTTP từ phía trình duyệt và báo cho JS bỏ kết quả. Nếu Backend không lắng nghe sự kiện ngắt kết nối (`req.on("close")` trong Node.js hoặc `req.Context().Done()` trong Go) để truyền tín hiệu hủy xuống Database driver, Database vẫn tiếp tục chạy câu query nặng đó cho đến khi xong rồi mới phát hiện không gửi được kết quả về.',
    },
    {
      role: 'Security Lead',
      question: 'Mặc định khi trang `https://shop.vn` gọi `fetch("https://api.shop.vn/me")` (khác subdomain), trình duyệt có tự đính kèm Cookie đăng nhập không? Cần điều kiện gì ở cả 2 phía để gửi an toàn?',
      expectedPoints: 'KHÔNG! Theo chuẩn Fetch hiện đại, mặc định là `credentials: "same-origin"`. Vì `api.shop.vn` khác Origin với `shop.vn`, Frontend bắt buộc phải đặt `credentials: "include"` VÀ Backend bắt buộc trả đúng CORS header `Access-Control-Allow-Credentials: true` cùng `Access-Control-Allow-Origin: https://shop.vn` cụ thể (cấm dấu `*`).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Nếu Backend gặp sự cố chậm (503) và 100,000 người dùng đang mở app đồng loạt tự động retry `fetch()` ngay sau 100 ms không có jitter, hậu quả gì sẽ xảy ra?',
      expectedPoints: 'Sẽ gây ra cơn bão **Retry Storm (Thundering Herd)** làm lượng request nhân lên gấp 3–5 lần ngay đúng lúc server đang hấp hối, khiến hệ thống không thể hồi phục và sập lan truyền. Bắt buộc phải giới hạn số lần retry (2–3 lần), dùng **Exponential Backoff + Random Jitter**, tôn trọng header `Retry-After` từ server và chỉ retry trên thao tác idempotent.',
    },
  ],
};
