import type { Lesson } from '../../types';

export const m0_02_devtools_network: Lesson = {
  slug: 'm0-02-devtools-network',
  module: 0,
  order: 2,
  code: '0.2',
  title: 'Đọc tab Network của DevTools',
  subtitle: 'Làm chủ chiếc "kính hiển vi" số 1 của ngành web: đọc từng cột, giải phẫu 6 màu sắc Waterfall/Timing, lọc API, giả lập 4G và xuất HAR an toàn.',
  minutes: 20,
  level: 'beginner',
  simulator: 'waterfall-latency',
  practicalGoal: {
    goal: 'Biến trình duyệt Chrome thành chiếc kính hiển vi giúp bạn tự soi được mọi yêu cầu mạng, tìm chính xác nguyên nhân web tải chậm và bắt đúng bằng chứng lỗi API mà không cần biết lập trình.',
    applications: [
      {
        situation: 'Phát hiện nhanh web công ty chậm do Backend hay do Ảnh/JS nặng',
        howYouUseIt: 'Mở tab con **Timing** nhìn 2 thanh màu: **TTFB (xanh lá)** dài là do Server/Database chậm; **Content Download (xanh dương)** dài là do ảnh/file chưa nén.',
      },
      {
        situation: 'Báo lỗi chuẩn cho đội lập trình (kỹ năng cực quý cho BA, QA & Frontend)',
        howYouUseIt: 'Lọc **`Fetch/XHR`**, bật **`Preserve log`** khi chuyển trang, bấm **`Copy as cURL`** hoặc xuất file **`.har` (sanitized)** gửi đủ bằng chứng không lộ Cookie.',
      },
      {
        situation: 'Kiểm chứng trải nghiệm thật của khách dùng điện thoại 4G yếu ngoài đường',
        howYouUseIt: 'Bật tab ẩn danh + **`Disable cache`** + **`Slow 4G`** trước khi ra mắt tính năng để biết trang có bị trắng màn hình 10 giây hay không.',
      },
    ],
    usedBy: ['BA / Product', 'QA / Tester', 'Frontend / Backend', 'Bất kỳ ai làm web'],
  },
  outcomes: [
    'Hiểu vì sao mở 1 trang web thực chất tạo ra 80–150 request nối tiếp nhau',
    'Đọc thông thạo 5 cột chính (`Name`, `Status`, `Type`, `Size` nén vs giải nén, `Time`) và thanh tổng kết đáy bảng',
    'Giải phẫu 6 pha thời gian trong tab Timing (`Queueing`, `DNS`, `TCP`, `SSL`, `TTFB`, `Content Download`) để khoanh vùng chỗ chậm',
    'Thành thạo 4 công tắc sống còn: `Disable cache`, lọc `Fetch/XHR`, `Preserve log`, `Throttling (Slow 4G)` và xuất `HAR` an toàn',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trang web', sublabel: 'vnexpress.net', x: 165, y: 230 },
    { id: 'devtools', kind: 'terminal', label: 'Tab Network', sublabel: 'Hóa đơn bấm giờ', x: 485, y: 105 },
    { id: 'server', kind: 'server', label: 'Web Server', sublabel: 'HTML · JSON API', x: 830, y: 155 },
    { id: 'cdn', kind: 'cdn', label: 'CDN Ảnh/JS', sublabel: 'Ảnh · CSS · Font', x: 830, y: 335 },
  ],
  edges: [
    { from: 'browser', to: 'server', label: 'HTML & API' },
    { from: 'browser', to: 'cdn', label: 'Ảnh / CSS / JS' },
    { from: 'browser', to: 'devtools', label: 'Ghi chép mọi request', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Mở 1 trang web KHÔNG phải là 1 request duy nhất!',
      shortTitle: '100+ requests',
      phase: 'problem',
      body: 'Khi bạn gõ `vnexpress.net` rồi bấm Enter, trình duyệt chỉ tải về **1 file HTML khung sườn** trước. Đọc bên trong file HTML đó thấy hàng chục thẻ `<img>`, `<link>`, `<script>`, nó lập tức bắn tiếp **80–150 request phụ** tới Web Server và CDN để gom đủ ảnh, kiểu dáng CSS và mã JavaScript.',
      visibleNodes: ['browser', 'server', 'cdn'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: '1. GET / (tải HTML)' },
        { from: 'server', to: 'browser', type: 'response', label: '2. index.html (45 KB)' },
        { from: 'browser', to: 'cdn', type: 'request', label: '3. Tải 100+ ảnh, CSS, JS' },
      ],
      metrics: { 'Tổng request': '80–150', 'Tổng dung lượng': '3–6 MB' },
      callouts: [
        {
          kind: 'key',
          text: 'Mỗi dòng trong tab Network đại diện cho đúng **1 cuộc gọi HTTP/HTTPS** riêng biệt!',
        },
      ],
    },
    {
      title: 'Bước 2: Mở F12 trước khi tải trang — tại sao bảng ban đầu trống trơn?',
      shortTitle: 'Mở đúng lúc',
      phase: 'setup',
      body: 'Để tiết kiệm RAM, Chrome **chỉ ghi nhật ký mạng khi cửa sổ DevTools đang mở**. Nếu bạn vào trang xong rồi mới bấm `F12` → Network, bảng sẽ trống trơn! Hãy kiểm tra chấm tròn ghi log màu đỏ ở góc trên bên trái đang sáng, rồi bấm **`F5`** tải lại trang.',
      visibleNodes: ['browser', 'devtools', 'server', 'cdn'],
      highlight: ['devtools'],
      packets: [{ from: 'browser', to: 'devtools', type: 'event', label: 'Chấm đỏ Record → bấm F5' }],
      metrics: { 'Phím tắt': 'F12 / Ctrl+Shift+I', 'Ghi log': 'Chấm đỏ đang sáng' },
    },
    {
      title: 'Bước 3: Bật "Disable cache" để đo như một khách hàng mới tinh',
      shortTitle: 'Disable cache',
      phase: 'setup',
      body: 'Từ lần vào thứ 2 trở đi, Chrome tự lấy lại ảnh/CSS đã lưu trên ổ đĩa (`(disk cache)`) trong 0 ms — làm bạn tưởng web tải siêu nhanh! Tích ô **`Disable cache`** để ép trình duyệt tải mới 100% từ mạng giống hệt lần đầu khách hàng ghé trang.',
      visibleNodes: ['browser', 'devtools', 'cdn'],
      highlight: ['devtools', 'cdn'],
      packets: [
        { from: 'browser', to: 'cdn', type: 'request', label: 'Bỏ qua tủ lạnh cục bộ' },
        { from: 'cdn', to: 'browser', type: 'response', label: '200 OK (tải mới 100%)' },
      ],
      metrics: { 'Cache cục bộ': 'Đã tắt', 'Mục đích': 'Đo đúng lần tải đầu' },
      callouts: [
        {
          kind: 'good',
          text: 'Tùy chọn `Disable cache` chỉ có tác dụng **khi cửa sổ DevTools đang mở** — đóng DevTools là Chrome tự bật cache lại bình thường.',
        },
      ],
    },
    {
      title: 'Bước 4: Đọc nhanh 5 cột quan trọng nhất trong bảng Network',
      shortTitle: 'Đọc 5 cột',
      phase: 'solution',
      body: 'Không cần rối trước hàng chục cột — bạn chỉ cần đọc đúng 5 cột: **`Name`** (tên file/API), **`Status`** (`200` xanh là ổn, `4xx/5xx` đỏ là lỗi), **`Type`** (`document`, `fetch`, `jpeg`, `script`), **`Size`** (dung lượng nén đi qua mạng) và **`Time`** (tổng thời gian chờ).',
      visibleNodes: ['browser', 'devtools', 'server'],
      highlight: ['devtools'],
      packets: [
        { from: 'server', to: 'browser', type: 'response', label: 'Status 200 · 18 KB · 120ms' },
        { from: 'browser', to: 'devtools', type: 'event', label: 'Ghi vào 5 cột bảng' },
      ],
      metrics: { '200 / 304': 'Thành công', '4xx / 5xx': 'Có lỗi (chữ đỏ)' },
    },
    {
      title: 'Bước 5: Giải phẫu thanh Waterfall & 6 màu sắc trong tab Timing',
      shortTitle: 'Waterfall',
      phase: 'solution',
      body: 'Bấm vào 1 dòng chậm rồi chọn tab con **Timing** (hoặc di chuột lên thanh `Waterfall`). Bạn sẽ thấy rõ request chậm ở khúc nào: **xanh lá (`TTFB`)** dài là do **Server/DB suy nghĩ quá lâu**, còn **xanh dương (`Content Download`)** dài là do **file quá nặng hoặc mạng 4G chậm**!',
      visibleNodes: ['browser', 'devtools', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'Xanh lá: Chờ Server (TTFB)' },
        { from: 'server', to: 'browser', type: 'response', label: 'Xanh dương: Tải file về' },
      ],
      metrics: { 'Xanh lá (TTFB)': 'Lỗi Server / DB', 'Xanh dương': 'File nặng / Mạng yếu' },
      callouts: [
        {
          kind: 'key',
          text: 'Đây là kỹ năng chẩn đoán đắt giá nhất bài: **nhìn 2 màu Xanh lá vs Xanh dương là tách được ngay lỗi do Backend chậm hay do File quá nặng!**',
        },
      ],
    },
    {
      title: 'Bước 6: Bộ lọc "Fetch/XHR" — tách riêng dữ liệu API khỏi rừng ảnh',
      shortTitle: 'Lọc API',
      phase: 'solution',
      body: 'Giữa 150 dòng ảnh, font, quảng cáo, làm sao tìm đúng chỗ Shopee lấy danh sách sản phẩm hay giá tiền? Bấm nút lọc **`Fetch/XHR`** trên thanh công cụ — bảng sẽ ẩn sạch ảnh/CSS, chỉ giữ lại các cuộc gọi API dữ liệu JSON thuần túy!',
      visibleNodes: ['browser', 'devtools', 'server'],
      highlight: ['devtools', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET /api/search?q=tai+nghe' },
        { from: 'server', to: 'browser', type: 'response', label: 'JSON 12 KB (Preview đẹp)' },
      ],
      metrics: { 'Bộ lọc': 'Fetch/XHR', 'Xem JSON': 'Tab Preview / Response' },
    },
    {
      title: 'Bước 7: "Preserve log" — giữ nguyên dấu vết khi trang chuyển hướng',
      shortTitle: 'Preserve log',
      phase: 'solution',
      body: 'Khi bạn bấm nút **Đăng nhập** hoặc thanh toán VNPay, trình duyệt lập tức chuyển sang trang khác và mặc định **xóa sạch bảng Network của trang cũ** — bạn không kịp thấy API đăng nhập vừa trả mã gì! Tích **`Preserve log`** sẽ giữ toàn bộ lịch sử xuyên qua mọi lần chuyển trang.',
      visibleNodes: ['browser', 'devtools'],
      highlight: ['devtools'],
      packets: [{ from: 'browser', to: 'devtools', type: 'event', label: 'Chuyển trang nhưng KHÔNG xóa log' }],
      metrics: { 'Tùy chọn': 'Preserve log', 'Dùng khi': 'Debug Login / Redirect' },
    },
    {
      title: 'Bước 8: Giả lập "Slow 4G" — trải nghiệm thật của khách ngoài đường',
      shortTitle: 'Slow 4G',
      phase: 'problem',
      body: 'Laptop ở nhà cắm cáp quang 300 Mbps mở web trong 0,5 giây, nhưng khách ngồi xe buýt dùng 4G yếu lại phải chờ 12 giây trắng trang! Bấm mục **No throttling → Slow 4G** để tự tay trải nghiệm đúng cảm giác khó chịu của người dùng di động.',
      visibleNodes: ['browser', 'devtools', 'cdn'],
      highlight: ['cdn'],
      packets: [
        { from: 'browser', to: 'cdn', type: 'request', label: 'Bóp băng thông còn Slow 4G' },
        { from: 'cdn', to: 'browser', type: 'error', label: 'Ảnh 3 MB tải mất 9 giây!' },
      ],
      metrics: { 'Wi-Fi nhà': '~0.8 giây', 'Slow 4G': '~9–14 giây' },
      callouts: [
        {
          kind: 'myth',
          title: 'Nhớ tắt sau khi test!',
          text: 'Rất nhiều người quên chuyển lại về `No throttling` rồi cứ thắc mắc sao cả buổi chiều máy tính lướt web chậm như rùa!',
        },
      ],
    },
    {
      title: 'Bước 9: Xuất file HAR & nguyên tắc bảo mật sống còn',
      shortTitle: 'Xuất HAR',
      phase: 'recap',
      body: 'Nút mũi tên tải xuống (**Export HAR**) gom toàn bộ bảng Network thành 1 file `.har` (định dạng JSON) để gửi cho kỹ sư phân tích. **Cảnh báo:** file `.har` thô chứa nguyên văn `Cookie` đăng nhập và `Token` của bạn — luôn chọn bản **sanitized (đã lọc bí mật)** trước khi gửi!',
      visibleNodes: ['browser', 'devtools', 'server', 'cdn'],
      packets: [
        { from: 'browser', to: 'devtools', type: 'event', label: 'Export HAR (sanitized)' },
        { from: 'devtools', to: 'browser', type: 'response', label: 'Lưu file .har an toàn ✓' },
      ],
      metrics: { 'Định dạng': 'JSON (.har)', 'Bảo mật': 'Xóa Cookie/Token trước khi gửi' },
    },
  ],
  theory: {
    intro:
      'Chrome DevTools tab Network là công cụ quan trọng nhất bạn sẽ dùng xuyên suốt sự nghiệp làm web. Ngay cả khi chưa viết dòng code nào, chỉ cần đọc thông thạo 5 cột, 6 pha Timing và 4 nút công tắc trong bảng này, bạn đã nhìn thấu toàn bộ cách mọi website vận hành.',
    beginnerAnalogy: {
      headline: 'Tab Network giống như "Hóa đơn siêu thị có đồng hồ bấm giờ cho từng món hàng"!',
      story:
        '- Bạn cứ nghĩ gõ `vnexpress.net` là máy tính chỉ đi mua **1 món duy nhất**. Sự thật là trình duyệt giống như người đi siêu thị mua tới **hơn 100 món nhỏ**: 1 tờ danh sách chính (`HTML`), 60 tấm ảnh (`JPEG/WebP`), 15 file trang trí (`CSS`), 30 bộ máy chạy hiệu ứng (`JavaScript`).\n- **Tab Network** in ra một tờ hóa đơn chi tiết từng món kèm đồng hồ bấm giờ:\n  - Món nào mua thành công ghi **`200`**, món nào hết hàng không thấy ghi **`404`** màu đỏ.\n  - Món nào nhà đã mua sẵn để trong tủ lạnh thì lấy ra ăn luôn (**`(disk cache)`**, tốn 0 giây, khỏi ra đường!).\n  - **Tích `Disable cache`** giống như bạn tự khóa tủ lạnh lại, bắt buộc ra siêu thị mua mới 100% để đo xem khách mới tới tốn bao lâu.\n  - Thời gian đứng chờ nhân viên chạy vào kho lục hàng chính là **`TTFB` (màu xanh lá)**.\n  - Thời gian khuân thùng hàng nặng từ quầy thu ngân về nhà chính là **`Content Download` (màu xanh dương)**!',
      mapping: [
        {
          realLife: 'Lấy đồ ăn đã mua sẵn trong tủ lạnh nhà',
          techConcept: '`(disk cache)` / `(memory cache)`',
          meaning: 'Trình duyệt dùng lại file đã lưu ở lần ghé trước — không tốn dữ liệu mạng, thời gian ~0 ms.',
        },
        {
          realLife: 'Khóa tủ lạnh, ép đi mua mới 100%',
          techConcept: '`Disable cache`',
          meaning: 'Giả lập khách lần đầu vào trang web để đo tốc độ thực tế không bị cache che giấu.',
        },
        {
          realLife: 'Đứng chờ nhân viên vào kho tìm món hàng',
          techConcept: '`TTFB` (Waiting for server response)',
          meaning: 'Khoảng thời gian chờ Backend + Database xử lý để gửi về byte dữ liệu đầu tiên.',
        },
        {
          realLife: 'Khuân thùng hàng nặng từ quầy về tới nhà',
          techConcept: '`Content Download`',
          meaning: 'Thời gian tải trọn dung lượng file qua mạng — càng lâu khi ảnh/JS nặng hoặc 4G yếu.',
        },
        {
          realLife: 'Chỉ lọc xem riêng các món thực phẩm tươi sống',
          techConcept: 'Bộ lọc `Fetch/XHR`',
          meaning: 'Ẩn sạch ảnh/CSS/font để chỉ xem các cuộc gọi API dữ liệu JSON giữa Frontend và Backend.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Giải phẫu 5 cột chính trong bảng Network (và bí mật 2 con số ở cột Size)',
        paragraphs: [
          'Mỗi dòng trong bảng Network tương ứng chính xác với **1 HTTP/HTTPS request**. Để xem đủ 2 dòng số trong cột `Size`, hãy bấm biểu tượng bánh răng góc phải DevTools và tích **Use large request rows**.',
        ],
        table: {
          headers: ['Cột', 'Ý nghĩa chính xác', 'Cách đọc nhanh khi đi làm'],
          rows: [
            ['**Name**', 'Phần cuối của URL (tên file hoặc endpoint API)', 'Di chuột vào để thấy URL đầy đủ; bấm vào để mở bảng chi tiết bên phải.'],
            ['**Status**', 'Mã trạng thái HTTP server trả về', '`200` OK · `304` dùng lại cache · `301/302` chuyển hướng · `4xx` lỗi phía gửi · `5xx` lỗi server.'],
            ['**Type**', 'Loại nội dung (`document`, `fetch`, `script`, `stylesheet`, `webp`, `font`)', 'Giúp biết ngay file nặng kia là ảnh, mã JS hay dữ liệu JSON.'],
            ['**Size**', 'Số **trên** = dung lượng nén truyền qua mạng (`transferred`); số **dưới** = dung lượng thật sau giải nén (`resources`)', 'Ví dụ trên `40 kB` / dưới `200 kB` nghĩa là server đã bật nén Gzip/Brotli tiết kiệm 80% băng thông!'],
            ['**Time**', 'Tổng thời gian từ lúc xếp hàng tới khi tải xong hoàn toàn', 'Bấm vào tiêu đề cột `Time` để sắp xếp giảm dần → tìm ngay thủ phạm chậm nhất trang!'],
          ],
        },
      },
      {
        heading: '2. Giải phẫu 6 pha thời gian trong tab Timing (Bí kíp khoanh vùng chỗ chậm)',
        paragraphs: [
          'Khi bấm vào một dòng request rồi mở tab con **Timing**, Chrome chia thời gian ra từng pha có màu riêng. Chỉ cần nhìn **thanh màu nào dài bất thường** là bạn khoanh vùng được đúng bộ phận cần sửa:',
        ],
        code: {
          language: 'text',
          caption: 'Sơ đồ thanh Timing của 1 request HTTPS (tổng 620 ms)',
          content: `Pha 1: Queueing (Xám)              |██| 12 ms     ← Chờ trình duyệt rảnh kết nối
Pha 2: DNS Lookup (Xanh ngọc)      |███| 22 ms    ← Dịch tên miền ra địa chỉ IP
Pha 3: Initial connection (Cam)    |████| 30 ms   ← Bắt tay TCP 3 bước
Pha 4: SSL / TLS (Tím)             |████| 32 ms   ← Bắt tay mã hóa HTTPS
Pha 5: Waiting / TTFB (Xanh lá)    |████████████████████████| 460 ms  ← SERVER XỬ LÝ CHẬM!
Pha 6: Content Download (Xanh lam) |█████| 64 ms  ← Tải dữ liệu JSON/Ảnh về máy`,
        },
        bullets: [
          '**`DNS Lookup` > 150 ms:** Kiểm tra nhà cung cấp DNS hoặc TTL quá thấp.',
          '**`TCP` + `SSL` > 250 ms:** Máy chủ đặt quá xa người dùng Việt Nam (ví dụ đặt ở Mỹ mà không có CDN tại Singapore/VN).',
          '**`Waiting (TTFB)` > 800 ms:** Lỗi nằm ở **Backend hoặc Database** (câu lệnh SQL chậm, thiếu Index, thiếu Redis Cache).',
          '**`Content Download` > 500 ms:** File/ảnh quá nặng (chưa nén WebP/Brotli) hoặc người dùng đang ở mạng 4G yếu.',
        ],
      },
      {
        heading: '3. 5 tab con bên phải khi bấm vào 1 request (và chiêu "Copy as cURL")',
        paragraphs: [
          'Bấm vào bất kỳ request `Fetch/XHR` nào, bảng chi tiết mở ra bên phải với 5 tab con bạn sẽ dùng hàng ngày:',
        ],
        table: {
          headers: ['Tab con', 'Bên trong chứa gì?', 'Tình huống sử dụng'],
          rows: [
            ['**Headers**', 'Request URL, Method, Status Code, Response Headers và Request Headers', 'Kiểm tra `Cache-Control`, `Set-Cookie`, `Authorization`, CORS headers.'],
            ['**Payload**', 'Tham số Query (`?page=2`) và Body JSON/Form mà trình duyệt vừa gửi lên', 'Kiểm tra xem Frontend có gửi sai tên trường hoặc thiếu tham số không.'],
            ['**Preview**', 'Dữ liệu JSON server trả về được tô màu và đóng/mở dạng cây cực dễ đọc', 'Đọc nhanh danh sách sản phẩm, tin nhắn, thông báo lỗi API.'],
            ['**Response**', 'Nguyên văn dữ liệu thô chưa định dạng từ server', 'Kiểm tra khi JSON bị lỗi cú pháp hoặc server lỡ trả trang HTML lỗi 500.'],
            ['**Timing**', 'Biểu đồ 6 pha thời gian (DNS, TCP, SSL, TTFB, Download)', 'Phân tích hiệu năng và tìm cổ chai tốc độ.'],
          ],
        },
        bullets: [
          '**Chiêu cực hữu ích:** Chuột phải vào 1 dòng API → **Copy → Copy as cURL (bash/cmd)** để dán ra Terminal chạy lại y hệt hoặc gửi cho đồng đội Backend tái hiện lỗi trong 1 giây!',
        ],
      },
      {
        heading: '4. Đọc thanh tổng kết đáy bảng: `DOMContentLoaded` (xanh) vs `Load` (đỏ)',
        paragraphs: [
          'Ở mép dưới cùng của tab Network luôn có một dòng thống kê tổng hợp, ví dụ: `118 requests | 2.1 MB transferred | 5.4 MB resources | Finish: 3.12 s | DOMContentLoaded: 640 ms | Load: 1.85 s`.',
        ],
        bullets: [
          '**`transferred` vs `resources`:** `2.1 MB` là lượng dữ liệu thực sự chạy qua đường mạng (nhờ nén Brotli/Gzip); `5.4 MB` là tổng kích thước gốc sau khi trình duyệt giải nén xong.',
          '**`DOMContentLoaded` (vạch dọc xanh dương):** Thời điểm trình duyệt tải và phân tích xong khung HTML + CSS/JS cốt lõi (chưa cần chờ ảnh tải hết) — trang đã bắt đầu hiện chữ.',
          '**`Load` (vạch dọc đỏ):** Thời điểm toàn bộ tài nguyên ban đầu (gồm cả ảnh lớn, CSS, font) đã tải xong 100%.',
        ],
      },
      {
        heading: '5. Tuyệt chiêu lọc siêu tốc trong ô Filter (Tìm đúng 1 request giữa 300 dòng trong 2 giây)',
        paragraphs: [
          'Khi mở một trang lớn như Shopee hay Facebook, tab Network nhảy ra 200–300 dòng hỗn độn. Thay vì cuộn mắt tìm từng dòng, kỹ sư chuyên nghiệp gõ thẳng cú pháp lọc đặc biệt vào ô **Filter** góc trên bên trái:',
        ],
        table: {
          headers: ['Cú pháp gõ vào ô Filter', 'Ý nghĩa lọc', 'Khi nào cực kỳ hữu ích?'],
          rows: [
            ['`status-code:500` hoặc `status-code:401`', 'Chỉ hiện các request trả về đúng mã lỗi đó', 'Lọc tức thì các API chết hoặc hết hạn đăng nhập giữa hàng trăm dòng 200 OK.'],
            ['`larger-than:200k` (hoặc `1M`)', 'Chỉ hiện các file truyền qua mạng nặng hơn 200 KB', 'Bắt ngay ảnh chưa nén hoặc file JS phình to làm web 4G tải chậm.'],
            ['`domain:api.shopee.vn`', 'Chỉ hiện request gửi tới đúng tên miền API', 'Ẩn hết quảng cáo, Google Analytics và ảnh CDN để tập trung debug Backend.'],
            ['`-method:OPTIONS`', 'Dấu `-` đứng đầu nghĩa là **LOẠI TRỪ** (ẩn hết Preflight)', 'Làm sạch bảng Network khi làm việc với API cross-origin có nhiều OPTIONS.'],
            ['`has-response-header:set-cookie`', 'Chỉ hiện những API có gắn Cookie mới từ Server', 'Truy vết chính xác bước nào cấp Session Cookie khi đăng nhập / đăng xuất.'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Lộ phiên đăng nhập (Session Hijacking) khi chia sẻ file `.har` thô',
        scenario: 'Nhân viên hỗ trợ hoặc khách hàng xuất file `.har` lúc đang đăng nhập tài khoản quản trị rồi gửi lên nhóm Zalo / GitHub Issue công khai.',
        impact: 'File `.har` lưu nguyên văn mọi Request Header ở dạng văn bản rõ — bao gồm `Cookie: session_id=...` và `Authorization: Bearer ...`. Bất kỳ ai mở file đều copy được token để vào thẳng tài khoản đó mà không cần mật khẩu!',
        mitigation: 'Trên Chrome bản mới, dùng tùy chọn **Export HAR (sanitized)** (tự động xóa Cookie/Auth), hoặc mở file `.har` bằng VS Code tìm kiếm `cookie` / `authorization` và xóa sạch trước khi gửi.',
      },
      {
        title: 'Request hiện `(canceled)` hoặc `(failed) net::ERR_FAILED` khiến người mới tưởng server sập',
        scenario: 'Trang web vừa gửi API thì người dùng bấm chuyển sang trang khác, hoặc máy cài tiện ích chặn quảng cáo (uBlock/AdBlock), hoặc API bị trình duyệt chặn CORS.',
        impact: 'Dòng request hiện chữ đỏ `(failed)` dù thực tế Backend vẫn sống khỏe 100% và thậm chí chưa hề nhận được gói tin nào.',
        mitigation: 'Mở song song tab **Console** ngay bên dưới để đọc lý do thật (`blocked by client` là do AdBlock, `CORS policy` là do thiếu header CORS, `AbortError` là do code chủ động hủy).',
      },
      {
        title: 'Quên tắt `Slow 4G` hoặc `Offline` sau khi kiểm thử',
        scenario: 'Bạn bật giả lập `Slow 4G` để test trang web, sau đó chuyển sang tab khác làm việc nhưng vẫn để DevTools mở.',
        impact: 'Mọi trang web mở trong tab đó đều tải chậm như rùa hoặc báo mất mạng dù Wi-Fi hoàn toàn bình thường.',
        mitigation: 'Luôn kiểm tra biểu tượng tam giác cảnh báo màu vàng ở tên tab Network (dấu hiệu cho biết Throttling/Offline đang bật) và trả về `No throttling` ngay sau khi test xong.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Kiểm chứng tốc độ tải trang trước khi bàn giao',
        junior: 'Mở web trên laptop cắm cáp quang 300 Mbps, giữ nguyên cache cũ, thấy mở 0,3 giây rồi kết luận "web mượt lắm".',
        senior: 'Mở cửa sổ ẩn danh (không extension) + tích `Disable cache` + bật `Slow 4G` + sắp xếp cột `Time`/`Size` giảm dần để bắt đúng trải nghiệm tệ nhất của khách di động.',
      },
      {
        topic: 'Cách báo lỗi API cho đội Backend',
        junior: 'Nhắn tin "API đặt hàng bị lỗi rồi anh xem giúp em" mà không kèm payload hay mã lỗi.',
        senior: 'Chuột phải vào dòng lỗi → `Copy as cURL` (đã ẩn token) + chụp ảnh tab `Response` và mã `Status` / `X-Request-Id` gửi thẳng cho Backend.',
      },
      {
        topic: 'Điều tra lỗi xảy ra đúng lúc bấm nút chuyển trang',
        junior: 'Bấm đăng nhập xong thấy trang nhảy đi mất, bảng Network trắng tinh rồi bó tay không bắt được request.',
        senior: 'Bật sẵn `Preserve log` trước khi bấm nút để giữ trọn chuỗi `POST /login` → `302 Redirect` → `GET /dashboard` nguyên vẹn.',
      },
    ],
    myths: [
      {
        myth: 'Thấy dòng chữ đỏ trong tab Network chắc chắn là lỗi do lập trình viên Frontend viết sai.',
        truth: 'Màu đỏ chỉ báo request không thành công. Mã `500`, `502`, `503`, `504` là lỗi ở Backend/hạ tầng; `401/403` là thiếu quyền đăng nhập; `ERR_BLOCKED_BY_CLIENT` là do tiện ích chặn quảng cáo trên máy người dùng.',
      },
      {
        myth: 'File `.har` chỉ là file thống kê tốc độ vô hại nên gửi công khai đâu cũng được.',
        truth: 'Cực kỳ nguy hiểm! File `.har` thô lưu cả **Cookie, JWT Token, mật khẩu đăng nhập trong body** nếu bạn ghi log đúng lúc bấm Login. Phải luôn lọc sạch (sanitized) trước khi chia sẻ.',
      },
      {
        myth: 'Trang web hiện chữ xong rồi là toàn bộ mạng đã dừng tải.',
        truth: 'Nhiều trang hiện đại dùng lazy-loading và gọi API nền liên tục sau mốc `Load` (vạch đỏ), nên cột `Finish` ở đáy bảng vẫn có thể tiếp tục tăng khi bạn cuộn trang.',
      },
    ],
    references: [
      { label: 'Chrome DevTools — Network Features Reference', url: 'https://developer.chrome.com/docs/devtools/network/reference' },
      { label: 'Chrome DevTools — Inspect Network Activity', url: 'https://developer.chrome.com/docs/devtools/network' },
      { label: 'MDN — HTTP Archive (HAR) Format', url: 'https://developer.mozilla.org/en-US/docs/Glossary/HAR' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Báo điện tử Việt Nam',
      tag: 'Phân tích 100+ requests',
      title: '1 trang báo chỉ có 1 file HTML nhưng kéo theo hơn 120 request phụ',
      story:
        'Khi mở `vnexpress.net` trong tab ẩn danh với `Disable cache`, thanh tổng kết đáy bảng thường ghi nhận 110–180 requests, tổng `2–3 MB transferred` / `5–7 MB resources`. File HTML chính chỉ nặng vài chục KB, còn 80% dung lượng nằm ở ảnh bài viết và các mã đo lường/quảng cáo từ bên thứ ba.',
      takeaway: 'Muốn làm web nhanh, hãy nhìn cột `Size` và `Time` để tối ưu đúng 20% tài nguyên chiếm 80% dung lượng thay vì đoán mò.',
    },
    {
      app: 'Shopee / Tiki',
      tag: 'Lọc Fetch/XHR',
      title: 'Gõ từ khóa tìm kiếm mà cả trang không hề chớp tải lại',
      story:
        'Mở `shopee.vn`, bật DevTools → lọc **Fetch/XHR**, rồi gõ từ `"tai nghe"` vào ô tìm kiếm. Bạn sẽ thấy ngay một request API nhỏ chạy ngầm gửi chữ `"tai nghe"` lên máy chủ, nhận về một mảng JSON vài KB chứa các từ khóa gợi ý rồi tự vẽ danh sách thả xuống tức thì.',
      takeaway: 'Bộ lọc `Fetch/XHR` + tab con `Preview` biến mọi trang web hiện đại thành cuốn sách mở cho bạn học cách họ thiết kế API.',
    },
    {
      app: 'Cổng thanh toán & Đăng nhập OAuth (Google / VNPay)',
      tag: 'Preserve log',
      title: 'Truy vết chuỗi 4 lần chuyển hướng (Redirect) chỉ diễn ra trong 0,4 giây',
      story:
        'Khi bạn bấm "Đăng nhập bằng Google", trình duyệt nhảy qua 3–4 tên miền liên tiếp (`app.vn` → `accounts.google.com` → `app.vn/callback` → `app.vn/home`). Nếu không bật `Preserve log`, bạn chỉ thấy duy nhất trang cuối cùng và hoàn toàn mù tịt về mã lỗi nằm ở bước callback giữa đường.',
      takeaway: 'Bất cứ khi nào kiểm tra luồng Đăng nhập hay Thanh toán, phản xạ đầu tiên là tích **`Preserve log`**.',
    },
  ],
  lab: {
    summary: 'Tự tay mổ xẻ một trang web thật (`vnexpress.net`) bằng cả Chrome DevTools và lệnh đo timing trong Terminal để cảm nhận rõ từng pha mạng.',
    tools: ['Chrome DevTools', 'PowerShell', 'curl.exe'],
    steps: [
      {
        title: 'Bước 1: Mở tab ẩn danh và chuẩn bị bảng Network sạch',
        instruction: 'Trên Chrome, bấm **`Ctrl + Shift + N`** mở cửa sổ ẩn danh (để không bị Extension làm nhiễu) → bấm **`F12`** → chọn tab **Network** → tích vào ô **`Disable cache`**.',
        expectedOutput: 'Chấm tròn màu đỏ ở góc trên bên trái sáng; ô Disable cache đã được tích dấu chọn.',
      },
      {
        title: 'Bước 2: Tải `vnexpress.net` và đọc 4 chỉ số tổng kết ở đáy bảng',
        instruction: 'Gõ `https://vnexpress.net` rồi Enter. Đợi trang tải xong, nhìn dòng đáy bảng ghi lại 4 con số: tổng số `requests`, `transferred`, `resources` và `Load`. Sau đó bấm vào cột **`Size`** để sắp xếp từ lớn tới nhỏ xem file nào nặng nhất.',
        expectedOutput: 'Ví dụ: ~120 requests | ~2.5 MB transferred | ~5.5 MB resources | Load: ~1.8s.',
      },
      {
        title: 'Bước 3: Soi 6 pha Timing của dòng đầu tiên (tài liệu HTML)',
        instruction: 'Bấm vào dòng đầu tiên (`vnexpress.net`, Type = `document`) → mở tab con **Timing** ở khung bên phải. Quan sát xem `Waiting for server response (TTFB)` và `Content Download` mỗi khúc tốn bao nhiêu mili-giây.',
        command: 'node measure.mjs vnexpress.net',
        expectedOutput: 'DNS: ~0.018s | TCP: ~0.030s | TLS: ~0.042s | TTFB: ~0.110s | Total: ~0.152s',
        tip: 'Bạn có thể bấm **Chạy thử ngay** lệnh `node measure.mjs vnexpress.net` để đối chiếu số đo từng pha ngay trên khung Terminal!',
      },
      {
        title: 'Bước 4: Bật giả lập `Slow 4G` và chứng kiến tốc độ tụt dốc',
        instruction: 'Trên thanh công cụ Network, đổi **`No throttling`** thành **`Slow 4G`**, bấm **`F5`** tải lại trang và so sánh thời gian `Load` mới với Bước 2.',
        expectedOutput: 'Thời gian `Load` tăng gấp 5–8 lần; thanh màu xanh dương (Content Download) trên ảnh và JS kéo dài rõ rệt.',
        tip: 'Đo xong nhớ trả lại về **`No throttling`** ngay để không làm chậm trình duyệt!',
      },
      {
        title: 'Bước 5: Soi Response Headers bằng `curl.exe -I` và xuất file HAR an toàn',
        instruction: 'Thử chạy lệnh `curl.exe -I https://vnexpress.net` để xem nhanh Response Headers không cần mở trình duyệt, sau đó trên DevTools bấm biểu tượng mũi tên tải xuống (**Export HAR**) để xem cấu trúc JSON bên trong.',
        command: 'curl.exe -I https://vnexpress.net',
        expectedOutput: 'HTTP/2 200\ncontent-type: text/html; charset=utf-8\ncache-control: ...',
      },
    ],
    reflectionQuestions: [
      'Trong lần tải `vnexpress.net` vừa rồi, loại tài nguyên nào (ảnh, JS, HTML hay font) chiếm tổng dung lượng lớn nhất?',
      'Vì sao con số `transferred` ở đáy bảng Network lại nhỏ hơn hẳn con số `resources`?',
      'Nếu tab Timing của 1 API cho thấy `TTFB = 2.400 ms` còn `Content Download = 8 ms`, bạn sẽ báo cho đội Backend hay đội Frontend xử lý?',
    ],
  },
  quiz: [
    {
      id: 'm0-02-q1',
      kind: 'single',
      prompt: 'Bạn muốn ẩn toàn bộ ảnh, CSS, font để chỉ xem các cuộc gọi API lấy dữ liệu JSON. Bạn bấm bộ lọc nào trong tab Network?',
      options: ['Doc (Document)', 'Fetch/XHR', 'WS (WebSocket)', 'JS (JavaScript)'],
      correctIndex: 1,
      explanation: 'Bộ lọc `Fetch/XHR` chỉ giữ lại các yêu cầu gọi API bất đồng bộ từ JavaScript.',
    },
    {
      id: 'm0-02-q2',
      kind: 'single',
      prompt: 'Chỉ số `TTFB` (thanh màu xanh lá — Waiting for server response) trong tab Timing đo khoảng thời gian nào?',
      options: [
        'Từ lúc trình duyệt bắt đầu tra cứu DNS tới khi tải xong toàn bộ file HTML',
        'Từ khi nhận byte đầu tiên tới khi trình duyệt tải xong toàn bộ body',
        'Từ khi gửi xong request tới khi nhận byte phản hồi đầu tiên',
        'Từ khi trình duyệt gửi yêu cầu tới khi dựng xong cây DOM trên màn hình',
      ],
      correctIndex: 2,
      explanation: '`TTFB` (Time To First Byte) phản ánh độ trễ mạng cộng với thời gian Backend/Database xử lý để tạo ra byte đầu tiên.',
    },
    {
      id: 'm0-02-q3',
      kind: 'incident',
      context: 'Bạn đang điều tra lỗi nút "Đăng nhập". Vừa bấm nút xong thì trang tự chuyển hướng (redirect) về trang chủ, làm bảng Network bị xóa sạch không kịp thấy API `/login` trả mã gì.',
      prompt: 'Bạn cần bật công tắc nào trước khi bấm lại nút Đăng nhập?',
      options: ['Disable cache', 'Preserve log', 'Hide data URLs', 'Block request URL'],
      correctIndex: 1,
      explanation: '`Preserve log` giữ nguyên toàn bộ lịch sử request xuyên qua các lần chuyển trang hoặc reload.',
    },
    {
      id: 'm0-02-q4',
      kind: 'incident',
      context: 'Khách hàng kêu trang báo cáo doanh thu tải mất 4 giây. Bạn mở DevTools → Timing của API `GET /api/report` thấy: `DNS = 5ms`, `TCP+SSL = 35ms`, `Waiting (TTFB) = 3.850ms`, `Content Download = 12ms` (JSON chỉ 15 KB).',
      prompt: 'Nguyên nhân chậm chính nằm ở đâu?',
      options: [
        'Đường truyền mạng 4G yếu nên mất gần 4 giây để tải payload JSON 15 KB',
        'Trình duyệt chờ quá lâu ở bước bắt tay TLS/SSL do chứng chỉ sắp hết hạn',
        'Cấu hình DNS phân giải tên miền API chậm và thiếu bộ nhớ đệm cục bộ',
        'Backend hoặc Database xử lý truy vấn tạo báo cáo quá chậm',
      ],
      correctIndex: 3,
      explanation: 'DNS, TCP, SSL và Download đều cực nhanh (tổng ~52 ms); riêng `TTFB` chiếm tới 3.850 ms → cổ chai 100% ở phía Backend/Database.',
    },
    {
      id: 'm0-02-q5',
      kind: 'single',
      prompt: 'Trong cột Size, khi thấy chữ `(disk cache)` nghĩa là gì?',
      options: [
        'Trình duyệt đọc lại bản sao file đã lưu trên ổ đĩa, không tải qua mạng',
        'Trình duyệt đã tải file qua mạng nhưng ghi tạm xuống ổ đĩa vì thiếu RAM trống',
        'Máy chủ đọc tệp trực tiếp từ ổ cứng gốc thay vì lấy từ bộ nhớ đệm CDN/Redis',
        'Trình duyệt gửi yêu cầu kiểm tra và server trả về nguyên file nén từ ổ đĩa',
      ],
      correctIndex: 0,
      explanation: '`(disk cache)` cho biết trình duyệt tái sử dụng file đã cache cục bộ nên không tốn băng thông mạng và mất gần như 0 ms.',
    },
    {
      id: 'm0-02-q6',
      kind: 'single',
      prompt: 'Tại sao tuyệt đối không được gửi nguyên file `.har` chưa lọc lên diễn đàn công khai?',
      options: [
        'Chứa toàn bộ mã nguồn JavaScript chưa biên dịch và khóa riêng TLS của máy chủ web',
        'Chứa nguyên văn `Cookie`, `Authorization` token và dữ liệu phiên đăng nhập',
        'Lưu kèm mật khẩu Wi-Fi và cấu hình tường lửa Windows của máy tính đã xuất file',
        'Chứa địa chỉ MAC phần cứng và quyền quản trị cục bộ nên dễ bị điều khiển từ xa',
      ],
      correctIndex: 1,
      explanation: 'File `.har` thô lưu toàn bộ headers & body ở dạng JSON rõ chữ. Luôn dùng **Export HAR (sanitized)** hoặc xóa thủ công bí mật trước khi chia sẻ.',
    },
  ],
  interview: [
    {
      question: 'Nếu một trang web bị báo "chậm", bạn dùng tab Network để khoanh vùng nguyên nhân trong 2 phút đầu tiên như thế nào?',
      answer:
        'Mở tab ẩn danh + bật `Disable cache` → tải lại trang → sắp xếp cột `Time` và `Size` giảm dần. Sau đó mở tab con **Timing** của các request chậm nhất: nếu `TTFB` (xanh lá) cao → kiểm tra Backend/DB; nếu `Content Download` (xanh dương) dài → nén ảnh/JS hoặc chia nhỏ bundle; nếu `DNS/TCP/SSL` cao → đặt CDN gần người dùng hơn.',
    },
    {
      question: 'Phân biệt 2 con số `transferred` và `resources` ở thanh đáy bảng Network?',
      answer:
        '`transferred` là lượng byte thực sự truyền qua mạng (đã được nén bằng Gzip/Brotli và không tính các file lấy từ cache). `resources` là tổng kích thước thật sau khi giải nén toàn bộ tài nguyên dùng để dựng trang. Tỷ lệ `transferred / resources` càng nhỏ chứng tỏ nén và cache càng hiệu quả.',
    },
    {
      question: 'Khác biệt giữa `DOMContentLoaded` và `Load` ở đáy tab Network là gì?',
      answer:
        '`DOMContentLoaded` (vạch xanh dương) xảy ra khi trình duyệt tải và phân tích xong HTML + các script chặn render (chưa chờ ảnh). `Load` (vạch đỏ) chỉ xảy ra khi toàn bộ tài nguyên ban đầu kể cả ảnh, CSS, font và iframe đã tải xong 100%.',
    },
  ],
  deliverable: {
    title: 'Lập Báo cáo "Khám sức khỏe mạng" cho 1 trang web thật tại Việt Nam',
    brief: `Mở 1 trang báo hoặc thương mại điện tử (ví dụ \`vnexpress.net\`, \`tiki.vn\` hoặc \`shopee.vn\`) trong cửa sổ ẩn danh có bật \`Disable cache\`, rồi ghi lại 5 thông tin sau:
1) Tổng số \`requests\` và cặp chỉ số \`transferred\` / \`resources\`.
2) Mốc thời gian \`DOMContentLoaded\` và \`Load\` ở mạng Wi-Fi thường.
3) Request nào đứng đầu khi sắp xếp theo \`Time\` — nó chậm chủ yếu ở pha \`TTFB\` (xanh lá) hay \`Content Download\` (xanh dương)?
4) Bật \`Slow 4G\` và đo lại mốc \`Load\`.
5) Đề xuất 2 hành động tối ưu cụ thể dựa trên số liệu bạn vừa đo.`,
    rubric: [
      '30% Ghi đúng và đầy đủ cả 4 nhóm chỉ số đo thực tế từ DevTools (Requests, Transferred/Resources, DCL/Load, Slow 4G)',
      '35% Phân tích đúng pha chậm nhất trong tab `Timing` (`TTFB` vs `Content Download`) và chỉ đúng trách nhiệm (Backend vs Tài nguyên)',
      '35% Đưa ra ít nhất 2 đề xuất tối ưu bám sát đúng file nặng/chậm đã đo được (ví dụ chuyển ảnh WebP, lazy-load, bật nén Brotli, cache API)',
    ],
    sampleSolution: `- **Trang đo:** \`https://vnexpress.net\` (tab ẩn danh + \`Disable cache\`)
- **1) Tổng quan:** 124 requests · \`2.3 MB transferred\` / \`5.4 MB resources\` (nén giảm ~57% băng thông).
- **2) Tốc độ Wi-Fi:** \`DOMContentLoaded: 580 ms\` · \`Load: 1.75 s\`.
- **3) Thủ phạm chậm nhất:** File ảnh banner \`hero.jpg\` nặng 480 KB, \`TTFB = 45 ms\` (CDN nhanh) nhưng \`Content Download = 410 ms\` (file quá nặng).
- **4) Khi bật Slow 4G:** \`Load\` tăng vọt từ \`1.75 s\` lên \`11.4 s\` (gấp 6,5 lần!).
- **5) Đề xuất tối ưu:** (a) Chuyển ảnh banner sang định dạng **WebP/AVIF** giảm từ 480 KB xuống ~90 KB; (b) Gắn \`loading="lazy"\` cho 40 tấm ảnh nằm dưới màn hình đầu tiên để tiết kiệm > 1,5 MB lúc mới mở trang.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Một API `GET /products` trả về JSON chỉ nặng 20 KB nhưng `Time = 1.9s`. Làm sao bạn chứng minh với team Backend là lỗi nằm ở server của họ chứ không phải do mạng Wi-Fi văn phòng yếu?',
      expectedPoints: 'Mở tab con **Timing** (hoặc chạy `curl.exe -w`): chỉ rõ `DNS + TCP + SSL` chỉ tốn ~40 ms và `Content Download` tốn ~10 ms (chứng minh mạng rất tốt), trong khi riêng `Waiting (TTFB)` chiếm tới 1.850 ms → thời gian nằm hoàn toàn ở xử lý Backend/Database.',
    },
    {
      role: 'Security Lead',
      question: 'Khách hàng gặp lỗi khó tái hiện và gửi đề xuất xuất file `.har` gửi qua email hỗ trợ. Bạn cần hướng dẫn quy trình nào để đảm bảo an toàn dữ liệu?',
      expectedPoints: 'Bắt buộc hướng dẫn khách dùng **Export HAR (sanitized)** (loại bỏ `Cookie`, `Authorization`, `Set-Cookie`), yêu cầu không ghi log đúng thao tác nhập mật khẩu, truyền qua kênh mã hóa riêng (không gửi lên group chat/issue công khai) và xóa file ngay sau khi xử lý xong ticket.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao có những lúc `DOMContentLoaded` chỉ mất 400 ms nhưng `Load` lại kéo dài tới 15 giây?',
      expectedPoints: 'Vì `DOMContentLoaded` chỉ chờ HTML và script chặn render; còn `Load` phải chờ mọi tài nguyên phụ — chỉ cần 1 script quảng cáo/tracking bên thứ ba bị treo mạng hoặc 1 tấm ảnh chưa tối ưu nặng 8 MB là đủ kéo vạch đỏ `Load` lê thê tới 15 giây.',
    },
  ],
};
