import type { Lesson } from '../../types';

export const m0_02_devtools_network: Lesson = {
  slug: 'm0-02-devtools-network',
  module: 0,
  order: 2,
  code: '0.2',
  title: 'Đọc tab Network của DevTools',
  subtitle: 'Làm chủ chiếc "kính hiển vi" quan trọng nhất để soi mọi request của bất kỳ website nào.',
  minutes: 12,
  level: 'beginner',
  outcomes: [
    'Đọc hiểu các cột Name, Status, Type, Size, Time và biểu đồ Waterfall',
    'Biết dùng bộ lọc Fetch/XHR, Disable cache và Preserve log',
    'Giả lập mạng chậm (Slow 4G) để kiểm chứng trải nghiệm người dùng',
    'Biết xuất file HAR để lưu trữ hoặc chia sẻ nhật ký mạng',
  ],
  nodes: [
    { id: 'browser', kind: 'browser', label: 'Trang web', sublabel: 'vnexpress.net', x: 170, y: 230 },
    { id: 'devtools', kind: 'terminal', label: 'Tab Network', sublabel: 'Ghi chép request', x: 470, y: 110 },
    { id: 'server', kind: 'server', label: 'Web Server', sublabel: 'HTML · API', x: 820, y: 150 },
    { id: 'cdn', kind: 'cdn', label: 'CDN Ảnh/JS', sublabel: 'Ảnh · CSS · Font', x: 820, y: 320 },
  ],
  edges: [
    { from: 'browser', to: 'server', label: 'HTML / API' },
    { from: 'browser', to: 'cdn', label: 'Ảnh / CSS / JS' },
    { from: 'browser', to: 'devtools', label: 'Ghi log', dashed: true },
  ],
  steps: [
    {
      title: 'Mở 1 trang web không phải là 1 request!',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Khi bạn gõ `vnexpress.net` và bấm Enter, trình duyệt không chỉ tải 1 file duy nhất. Nó tải file HTML đầu tiên, đọc bên trong rồi tải tiếp hàng chục file CSS, JavaScript, font chữ và ảnh.',
      visibleNodes: ['browser', 'server', 'cdn'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET / (HTML)' },
        { from: 'server', to: 'browser', type: 'response', label: 'index.html' },
        { from: 'browser', to: 'cdn', type: 'request', label: '50+ ảnh, CSS, JS' },
      ],
      metrics: { 'Số request': '80–150', 'Dung lượng': '3–6 MB' },
    },
    {
      title: 'Bật tab Network để nhìn thấy toàn bộ',
      shortTitle: 'Ghi log',
      phase: 'setup',
      body: 'Tab Network chỉ ghi lại các request diễn ra **sau khi bạn mở DevTools**. Hãy mở F12 → Network trước, rồi bấm F5 tải lại trang.',
      visibleNodes: ['browser', 'devtools', 'server', 'cdn'],
      highlight: ['devtools'],
      packets: [{ from: 'browser', to: 'devtools', type: 'event', label: 'Bắt đầu ghi log' }],
      metrics: { 'Trạng thái ghi': 'Đang bật (chấm đỏ)' },
    },
    {
      title: 'Tích "Disable cache" để đo đúng lần tải đầu',
      shortTitle: 'Disable cache',
      phase: 'setup',
      body: 'Mặc định trình duyệt lưu ảnh/CSS vào ổ đĩa (disk cache) cho nhanh. Khi cần kiểm tra mạng thật, hãy tích **Disable cache** để trình duyệt bắt buộc tải lại từ server.',
      visibleNodes: ['browser', 'devtools', 'cdn'],
      highlight: ['devtools'],
      packets: [
        { from: 'browser', to: 'cdn', type: 'request', label: 'Tải mới 100%' },
        { from: 'cdn', to: 'browser', type: 'response', label: '200 OK (không dùng cache)' },
      ],
      metrics: { 'Cache': 'Đã tắt', 'Độ chính xác': 'Giống khách mới' },
      callouts: [
        {
          kind: 'good',
          text: 'Tùy chọn Disable cache chỉ có hiệu lực khi cửa sổ DevTools đang mở — đóng DevTools đi trình duyệt lại cache bình thường.',
        },
      ],
    },
    {
      title: 'Đọc biểu đồ Waterfall: request nào chặn trang?',
      shortTitle: 'Waterfall',
      phase: 'solution',
      body: 'Biểu đồ `Waterfall` ở cột ngoài cùng bên phải cho thấy mỗi request tốn thời gian ở đâu: màu xanh lá nhạt là chờ `TTFB` (server suy nghĩ), màu xanh dương là tải dữ liệu về.',
      visibleNodes: ['browser', 'devtools', 'server'],
      highlight: ['server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'Chờ TTFB...' },
        { from: 'server', to: 'browser', type: 'response', label: 'Content Download' },
      ],
      metrics: { 'TTFB (xanh lá)': 'Server xử lý', 'Download (xanh dương)': 'Tải dữ liệu' },
    },
    {
      title: 'Lọc Fetch/XHR để tách riêng dữ liệu API',
      shortTitle: 'Lọc API',
      phase: 'solution',
      body: 'Trang web hiện đại có quá nhiều ảnh và script làm rối mắt. Bấm bộ lọc **Fetch/XHR** để chỉ xem những request gọi API lấy dữ liệu JSON (như danh sách sản phẩm, giá tiền, giỏ hàng).',
      visibleNodes: ['browser', 'devtools', 'server'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'GET /api/products' },
        { from: 'server', to: 'browser', type: 'response', label: 'JSON (12 KB)' },
      ],
      metrics: { 'Bộ lọc': 'Fetch/XHR', 'Kết quả': 'Chỉ hiện API' },
    },
    {
      title: 'Preserve log: giữ lịch sử khi chuyển trang',
      shortTitle: 'Preserve log',
      phase: 'solution',
      body: 'Khi bạn bấm đăng nhập, trình duyệt tự chuyển sang trang khác và **xóa sạch** bảng Network cũ. Tích **Preserve log** để giữ lại toàn bộ dấu vết trước khi chuyển trang.',
      visibleNodes: ['browser', 'devtools'],
      highlight: ['devtools'],
      packets: [{ from: 'browser', to: 'devtools', type: 'event', label: 'Giữ lại log cũ' }],
      metrics: { 'Preserve log': 'Đang bật' },
    },
    {
      title: 'Giả lập Slow 4G & xuất file HAR',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Mạng Wi-Fi nhà bạn có thể rất nhanh, nhưng khách hàng đi ngoài đường chỉ có 4G yếu. Dùng mục **Throttling → Slow 4G** để kiểm chứng, và bấm nút mũi tên tải xuống để xuất file `HAR` gửi cho kỹ sư.',
      visibleNodes: ['browser', 'devtools', 'server', 'cdn'],
      packets: [
        { from: 'browser', to: 'server', type: 'request', label: 'Slow 4G' },
        { from: 'server', to: 'browser', type: 'response', label: 'Xuất file .har' },
      ],
      metrics: { 'Giả lập': 'Slow 4G', 'Xuất log': '.har (JSON)' },
    },
  ],
  theory: {
    intro:
      'Chrome DevTools tab Network là công cụ bạn sẽ mở hàng trăm lần. Ngay cả khi bạn chưa biết viết một dòng code nào, chỉ cần biết đọc 5 cột trong bảng này là bạn đã nhìn thấu toàn bộ cách một website tải dữ liệu về máy bạn.',
    beginnerAnalogy: {
      headline: 'Tab Network giống như chiếc "hóa đơn siêu thị có bấm giờ từng món"',
      story:
        'Bạn cứ tưởng mở một trang báo là máy tính chỉ đi mua **1 món duy nhất**. Thực tế, khi bạn bước vào trang chủ `vnexpress.net`, trình duyệt giống như người đi siêu thị mua **hơn 100 món nhỏ** (1 tờ danh sách HTML, 50 tấm ảnh, 20 file trang trí CSS, 30 file hiệu ứng JS).\nTab Network ghi lại **hóa đơn chi tiết từng món**: món nào mua thành công (`200`), món nào lấy luôn đồ cũ có sẵn trong tủ lạnh ở nhà cho đỡ phải ra đường (`disk cache`), món nào đứng chờ nhân viên vào kho tìm quá lâu (`TTFB`), và món nào quá nặng khuân về mệt nghỉ (`Content Download`)!',
      mapping: [
        {
          realLife: 'Lấy đồ ăn có sẵn trong tủ lạnh nhà',
          techConcept: 'Cache / `(disk cache)`',
          meaning: 'Trình duyệt dùng lại ảnh/file đã lưu từ lần vào trước, không cần tải lại qua mạng nên nhanh 0 ms.',
        },
        {
          realLife: 'Tự khóa tủ lạnh, bắt buộc ra siêu thị mua mới 100%',
          techConcept: 'Disable cache',
          meaning: 'Dùng khi muốn đo tốc độ thật giống như một khách hàng mới tinh lần đầu ghé web.',
        },
        {
          realLife: 'Đứng chờ nhân viên chạy vào kho lấy hàng',
          techConcept: '`TTFB` (Waiting for server)',
          meaning: 'Khoảng thời gian trình duyệt ngồi chờ máy chủ xử lý để gửi về mẩu dữ liệu đầu tiên.',
        },
        {
          realLife: 'Khuân thùng hàng từ quầy thu ngân ra xe',
          techConcept: 'Content Download',
          meaning: 'Thời gian tải toàn bộ dung lượng file về máy — file càng nặng hoặc mạng 4G càng yếu thì khúc này càng dài.',
        },
      ],
    },
    sections: [
      {
        heading: 'Ý nghĩa các cột quan trọng trong tab Network',
        paragraphs: ['Mỗi dòng trong bảng Network đại diện cho đúng 1 yêu cầu HTTP/HTTPS mà trình duyệt gửi đi.'],
        table: {
          headers: ['Cột', 'Ý nghĩa', 'Ví dụ'],
          rows: [
            ['Name', 'Tên tài nguyên hoặc đường dẫn cuối của URL', '`products?page=1`, `logo.png`'],
            ['Status', 'Mã trạng thái HTTP server trả về', '`200` (OK), `304` (dùng cache), `404` (không thấy), `500` (lỗi server)'],
            ['Type', 'Loại tài nguyên', '`document` (HTML), `fetch`/`xhr` (API), `jpeg`, `script`'],
            ['Size', 'Dung lượng truyền qua mạng (trên) / sau khi giải nén (dưới)', '`14.2 kB` hoặc `(disk cache)`'],
            ['Time', 'Tổng thời gian từ lúc bắt đầu gửi tới lúc tải xong', '`185 ms`'],
          ],
        },
      },
      {
        heading: 'Đọc thanh Timing của một request',
        paragraphs: [
          'Khi bấm vào một dòng bất kỳ rồi chọn tab con **Timing**, bạn sẽ thấy thời gian được chia nhỏ ra từng pha: `Queueing` (xếp hàng), `DNS Lookup` (tìm IP), `Initial connection` (bắt tay TCP), `SSL` (bắt tay TLS), `Waiting for server response` (`TTFB`), và `Content Download`.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Lộ dữ liệu nhạy cảm khi chia sẻ file HAR',
        scenario: 'Nhân viên xuất file `.har` lúc đang đăng nhập tài khoản quản trị rồi gửi lên nhóm chat công khai nhờ hỗ trợ.',
        impact: 'File `.har` chứa nguyên văn header `Cookie` và `Authorization: Bearer ...` → bất kỳ ai có file đều có thể chiếm quyền đăng nhập (Session Hijacking).',
        mitigation: 'Luôn dùng tùy chọn "Export HAR (sanitized)" trên Chrome bản mới, hoặc mở file JSON kiểm tra và xóa sạch token/cookie trước khi gửi.',
      },
      {
        title: 'Request bị "(canceled)" hoặc "(failed) net::ERR_FAILED"',
        scenario: 'Trang web vừa gọi API thì người dùng bấm chuyển trang, hoặc request bị chặn bởi CORS / AdBlocker.',
        impact: 'Người mới tưởng backend sập trong khi thực tế request chưa từng đi tới server hoặc bị trình duyệt hủy ở phía client.',
        mitigation: 'Mở tab Console song song tab Network để xem thông báo lý do chính xác (CORS, AdBlock hay AbortController).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Đánh giá tốc độ tải trang',
        junior: 'Mở trên máy Mac/PC cắm cáp quang 300 Mbps, bật cache sẵn, thấy load 0.3s rồi kết luận "web nhanh lắm".',
        senior: 'Luôn test ở tab ẩn danh + tích **Disable cache** + bật **Slow 4G** để nhìn đúng trải nghiệm tệ nhất của khách hàng di động.',
      },
    ],
    myths: [
      {
        myth: 'Thấy chữ đỏ trong tab Network chắc chắn là lỗi của frontend.',
        truth:
          'Màu đỏ chỉ báo request thất bại (4xx, 5xx hoặc bị ngắt mạng). Ví dụ mã `502` hay `500` là lỗi phía backend/server, còn `400` thường do dữ liệu client gửi lên sai.',
      },
      {
        myth: 'File HAR hoàn toàn vô hại nên gửi công khai lên mạng xã hội được.',
        truth:
          'Cẩn thận! File `HAR` có thể chứa cả **Cookie đăng nhập**, `Authorization` token và dữ liệu cá nhân trong request. Luôn kiểm tra hoặc xóa token trước khi chia sẻ công khai.',
      },
    ],
    references: [
      { label: 'Chrome DevTools Network Reference', url: 'https://developer.chrome.com/docs/devtools/network' },
    ],
  },
  realWorld: [
    {
      app: 'VNExpress / Báo điện tử',
      tag: 'Phân tích trang thật',
      title: 'Một trang báo bình thường tải hơn 100 request',
      story:
        'Nếu bạn mở `vnexpress.net` với Disable cache, thanh trạng thái dưới cùng của tab Network thường báo 100–180 requests và 3–5 MB dữ liệu. Trong đó chỉ có 1 request là HTML chính; phần còn lại là ảnh bài báo, CSS, JavaScript và các script đo lường/quảng cáo từ bên thứ ba.',
      takeaway: 'Trang web chậm thường không phải do file HTML, mà do hàng chục ảnh nặng hoặc script bên thứ ba.',
    },
    {
      app: 'Shopee',
      tag: 'Fetch/XHR',
      title: 'Tìm kiếm sản phẩm mà trang không tải lại',
      story:
        'Khi bạn gõ "tai nghe" vào ô tìm kiếm trên Shopee, hãy lọc **Fetch/XHR** trong tab Network. Bạn sẽ thấy trình duyệt gửi request âm thầm tới API gợi ý từ khóa, nhận về một danh sách JSON rồi vẽ ngay menu thả xuống mà không cần reload cả trang.',
      takeaway: 'Bộ lọc Fetch/XHR giúp bạn nhìn thấy toàn bộ "cuộc trò chuyện dữ liệu" giữa web và backend.',
    },
  ],
  lab: {
    summary: 'Tự tay phân tích trang `vnexpress.net` bằng Chrome DevTools và so sánh tốc độ giữa Wi-Fi và Slow 4G.',
    tools: ['Chrome DevTools'],
    steps: [
      {
        title: 'Mở Network và tắt Cache',
        instruction: 'Mở tab ẩn danh trên Chrome, bấm `F12` → chọn tab **Network** → tích vào ô **Disable cache**.',
        expectedOutput: 'Chấm tròn ghi log màu đỏ ở góc trên bên trái đang sáng.',
      },
      {
        title: 'Truy cập vnexpress.net và đọc tổng kết',
        instruction: 'Gõ `https://vnexpress.net` và đợi trang tải xong. Nhìn thanh tổng kết dưới cùng của bảng Network.',
        expectedOutput: 'Thấy số lượng requests, lượng dữ liệu `transferred`, `resources` và thời gian `Load`.',
      },
      {
        title: 'Bật giả lập Slow 4G và tải lại',
        instruction: 'Ở thanh công cụ Network, đổi mục **No throttling** thành **Slow 4G** rồi bấm `F5` tải lại trang.',
        expectedOutput: 'Thời gian `Load` tăng gấp nhiều lần; thanh Waterfall kéo dài rõ rệt ở pha Content Download.',
        tip: 'Nhớ chuyển lại về No throttling sau khi thử xong để lướt web không bị chậm!',
      },
      {
        title: 'Xuất file HAR',
        instruction: 'Bấm biểu tượng mũi tên tải xuống (**Export HAR**) ở góc trên bảng Network và lưu thử một file `.har`. Mở bằng VS Code để thấy bên trong nó thực chất là file JSON.',
      },
    ],
    reflectionQuestions: [
      'Trong lần tải trang VNExpress, loại file nào (ảnh, JS, HTML, font) chiếm dung lượng lớn nhất?',
      'Sự khác nhau giữa chỉ số `transferred` và `resources` ở thanh dưới cùng là gì? (Gợi ý: nén gzip/brotli).',
    ],
  },
  quiz: [
    {
      id: 'm0-02-q1',
      kind: 'single',
      prompt: 'Bạn muốn xem riêng các request gọi API lấy dữ liệu JSON, ẩn hết ảnh và CSS. Bạn chọn bộ lọc nào trong tab Network?',
      options: ['Img', 'Fetch/XHR', 'Font', 'CSS'],
      correctIndex: 1,
      explanation: 'Bộ lọc Fetch/XHR chỉ hiển thị các yêu cầu gọi API bất đồng bộ từ JavaScript.',
    },
    {
      id: 'm0-02-q2',
      kind: 'single',
      prompt: 'Chỉ số `TTFB` (Waiting for server response) trong tab Timing đo điều gì?',
      options: [
        'Thời gian trình duyệt vẽ ảnh lên màn hình',
        'Thời gian từ lúc gửi request tới khi nhận được byte phản hồi đầu tiên từ server',
        'Tổng dung lượng file tải về',
        'Thời gian gõ URL của người dùng',
      ],
      correctIndex: 1,
      explanation: 'TTFB (Time To First Byte) phản ánh độ trễ mạng cộng với thời gian backend xử lý để sinh ra byte dữ liệu đầu tiên.',
    },
    {
      id: 'm0-02-q3',
      kind: 'incident',
      context: 'Bạn đang điều tra lỗi khi bấm nút "Đăng nhập". Vừa bấm nút xong thì trang tự chuyển hướng (redirect) về trang chủ, làm bảng Network bị xóa trắng không kịp xem API login trả về mã gì.',
      prompt: 'Bạn cần bật tùy chọn nào trong tab Network để không mất log?',
      options: ['Disable cache', 'Offline', 'Preserve log', 'Hide data URLs'],
      correctIndex: 2,
      explanation: 'Preserve log giữ nguyên lịch sử các request xuyên qua nhiều lần chuyển trang hoặc tải lại trang.',
    },
    {
      id: 'm0-02-q4',
      kind: 'single',
      prompt: 'Cần lưu ý điều gì quan trọng trước khi gửi file `.har` cho người lạ trên mạng?',
      options: [
        'File HAR rất nặng, trên 10 GB',
        'File HAR có thể chứa cookie đăng nhập và token xác thực nhạy cảm',
        'File HAR chứa virus hệ thống',
        'File HAR không mở được trên máy khác',
      ],
      correctIndex: 1,
      explanation: 'File HAR lưu cả request headers (Cookie, Authorization). Nếu gửi công khai, người khác có thể chiếm phiên đăng nhập của bạn.',
    },
    {
      id: 'm0-02-q5',
      kind: 'single',
      prompt: 'Trong cột Size, khi bạn thấy chữ `(disk cache)` nghĩa là gì?',
      options: [
        'Ổ cứng máy bạn bị đầy',
        'Trình duyệt lấy lại file đã lưu sẵn trên ổ đĩa mà không cần tải qua mạng',
        'Server không tồn tại file đó',
        'Request bị lỗi bảo mật',
      ],
      correctIndex: 1,
      explanation: '(disk cache) cho biết trình duyệt tái sử dụng bản sao đã lưu ở ổ đĩa cục bộ nên thời gian tải gần như 0 ms.',
    },
  ],
  interview: [
    {
      question: 'Nếu một trang web tải rất chậm, bạn dùng tab Network để khoanh vùng nguyên nhân thế nào?',
      answer:
        'Nhìn vào Waterfall và Timing: nếu `TTFB` quá cao (> 1s) thì vấn đề thường nằm ở backend/database; nếu `Content Download` dài thì file/ảnh quá nặng hoặc chưa nén; nếu `DNS`/`SSL` lâu thì kiểm tra cấu hình DNS/CDN.',
    },
  ],
  deliverable: {
    title: 'Báo cáo "Khám sức khỏe mạng" cho 1 trang web thật bạn hay dùng',
    brief: 'Mở 1 trang báo hoặc thương mại điện tử (như vnexpress.net hoặc tiki.vn) với Disable cache: ghi lại 1) Tổng số request, 2) Dung lượng transferred vs resources, 3) Request nào chậm nhất (chậm ở pha TTFB hay Download?), 4) Thời gian Load khi bật Slow 4G.',
    rubric: [
      '30% Ghi đúng đủ 4 chỉ số thực đo từ DevTools',
      '35% Phân tích đúng nguyên nhân request chậm nhất dựa vào tab Timing (TTFB vs Content Download)',
      '35% Đề xuất 1–2 hướng cải thiện hợp lý (nén ảnh, lazy load, tối ưu API)',
    ],
    sampleSolution: `Ví dụ mẫu (vnexpress.net):\n- Tổng: ~120 requests · 2.4 MB transferred / 5.1 MB resources (đã nén ~53%).\n- Request chậm nhất: ảnh banner 450 KB chưa tối ưu WebP, chậm chủ yếu ở Content Download.\n- Khi bật Slow 4G: thời gian Load tăng từ ~1.8s lên ~11s.\n- Đề xuất: chuyển ảnh sang WebP/AVIF, bật lazy-loading cho ảnh nằm ngoài màn hình đầu tiên.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Sự khác nhau giữa chỉ số `DOMContentLoaded` (vạch xanh dương) và `Load` (vạch đỏ) ở đáy bảng Network là gì?',
      expectedPoints: '`DOMContentLoaded` nổ khi trình duyệt tải và phân tích xong HTML + script chặn render (chưa chờ ảnh). `Load` chỉ nổ khi toàn bộ tài nguyên kể cả ảnh, CSS, iframe đều tải xong.',
    },
    {
      role: 'Security Lead',
      question: 'Vì sao không bao giờ được đính kèm file `.har` thô lên một GitHub Issue công khai?',
      expectedPoints: 'File `.har` lưu toàn bộ request/response headers và body ở dạng văn bản rõ — bao gồm Cookie phiên đăng nhập, JWT token và dữ liệu cá nhân của người xuất file.',
    },
  ],
};
