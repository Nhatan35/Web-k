import type { Lesson } from '../../types';

export const m3_04_browser_cache: Lesson = {
  slug: 'm3-04-browser-cache',
  module: 3,
  order: 4,
  code: '3.4',
  title: 'Cache của trình duyệt',
  subtitle: 'Hiểu tận gốc Cache-Control (max-age, no-cache, no-store, immutable), ETag/If-None-Match → 304 Not Modified và Cache Busting bằng hash tên file.',
  minutes: 22,
  level: 'intermediate',
  simulator: 'cache-sim',
  practicalGoal: {
    goal: 'Thiết kế chính sách HTTP Caching chuẩn Production giúp trang web tải gần như tức thì (~1 ms từ cache), tiết kiệm 70–95% băng thông server, deploy bản mới là khách nhận ngay không cần `Ctrl+Shift+R`, và tuyệt đối không làm lộ dữ liệu cá nhân trên CDN.',
    applications: [
      {
        situation: 'Vừa deploy bản vá lỗi Frontend mới nhưng khách hàng gọi lên phàn nàn vẫn thấy lỗi cũ suốt nhiều ngày',
        howYouUseIt: 'Kiểm tra header `Cache-Control` của `index.html` và file JS/CSS: đặt `index.html` là `no-cache` + `ETag`, còn file tĩnh gắn mã hash nội dung (`app.9f82a1.js`) với `public, max-age=31536000, immutable`.',
      },
      {
        situation: 'Hóa đơn băng thông CDN/Origin tăng vọt vì người dùng tải lại 2 MB ảnh, font và JS mỗi khi chuyển trang',
        howYouUseIt: 'Soi tab Network trong DevTools để tìm các tài nguyên thiếu `Cache-Control` hoặc đang trả `200 OK` lặp lại, cấu hình `max-age`, `immutable` và `ETag` để kích hoạt `disk cache` và `304 Not Modified`.',
      },
      {
        situation: 'Rà soát bảo mật cho API trả số dư ví điện tử hoặc hồ sơ cá nhân đi qua Cloudflare CDN',
        howYouUseIt: 'Gắn bắt buộc `Cache-Control: no-store` cho dữ liệu tài chính/nhạy cảm và `private` cho dữ liệu cá nhân hóa để cấm tuyệt đối CDN (Shared Cache) lưu nhầm dữ liệu người A rồi trả cho người B.',
      },
    ],
    usedBy: ['Frontend Developer', 'Backend Developer', 'DevOps / SRE', 'Performance & Security Engineer'],
  },
  outcomes: [
    'Phân biệt chính xác ý nghĩa chuẩn RFC 9111 của `no-cache` (vẫn lưu nhưng phải hỏi lại) và `no-store` (cấm lưu hoàn toàn ở mọi tầng)',
    'Trình bày đầy đủ vòng đời một bản cache: Cache Miss → Fresh Hit (0 byte mạng) → Stale Revalidation (`ETag` ↔ `If-None-Match` → `304 Not Modified`)',
    'Triển khai thành thạo chiến lược Cache Busting chuẩn công nghiệp: `index.html` dùng `no-cache` + tài nguyên gắn content hash dùng `max-age=31536000, immutable`',
    'Phòng tránh các sự cố thực tế: lộ dữ liệu người dùng trên Shared Cache (quên `private`/`no-store`), kẹt bản JS cũ, và hỏng mã `304` trên cụm nhiều máy chủ',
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
      title: 'Vấn đề: Chuyển 10 trang trên cùng web là tải lại logo & file JS y hệt nhau 10 lần!',
      shortTitle: 'Không có Cache',
      phase: 'problem',
      body: 'Nếu máy chủ không trả hướng dẫn cache, mỗi lần người dùng bấm xem 1 sản phẩm khác trên Shopee, trình duyệt phải tải lại 1.5 MB bundle JS, CSS, font và logo y hệt 10 giây trước — vừa tốn 4G của khách, vừa làm trang chậm ~600 ms và đốt cháy hóa đơn băng thông máy chủ!',
      visibleNodes: ['browser', 'server'],
      highlight: ['browser', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET /app.js (Lần 1, 2, 3...)' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK (Tải lại nguyên 1.2 MB!)' },
      ],
      metrics: { 'Tốc độ': 'Chậm (~600 ms)', 'Lãng phí mạng': '100% tải lặp lại' },
    },
    {
      title: 'Lần 1 (`Cache Miss`): Server trả file kèm `Cache-Control` và dấu vân tay `ETag`',
      shortTitle: 'Lần 1: Miss',
      phase: 'setup',
      body: 'Lần đầu tiên truy cập, Browser Cache trống rỗng (Cache Miss). Server trả về file kèm 2 nhãn quan trọng: `Cache-Control: max-age=60` (tươi trong 60 giây) và `ETag: "a1b2c3"` (mã băm nội dung file). Trình duyệt cất ngay file + nhãn hạn sử dụng vào **Browser Cache** trên ổ đĩa.',
      visibleNodes: ['browser', 'cache', 'server'],
      highlight: ['cache', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET /style.css (Lần đầu)' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK (max-age=60, ETag: "a1b2c3")' },
        { from: 'browser', to: 'cache', type: 'event', label: 'Lưu vào Disk Cache (hạn 60s)' },
      ],
      metrics: { 'Trạng thái': 'Cache Miss → Lưu mới', 'Hạn tươi (Fresh)': '60 giây' },
    },
    {
      title: 'Lần 2 (trong 60s — `Fresh`): `Cache Hit` 1 mili-giây, 0 byte ra Internet!',
      shortTitle: 'Fresh Hit',
      phase: 'solution',
      body: 'Khách mở trang tiếp theo ở giây thứ 25. Vì file vẫn còn hạn (`25 s < 60 s`), trình duyệt lấy thẳng từ **Memory Cache / Disk Cache** trên máy khách chỉ trong **~1 ms** — **KHÔNG gửi bất kỳ gói tin nào ra mạng Internet**!',
      callouts: [
        {
          kind: 'good',
          title: 'Request nhanh nhất là request không cần đi qua mạng',
          text: 'Trong tab Network của Chrome DevTools, các tài nguyên lấy thẳng từ Cache sẽ hiện chữ xám `(memory cache)` hoặc `(disk cache)` với dung lượng truyền tải `0 B`.',
        },
      ],
      visibleNodes: ['browser', 'cache'],
      highlight: ['cache'],
      packets: [
        { from: 'browser', to: 'cache', type: 'request', label: 'GET /style.css (25s < 60s → Tươi!)' },
        { from: 'cache', to: 'browser', type: 'response', label: '200 OK (from disk cache — 0 B mạng!)' },
      ],
      metrics: { 'Thời gian': '~1 ms', 'Dung lượng mạng': '0 byte!' },
    },
    {
      title: 'Lần 3 (quá 60s — `Stale`): Hỏi lại bằng `If-None-Match` → `304 Not Modified`',
      shortTitle: '304 ETag',
      phase: 'solution',
      body: 'Sang giây thứ 90, bản lưu đã hết hạn tươi (**stale**). Thay vì tải lại mù quáng cả file lớn, trình duyệt gửi kèm dấu vân tay cũ: `If-None-Match: "a1b2c3"`. Server so thấy nội dung chưa đổi bèn đáp gọn **`304 Not Modified` (body rỗng 0 byte)** — báo trình duyệt *"Dùng tiếp bản cũ thêm 60 giây đi!"*.',
      callouts: [
        {
          kind: 'key',
          title: 'Xác thực lại (Revalidation) chỉ tốn vài trăm byte header',
          text: 'Nếu file thực sự đã bị sửa (ETag mới là `"f9e8d7"`), lúc này server mới gửi mã `200 OK` kèm phần thân nội dung mới.',
        },
      ],
      visibleNodes: ['browser', 'cache', 'server'],
      highlight: ['cache', 'server'],
      packets: [
        { from: 'cache', to: 'server', type: 'request', label: 'GET /style.css + If-None-Match: "a1b2c3"' },
        { from: 'server', to: 'cache', type: 'response', label: '304 Not Modified (0 byte body!)' },
        { from: 'cache', to: 'browser', type: 'response', label: 'Tái sử dụng bản lưu sẵn + làm mới 60s' },
      ],
      metrics: { 'Mã trạng thái': '304 Not Modified', 'Tiết kiệm băng thông': '~99%' },
    },
    {
      title: 'Thảm họa thực tế: Cache `/app.js` 30 ngày → Deploy bản vá nhưng khách kẹt bản lỗi!',
      shortTitle: 'Kẹt bản cũ',
      phase: 'problem',
      body: 'Giả sử bạn đặt `max-age=2592000` (30 ngày) cho file tên cố định `/app.js`. Hôm sau phát hiện lỗi nghiêm trọng, bạn sửa code và deploy file `/app.js` mới lên server. Nhưng trình duyệt khách hàng vẫn thấy bản `/app.js` cũ trong máy còn hạn 29 ngày nên **không thèm hỏi server** — server hoàn toàn bất lực không xóa được cache máy khách!',
      visibleNodes: ['browser', 'cache', 'server'],
      highlight: ['cache'],
      packets: [
        { from: 'browser', to: 'cache', type: 'error', label: 'Vẫn dùng /app.js cũ (còn hạn 29 ngày!)' },
        { from: 'server', to: 'cache', type: 'lost', label: 'Bản vá mới trên Server không được tải về!' },
      ],
      metrics: { 'Hậu quả': 'Khách kẹt bug suốt 30 ngày', 'Không thể': 'Ép xóa Browser Cache từ xa' },
    },
    {
      title: 'Chiến lược vàng: `Cache Busting` (Hash tên file) + `immutable` suốt 1 năm!',
      shortTitle: 'Hash + 1 năm',
      phase: 'solution',
      body: 'Để vừa cache siêu lâu vừa cập nhật tức thì: Vite/Webpack gắn mã băm nội dung vào tên file thành `app.9f82a1.js` kèm `Cache-Control: public, max-age=31536000, immutable` (1 năm). Riêng file điểm vào **`index.html`** giữ tên cố định với **`Cache-Control: no-cache`** để luôn hỏi server xem có tên file hash mới chưa!',
      callouts: [
        {
          kind: 'changed',
          title: 'Khi sửa 1 dòng code và deploy bản mới',
          text: 'Tên file tự đổi thành `app.c4d7e2.js` (URL hoàn toàn mới). Khách tải `index.html` (`no-cache`) → thấy trỏ sang `app.c4d7e2.js` → tải bản mới ngay lập tức, không bao giờ cần `Ctrl+Shift+R`!',
        },
      ],
      visibleNodes: ['browser', 'cache', 'cdn', 'server'],
      highlight: ['cdn', 'cache'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'index.html (no-cache → kiểm tra bản mới)' },
        { from: 'browser', to: 'cdn', type: 'response', label: 'app.9f82a1.js (max-age=1 năm, immutable!)' },
      ],
      metrics: { 'index.html': 'no-cache + ETag', 'JS/CSS có hash': 'max-age=31536000, immutable' },
    },
    {
      title: 'Giải oan cái tên dễ nhầm nhất HTTP: `no-cache` KHÁC HOÀN TOÀN `no-store`!',
      shortTitle: 'no-cache/store',
      phase: 'setup',
      body: 'Rất nhiều lập trình viên đọc chữ `no-cache` rồi tưởng là "cấm lưu cache". Sai! Theo chuẩn RFC 9111: **`no-cache`** nghĩa là *"VẪN ĐƯỢC LƯU vào cache, nhưng luôn phải hỏi lại server (`ETag`/`304`) trước khi dùng"*. Muốn **CẤM LƯU TUYỆT ĐỐI** xuống đĩa lẫn RAM (như sao kê ngân hàng), bắt buộc phải dùng **`no-store`**!',
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng bao giờ dùng `no-cache` cho dữ liệu ngân hàng bí mật!',
          text: 'Vì `no-cache` vẫn ghi bản sao phản hồi xuống Disk Cache của trình duyệt. Dữ liệu tài chính/y tế nhạy cảm bắt buộc phải là `Cache-Control: no-store`.',
        },
      ],
      visibleNodes: ['browser', 'cache', 'server'],
      highlight: ['server', 'cache'],
      packets: [
        { from: 'server', to: 'browser', type: 'response', label: 'no-cache: Lưu + Hỏi 304 mỗi lần' },
        { from: 'server', to: 'browser', type: 'error', label: 'no-store: Cấm lưu ở mọi tầng!' },
      ],
      metrics: { 'no-cache': 'Lưu + luôn revalidate', 'no-store': 'Cấm lưu hoàn toàn' },
    },
    {
      title: 'Bảo mật CDN: Phân biệt `private` (chỉ 1 người) vs `public` (dùng chung toàn CDN)',
      shortTitle: 'Private/Public',
      phase: 'problem',
      body: 'CDN là **Shared Cache** phục vụ chung cho hàng triệu người dùng. Nếu endpoint `GET /api/me` (chứa SĐT, địa chỉ cá nhân) bị gắn nhầm `Cache-Control: public, max-age=300`, CDN sẽ lưu hồ sơ anh An rồi trả thẳng cho chị Bình! Mọi dữ liệu cá nhân hóa bắt buộc dùng **`private`** (hoặc **`no-store`**).',
      visibleNodes: ['browser', 'cdn', 'server'],
      highlight: ['cdn'],
      packets: [
        { from: 'browser', to: 'cdn', type: 'request', label: 'GET /api/me (có Cookie đăng nhập)' },
        { from: 'cdn', to: 'server', type: 'request', label: 'private / no-store → CDN bỏ qua, không cache!' },
        { from: 'server', to: 'browser', type: 'response', label: '200 OK (Chỉ trình duyệt chính chủ nhận)' },
      ],
      metrics: { 'public': 'CDN được cache (ảnh/SP chung)', 'private': 'Chỉ trình duyệt user giữ' },
    },
    {
      title: 'Tóm tắt: Ma trận Cache chuẩn mực cho mọi ứng dụng Web hiện đại',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Chỉ cần nhớ 4 công thức vàng: `index.html` → `no-cache`; JS/CSS/ảnh có content hash → `public, max-age=31536000, immutable`; danh sách công khai → `public, max-age=30, stale-while-revalidate=60`; dữ liệu tài chính/riêng tư → `no-store` (hoặc `private`).',
      visibleNodes: ['browser', 'cache', 'cdn', 'server'],
      highlight: ['cache', 'cdn'],
      packets: [
        { from: 'server', to: 'browser', type: 'response', label: 'no-store (Ví) • no-cache (HTML) • immutable (Assets)' },
      ],
      metrics: { 'Thực hành ngay': 'Cache Simulator ở Tab ④' },
    },
  ],
  theory: {
    intro:
      'Yêu cầu HTTP nhanh nhất thế giới là **yêu cầu không bao giờ phải gửi qua mạng Internet**. Hệ thống HTTP Caching (chuẩn **RFC 9111**) kết hợp giữa Browser Cache (Private Cache) và CDN Edge (Shared Cache) là đòn bẩy quan trọng nhất giúp website phản hồi gần như tức thì (~1 ms) và cắt giảm 70–95% tải máy chủ gốc.',
    beginnerAnalogy: {
      headline: 'HTTP Cache giống như cất sữa tươi trong tủ lạnh nhà mình và gọi điện hỏi siêu thị xem menu có đổi không!',
      story:
        '- **`max-age=604800` (Fresh)**: Hộp sữa ghi hạn sử dụng 7 ngày. Trong 7 ngày đó, mỗi sáng muốn uống bạn chỉ cần mở tủ lạnh ở nhà (**Browser Cache**) lấy ra trong 2 giây — không cần chạy xe ra siêu thị (**Origin Server**).\n- **`ETag` + `If-None-Match` → `304`**: Bạn giữ cuốn Menu quán ăn có in số phiên bản `v5` (`ETag: "v5"`). Quá hạn kiểm tra, bạn nhắn tin hỏi quán: *"Quán ơi, menu vẫn bản `v5` đúng không?"*. Quán đáp *"Đúng rồi (`304 Not Modified`)!"* — khỏi tốn công in và ship lại cả cuốn menu dày cộp!\n- **Cache Busting (`app.8a3f.js` + `immutable`)**: Khi quán đổi món mới, họ in cuốn sách đặt tên hẳn là `Menu-v6.pdf` thay vì lén sửa vào file `Menu.pdf` cũ. Khách chỉ cần hỏi tờ bìa `index.html` xem hôm nay đọc quyển tên gì, còn quyển đó cứ cất tủ 1 năm không bao giờ sợ lỗi thời!\n- **`no-cache` vs `no-store`**: `no-cache` là giữ cuốn menu ở nhà nhưng trước khi gọi món luôn gọi hỏi quán xem giá có đổi chưa; còn `no-store` là tờ giấy in mã OTP ngân hàng — xem xong hủy ngay, **cấm cất vào tủ lạnh hay photo ở tiệm CDN**!\n- **`private` vs `public`**: Khay đồ ăn đặt tên riêng của bạn (`private`) chỉ để trong tủ lạnh nhà bạn; nước lọc miễn phí (`public`) thì để chung ở sảnh (**CDN**) cho cả khu phố dùng chung.',
      mapping: [
        { realLife: 'Tủ lạnh ở nhà chứa đồ còn hạn sử dụng', techConcept: '`Cache-Control: max-age=N`', meaning: 'Trình duyệt dùng ngay bản lưu cục bộ trong `N` giây mà không gửi request qua mạng.' },
        { realLife: 'Hỏi quán "Menu vẫn bản v5 chứ?" → "Đúng!"', techConcept: '`ETag` ↔ `If-None-Match` → `304`', meaning: 'Xác thực lại siêu nhẹ; nếu nội dung không đổi, server trả mã 304 với body 0 byte.' },
        { realLife: 'Đổi hẳn tên file theo mã băm nội dung mới', techConcept: 'Cache Busting (`app.a1b2.js`)', meaning: 'Cho phép cache JS/CSS suốt 1 năm (`immutable`) mà deploy xong khách có bản mới ngay.' },
        { realLife: 'Giữ bản cũ nhưng luôn gọi xác nhận trước khi dùng', techConcept: '`Cache-Control: no-cache`', meaning: 'Vẫn lưu vào cache nhưng bắt buộc revalidate với server trước mỗi lần sử dụng.' },
        { realLife: 'Tờ mã OTP đọc xong hủy ngay, cấm sao lưu', techConcept: '`Cache-Control: no-store`', meaning: 'Cấm tuyệt đối cả trình duyệt lẫn CDN lưu lại bất kỳ bản sao nào của response.' },
      ],
    },
    sections: [
      {
        heading: '1. Giải mã chính xác 7 chỉ thị (Directives) của `Cache-Control` (RFC 9111)',
        paragraphs: [
          'Hầu hết các lỗi cache trên Production (lộ dữ liệu, kẹt bản cũ, cache không ăn) đều bắt nguồn từ việc hiểu nhầm tên gọi của các chỉ thị `Cache-Control`. Hãy nắm chắc bảng chuẩn theo đặc tả **RFC 9111** dưới đây:',
        ],
        table: {
          headers: ['Chỉ thị `Cache-Control`', 'Ý nghĩa CHÍNH XÁC theo RFC 9111', 'Áp dụng cho tài nguyên nào?'],
          rows: [
            ['`max-age=N`', 'Bản cache còn tươi (Fresh) trong `N` giây; trong khoảng này trình duyệt không hỏi lại server', 'Ảnh, API bán tĩnh, tài nguyên có vòng đời rõ ràng'],
            ['`s-maxage=N`', 'Ghi đè `max-age` nhưng **chỉ áp dụng cho Shared Cache (CDN/Proxy)**, không áp dụng cho trình duyệt', 'Muốn CDN cache 10 phút nhưng trình duyệt chỉ cache 1 phút để dễ purge trên CDN'],
            ['`no-cache`', '**VẪN LƯU** vào cache, nhưng **luôn phải hỏi lại server** (`ETag` → `304`) trước khi dùng!', '`index.html` (luôn kiểm tra bản deploy mới, không đổi thì chỉ tốn 304)'],
            ['`no-store`', '**CẤM LƯU HOÀN TOÀN** xuống ổ đĩa hay RAM ở mọi tầng (cả trình duyệt lẫn CDN)', 'Sao kê ngân hàng, số dư ví, thông tin thẻ, hồ sơ y tế'],
            ['`immutable`', 'Khẳng định nội dung URL này **không bao giờ thay đổi** — kể cả bấm F5 Reload cũng khỏi hỏi 304!', 'File JS/CSS/Font/Ảnh đã gắn content hash (`main.8f3c2a.js`)'],
            ['`public` vs `private`', '`public`: CDN/Shared Cache được lưu. `private`: chỉ trình duyệt của đúng 1 user được lưu', '`private` cho `GET /api/me`; `public` cho danh sách sản phẩm chung'],
            ['`stale-while-revalidate=N`', 'Khi vừa hết hạn, trả ngay bản cũ trong 0 ms rồi âm thầm tải bản mới ở hậu trường cho lần sau', 'Trang tin tức, danh mục sản phẩm cần cảm giác phản hồi tức thì'],
          ],
        },
      },
      {
        heading: '2. Cơ chế Revalidation: So sánh `ETag` vs `Last-Modified`',
        paragraphs: [
          'Khi thời gian `max-age` kết thúc (bản lưu chuyển sang trạng thái **stale**) hoặc tài nguyên gắn `no-cache`, trình duyệt không vội tải lại cả file mà thực hiện **Conditional Request (Yêu cầu có điều kiện)** bằng 1 trong 2 cặp header sau:',
        ],
        table: {
          headers: ['Tiêu chí', '`ETag` ↔ `If-None-Match`', '`Last-Modified` ↔ `If-Modified-Since`'],
          rows: [
            ['Cách nhận biết thay đổi', 'Dấu vân tay (mã băm nội dung), ví dụ `"9f8a2c"` hoặc `W/"9f8a2c"`', 'Mốc thời gian sửa file gần nhất (độ chính xác chỉ tới **1 giây**)'],
            ['Độ chính xác', '**Rất cao** — sửa 1 byte trong cùng 1 ms cũng lập tức đổi ETag', 'Thấp hơn — sửa 2 lần trong cùng 1 giây hoặc đồng hồ server lệch dễ sai sót'],
            ['Độ ưu tiên (RFC 9111)', 'Được ưu tiên kiểm tra trước khi có mặt cả hai', 'Dùng làm phương án dự phòng cho file tĩnh đơn giản'],
          ],
        },
        bullets: [
          '**Strong ETag (`"abc123"`)** bảo đảm 2 phiên bản giống hệt nhau từng byte một — bắt buộc dùng cho tải tiếp từng đoạn (`Range` request).',
          '**Weak ETag (`W/"abc123"`)** cho biết 2 bản tương đương nhau về mặt nội dung ngữ nghĩa dù có thể khác vài byte (ví dụ do nén Gzip động hoặc khác thứ tự khoảng trắng).',
        ],
      },
      {
        heading: '3. Các tầng Cache trên trình duyệt: Memory Cache vs Disk Cache & Bộ 3 cấu hình chuẩn',
        paragraphs: [
          'Khi mở tab Network trong Chrome DevTools, bạn sẽ thấy 2 loại cache cục bộ: **Memory Cache** (lưu trên RAM của tab hiện tại — siêu nhanh < 1 ms, chứa ảnh/script vừa dùng, nhưng mất ngay khi đóng tab) và **Disk Cache** (lưu trên ổ cứng SSD — chậm hơn một chút ~2–10 ms nhưng giữ được qua nhiều ngày dù bạn tắt trình duyệt mở lại).',
          'Dưới đây là bộ cấu hình tiêu chuẩn công nghiệp cho một Single Page App (React/Vue/Vite/Next.js) giúp tận dụng tối đa cả Browser Cache lẫn CDN:',
        ],
        code: {
          language: 'http',
          caption: 'Bộ 4 cấu hình Cache-Control chuẩn mực cho Website thương mại điện tử',
          content: `# 1. Tệp HTML điểm vào (Tên cố định -> luôn hỏi lại server bằng ETag)
GET /index.html
Cache-Control: no-cache
ETag: "html-build-20260418"

# 2. Tệp JS / CSS / Font có mã hash nội dung (Cache vĩnh viễn 1 năm!)
GET /assets/index-9f82a1c4.js
Cache-Control: public, max-age=31536000, immutable

# 3. API danh mục sản phẩm chung (CDN gánh tải + phản hồi 0 ms nhờ SWR)
GET /api/v1/products?cat=phone
Cache-Control: public, max-age=30, s-maxage=120, stale-while-revalidate=60
Vary: Accept-Encoding

# 4. API số dư ví / thông tin ngân hàng (Cấm lưu ở mọi tầng)
GET /api/v1/wallet/balance
Cache-Control: no-store`,
        },
      },
      {
        heading: '4. `Cache-Control: stale-while-revalidate` — Bí quyết tải 0 ms mà dữ liệu vẫn mới',
        paragraphs: [
          'Hãy tưởng tượng một trang danh mục sản phẩm cấu hình `Cache-Control: public, max-age=60, stale-while-revalidate=300`. Trong 60 giây đầu, mọi lượt truy cập đều là **Fresh Hit** trả về tức thì. Nếu một khách hàng vào ở giây thứ 90 (trong cửa sổ 300 giây sau khi hết hạn), thay vì bắt khách chờ 400 ms đợi Origin Server tính toán lại, trình duyệt/CDN **trả ngay bản cũ trong 0 ms** rồi âm thầm gửi 1 request nền lên Origin để cập nhật bản mới cho những người vào sau!',
          'Cơ chế này tách rời **độ trễ cảm nhận của người dùng** khỏi **tần suất làm mới dữ liệu**, nên được rất nhiều trang báo, mạng xã hội và hệ thống Next.js (ISR) áp dụng rộng rãi.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Thảm họa lộ dữ liệu cá nhân trên Shared Cache (CDN) vì quên `private`/`no-store`',
        scenario: 'Endpoint `GET /api/profile` trả về họ tên, SĐT và địa chỉ nhận hàng của người đang đăng nhập, nhưng Backend cấu hình nhầm `Cache-Control: public, max-age=300` phía sau Cloudflare CDN.',
        impact: 'Anh An mở trang → CDN lưu hồ sơ anh An vào bộ nhớ dùng chung. 15 giây sau chị Bình mở `/api/profile` → CDN trả thẳng hồ sơ anh An cho chị Bình! Đây là sự cố Web Cache Deception / lộ dữ liệu cá nhân cực kỳ nghiêm trọng.',
        mitigation: 'Mọi response phụ thuộc Cookie hoặc `Authorization` BẮT BUỘC phải đặt `Cache-Control: no-store` (dữ liệu tài chính/nhạy cảm) hoặc `private` (dữ liệu cá nhân không quá nhạy cảm), và thiết lập quy tắc CDN tuyệt đối không cache các đường dẫn xác thực.',
      },
      {
        title: 'Deploy bản vá lỗi khẩn cấp nhưng khách hàng bị kẹt bản JS lỗi suốt 30 ngày!',
        scenario: 'File tên cố định `/bundle.js` (không gắn hash) được đặt `Cache-Control: public, max-age=2592000` (30 ngày).',
        impact: 'Dù bạn deploy bản vá `/bundle.js` mới lên server và bấm xóa sạch cache trên Cloudflare CDN, trình duyệt của khách hàng vẫn tin bản `/bundle.js` trên ổ cứng còn tươi 29 ngày nên **không thèm gửi request nào lên mạng** — không có cách nào xóa từ xa!',
        mitigation: 'TUYỆT ĐỐI không đặt `max-age` dài cho file không có content hash. Luôn bật content hashing (`app.[contenthash].js`) và giữ `index.html` ở chế độ `no-cache`.',
      },
      {
        title: 'Tỷ lệ `304 Not Modified` tụt thảm hại trên cụm nhiều server sau Load Balancer',
        scenario: 'Hệ thống chạy 3 máy chủ Nginx/Apache phía sau Load Balancer. Thuật toán sinh `ETag` mặc định của một số web server cũ kết hợp `inode` (số thứ tự file trên ổ đĩa cục bộ) + `mtime` + `size`.',
        impact: 'Dù 3 máy chứa file giống hệt nhau từng byte, mỗi máy có số `inode` ổ đĩa khác nhau nên sinh ra 3 chuỗi `ETag` khác nhau! Khi khách gọi lần 1 vào Server 1 rồi revalidate vào Server 2, ETag không khớp khiến Server 2 luôn trả lại toàn bộ file `200 OK` thay vì `304`!',
        mitigation: 'Tắt thành phần `inode` trong thuật toán ETag (trên Apache dùng `FileETag MTime Size`), tốt nhất sinh ETag bằng **mã băm nội dung (SHA-256/MD5)** đồng nhất trên mọi server hoặc để CDN sinh ETag thống nhất.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Khắc phục lỗi khách hàng không thấy tính năng mới sau khi deploy',
        junior: 'Nhắn lên nhóm Zalo chăm sóc khách hàng: *"Anh chị chịu khó bấm `Ctrl + Shift + R` hoặc xóa dữ liệu trình duyệt giúp em nhé!"*',
        senior: 'Thiết kế đúng ngay từ pipeline build: `index.html` trả `Cache-Control: no-cache`, còn toàn bộ JS/CSS/font/ảnh xuất kèm `[contenthash]` với `public, max-age=31536000, immutable`. Khách mở lại web là tự động nhận ngay bản mới 100%, không cần F5 cứng.',
      },
      {
        topic: 'Hiểu và dùng `Cache-Control: no-cache`',
        junior: 'Tưởng `no-cache` nghĩa là "trình duyệt không lưu bất cứ thứ gì" rồi dùng cho API sao kê ngân hàng hoặc thắc mắc sao vẫn thấy file trong Disk Cache.',
        senior: 'Hiểu chính xác `no-cache` = **"lưu nhưng luôn phải hỏi lại server (`ETag`/`304`) trước khi dùng"**; còn muốn cấm lưu hoàn toàn thì bắt buộc dùng `no-store`.',
      },
      {
        topic: 'Cấu hình thời gian cache giữa trình duyệt và CDN',
        junior: 'Đặt `max-age=86400` cho trang danh mục sản phẩm — đến lúc cần cập nhật giá Flash Sale khẩn cấp thì bấm Purge CDN xong nhưng máy khách vẫn hiện giá cũ cả ngày!',
        senior: 'Tách riêng `Cache-Control: public, max-age=30, s-maxage=86400`: CDN giữ cache lâu (24h) để gánh 99% tải và có thể **Purge tức thì** khi đổi giá Flash Sale, còn trình duyệt khách chỉ giữ ngắn (30s) nên cập nhật giá mới ngay sau nửa phút!',
      },
    ],
    myths: [
      {
        myth: '`Cache-Control: no-cache` nghĩa là trình duyệt bị cấm lưu file vào bộ nhớ cache.',
        truth:
          'Đây là tên gọi dễ gây hiểu nhầm nhất lịch sử HTTP! `no-cache` thực chất có nghĩa là **"không được tự ý dùng bản cache mà chưa xác thực lại với server"** (tức là vẫn lưu xuống ổ đĩa để tái sử dụng khi server đáp `304 Not Modified`). Chỉ thị cấm lưu hoàn toàn là **`no-store`**.',
      },
      {
        myth: 'Chỉ cần bấm "Purge Everything" (Xóa toàn bộ Cache) trên Cloudflare CDN là mọi khách hàng lập tức thấy phiên bản mới.',
        truth:
          'Sai! Xóa cache trên Cloudflare chỉ xóa bản lưu ở tầng **CDN (Shared Cache)**. Nếu bạn từng gửi header `max-age=86400` xuống máy khách, trình duyệt trên điện thoại của khách vẫn dùng bản trong **Disk Cache cục bộ** suốt 24 giờ mà không thèm gọi tới Cloudflare!',
      },
      {
        myth: 'Bật cache lâu (`max-age=31536000`) cho file JS/CSS luôn gây nguy hiểm vì không cập nhật được code mới.',
        truth:
          'Chỉ nguy hiểm khi bạn dùng **tên file cố định** (`/app.js`). Khi kết hợp **Cache Busting** bằng content hash (`/app.7c9e1a.js`) và để `index.html` là `no-cache`, mỗi lần sửa code sẽ sinh ra URL hoàn toàn mới nên vừa cache tối đa 1 năm siêu nhanh, vừa cập nhật tức thì 100%!',
      },
    ],
    references: [
      { label: 'RFC 9111 — HTTP Caching (Chuẩn chính thức thay RFC 7234)', url: 'https://httpwg.org/specs/rfc9111.html' },
      { label: 'MDN — HTTP Caching', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching' },
      { label: 'web.dev — Prevent unnecessary network requests with HTTP Cache', url: 'https://web.dev/articles/http-cache' },
      { label: 'Jake Archibald — Caching best practices & max-age gotchas', url: 'https://jakearchibald.com/2016/caching-best-practices/' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Tiki / Shopee',
      tag: 'Tiết kiệm hàng Terabyte băng thông mỗi ngày',
      title: 'Cách các trang triệu lượt truy cập phục vụ JS, CSS & ảnh gần như 0 đồng băng thông',
      story:
        'Mọi tệp bundle JavaScript, CSS và ảnh sản phẩm trên Shopee/Tiki đều mang mã hash nội dung trên URL và trả về `Cache-Control: public, max-age=31536000, immutable`. Khi khách quay lại mua sắm ngày hôm sau hoặc bấm xem 20 sản phẩm liên tiếp, hơn 90% tài nguyên tĩnh được đọc thẳng từ Disk Cache trong ~1 ms mà không tạo ra bất kỳ gói tin mạng nào tới CDN hay Origin Server.',
      takeaway: 'Tách rõ tài nguyên bất biến (hash + 1 năm `immutable`) với điểm vào `index.html` (`no-cache`) là nền tảng hiệu năng của mọi web app hiện đại.',
    },
    {
      app: 'Cloudflare / Các báo điện tử toàn cầu',
      tag: 'Tách max-age, s-maxage & SWR',
      title: 'Gánh hàng trăm nghìn lượt xem tin nóng cùng lúc nhưng sửa bài là cập nhật trong 30 giây',
      story:
        'Khi có tin bóng đá hoặc biến động thị trường, một bài báo có thể đón 200,000 lượt truy cập cùng lúc. Thay vì để tất cả đổ vào Origin làm sập Database, hệ thống cấu hình `Cache-Control: public, max-age=30, s-maxage=3600, stale-while-revalidate=60`. Toàn bộ 99.9% lưu lượng được CDN Edge gánh sạch; khi phóng viên sửa chính tả hoặc cập nhật tỷ số mới, CMS chỉ cần gọi API Purge đúng URL bài viết trên CDN là toàn bộ độc giả nhận bản mới sau tối đa 30 giây.',
      takeaway: 'Kết hợp `max-age` ngắn cho trình duyệt + `s-maxage` dài cho CDN + `stale-while-revalidate` giải quyết trọn vẹn bài toán vừa chịu tải lớn vừa cập nhật nhanh.',
    },
    {
      app: 'Ứng dụng Ngân hàng số (Vietcombank / Techcombank Web)',
      tag: 'Bảo mật Cache tuyệt đối',
      title: 'Tại sao bấm nút "Back" sau khi đăng xuất Internet Banking không thấy lại số dư cũ?',
      story:
        'Nếu trang sao kê chỉ đặt `no-cache` hoặc để mặc định, trình duyệt trên máy tính công cộng (quán net, máy văn phòng dùng chung) có thể lưu bản chụp trang trong ổ đĩa hoặc bộ nhớ điều hướng (bfcache). Các hệ thống ngân hàng bắt buộc trả `Cache-Control: no-store` cho mọi API số dư, sao kê và trang sau đăng nhập để đảm bảo không một byte dữ liệu nhạy cảm nào bị lưu lại trên máy khách hay proxy trung gian.',
      takeaway: 'Với dữ liệu tài chính và thông tin nhạy cảm, `Cache-Control: no-store` là yêu cầu bảo mật bắt buộc không thể thỏa hiệp.',
    },
  ],
  lab: {
    folderPath: 'labs/m3-04-etag-cache',
    summary: 'Tương tác với bộ mô phỏng **Cache Simulator** ở Tab ④ để quan sát trực tiếp Cache Miss → Fresh Hit → 304 Revalidation, sau đó tự tay kiểm chứng `ETag`, `If-None-Match` và `304 Not Modified` bằng **Windows PowerShell (`curl.exe`)** và **Chrome DevTools**.',
    tools: ['Cache Simulator', 'Windows PowerShell (curl.exe)', 'Chrome DevTools (Network)'],
    steps: [
      {
        title: 'Chạy đủ 3 chu kỳ thời gian trên Cache Simulator',
        instruction: 'Trong bộ mô phỏng **Cache Simulator** ở tab này: bấm gửi request lần 1 (nhận `200 OK` + `ETag`), bấm gửi lần 2 khi đồng hồ vẫn còn trong hạn `max-age` (nhận `from cache` 0 ms, 0 byte mạng), rồi tua thời gian vượt quá `max-age` và bấm gửi lần 3 để xem gói `If-None-Match` nhận `304 Not Modified`.',
        expectedOutput: 'Lần 1: Cache Miss (200 OK). Lần 2: Fresh Hit (0 B mạng). Lần 3: Revalidate → 304 Not Modified (0 B body).',
      },
      {
        title: 'Lấy `ETag` và `Cache-Control` thật từ máy chủ bằng `curl.exe` trên PowerShell',
        instruction: 'Mở Windows PowerShell và gửi yêu cầu `HEAD` (`-I`) tới `https://api.github.com/zen` hoặc `https://example.com` để đọc chính xác 2 header `ETag` và `Cache-Control`.',
        command: 'curl.exe -I https://example.com',
        expectedOutput: `HTTP/1.1 200 OK
Content-Type: text/html; charset=UTF-8
ETag: "84238dfc8092e5d9c0dac8ef93371a07:1736799080.121134"
Last-Modified: Mon, 13 Jan 2025 20:11:20 GMT
Cache-Control: max-age=86400
Content-Length: 1256`,
        tip: 'Ghi nhớ chính xác chuỗi trong header `ETag:` (kể cả dấu ngoặc kép) để dùng cho bước 3 ngay bên dưới!',
      },
      {
        title: 'Tự tay gửi `If-None-Match` bằng `curl.exe` để nhận về mã `304 Not Modified` thật!',
        instruction: 'Thay giá trị ETag bạn vừa lấy được vào header `If-None-Match` (chú ý thoát dấu ngoặc kép bằng `\\"` trong PowerShell) và gửi lại request tới `https://example.com`.',
        command: 'curl.exe -i https://example.com -H "If-None-Match: \\"84238dfc8092e5d9c0dac8ef93371a07:1736799080.121134\\""',
        expectedOutput: `HTTP/1.1 304 Not Modified
ETag: "84238dfc8092e5d9c0dac8ef93371a07:1736799080.121134"
Cache-Control: max-age=86400

(Phần thân rỗng hoàn toàn 0 byte — không tải lại 1,256 byte HTML!)`,
        tip: 'Nếu `example.com` đã đổi nội dung nên ETag mới khác, chỉ cần copy đúng giá trị `ETag` mới từ Bước 2 dán vào lệnh Bước 3 là bạn sẽ nhận ngay `304 Not Modified`!',
      },
      {
        title: 'Soi `(memory cache)`, `(disk cache)` và `304` trong Chrome DevTools Network',
        instruction: 'Mở Chrome → truy cập `https://github.com` → nhấn `F12` → tab **Network** → đảm bảo **BỎ tích** ô **Disable cache** → bấm tải lại trang (`F5`). Quan sát 2 cột **Status** và **Size**.',
        expectedOutput: 'Hàng loạt file .js, .css, .woff2 hiện (disk cache) hoặc (memory cache) màu xám với thời gian ~1–3 ms; một số tài nguyên xác thực lại sẽ hiện Status 304.',
        tip: 'Khi lập trình, nhiều dev hay tích ô "Disable cache" rồi quên tắt — nhớ rằng khi ô đó đang tích, Chrome sẽ tự chèn `Cache-Control: no-cache` vào mọi request khiến bạn không thấy cache hoạt động!',
      },
    ],
    reflectionQuestions: [
      'Tại sao trong Chrome DevTools có cả `(memory cache)` và `(disk cache)`? Điều gì xảy ra với 2 loại cache này khi bạn đóng hẳn tab rồi mở lại?',
      'Nếu một ứng dụng có 3 máy chủ web đứng sau Load Balancer nhưng sinh `ETag` dựa trên `inode` file cục bộ từng máy, chuyện gì sẽ xảy ra với tỷ lệ mã `304`?',
      'Tại sao khi đã gắn mã hash vào tên file (`app.9f82a1.js`), ta nên thêm luôn chỉ thị `immutable` bên cạnh `max-age=31536000`?',
    ],
  },
  quiz: [
    {
      id: 'm3-04-q1',
      kind: 'single',
      prompt: 'Chỉ thị `Cache-Control` nào BẮT BUỘC dùng cho API trả về sao kê tài khoản ngân hàng để cấm tuyệt đối cả trình duyệt lẫn CDN lưu lại?',
      options: [
        '`Cache-Control: private, no-cache`',
        '`Cache-Control: no-store`',
        '`Cache-Control: max-age=0, must-revalidate`',
        '`Cache-Control: private`',
      ],
      correctIndex: 1,
      explanation: '`no-store` cấm lưu trữ hoàn toàn xuống ổ đĩa và RAM ở mọi tầng cache. Ngược lại, `no-cache` và `max-age=0` vẫn cho phép trình duyệt lưu bản sao xuống Disk Cache!',
    },
    {
      id: 'm3-04-q2',
      kind: 'single',
      prompt: 'Khi bản cache hết hạn (`stale`), trình duyệt gửi header `If-None-Match: "v5"` lên server. Nếu tài nguyên trên server vẫn có `ETag: "v5"`, server sẽ trả về gì?',
      options: [
        '`200 OK` kèm lại toàn bộ body tài nguyên từ máy chủ gốc',
        '`304 Not Modified` với body rỗng để trình duyệt dùng lại bản cache sẵn có',
        '`204 No Content` kèm header `ETag` mới để trình duyệt gia hạn thêm `max-age`',
        '`412 Precondition Failed` để báo trình duyệt xóa cache và gọi lại bằng `GET`',
      ],
      correctIndex: 1,
      explanation: '`304 Not Modified` thông báo tài nguyên chưa thay đổi nên không cần truyền lại phần thân dữ liệu, tiết kiệm tối đa băng thông mạng.',
    },
    {
      id: 'm3-04-q3',
      kind: 'incident',
      context: 'Đội Frontend vừa deploy tính năng mới nhưng file `/bundle.js` (tên cố định không có hash) được cấu hình `Cache-Control: public, max-age=2592000` (30 ngày). Dù đã xóa sạch cache trên Cloudflare, hàng nghìn khách hàng vẫn báo bị lỗi cũ và không thấy nút mới.',
      prompt: 'Cách thiết kế triệt để để vừa cache lâu siêu nhanh, vừa cập nhật tức thì mỗi lần deploy là gì?',
      options: [
        'Tắt cache bằng `no-store` cho mọi file tĩnh JS, CSS để luôn tải bản mới',
        'Gắn hash nội dung vào tên file kèm `max-age=31536000, immutable`, và đặt `no-cache` cho `index.html`',
        'Chuyển sang dùng `Last-Modified` kết hợp `must-revalidate` nhưng giữ nguyên tên file `/bundle.js` cố định',
        'Cấu hình thêm `s-maxage=0` trên Cloudflare CDN để ép trình duyệt khách hàng tự động xóa Disk Cache cũ',
      ],
      correctIndex: 1,
      explanation: 'Cache Busting bằng content hash đảm bảo mỗi lần sửa code tạo ra URL hoàn toàn mới; `index.html` dùng `no-cache` sẽ luôn kiểm tra và trỏ ngay tới tên file hash mới nhất.',
    },
    {
      id: 'm3-04-q4',
      kind: 'single',
      prompt: 'Ý nghĩa thực sự của `Cache-Control: no-cache` theo chuẩn RFC 9111 là gì?',
      options: [
        'Cấm trình duyệt và mọi proxy trung gian lưu bản sao tài nguyên xuống RAM hoặc ổ đĩa cứng',
        'Vẫn lưu vào cache, nhưng bắt buộc hỏi xác thực lại server trước khi tái sử dụng',
        'Chỉ cho phép lưu trên CDN, không cho trình duyệt lưu cục bộ',
        'Tự động bỏ qua `ETag` và buộc trình duyệt tải lại toàn bộ body `200 OK` ở mọi lượt gọi',
      ],
      correctIndex: 1,
      explanation: '`no-cache` = "lưu được, nhưng đừng dùng mù quáng — hãy hỏi lại server xem có đổi không trước mỗi lần dùng".',
    },
    {
      id: 'm3-04-q5',
      kind: 'single',
      prompt: 'Tại sao API `GET /api/my-orders` (chứa đơn hàng riêng của từng khách) tuyệt đối KHÔNG được gắn `Cache-Control: public, max-age=60` khi đứng sau CDN?',
      options: [
        'Vì CDN Edge chỉ lưu file tĩnh JS/CSS/ảnh và từ chối cache JSON',
        'Vì `public` cho phép CDN lưu đơn hàng của người dùng A rồi trả nhầm cho người dùng B',
        'Vì `public` ép trình duyệt bỏ qua header `Authorization` và `Cookie` ở các lần gọi sau',
        'Vì kết hợp `public` với `max-age=60` khiến trình duyệt chặn phản hồi do vi phạm chính sách CORS',
      ],
      correctIndex: 1,
      explanation: 'Shared Cache như CDN phục vụ chung cho hàng triệu người dùng; dữ liệu cá nhân hóa bắt buộc phải dùng `private` hoặc `no-store`.',
    },
    {
      id: 'm3-04-q6',
      kind: 'incident',
      context: 'Một hệ thống thương mại điện tử chạy 4 máy chủ web sau Load Balancer. Đội vận hành thấy cùng 1 ảnh sản phẩm tĩnh không hề thay đổi nhưng khi khách gửi `If-None-Match`, tới 75% lượt vẫn bị trả `200 OK` tải lại cả ảnh thay vì `304 Not Modified`.',
      prompt: 'Nguyên nhân nào có khả năng cao nhất gây ra hiện tượng này?',
      options: [
        'Trình duyệt mặc định giới hạn số lần tái xác thực `304` liên tiếp trước khi ép tải lại `200 OK`',
        'Mỗi máy chủ sinh `ETag` theo `inode` đĩa cục bộ khác nhau thay vì băm theo nội dung file',
        'Load Balancer lớp L7 mặc định cắt bỏ header `If-None-Match` để tiết kiệm băng thông kết nối nội bộ',
        'File ảnh tĩnh thiếu header `Vary: Origin` nên các máy chủ không chia sẻ được trạng thái `304` qua proxy',
      ],
      correctIndex: 1,
      explanation: 'Khi 4 máy chủ sinh 4 chuỗi `ETag` khác nhau vì khác `inode` ổ đĩa cục bộ, request có 3/4 xác suất (75%) rơi vào máy khác máy ban đầu → so sánh `If-None-Match` không khớp → trả `200 OK` tốn băng thông!',
    },
  ],
  interview: [
    {
      question: 'Giải thích cơ chế hoạt động của `Cache-Control: public, max-age=60, stale-while-revalidate=300` trong thực tế.',
      answer:
        'Trong 0–60 giây đầu: bản cache còn tươi (**Fresh**), trả ngay tức thì không gọi mạng. Từ giây thứ 61 đến 360 (trong cửa sổ 300 giây `stale-while-revalidate`): trình duyệt/CDN VẪN trả ngay bản cũ cho người dùng trong ~1 ms (không bắt họ chờ!), đồng thời âm thầm gửi 1 request nền lên Origin để cập nhật bản mới cho lượt truy cập tiếp theo. Quá 360 giây mới buộc phải chờ tải đồng bộ từ Origin.',
    },
    {
      question: 'Sự khác biệt giữa Strong ETag (`"abc123"`) và Weak ETag (`W/"abc123"`) là gì?',
      answer:
        'Strong ETag đảm bảo 2 phiên bản giống nhau từng byte một (**byte-for-byte identical**), bắt buộc dùng cho tải tiếp từng đoạn (`Range` request / resume download). Weak ETag (`W/...`) cho biết 2 bản tương đương nhau về mặt ngữ nghĩa nội dung dù có thể khác vài byte (ví dụ nén Gzip động hoặc khác định dạng khoảng trắng/timestamp phụ).',
    },
    {
      question: 'Sự khác biệt giữa `max-age` và `s-maxage` trong `Cache-Control` là gì? Cho ví dụ thực tế khi cần dùng cả hai.',
      answer:
        '`max-age` áp dụng cho cả Browser Cache và CDN nếu không có `s-maxage`. Khi xuất hiện `s-maxage`, chỉ thị này **ghi đè riêng cho Shared Cache (CDN/Reverse Proxy)** còn trình duyệt vẫn theo `max-age`. Ví dụ trang sản phẩm đặt `public, max-age=30, s-maxage=3600`: CDN cache 1 giờ để gánh gần hết tải Origin và ta có thể chủ động Purge CDN ngay khi đổi giá Flash Sale, còn trình duyệt khách chỉ giữ 30 giây nên không bao giờ bị kẹt giá cũ lâu.',
    },
  ],
  deliverable: {
    title: 'Lập bảng chính sách `Cache-Control` hoàn chỉnh cho 4 nhóm tài nguyên của một sàn TMĐT',
    brief: `Bạn đang cấu hình Nginx & Cloudflare CDN cho website \`shop.vn\`. Hãy viết chính xác header \`Cache-Control\` (kèm \`ETag\` / \`Vary\` nếu cần) cho 4 nhóm đường dẫn sau và giải thích lý do kiến trúc:
1) \`/\` (\`index.html\`)
2) \`/assets/main.4f9c2a.js\` và \`/assets/logo.8b1e.webp\`
3) \`/api/v1/products?category=phone\` (danh sách sản phẩm chung, chấp nhận trễ tối đa 30 giây, cần CDN gánh tải mạnh)
4) \`/api/v1/wallet/balance\` (số dư ví điện tử cá nhân)`,
    rubric: [
      '25% `index.html` dùng `no-cache` + `ETag` (giải thích tránh kẹt bản deploy cũ mà vẫn tận dụng được `304`)',
      '25% Tài nguyên có hash dùng `public, max-age=31536000, immutable` (kèm `Vary: Accept-Encoding` nếu nén Brotli/Gzip)',
      '25% API sản phẩm chung dùng `public, max-age=30, s-maxage=120, stale-while-revalidate=60` (hoặc tương đương hợp lý) + `Vary: Accept-Encoding`',
      '25% API số dư ví dùng `no-store` và giải thích rõ rủi ro lộ dữ liệu trên CDN Shared Cache / máy công cộng',
    ],
    sampleSolution: `1) **\`/\` (\`index.html\`)**:
   - Header: \`Cache-Control: no-cache\` + \`ETag: "<content-hash>"\` + \`Vary: Accept-Encoding\`
   - Lý do: Tên file cố định nên luôn phải hỏi lại server xem có bản deploy mới trỏ tới file JS hash mới chưa; nếu chưa đổi thì chỉ tốn gói \`304 Not Modified\` (0 byte body).

2) **\`/assets/main.4f9c2a.js\` & \`/assets/logo.8b1e.webp\`**:
   - Header: \`Cache-Control: public, max-age=31536000, immutable\` + \`Vary: Accept-Encoding\`
   - Lý do: Tên file mang mã băm nội dung (Cache Busting) nên nội dung URL đó không bao giờ thay đổi — cache 1 năm trên cả trình duyệt lẫn CDN, kể cả bấm F5 cũng không cần gửi request xác thực lại nhờ \`immutable\`.

3) **\`/api/v1/products?category=phone\`**:
   - Header: \`Cache-Control: public, max-age=30, s-maxage=120, stale-while-revalidate=60\` + \`Vary: Accept-Encoding\`
   - Lý do: Dữ liệu công khai giống nhau cho mọi người nên cho CDN gánh tải 2 phút (\`s-maxage=120\`, có thể Purge khi đổi giá), trình duyệt giữ 30 giây, và \`stale-while-revalidate\` giúp khách luôn nhận phản hồi tức thì 0 ms.

4) **\`/api/v1/wallet/balance\`**:
   - Header: \`Cache-Control: no-store\`
   - Lý do: Dữ liệu tài chính cực kỳ nhạy cảm — cấm tuyệt đối cả CDN Shared Cache lẫn Disk/Memory Cache trên máy dùng chung lưu lại bất kỳ bản sao nào.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Khi nào bắt buộc phải thêm header `Vary: Accept-Encoding` trên máy chủ web đứng sau CDN?',
      expectedPoints: 'Khi máy chủ nén cùng một URL bằng nhiều thuật toán khác nhau (Brotli `br`, `gzip`, hoặc không nén) tùy theo khả năng trình duyệt gửi trong `Accept-Encoding`. Nếu thiếu `Vary: Accept-Encoding`, CDN có thể lưu bản nén Brotli từ lượt gọi của Chrome mới rồi trả nhầm gói nén Brotli đó cho một client cũ không biết giải nén Brotli, làm vỡ hoàn toàn trang web!',
    },
    {
      role: 'Security Lead',
      question: 'Tấn công **Web Cache Deception** hoạt động thế nào khi kết hợp sai quy tắc cache của CDN với đường dẫn động như `https://shop.vn/api/profile/fake.css`?',
      expectedPoints: 'Kẻ tấn công dụ nạn nhân đang đăng nhập bấm vào URL `https://shop.vn/api/profile/fake.css`. Nếu Backend phớt lờ phần `/fake.css` phía sau và vẫn trả về hồ sơ cá nhân của nạn nhân (thiếu `Cache-Control: no-store, private`), còn CDN cấu hình cẩu thả "cứ URL nào đuôi `.css` là cache công khai", CDN sẽ lưu hồ sơ của nạn nhân dưới URL đó và kẻ tấn công chỉ việc mở lại đúng URL đó để đọc trộm! Cách chống: không định tuyến mờ nhạt và luôn gắn `Cache-Control: private, no-store` trên mọi endpoint có dữ liệu người dùng.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Hệ thống đang dùng 3 server Nginx sau Load Balancer. Tại sao khách hàng gửi `If-None-Match` cho cùng 1 file tĩnh chưa đổi nhưng 2/3 số lần vẫn bị trả `200 OK` thay vì `304`?',
      expectedPoints: 'Do thuật toán sinh `ETag` mặc định của một số web server kết hợp `inode + mtime + size` trên đĩa cục bộ từng máy. 3 máy chủ dù chứa cùng 1 file nhưng có `inode` khác nhau → sinh ra 3 chuỗi `ETag` khác nhau! Khi Load Balancer xoay vòng, 2/3 số lần sẽ lệch ETag và trả lại `200 OK`. Khắc phục bằng cách sinh ETag theo **mã băm nội dung (content hash)** đồng nhất trên mọi node hoặc để CDN thống nhất ETag.',
    },
  ],
};
