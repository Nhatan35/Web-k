import type { Lesson } from '../../types';

export const m3_01_rendering: Lesson = {
  slug: 'm3-01-rendering',
  module: 3,
  order: 1,
  code: '3.1',
  title: 'Trình duyệt tải & hiển thị trang',
  subtitle: 'Từ byte HTML thô đến 60 khung hình/giây: DOM, CSSOM, Render Tree, Layout, Paint, async/defer và Core Web Vitals.',
  minutes: 22,
  level: 'intermediate',
  practicalGoal: {
    goal: 'Chẩn đoán được chính xác nguyên nhân khiến một trang web mở chậm, trắng màn hình hoặc nhảy giật bố cục, đồng thời tối ưu trực tiếp HTML, CSS, JavaScript để kéo xanh cả 3 chỉ số Core Web Vitals (LCP, INP, CLS).',
    applications: [
      {
        situation: 'Trang bán hàng trên điện thoại 4G bị trắng màn hình 3 giây mới hiện nội dung chính',
        howYouUseIt: 'Mở Chrome DevTools Performance và Network để phát hiện file CSS hoặc `<script>` đang chặn HTML Parser, chuyển script sang `defer`/`async`, tách Critical CSS và đặt `fetchpriority="high"` cho ảnh hero.',
      },
      {
        situation: 'Người dùng phàn nàn đang đọc bài hoặc bấm nút thanh toán thì màn hình đột ngột giật xuống làm bấm nhầm quảng cáo',
        howYouUseIt: 'Bật Layout Shift Regions trong DevTools, tìm các thẻ `<img>`, banner, widget tải trễ thiếu kích thước cố định, rồi khai báo sẵn `width`/`height`, `aspect-ratio` hoặc `min-height` để đưa CLS về gần 0.',
      },
      {
        situation: 'Hiệu ứng trượt menu, mở modal hoặc cuộn danh sách bị khựng giật trên điện thoại Android tầm trung',
        howYouUseIt: 'Kiểm tra Paint Flashing để xem animation nào đang kích hoạt Layout/Paint liên tục trên Main Thread, thay `left`/`top`/`width` bằng `transform` và `opacity` để chạy thẳng trên GPU ở 60 FPS.',
      },
    ],
    usedBy: ['Frontend Developer', 'Fullstack Developer', 'SEO & Performance Engineer', 'QA / Tester'],
  },
  outcomes: [
    'Mô tả rành mạch từng bước của Critical Rendering Path: HTML → DOM, CSS → CSSOM, Render Tree, Layout, Paint và GPU Composite',
    'Phân biệt chính xác `<script>`, `<script async>` và `<script defer>` cùng vai trò của Preload Scanner để tránh chặn hiển thị',
    'Đọc hiểu, đo lường và tối ưu thực chiến 3 chỉ số Core Web Vitals: LCP, INP và CLS bằng Chrome DevTools',
    'Giải thích vì sao animate `transform`/`opacity` luôn mượt 60 FPS còn sửa `width`/`top` hay đọc-ghi DOM xen kẽ gây giật (Layout Thrashing)',
  ],
  nodes: [
    { id: 'server', kind: 'server', label: 'Origin Server', sublabel: 'Trả HTML / API', x: 140, y: 150 },
    { id: 'cdn', kind: 'cdn', label: 'CDN Assets', sublabel: 'CSS, JS, Font, Ảnh', x: 140, y: 340 },
    { id: 'parser', kind: 'browser', label: 'HTML & CSS Parser', sublabel: 'Dựng DOM + CSSOM', x: 470, y: 150 },
    { id: 'js', kind: 'terminal', label: 'JS Engine (V8)', sublabel: 'Chạy <script>', x: 470, y: 340 },
    { id: 'paint', kind: 'browser', label: 'Layout & GPU Paint', sublabel: 'Render Tree → Pixel', x: 820, y: 245 },
  ],
  edges: [
    { from: 'server', to: 'parser', label: 'HTML Stream' },
    { from: 'cdn', to: 'parser', label: 'style.css' },
    { from: 'cdn', to: 'js', label: 'app.js' },
    { from: 'parser', to: 'js', label: 'Chặn / Nhường', dashed: true },
    { from: 'parser', to: 'paint', label: 'Render Tree' },
    { from: 'js', to: 'paint', label: 'Sửa DOM/CSSOM', dashed: true },
  ],
  steps: [
    {
      title: 'Vấn đề: Màn hình trắng xóa 3 giây dù mạng vẫn chạy bình thường!',
      shortTitle: 'Màn hình trắng',
      phase: 'problem',
      body: 'Bạn bấm vào một trang bán hàng trên điện thoại 4G. Dù gói `index.html` chỉ nặng 18 KB đã tải xong sau 150 ms, màn hình vẫn trắng trơn suốt 3 giây! Lý do là trong `<head>` đang nhét một file CSS 500 KB và một file `<script src="bundle.js">` đồng bộ nặng 800 KB chặn đứng quy trình vẽ trang.',
      callouts: [
        {
          kind: 'key',
          title: 'Trình duyệt không hiển thị nguyên chữ HTML thô',
          text: 'Từ những byte văn bản HTML đầu tiên cho đến khi hiện ra nút bấm, chữ và ảnh trên màn hình, trình duyệt phải đi qua một dây chuyền nhiều công đoạn gọi là **Critical Rendering Path (CRP)**.',
        },
      ],
      visibleNodes: ['server', 'cdn', 'parser', 'js'],
      highlight: ['parser', 'js'],
      packets: [
        { from: 'server', to: 'parser', type: 'response', label: '200 index.html (18 KB)' },
        { from: 'cdn', to: 'js', type: 'request', label: 'Đợi bundle.js (800 KB)...' },
        { from: 'parser', to: 'js', type: 'error', label: 'HTML Parser bị dừng khẩn cấp!' },
      ],
      metrics: { 'First Paint': '3.2 giây (quá chậm)', 'Trạng thái': 'Màn hình trắng xóa' },
    },
    {
      title: 'Bước 1: Đọc luồng byte HTML → tách Token → dựng cây `DOM`',
      shortTitle: 'Dựng cây DOM',
      phase: 'setup',
      body: 'Ngay khi gói TCP đầu tiên chứa HTML bay về, trình duyệt không chờ tải hết cả file mà đọc cuốn chiếu (streaming): chuyển byte thành ký tự UTF-8, cắt thành các thẻ mở/đóng (tokens) như `<body>`, `<h1>`, `<p>`, rồi ghép thành cây phân cấp **DOM (Document Object Model)** mô tả toàn bộ cấu trúc nội dung.',
      visibleNodes: ['server', 'parser'],
      highlight: ['parser'],
      packets: [
        { from: 'server', to: 'parser', type: 'response', label: 'HTML Bytes → Tokens → Cây DOM' },
      ],
      metrics: { 'Đầu vào': 'HTML Bytes (UTF-8)', 'Đầu ra': 'Cây DOM (cấu trúc thẻ)' },
    },
    {
      title: 'Bước 2: Gặp thẻ `<link rel="stylesheet">` → tải CSS và dựng cây `CSSOM`',
      shortTitle: 'Dựng CSSOM',
      phase: 'setup',
      body: 'Khi HTML Parser thấy `<link rel="stylesheet" href="style.css">`, nó gửi yêu cầu tải file CSS từ CDN rồi dựng cây **CSSOM (CSS Object Model)** chứa mọi quy tắc màu sắc, cỡ chữ, khoảng cách. Vì quy tắc CSS phía sau có thể ghi đè quy tắc phía trước (cascade), trình duyệt phải đợi tải và phân tích **xong toàn bộ CSS** mới dám vẽ trang!',
      callouts: [
        {
          kind: 'myth',
          title: 'CSS là Render-blocking, không chặn đọc HTML',
          text: 'Trong lúc đợi tải file CSS, HTML Parser vẫn tiếp tục đọc HTML để dựng DOM, nhưng bước **vẽ lên màn hình (Render)** buộc phải chờ CSSOM xong để tránh hiện trang thô xấu xí (FOUC).',
        },
      ],
      visibleNodes: ['server', 'cdn', 'parser'],
      highlight: ['cdn', 'parser'],
      packets: [
        { from: 'cdn', to: 'parser', type: 'response', label: 'style.css → Cây CSSOM' },
        { from: 'server', to: 'parser', type: 'response', label: 'Vẫn tiếp tục parse HTML...' },
      ],
      metrics: { 'CSS': 'Render-blocking', 'Lý do': 'Cần đủ CSSOM để tính style cuối' },
    },
    {
      title: 'Bước 3: Cái bẫy `<script>` đồng bộ — chặn đứng cả HTML Parser!',
      shortTitle: 'Script chặn',
      phase: 'problem',
      body: 'Nếu giữa đường HTML Parser đụng phải thẻ `<script src="app.js">` (không có `async` hay `defer`), nó buộc phải **dừng đọc HTML hoàn toàn**! Vì JavaScript có thể gọi `document.write()` hoặc đọc/sửa DOM và CSSOM ngay lập tức. Thậm chí nếu CSS phía trên chưa tải xong, JS còn phải chờ cả CSSOM xong rồi mới dám chạy!',
      visibleNodes: ['cdn', 'parser', 'js'],
      highlight: ['parser', 'js'],
      packets: [
        { from: 'parser', to: 'js', type: 'error', label: 'Tạm dừng Parser chờ JS!' },
        { from: 'cdn', to: 'js', type: 'request', label: 'Tải + biên dịch + chạy app.js' },
      ],
      metrics: { '<script> thường': 'Parser-blocking', 'Hậu quả': 'Đóng băng dựng DOM' },
    },
    {
      title: 'Bước 4: Ghép DOM + CSSOM thành `Render Tree` (chỉ giữ phần tử hiển thị)',
      shortTitle: 'Render Tree',
      phase: 'setup',
      body: 'Khi DOM và CSSOM sẵn sàng, trình duyệt kết hợp hai cây lại thành **Render Tree** — danh sách chính xác những hộp thực sự sẽ được vẽ ra. Mọi thẻ không hiển thị như `<head>`, `<meta>`, `<script>` và các phần tử có `display: none` đều bị loại bỏ hoàn toàn. Lưu ý: `visibility: hidden` và `opacity: 0` vẫn giữ chỗ nên vẫn nằm trong Render Tree!',
      visibleNodes: ['parser', 'paint'],
      highlight: ['parser', 'paint'],
      packets: [
        { from: 'parser', to: 'paint', type: 'event', label: 'DOM + CSSOM → Render Tree' },
      ],
      metrics: { 'display: none': 'Loại khỏi Render Tree', 'visibility: hidden': 'Vẫn chiếm chỗ Layout' },
    },
    {
      title: 'Bước 5: `Layout` (Reflow) — cầm thước đo tọa độ và kích thước từng hộp',
      shortTitle: 'Tính Layout',
      phase: 'setup',
      body: 'Dựa trên Render Tree và chiều rộng màn hình (viewport), công đoạn **Layout** (trên Firefox gọi là Reflow) tính ra tọa độ `(x, y)` và kích thước `(width, height)` chính xác đến từng pixel cho mọi phần tử. Nếu một phần tử đổi chiều rộng hay chèn thêm ảnh không có kích thước sẵn, cả cây phải tính lại Layout từ trên xuống dưới — rất tốn CPU!',
      visibleNodes: ['parser', 'paint'],
      highlight: ['paint'],
      packets: [
        { from: 'parser', to: 'paint', type: 'event', label: 'Tính tọa độ (x, y, w, h) cho từng hộp' },
      ],
      metrics: { 'Đầu ra Layout': 'Hộp hình học (Box Geometry)', 'Chi phí': 'Cao nếu lặp lại nhiều' },
    },
    {
      title: 'Bước 6: `Paint` tô pixel các lớp → `GPU Composite` ghép khung hình 60 FPS',
      shortTitle: 'Paint & GPU',
      phase: 'solution',
      body: 'Có sẵn vị trí từng hộp, công đoạn **Paint** (Rasterization) tô chữ, màu nền, viền, đổ bóng lên các lớp ảnh (layers). Cuối cùng, **GPU Compositor** ghép chồng các lớp lại thành khung hình hoàn chỉnh hiển thị lên màn hình. Muốn mượt **60 FPS**, toàn bộ chu trình JS → Style → Layout → Paint → Composite phải gói gọn trong **16.6 ms** mỗi khung hình!',
      callouts: [
        {
          kind: 'good',
          title: 'Đường tắt lên GPU cho Animation mượt 60 FPS',
          text: 'Thay đổi `transform` và `opacity` bỏ qua hoàn toàn cả **Layout** lẫn **Paint**, đi thẳng tới **GPU Composite** nên không làm giật Main Thread.',
        },
      ],
      visibleNodes: ['parser', 'paint'],
      highlight: ['paint'],
      packets: [
        { from: 'parser', to: 'paint', type: 'response', label: 'Paint Layers → GPU Composite (60 FPS)' },
      ],
      metrics: { 'Ngân sách 60 FPS': '16.6 ms / khung hình', 'transform/opacity': 'Chạy thẳng trên GPU' },
    },
    {
      title: 'Bước 7: Tối ưu CRP — `defer`/`async`, Critical CSS và ưu tiên ảnh Hero',
      shortTitle: 'Tối ưu CRP',
      phase: 'solution',
      body: 'Để phá bỏ màn hình trắng 3 giây: chuyển toàn bộ script ứng dụng sang `<script defer>` (tải song song nền, chạy đúng thứ tự sau khi đọc xong HTML), chuyển script độc lập như Analytics sang `async`, nhúng gọn **Critical CSS** cho màn hình đầu, và gắn `width`, `height`, `fetchpriority="high"` cho ảnh hero (tuyệt đối KHÔNG gắn `loading="lazy"` cho ảnh đầu trang!).',
      callouts: [
        {
          kind: 'changed',
          title: 'Trước và sau khi tối ưu Critical Rendering Path',
          text: 'Màn hình hiển thị phần tử chính (**LCP**) tụt từ `3.2 s` xuống còn `0.9 s`; độ giật nhảy bố cục (**CLS**) giảm từ `0.28` xuống `0.01`.',
        },
      ],
      visibleNodes: ['server', 'cdn', 'parser', 'js', 'paint'],
      highlight: ['server', 'paint'],
      packets: [
        { from: 'server', to: 'parser', type: 'response', label: 'HTML + Critical CSS gọn nhẹ' },
        { from: 'cdn', to: 'js', type: 'request', label: 'app.js (defer — tải nền song song)' },
        { from: 'parser', to: 'paint', type: 'response', label: 'Vẽ trang đầu chỉ trong 0.9 s!' },
      ],
      metrics: { 'LCP mới': '0.9 s (Tốt ≤ 2.5 s)', 'CLS mới': '0.01 (Tốt ≤ 0.1)' },
    },
    {
      title: 'Tóm tắt: Bảo vệ Main Thread & giữ xanh bộ 3 Core Web Vitals',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Toàn bộ việc đọc HTML, chạy JavaScript, tính Layout và Paint đều tranh nhau **1 Main Thread duy nhất**. Rút ngắn Critical Rendering Path giúp **LCP** nhanh (≤ 2.5 s), chia nhỏ tác vụ JS nặng giữ **INP** nhạy (≤ 200 ms), và chừa sẵn kích thước cho ảnh/quảng cáo giữ **CLS** ổn định (≤ 0.1).',
      visibleNodes: ['server', 'cdn', 'parser', 'js', 'paint'],
      highlight: ['parser', 'paint'],
      packets: [
        { from: 'parser', to: 'paint', type: 'response', label: 'LCP ≤ 2.5 s • INP ≤ 200 ms • CLS ≤ 0.1' },
      ],
      metrics: { 'LCP': 'Hiển thị nhanh', 'INP': 'Tương tác nhạy', 'CLS': 'Không nhảy bố cục' },
    },
  ],
  theory: {
    intro:
      'Mỗi khi bạn gõ một địa chỉ web và nhấn Enter, trình duyệt không đơn thuần "tải ảnh về chiếu" mà vận hành một dây chuyền biên dịch và đồ họa chặt chẽ gọi là **Critical Rendering Path (CRP)**. Hiểu rõ từng công đoạn trong dây chuyền này là ranh giới giữa một lập trình viên chỉ biết "làm cho chạy" và một kỹ sư biết làm web nhanh, mượt, chuẩn SEO.',
    beginnerAnalogy: {
      headline: 'Trình duyệt dựng trang web giống hệt đội thi công xây và trang trí một căn hộ mẫu!',
      story:
        '- **HTML → DOM** là bản vẽ khung căn hộ: có mấy phòng, cửa sổ đặt ở đâu, danh sách có mấy bộ bàn ghế.\n- **CSS → CSSOM** là bảng phối màu và quy chuẩn nội thất: tường sơn kem, ghế sofa dài 2 mét, tiêu đề treo tường màu xanh đậm.\n- **Render Tree** là danh sách các món đồ thực sự bày ra phòng (món nào đánh dấu `display: none` nghĩa là cất kho, bỏ hẳn khỏi danh sách thi công).\n- **Layout (Reflow)** là bước thợ cầm thước dây đo chính xác từng centimet xem bàn ghế nằm ở tọa độ nào để không va vào nhau.\n- **Paint & GPU Composite** là thợ sơn tô màu từng mảng rồi ghép các tấm kính/lớp trang trí lại thành căn hộ hoàn chỉnh.\n- Nếu giữa lúc đang đọc bản vẽ mà ông kiến trúc sư (**`<script>` đồng bộ**) hét lên *"Dừng cả công trường lại! Đợi tôi chạy đi mua bộ bàn ghế mới về sửa bản vẽ rồi mới làm tiếp!"*, toàn bộ thợ đứng hình nhìn nhau — đó chính là cảnh người dùng nhìn chằm chằm vào **màn hình trắng**!',
      mapping: [
        { realLife: 'Bản vẽ khung phòng & danh sách đồ đạc', techConcept: 'Cây DOM (Document Object Model)', meaning: 'Cấu trúc phân cấp các thẻ HTML như `<body>`, `<h1>`, `<img>` được đọc cuốn chiếu từ byte HTML.' },
        { realLife: 'Bảng màu sơn & kích thước nội thất', techConcept: 'Cây CSSOM (CSS Object Model)', meaning: 'Tập quy tắc màu sắc, font chữ, margin, flexbox áp cho từng nút DOM theo luật cascade.' },
        { realLife: 'Danh sách món đồ thực sự bày ra phòng', techConcept: 'Render Tree', meaning: 'Kết hợp DOM và CSSOM, loại bỏ hoàn toàn `<head>`, `<script>` và các phần tử `display: none`.' },
        { realLife: 'Cầm thước dây đo vị trí chính xác từng món', techConcept: 'Layout (Reflow)', meaning: 'Tính tọa độ `(x, y)` và kích thước pixel `(width, height)` cho từng hộp dựa trên khung nhìn.' },
        { realLife: 'Thợ sơn tô màu + ghép các lớp kính trong suốt', techConcept: 'Paint & GPU Composite', meaning: 'Tô pixel từng layer rồi để card đồ họa GPU ghép khung hình ở tốc độ 60–120 FPS.' },
      ],
    },
    sections: [
      {
        heading: '1. Tại sao trình duyệt phải chia thành 5 công đoạn (First Principles)?',
        paragraphs: [
          'Nhiều người mới thắc mắc: tại sao trình duyệt không đọc tới thẻ HTML nào thì vẽ thẳng pixel thẻ đó ra màn hình cho nhanh? Câu trả lời nằm ở bản chất **phân cấp và ghi đè (cascading)** của web. Một dòng CSS ở cuối file `style.css` có thể đổi toàn bộ thẻ `<p>` sang `display: none` hoặc chuyển bố cục từ cột dọc sang lưới ngang; một phần tử con nằm sâu bên trong có thể đẩy chiều cao của phần tử cha phình to ra.',
          'Vì vậy, trình duyệt bắt buộc phải tách rõ 3 pha: **hiểu cấu trúc và luật hiển thị** (DOM + CSSOM → Render Tree), **tính toán hình học không gian** (Layout), và **tô điểm ảnh + ghép lớp** (Paint + Composite). Nếu thiết kế cẩu thả buộc trình duyệt phải quay ngược lại bước Layout nhiều lần trong 1 giây, CPU điện thoại sẽ quá tải và khung hình lập tức rớt dưới 60 FPS.',
        ],
        bullets: [
          '**Streaming HTML Parser**: Trình duyệt đọc HTML theo từng gói TCP chảy về chứ không đợi tải xong 100% file mới parse.',
          '**Preload Scanner**: Khi HTML Parser bị tạm dừng vì `<script>` đồng bộ, một bộ quét phụ siêu nhẹ vẫn lướt trước phần HTML phía sau để phát hiện sớm URL của CSS, JS, ảnh và tải song song về mạng trước.',
          '**Main Thread dùng chung**: Parse HTML, chạy JavaScript, xử lý sự kiện click, tính Style, Layout và Paint đều dùng chung 1 luồng chính. Bất kỳ tác vụ JS nào chạy quá `50 ms` (Long Task) đều khiến trang bị đơ không phản hồi bấm chuột.',
        ],
      },
      {
        heading: '2. So sánh `<script>`, `<script async>` và `<script defer>`',
        paragraphs: [
          'Cách bạn khai báo thẻ `<script>` trong HTML quyết định trực tiếp việc HTML Parser có bị đóng băng giữa chừng hay không. Nhầm lẫn giữa 3 chế độ này là nguyên nhân phổ biến nhất gây màn hình trắng trên website thương mại điện tử.',
        ],
        table: {
          headers: ['Cách viết', 'Khi tải file JS', 'Khi chạy file JS', 'Thứ tự chạy', 'Dùng khi nào?'],
          rows: [
            ['`<script src="a.js">`', '**Chặn** HTML Parser', '**Chặn** HTML Parser', 'Đúng thứ tự xuất hiện', 'Hầu như tránh dùng trong `<head>`'],
            ['`<script async src="a.js">`', 'Tải song song nền', '**Chặn** Parser ngay khi tải xong', 'Không đảm bảo (ai xong trước chạy trước)', 'Script độc lập như Google Analytics, pixel quảng cáo'],
            ['`<script defer src="a.js">`', 'Tải song song nền', 'Chạy **sau khi đọc xong HTML**, ngay trước `DOMContentLoaded`', 'Đúng thứ tự xuất hiện', '**Khuyên dùng mặc định** cho code ứng dụng (React/Vue/app.js)'],
            ['`<script type="module">`', 'Tải song song nền', 'Mặc định hành xử như **`defer`**', 'Đúng thứ tự đồ thị import', 'Ứng dụng hiện đại dùng ES Modules (Vite, trình duyệt mới)'],
          ],
        },
      },
      {
        heading: '3. Ba con đường cập nhật khung hình & Ngân sách 16.6 ms cho 60 FPS',
        paragraphs: [
          'Khi JavaScript hoặc hiệu ứng CSS thay đổi giao diện, không phải thuộc tính nào cũng tốn chi phí như nhau. Thay đổi thuộc tính hình học (`width`, `height`, `top`, `left`, `margin`, `font-size`) bắt buộc trình duyệt chạy lại cả chuỗi nặng nhất **Layout → Paint → Composite**.',
          'Thay đổi màu sắc (`color`, `background-color`, `box-shadow`) bỏ qua được Layout nhưng vẫn phải chạy **Paint** tốn CPU. Chỉ riêng `transform` và `opacity` (trên phần tử đã được tách layer) mới nhảy thẳng tới **GPU Composite**, giữ mượt 60 FPS (16.6 ms/khung hình) hay 120 FPS (8.3 ms/khung hình).',
        ],
        code: {
          language: 'text',
          caption: 'So sánh 3 con đường Render Pipeline khi cập nhật CSS trên trình duyệt',
          content: `Đổi width / top / left / margin : JS -> Style -> Layout -> Paint -> Composite  (CHẬM - dễ tụt FPS)
Đổi color / background / shadow : JS -> Style -----------> Paint -> Composite  (TRUNG BÌNH)
Đổi transform / opacity         : JS -> Style --------------------> Composite  (SIÊU NHANH - GPU)

Ví dụ đo thời gian 1 khung hình chuẩn 60 FPS:
|<---------------------- 16.6 ms ---------------------->|
| JS (3ms) | Style (1ms) | Layout (2ms) | Paint (2ms) | GPU (1ms) | Rảnh (7.6ms) => MƯỢT!
| JS nặng 45 ms (Long Task) ==============================> BỎ QUA 2 KHUNG HÌNH => GIẬT KHỰNG!`,
        },
      },
      {
        heading: '4. Bộ 3 chỉ số Core Web Vitals thực chiến của Google',
        paragraphs: [
          'Google đo trải nghiệm thực tế của người dùng (Field Data / CrUX ở phân vị p75 — tức 75% lượt truy cập phải đạt chuẩn) thông qua 3 chỉ số **Core Web Vitals**. Điểm Core Web Vitals ảnh hưởng trực tiếp tới thứ hạng tìm kiếm Google SEO và tỷ lệ chuyển đổi mua hàng.',
        ],
        table: {
          headers: ['Chỉ số', 'Tên đầy đủ', 'Đo trải nghiệm gì?', 'Ngưỡng TỐT (p75)', 'Cách tối ưu trọng tâm'],
          rows: [
            ['**LCP**', 'Largest Contentful Paint', 'Thời gian hiển thị phần tử lớn nhất (ảnh hero / khối tiêu đề chính) trong màn hình đầu', '≤ 2.5 giây', 'Giảm TTFB, preload ảnh hero + `fetchpriority="high"`, bỏ lazy-load ảnh đầu trang, gọn Critical CSS'],
            ['**INP**', 'Interaction to Next Paint', 'Độ trễ tệ nhất từ lúc người dùng bấm/gõ đến khung hình phản hồi tiếp theo (thay FID từ 03/2024)', '≤ 200 ms', 'Chia nhỏ Long Task (> 50 ms), dùng `scheduler.yield()`, tối ưu DOM quá lớn (> 1,500 nút)'],
            ['**CLS**', 'Cumulative Layout Shift', 'Tổng mức độ xê dịch bố cục bất ngờ khi ảnh, quảng cáo, font tải trễ chèn vào trang', '≤ 0.1', 'Đặt sẵn `width`/`height` hoặc `aspect-ratio` cho mọi ảnh/khung quảng cáo, dùng `font-display: swap`'],
          ],
        },
      },
    ],
    edgeCases: [
      {
        title: 'Layout Thrashing (Ép trình duyệt tính Layout hàng trăm lần trong 1 vòng lặp)',
        scenario: 'Trong vòng `for` duyệt 200 thẻ sản phẩm, mỗi lượt bạn đọc thuộc tính hình học như `el.offsetHeight` hoặc `el.getBoundingClientRect()` rồi ngay dòng dưới lại ghi `el.style.height = h + "px"`.',
        impact: 'Thông thường trình duyệt gom thay đổi để tính Layout 1 lần cuối khung hình. Việc đọc kích thước ngay sau khi ghi ép trình duyệt phải tính lại toàn bộ Layout đồng bộ ngay lập tức (Forced Synchronous Layout) 200 lần liên tiếp, đóng băng Main Thread 300–600 ms!',
        mitigation: 'Tách thành 2 vòng lặp riêng: vòng 1 chỉ **đọc** toàn bộ kích thước vào mảng, vòng 2 chỉ **ghi** style đồng loạt (hoặc gom bước ghi vào `requestAnimationFrame`).',
      },
      {
        title: 'FOIT / FOUT và CLS nhảy nút do quên kích thước ảnh & Web Font tải trễ',
        scenario: 'Trang tin tức nhúng `<img src="banner.jpg">` không khai báo `width`/`height` và dùng font chữ tải từ CDN mà không đặt `font-display: swap`.',
        impact: 'Chữ bị tàng hình 2 giây đợi font (FOIT — Flash of Invisible Text); đến khi banner tải xong bất ngờ bung cao 300 px đẩy nút "Đọc tiếp" tụt xuống khiến khách bấm nhầm vào quảng cáo (CLS > 0.35).',
        mitigation: 'Bắt buộc khai báo `width`, `height` (hoặc CSS `aspect-ratio`) cho mọi `<img>`, `<iframe>`, khung quảng cáo và dùng `font-display: swap` kèm `size-adjust` cho font dự phòng.',
      },
      {
        title: 'Lạm dụng `will-change: transform` làm tràn RAM GPU trên điện thoại',
        scenario: 'Dev nghe nói `will-change: transform` giúp tạo GPU layer mượt hơn nên gắn thẳng vào `* { will-change: transform; }` hoặc cho cả 500 thẻ sản phẩm trong danh sách.',
        impact: 'Mỗi GPU layer tiêu tốn bộ nhớ đồ họa riêng (VRAM) để lưu ảnh bitmap. Tạo hàng trăm layer cùng lúc làm phình RAM gấp nhiều lần, khiến trình duyệt Safari trên iPhone tự động crash và tải lại trang!',
        mitigation: 'Chỉ gắn `will-change` cho đúng 1–2 phần tử thực sự sắp chạy animation (như ngăn kéo menu), và gỡ bỏ sau khi animation kết thúc.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Làm hiệu ứng trượt menu (Sidebar Slide-in)',
        junior: 'Animate thuộc tính `left: -300px` sang `left: 0px` bằng CSS transition — trên laptop mạnh thấy ổn nhưng sang điện thoại Android tầm trung trượt bị giật từng nấc.',
        senior: 'Dùng `transform: translateX(-100%)` sang `translateX(0)` để đẩy toàn bộ chuyển động sang GPU Compositor, giữ vững 60 FPS ngay cả khi Main Thread đang bận xử lý dữ liệu.',
      },
      {
        topic: 'Tối ưu ảnh Hero cho chỉ số LCP',
        junior: 'Gắn `loading="lazy"` cho TẤT CẢ mọi thẻ `<img>` trên trang với suy nghĩ "lazy load giúp web nhẹ hơn".',
        senior: 'TUYỆT ĐỐI không gắn `loading="lazy"` cho ảnh LCP nằm trong màn hình đầu (above the fold); thay vào đó đặt `fetchpriority="high"` và `<link rel="preload" as="image">`, chỉ lazy-load các ảnh nằm dưới nếp gấp.',
      },
      {
        topic: 'Đánh giá tốc độ trang web sau khi tối ưu',
        junior: 'Chạy Lighthouse 1 lần trên MacBook Pro gắn mạng cáp quang thấy 99 điểm rồi báo cáo "Web đã siêu nhanh!".',
        senior: 'Kiểm tra cả Lab Data (bật CPU 4x slowdown + Fast 3G) lẫn dữ liệu người dùng thật **Field Data (CrUX / RUM)** ở phân vị p75, tập trung vào nhóm thiết bị Android tầm trung và mạng 4G.',
      },
    ],
    myths: [
      {
        myth: 'Đặt thẻ `<link rel="stylesheet">` ở cuối thẻ `<body>` sẽ giúp trang web hiện nhanh hơn.',
        truth:
          'Sai! Đặt CSS ở cuối `<body>` khiến trình duyệt vẽ ra trang HTML thô xấu xí (FOUC — Flash of Unstyled Content), rồi ngay sau đó khi tải xong CSS lại phải tính Layout và vẽ lại toàn bộ màn hình gây nhảy giật CLS cực nặng. Chuẩn luôn là đặt CSS trong `<head>` và tách nhỏ Critical CSS.',
      },
      {
        myth: 'Chỉ cần nén ảnh Hero thật nhẹ (20–30 KB) là chắc chắn chỉ số LCP sẽ xanh.',
        truth:
          'Chưa chắc! Nếu ảnh hero chỉ được phát hiện sau khi tải file JS 500 KB (client-side rendering) hoặc giấu trong `background-image` của một file CSS tải muộn, trình duyệt phải chờ hết 2–3 vòng mạng mới bắt đầu tải ảnh, khiến LCP vẫn kéo dài 4–5 giây dù ảnh rất nhẹ.',
      },
      {
        myth: 'Chỉ số INP giống hệt FID cũ, chỉ cần tối ưu lúc mới mở trang là xong.',
        truth:
          'Sai! FID cũ chỉ đo đúng cú click đầu tiên. **INP** theo dõi **toàn bộ phiên làm việc** của người dùng (gõ ô tìm kiếm, bấm lọc sản phẩm, mở giỏ hàng) và lấy độ trễ tệ nhất (gần phân vị p98). Mọi đoạn JS xử lý sự kiện nặng sau khi trang đã tải xong đều kéo xấu INP.',
      },
    ],
    references: [
      { label: 'web.dev — Critical Rendering Path', url: 'https://web.dev/articles/critical-rendering-path' },
      { label: 'web.dev — Core Web Vitals (LCP, INP, CLS)', url: 'https://web.dev/articles/vitals' },
      { label: 'MDN — Populating the page: how browsers work', url: 'https://developer.mozilla.org/en-US/docs/Web/Performance/How_browsers_work' },
      { label: 'web.dev — Optimize Interaction to Next Paint (INP)', url: 'https://web.dev/articles/optimize-inp' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Báo điện tử Việt Nam',
      tag: 'CLS & Trải nghiệm đọc',
      title: 'Tại sao khung quảng cáo báo mạng luôn chừa sẵn hộp xám trước khi ảnh hiện?',
      story:
        'Các tòa soạn báo lớn từng nhận hàng loạt phản hồi khó chịu vì độc giả đang đọc dở đoạn mở bài thì banner quảng cáo 300×250 tải xong sau 1.5 giây, đẩy toàn bộ bài viết tụt xuống khiến họ bấm nhầm vào quảng cáo (điểm CLS vọt lên > 0.35 và bị Google giảm lưu lượng SEO). Giải pháp dứt điểm là khai báo sẵn hộp giữ chỗ `min-height: 250px` ngay trong CSS ban đầu để khi quảng cáo đổ vào không làm dịch chuyển bất kỳ dòng chữ nào.',
      takeaway: 'Giữ chỗ trước bằng `width`/`height`, `aspect-ratio` hoặc `min-height` là cách đơn giản và hiệu quả nhất để triệt tiêu CLS.',
    },
    {
      app: 'Shopee Web',
      tag: 'Tối ưu LCP trên mạng 4G',
      title: 'Đưa ảnh sản phẩm chính hiện ra dưới 1.5 giây trên điện thoại tầm trung',
      story:
        'Trên trang chi tiết sản phẩm có hàng chục thành phần nặng (đánh giá, gợi ý sản phẩm tương tự, khung chat, voucher), đội ngũ Shopee gắn `<link rel="preload" as="image" fetchpriority="high">` cho đúng tấm ảnh sản phẩm đầu tiên ngay trong `<head>` HTML trả từ server (SSR). Toàn bộ phần đánh giá và chat bên dưới được tải trì hoãn bằng `defer` và lazy-load để nhường 100% băng thông và Main Thread cho phần tử LCP.',
      takeaway: 'Thứ tự ưu tiên tài nguyên (Resource Prioritization) thường mang lại hiệu quả giảm LCP mạnh hơn cả việc cố nén thêm vài KB ảnh.',
    },
    {
      app: 'The Economic Times / Trang tin toàn cầu',
      tag: 'Tối ưu INP thực chiến',
      title: 'Giảm 50% tỷ lệ thoát trang nhờ kéo INP từ 600 ms xuống dưới 200 ms',
      story:
        'Khi phân tích dữ liệu người dùng thật (RUM), trang tin nhận thấy mỗi khi độc giả bấm mở menu chuyên mục hoặc chuyển tab trên Android tầm trung, màn hình bị đứng gần 0.6 giây do hàm JS vừa dựng lại hàng trăm nút DOM vừa chạy các script tracking quảng cáo trong cùng 1 tác vụ dài. Sau khi cắt nhỏ tác vụ dài, giảm số lượng nút DOM từ 3,000 xuống dưới 1,200 và dời tracking ra sau khung hình vẽ, INP giảm xuống ~160 ms và tỷ lệ thoát trang (bounce rate) giảm mạnh.',
      takeaway: 'Cây DOM quá phình to và các Long Task > 50 ms trên Main Thread là kẻ thù lớn nhất của chỉ số INP.',
    },
  ],
  lab: {
    folderPath: 'labs/m3-01-render-blocking',
    summary: 'Kết hợp Chrome DevTools (Performance, Rendering, Console) và Windows PowerShell `curl.exe` để tự tay đo Critical Rendering Path, săn lỗi Layout Shift / Paint thừa và kiểm tra thời gian hiển thị trên trang web thật.',
    tools: ['Chrome DevTools (Performance, Network, Console)', 'Windows PowerShell (curl.exe)'],
    steps: [
      {
        title: 'Kiểm tra HTML đầu vào và các thẻ `<script>`/`<link>` trong `<head>` bằng `curl.exe`',
        instruction: 'Mở Windows PowerShell và tải nhanh phần đầu HTML của một trang mẫu để quan sát cách tổ chức thẻ trong `<head>` (nhớ luôn dùng `curl.exe` trên Windows thay vì `curl`).',
        command: 'curl.exe -s -i https://example.com',
        expectedOutput: `HTTP/1.1 200 OK
Content-Type: text/html; charset=UTF-8
Cache-Control: max-age=604800

<!doctype html>
<html>
<head>
    <title>Example Domain</title>
    <style type="text/css">
    body { background-color: #f0f0f2; margin: 0; padding: 0; }
    </style>
</head>`,
        tip: 'Trang `example.com` nhúng thẳng Critical CSS vào thẻ `<style>` trong `<head>` và không có `<script>` chặn Parser nên vẽ trang gần như tức thì!',
      },
      {
        title: 'Đo các mốc thời gian tải & dựng trang ngay trong Chrome DevTools Console',
        instruction: 'Mở một trang web bất kỳ trên Chrome (ví dụ `https://vnexpress.net` hoặc chính khóa học này) → nhấn `F12` → chọn tab **Console** → chạy đoạn JavaScript sau để đọc chính xác các mốc `DOMContentLoaded` và `Load` từ Navigation Timing API.',
        command: `const nav = window.performance.getEntriesByType('navigation')[0];
console.table({
  TTFB_ms: Math.round(nav.responseStart - nav.requestStart),
  DOM_Interactive_ms: Math.round(nav.domInteractive),
  DOMContentLoaded_ms: Math.round(nav.domContentLoadedEventEnd),
  Full_Load_ms: Math.round(nav.loadEventEnd)
});`,
        expectedOutput: `┌─────────────────────┬────────┐
│ (index)             │ Values │
├─────────────────────┼────────┤
│ TTFB_ms             │ 142    │
│ DOM_Interactive_ms  │ 485    │
│ DOMContentLoaded_ms │ 512    │
│ Full_Load_ms        │ 1240   │
└─────────────────────┴────────┘`,
        tip: 'Khoảng chênh lệch giữa `TTFB_ms` và `DOM_Interactive_ms` cho thấy thời gian trình duyệt parse HTML và bị chặn bởi CSS/JS đồng bộ.',
      },
      {
        title: 'Đo trực tiếp phần tử LCP hiện tại bằng PerformanceObserver',
        instruction: 'Tiếp tục trong tab **Console**, chạy đoạn lệnh sau để xem phần tử nào đang là **LCP** của trang và mất bao nhiêu mili-giây để hiển thị.',
        command: `const observer = new window.PerformanceObserver((list) => {
  const entries = list.getEntries();
  const last = entries[entries.length - 1];
  console.log('LCP (ms):', Math.round(last.startTime), 'Element:', last.element);
});
observer.observe({ type: 'largest-contentful-paint', buffered: true });`,
        expectedOutput: 'LCP (ms): 860 Element: <h1 class="hero-title">...</h1>',
        tip: 'Bạn sẽ thấy chính xác thẻ HTML (`<h1>` hay `<img>`) nào quyết định điểm LCP — hãy ưu tiên preload đúng phần tử đó!',
      },
      {
        title: 'Ghi hình Flame Chart với CPU 4x slowdown & bật Paint Flashing',
        instruction: 'Chuyển sang tab **Performance** trong DevTools → bấm biểu tượng bánh răng chọn CPU `4x slowdown` và mạng `Fast 3G` → bấm **Record and reload page** (`Ctrl+Shift+E`). Sau đó nhấn `Ctrl+Shift+P` → gõ `Show Rendering` → tích **Paint flashing** và **Layout Shift Regions** rồi cuộn trang.',
        expectedOutput: 'Flame Chart tách rõ khối xanh dương (Parse HTML), tím (Layout), xanh lá (Paint), vàng (Evaluate Script). Trên màn hình, vùng nào bị vẽ lại sẽ nháy xanh lá; vùng nhảy bố cục sẽ nháy xanh dương.',
        tip: 'Một thanh menu trượt bằng `transform: translateX()` sẽ KHÔNG nháy xanh lá liên tục khi di chuyển!',
      },
    ],
    reflectionQuestions: [
      'Khi bật CPU `4x slowdown` trong Performance Panel, tổng thời gian màu vàng (JavaScript) chiếm bao nhiêu phần trăm so với thời gian Parse HTML?',
      'Tại sao Google thay thế chỉ số FID (chỉ đo cú click đầu tiên) bằng INP (đo xuyên suốt toàn bộ phiên tương tác)?',
      'Nếu bạn thấy trong tab Network có 1 file CSS lớn nằm ở đầu trang và 1 ảnh Hero có gắn `loading="lazy"`, thứ tự sửa lỗi nào sẽ kéo LCP xuống nhanh nhất?',
    ],
  },
  quiz: [
    {
      id: 'm3-01-q1',
      kind: 'single',
      prompt: 'Thứ tự chính xác của dây chuyền Critical Rendering Path trên trình duyệt là gì?',
      options: [
        'HTML + CSS → Layout → DOM Tree → Paint → GPU Composite',
        'DOM + CSSOM → Render Tree → Layout → Paint → Composite',
        'DOM + CSSOM → Layout → Render Tree → Composite → Paint',
        'JavaScript → DOM + CSSOM → Render Tree → Paint → Layout',
      ],
      correctIndex: 1,
      explanation: 'Trình duyệt dựng cây DOM và CSSOM, ghép chúng thành Render Tree (chỉ giữ phần tử nhìn thấy), tính tọa độ hình học ở bước Layout, tô pixel ở bước Paint rồi ghép các lớp trên GPU ở bước Composite.',
    },
    {
      id: 'm3-01-q2',
      kind: 'single',
      prompt: 'Phần tử nào dưới đây KHÔNG có mặt trong `Render Tree`?',
      options: [
        'Thẻ `<div style="visibility: hidden">` đang ẩn nội dung',
        'Thẻ `<div style="opacity: 0">` trong suốt hoàn toàn',
        'Thẻ `<div style="display: none">` và thẻ `<head>`',
        'Thẻ `<img>` chưa tải xong nhưng đã đặt rõ `width` và `height`',
      ],
      correctIndex: 2,
      explanation: '`display: none` và các thẻ metadata như `<head>`, `<meta>`, `<script>` bị loại hoàn toàn khỏi Render Tree. Ngược lại `visibility: hidden` và `opacity: 0` vẫn chiếm không gian hình học nên vẫn giữ lại trong Render Tree.',
    },
    {
      id: 'm3-01-q3',
      kind: 'incident',
      context: 'Trang tin tức vừa bổ sung một hộp tỷ giá vàng tải dữ liệu bằng JavaScript sau 1.2 giây rồi chèn thẳng vào đầu bài viết. Độc giả dùng điện thoại liên tục bấm nhầm vào banner quảng cáo và báo cáo Core Web Vitals trên Google Search Console báo đỏ.',
      prompt: 'Chỉ số Core Web Vitals nào bị hỏng nặng nhất và cách sửa triệt để là gì?',
      options: [
        'LCP bị ảnh hưởng nặng nhất; cần chuyển toàn bộ ảnh bài viết sang WebP và gắn `fetchpriority="high"`',
        'CLS bị hỏng; cần giữ chỗ cố định bằng `min-height` hoặc khung skeleton đúng chiều cao từ đầu',
        'INP bị tăng cao; cần tách hộp tỷ giá sang Web Worker để không chặn sự kiện bấm của người đọc',
        'TTFB bị chậm; cần lưu kết quả tỷ giá vàng vào Redis cache và nâng cấp máy chủ lên HTTP/3',
      ],
      correctIndex: 1,
      explanation: 'Nội dung chèn muộn đẩy các phần tử phía dưới tụt xuống chính là Layout Shift làm tăng vọt điểm **CLS**. Đặt sẵn khung `min-height` hoặc skeleton đúng chiều cao ngay từ HTML/CSS ban đầu sẽ giữ nguyên vị trí văn bản bên dưới.',
    },
    {
      id: 'm3-01-q4',
      kind: 'single',
      prompt: 'Điểm khác biệt cốt lõi giữa `<script async>` và `<script defer>` là gì?',
      options: [
        '`async` tải đồng bộ làm dừng ngay HTML Parser, còn `defer` mới tải song song ở nền không chặn trang',
        '`async` chạy ngay khi tải xong (dễ lộn thứ tự); `defer` đợi xong HTML và giữ đúng thứ tự',
        '`defer` cho phép đọc sửa trực tiếp cây DOM, còn `async` bị trình duyệt khóa quyền truy cập DOM',
        '`async` chỉ hoạt động với các tệp script bên thứ ba, còn `defer` chỉ chạy trên cùng Origin trang web',
      ],
      correctIndex: 1,
      explanation: 'Cả hai đều tải song song ở nền, nhưng `defer` tôn trọng đúng thứ tự các thẻ `<script>` và đợi HTML parse xong mới chạy (ngay trước `DOMContentLoaded`), rất an toàn cho code ứng dụng có phụ thuộc lẫn nhau.',
    },
    {
      id: 'm3-01-q5',
      kind: 'single',
      prompt: 'Để làm hiệu ứng trượt một thanh menu mượt 60 FPS trên điện thoại mà KHÔNG kích hoạt lại Layout và Paint, nên animate thuộc tính CSS nào?',
      options: [
        '`left`, `top` và `margin-left`',
        '`width` và `height`',
        '`transform` và `opacity`',
        '`padding` và `border-width`',
      ],
      correctIndex: 2,
      explanation: '`transform` và `opacity` được xử lý trực tiếp ở pha GPU Composite, bỏ qua hoàn toàn bước Layout và Paint tốn CPU trên Main Thread.',
    },
    {
      id: 'm3-01-q6',
      kind: 'incident',
      context: 'Trên trang danh sách 500 sản phẩm, mỗi khi người dùng gõ 1 ký tự vào ô lọc nhanh trên điện thoại Android tầm trung, màn hình đứng khựng khoảng 420 ms mới hiện ký tự vừa gõ. Lighthouse báo điểm INP là 450 ms (mức Kém).',
      prompt: 'Nguyên nhân gốc rễ nào gây ra INP 450 ms và hướng khắc phục đúng nhất?',
      options: [
        'Do tệp ảnh trong 500 sản phẩm chưa nén WebP và thiếu `loading="lazy"` nên làm nghẽn băng thông mạng 4G',
        'Hàm lọc chạy đồng bộ gây Long Task chặn Main Thread; cần tách tác vụ và ảo hóa danh sách',
        'Do thẻ `<link rel="stylesheet">` đặt trong `<head>` làm trình duyệt phải tính lại CSSOM mỗi lần gõ phím',
        'Do quên khai báo cố định `width` và `height` trên từng thẻ sản phẩm khiến trình duyệt nhảy bố cục CLS',
      ],
      correctIndex: 1,
      explanation: 'INP đo độ trễ từ thao tác người dùng đến khung hình phản hồi tiếp theo. Khi sự kiện `onInput` chạy một Long Task đồng bộ lọc và render lại 500 phần tử, Main Thread không thể vẽ ký tự mới lên ô input. Tách cập nhật nặng sang mức ưu tiên thấp hoặc ảo hóa danh sách giúp khung hình phản hồi ngay dưới 50 ms.',
    },
  ],
  interview: [
    {
      question: 'Tại sao CSS được gọi là tài nguyên "render-blocking", trong khi thẻ `<script>` thường (không có `async`/`defer`) lại gọi là "parser-blocking"?',
      answer:
        'Nếu trình duyệt vẽ DOM trước khi dựng xong CSSOM, người dùng sẽ thấy trang HTML thô vỡ bố cục rồi nhấp nháy nhảy loạn xạ (FOUC) — vì vậy trình duyệt tạm dừng công đoạn **vẽ (Render)** để đợi CSS tải xong (render-blocking), nhưng vẫn tiếp tục đọc HTML phía sau. Ngược lại, JavaScript có thể gọi `document.write()` hoặc đọc/sửa trực tiếp DOM ngay tại vị trí thẻ `<script>`, nên HTML Parser buộc phải **dừng hẳn việc đọc HTML** cho đến khi tải và chạy xong script đó (parser-blocking).',
    },
    {
      question: 'Bạn sẽ làm gì khi một trang React có chỉ số INP lên tới 480 ms (mức Kém) mỗi khi người dùng bấm lọc sản phẩm?',
      answer:
        'Trước tiên ghi hình bằng Chrome DevTools Performance (bật CPU 4x slowdown) để tìm chính xác các **Long Tasks (> 50 ms)** đang chiếm Main Thread. Sau đó xử lý theo 4 hướng: (1) dùng `startTransition` / `useTransition` để tách phản hồi tức thì của nút bấm khỏi việc render lại danh sách lớn; (2) chia nhỏ vòng lặp nặng và nhường Main Thread bằng `scheduler.yield()` hoặc `setTimeout(..., 0)`; (3) ảo hóa danh sách (List Virtualization) để DOM chỉ render đúng 15–20 phần tử nhìn thấy; (4) đẩy các phép tính/sắp xếp dữ liệu cực lớn sang Web Worker.',
    },
    {
      question: 'Layout Thrashing (Forced Synchronous Layout) xảy ra khi nào và làm sao tránh trong JavaScript thuần?',
      answer:
        'Layout Thrashing xảy ra khi code JavaScript xen kẽ liên tục giữa thao tác **ghi style** (làm vô hiệu hóa Layout cũ) và thao tác **đọc thuộc tính hình học** như `offsetHeight`, `clientWidth`, `getBoundingClientRect()` trong cùng một khung hình (đặc biệt trong vòng lặp). Để đọc được giá trị chính xác mới nhất, trình duyệt buộc phải tính toán lại toàn bộ Layout ngay lập tức ở mỗi vòng lặp. Cách tránh là áp dụng mẫu **Read-then-Write**: gom toàn bộ thao tác đọc vào một lượt đầu, lưu kết quả vào biến, sau đó mới gom toàn bộ thao tác ghi style vào lượt sau (tốt nhất trong `requestAnimationFrame`).',
    },
  ],
  deliverable: {
    title: 'Kiểm toán & tối ưu thẻ `<head>` cho trang Landing Page thương mại điện tử',
    brief: `Cho đoạn HTML sau đang bị LCP = 4.8 s và CLS = 0.28 trên mạng 4G:
\`\`\`html
<head>
  <script src="/analytics.js"></script>
  <script src="/vendor-react.js"></script>
  <script src="/app.js"></script>
  <link rel="stylesheet" href="/all-styles-400kb.css">
</head>
<body>
  <img src="/hero-banner.jpg" loading="lazy">
</body>
\`\`\`
Hãy viết lại đoạn HTML tối ưu để kéo LCP ≤ 2.0 s và CLS ≈ 0, kèm giải thích rõ từng thay đổi ảnh hưởng thế nào đến Critical Rendering Path.`,
    rubric: [
      '25% Chuyển `analytics.js` sang `async`, và `vendor-react.js` + `app.js` sang `defer` giữ đúng thứ tự phụ thuộc',
      '30% Bỏ `loading="lazy"` ở ảnh hero, thêm `width`, `height`, `fetchpriority="high"` và `<link rel="preload" as="image">`',
      '25% Tách Critical CSS inline cho phần màn hình đầu tiên và trì hoãn tải phần CSS không quan trọng',
      '20% Giải thích chính xác tác động của từng thay đổi lên DOM/CSSOM, Main Thread, LCP và CLS',
    ],
    sampleSolution: `\`\`\`html
<head>
  <!-- 1. Giúp Preload Scanner tải ngay ảnh Hero LCP ở độ ưu tiên cao nhất -->
  <link rel="preload" as="image" href="/hero-banner.webp" fetchpriority="high">

  <!-- 2. Nhúng gọn Critical CSS cho Header + Hero để vẽ ngay không chờ 400 KB CSS -->
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; }
    .hero { width: 100%; aspect-ratio: 2 / 1; display: block; }
  </style>
  <!-- Tải phần CSS còn lại không chặn Render -->
  <link rel="preload" as="style" href="/non-critical.css" onload="this.rel='stylesheet'">
  <noscript><link rel="stylesheet" href="/non-critical.css"></noscript>

  <!-- 3. Tải song song không chặn HTML Parser; giữ đúng thứ tự vendor -> app -->
  <script defer src="/vendor-react.js"></script>
  <script defer src="/app.js"></script>

  <!-- 4. Script theo dõi độc lập dùng async để chạy ngay khi tải xong -->
  <script async src="/analytics.js"></script>
</head>
<body>
  <!-- 5. Bỏ loading="lazy", đặt rõ width/height để giữ chỗ chống CLS -->
  <img class="hero" src="/hero-banner.webp" width="1200" height="600" fetchpriority="high" decoding="async" alt="Khuyến mãi nổi bật">
</body>
\`\`\`

**Giải thích tác động lên Critical Rendering Path:**
- Bỏ \`<script>\` đồng bộ giúp HTML Parser đọc thẳng xuống \`<body>\` không bị đóng băng.
- Tách Critical CSS giúp trình duyệt dựng xong CSSOM cốt lõi ngay trong gói HTML đầu tiên, rút ngắn thời gian First Paint và LCP.
- Bỏ \`loading="lazy"\` và thêm \`preload\` + \`fetchpriority="high"\` giúp trình duyệt tải ảnh Hero ngay lập tức thay vì đợi Layout xong.
- Khai báo \`width="1200" height="600"\` giúp trình duyệt chừa đúng không gian hình học từ đầu, triệt tiêu nhảy bố cục (CLS ≈ 0).`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Trình duyệt có tính năng Preload Scanner chạy song song với HTML Parser — nó giúp gì khi gặp thẻ `<script>` đồng bộ, và điểm mù lớn nhất của nó là gì?',
      expectedPoints: 'Khi HTML Parser bị tạm dừng vì một thẻ `<script>` đồng bộ, **Preload Scanner** vẫn quét lướt phần HTML phía sau để phát hiện sớm các URL CSS, JS, ảnh và gửi yêu cầu tải mạng song song trước. Tuy nhiên điểm mù của nó là chỉ nhìn thấy tài nguyên khai báo **tĩnh trong HTML** — nó hoàn toàn không phát hiện được ảnh hero hay JS được tạo động bằng JavaScript ở phía client.',
    },
    {
      role: 'Security Lead',
      question: 'Khi nhúng `<script async src="https://cdn-ben-thu-ba.com/analytics.js">` từ bên thứ ba để tối ưu tốc độ, rủi ro bảo mật nào có thể xảy ra và làm sao phòng ngừa ngay trong thẻ HTML?',
      expectedPoints: 'Nếu CDN bên thứ ba bị hack và kẻ tấn công chèn mã độc vào file `analytics.js`, mã độc sẽ chạy với toàn quyền trên Origin của trang web (đọc DOM, lấy thông tin thanh toán — tấn công Supply Chain / Magecart). Cần kết hợp **SRI (`integrity="sha384-..."` + `crossorigin="anonymous"`)** cho các file phiên bản cố định và thiết lập chặt header **Content-Security-Policy (`script-src`)** để giới hạn nguồn script được phép chạy.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao điểm Lighthouse chạy trên laptop công ty đạt 98/100 nhưng dữ liệu người dùng thật (CrUX / RUM) báo LCP tới 3.8 giây?',
      expectedPoints: 'Lighthouse là dữ liệu phòng thí nghiệm (**Lab Data**) chạy trên máy CPU mạnh, mạng ổn định, không có trạng thái đăng nhập hay redirect. Dữ liệu người dùng thật (**Field Data / RUM**) phản ánh đúng thực tế: điện thoại Android tầm trung CPU yếu, mạng 4G chập chờn, khoảng cách địa lý tới máy chủ xa làm TTFB cao và có thêm script quảng cáo/tracking thực. Đội vận hành phải luôn giám sát và tối ưu theo Field Data ở phân vị p75.',
    },
  ],
};
