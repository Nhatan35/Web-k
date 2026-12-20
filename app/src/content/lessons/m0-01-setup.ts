import type { Lesson } from '../../types';

export const m0_01_setup: Lesson = {
  slug: 'm0-01-setup',
  module: 0,
  order: 1,
  code: '0.1',
  title: 'Cài đặt bộ đồ nghề',
  subtitle: 'Chuẩn bị Terminal, Node.js, curl, Chrome DevTools và Wireshark để quan sát mạng thật.',
  minutes: 10,
  level: 'beginner',
  outcomes: [
    'Phân biệt Terminal, PowerShell và CMD trên Windows',
    'Hiểu biến môi trường PATH hoạt động thế nào khi gõ lệnh',
    'Kiểm tra và chạy được node, npm, curl từ Terminal',
    'Biết mở Chrome DevTools và định vị tab Network',
  ],
  nodes: [
    { id: 'you', kind: 'browser', label: 'Chrome DevTools', sublabel: 'Quan sát HTTP', x: 180, y: 120 },
    { id: 'term', kind: 'terminal', label: 'PowerShell', sublabel: 'curl · nslookup · node', x: 180, y: 330 },
    { id: 'path', kind: 'router', label: 'Windows PATH', sublabel: 'Tìm file .exe', x: 500, y: 225 },
    { id: 'wire', kind: 'server', label: 'Wireshark', sublabel: 'Bắt gói tin TCP/UDP', x: 820, y: 120 },
    { id: 'node', kind: 'server', label: 'Node.js Runtime', sublabel: 'Chạy server lab', x: 820, y: 330 },
  ],
  edges: [
    { from: 'term', to: 'path', label: 'Tìm lệnh' },
    { from: 'path', to: 'node', label: 'node.exe' },
    { from: 'you', to: 'wire', label: 'Lưu lượng mạng', dashed: true },
    { from: 'term', to: 'wire', label: 'Lưu lượng mạng', dashed: true },
  ],
  steps: [
    {
      title: 'Học mạng mà không nhìn thấy gói tin thì rất khó nhớ',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Mỗi ngày trình duyệt gửi hàng trăm yêu cầu qua Internet nhưng ẩn hết sau giao diện đẹp. Nếu chỉ đọc chữ mà không tự tay đo đạc, bạn sẽ rất dễ quên sau vài ngày.',
      visibleNodes: ['you'],
      highlight: ['you'],
      packets: [],
      metrics: { 'Công cụ đã sẵn sàng': '1 / 4', 'Góc nhìn': 'Chỉ thấy giao diện' },
    },
    {
      title: 'Bộ 4 "kính hiển vi" miễn phí trên Windows',
      shortTitle: '4 công cụ',
      phase: 'setup',
      body: 'Xuyên suốt khóa học, ta dùng 4 công cụ miễn phí: **Chrome DevTools** (soi HTTP/HTTPS), **PowerShell + curl** (gửi yêu cầu thủ công), **Node.js** (tự viết `Server` nhỏ để thử nghiệm), và **Wireshark** (soi từng `Packet` ở tầng sâu nhất).',
      visibleNodes: ['you', 'term', 'node', 'wire'],
      packets: [],
      metrics: { 'Công cụ đã sẵn sàng': '4 / 4', 'Chi phí': '0 đ' },
      callouts: [
        {
          kind: 'key',
          text: 'Dùng đúng công cụ mà kỹ sư mạng và backend dùng hằng ngày giúp kiến thức bám chặt vào thực tế.',
        },
      ],
    },
    {
      title: 'Terminal là gì? Vì sao dùng PowerShell?',
      shortTitle: 'Terminal',
      phase: 'setup',
      body: 'Terminal là cửa sổ giao tiếp với máy tính bằng câu lệnh thay vì bấm chuột. Trên Windows, **PowerShell** hiện đại hơn **CMD** cũ, hỗ trợ sẵn nhiều lệnh mạng và chạy ổn định với Node.js.',
      visibleNodes: ['term'],
      highlight: ['term'],
      packets: [],
      metrics: { 'Shell khuyên dùng': 'PowerShell', 'Lưu ý': 'curl.exe khác curl alias' },
      callouts: [
        {
          kind: 'good',
          text: 'Trong Windows PowerShell cũ (5.1), gõ `curl` thực chất gọi lệnh `Invoke-WebRequest`. Để chạy đúng curl thật, hãy gõ `curl.exe`!',
        },
      ],
    },
    {
      title: 'Chuyện gì xảy ra khi bạn gõ "node -v"?',
      shortTitle: 'Biến PATH',
      phase: 'solution',
      body: 'Khi bạn gõ `node -v`, PowerShell không tự biết file `node.exe` nằm ở đâu. Nó tra danh sách thư mục trong biến môi trường `PATH` theo thứ tự từ trên xuống dưới.',
      visibleNodes: ['term', 'path', 'node'],
      highlight: ['path'],
      packets: [
        { from: 'term', to: 'path', type: 'request', label: 'Tìm "node"' },
        { from: 'path', to: 'node', type: 'response', label: 'C:\\Program Files\\nodejs\\node.exe' },
      ],
      metrics: { 'Biến hệ thống': 'PATH', 'Trạng thái': 'Tìm thấy!' },
    },
    {
      title: 'Nếu lỗi "is not recognized" nghĩa là gì?',
      shortTitle: 'Lỗi PATH',
      phase: 'problem',
      body: 'Nếu thấy thông báo `"node" is not recognized`, thường có 2 nguyên nhân: chưa cài Node.js, hoặc vừa cài xong nhưng **chưa đóng rồi mở lại Terminal** nên Terminal vẫn giữ bản `PATH` cũ.',
      visibleNodes: ['term', 'path'],
      highlight: ['term'],
      packets: [{ from: 'term', to: 'path', type: 'error', label: 'Không tìm thấy trong PATH' }],
      metrics: { 'Cách sửa nhanh': 'Mở lại Terminal' },
    },
    {
      title: 'Wireshark: soi tận tầng TCP/UDP/DNS',
      shortTitle: 'Wireshark',
      phase: 'solution',
      body: 'DevTools chỉ nhìn thấy dữ liệu ở tầng ứng dụng (HTTP). Khi học bài 1.4 (`TCP` bắt tay 3 bước) và 1.5 (`DNS`), **Wireshark** cho phép bạn nhìn từng byte đi qua card Wi-Fi của máy.',
      visibleNodes: ['you', 'term', 'wire'],
      highlight: ['wire'],
      packets: [
        { from: 'you', to: 'wire', type: 'event', label: 'Gói tin TCP/TLS' },
        { from: 'term', to: 'wire', type: 'dns', label: 'Gói tin DNS/UDP' },
      ],
      metrics: { 'Tầng quan sát': 'L2 → L7', 'Driver kèm theo': 'Npcap' },
    },
    {
      title: 'Sẵn sàng vào bài 0.2',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Khi đã mở được PowerShell, chạy được `node -v` và `curl.exe --version`, bạn đã sẵn sàng dùng Chrome DevTools làm kính hiển vi ở bài tiếp theo.',
      visibleNodes: ['you', 'term', 'path', 'node', 'wire'],
      packets: [
        { from: 'term', to: 'path', type: 'request', label: 'node -v' },
        { from: 'path', to: 'node', type: 'response', label: 'v22+ LTS' },
      ],
      metrics: { 'Trạng thái': 'Sẵn sàng học!' },
    },
  ],
  theory: {
    intro:
      'Trước khi tìm hiểu Internet hoạt động thế nào, bạn cần hiểu sơ qua môi trường dòng lệnh trên Windows. Đừng ngại màn hình đen có chữ — thực chất nó rất đơn giản, chỉ là cách ra lệnh trực tiếp cho máy tính thay vì bấm chuột.',
    beginnerAnalogy: {
      headline: 'Hãy tưởng tượng máy tính là một căn bếp lớn!',
      story:
        'Bình thường bạn dùng chuột bấm biểu tượng giống như **chỉ tay vào hình món ăn trên thực đơn**. Còn dùng **Terminal (PowerShell)** giống như bạn **nói thẳng với anh phụ bếp**: "Lấy cho tôi con dao `node`!".\nAnh phụ bếp không biết con dao để ngăn kéo nào, nên anh ấy mở một cuốn sổ ghi thứ tự các ngăn kéo cần lục — cuốn sổ đó chính là `PATH`. Nếu bạn vừa mua con dao mới bỏ vào ngăn số 5 nhưng anh phụ bếp vẫn cầm cuốn sổ cũ chưa cập nhật, anh ấy sẽ bảo "Không tìm thấy dao!" — bạn chỉ cần tắt cửa sổ PowerShell mở lại (đưa cuốn sổ mới) là xong!',
      mapping: [
        {
          realLife: 'Chỉ tay vào hình trên thực đơn',
          techConcept: 'Giao diện đồ họa (GUI)',
          meaning: 'Bấm chuột vào icon Chrome, nút tắt mở… dễ dùng nhưng không làm được các thao tác kỹ thuật sâu.',
        },
        {
          realLife: 'Nói thẳng câu lệnh cho phụ bếp',
          techConcept: 'PowerShell / Terminal',
          meaning: 'Gõ chữ ngắn gọn như `ping`, `curl.exe`, `node` để máy làm chính xác việc bạn muốn và in ra chi tiết.',
        },
        {
          realLife: 'Cuốn sổ thứ tự các ngăn kéo để tìm đồ',
          techConcept: 'Biến môi trường `PATH`',
          meaning: 'Danh sách thư mục Windows lục theo thứ tự từ trên xuống để tìm đúng file `.exe` khi bạn gõ tên lệnh.',
        },
        {
          realLife: 'Kính hiển vi soi tận phân tử',
          techConcept: 'DevTools & Wireshark',
          meaning: 'DevTools soi các cuộc trò chuyện web (HTTP), còn Wireshark soi từng gói tin đi qua sóng Wi-Fi.',
        },
      ],
    },
    sections: [
      {
        heading: 'So sánh CMD, PowerShell và Windows Terminal',
        paragraphs: [
          'Nhiều người mới nhầm lẫn giữa **Terminal** (cái khung cửa sổ hiển thị chữ) và **Shell** (chương trình đọc và thực thi câu lệnh bên trong).',
        ],
        table: {
          headers: ['Tên', 'Bản chất', 'Khi nào dùng'],
          rows: [
            ['Windows Terminal', 'Ứng dụng khung cửa sổ (có tab)', 'Mở hằng ngày, chứa PowerShell/CMD bên trong'],
            ['PowerShell', 'Shell hiện đại của Windows', 'Dùng chính trong toàn khóa học này'],
            ['CMD (Command Prompt)', 'Shell cũ từ thời DOS', 'Chỉ dùng khi script cũ yêu cầu'],
          ],
        },
      },
      {
        heading: 'Biến môi trường PATH hoạt động thế nào?',
        paragraphs: [
          'Mỗi khi bạn gõ một tên lệnh (ví dụ `node`, `git`, `curl.exe`), hệ điều hành duyệt qua từng đường dẫn lưu trong biến `PATH`. Hễ gặp file thực thi trùng tên đầu tiên là nó chạy ngay.',
          'Vì vậy, sau khi cài phần mềm mới (như Node.js), installer sẽ thêm đường dẫn vào `PATH` của Windows, nhưng cửa sổ PowerShell đang mở sẵn không tự tải lại biến này — bạn chỉ cần tắt đi mở lại là được.',
        ],
        code: {
          language: 'powershell',
          caption: 'Xem danh sách thư mục trong PATH trên PowerShell',
          content: '$env:PATH -split ";"',
        },
      },
    ],
    edgeCases: [
      {
        title: 'PowerShell ExecutionPolicy chặn chạy script npm',
        scenario: 'Lần đầu chạy `npm` trên Windows mới cài, PowerShell báo lỗi đỏ: `running scripts is disabled on this system`.',
        impact: 'Không chạy được bất kỳ lệnh `npm` hay `npx` nào dù đã cài Node.js đúng cách.',
        mitigation: 'Chạy 1 lần `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` trong PowerShell (chỉ mở cho user hiện tại, an toàn).',
      },
      {
        title: 'Trùng phiên bản lệnh trong PATH (Order Matters)',
        scenario: 'Máy cài 2 bản Node.js hoặc Git kèm `curl` cũ nằm phía trên thư mục System32 trong `PATH`.',
        impact: 'Gõ lệnh ra phiên bản cũ lỗi thời dù bạn vừa cài bản mới nhất.',
        mitigation: 'Dùng `where.exe node` hoặc `where.exe curl.exe` để kiểm tra chính xác file `.exe` nào đang được ưu tiên chạy.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Khi gặp lỗi trên web',
        junior: 'Chỉ F5 trên trình duyệt rồi chụp màn hình lỗi chung chung gửi cho đồng đội.',
        senior: 'Dùng `curl.exe -v` + Chrome DevTools để thu thập đủ bằng chứng (HTTP status, headers, timing) trước khi báo lỗi.',
      },
    ],
    myths: [
      {
        myth: 'Gõ "curl" trong Windows PowerShell giống hệt curl trên Linux/Mac.',
        truth:
          'Trong Windows PowerShell 5.1, `curl` là tên viết tắt (alias) của `Invoke-WebRequest` với cú pháp hoàn toàn khác! Hãy luôn gõ rõ `curl.exe` trên Windows.',
      },
      {
        myth: 'Phải giỏi lập trình mới dùng được Terminal.',
        truth:
          'Trong 2 module đầu, bạn chỉ cần nhớ khoảng 6 lệnh ngắn (`node`, `curl.exe`, `ping`, `tracert`, `nslookup`, `ipconfig`). Ai cũng gõ được trong 5 phút.',
      },
    ],
    references: [
      { label: 'Node.js LTS chính thức', url: 'https://nodejs.org/' },
      { label: 'Wireshark chính thức', url: 'https://www.wireshark.org/' },
      { label: 'Tài liệu curl', url: 'https://curl.se/docs/' },
    ],
  },
  realWorld: [
    {
      app: 'Hỗ trợ kỹ thuật & DevOps',
      tag: 'Xử lý sự cố thật',
      title: 'Vì sao kỹ sư luôn hỏi "curl.exe -v trả về gì?"',
      story:
        'Khi một website bán hàng bỗng dưng trắng trang trên Chrome của khách, kỹ sư sẽ mở Terminal gõ `curl.exe -v https://tenmien.vn`. Trình duyệt có cache, extension, và JavaScript nên khó đoán lỗi ở đâu; còn `curl.exe` gửi một yêu cầu trần trụi giúp tách bạch ngay lỗi nằm ở mạng, ở server hay ở trình duyệt.',
      takeaway: 'Có công cụ dòng lệnh giúp bạn chẩn đoán sự cố mạng nhanh gấp 10 lần so với đoán mò.',
    },
  ],
  lab: {
    summary: 'Kiểm tra bộ 4 công cụ trên máy Windows của bạn để chắc chắn mọi bài lab sau chạy không lỗi.',
    tools: ['PowerShell', 'Node.js', 'curl.exe', 'Chrome', 'Wireshark'],
    steps: [
      {
        title: 'Kiểm tra Node.js và npm',
        instruction: 'Mở PowerShell và kiểm tra phiên bản Node.js. Nếu chưa có, tải bản LTS từ nodejs.org rồi mở lại PowerShell.',
        command: 'node -v; npm -v',
        expectedOutput: 'v22.x.x (hoặc v24.x.x)\n10.x.x (hoặc 11.x.x)',
      },
      {
        title: 'Kiểm tra curl.exe thật (không phải alias)',
        instruction: 'Windows 10/11 đã cài sẵn `curl.exe`. Chạy lệnh dưới để xác nhận.',
        command: 'curl.exe --version',
        expectedOutput: 'curl 8.x.x (Windows) ... Protocols: http https ...',
        tip: 'Nhớ gõ đủ `.exe` nếu bạn dùng Windows PowerShell 5.1.',
      },
      {
        title: 'Mở Chrome DevTools tab Network',
        instruction: 'Mở trình duyệt Chrome/Edge, bấm phím `F12` (hoặc `Ctrl + Shift + I`), sau đó bấm sang tab **Network**.',
        expectedOutput: 'Thấy bảng danh sách request trống sẵn sàng ghi lại khi bạn tải lại trang (F5).',
      },
      {
        title: 'Cài Wireshark (dùng từ bài 1.4)',
        instruction: 'Tải Wireshark tại wireshark.org. Trong lúc cài nhớ giữ nguyên tùy chọn cài kèm **Npcap** để Windows cho phép bắt gói tin.',
        tip: 'Bạn có thể cài ngay bây giờ hoặc để tới bài 1.4 mới cài cũng được.',
      },
    ],
    reflectionQuestions: [
      'Tại sao sau khi cài Node.js, ta cần mở cửa sổ PowerShell mới thì lệnh `node -v` mới chạy?',
      'Sự khác nhau giữa lệnh `curl` và `curl.exe` trên Windows PowerShell là gì?',
    ],
  },
  quiz: [
    {
      id: 'm0-01-q1',
      kind: 'single',
      prompt: 'Biến môi trường `PATH` trên Windows có tác dụng gì?',
      options: [
        'Lưu mật khẩu Wi-Fi của máy tính',
        'Chứa danh sách thư mục để hệ điều hành tìm file thực thi khi bạn gõ tên lệnh',
        'Chứa địa chỉ IP của các website hay truy cập',
        'Tăng tốc độ đường truyền Internet',
      ],
      correctIndex: 1,
      explanation: 'Khi bạn gõ lệnh như `node` hay `git`, shell duyệt qua các thư mục trong `PATH` để tìm file `.exe` tương ứng.',
    },
    {
      id: 'm0-01-q2',
      kind: 'single',
      prompt: 'Trên Windows PowerShell 5.1, vì sao nên gõ `curl.exe` thay vì `curl`?',
      options: [
        'Vì `curl` không tồn tại trên Windows',
        'Vì `curl` là alias trỏ tới `Invoke-WebRequest` có cú pháp khác với curl chuẩn',
        'Vì `curl.exe` chỉ chạy được với HTTPS',
        'Vì `curl` cần quyền Administrator',
      ],
      correctIndex: 1,
      explanation: 'PowerShell đặt `curl` làm alias của `Invoke-WebRequest`. Gõ `curl.exe` gọi đúng công cụ curl chuẩn của Windows.',
    },
    {
      id: 'm0-01-q3',
      kind: 'single',
      prompt: 'Công cụ nào cho phép bạn nhìn thấy từng gói tin `TCP` bắt tay 3 bước (SYN, SYN-ACK, ACK) đi qua card mạng?',
      options: ['Chrome DevTools tab Elements', 'Notepad', 'Wireshark', 'VS Code'],
      correctIndex: 2,
      explanation: 'Wireshark bắt gói tin ở tầng mạng/giao vận, trong khi DevTools chỉ hiển thị tầng HTTP ở phía trình duyệt.',
    },
    {
      id: 'm0-01-q4',
      kind: 'incident',
      context: 'Bạn vừa tải và cài xong Node.js LTS thành công. Bạn quay lại cửa sổ PowerShell đang mở sẵn từ trước, gõ `node -v` và nhận lỗi: "node : The term \'node\' is not recognized..."',
      prompt: 'Bước xử lý đầu tiên hợp lý nhất là gì?',
      options: [
        'Gỡ Node.js ra cài lại bản khác',
        'Đóng cửa sổ PowerShell cũ và mở cửa sổ PowerShell mới để nạp lại biến PATH',
        'Cài lại Windows',
        'Tắt tường lửa Windows Defender',
      ],
      correctIndex: 1,
      explanation: 'Cửa sổ Terminal cũ chỉ giữ bản sao biến môi trường tại thời điểm nó được mở. Mở cửa sổ mới sẽ đọc được `PATH` đã cập nhật.',
    },
    {
      id: 'm0-01-q5',
      kind: 'single',
      prompt: 'Phím tắt nhanh để mở Chrome DevTools trên Windows là gì?',
      options: ['Ctrl + S', 'F12 hoặc Ctrl + Shift + I', 'Alt + F4', 'Ctrl + P'],
      correctIndex: 1,
      explanation: 'F12 hoặc Ctrl + Shift + I mở ngay DevTools trên Chrome và Edge.',
    },
  ],
  interview: [
    {
      question: 'Terminal và Shell khác nhau ở điểm nào?',
      answer:
        'Terminal (như Windows Terminal) là ứng dụng giao diện cửa sổ nhận phím bấm và vẽ chữ. Shell (như PowerShell, Bash, Zsh) là chương trình chạy bên trong để phân tích và thực thi câu lệnh bạn gõ.',
    },
  ],
  deliverable: {
    title: 'Kiểm tra & ghi nhận "Hồ sơ môi trường" máy tính của bạn',
    brief: 'Chạy 3 lệnh kiểm tra trên PowerShell (`node -v`, `curl.exe --version`, `where.exe node`) rồi ghi lại kết quả vào ô dưới đây, kèm giải thích bằng lời của bạn tại sao `where.exe` lại quan trọng khi máy có nhiều phiên bản phần mềm.',
    rubric: [
      '40% Chạy đủ 3 lệnh và ghi đúng phiên bản thực tế trên máy',
      '40% Giải thích đúng cơ chế duyệt thứ tự từ trên xuống trong biến PATH',
      '20% Biết phân biệt curl alias của PowerShell với curl.exe',
    ],
    sampleSolution: `- \`node -v\`: v22+ LTS\n- \`curl.exe --version\`: curl 8.x (Windows)\n- \`where.exe node\`: C:\\Program Files\\nodejs\\node.exe\n*Ý nghĩa:* Windows duyệt \`PATH\` từ trên xuống và dừng ở file khớp đầu tiên; \`where.exe\` giúp phát hiện ngay nếu máy đang vô tình gọi bản cũ.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao kỹ sư lại ưu tiên dùng `curl.exe` để tái hiện lỗi API thay vì chỉ thử trên Chrome?',
      expectedPoints: 'Chrome tự động gắn Cookie, Cache, Extension, CORS và chạy JavaScript làm nhiễu kết quả. `curl.exe` cho phép kiểm soát từng header trần trụi, tái hiện chính xác 100% và dễ dán lệnh cho đồng đội chạy lại.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Bạn vừa cập nhật biến PATH trong System Properties nhưng script chạy trên Terminal cũ vẫn báo không tìm thấy lệnh. Tại sao?',
      expectedPoints: 'Tiến trình con thừa hưởng bản sao biến môi trường từ lúc nó được khởi tạo và không tự đồng bộ thay đổi mới từ hệ điều hành — phải mở phiên Terminal mới.',
    },
  ],
};
