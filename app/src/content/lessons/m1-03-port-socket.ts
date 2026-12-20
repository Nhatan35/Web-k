import type { Lesson } from '../../types';

export const m1_03_port_socket: Lesson = {
  slug: 'm1-03-port-socket',
  module: 1,
  order: 3,
  code: '1.3',
  title: 'Port và Socket',
  subtitle: 'Một máy chủ chỉ có 1 địa chỉ IP — làm sao nó vừa chạy web, vừa chạy database, vừa nhận SSH cùng lúc?',
  minutes: 12,
  level: 'beginner',
  outcomes: [
    'Hiểu địa chỉ IP tìm đúng máy tính, còn Port tìm đúng chương trình bên trong máy',
    'Nhớ các Well-known Ports phổ biến: 80, 443, 22, 53, 5432, 6379',
    'Hiểu Ephemeral Port (cổng tạm) ở phía Client và khái niệm Socket',
    'Tự viết và chạy được một TCP Server lắng nghe trên cổng 4000 bằng Node.js',
  ],
  nodes: [
    { id: 'client', kind: 'browser', label: 'Trình duyệt', sublabel: '192.168.1.10:54321', x: 150, y: 230 },
    { id: 'os', kind: 'router', label: 'HĐH Server', sublabel: 'IP 203.0.113.5', x: 500, y: 230 },
    { id: 'web', kind: 'server', label: 'Nginx Web', sublabel: 'Port 443 (HTTPS)', x: 840, y: 100 },
    { id: 'db', kind: 'db', label: 'PostgreSQL', sublabel: 'Port 5432', x: 840, y: 230 },
    { id: 'ssh', kind: 'terminal', label: 'SSH Server', sublabel: 'Port 22', x: 840, y: 360 },
  ],
  edges: [
    { from: 'client', to: 'os', label: 'Gói tin tới IP 203.0.113.5' },
    { from: 'os', to: 'web', label: ':443' },
    { from: 'os', to: 'db', label: ':5432' },
    { from: 'os', to: 'ssh', label: ':22' },
  ],
  steps: [
    {
      title: 'Vấn đề: Tới đúng tòa nhà rồi, nhưng giao cho phòng nào?',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Một máy chủ Linux có duy nhất 1 địa chỉ IP (`203.0.113.5`), nhưng trên đó đang chạy cùng lúc Web Server, Database và dịch vụ quản trị SSH. Nếu chỉ ghi địa chỉ IP, hệ điều hành không biết giao gói tin cho chương trình nào!',
      visibleNodes: ['client', 'os', 'web', 'db', 'ssh'],
      highlight: ['os'],
      packets: [{ from: 'client', to: 'os', type: 'error', label: 'Tới 203.0.113.5 — phòng nào?' }],
      metrics: { 'Số IP': '1', 'Số chương trình': '3 đang chạy' },
    },
    {
      title: 'Giải pháp: Port (Cổng mạng) từ 0 đến 65535',
      shortTitle: 'Port là số phòng',
      phase: 'solution',
      body: 'Hãy coi **IP là địa chỉ tòa nhà**, còn `Port` (số nguyên 16 bit từ `0` đến `65535`) là **số phòng**. Khi gói tin mang cổng đích `443`, hệ điều hành giao thẳng cho Nginx Web đang đứng trực ở phòng 443.',
      visibleNodes: ['client', 'os', 'web', 'db', 'ssh'],
      highlight: ['web'],
      packets: [
        { from: 'client', to: 'os', type: 'request', label: '203.0.113.5:443' },
        { from: 'os', to: 'web', type: 'request', label: 'Giao cho Nginx' },
      ],
      metrics: { 'Dải Port': '0 – 65535', 'HTTPS mặc định': '443' },
    },
    {
      title: 'Vì sao gõ https://shopee.vn không cần gõ :443?',
      shortTitle: 'Port mặc định',
      phase: 'setup',
      body: 'Các giao thức phổ biến đều có cổng mặc định: `http://` tự hiểu là `:80`, `https://` tự hiểu là `:443`. Bạn chỉ phải gõ rõ số cổng khi chạy ở cổng khác (như `http://localhost:5173`).',
      visibleNodes: ['client', 'os', 'web'],
      packets: [
        { from: 'client', to: 'os', type: 'request', label: 'https:// → tự thêm :443' },
        { from: 'os', to: 'web', type: 'response', label: 'OK' },
      ],
      metrics: { 'HTTP': 'Port 80', 'HTTPS': 'Port 443' },
    },
    {
      title: 'Cổng tạm (Ephemeral Port) phía Client',
      shortTitle: 'Cổng tạm',
      phase: 'solution',
      body: 'Không chỉ Server có cổng — trình duyệt của bạn cũng được Windows cấp ngẫu nhiên một **cổng tạm** (thường từ `49152–65535`, ví dụ `54321`) cho mỗi tab/kết nối. Nhờ vậy khi phản hồi quay về máy bạn, Windows biết trả cho đúng tab Chrome nào.',
      visibleNodes: ['client', 'os', 'web'],
      highlight: ['client'],
      packets: [
        { from: 'web', to: 'os', type: 'response', label: 'Trả về :54321' },
        { from: 'os', to: 'client', type: 'response', label: 'Đúng tab Chrome!' },
      ],
      metrics: { 'Cổng nguồn (Client)': '54321 (ngẫu nhiên)', 'Cổng đích (Server)': '443 (cố định)' },
    },
    {
      title: 'Socket = đầu nối (IP + Port + Giao thức)',
      shortTitle: 'Socket',
      phase: 'solution',
      body: 'Một kết nối TCP hoàn chỉnh được định danh bởi **bộ 4 số**: `(Client IP, Client Port, Server IP, Server Port)`. Trong lập trình mạng, đối tượng đại diện cho đầu nối để đọc/ghi dữ liệu gọi là `Socket`.',
      visibleNodes: ['client', 'os', 'web'],
      packets: [
        { from: 'client', to: 'web', type: 'request', label: 'socket.write()' },
        { from: 'web', to: 'client', type: 'response', label: 'socket.on("data")' },
      ],
      metrics: { 'Định danh kết nối': 'Bộ 4 (4-tuple)' },
      callouts: [
        {
          kind: 'key',
          text: 'Hai chương trình **không thể** cùng lắng nghe trên cùng một cặp `(IP, Port, TCP)`. Đó là lý do gặp lỗi `EADDRINUSE` khi bạn quên tắt server cũ!',
        },
      ],
    },
    {
      title: 'Tự tay mở một cổng TCP 4000 trong bài Lab',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Ở tab Thực hành, bạn sẽ dùng `netstat -ano` để xem các cổng đang mở trên máy Windows, rồi tự chạy một TCP Server Node.js lắng nghe cổng `4000` và trò chuyện trực tiếp với nó!',
      visibleNodes: ['client', 'os', 'web', 'db', 'ssh'],
      packets: [{ from: 'client', to: 'os', type: 'event', label: 'localhost:4000' }],
      metrics: { 'Lab Node.js': 'labs/m1-03-tcp-server' },
    },
  ],
  theory: {
    intro:
      'Ở bài trước bạn đã biết IP giống như địa chỉ tòa nhà. Nhưng một máy chủ web hiện đại giống như một **trung tâm thương mại lớn** có hàng chục dịch vụ chạy song song bên trong — đó là lúc `Port` và `Socket` xuất hiện.',
    beginnerAnalogy: {
      headline: 'IP là địa chỉ Trung tâm thương mại, Port là số gian hàng, còn Cổng tạm là chiếc thẻ rung lấy trà sữa!',
      story:
        'Hãy hình dung máy chủ của một công ty giống như **tòa nhà Vincom ở số `203.0.113.5`** (địa chỉ IP):\n- Bên trong tòa nhà có rất nhiều phòng chuyên trách: **Phòng 80** là quầy lễ tân mở (HTTP), **Phòng 443** là quầy giao dịch kính chống đạn bảo mật (HTTPS), **Phòng 5432** là hầm két sắt chứa sổ sách (PostgreSQL Database), **Phòng 22** là phòng kỹ thuật chỉ dành cho nhân viên bảo trì (SSH).\n- Khi bạn gửi yêu cầu tới `203.0.113.5:443`, anh điều phối ở sảnh (Hệ điều hành) nhìn số `:443` là đưa thẳng vào phòng HTTPS — không bao giờ nhầm sang hầm két sắt 5432!\n- Còn phía máy bạn: bạn mở cùng lúc 10 tab Chrome thì máy bạn giống như khách gọi 10 ly trà sữa — Windows phát cho mỗi tab một **số thẻ rung ngẫu nhiên** (ví dụ `#54321`, `#54322`, gọi là **Ephemeral Port**) để khi dữ liệu quay về, máy trả đúng cho từng tab không lẫn lộn!',
      mapping: [
        {
          realLife: 'Địa chỉ tòa nhà Trung tâm thương mại',
          techConcept: 'Địa chỉ IP (`203.0.113.5`)',
          meaning: 'Đưa gói tin tới đúng máy chủ vật lý cần tìm trên Internet.',
        },
        {
          realLife: 'Số phòng cố định của từng quầy dịch vụ (Phòng 443, 5432...)',
          techConcept: '`Port` của Server (0–65535)',
          meaning: 'Giúp hệ điều hành máy chủ biết gói tin này thuộc về phần mềm nào (Web, Database hay SSH).',
        },
        {
          realLife: 'Chiếc thẻ rung số #54321 phát cho từng khách chờ đồ uống',
          techConcept: 'Ephemeral Port (Cổng tạm)',
          meaning: 'Số cổng tạm thời Windows tự cấp cho từng tab trình duyệt để phân biệt phản hồi quay về.',
        },
        {
          realLife: 'Đường dây điện thoại nối thẳng từ thẻ #54321 của bạn tới Phòng 443',
          techConcept: '`Socket` (Bộ 4 số)',
          meaning: 'Kênh giao tiếp riêng tư nối giữa 1 chương trình trên máy bạn và 1 chương trình trên máy chủ.',
        },
      ],
    },
    sections: [
      {
        heading: 'Giải thích chậm: Vì sao hai phần mềm không thể đứng chung 1 số phòng (Port)?',
        paragraphs: [
          'Hãy tưởng tượng ở Phòng 3000 đang có anh bán cà phê đứng trực. Nếu anh bán phở cũng đòi đứng đúng Phòng 3000, thì khi khách gõ cửa Phòng 3000, hệ điều hành không biết giao khách cho ai! Vì vậy Windows/Linux quy định nghiêm ngặt: **tại một thời điểm, chỉ duy nhất 1 chương trình được quyền lắng nghe (listen) trên một cổng** (trên cùng một địa chỉ IP và giao thức).',
          'Khi bạn lỡ mở 2 cửa sổ terminal chạy cùng một web server ở cổng `3000`, hệ điều hành lập tức báo lỗi `EADDRINUSE` (*Error: Address Already In Use* — "Phòng 3000 đã có người trực rồi!").',
        ],
      },
      {
        heading: '3 dải Port theo chuẩn IANA',
        paragraphs: ['65.536 cổng (0–65535) được chia thành 3 vùng quy ước:'],
        table: {
          headers: ['Dải cổng', 'Tên gọi', 'Ví dụ quen thuộc'],
          rows: [
            ['`0 – 1023`', 'Well-known Ports (cổng chuẩn)', '22 (SSH), 53 (DNS), 80 (HTTP), 443 (HTTPS), 25 (SMTP)'],
            ['`1024 – 49151`', 'Registered Ports (đăng ký ứng dụng)', '3000 (Node dev), 3306 (MySQL), 5432 (PostgreSQL), 6379 (Redis), 8080 (HTTP alt)'],
            ['`49152 – 65535`', 'Dynamic / Ephemeral Ports (cổng tạm)', 'Hệ điều hành tự cấp cho Client mỗi khi mở kết nối ra ngoài'],
          ],
        },
      },
      {
        heading: 'Một máy chủ chỉ phục vụ tối đa 65.535 kết nối? Sai!',
        paragraphs: [
          'Nhiều người nhầm rằng vì chỉ có 65.535 port nên server chỉ phục vụ được tối đa 65.535 người dùng. Thực tế, một kết nối TCP được định danh bởi **bộ 4 (4-tuple)**: `(Client IP, Client Port, Server IP, Server Port)`.',
          'Do mỗi người dùng có `Client IP` và `Client Port` khác nhau, một server chỉ cần mở duy nhất 1 cổng `443` vẫn có thể giữ đồng thời hàng trăm nghìn, thậm chí hàng triệu kết nối (miễn đủ RAM và cấu hình hệ điều hành).',
        ],
      },
      {
        heading: 'Vòng đời một Socket phía Server (bind → listen → accept)',
        paragraphs: [
          'Bên dưới mọi framework web (Express, Spring Boot, Nginx), hệ điều hành luôn tạo kết nối qua 4 lời gọi hệ thống (syscall) cốt lõi:',
        ],
        code: {
          language: 'text',
          caption: 'Cách hệ điều hành ghép một Socket lắng nghe với kết nối khách hàng',
          content: `Server:  socket() → bind(0.0.0.0, 443) → listen() → accept() [chờ khách]
                                                       ▲
Client:  socket() → (HĐH tự chọn Ephemeral Port) → connect(203.0.113.5, 443)
                                                       │
Kết quả: Tạo ra 1 Socket riêng cho khách đó (File Descriptor mới) để read/write!`,
        },
      },
    ],
    edgeCases: [
      {
        title: 'Trạng thái TIME_WAIT tích tụ & cạn cổng tạm khi gọi API tần suất cao',
        scenario: 'Backend A gọi tới Backend B 2.000 lần/giây và **đóng kết nối TCP sau mỗi lần gọi** (không dùng Keep-Alive).',
        impact: 'Mỗi kết nối đóng đi sẽ nằm ở trạng thái `TIME_WAIT` trong 30–120 giây (để tránh gói tin lạc cũ gây nhiễu). Chỉ vài giây là cạn sạch dải Ephemeral Port → báo lỗi `EADDRNOTAVAIL`!',
        mitigation: 'Luôn bật HTTP Keep-Alive / Connection Pool để tái sử dụng lại các Socket đang mở thay vì mở-đóng liên tục.',
      },
      {
        title: 'Cạn File Descriptor ("Too many open files" / EMFILE)',
        scenario: 'Trên Linux, mỗi Socket mở ra đều chiếm 1 File Descriptor (giới hạn mặc định của OS thường chỉ 1.024). Khi có 1.200 người vào web cùng lúc, server từ chối mọi kết nối mới.',
        impact: 'Website báo lỗi hàng loạt dù CPU mới 15% và RAM còn trống 80%.',
        mitigation: 'Kiểm tra và nâng giới hạn `ulimit -n` (ví dụ 65.535 hoặc cao hơn) trên máy chủ production, đồng thời đặt idle timeout để đóng socket "chết".',
      },
      {
        title: 'Lộ cổng Database (5432, 3306, 6379) ra Internet công cộng',
        scenario: 'Cài PostgreSQL hoặc Redis trên VPS và để lắng nghe `0.0.0.0` mà quên khóa tường lửa.',
        impact: 'Bot quét toàn Internet sẽ tìm thấy cổng mở chỉ trong vài phút và tấn công dò mật khẩu hoặc mã hóa đòi tiền chuộc (đặc biệt Redis không mật khẩu).',
        mitigation: 'Database chỉ bind `127.0.0.1` hoặc IP mạng nội bộ (Private VPC), tuyệt đối khóa cổng 5432/3306/6379 trên firewall công cộng.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Giới hạn kết nối trên 1 cổng',
        junior: 'Nghĩ rằng cổng 443 chỉ phục vụ được 1 hoặc tối đa 65.535 người dùng cùng lúc.',
        senior: 'Hiểu kết nối được định danh bằng **4-tuple**; biết giới hạn thật nằm ở `ulimit` (File Descriptors), RAM cho socket buffer và băng thông.',
      },
      {
        topic: 'Gọi API giữa các service',
        junior: 'Mỗi request lại tạo một kết nối mới rồi đóng ngay cho "gọn".',
        senior: 'Dùng Connection Pooling / HTTP Keep-Alive để tránh cạn Ephemeral Port do `TIME_WAIT` và tiết kiệm thời gian bắt tay TCP/TLS.',
      },
    ],
    myths: [
      {
        myth: 'Port là lỗ cắm vật lý phía sau thùng máy tính.',
        truth:
          'Port mạng hoàn toàn là **khái niệm phần mềm** — chỉ là một con số 16 bit ghi trong tiêu đề gói TCP/UDP để hệ điều hành phân loại dữ liệu cho đúng tiến trình.',
      },
    ],
    references: [
      { label: 'IANA Service Name and Port Number Registry', url: 'https://www.iana.org/assignments/service-names-port-numbers/' },
      { label: 'Node.js net (TCP) Module', url: 'https://nodejs.org/api/net.html' },
    ],
  },
  realWorld: [
    {
      app: 'Lỗi EADDRINUSE khi lập trình',
      tag: 'Gặp hằng ngày',
      title: 'Chạy server bị báo "address already in use :::3000"',
      story:
        'Bạn mở 2 cửa sổ terminal và lỡ chạy `npm run dev` hai lần trên cùng cổng 3000. Hệ điều hành lập tức từ chối tiến trình thứ hai vì cổng 3000 đã có chủ. Chỉ cần chạy `netstat -ano | findstr :3000` để tìm PID và tắt tiến trình cũ.',
      takeaway: 'Biết `netstat -ano` giúp bạn tự gỡ lỗi kẹt cổng trên Windows trong 10 giây.',
    },
  ],
  lab: {
    summary: 'Quan sát các kết nối đang mở trên Windows bằng `netstat`, sau đó chạy một TCP Server tự viết bằng Node.js trên cổng 4000.',
    tools: ['PowerShell', 'netstat', 'Node.js'],
    folderPath: 'labs/m1-03-tcp-server',
    steps: [
      {
        title: 'Xem các kết nối đang mở trên máy bạn',
        instruction: 'Mở PowerShell và liệt kê các kết nối TCP đang ở trạng thái ESTABLISHED (đang kết nối) kèm mã tiến trình PID.',
        command: 'netstat -ano -p TCP | Select-String "ESTABLISHED" | Select-Object -First 15',
        expectedOutput: 'TCP  192.168.1.10:54321  142.250.199.78:443  ESTABLISHED  12480',
        tip: 'Để ý cột Local Address luôn có cổng tạm lớn (>49152), còn Foreign Address thường là `:443`!',
      },
      {
        title: 'Chạy TCP Echo Server ở cổng 4000',
        instruction: 'Mở cửa sổ PowerShell thứ 1 và chạy đáp án server trong thư mục lab.',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-03-tcp-server\\solution\\server.mjs',
        expectedOutput: 'TCP Server đang lắng nghe tại 127.0.0.1:4000...',
      },
      {
        title: 'Chạy TCP Client kết nối tới cổng 4000',
        instruction: 'Mở cửa sổ PowerShell thứ 2 và chạy file client để gửi tin nhắn qua Socket.',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-03-tcp-server\\solution\\client.mjs',
        expectedOutput: 'Đã kết nối! Server trả lời: [ECHO] Xin chao TCP Server!',
      },
    ],
    reflectionQuestions: [
      'Trong `netstat`, tại sao máy bạn có thể mở cùng lúc nhiều kết nối tới cùng một địa chỉ `142.250.199.78:443`?',
      'Điều gì xảy ra nếu bạn mở thêm một cửa sổ PowerShell và chạy lại `server.mjs` lần thứ 2 khi lần 1 chưa tắt?',
    ],
  },
  quiz: [
    {
      id: 'm1-03-q1',
      kind: 'single',
      prompt: 'Số hiệu cổng (Port) nằm trong khoảng giá trị nào?',
      options: ['0 đến 255', '0 đến 1024', '0 đến 65535', 'Không giới hạn'],
      correctIndex: 2,
      explanation: 'Port được lưu bằng số nguyên không dấu 16 bit, nên có 2¹⁶ = 65.536 giá trị từ `0` đến `65535`.',
    },
    {
      id: 'm1-03-q2',
      kind: 'single',
      prompt: 'Cặp cổng mặc định đúng của HTTP và HTTPS lần lượt là:',
      options: ['21 và 22', '80 và 443', '53 và 8080', '3000 và 5432'],
      correctIndex: 1,
      explanation: 'HTTP mặc định dùng cổng 80, HTTPS mặc định dùng cổng 443.',
    },
    {
      id: 'm1-03-q3',
      kind: 'single',
      prompt: 'Một kết nối TCP duy nhất được hệ điều hành định danh bằng yếu tố nào?',
      options: [
        'Chỉ cần Server Port',
        'Chỉ cần Client IP',
        'Bộ 4: (Client IP, Client Port, Server IP, Server Port)',
        'Tên trình duyệt (Chrome hay Firefox)',
      ],
      correctIndex: 2,
      explanation: 'Nhờ định danh bằng bộ 4 (4-tuple), một server mở 1 cổng 443 có thể phục vụ đồng thời hàng trăm nghìn kết nối khác nhau.',
    },
    {
      id: 'm1-03-q4',
      kind: 'incident',
      context: 'Bạn chạy `node server.mjs` (lắng nghe cổng 4000) và gặp lỗi `Error: listen EADDRINUSE: address already in use 127.0.0.1:4000`.',
      prompt: 'Nguyên nhân chính xác nhất là gì?',
      options: [
        'Cổng 4000 không tồn tại trên Windows',
        'Đang có một tiến trình khác chiếm giữ cổng 4000 trên 127.0.0.1',
        'Tường lửa chặn cổng 4000',
        'Node.js bị thiếu RAM',
      ],
      correctIndex: 1,
      explanation: '`EADDRINUSE` nghĩa là địa chỉ (IP + Port) đã có tiến trình khác lắng nghe. Dùng `netstat -ano | findstr :4000` để tìm và tắt tiến trình cũ.',
    },
    {
      id: 'm1-03-q5',
      kind: 'single',
      prompt: 'Cổng tạm (Ephemeral Port) được cấp cho bên nào khi bạn mở một trang web?',
      options: [
        'Cấp ngẫu nhiên cho phía Client (trình duyệt của bạn)',
        'Cấp ngẫu nhiên cho phía Web Server',
        'Cấp cho nhà mạng ISP',
        'Chỉ dùng khi chạy offline',
      ],
      correctIndex: 0,
      explanation: 'Hệ điều hành trên máy Client tự chọn một cổng tạm (thường 49152–65535) làm cổng nguồn để phân biệt từng kết nối quay về.',
    },
  ],
  interview: [
    {
      question: 'Một server chỉ mở duy nhất cổng 443 có thể phục vụ quá 65.535 người dùng đồng thời không?',
      answer:
        'Có! Kết nối TCP được phân biệt bởi 4-tuple `(client_ip, client_port, server_ip, server_port)`. Vì mỗi client có IP/Port nguồn khác nhau, số kết nối đồng thời chỉ bị giới hạn bởi tài nguyên máy chủ (RAM, file descriptors), không bị giới hạn ở con số 65.535.',
    },
  ],
  deliverable: {
    title: 'Kiểm toán bảo mật cổng mạng cho 1 VPS chạy Website + PostgreSQL + Redis',
    brief: `Một công ty nhỏ thuê 1 máy chủ Linux có IP Public \`203.0.113.10\`, chạy 4 dịch vụ: Nginx (HTTPS), App Node.js (cổng 3000), PostgreSQL (5432), Redis (6379), và SSH (22).
Hãy lập bảng cấu hình chuẩn production gồm 4 cột: Dịch vụ | Địa chỉ Bind (0.0.0.0 hay 127.0.0.1) | Mở trên Firewall công cộng? | Lý do kỹ thuật & rủi ro nếu làm sai.`,
    rubric: [
      '30% Chỉ mở công cộng đúng cổng cần thiết (80/443 cho Nginx, giới hạn IP cho SSH 22)',
      '25% Khóa chặt Node 3000, PostgreSQL 5432, Redis 6379 ở 127.0.0.1 (không lộ ra Internet)',
      '25% Giải thích rõ hậu quả thực tế nếu để lộ từng cổng (tấn công bypass Nginx, quét Redis/DB)',
      '20% Trình bày dạng bảng rõ ràng, có thêm đề xuất an toàn (đổi cổng hoặc khóa SSH bằng key)',
    ],
    sampleSolution: `| Dịch vụ | Bind IP | Mở Firewall ngoài? | Lý do & Rủi ro nếu sai |
|---|---|---|---|
| Nginx (80/443) | \`0.0.0.0\` | CÓ (80 để redirect HTTPS, 443) | Cổng duy nhất tiếp nhận người dùng, xử lý TLS & rate limit. |
| App Node (3000) | \`127.0.0.1\` | KHÔNG | Chỉ nhận traffic đi qua Nginx; lộ ra ngoài sẽ bị bypass rate limit & HTTPS. |
| PostgreSQL (5432) | \`127.0.0.1\` | KHÔNG | Dữ liệu nhạy cảm; lộ ra sẽ bị bot brute-force mật khẩu 24/7. |
| Redis (6379) | \`127.0.0.1\` | KHÔNG | Mặc định không mã hóa/yếu xác thực; bị chiếm quyền ghi file cực nhanh. |
| SSH (22) | \`0.0.0.0\` | CHỈ MỞ CHO IP VĂN PHÒNG / VPN | Tắt đăng nhập mật khẩu, chỉ dùng SSH Key để chống brute-force. |`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu 10.000 người dùng cùng lúc gửi request tới cổng 443, dữ liệu của họ có bị trộn lẫn vào nhau trong cùng 1 Socket không?',
      expectedPoints: 'Không! Cổng 443 chỉ dùng cho listening socket gọi `accept()`. Mỗi kết nối mới được hệ điều hành tách ra thành 1 socket riêng gắn với 4-tuple riêng của khách đó, nên luồng dữ liệu hoàn toàn độc lập.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Server đột ngột báo `EMFILE: too many open files` vào giờ Flash Sale dù ổ cứng trống 500 GB. Bạn giải thích thế nào cho sếp?',
      expectedPoints: 'Trong Linux/Unix, "mọi thứ đều là file" — kể cả Socket mạng! Lỗi này không phải đầy ổ cứng mà là số lượng kết nối đồng thời vượt quá giới hạn File Descriptor của tiến trình. Cần nâng `ulimit -n` và kiểm tra xem app có bị rò rỉ (quên đóng) socket không.',
    },
    {
      role: 'Security Lead',
      question: 'Một lập trình viên đổi cổng SSH từ 22 sang 2222 rồi bảo "thế là an toàn tuyệt đối khỏi hacker". Nhận xét của bạn?',
      expectedPoints: 'Đổi cổng chỉ giảm log rác từ bot tự động ("security through obscurity"), không phải bảo mật thực sự vì công cụ quét như Nmap quét toàn bộ 65.535 cổng rất nhanh. Bảo mật thật phải dùng SSH Key, tắt password login và giới hạn IP/VPN.',
    },
  ],
};
