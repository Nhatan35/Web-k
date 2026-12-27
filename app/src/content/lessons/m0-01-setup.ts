import type { Lesson } from '../../types';

export const m0_01_setup: Lesson = {
  slug: 'm0-01-setup',
  module: 0,
  order: 1,
  code: '0.1',
  title: 'Cài đặt bộ đồ nghề',
  subtitle: 'Làm chủ từ con số 0: Terminal vs Shell, biến PATH, bẫy curl trên Windows và bộ 4 "kính hiển vi" soi mạng thật.',
  minutes: 18,
  level: 'beginner',
  practicalGoal: {
    goal: 'Giúp bạn làm chủ cửa sổ dòng lệnh PowerShell và cài đủ 4 công cụ chẩn đoán mạng thật trên Windows để tự tay kiểm chứng mọi bài học thay vì đọc lý thuyết suông.',
    applications: [
      {
        situation: 'Tự sửa lỗi môi trường khi nhận máy mới hoặc tải dự án trên GitHub',
        howYouUseIt: 'Dùng `where.exe` và hiểu biến `PATH` để xử lý trong 30 giây các lỗi kinh điển như `"node is not recognized"` hay `ExecutionPolicy` chặn `npm`.',
      },
      {
        situation: 'Kiểm tra nhanh một website/API còn sống hay chết không cần mở trình duyệt',
        howYouUseIt: 'Gõ `curl.exe -v https://...` để xem thẳng mã trạng thái, Headers và chứng chỉ HTTPS mà không bị Cache hay Extension trình duyệt làm nhiễu.',
      },
      {
        situation: 'Chạy 21 bài lab thực hành tự dựng Server TCP, HTTP, CORS, JWT ngay trên máy',
        howYouUseIt: 'Dùng PowerShell + Node.js để tự mở cổng thật trên `127.0.0.1` và dùng Wireshark bắt từng gói tin bay qua Wi-Fi.',
      },
    ],
    usedBy: ['Người mới bắt đầu', 'Frontend / Backend', 'QA / Tester', 'DevOps / IT Support'],
  },
  outcomes: [
    'Phân biệt chính xác Terminal (khung cửa sổ) và Shell (PowerShell / CMD) trên Windows',
    'Hiểu tận gốc cách Windows duyệt biến môi trường `PATH` từ trên xuống và dùng `where.exe` soi lệnh trùng',
    'Tránh được bẫy alias `curl` trong PowerShell 5.1 bằng cách dùng đúng `curl.exe`',
    'Biết khi nào dùng Chrome DevTools (HTTP) và khi nào cần Wireshark (gói tin TCP/UDP/DNS)',
  ],
  nodes: [
    { id: 'you', kind: 'browser', label: 'Chrome DevTools', sublabel: 'Soi HTTP (Lớp 7)', x: 165, y: 115 },
    { id: 'term', kind: 'terminal', label: 'PowerShell', sublabel: 'curl.exe · node · ping', x: 165, y: 340 },
    { id: 'path', kind: 'router', label: 'Windows PATH', sublabel: 'Danh sách tìm .exe', x: 500, y: 225 },
    { id: 'wire', kind: 'server', label: 'Wireshark', sublabel: 'Bắt gói TCP/UDP/DNS', x: 835, y: 115 },
    { id: 'node', kind: 'server', label: 'Node.js Runtime', sublabel: 'Chạy server thực hành', x: 835, y: 340 },
  ],
  edges: [
    { from: 'term', to: 'path', label: 'Tra cứu lệnh' },
    { from: 'path', to: 'node', label: 'Tìm thấy node.exe' },
    { from: 'you', to: 'wire', label: 'Gói tin đi qua Wi-Fi', dashed: true },
    { from: 'term', to: 'wire', label: 'Gói tin đi qua Wi-Fi', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Vì sao học mạng bằng chữ suông rất dễ quên?',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Mỗi khi bạn mở Shopee hay YouTube, trình duyệt âm thầm gửi hàng trăm yêu cầu qua Internet nhưng **giấu sạch phía sau giao diện đẹp**. Nếu chỉ đọc lý thuyết mà không tự tay nhìn thấy gói tin chạy thật trên máy mình, kiến thức sẽ bay màu chỉ sau vài ngày.',
      visibleNodes: ['you'],
      highlight: ['you'],
      packets: [],
      metrics: { 'Công cụ sẵn sàng': '1 / 4', 'Góc nhìn': 'Chỉ thấy bề mặt' },
      callouts: [
        {
          kind: 'key',
          text: 'Nguyên tắc của khóa học này: **Học khái niệm nào → tự tay đo và nhìn tận mắt trên máy Windows ngay bài đó!**',
        },
      ],
    },
    {
      title: 'Bước 2: Bộ 4 "kính hiển vi" miễn phí cho cả khóa học',
      shortTitle: '4 công cụ',
      phase: 'setup',
      body: 'Xuyên suốt 12 Module, ta dùng đúng 4 công cụ miễn phí mà kỹ sư thật dùng mỗi ngày: **Chrome DevTools** (soi HTTP/HTTPS), **PowerShell + `curl.exe`** (gửi request trần trụi bằng lệnh), **Node.js** (tự dựng `Server` nhỏ để thử nghiệm), và **Wireshark** (soi từng `Packet` ở tầng sâu nhất).',
      visibleNodes: ['you', 'term', 'node', 'wire'],
      packets: [
        { from: 'you', to: 'wire', type: 'request', label: 'Soi HTTP (DevTools)' },
        { from: 'term', to: 'wire', type: 'dns', label: 'Bắt gói sâu (Wireshark)' },
      ],
      metrics: { 'Công cụ': '4 / 4 miễn phí', 'Hệ điều hành': 'Windows 10/11' },
      callouts: [
        {
          kind: 'good',
          text: 'Bạn không cần cài hết cùng lúc: Module 0–1 chỉ cần Chrome, PowerShell và Node.js. Wireshark đến bài 1.4 mới cần dùng!',
        },
      ],
    },
    {
      title: 'Bước 3: Terminal khác gì Shell? Vì sao chọn PowerShell?',
      shortTitle: 'Terminal/Shell',
      phase: 'setup',
      body: '**Terminal** (như Windows Terminal) là *cái khung cửa sổ* hiển thị chữ và nhận phím bấm. Còn **Shell** (như PowerShell hay CMD) là *bộ não bên trong* đọc câu lệnh bạn gõ rồi ra lệnh cho Windows thực thi. Trên Windows hiện đại, **PowerShell** mạnh hơn và ít lỗi font/lệnh hơn CMD cũ rất nhiều.',
      visibleNodes: ['term'],
      highlight: ['term'],
      packets: [],
      metrics: { 'Khung cửa sổ': 'Windows Terminal', 'Bộ thông dịch': 'PowerShell' },
      callouts: [
        {
          kind: 'myth',
          title: 'Hay nhầm lẫn',
          text: 'Nhiều người tưởng CMD và PowerShell giống hệt nhau. Thực tế PowerShell hỗ trợ nhiều lệnh hiện đại, UTF-8 tốt hơn và chạy mượt với toàn bộ bài lab Node.js.',
        },
      ],
    },
    {
      title: 'Bước 4: Cái bẫy kinh điển của người dùng Windows — `curl` vs `curl.exe`',
      shortTitle: 'Bẫy curl',
      phase: 'problem',
      body: 'Trong Windows PowerShell 5.1 (bản cài sẵn trên Windows), nếu bạn gõ `curl https://shopee.vn`, PowerShell **không chạy công cụ curl thật** mà tự chuyển thành lệnh `Invoke-WebRequest` có cú pháp khác hoàn toàn! Chỉ khi gõ đủ đuôi **`curl.exe`** thì Windows mới gọi đúng chương trình curl chuẩn quốc tế.',
      visibleNodes: ['term', 'path'],
      highlight: ['term'],
      packets: [
        { from: 'term', to: 'path', type: 'error', label: 'curl → Alias PowerShell!' },
        { from: 'path', to: 'term', type: 'response', label: 'curl.exe → Hàng chuẩn ✓' },
      ],
      metrics: { 'Lệnh bẫy': 'curl (alias)', 'Lệnh chuẩn': 'curl.exe' },
      callouts: [
        {
          kind: 'changed',
          title: 'Quy tắc vàng trên Windows',
          text: 'Cứ thấy hướng dẫn mạng trên Internet ghi `curl ...`, hãy thêm `.exe` thành **`curl.exe ...`** khi gõ trong PowerShell Windows!',
        },
      ],
    },
    {
      title: 'Bước 5: Khi bạn gõ `node -v`, máy tính tìm file ở đâu?',
      shortTitle: 'Biến PATH',
      phase: 'solution',
      body: 'Máy tính có hàng trăm nghìn file trên ổ `C:`. Khi bạn gõ gọn mỗi chữ `node`, PowerShell không tự đi lục cả ổ cứng mà mở một danh sách thư mục định sẵn gọi là biến môi trường **`PATH`**, rồi dò từng thư mục theo thứ tự từ trên xuống dưới.',
      visibleNodes: ['term', 'path', 'node'],
      highlight: ['path'],
      packets: [
        { from: 'term', to: 'path', type: 'request', label: 'Gõ: node -v' },
        { from: 'path', to: 'node', type: 'request', label: 'Dò C:\\Program Files\\nodejs\\' },
        { from: 'node', to: 'term', type: 'response', label: 'Tìm thấy → v22.x LTS' },
      ],
      metrics: { 'Biến hệ thống': 'PATH', 'Cơ chế': 'Dò từ trên xuống' },
    },
    {
      title: 'Bước 6: Thứ tự trong `PATH` quyết định bản nào được chạy!',
      shortTitle: 'Thứ tự PATH',
      phase: 'solution',
      body: 'Windows **dừng lại ngay ở file khớp đầu tiên**. Nếu trước đây máy bạn có cài một bản Node cũ nằm ở dòng số 2 của `PATH`, còn bản mới nằm ở dòng số 8, thì gõ `node -v` vẫn ra bản cũ! Lệnh **`where.exe node`** sẽ liệt kê tất cả file trùng tên theo đúng thứ tự ưu tiên.',
      visibleNodes: ['term', 'path', 'node'],
      highlight: ['path', 'node'],
      packets: [
        { from: 'term', to: 'path', type: 'request', label: 'where.exe node' },
        { from: 'path', to: 'term', type: 'response', label: 'In ra dòng #1 đang chạy' },
      ],
      metrics: { 'Lệnh kiểm tra': 'where.exe <tên>', 'Quy tắc': 'Khớp đầu tiên thắng' },
    },
    {
      title: 'Bước 7: Vì sao vừa cài xong mà gõ `node -v` vẫn báo lỗi đỏ?',
      shortTitle: 'Lỗi PATH cũ',
      phase: 'problem',
      body: 'Khi gặp dòng chữ đỏ `"node" is not recognized`, đừng vội cài lại! Mỗi cửa sổ PowerShell chỉ chụp lại một **bản sao biến `PATH` đúng lúc cửa sổ đó mở ra**. Nếu bạn cài Node trong lúc PowerShell đang mở sẵn, cửa sổ cũ không hề biết có thư mục mới — chỉ cần **đóng đi mở lại PowerShell mới** là chạy ngay!',
      visibleNodes: ['term', 'path'],
      highlight: ['term'],
      packets: [{ from: 'term', to: 'path', type: 'error', label: 'PATH cũ chưa có nodejs!' }],
      metrics: { 'Nguyên nhân': 'Bản sao PATH cũ', 'Cách sửa': 'Tắt mở lại Terminal' },
      callouts: [
        {
          kind: 'key',
          text: 'Mẹo nhớ suốt đời: Cài bất kỳ công cụ dòng lệnh nào (Node, Git, Python, Docker) xong → **luôn mở cửa sổ Terminal mới** trước khi kiểm tra!',
        },
      ],
    },
    {
      title: 'Bước 8: Phân công rõ giữa Chrome DevTools và Wireshark',
      shortTitle: 'Wireshark',
      phase: 'solution',
      body: 'Chrome DevTools chỉ nhìn thấy cuộc nói chuyện ở **tầng trên cùng (HTTP/HTTPS)** bên trong trình duyệt. Còn **Wireshark** (kèm driver **Npcap**) ngồi sát card Wi-Fi của Windows nên bắt được cả gói tin `TCP` bắt tay 3 bước, gói `UDP` và truy vấn `DNS` của mọi phần mềm trên máy.',
      visibleNodes: ['you', 'term', 'wire'],
      highlight: ['wire'],
      packets: [
        { from: 'you', to: 'wire', type: 'event', label: 'Bắt TCP / TLS (L3-L7)' },
        { from: 'term', to: 'wire', type: 'dns', label: 'Bắt DNS / UDP cổng 53' },
      ],
      metrics: { 'DevTools': 'Lớp 7 (HTTP)', 'Wireshark': 'Lớp 2 → 7 (Mọi gói tin)' },
    },
    {
      title: 'Bước 9: Đủ 4 món đồ nghề — sẵn sàng vào bài 0.2!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Chỉ cần mở được PowerShell, chạy được `node -v`, `where.exe node` và `curl.exe --version`, bạn đã vượt qua rào cản khó chịu nhất của người mới. Sang bài 0.2 ta sẽ mở Chrome DevTools làm kính hiển vi soi trang web thật!',
      visibleNodes: ['you', 'term', 'path', 'node', 'wire'],
      packets: [
        { from: 'term', to: 'path', type: 'request', label: 'node -v & curl.exe' },
        { from: 'path', to: 'node', type: 'response', label: 'Sẵn sàng!' },
      ],
      metrics: { 'Bài kế tiếp': '0.2 DevTools Network' },
    },
  ],
  theory: {
    intro:
      'Rất nhiều người mới học web sợ màn hình đen có chữ (Terminal) vì trông giống phim hacker. Thực chất, Terminal chỉ là cách **nhắn tin trực tiếp với hệ điều hành** bằng câu lệnh ngắn thay vì bấm chuột. Hiểu rõ cách cửa sổ lệnh hoạt động trong 10 phút hôm nay sẽ giúp bạn tự tin làm sạch mọi bài thực hành suốt 12 Module.',
    beginnerAnalogy: {
      headline: 'Hãy tưởng tượng máy tính là một căn bếp lớn, còn bạn là Bếp trưởng!',
      story:
        '- Bình thường bạn dùng chuột bấm biểu tượng giống như **đi chỉ tay vào hình từng món trên bảng** (dễ dùng nhưng chậm và không điều khiển được chi tiết).\n- Mở **PowerShell** giống như bạn **đứng đọc thẳng câu lệnh cho anh phụ bếp**: *"Lấy cho tôi con dao `node` kiểm tra phiên bản (`-v`)!"*.\n- Vì căn bếp có hàng trăm ngăn kéo, anh phụ bếp không tự đoán mà mở một **cuốn sổ ghi thứ tự các ngăn kéo cần lục** — cuốn sổ đó chính là biến môi trường **`PATH`**.\n- Nếu bạn vừa mua con dao `node` mới bỏ vào ngăn số 12 nhưng anh phụ bếp vẫn đang cầm **tờ sổ photo cũ** trước lúc mua, anh ấy sẽ báo *"Không thấy con dao `node`!"*. Bạn chỉ cần **đóng cửa sổ PowerShell cũ rồi mở cửa sổ mới** (đưa cuốn sổ mới cập nhật) là anh phụ bếp tìm thấy ngay!\n- Còn nếu trong ngăn số 2 có con dao cũ cùn và ngăn số 12 có con dao mới sắc, anh phụ bếp dò từ ngăn 1 trở đi nên sẽ **lấy ngay con dao ở ngăn số 2**. Lệnh `where.exe node` chính là cách hỏi anh ấy: *"Tất cả các con dao tên `node` đang nằm ở những ngăn nào vậy?"*.',
      mapping: [
        {
          realLife: 'Chỉ tay vào hình món ăn trên màn hình',
          techConcept: 'Giao diện đồ họa (GUI)',
          meaning: 'Bấm chuột vào icon Chrome, nút cài đặt… trực quan nhưng không thấy được header/gói tin bên dưới.',
        },
        {
          realLife: 'Cái bảng gọi món gắn trên tường bếp',
          techConcept: 'Terminal (Windows Terminal)',
          meaning: 'Ứng dụng khung cửa sổ hỗ trợ mở nhiều tab, chọn font, màu sắc và hiển thị chữ.',
        },
        {
          realLife: 'Anh phụ bếp nghe lệnh và làm theo',
          techConcept: 'Shell (PowerShell / CMD)',
          meaning: 'Chương trình chạy bên trong Terminal để đọc câu lệnh bạn gõ, tìm file thực thi và trả kết quả.',
        },
        {
          realLife: 'Cuốn sổ thứ tự các ngăn kéo để lục đồ',
          techConcept: 'Biến môi trường `PATH`',
          meaning: 'Danh sách thư mục Windows dò từ trên xuống; gặp file `.exe` khớp tên đầu tiên là chạy ngay.',
        },
        {
          realLife: 'Kính lúp soi món ăn vs máy chụp X-quang đường ống',
          techConcept: 'DevTools vs Wireshark',
          meaning: 'DevTools soi yêu cầu HTTP trong trình duyệt; Wireshark soi mọi gói tin TCP/UDP/DNS đi qua Wi-Fi.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Phân biệt rõ 4 khái niệm dễ nhầm: Windows Terminal, PowerShell 5.1, PowerShell 7 và CMD',
        paragraphs: [
          'Người mới trên Windows thường nghe 4 cái tên này và không biết nên mở cái nào. Thực ra chỉ có 2 vai trò: **khung cửa sổ (Terminal)** và **bộ chạy lệnh (Shell)**.',
        ],
        table: {
          headers: ['Tên gọi', 'Vai trò', 'Đặc điểm thực tế trên Windows', 'Khuyên dùng'],
          rows: [
            ['**Windows Terminal**', 'Khung cửa sổ (Terminal)', 'Mở được nhiều tab cùng lúc (PowerShell, CMD, Git Bash), copy/paste mượt, hiển thị tiếng Việt UTF-8 đẹp.', 'Mở hằng ngày'],
            ['**Windows PowerShell 5.1**', 'Shell cài sẵn Windows', 'Có sẵn trên mọi máy Windows 10/11. Lưu ý quan trọng: `curl` bị đặt làm alias của `Invoke-WebRequest` nên phải gõ `curl.exe`.', 'Dùng chính (nhớ `curl.exe`)'],
            ['**PowerShell 7 (`pwsh`)**', 'Shell bản mới (cài thêm)', 'Nhanh hơn, hỗ trợ toán tử `&&`, không đặt bẫy alias `curl` nữa.', 'Rất tốt nếu muốn cài thêm'],
            ['**CMD (Command Prompt)**', 'Shell cũ từ thời DOS', 'Ít tính năng, cú pháp cũ, hay lỗi font tiếng Việt.', 'Chỉ dùng khi script cũ bắt buộc'],
          ],
        },
      },
      {
        heading: '2. Giải phẫu cơ chế biến `PATH` — tại sao gõ `node` chạy được ở mọi thư mục?',
        paragraphs: [
          'Nếu không có `PATH`, mỗi lần muốn chạy Node.js bạn sẽ phải gõ nguyên đường dẫn dài ngoằng `"C:\\Program Files\\nodejs\\node.exe" -v`. Biến `PATH` là một chuỗi chứa hàng chục đường dẫn thư mục ngăn cách nhau bởi dấu chấm phẩy `;`.',
          'Khi bạn gõ `node -v`, PowerShell chạy đúng quy trình 4 bước dưới đây:',
        ],
        code: {
          language: 'text',
          caption: 'Luồng Windows tìm file thực thi khi bạn gõ: node -v',
          content: `Bạn gõ: node -v
   │
   ▼
[1] PowerShell kiểm tra: có phải lệnh nội bộ / alias không? (Không)
   │
   ▼
[2] Đọc danh sách thư mục trong biến $env:PATH theo thứ tự 1 → N:
    #1  C:\\Windows\\System32\\node.exe            → Không có
    #2  C:\\Windows\\node.exe                     → Không có
    #3  C:\\Program Files\\nodejs\\node.exe       → KHỚP! DỪNG LẠI NGAY!
   │
   ▼
[3] Thực thi C:\\Program Files\\nodejs\\node.exe với tham số "-v"
   │
   ▼
[4] In kết quả ra màn hình: v22.14.0`,
        },
        bullets: [
          'Gõ `$env:PATH -split ";"` trong PowerShell để in toàn bộ danh sách thư mục `PATH` theo từng dòng dễ đọc.',
          'Gõ `where.exe node` (hoặc `where.exe curl.exe`) để xem chính xác Windows đang tìm thấy bao nhiêu bản và chọn bản nào đứng đầu.',
        ],
      },
      {
        heading: '3. Giải phẫu bẫy `curl` vs `curl.exe` trên Windows PowerShell',
        paragraphs: [
          'Đây là lỗi khiến **hơn 80% người mới học web trên Windows bị kẹt ngay ngày đầu tiên** khi làm theo tài liệu trên mạng (vốn thường viết cho Mac/Linux). Hãy nhìn sự khác biệt trực tiếp khi chạy hai lệnh tưởng chừng giống hệt nhau:',
        ],
        code: {
          language: 'powershell',
          caption: 'So sánh trực tiếp kết quả giữa curl (bẫy alias) và curl.exe (chuẩn)',
          content: `# ✕ Gõ "curl -I https://shopee.vn" trong PowerShell 5.1:
# PowerShell biến "curl" thành "Invoke-WebRequest", cờ "-I" không hợp lệ!
Invoke-WebRequest : Parameter cannot be processed because the parameter name 'I' is ambiguous.

# ✓ Gõ "curl.exe -I https://shopee.vn":
# Chạy đúng C:\\Windows\\System32\\curl.exe chuẩn quốc tế!
HTTP/2 200
content-type: text/html; charset=utf-8
cache-control: max-age=60, public`,
        },
      },
      {
        heading: '4. Bản đồ 4 công cụ theo độ sâu quan sát (Khi nào dùng cái nào?)',
        paragraphs: [
          'Mỗi công cụ nhìn hệ thống ở một "độ phóng đại" khác nhau. Biết chọn đúng công cụ giúp bạn không mất công tìm lỗi sai chỗ:',
        ],
        table: {
          headers: ['Công cụ', 'Nhìn thấy tầng nào?', 'Thế mạnh số 1', 'Dùng khi nào?'],
          rows: [
            ['**Chrome DevTools**', 'Lớp 7 (HTTP/HTTPS trong trình duyệt)', 'Thấy trực quan ảnh, CSS, JS, Fetch/XHR, Cookie, Timing từng pha', 'Web tải chậm, gọi API lỗi 4xx/5xx, kiểm tra CORS/Cache'],
            ['**`curl.exe`**', 'Lớp 4–7 (TLS + HTTP trần trụi)', 'Không bị Cache, Extension hay JS trình duyệt làm nhiễu; dễ copy gửi đồng đội', 'Tái hiện lỗi API, xem đúng Headers thô, đo Timing chính xác'],
            ['**Node.js**', 'Lập trình TCP / UDP / HTTP Server', 'Tự tạo máy chủ thật trên `127.0.0.1` để chứng kiến cả 2 đầu gửi–nhận', 'Toàn bộ 21 bài Lab thực hành trong thư mục `labs/`'],
            ['**Wireshark**', 'Lớp 2 → 7 (Ethernet/Wi-Fi → IP → TCP/UDP → DNS)', 'Bắt từng gói tin thực sự bay qua sóng Wi-Fi', 'Học TCP bắt tay 3 bước, mất gói UDP, truy vấn DNS thật (từ bài 1.4)'],
          ],
        },
      },
      {
        heading: '5. 6 phím tắt & lệnh sinh tồn trong PowerShell cho người mới tinh',
        paragraphs: [
          'Bạn không cần gõ lại những lệnh dài bằng tay! Nhớ đúng 6 thao tác sau là dùng PowerShell nhanh như kỹ sư lâu năm:',
        ],
        bullets: [
          '**Phím mũi tên `↑` / `↓`:** Gọi lại các lệnh bạn vừa gõ trước đó (không cần gõ lại từ đầu).',
          '**Phím `Tab`:** Tự động điền nốt tên thư mục hoặc tên file (gõ `cd lab` rồi bấm `Tab` → tự thành `cd labs\\`).',
          '**`Ctrl + C`:** Dừng ngay lập tức một lệnh đang chạy mãi (như server Node.js hoặc `ping -t`).',
          '**`cls` (hoặc `clear`):** Xóa sạch màn hình cho gọn khi chữ quá dài.',
          '**`cd <đường-dẫn>` và `cd ..`:** Đi vào một thư mục hoặc lùi ra 1 cấp thư mục cha.',
          '**`dir` (hoặc `ls`):** Liệt kê tất cả file và thư mục đang nằm tại chỗ bạn đứng.',
          '**Mẹo hiển thị tiếng Việt có dấu không bị lỗi font:** Nếu PowerShell cũ in chữ tiếng Việt bị vỡ ký tự, gõ `chcp 65001` và `[Console]::OutputEncoding = [Text.UTF8Encoding]::UTF8` để bật UTF-8 chuẩn.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'PowerShell ExecutionPolicy chặn không cho chạy lệnh `npm`',
        scenario: 'Lần đầu gõ `npm -v` trên máy Windows mới, PowerShell hiện lỗi đỏ: `npm.ps1 cannot be loaded because running scripts is disabled on this system`.',
        impact: 'Dù đã cài Node.js thành công 100%, bạn vẫn không chạy được `npm`, `npx` hay `vite` từ PowerShell.',
        mitigation: 'Chạy đúng 1 lần lệnh `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` rồi bấm `Y` (chỉ cho phép script ký hợp lệ hoặc tự viết trên máy của user hiện tại — an toàn, không ảnh hưởng bảo mật hệ thống).',
      },
      {
        title: 'Máy cài 2 bản Node.js / curl cũ nằm đè lên bản mới trong `PATH`',
        scenario: 'Bạn vừa cài Node v22 nhưng gõ `node -v` vẫn ra v14 cũ, vì một phần mềm cũ đặt đường dẫn ở phía trên trong `PATH`.',
        impact: 'Các bài lab dùng `fetch()` có sẵn từ Node 18+ sẽ báo lỗi `fetch is not defined`.',
        mitigation: 'Chạy `where.exe node` để thấy danh sách đường dẫn trùng, sau đó mở *Environment Variables* của Windows xóa đường dẫn bản cũ hoặc đưa `C:\\Program Files\\nodejs\\` lên đầu.',
      },
      {
        title: 'Cài Wireshark nhưng bỏ tích Npcap → Không thấy card Wi-Fi đâu!',
        scenario: 'Lúc cài đặt Wireshark trên Windows, người dùng bấm bỏ qua bước cài trình điều khiển phụ **Npcap** vì tưởng là phần mềm quảng cáo.',
        impact: 'Mở Wireshark lên danh sách card mạng (Wi-Fi / Ethernet) trống trơn, không thể bắt bất kỳ gói tin nào.',
        mitigation: 'Luôn giữ nguyên tùy chọn cài kèm **Npcap** (và tích *Support loopback traffic* để bắt được cả gói tin gửi về `127.0.0.1` khi chạy lab cục bộ).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Cách báo lỗi khi thấy trang web không hoạt động',
        junior: 'Bấm F5 vài lần, chụp ảnh màn hình trắng gửi đồng đội kèm câu "Web bị lỗi rồi anh ơi".',
        senior: 'Chạy `curl.exe -v` + mở DevTools Network ghi lại đúng mã HTTP Status, Headers, thời gian phản hồi để khoanh vùng ngay lỗi ở mạng, server hay trình duyệt.',
      },
      {
        topic: 'Khi gặp lỗi `"is not recognized"` trong Terminal',
        junior: 'Hoảng lên, gỡ phần mềm cài đi cài lại 3 lần mà vẫn giữ nguyên cửa sổ Terminal cũ.',
        senior: 'Kiểm tra ngay bằng cách mở cửa sổ Terminal mới → chạy `where.exe <lệnh>` và kiểm tra `$env:PATH -split ";"` để biết đích xác thiếu ở đâu.',
      },
      {
        topic: 'Chọn công cụ quan sát sự cố',
        junior: 'Cái gì cũng chỉ nhìn giao diện trình duyệt, không biết lỗi xảy ra ở DNS, TCP hay HTTP.',
        senior: 'Chọn đúng tầng: HTTP/CORS/Cookie dùng DevTools + `curl.exe`; nghi ngờ mất gói TCP/UDP/DNS mở ngay Wireshark lọc theo cổng.',
      },
    ],
    myths: [
      {
        myth: 'Gõ `curl` trong Windows PowerShell giống hệt `curl` trên Mac/Linux.',
        truth: 'Sai hoàn toàn trên Windows PowerShell 5.1! `curl` bị đặt làm tên viết tắt (alias) cho `Invoke-WebRequest` với cú pháp khác hẳn. Hãy luôn dùng `curl.exe` trên Windows.',
      },
      {
        myth: 'Phải học lập trình giỏi mới dám dùng Terminal.',
        truth: 'Trong toàn bộ 2 Module đầu, bạn chỉ cần nhớ khoảng 7 câu lệnh ngắn gọn (`node`, `curl.exe`, `ping`, `tracert`, `nslookup`, `ipconfig`, `netstat`). Bất kỳ ai cũng làm quen được sau 10 phút.',
      },
      {
        myth: 'Cài đặt Wireshark có thể làm hỏng mạng Wi-Fi của máy tính.',
        truth: 'Wireshark chỉ hoạt động ở chế độ "nghe thụ động" (passive capture) — nó sao chép bản ghi các gói tin đi qua card mạng để bạn đọc, hoàn toàn không chỉnh sửa hay chặn đường truyền.',
      },
    ],
    references: [
      { label: 'Trang chủ tải Node.js LTS chính thức', url: 'https://nodejs.org/' },
      { label: 'Trang chủ Wireshark chính thức', url: 'https://www.wireshark.org/' },
      { label: 'Tài liệu tham khảo curl (Everything curl)', url: 'https://everything.curl.dev/' },
      { label: 'Hướng dẫn Windows Terminal (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/windows/terminal/' },
    ],
  },
  realWorld: [
    {
      app: 'Xử lý sự cố Production (Shopee / Tiki / Ngân hàng)',
      tag: 'curl.exe -v',
      title: 'Vì sao kỹ sư trực sự cố luôn hỏi "chạy curl.exe -v trả về gì?"',
      story:
        'Khi khách hàng phản ánh vào web bán hàng bị trắng trang, trình duyệt Chrome đang chứa đủ thứ có thể gây nhiễu: cache cũ, tiện ích chặn quảng cáo (AdBlock), Cookie hỏng, lỗi JavaScript. Kỹ sư mở Terminal gõ đúng 1 dòng `curl.exe -v https://tenmien.vn` để gửi yêu cầu sạch 100% — ngay lập tức thấy rõ lỗi nằm ở DNS, chứng chỉ TLS, mã `502` từ server hay do trình duyệt của khách.',
      takeaway: 'Công cụ dòng lệnh tách bỏ mọi lớp nhiễu của giao diện, giúp khoanh vùng lỗi nhanh gấp 10 lần so với đoán mò.',
    },
    {
      app: 'Ngày đầu đi làm của kỹ sư phần mềm (Onboarding)',
      tag: 'PATH & ExecutionPolicy',
      title: '90% lỗi "không chạy được dự án trên máy Windows mới" đến từ 2 nguyên nhân nhỏ',
      story:
        'Rất nhiều bạn sinh viên hoặc người chuyển ngành mất cả buổi sáng cài môi trường trên laptop Windows mới chỉ vì 2 lỗi: vừa cài Node/Git xong quên mở lại Terminal (dẫn tới `not recognized`) và chưa mở `ExecutionPolicy` cho PowerShell (chặn `npm`). Hiểu tận gốc biến `PATH` và `where.exe` giúp bạn tự sửa lỗi môi trường trong đúng 30 giây.',
      takeaway: 'Hiểu cơ chế `PATH` không chỉ dùng cho Node.js mà áp dụng cho mọi công cụ công nghệ bạn sẽ cài suốt sự nghiệp.',
    },
  ],
  lab: {
    summary: 'Kiểm tra trọn bộ 4 công cụ trên máy Windows của bạn từng bước một — đảm bảo mọi bài thực hành ở 11 Module sau đều chạy trơn tru.',
    tools: ['PowerShell', 'Node.js', 'curl.exe', 'Chrome', 'Wireshark'],
    steps: [
      {
        title: 'Bước 1: Kiểm tra phiên bản Node.js và npm',
        instruction: 'Bấm phím **Windows**, gõ `PowerShell` rồi bấm Enter (hoặc bấm nút **Chạy thử ngay** bên dưới để làm quen trong khung Terminal mô phỏng). Kiểm tra xem máy đã có Node.js LTS (v18 trở lên, khuyến nghị v22+) chưa.',
        command: 'node -v; npm -v',
        expectedOutput: 'v22.x.x (hoặc v24.x.x)\n10.x.x (hoặc 11.x.x)',
        tip: 'Nếu báo lỗi `not recognized`, tải bản **LTS** tại nodejs.org, cài xong nhớ **đóng cửa sổ PowerShell cũ rồi mở lại cửa sổ mới**!',
      },
      {
        title: 'Bước 2: Soi chính xác đường dẫn `node.exe` đang chạy trong `PATH`',
        instruction: 'Dùng `where.exe node` để nhìn tận mắt Windows đang lôi file `node.exe` từ thư mục nào trong biến `PATH`. Nếu hiện ra 2 dòng trở lên, dòng trên cùng là bản đang được ưu tiên chạy.',
        command: 'where.exe node',
        expectedOutput: 'C:\\Program Files\\nodejs\\node.exe',
      },
      {
        title: 'Bước 3: Kiểm tra `curl.exe` thật (và phân biệt với bẫy alias `curl`)',
        instruction: 'Windows 10/11 cài sẵn `curl.exe` trong thư mục `System32`. Chạy lệnh dưới để xác nhận máy có sẵn `curl.exe` hỗ trợ HTTP/2 và HTTPS.',
        command: 'curl.exe --version',
        expectedOutput: 'curl 8.x.x (Windows) ... Protocols: ... http https ...',
        tip: 'Bạn có thể thử gõ riêng `curl --version` trong Terminal phía trên để tận mắt thấy cảnh báo bẫy alias trên PowerShell 5.1!',
      },
      {
        title: 'Bước 4: Tập mở Chrome DevTools và định vị tab Network',
        instruction: 'Mở trình duyệt Chrome (hoặc Edge), vào bất kỳ trang web nào, bấm phím **`F12`** (hoặc **`Ctrl + Shift + I`**) rồi bấm sang tab **Network** trên thanh trên cùng của DevTools.',
        expectedOutput: 'Thấy cửa sổ DevTools hiện ra, tab Network có chấm tròn ghi log màu đỏ đang sáng ở góc trên bên trái.',
      },
      {
        title: 'Bước 5: (Chuẩn bị cho bài 1.4) Tải Wireshark kèm Npcap',
        instruction: 'Tải bộ cài Wireshark miễn phí tại `wireshark.org`. Khi bấm Next qua các bước cài đặt, giữ nguyên dấu tích cài kèm **Npcap** để Windows cho phép đọc gói tin qua Wi-Fi và `127.0.0.1`.',
        tip: 'Bạn có thể cài ngay bây giờ hoặc để tới khi học bài 1.4 (TCP vs UDP) cài cũng hoàn toàn ổn.',
      },
    ],
    reflectionQuestions: [
      'Tại sao ngay sau khi cài Node.js thành công, cửa sổ PowerShell mở sẵn từ trước vẫn báo `"node" is not recognized`?',
      'Trên Windows PowerShell 5.1, điều gì xảy ra nếu bạn quên đuôi `.exe` và chỉ gõ `curl -I https://shopee.vn`?',
      'Khi nào bạn nên dùng Chrome DevTools, và khi nào bạn bắt buộc phải dùng Wireshark?',
    ],
  },
  quiz: [
    {
      id: 'm0-01-q1',
      kind: 'single',
      prompt: 'Biến môi trường `PATH` trên Windows có vai trò chính xác là gì?',
      options: [
        'Danh sách đường dẫn thư mục dự án để Node.js tự tìm và nạp các gói trong `node_modules`',
        'Danh sách thư mục theo thứ tự để shell tìm file thực thi khi gõ lệnh',
        'Bảng ánh xạ tên lệnh viết tắt (alias) sang tập lệnh PowerShell tương ứng',
        'Cấu hình lưu thư mục làm việc mặc định mỗi khi mở cửa sổ Terminal mới',
      ],
      correctIndex: 1,
      explanation: 'Khi bạn gõ tên lệnh như `node` hay `git`, shell duyệt lần lượt từng thư mục trong `PATH` từ trên xuống và chạy file khớp đầu tiên.',
    },
    {
      id: 'm0-01-q2',
      kind: 'single',
      prompt: 'Trên Windows PowerShell 5.1, vì sao cần gõ `curl.exe` thay vì chỉ gõ `curl`?',
      options: [
        'Vì PowerShell 5.1 yêu cầu ghi rõ đuôi `.exe` cho mọi lệnh nằm trong `System32`',
        'Vì lệnh `curl` chỉ hỗ trợ HTTP thường, còn `curl.exe` mới hỗ trợ TLS/HTTPS',
        'Vì `curl` là alias trỏ sang `Invoke-WebRequest` có cú pháp khác hẳn',
        'Vì `curl` mặc định chạy qua proxy hệ thống khiến cờ `-I` bị chặn bỏ qua',
      ],
      correctIndex: 2,
      explanation: 'PowerShell 5.1 đặt `curl` làm tên viết tắt của `Invoke-WebRequest`. Gõ rõ `curl.exe` mới gọi đúng tệp `curl.exe` chuẩn quốc tế.',
    },
    {
      id: 'm0-01-q3',
      kind: 'single',
      prompt: 'Công cụ nào cho phép bạn soi tận từng gói tin `TCP` bắt tay 3 bước (`SYN`, `SYN-ACK`, `ACK`) và gói `DNS/UDP` đi qua card Wi-Fi?',
      options: [
        'Chrome DevTools tab Network (Timing)',
        'Lệnh `curl.exe -v` trên PowerShell',
        'Wireshark (kèm Npcap)',
        'Task Manager tab Performance',
      ],
      correctIndex: 2,
      explanation: 'Wireshark bắt gói tin trực tiếp ở tầng mạng/giao vận (L2–L7), còn Chrome DevTools chỉ hiển thị tầng ứng dụng HTTP trong trình duyệt.',
    },
    {
      id: 'm0-01-q4',
      kind: 'incident',
      context: 'Bạn vừa tải và cài xong Node.js LTS thành công 100%. Bạn quay lại cửa sổ PowerShell đã mở sẵn từ 10 phút trước, gõ `node -v` và nhận lỗi đỏ: `node : The term \'node\' is not recognized...`',
      prompt: 'Bước xử lý đầu tiên hợp lý nhất là gì?',
      options: [
        'Đóng cửa sổ PowerShell cũ và mở cửa sổ mới để nạp `PATH` mới',
        'Chạy `npm cache clean --force` rồi cài lại Node.js bằng quyền Administrator',
        'Mở Windows Firewall và thêm ngoại lệ cho file `node.exe` trong Program Files',
        'Di chuyển vào thư mục `System32` rồi gõ lại `node.exe -v` để chạy',
      ],
      correctIndex: 0,
      explanation: 'Cửa sổ Terminal cũ chỉ giữ bản sao biến `PATH` chụp tại thời điểm nó được mở. Mở cửa sổ mới sẽ đọc được đường dẫn `nodejs` vừa thêm.',
    },
    {
      id: 'm0-01-q5',
      kind: 'incident',
      context: 'Máy Windows mới cài xong Node.js v22. Gõ `node -v` chạy bình thường, nhưng gõ `npm -v` bị PowerShell báo đỏ: `npm.ps1 cannot be loaded because running scripts is disabled on this system`.',
      prompt: 'Nguyên nhân và cách xử lý an toàn nhất là gì?',
      options: [
        'Thiếu quyền quản trị cho thư mục `nodejs` — mở PowerShell bằng Administrator và cài lại npm',
        'Chính sách bảo mật Windows chặn toàn máy — chạy `Set-ExecutionPolicy Unrestricted` cho `LocalMachine`',
        'Biến `PATH` chỉ trỏ tới `node.exe` mà thiếu đường dẫn tới thư mục chứa gói `npm.ps1`',
        'Chính sách `ExecutionPolicy` chặn `.ps1` — đặt `RemoteSigned` cho `CurrentUser`',
      ],
      correctIndex: 3,
      explanation: 'Trên Windows mới, `npm` chạy qua file `npm.ps1` và bị `ExecutionPolicy` mặc định (`Restricted`) chặn. Đổi sang `RemoteSigned` ở phạm vi `CurrentUser` sẽ mở khóa an toàn.',
    },
    {
      id: 'm0-01-q6',
      kind: 'single',
      prompt: 'Máy bạn vừa cài Node v22 nhưng gõ `node -v` vẫn ra v16 cũ. Lệnh nào giúp bạn phát hiện ngay đường dẫn bản cũ đang nằm đè lên trên trong `PATH`?',
      options: ['node --list-versions', 'where.exe node', 'npm config get prefix', 'dir C:\\Program Files\\nodejs'],
      correctIndex: 1,
      explanation: '`where.exe node` liệt kê toàn bộ các file `node.exe` tìm thấy trong `PATH` theo đúng thứ tự ưu tiên từ trên xuống.',
    },
  ],
  interview: [
    {
      question: 'Terminal và Shell khác nhau ở điểm nào? Cho ví dụ cụ thể trên Windows.',
      answer:
        '**Terminal** (ví dụ Windows Terminal) là ứng dụng khung cửa sổ nhận thao tác bàn phím và vẽ chữ lên màn hình. **Shell** (ví dụ PowerShell, CMD, Bash) là chương trình chạy bên trong Terminal để phân tích câu lệnh, tìm file thực thi qua `PATH` và trả kết quả về cho Terminal hiển thị.',
    },
    {
      question: 'Tại sao thứ tự các thư mục trong biến môi trường `PATH` lại quan trọng?',
      answer:
        'Vì hệ điều hành duyệt `PATH` tuần tự từ đầu đến cuối và **dừng ngay ở file thực thi khớp tên đầu tiên**. Nếu một bản phần mềm cũ (hoặc file giả mạo) nằm ở thư mục đứng trước, nó sẽ che khuất bản mới nằm phía sau — đó là lý do kỹ sư dùng `where.exe` (Windows) hoặc `which -a` (Linux/Mac) để kiểm tra.',
    },
    {
      question: 'Vì sao khi gỡ lỗi API backend, kỹ sư thường ưu tiên chạy `curl.exe -v` trước thay vì chỉ thử trên Chrome?',
      answer:
        'Chrome mang theo rất nhiều yếu tố phụ (Cache, Cookie cũ, Extension chặn quảng cáo, quy tắc CORS, mã JavaScript xử lý phản hồi). `curl.exe -v` gửi một HTTP request trần trụi, kiểm soát từng header và in rõ chi tiết kết nối TCP/TLS/HTTP để tái hiện lỗi chuẩn xác 100%.',
    },
  ],
  deliverable: {
    title: 'Lập "Hồ sơ Môi trường & Chẩn đoán PATH" cho máy tính của bạn',
    brief: `Chạy 3 lệnh sau trên PowerShell thật (hoặc Terminal mô phỏng ở Tab ④):
1) \`node -v; npm -v\`
2) \`where.exe node\`
3) \`curl.exe --version\`
Ghi lại kết quả thực tế của bạn và trả lời 2 câu hỏi ngắn:
- Tại sao thứ tự trong \`PATH\` lại có thể khiến bạn chạy nhầm phiên bản cũ?
- Nếu đồng đội dùng Windows PowerShell 5.1 than phiền *"Sao tôi copy lệnh \`curl -I https://shopee.vn\` trên mạng chạy bị lỗi?"*, bạn sẽ giải thích và hướng dẫn họ sửa thế nào?`,
    rubric: [
      '35% Ghi đầy đủ kết quả 3 lệnh kiểm tra môi trường (`node`, `where.exe`, `curl.exe`)',
      '35% Giải thích đúng cơ chế duyệt tuần tự từ trên xuống và dừng ở khớp đầu tiên của `PATH`',
      '30% Giải thích chính xác bẫy alias `Invoke-WebRequest` của `curl` trên PowerShell 5.1 và cách sửa bằng `curl.exe`',
    ],
    sampleSolution: `- **1) Kết quả kiểm tra máy:**
  - \`node -v\`: \`v22.14.0\` · \`npm -v\`: \`10.9.2\`
  - \`where.exe node\`: \`C:\\Program Files\\nodejs\\node.exe\` (chỉ có 1 bản duy nhất, sạch!)
  - \`curl.exe --version\`: \`curl 8.10.1 (Windows)\` hỗ trợ \`http\`, \`https\`.
- **2) Vì sao thứ tự \`PATH\` quan trọng:** Windows duyệt \`PATH\` từ trên xuống và chạy ngay file khớp đầu tiên. Nếu thư mục chứa bản cũ nằm phía trên bản mới, gõ \`node\` sẽ luôn chạy nhầm bản cũ — dùng \`where.exe\` để phát hiện ngay.
- **3) Giải thích cho đồng đội về lỗi \`curl\`:** Trên Windows PowerShell 5.1, chữ \`curl\` mặc định bị gán làm alias của lệnh \`Invoke-WebRequest\` nên không nhận cờ \`-I\`. Chỉ cần đổi thành \`curl.exe -I https://shopee.vn\` là gọi đúng công cụ curl chuẩn.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao kỹ sư lại ưu tiên dùng `curl.exe` để tái hiện lỗi API thay vì chỉ bấm F5 trên trình duyệt Chrome?',
      expectedPoints: 'Chrome tự gắn Cookie, Cache, Extension, CORS và chạy JavaScript nên rất khó biết lỗi do trình duyệt hay do server. `curl.exe` gửi yêu cầu thuần túy, kiểm soát chính xác từng header và có thể gửi nguyên câu lệnh cho bất kỳ đồng đội nào chạy lại ra kết quả giống hệt 100%.',
    },
    {
      role: 'Security Lead',
      question: 'Một người mới thấy lỗi `ExecutionPolicy` trên PowerShell liền lên mạng copy lệnh `Set-ExecutionPolicy Unrestricted` cho toàn máy. Bạn đánh giá rủi ro thế nào và đề xuất gì?',
      expectedPoints: '`Unrestricted` ở phạm vi toàn máy (`LocalMachine`) cho phép chạy mọi script tải từ Internet mà không cần chữ ký số — mở cửa cho mã độc PowerShell. Cách chuẩn và an toàn là chỉ dùng `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (script tự viết trên máy chạy được, còn script tải từ mạng phải có chữ ký tin cậy).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Bạn vừa cập nhật đường dẫn mới vào biến `PATH` trong System Properties của Windows, nhưng một tiến trình dịch vụ (hoặc cửa sổ PowerShell cũ) vẫn báo không tìm thấy lệnh. Vì sao?',
      expectedPoints: 'Mỗi tiến trình khi khởi chạy chỉ nhận một **bản sao (snapshot)** biến môi trường từ tiến trình cha lúc đó và không tự lắng nghe thay đổi sau này. Muốn áp dụng `PATH` mới, bắt buộc phải khởi động lại tiến trình / mở cửa sổ Terminal mới.',
    },
  ],
};
