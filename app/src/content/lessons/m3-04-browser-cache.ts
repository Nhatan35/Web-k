import type { Lesson } from '../../types';

export const m3_04_browser_cache: Lesson = {
  slug: 'm3-04-browser-cache',
  module: 3,
  order: 4,
  code: '3.4',
  title: 'Cache của trình duyệt',
  subtitle: 'Hiểu tận gốc Cache-Control (max-age, no-cache, no-store, immutable), ETag/If-None-Match → 304 Not Modified và Cache Busting bằng hash tên file.',
  minutes: 18,
  level: 'intermediate',
  simulator: 'cache-sim',
  outcomes: [
    'Phân biệt chính xác ý nghĩa thật của `no-cache` (vẫn lưu nhưng phải hỏi lại) và `no-store` (cấm lưu hoàn toàn)',
    'Vẽ được luồng xác thực lại (Revalidation) bằng `ETag` ↔ `If-None-Match` trả về `304 Not Modified`',
    'Áp dụng chiến lược vàng cho web hiện đại: `index.html` dùng `no-cache` + file JS/CSS có hash dùng `max-age=31536000, immutable`',
    'Chẩn đoán lỗi kinh điển: "Deploy code mới rồi nhưng khách vẫn thấy bản web cũ!"',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trình duyệt', sublabel: 'Đang mở trang', x: 140, y: 230 },
    { id: 'cache', kind: 'cache', label: 'Browser Cache', sublabel: 'Memory / Disk Cache', x: 460, y: 145 },
    { id: 'cdn', kind: 'cdn', label: 'CDN Edge', sublabel: 'Shared Cache', x: 460, y: 345 },
    { id: 'server', kind: 'server', label: 'Origin Server', sublabel: 'ETag: "v9a8f"', x: 830, y: 230 },
  ],
  edges: [
    { from: 'browser', to: 'cache', label: 'Tra Cache cục bộ' },
    { from: 'browser', to: 'cdn', label: 'HTTP Request', dashed: true },
    { from: 'cache', to: 'server', label: 'If-None-Match (Revalidate)' },
    { from: 'cdn', to: 'server', label: 'Origin Fetch' },
  ],
  steps: [
    {
      title: 'Vấn đề: Mở 10 trang trên cùng web là tải lại logo & bundle JS 10 lần!',
      shortTitle: 'Không Cache',
      phase: 'problem',
      body: 'Nếu Server không gửi header hướng dẫn cache, mỗi lần người dùng chuyển trang trên Shopee, trình duyệt lại tải lại 2 MB JS, CSS, font và logo y hệt cũ — vừa chậm vừa tốn tiền băng thông server khổng lồ.',
      visibleNodes: ['browser', 'server'],
      highlight: ['browser', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET /app.js (Lần 1, 2, 3...)' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK (Tải lại full 1.2 MB!)' },
      ],
      metrics: { 'Tốc độ': 'Chậm (~600 ms)', 'Băng thông': 'Lãng phí 100%' },
    },
    {
      title: 'Lần 1 (Cache Miss): Server trả file kèm `Cache-Control` & dấu vân tay `ETag`',
      shortTitle: 'Lần 1: Miss',
      phase: 'setup',
      body: 'Server gửi về `Cache-Control: max-age=60` và `ETag: "a1b2c3"` (mã băm nội dung file). Trình duyệt cất ngay file + nhãn hạn sử dụng 60 giây vào **Browser Cache** trên ổ đĩa.',
      visibleNodes: ['browser', 'cache', 'server'],
      highlight: ['cache', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET /style.css' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK (max-age=60, ETag:"a1b2c3")' },
        { from: 'browser', to: 'cache', type: 'event', label: 'Lưu Disk Cache (tươi 60s)' },
      ],
      metrics: { 'Trạng thái': 'Cache Miss → Lưu mới', 'Hạn tươi (Fresh)': '60 giây' },
    },
    {
      title: 'Lần 2 (trong 60s — Fresh): `Cache Hit` 0 mili-giây, không gọi mạng!',
      shortTitle: 'Fresh Hit',
      phase: 'solution',
      body: 'Khách tải lại trang ở giây thứ 25. Vì file vẫn còn hạn (`25s < 60s`), trình duyệt lấy thẳng từ **Disk/Memory Cache** trong `< 2 ms` — **KHÔNG gửi bất kỳ gói tin nào ra Internet**!',
      visibleNodes: ['browser', 'cache'],
      highlight: ['cache'],
      packets: [
        { from: 'browser', to: 'cache', type: 'request', label: 'GET /style.css (25s < 60s)' },
        { from: 'cache', to: 'browser', type: 'response', label: '200 OK (from disk cache — 0 KB mạng!)' },
      ],
      metrics: { 'Thời gian': '~1 ms', 'Dung lượng mạng': '0 byte!' },
    },
    {
      title: 'Lần 3 (hết 60s — Stale): Hỏi lại bằng `If-None-Match` → `304 Not Modified`',
      shortTitle: '304 ETag',
      phase: 'solution',
      body: 'Sang giây thứ 90, file đã hết hạn (stale). Thay vì tải lại mù quáng, trình duyệt gửi `If-None-Match: "a1b2c3"`. Server so thấy file chưa đổi bèn trả **`304 Not Modified` (body rỗng 0 byte)** — báo trình duyệt *"Dùng tiếp bản cũ thêm 60s đi!"*.',
      visibleNodes: ['browser', 'cache', 'server'],
      highlight: ['cache', 'server'],
      packets: [
        { from: 'cache', to: 'server', type: 'request', label: 'If-None-Match: "a1b2c3"' },
        { from: 'server', to: 'cache', type: 'response', label: '304 Not Modified (0 byte body!)' },
        { from: 'cache', to: 'browser', type: 'response', label: 'Tái sử dụng bản lưu sẵn' },
      ],
      metrics: { 'Mã trạng thái': '304 Not Modified', 'Tiết kiệm': '~99% băng thông' },
    },
    {
      title: 'Chiến lược vàng: `Cache Busting` (Hash tên file) + `immutable` 1 năm!',
      shortTitle: 'Hash + 1 năm',
      phase: 'solution',
      body: 'Công cụ build (Vite/Webpack) gắn mã băm nội dung vào tên file: `app.9f82a1.js` kèm `Cache-Control: public, max-age=31536000, immutable`. Riêng `index.html` luôn giữ tên cố định với `Cache-Control: no-cache` để luôn trỏ tới tên file hash mới nhất!',
      visibleNodes: ['browser', 'cache', 'cdn', 'server'],
      highlight: ['cdn', 'cache'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'index.html (no-cache → kiểm tra bản mới)' },
        { from: 'browser', to: 'cdn', type: 'response', label: 'app.9f82a1.js (cache 1 năm, immutable!)' },
      ],
      metrics: { 'index.html': 'no-cache (luôn mới)', 'JS/CSS có hash': 'max-age=1 năm + immutable' },
    },
    {
      title: 'Tóm tắt: Phân biệt `no-cache` vs `no-store` & `private` vs `public`',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Dữ liệu nhạy cảm (số dư ngân hàng, hồ sơ y tế) bắt buộc dùng `Cache-Control: no-store` (cấm lưu ở mọi nơi). API cá nhân hóa dùng `private`, còn tài nguyên tĩnh cho mọi người dùng `public`.',
      visibleNodes: ['browser', 'cache', 'cdn', 'server'],
      packets: [
        { from: 'server', to: 'browser', type: 'response', label: 'no-store (Ngân hàng) • immutable (Assets)' },
      ],
      metrics: { 'Thử ngay': 'Cache Simulator ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Request nhanh nhất thế giới là **request không bao giờ phải gửi qua mạng**. HTTP Caching là vũ khí tối thượng giúp website tải gần như tức thì, đồng thời giảm 70–95% tải cho máy chủ gốc và CDN.',
    beginnerAnalogy: {
      headline: 'HTTP Cache giống như mua sữa hộp về cất tủ lạnh và gọi điện hỏi cửa hàng xem có công thức mới không!',
      story:
        '- **`max-age=604800` (Fresh)**: Hộp sữa in hạn sử dụng 7 ngày. Trong 7 ngày đó, mỗi sáng muốn uống bạn mở thẳng tủ lạnh nhà mình (`Browser Cache`) ra uống ngay trong 2 giây — không cần chạy xe ra siêu thị (`Origin Server`).\n- **`ETag` + `If-None-Match` → `304`**: Giả sử bạn giữ cuốn Menu quán ăn có in mã phiên bản `v5` (`ETag: "v5"`). Hết hạn tươi, bạn chỉ nhắn tin hỏi quán *"Quán ơi, menu vẫn là bản `v5` đúng không?"*. Quán đáp *"Đúng rồi (`304 Not Modified`)!"* — đỡ tốn công in và ship lại cả cuốn menu dày cộp!\n- **Cache Busting (`app.8a3f.js` + `immutable`)**: Khi quán ra món mới, họ đổi hẳn tên sách thành `Menu-2026-v6.pdf` thay vì sửa lén vào file `Menu.pdf` cũ. Khách chỉ cần hỏi tờ bìa `index.html` xem hôm nay đọc quyển tên gì, còn quyển đó cứ giữ mãi trong tủ 1 năm không bao giờ lo lỗi thời!\n- **`no-store`**: Giấy tờ mật chứa mã OTP ngân hàng — đọc xong là đốt ngay, **cấm cất vào tủ lạnh hay photo ở tiệm CDN**!',
      mapping: [
        { realLife: 'Tủ lạnh ở nhà chứa đồ còn hạn sử dụng', techConcept: '`Cache-Control: max-age=...`', meaning: 'Trình duyệt dùng ngay bản lưu cục bộ trong thời gian tươi mà không hỏi server.' },
        { realLife: 'Hỏi quán "Menu vẫn là bản v5 phải không?"', techConcept: '`ETag` ↔ `If-None-Match` → `304`', meaning: 'Xác thực lại nhẹ nhàng; nếu nội dung không đổi, server trả 304 rỗng (0 byte body).' },
        { realLife: 'Đổi hẳn tên file theo mã băm nội dung mới', techConcept: 'Cache Busting (`app.a1b2.js`)', meaning: 'Cho phép cache file JS/CSS suốt 1 năm (`immutable`) mà deploy xong khách có bản mới ngay.' },
        { realLife: 'Mã OTP đọc xong hủy ngay, cấm sao lưu', techConcept: '`Cache-Control: no-store`', meaning: 'Cấm tuyệt đối cả trình duyệt lẫn CDN lưu lại bất kỳ bản sao nào của response.' },
      ],
    },
    sections: [
      {
        heading: 'Giải mã chính xác 6 chỉ thị (Directives) của `Cache-Control` (RFC 9111)',
        paragraphs: [
          'Đây là nơi 80% lập trình viên hay nhầm lẫn nhất (đặc biệt là `no-cache` vs `no-store`):',
        ],
        table: {
          headers: ['Chỉ thị `Cache-Control`', 'Ý nghĩa CHÍNH XÁC theo chuẩn RFC 9111', 'Nên dùng cho tài nguyên nào?'],
          rows: [
            ['`max-age=N`', 'Bản cache tươi trong `N` giây; trong khoảng này không hỏi lại server', 'Ảnh, API bán tĩnh, tài nguyên có tuổi thọ rõ ràng'],
            ['`no-cache`', '**VẪN LƯU** vào cache, nhưng **luôn phải hỏi lại server** (`ETag`/`304`) trước khi dùng!', '`index.html` (luôn cập nhật bản mới nhưng tiết kiệm băng thông nhờ 304)'],
            ['`no-store`', '**CẤM LƯU HOÀN TOÀN** xuống đĩa hay RAM ở mọi tầng (trình duyệt & CDN)', 'Sao kê ngân hàng, thông tin thẻ tín dụng, dữ liệu y tế bí mật'],
            ['`immutable`', 'Khẳng định nội dung URL này **không bao giờ thay đổi** — kể cả bấm F5 Reload cũng khỏi hỏi 304!', 'File JS/CSS/Ảnh đã gắn content hash (`main.8f3c2a.js`)'],
            ['`public` vs `private`', '`public`: CDN/Proxy dùng chung được cache. `private`: chỉ trình duyệt của 1 user được cache', '`private` cho `GET /api/me`; `public` cho sản phẩm/ảnh công khai'],
            ['`stale-while-revalidate=N`', 'Dùng tạm bản cũ ngay lập tức (0 ms) rồi âm thầm tải bản mới ở hậu trường cho lần sau', 'Danh sách tin tức, feed sản phẩm cần tốc độ tức thì'],
          ],
        },
      },
      {
        heading: 'So sánh 2 cơ chế Revalidation: `ETag` vs `Last-Modified`',
        paragraphs: [
          'Khi bản cache hết hạn tươi (`stale`), trình duyệt dùng 1 trong 2 cặp header sau để hỏi server xem tài nguyên có thay đổi không:',
        ],
        table: {
          headers: ['Tiêu chí', '`ETag` ↔ `If-None-Match`', '`Last-Modified` ↔ `If-Modified-Since`'],
          rows: [
            ['Cách nhận diện thay đổi', 'Dựa trên mã băm nội dung (ví dụ `"W/8a9f2c"`)', 'Dựa trên mốc thời gian sửa file gần nhất (độ chính xác **1 giây**)'],
            ['Độ chính xác', '**Rất cao** — sửa 1 byte trong 1 ms cũng đổi ETag', 'Thấp hơn — sửa 2 lần trong cùng 1 giây dễ bị bỏ sót'],
            ['Khi nào ưu tiên?', 'Mặc định cho hầu hết API và tài nguyên hiện đại', 'Tài nguyên tĩnh đơn giản trên máy chủ file hoặc dùng làm dự phòng cùng ETag'],
          ],
        },
        code: {
          language: 'http',
          caption: 'Bộ 3 cấu hình Cache chuẩn mực cho một Single Page App (Vite/React/Next.js)',
          content: `# 1. Tệp HTML gốc (Tên cố định → phải kiểm tra bản mới mỗi lần)
GET /index.html
Cache-Control: no-cache
ETag: "html-v42"

# 2. Tệp JS/CSS có mã băm nội dung (Đổi code = đổi tên file → Cache vĩnh viễn 1 năm!)
GET /assets/index-9f82a1c4.js
Cache-Control: public, max-age=31536000, immutable

# 3. API chứa dữ liệu tài chính nhạy cảm
GET /api/v1/bank-balance
Cache-Control: no-store`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa "Cache Poisoning / Lộ dữ liệu người khác" vì quên `private` trước CDN',
        scenario: 'Endpoint `GET /api/profile` trả về tên, SĐT và địa chỉ của người đang đăng nhập, nhưng dev cấu hình nhầm `Cache-Control: public, max-age=300` phía sau Cloudflare CDN.',
        impact: 'Anh An mở trang → CDN lưu hồ sơ anh An vào bộ nhớ dùng chung. 10 giây sau chị Bình mở `/api/profile` → CDN trả thẳng hồ sơ anh An cho chị Bình! Sự cố lộ dữ liệu cá nhân cực kỳ nghiêm trọng!',
        mitigation: 'Mọi response phụ thuộc Cookie / `Authorization` BẮT BUỘC phải đặt `Cache-Control: private, no-store` (hoặc `private, max-age=...`) và không bao giờ bật cache CDN trên endpoint có xác thực.',
      },
      {
        title: 'Deploy bản vá lỗi khẩn cấp nhưng khách hàng vẫn bị kẹt bản JS lỗi suốt 30 ngày!',
        scenario: 'File tên cố định `/app.js` (không có mã hash) được đặt `Cache-Control: max-age=2592000` (30 ngày).',
        impact: 'Dù bạn đã sửa bug và deploy file `/app.js` mới lên server, trình duyệt của khách hàng vẫn thấy bản cũ còn tươi suốt 30 ngày nên **không thèm gửi request nào lên server** — server không có cách nào ép xóa cache từ xa!',
        mitigation: 'TUYỆT ĐỐI không đặt `max-age` dài cho file không có hash tên file. Luôn bật content hashing (`app.[contenthash].js`) và giữ `index.html` ở chế độ `no-cache`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Khắc phục lỗi khách hàng không thấy giao diện mới sau khi deploy',
        junior: 'Nhắn lên nhóm Zalo hỗ trợ khách hàng: *"Anh chị vui lòng bấm `Ctrl + Shift + R` hoặc xóa lịch sử trình duyệt giúp em nhé!"*',
        senior: 'Thiết lập pipeline chuẩn ngay từ đầu: `index.html` trả `Cache-Control: no-cache`, còn toàn bộ JS/CSS/font xuất ra kèm `[contenthash]` với `max-age=31536000, immutable`. Khách mở lại web là nhận ngay bản mới tự động 100%, không cần F5 cứng.',
      },
      {
        topic: 'Hiểu `Cache-Control: no-cache`',
        junior: 'Tưởng `no-cache` nghĩa là "trình duyệt không lưu gì cả" rồi dùng nó cho dữ liệu mật hoặc phàn nàn vì thấy file vẫn nằm trong Disk Cache.',
        senior: 'Hiểu chính xác `no-cache` = **"lưu nhưng luôn phải revalidate (ETag/304)"**; còn muốn cấm lưu hoàn toàn thì phải dùng `no-store`.',
      },
    ],
    myths: [
      {
        myth: '`Cache-Control: no-cache` có nghĩa là trình duyệt không được phép lưu file vào bộ nhớ cache.',
        truth:
          'Đây là tên gọi dễ gây hiểu nhầm nhất lịch sử HTTP! `no-cache` thực chất có nghĩa là **"không được tự ý dùng bản cache mà chưa hỏi lại server"** (tức là vẫn lưu để dùng lại nếu server đáp `304 Not Modified`). Chỉ thị cấm lưu thực sự là **`no-store`**.',
      },
      {
        myth: 'Đặt `Cache-Control: max-age=0` và `no-cache` luôn giống hệt nhau trong mọi tình huống.',
        truth:
          'Gần giống nhau, nhưng khi mất mạng hoặc cấu hình cho phép dùng bản cũ (`stale-if-error`), `max-age=0` đôi khi vẫn có thể trả bản cũ nếu không có `must-revalidate`, còn `no-cache` yêu cầu nghiêm ngặt hơn về việc xác thực lại.',
      },
    ],
    references: [
      { label: 'RFC 9111 — HTTP Caching (Chuẩn mới nhất thay RFC 7234)', url: 'https://httpwg.org/specs/rfc9111.html' },
      { label: 'MDN — HTTP Caching', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching' },
      { label: 'web.dev — HTTP Cache best practices', url: 'https://web.dev/articles/http-cache' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Tiki / YouTube',
      tag: 'Tiết kiệm hàng Terabyte băng thông',
      title: 'Cách các trang triệu lượt truy cập phục vụ ảnh & JS gần như miễn phí',
      story:
        'Mọi tệp bundle JavaScript và ảnh sản phẩm trên Tiki/Shopee đều được gắn mã hash duy nhất trên URL và gán header `Cache-Control: public, max-age=31536000, immutable`. Khi khách quay lại mua sắm ngày hôm sau, 95% tài nguyên tĩnh được lấy thẳng từ Disk Cache trên máy khách trong 1 ms mà không chạm tới CDN hay Origin Server.',
      takeaway: 'Tách biệt tài nguyên bất biến (hash + 1 năm) với điểm vào `index.html` (`no-cache`) là tiêu chuẩn công nghiệp cho mọi web app hiện đại.',
    },
  ],
  lab: {
    folderPath: 'labs/m3-04-etag-cache',
    summary: 'Tương tác với bộ mô phỏng **Cache Simulator** ở Tab ④ để xem trực tiếp Cache Miss → Fresh Hit → 304 Revalidation, sau đó tự kiểm tra header `Cache-Control` và `ETag` trong Chrome DevTools.',
    tools: ['Cache Simulator', 'Chrome DevTools (Network)'],
    steps: [
      {
        title: 'Chạy 3 chu kỳ thời gian trên Cache Simulator',
        instruction: 'Gửi request lần 1 (nhận `200 OK` + `ETag`), gửi lần 2 khi còn hạn `max-age` (nhận `from cache` 0 ms), rồi tua thời gian quá hạn và gửi lần 3 để quan sát gói `If-None-Match` nhận `304 Not Modified`.',
      },
      {
        title: 'Soi cột Size trong Chrome DevTools Network',
        instruction: 'Mở một trang bất kỳ (ví dụ `github.com`), đảm bảo **BỎ tích** ô "Disable cache" trong tab Network, rồi tải lại trang (`F5`). Nhìn cột **Size** và **Status**.',
        expectedOutput: 'Nhiều file JS/CSS hiển thị `(disk cache)` hoặc `(memory cache)` màu xám với thời gian ~0–2 ms; file HTML hoặc API có thể hiển thị mã `304`.',
        tip: 'Nhớ rằng khi DevTools mở và ô "Disable cache" đang tích, Chrome sẽ tự gắn `Cache-Control: no-cache` cho mọi request để tiện lập trình!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong Chrome DevTools có cả `(memory cache)` và `(disk cache)`? Hai loại này khác nhau thế nào khi bạn đóng tab rồi mở lại?',
      'Nếu một ứng dụng có 2 máy chủ web đứng sau Load Balancer nhưng sinh `ETag` dựa trên inode file cục bộ của từng máy, chuyện gì sẽ xảy ra với mã `304`?',
    ],
  },
  quiz: [
    {
      id: 'm3-04-q1',
      kind: 'single',
      prompt: 'Chỉ thị `Cache-Control` nào BẮT BUỘC dùng cho phản hồi chứa sao kê tài khoản ngân hàng để cấm tuyệt đối trình duyệt và CDN lưu lại?',
      options: [
        '`Cache-Control: no-cache`',
        '`Cache-Control: no-store`',
        '`Cache-Control: max-age=0`',
        '`Cache-Control: immutable`',
      ],
      correctIndex: 1,
      explanation: '`no-store` cấm lưu trữ hoàn toàn ở mọi tầng cache. Ngược lại `no-cache` và `max-age=0` vẫn cho phép lưu bản sao xuống đĩa!',
    },
    {
      id: 'm3-04-q2',
      kind: 'single',
      prompt: 'Khi bản cache hết hạn (`stale`), trình duyệt gửi header `If-None-Match: "v5"` lên server. Nếu file trên server vẫn có `ETag: "v5"`, server sẽ trả về gì?',
      options: [
        '`200 OK` kèm lại toàn bộ file',
        '`304 Not Modified` với phần body rỗng (0 byte) để trình duyệt dùng tiếp bản lưu sẵn',
        '`404 Not Found`',
        '`503 Service Unavailable`',
      ],
      correctIndex: 1,
      explanation: '`304 Not Modified` thông báo tài nguyên chưa hề thay đổi nên không cần tải lại phần thân dữ liệu, tiết kiệm tối đa băng thông.',
    },
    {
      id: 'm3-04-q3',
      kind: 'incident',
      context: 'Đội Frontend vừa deploy tính năng mới nhưng file `/bundle.js` (không đổi tên) có `Cache-Control: public, max-age=2592000` (30 ngày). Hàng nghìn khách hàng báo vẫn bị lỗi cũ và nút mới không xuất hiện.',
      prompt: 'Cách thiết kế triệt để để vừa cache lâu siêu nhanh, vừa cập nhật tức thì mỗi lần deploy là gì?',
      options: [
        'Tắt hoàn toàn cache (`no-store`) cho toàn bộ JS, CSS và ảnh trên website',
        'Gắn mã hash nội dung vào tên file (`bundle.7a3c9e.js`) kèm `max-age=31536000, immutable`, và đặt `Cache-Control: no-cache` cho `index.html`',
        'Yêu cầu tất cả người dùng tự bấm `Ctrl + F5` mỗi tuần',
        'Đổi sang dùng `Last-Modified` thay cho `ETag`',
      ],
      correctIndex: 1,
      explanation: 'Cache Busting bằng content hash đảm bảo mỗi lần sửa code sẽ tạo ra URL hoàn toàn mới; `index.html` dùng `no-cache` sẽ luôn trỏ ngay đến URL mới nhất.',
    },
    {
      id: 'm3-04-q4',
      kind: 'single',
      prompt: 'Tác dụng thực sự của `Cache-Control: no-cache` là gì?',
      options: [
        'Cấm trình duyệt lưu file xuống ổ đĩa',
        'Vẫn lưu file vào cache, nhưng bắt buộc phải hỏi lại server (revalidate qua `ETag`/`Last-Modified`) trước khi sử dụng',
        'Xóa toàn bộ Cookie của trang web',
        'Chỉ cho phép cache trên CDN, không cho cache trên trình duyệt',
      ],
      correctIndex: 1,
      explanation: '`no-cache` = "lưu được, nhưng đừng tin mù quáng — hãy xác thực lại với server trước mỗi lần dùng".',
    },
    {
      id: 'm3-04-q5',
      kind: 'single',
      prompt: 'Tại sao API `GET /api/my-orders` (chứa đơn hàng riêng của từng người) tuyệt đối KHÔNG được gắn `Cache-Control: public, max-age=60` nếu phía trước có CDN?',
      options: [
        'Vì CDN không hỗ trợ định dạng JSON',
        'Vì `public` cho phép CDN (Shared Cache) lưu lại đơn hàng của người dùng A và trả nhầm cho người dùng B!',
        'Vì `public` làm giảm tốc độ mạng',
        'Vì trình duyệt sẽ chặn lỗi CORS',
      ],
      correctIndex: 1,
      explanation: 'Shared Cache như CDN phục vụ chung cho hàng triệu người dùng; dữ liệu cá nhân hóa bắt buộc phải dùng `private` hoặc `no-store`.',
    },
  ],
  interview: [
    {
      question: 'Giải thích cơ chế hoạt động của `Cache-Control: max-age=60, stale-while-revalidate=300` trong thực tế.',
      answer:
        'Trong 0–60 giây đầu: bản cache còn tươi (fresh), trả ngay tức thì không gọi mạng. Từ giây 61 đến 360 (trong cửa sổ 300s `stale-while-revalidate`): trình duyệt/CDN VẪN trả ngay bản cũ cho người dùng trong 0 ms (không bắt họ chờ!), đồng thời âm thầm gửi 1 request nền lên Origin để làm mới bản cache cho lượt truy cập tiếp theo. Quá 360 giây mới buộc phải chờ tải đồng bộ từ Origin.',
    },
    {
      question: 'Sự khác biệt giữa Strong ETag (`"abc123"`) và Weak ETag (`W/"abc123"`) là gì?',
      answer:
        'Strong ETag đảm bảo 2 phiên bản giống nhau từng byte một (byte-for-byte identical), bắt buộc dùng cho tải tiếp từng đoạn (`Range` request). Weak ETag (`W/...`) cho biết 2 bản tương đương nhau về mặt ngữ nghĩa nội dung dù có thể khác vài byte (ví dụ nén Gzip động hoặc thứ tự header/timestamp không quan trọng).',
    },
  ],
  deliverable: {
    title: 'Lập bảng chính sách `Cache-Control` cho toàn bộ 4 nhóm tài nguyên của một sàn TMĐT',
    brief: `Bạn đang cấu hình Nginx & CDN cho website \`shop.vn\`. Hãy viết chính xác header \`Cache-Control\` (và \`ETag\` / \`Vary\` nếu cần) cho 4 đường dẫn sau kèm giải thích ngắn gọn:
1) \`/\` (\`index.html\`)
2) \`/assets/main.4f9c2a.js\` và \`/assets/logo.8b1e.webp\`
3) \`/api/v1/products?category=phone\` (danh sách sản phẩm chung, chấp nhận trễ tối đa 30 giây)
4) \`/api/v1/wallet/balance\` (số dư ví điện tử cá nhân)`,
    rubric: [
      '25% `index.html` dùng `no-cache` + `ETag` (không dùng `max-age` dài)',
      '25% File có hash dùng `public, max-age=31536000, immutable`',
      '25% API sản phẩm chung dùng `public, max-age=30, stale-while-revalidate=60` (hoặc tương đương hợp lý)',
      '25% API số dư ví dùng `no-store` (và giải thích tránh lộ dữ liệu trên Shared Cache / máy dùng chung)',
    ],
    sampleSolution: `1) **\`/index.html\`**: \`Cache-Control: no-cache\` + \`ETag\` → Luôn kiểm tra server xem có bản deploy mới không; nếu không đổi chỉ tốn 304 (0 byte).
2) **\`/assets/main.4f9c2a.js\`**: \`Cache-Control: public, max-age=31536000, immutable\` → Tên file chứa mã băm nội dung nên cache vĩnh viễn 1 năm trên cả CDN và trình duyệt mà không sợ lỗi thời.
3) **\`/api/v1/products?category=phone\`**: \`Cache-Control: public, max-age=30, stale-while-revalidate=60\` → CDN gánh hầu hết lưu lượng tìm kiếm; người dùng phản hồi tức thì mà dữ liệu vẫn tươi gần thời gian thực.
4) **\`/api/v1/wallet/balance\`**: \`Cache-Control: no-store\` → Dữ liệu tài chính nhạy cảm, tuyệt đối cấm lưu trên trình duyệt lẫn CDN.`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Hệ thống đang dùng 3 server Nginx sau Load Balancer. Tại sao khách hàng gửi `If-None-Match` cho cùng 1 file tĩnh chưa đổi nhưng 2/3 số lần vẫn bị server trả `200 OK` thay vì `304`?',
      expectedPoints: 'Do thuật toán sinh `ETag` mặc định của một số web server dựa vào `inode + mtime + size` trên đĩa cục bộ từng máy. 3 máy chủ dù chứa cùng 1 file nhưng có `inode` khác nhau → sinh ra 3 chuỗi `ETag` khác nhau! Khắc phục bằng cách sinh ETag theo **mã băm nội dung (content hash)** đồng nhất trên mọi node hoặc để CDN thống nhất ETag.',
    },
    {
      role: 'Tech Lead',
      question: 'Khi nào nên dùng `Vary: Accept-Encoding` trên CDN?',
      expectedPoints: 'Khi server nén cùng 1 URL theo nhiều thuật toán khác nhau (Brotli `br`, `gzip`, hoặc không nén) tùy trình duyệt hỗ trợ. Thiếu `Vary: Accept-Encoding` có thể khiến CDN trả gói nén Brotli cho 1 client cũ không giải nén được Brotli!',
    },
  ],
};
