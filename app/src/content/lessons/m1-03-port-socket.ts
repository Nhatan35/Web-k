import type { Lesson } from '../../types';

export const m1_03_port_socket: Lesson = {
  slug: 'm1-03-port-socket',
  module: 1,
  order: 3,
  code: '1.3',
  title: 'Port và Socket',
  subtitle: 'Một máy chủ chỉ có 1 địa chỉ IP — làm sao nó vừa chạy web, vừa chạy database, vừa nhận SSH và phục vụ hàng trăm nghìn người dùng cùng lúc?',
  minutes: 18,
  level: 'beginner',
  practicalGoal: {
    goal: 'Giúp bạn hiểu rõ cơ chế Port (0–65535), Cổng tạm (Ephemeral Port) và định danh Socket 4-tuple để tự gỡ lỗi kẹt cổng EADDRINUSE trong 10 giây, tránh lộ cổng Database ra Internet và tự chạy một TCP Server thật bằng Node.js.',
    applications: [
      {
        situation: 'Chạy `npm run dev` hoặc `node server.mjs` gặp lỗi đỏ `EADDRINUSE: address already in use`',
        howYouUseIt: 'Chạy ngay `netstat -ano | findstr :3000` (hoặc `:4000`) để tìm đúng mã tiến trình (PID) đang chiếm cổng và tắt gọn trong 10 giây.',
      },
      {
        situation: 'Triển khai máy chủ web + PostgreSQL + Redis lên VPS thật (Linux/Cloud)',
        howYouUseIt: 'Chỉ mở cổng `80/443` (Nginx) ra Internet; khóa chặt cổng Database `5432`, `3306`, `6379` và Node nội bộ `3000` ở `127.0.0.1` để chặn bot tấn công quét cổng.',
      },
      {
        situation: 'Hệ thống gọi API nội bộ tần suất cao đột ngột báo `EADDRNOTAVAIL` hoặc `EMFILE`',
        howYouUseIt: 'Hiểu bản chất `TIME_WAIT`, Ephemeral Port và File Descriptor để bật HTTP Keep-Alive / Connection Pool và nâng `ulimit -n` kịp thời.',
      },
    ],
    usedBy: ['Backend Developer', 'Frontend Developer', 'DevOps / SRE', 'Security Engineer'],
  },
  outcomes: [
    'Phân biệt chính xác IP (tìm đúng máy tính) và `Port` (tìm đúng chương trình bên trong máy)',
    'Thuộc lòng 3 dải cổng chuẩn IANA và các cổng phổ biến nhất: `22`, `53`, `80`, `443`, `3306`, `5432`, `6379`',
    'Giải thích được Ephemeral Port phía Client, định danh kết nối 4-tuple và vì sao 1 cổng `443` phục vụ được hơn 65.535 người',
    'Biết dùng `netstat -ano` trên Windows và tự chạy một TCP Server + Client giao tiếp qua `Socket` bằng Node.js',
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
      title: 'Bước 1: Vấn đề — Tới đúng địa chỉ IP rồi, nhưng giao cho phần mềm nào?',
      shortTitle: '1 IP, 3 app',
      phase: 'problem',
      body: 'Một máy chủ Linux có duy nhất **1 địa chỉ IP** (`203.0.113.5`), nhưng trên máy đó đang chạy đồng thời 3 chương trình: Web Server (Nginx), Cơ sở dữ liệu (PostgreSQL) và công cụ quản trị từ xa (SSH). Nếu gói tin chỉ ghi mỗi địa chỉ IP, hệ điều hành máy chủ sẽ bó tay không biết giao dữ liệu cho chương trình nào!',
      visibleNodes: ['client', 'os', 'web', 'db', 'ssh'],
      highlight: ['os'],
      packets: [{ from: 'client', to: 'os', type: 'error', label: 'Tới 203.0.113.5 — đưa ai?' }],
      metrics: { 'Số IP máy chủ': '1', 'Chương trình đang chạy': '3' },
    },
    {
      title: 'Bước 2: Giải pháp — Port (Cổng mạng) là số phòng từ 0 đến 65535',
      shortTitle: 'Số phòng Port',
      phase: 'solution',
      body: 'Hãy coi **IP là địa chỉ tòa nhà**, còn **`Port`** (một số nguyên 16 bit, từ `0` đến `65535`) là **số phòng** bên trong tòa nhà đó. Nginx đăng ký trực ở phòng `443`, PostgreSQL trực ở phòng `5432`, SSH trực ở phòng `22`. Khi gói tin ghi đích `203.0.113.5:443`, hệ điều hành nhìn thấy `:443` và giao thẳng cho Nginx!',
      visibleNodes: ['client', 'os', 'web', 'db', 'ssh'],
      highlight: ['os', 'web'],
      packets: [
        { from: 'client', to: 'os', type: 'request', label: '203.0.113.5:443' },
        { from: 'os', to: 'web', type: 'request', label: 'Giao thẳng cho Nginx' },
      ],
      metrics: { 'Phạm vi Port': '0 – 65535 (2¹⁶)', 'Bản chất': 'Con số phần mềm' },
      callouts: [
        {
          kind: 'myth',
          title: 'Đừng nhầm lẫn',
          text: '`Port` trong lập trình mạng **không phải lỗ cắm USB hay lỗ mạng LAN** phía sau máy tính! Nó hoàn toàn là một con số 16 bit ghi trong tiêu đề gói TCP/UDP.',
        },
      ],
    },
    {
      title: 'Bước 3: Vì sao gõ `https://shopee.vn` không cần gõ đuôi `:443`?',
      shortTitle: 'Port mặc định',
      phase: 'setup',
      body: 'Các giao thức web phổ biến đều có cổng mặc định chuẩn quốc tế: thấy `http://` trình duyệt tự hiểu là **`:80`**, thấy `https://` trình duyệt tự hiểu là **`:443`**. Bạn chỉ cần gõ rõ dấu hai chấm + số cổng khi server chạy ở cổng khác chuẩn (ví dụ `http://localhost:5173` hay `http://127.0.0.1:4000` lúc lập trình).',
      visibleNodes: ['client', 'os', 'web'],
      highlight: ['web'],
      packets: [
        { from: 'client', to: 'os', type: 'request', label: 'https:// → tự thêm :443' },
        { from: 'os', to: 'web', type: 'response', label: 'Nginx nhận!' },
      ],
      metrics: { 'HTTP mặc định': 'Port 80', 'HTTPS mặc định': 'Port 443' },
    },
    {
      title: 'Bước 4: Bản đồ 3 dải Port chuẩn quốc tế (IANA)',
      shortTitle: '3 dải Port',
      phase: 'setup',
      body: '65.536 cổng được tổ chức IANA chia gọn làm 3 vùng: **`0 – 1023`** là **Well-known Ports** cho dịch vụ hệ thống (`22` SSH, `53` DNS, `80` HTTP, `443` HTTPS); **`1024 – 49151`** là **Registered Ports** cho ứng dụng & database (`3000` Node, `3306` MySQL, `5432` PostgreSQL, `6379` Redis); và **`49152 – 65535`** là **Cổng tạm (Ephemeral)**.',
      visibleNodes: ['os', 'web', 'db', 'ssh'],
      highlight: ['web', 'db', 'ssh'],
      packets: [
        { from: 'os', to: 'ssh', type: 'event', label: ':22 (Well-known)' },
        { from: 'os', to: 'web', type: 'event', label: ':443 (Well-known)' },
        { from: 'os', to: 'db', type: 'event', label: ':5432 (Registered)' },
      ],
      metrics: { 'Well-known': '0 – 1023', 'Registered': '1024 – 49151' },
    },
    {
      title: 'Bước 5: Cổng tạm (Ephemeral Port) — Chiếc thẻ rung phía Client',
      shortTitle: 'Cổng tạm',
      phase: 'solution',
      body: 'Không chỉ Server cần cổng — máy của bạn (Client) cũng mở hàng chục tab trình duyệt cùng lúc! Mỗi khi bạn mở một kết nối mới ra ngoài, Windows tự cấp ngẫu nhiên cho nó một **cổng tạm** (ví dụ `54321`, thuộc vùng `49152–65535`). Nhờ số cổng nguồn này, khi phản hồi từ Shopee quay về, Windows trả chính xác cho đúng tab Chrome đang chờ!',
      visibleNodes: ['client', 'os', 'web'],
      highlight: ['client'],
      packets: [
        { from: 'client', to: 'web', type: 'request', label: 'Nguồn :54321 → Đích :443' },
        { from: 'web', to: 'client', type: 'response', label: 'Trả về đúng :54321 ✓' },
      ],
      metrics: { 'Client Port': '54321 (tạm thời)', 'Server Port': '443 (cố định)' },
    },
    {
      title: 'Bước 6: Socket và bộ 4 định danh (4-Tuple)',
      shortTitle: 'Bộ 4 Socket',
      phase: 'solution',
      body: 'Một kết nối TCP duy nhất được hệ điều hành phân biệt bằng **bộ 4 con số (4-tuple)**: `(Client IP, Client Port, Server IP, Server Port)`. Trong lập trình, đối tượng đại diện cho đầu nối để đọc/ghi dòng dữ liệu vào kênh này gọi là **`Socket`**. Chỉ cần khác dù chỉ 1 trong 4 số là đã thành một kết nối hoàn toàn độc lập!',
      visibleNodes: ['client', 'os', 'web'],
      highlight: ['client', 'web'],
      packets: [
        { from: 'client', to: 'web', type: 'request', label: 'socket.write("Xin chao")' },
        { from: 'web', to: 'client', type: 'response', label: 'socket.on("data")' },
      ],
      metrics: { 'Định danh TCP': '4-tuple duy nhất', '1 cổng 443 chịu được': '> 65.535 khách!' },
      callouts: [
        {
          kind: 'changed',
          text: 'Phá vỡ hiểu nhầm kinh điển: 1 máy chủ chỉ mở **duy nhất cổng 443** vẫn phục vụ được hàng trăm nghìn người dùng cùng lúc, vì mỗi khách có `(Client IP, Client Port)` khác nhau!',
        },
      ],
    },
    {
      title: 'Bước 7: Vì sao gặp lỗi đỏ `EADDRINUSE` khi chạy trùng Server?',
      shortTitle: 'EADDRINUSE',
      phase: 'problem',
      body: 'Ở phía Server, hai tiến trình **không thể cùng lắng nghe** trên cùng bộ `(IP, Port, Giao thức)` — giống như không thể có hai anh lễ tân khác nhau tranh nhau ngồi đúng Phòng 4000. Nếu bạn quên tắt cửa sổ PowerShell đang chạy `server.mjs` cổng `4000` mà mở cửa sổ thứ 2 chạy lại, hệ điều hành lập tức báo lỗi **`EADDRINUSE`** (*Address Already In Use*).',
      visibleNodes: ['os', 'web'],
      highlight: ['os'],
      packets: [{ from: 'os', to: 'web', type: 'error', label: 'EADDRINUSE :4000 đã có chủ!' }],
      metrics: { 'Lỗi kẹt cổng': 'EADDRINUSE', 'Lệnh tìm PID': 'netstat -ano' },
      callouts: [
        {
          kind: 'key',
          text: 'Gặp `EADDRINUSE` trên Windows? Chạy `netstat -ano | findstr :4000` để lấy số PID cuối dòng rồi tắt tiến trình cũ bằng Task Manager hoặc `taskkill /PID <số> /F`!',
        },
      ],
    },
    {
      title: 'Bước 8: Vòng đời một Server Socket (`bind` → `listen` → `accept`)',
      shortTitle: 'Vòng đời nghe',
      phase: 'solution',
      body: 'Khi `server.mjs` khởi động, hệ điều hành thực hiện 3 bước: **`bind()`** (đặt chỗ độc quyền cổng `4000`), **`listen()`** (mở cửa phòng chờ khách), và **`accept()`** (mỗi khi có 1 Client gọi tới, tạo ra một `Socket` riêng biệt để trò chuyện với khách đó trong khi cổng `4000` vẫn tiếp tục đón khách mới). Nếu chưa chạy server mà Client đã gọi tới, hệ điều hành lập tức từ chối bằng lỗi **`ECONNREFUSED`**.',
      visibleNodes: ['client', 'os', 'web'],
      highlight: ['os', 'web'],
      packets: [
        { from: 'client', to: 'os', type: 'error', label: 'Chưa listen → ECONNREFUSED' },
        { from: 'os', to: 'web', type: 'response', label: 'Đã listen → accept() ✓' },
      ],
      metrics: { 'Chưa mở cổng': 'ECONNREFUSED', 'Cổng đang mở': 'LISTENING' },
      callouts: [
        {
          kind: 'good',
          text: 'Trong bài Lab ngay bên dưới, bạn sẽ tự tay chứng kiến cả 3 hiện tượng thật: `ECONNREFUSED` (khi chưa bật server), giao tiếp thành công, và `EADDRINUSE` (khi bật trùng 2 server)!',
        },
      ],
    },
    {
      title: 'Bước 9: Sẵn sàng thực hành với `netstat` và TCP Server Node.js!',
      shortTitle: 'Tóm tắt 1.3',
      phase: 'recap',
      body: 'Bạn đã nắm trọn bộ đôi IP + Port và khái niệm Socket! Hãy nhớ 3 nguyên tắc vàng: IP dẫn tới máy, Port dẫn tới phần mềm; một kết nối TCP định danh bằng 4-tuple; và không bao giờ mở cổng Database (`5432`, `3306`, `6379`) ra Internet công cộng. Sang bài 1.4, ta sẽ soi xem dữ liệu bên trong Socket truyền đi theo luật **TCP** hay **UDP**!',
      visibleNodes: ['client', 'os', 'web', 'db', 'ssh'],
      packets: [
        { from: 'client', to: 'os', type: 'event', label: '127.0.0.1:4000' },
        { from: 'os', to: 'web', type: 'response', label: '[ECHO] Xin chao!' },
      ],
      metrics: { 'Lab Node.js': 'labs/m1-03-tcp-server', 'Bài kế tiếp': '1.4 TCP vs UDP' },
    },
  ],
  theory: {
    intro:
      'Ở bài 1.2 bạn đã biết địa chỉ IP giống như địa chỉ một tòa nhà. Nhưng một máy chủ web hiện đại giống như một **trung tâm thương mại lớn** với hàng chục dịch vụ chạy song song bên trong — đó là lúc `Port` và `Socket` đóng vai trò người điều phối chính xác đến từng phần mềm.',
    beginnerAnalogy: {
      headline: 'IP là địa chỉ Trung tâm thương mại, Port là số gian hàng, còn Cổng tạm là chiếc thẻ rung lấy trà sữa!',
      story:
        'Hãy hình dung máy chủ của một công ty giống như **tòa nhà trung tâm ở số `203.0.113.5`** (địa chỉ IP):\n- Bên trong tòa nhà có rất nhiều phòng chuyên trách: **Phòng 80** là quầy lễ tân mở (HTTP), **Phòng 443** là phòng giao dịch kính chống đạn bảo mật (HTTPS), **Phòng 5432** là hầm két sắt chứa sổ sách (PostgreSQL Database), và **Phòng 22** là phòng kỹ thuật chỉ dành cho nhân viên bảo trì (SSH).\n- Khi bạn gửi yêu cầu tới `203.0.113.5:443`, anh điều phối ở sảnh (Hệ điều hành) nhìn thấy số `:443` liền dẫn thẳng vào phòng HTTPS — không bao giờ nhầm sang hầm két sắt 5432!\n- Còn phía máy tính của bạn: bạn mở cùng lúc 10 tab Chrome thì máy bạn giống như một vị khách gọi 10 ly trà sữa — Windows phát cho mỗi tab một **chiếc thẻ rung số ngẫu nhiên** (như `#54321`, `#54322` — gọi là **Ephemeral Port**) để khi dữ liệu quay về, hệ điều hành trả đúng từng tab không bao giờ lẫn lộn!',
      mapping: [
        {
          realLife: 'Địa chỉ mặt tiền của Trung tâm thương mại',
          techConcept: 'Địa chỉ IP (`203.0.113.5`)',
          meaning: 'Đưa gói tin đi xuyên Internet tới đúng máy chủ vật lý cần tìm.',
        },
        {
          realLife: 'Số phòng cố định của từng dịch vụ (Phòng 443, 5432, 22)',
          techConcept: '`Port` phía Server (0–65535)',
          meaning: 'Giúp hệ điều hành máy chủ giao gói tin cho đúng phần mềm (Nginx, PostgreSQL hay SSH).',
        },
        {
          realLife: 'Chiếc thẻ rung #54321 phát cho từng ly trà sữa chờ lấy',
          techConcept: 'Ephemeral Port (Cổng tạm phía Client)',
          meaning: 'Số cổng tạm thời Windows tự cấp cho từng tab/kết nối đi ra để phân biệt phản hồi quay về.',
        },
        {
          realLife: 'Đường dây điện thoại riêng nối từ thẻ #54321 tới Phòng 443',
          techConcept: '`Socket` (định danh 4-tuple)',
          meaning: 'Đầu nối phần mềm để ứng dụng gọi `write()` gửi dữ liệu và `read()` nhận dữ liệu hai chiều.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Ba dải Port chuẩn quốc tế IANA và bảng cổng kỹ sư phải thuộc lòng',
        paragraphs: [
          'Trong tiêu đề của cả gói `TCP` lẫn gói `UDP`, hai trường đầu tiên là **Source Port (16 bit)** và **Destination Port (16 bit)**. Với 16 bit không dấu, số hiệu cổng chạy từ `0` đến `2¹⁶ - 1 = 65.535`. Tổ chức IANA chia 65.536 cổng này thành 3 vùng quy ước:',
        ],
        table: {
          headers: ['Dải cổng', 'Tên gọi chuẩn', 'Cổng quen thuộc nhất & Ghi chú bảo mật'],
          rows: [
            ['`0 – 1023`', 'Well-known Ports (Cổng chuẩn)', '`22` (SSH), `53` (DNS), `80` (HTTP), `443` (HTTPS), `25/587` (SMTP). Trên Linux cần quyền `root` mới được mở cổng `< 1024`.'],
            ['`1024 – 49151`', 'Registered Ports (Cổng ứng dụng)', '`3000`/`5173` (Web dev), `3306` (MySQL), `5432` (PostgreSQL), `6379` (Redis), `8080` (HTTP alt), `27017` (MongoDB).'],
            ['`49152 – 65535`', 'Dynamic / Ephemeral Ports (Cổng tạm)', 'Hệ điều hành tự cấp ngẫu nhiên cho Client mỗi khi mở kết nối ra ngoài (Windows/macOS dùng `49152–65535`, Linux thường `32768–60999`).'],
          ],
        },
      },
      {
        heading: '2. Phá vỡ hiểu nhầm kinh điển: Một cổng 443 chỉ phục vụ được tối đa 65.535 người?',
        paragraphs: [
          'Rất nhiều lập trình viên mới (thậm chí đi phỏng vấn) trả lời sai câu này vì nghĩ "máy chỉ có 65.535 cổng nên tối đa chỉ phục vụ 65.535 kết nối". Sự thật hoàn toàn khác: hệ điều hành định danh mỗi kết nối TCP bằng **bộ 4 (4-tuple)**:',
          '`(Client IP, Client Port, Server IP, Server Port)` — ví dụ `(113.190.1.5, 54321, 203.0.113.5, 443)`.',
          'Chỉ cần **1 trong 4 số khác nhau**, đó đã là một kết nối riêng biệt! Do đó với cùng 1 cổng đích `443` trên Server, **một triệu người dùng khác IP** có thể kết nối đồng thời hoàn toàn hợp lệ. Con số ~64.000 chỉ là giới hạn số kết nối đi ra đồng thời từ **1 Client IP duy nhất** tới **cùng 1 cặp `(Server IP, Server Port)`**!',
        ],
      },
      {
        heading: '3. Bên dưới mọi Framework web: Vòng đời Socket (bind → listen → accept)',
        paragraphs: [
          'Dù bạn viết backend bằng Node.js (Express), Java (Spring Boot), Go, Python hay cấu hình Nginx, tất cả đều gọi cùng một chuỗi lời gọi hệ thống (System Calls) của nhân hệ điều hành (POSIX Sockets / Winsock):',
        ],
        code: {
          language: 'text',
          caption: 'Cách nhân hệ điều hành tách 1 Listening Socket thành hàng nghìn Client Socket độc lập',
          content: `Phía Server (chạy trước):
  socket() ──► bind(127.0.0.1, 4000) ──► listen() ──► accept() [Ngồi chờ khách...]
                                                         ▲
Phía Client (gọi vào):                                   │
  socket() ──► (OS tự cấp Ephemeral Port 54321) ──► connect(127.0.0.1, 4000)
                                                         │
Kết quả sau khi kết nối thành công:                      ▼
  Hệ điều hành tạo ra 1 Socket MỚI (File Descriptor riêng) gắn với 4-tuple:
  (127.0.0.1:54321 ↔ 127.0.0.1:4000) để 2 bên read() / write() độc lập!
  Còn Listening Socket ở cổng 4000 tiếp tục quay lại accept() khách tiếp theo.`,
        },
        bullets: [
          '**Lưu ý quan trọng:** Một cổng TCP `4000` và một cổng UDP `4000` là **hai không gian hoàn toàn độc lập** — bạn có thể chạy 1 TCP Server và 1 UDP Server cùng ở số `4000` mà không xung đột (ví dụ DNS dùng cả UDP/53 và TCP/53).',
          'Nếu Server chưa chạy `listen()` ở cổng `4000` mà Client gọi `connect()`, hệ điều hành gửi trả ngay gói TCP `RST` khiến Client nhận lỗi **`ECONNREFUSED`** trong `< 1 ms` (khác hoàn toàn với `ETIMEDOUT` khi bị tường lửa âm thầm nuốt gói tin!).',
        ],
      },
      {
        heading: '4. Đọc trạng thái Socket bằng netstat -ano trên Windows',
        paragraphs: [
          'Lệnh `netstat -ano` trên Windows là công cụ soi Socket thần kỳ nhất cho lập trình viên (`-a`: hiện tất cả cổng đang mở và kết nối; `-n`: hiện dạng số IP:Port cho nhanh; `-o`: hiện kèm mã tiến trình `PID`). Hãy nhớ ý nghĩa 3 trạng thái hay gặp nhất:',
        ],
        bullets: [
          '**`LISTENING`:** Chương trình Server đang trực sẵn tại cổng đó chờ khách kết nối (ví dụ `127.0.0.1:4000`).',
          '**`ESTABLISHED`:** Đường ống hai chiều giữa Client và Server đang mở sống và truyền dữ liệu.',
          '**`TIME_WAIT`:** Kết nối vừa mới đóng nhưng hệ điều hành cố tình giữ lại cổng tạm trong 30–120 giây để đảm bảo các gói tin đi lạc cũ trên Internet biến mất hẳn trước khi tái sử dụng số cổng đó.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Trạng thái TIME_WAIT tích tụ & cạn cổng tạm (`EADDRNOTAVAIL`)',
        scenario: 'Dịch vụ Backend A gọi API sang Backend B 2.000 lần/giây và **đóng kết nối TCP sau mỗi lần gọi** (tắt Keep-Alive).',
        impact: 'Mỗi kết nối đóng đi bị kẹt trong trạng thái `TIME_WAIT` 60–120 giây. Sau chưa đầy 10 giây, toàn bộ ~16.000–28.000 Ephemeral Port trên máy A cạn sạch → mọi lời gọi mới văng lỗi `EADDRNOTAVAIL` dù CPU mới 15%!',
        mitigation: 'Luôn bật **HTTP Keep-Alive / Connection Pooling** (tái sử dụng một nhóm nhỏ Socket đang mở) thay vì mở-đóng kết nối cho từng request.',
      },
      {
        title: 'Cạn File Descriptor (`EMFILE: too many open files`) khi đông người truy cập',
        scenario: 'Trên Linux, mọi kết nối mạng (Socket) đều được quản lý như một file và chiếm 1 **File Descriptor**. Nhiều máy chủ cài mặc định giới hạn chỉ `1.024` FD/tiến trình. Đúng giờ Flash Sale có 1.500 khách kết nối đồng thời.',
        impact: 'Web sập với lỗi `EMFILE: too many open files` dù ổ cứng SSD còn trống 500 GB và RAM trống 80%!',
        mitigation: 'Nâng giới hạn `ulimit -n` lên `65535` hoặc cao hơn trong cấu hình systemd trên production, và luôn đặt idle timeout để đóng các socket treo.',
      },
      {
        title: 'Lộ cổng Database (5432, 3306, 6379, 27017) ra Internet công cộng',
        scenario: 'Cài PostgreSQL hoặc Redis trên VPS cloud và để lắng nghe `0.0.0.0` mà quên khóa cổng trên Firewall/Security Group.',
        impact: 'Các mạng lưới bot tự động quét toàn bộ không gian IPv4 sẽ phát hiện cổng mở chỉ trong **5–15 phút**, liên tục tấn công dò mật khẩu hoặc mã hóa xóa sạch dữ liệu đòi tiền chuộc (đặc biệt Redis mặc định không mật khẩu).',
        mitigation: 'Database chỉ bind `127.0.0.1` (nếu chung máy) hoặc IP Private VPC; tuyệt đối chặn mọi truy cập từ `0.0.0.0/0` vào cổng DB ở tầng Firewall.',
      },
      {
        title: 'Phân biệt `ECONNREFUSED` (từ chối tức thì) vs `ETIMEDOUT` (treo chờ hết giờ)',
        scenario: 'Khi debug lỗi kết nối API nội bộ, một trường hợp báo lỗi ngay sau 2 ms (`ECONNREFUSED`), trường hợp khác quay tròn 30 giây mới báo `ETIMEDOUT`.',
        impact: 'Không phân biệt được 2 lỗi này khiến lập trình viên tìm sai chỗ hàng giờ liền.',
        mitigation: '`ECONNREFUSED` nghĩa là gói tin ĐÃ tới được máy đích nhưng không có tiến trình nào `listen()` ở cổng đó (quên bật server hoặc sai số cổng). `ETIMEDOUT` nghĩa là gói tin bị rơi giữa đường hoặc bị **Firewall âm thầm DROP** không trả lời!',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Giới hạn số người dùng đồng thời trên 1 cổng 443',
        junior: 'Nghĩ rằng vì có 65.535 cổng nên 1 máy chủ chỉ phục vụ được tối đa 65.535 khách cùng lúc.',
        senior: 'Hiểu kết nối TCP định danh bằng **4-tuple**; giới hạn thực tế nằm ở File Descriptors (`ulimit -n`), dung lượng RAM cho Socket Buffer và năng lực CPU/băng thông.',
      },
      {
        topic: 'Xử lý lỗi `EADDRINUSE` trên Windows',
        junior: 'Khởi động lại toàn bộ máy tính mỗi khi quên tắt server dev cũ.',
        senior: 'Chạy `netstat -ano | findstr :<port>` lấy PID rồi tắt chính xác tiến trình đó trong 5 giây mà không mất môi trường làm việc.',
      },
      {
        topic: 'Gọi API giữa các dịch vụ Backend',
        junior: 'Mỗi lần gọi tạo một TCP Socket mới rồi đóng luôn cho "sạch sẽ".',
        senior: 'Dùng Connection Pooling / HTTP Keep-Alive để tránh cạn Ephemeral Port do tích tụ `TIME_WAIT` và loại bỏ độ trễ bắt tay TCP/TLS lặp đi lặp lại.',
      },
    ],
    myths: [
      {
        myth: 'Port là các lỗ cắm vật lý (USB, HDMI, LAN) phía sau máy tính.',
        truth:
          'Port mạng hoàn toàn là **khái niệm phần mềm** — chỉ là một con số 16 bit nằm trong tiêu đề gói TCP/UDP để hệ điều hành phân loại dữ liệu cho đúng tiến trình.',
      },
      {
        myth: 'Hai chương trình không bao giờ dùng chung được số cổng `53`, kể cả khác giao thức.',
        truth:
          'Không gian cổng của **TCP** và **UDP** hoàn toàn tách biệt! Một máy chủ DNS có thể lắng nghe đồng thời cả `UDP:53` và `TCP:53`, hay một web server chạy cả `TCP:443` (HTTP/2) và `UDP:443` (HTTP/3 QUIC).',
      },
      {
        myth: 'Đổi cổng SSH từ `22` sang `2222` là đủ an toàn khỏi hacker.',
        truth:
          'Đổi cổng chỉ giúp giảm log quét rác từ bot tự động ("security through obscurity"). Công cụ như Nmap quét sạch 65.535 cổng chỉ trong vài giây. Bảo mật thật phải dùng SSH Key, tắt mật khẩu và giới hạn IP/VPN.',
      },
    ],
    references: [
      { label: 'IANA — Service Name and Transport Protocol Port Number Registry', url: 'https://www.iana.org/assignments/service-names-port-numbers/' },
      { label: 'Node.js Official Docs — net (TCP Socket) Module', url: 'https://nodejs.org/api/net.html' },
      { label: 'Cloudflare Learning — What is a Computer Port?', url: 'https://www.cloudflare.com/learning/network-layer/what-is-a-computer-port/' },
      { label: 'Microsoft Learn — Windows netstat Command Reference', url: 'https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netstat' },
    ],
  },
  realWorld: [
    {
      app: 'Lập trình Web hằng ngày (Vite, Next.js, Node.js)',
      tag: 'Lỗi EADDRINUSE',
      title: 'Khắc phục lỗi kinh điển "address already in use :::3000" trong 10 giây',
      story:
        'Bạn mở VS Code chạy `npm run dev` ở cổng `3000`, sau đó lỡ mở thêm một cửa sổ PowerShell khác chạy lại cùng dự án. Nhân Windows lập tức từ chối tiến trình thứ hai với lỗi `EADDRINUSE` vì cổng `3000` đã có chủ. Thay vì khởi động lại máy, kỹ sư gõ `netstat -ano | findstr :3000` để thấy ngay cột cuối cùng là mã PID (ví dụ `14820`) đang giữ trạng thái `LISTENING`, rồi chạy `taskkill /PID 14820 /F` là giải phóng cổng ngay tức khắc.',
      takeaway: 'Thành thạo `netstat -ano` giúp bạn làm chủ toàn bộ các cổng đang mở trên máy Windows.',
    },
    {
      app: 'WhatsApp & Discord (Hàng triệu kết nối đồng thời)',
      tag: '4-Tuple & Scale',
      title: 'Cách WhatsApp giữ hơn 2 triệu kết nối TCP đồng thời chỉ trên 1 máy chủ',
      story:
        'Kỹ sư của WhatsApp từng gây chấn động giới công nghệ khi chứng minh chỉ 1 máy chủ vật lý có thể giữ hơn **2.000.000 kết nối TCP song song** trên cùng 1 cổng dịch vụ. Bí quyết nằm ở việc hiểu rõ định danh 4-tuple (không bị giới hạn bởi 65.535 cổng), tối ưu bộ nhớ Socket Buffer của nhân hệ điều hành và nâng trần File Descriptor lên hàng triệu.',
      takeaway: 'Cổng duy nhất không phải là nút thắt cổ chai — giới hạn thật là RAM, File Descriptor và cách thiết kế tiến trình.',
    },
    {
      app: 'Sự cố rò rỉ dữ liệu Redis / MongoDB trên VPS Cloud',
      tag: 'Bảo mật cổng',
      title: 'Hàng nghìn máy chủ mất sạch dữ liệu chỉ sau 15 phút vì bind `0.0.0.0:6379`',
      story:
        'Mỗi ngày, các hệ thống quét tự động như Shodan và mạng botnet liên tục dò cổng `6379` (Redis), `27017` (MongoDB) và `5432` (PostgreSQL) trên toàn bộ không gian IPv4. Rất nhiều dự án startup thuê VPS xong cài Redis mặc định mà quên khóa Firewall hoặc không bind về `127.0.0.1` — chỉ sau 15 phút bot đã kết nối thẳng vào cổng `6379`, xóa toàn bộ dữ liệu và để lại ghi chú đòi tiền chuộc Bitcoin.',
      takeaway: 'Quy tắc sống còn: Database và dịch vụ nội bộ CHỈ bind `127.0.0.1` hoặc Private VPC, không bao giờ phơi ra Internet công cộng.',
    },
  ],
  lab: {
    summary: 'Quan sát các Socket đang mở thật trên máy Windows bằng `netstat`, sau đó tự tay trải nghiệm cả 3 trạng thái kinh điển (`ECONNREFUSED`, giao tiếp thành công, và `EADDRINUSE`) với TCP Server Node.js ở cổng `4000`.',
    tools: ['PowerShell', 'netstat', 'Node.js'],
    folderPath: 'labs/m1-03-tcp-server',
    steps: [
      {
        title: 'Bước 1: Soi các kết nối TCP đang sống (`ESTABLISHED`) trên máy bạn',
        instruction: 'Chạy `netstat -ano` lọc các kết nối TCP đang hoạt động. Để ý cột **Local Address** (máy bạn luôn mang cổng tạm lớn > 49152) và cột **Foreign Address** (máy chủ web luôn là `:443`).',
        command: 'netstat -ano -p TCP | Select-String "ESTABLISHED" | Select-Object -First 15',
        expectedOutput: '  TCP    192.168.1.10:54321     142.250.199.78:443     ESTABLISHED     12480\n  TCP    192.168.1.10:54328     143.92.73.10:443       ESTABLISHED     12480',
        tip: 'Con số cuối cùng (`12480`) chính là PID — mở Task Manager tab Details bạn sẽ thấy đúng trình duyệt Chrome!',
      },
      {
        title: 'Bước 2: Chạy Client TRƯỚC khi bật Server để tận mắt thấy lỗi `ECONNREFUSED`',
        instruction: 'Thử chạy `client.mjs` khi chưa có ai lắng nghe ở cổng `4000` (bấm **Chạy thử ngay** trong Terminal mô phỏng hoặc chạy trên PowerShell). Quan sát phản hồi từ chối tức thì từ hệ điều hành!',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-03-tcp-server\\solution\\client.mjs',
        expectedOutput: 'Error: connect ECONNREFUSED 127.0.0.1:4000',
        tip: 'Vì cổng `4000` chưa có tiến trình nào gọi `listen()`, hệ điều hành lập tức trả `ECONNREFUSED` trong < 1 ms.',
      },
      {
        title: 'Bước 3: Khởi động TCP Echo Server lắng nghe trên `127.0.0.1:4000`',
        instruction: 'Mở cửa sổ PowerShell thứ 1 và khởi chạy `server.mjs` để đăng ký cổng `4000` ở trạng thái `LISTENING`.',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-03-tcp-server\\solution\\server.mjs',
        expectedOutput: 'TCP Server đang lắng nghe tại 127.0.0.1:4000...',
      },
      {
        title: 'Bước 4: Chạy lại TCP Client để kết nối thành công qua Socket cổng `4000`',
        instruction: 'Mở cửa sổ PowerShell thứ 2 (giữ nguyên cửa sổ 1 đang chạy server) và chạy lại `client.mjs`. Hai tiến trình giờ đã nói chuyện trực tiếp qua `Socket`!',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-03-tcp-server\\solution\\client.mjs',
        expectedOutput: 'Đã kết nối! Server trả lời: [ECHO] Xin chao TCP Server!',
      },
      {
        title: 'Bước 5: Cố tình bật thêm `server.mjs` lần thứ 2 để gặp lỗi `EADDRINUSE`',
        instruction: 'Trong khi Server ở Bước 3 vẫn đang chạy, thử chạy thêm lệnh `server.mjs` một lần nữa để tự tay tái hiện lỗi kẹt cổng kinh điển `EADDRINUSE`!',
        command: 'node C:\\Projects\\web-communication-course\\labs\\m1-03-tcp-server\\solution\\server.mjs',
        expectedOutput: 'Error: listen EADDRINUSE: address already in use 127.0.0.1:4000',
        tip: 'Khi xong bài lab, bấm `Ctrl + C` ở cửa sổ Server để đóng sạch cổng `4000`.',
      },
    ],
    reflectionQuestions: [
      'Trong `netstat`, tại sao máy tính của bạn có thể mở đồng thời 5 kết nối tới cùng một địa chỉ `142.250.199.78:443` mà không bị xung đột?',
      'So sánh sự khác nhau giữa lỗi `ECONNREFUSED` (Bước 2) và `EADDRINUSE` (Bước 5) — lỗi nào xảy ra ở phía Client, lỗi nào ở phía Server?',
      'Nếu bạn đổi server cổng `4000` từ TCP sang UDP, liệu nó có chạy song song được với TCP Server đang giữ cổng `4000` không? Tại sao?',
    ],
  },
  quiz: [
    {
      id: 'm1-03-q1',
      kind: 'single',
      prompt: 'Số hiệu cổng (Port) trong TCP và UDP nằm trong khoảng giá trị nào?',
      options: [
        '0 đến 1023 (dải chuẩn)',
        '0 đến 32767 (15 bit)',
        '0 đến 65535',
        '0 đến 4.294.967.295 (32 bit)',
      ],
      correctIndex: 2,
      explanation: 'Trường Port trong Header TCP/UDP rộng đúng 16 bit không dấu, tạo ra 2¹⁶ = 65.536 giá trị từ `0` đến `65535`.',
    },
    {
      id: 'm1-03-q2',
      kind: 'single',
      prompt: 'Bộ cổng mặc định tương ứng với HTTP, HTTPS, SSH và PostgreSQL lần lượt là:',
      options: ['80, 443, 22, 5432', '8080, 443, 53, 3306', '21, 22, 80, 6379', '53, 80, 443, 3000'],
      correctIndex: 0,
      explanation: 'Các cổng chuẩn cần nhớ: HTTP = `80`, HTTPS = `443`, SSH = `22`, DNS = `53`, MySQL = `3306`, PostgreSQL = `5432`, Redis = `6379`.',
    },
    {
      id: 'm1-03-q3',
      kind: 'single',
      prompt: 'Một kết nối TCP duy nhất được nhân hệ điều hành định danh bằng yếu tố nào?',
      options: [
        'Cặp địa chỉ `(Server IP, Server Port)` đang ở trạng thái LISTENING',
        'Số hiệu `Server Port` kết hợp với mã tiến trình (`PID`) của ứng dụng',
        'Bộ 4: `(Client IP, Client Port, Server IP, Server Port)`',
        'Địa chỉ `Client IP` kết hợp với địa chỉ `MAC` của card mạng gửi tới',
      ],
      correctIndex: 2,
      explanation: 'Nhờ định danh bằng bộ 4 (4-tuple), một server chỉ cần lắng nghe duy nhất cổng `443` vẫn có thể phục vụ hàng trăm nghìn kết nối đồng thời miễn mỗi khách có IP hoặc cổng tạm khác nhau.',
    },
    {
      id: 'm1-03-q4',
      kind: 'incident',
      context: 'Bạn chạy `node server.mjs` (cổng `4000`) và gặp lỗi `Error: listen EADDRINUSE: address already in use 127.0.0.1:4000`.',
      prompt: 'Nguyên nhân chính xác nhất và lệnh Windows dùng để tìm tiến trình đang giữ cổng là gì?',
      options: [
        'Có tiến trình khác đang giữ cổng `4000`; chạy `netstat -ano | findstr :4000`',
        'Windows Firewall đang khóa cổng `4000`; chạy `ipconfig /all` để kiểm tra luật chặn',
        'Bộ đệm DNS cục bộ bị kẹt với `127.0.0.1`; chạy `ipconfig /flushdns` để giải phóng cổng',
        'Cổng `4000` cần quyền quản trị viên; chạy `tracert 127.0.0.1` để kiểm tra định tuyến',
      ],
      correctIndex: 0,
      explanation: '`EADDRINUSE` báo cổng đã có chủ. Dùng `netstat -ano | findstr :4000` lấy cột PID ở cuối dòng để tắt đúng tiến trình cũ.',
    },
    {
      id: 'm1-03-q5',
      kind: 'incident',
      context: 'Dịch vụ Đặt hàng (Backend A) gọi sang dịch vụ Kho hàng (Backend B) 1.500 lần/giây và đóng kết nối TCP ngay sau mỗi lần gọi. Sau 20 giây, Backend A bắt đầu báo hàng loạt lỗi `EADDRNOTAVAIL` không mở được kết nối mới dù CPU cả hai máy chỉ 20%.',
      prompt: 'Chuyện gì đang xảy ra bên trong hệ điều hành máy A?',
      options: [
        'Cổng lắng nghe trên máy B chạm trần 65.535 kết nối nên từ chối toàn bộ yêu cầu mới',
        'Số lượng socket mở vượt giới hạn File Descriptor (`EMFILE`) khiến OS khóa cổng tạm',
        'Bộ nhớ đệm mạng (Socket Buffer) của máy B bị đầy nên gửi gói `RST` từ chối máy A',
        'Các kết nối đóng tích tụ ở `TIME_WAIT` làm cạn Ephemeral Port của máy A',
      ],
      correctIndex: 3,
      explanation: 'Khi 1 Client (máy A) mở và đóng kết nối quá nhanh tới cùng 1 đích `(IP B, Port B)`, hàng chục nghìn cổng tạm bị giữ trong `TIME_WAIT` (30–120s) dẫn tới cạn cổng tạm (`EADDRNOTAVAIL`). Giải pháp là dùng HTTP Keep-Alive / Connection Pool.',
    },
    {
      id: 'm1-03-q6',
      kind: 'single',
      prompt: 'Khi Client gọi `connect()` tới `127.0.0.1:4000` mà chưa có Server nào bật lắng nghe cổng này, Client sẽ nhận lỗi nào ngay lập tức?',
      options: ['EADDRINUSE', 'ECONNREFUSED', 'EADDRNOTAVAIL', 'ETIMEDOUT'],
      correctIndex: 1,
      explanation: 'Hệ điều hành đích thấy cổng 4000 không có tiến trình nào ở trạng thái `LISTENING` nên gửi trả ngay tín hiệu từ chối (`RST`), sinh lỗi `ECONNREFUSED`.',
    },
  ],
  interview: [
    {
      question: 'Một server chỉ mở duy nhất cổng 443 có thể phục vụ quá 65.535 người dùng đồng thời không? Giải thích tận gốc.',
      answer:
        'Hoàn toàn CÓ THỂ! Con số `65.535` là số hiệu cổng 16 bit, không phải số kết nối tối đa của Server. Một kết nối TCP được định danh bằng 4-tuple `(Client IP, Client Port, Server IP, Server Port)`. Vì hàng trăm nghìn người dùng có `Client IP` và `Client Port` khác nhau, cổng `443` duy nhất trên Server có thể giữ hàng trăm nghìn đến hàng triệu kết nối đồng thời — giới hạn thực tế chỉ nằm ở File Descriptors (`ulimit -n`), RAM cho socket buffer và CPU/băng thông.',
    },
    {
      question: 'Phân biệt sự khác nhau khi gỡ lỗi giữa `ECONNREFUSED` và `ETIMEDOUT` trên một kết nối TCP.',
      answer:
        '`ECONNREFUSED` xảy ra **ngay lập tức** (vài ms): gói `SYN` đã tới được máy chủ đích, nhưng hệ điều hành đích thấy không có tiến trình nào đang `listen()` tại cổng đó (do server chưa bật, bị crash, hoặc chỉ bind `127.0.0.1` thay vì `0.0.0.0`) nên chủ động trả gói `RST` từ chối. Ngược lại, `ETIMEDOUT` xảy ra sau **nhiều giây chờ đợi**: máy gửi gửi `SYN` nhiều lần nhưng không hề nhận được hồi âm — thường do **Firewall/Security Group đang âm thầm DROP gói tin**, sai IP, hoặc đứt đường định tuyến.',
    },
    {
      question: 'Trạng thái `TIME_WAIT` trong `netstat` là gì? Tại sao TCP cần nó và làm sao tránh bị cạn cổng tạm do `TIME_WAIT`?',
      answer:
        '`TIME_WAIT` là trạng thái chờ (thường 30–120 giây, tương đương `2 × MSL`) của bên chủ động đóng kết nối TCP sau khi gửi gói `ACK` cuối cùng. Nó giúp đảm bảo gói `ACK` cuối tới nơi nếu bên kia gửi lại `FIN`, đồng thời ngăn các gói tin đi lạc từ kết nối cũ làm nhiễu một kết nối mới mở lại trên cùng 4-tuple. Để tránh cạn Ephemeral Port khi gọi API tần suất cao, luôn bật **HTTP Keep-Alive / Connection Pooling** để tái sử dụng kết nối đang mở.',
    },
  ],
  deliverable: {
    title: 'Kiểm toán bảo mật cổng mạng cho 1 VPS chạy Website + PostgreSQL + Redis',
    brief: `Một công ty nhỏ thuê 1 máy chủ Linux có IP Public 203.0.113.10, chạy 5 dịch vụ: Nginx (HTTP/HTTPS), App Node.js (cổng 3000), PostgreSQL (5432), Redis (6379), và SSH (22).
Hãy lập bảng cấu hình chuẩn production gồm 4 cột: Dịch vụ | Địa chỉ Bind (0.0.0.0 hay 127.0.0.1) | Mở trên Firewall công cộng? | Lý do kỹ thuật & rủi ro nếu làm sai.`,
    rubric: [
      '30% Chỉ mở công cộng đúng cổng cần thiết (80/443 cho Nginx; khóa chặt SSH 22 theo IP văn phòng/VPN)',
      '25% Bind Node 3000, PostgreSQL 5432 và Redis 6379 chặt vào 127.0.0.1 (không mở ra Internet)',
      '25% Nêu rõ rủi ro thực tế nếu cấu hình sai (bypass Nginx/HTTPS, bot brute-force DB, ransomware Redis)',
      '20% Trình bày mạch lạc, bổ sung ít nhất 2 biện pháp tăng cường (SSH Key, tắt password login, nâng ulimit)',
    ],
    sampleSolution: `| Dịch vụ | Địa chỉ Bind | Mở Firewall công cộng? | Lý do kỹ thuật & Rủi ro nếu làm sai |
|---|---|---|---|
| Nginx (80 / 443) | 0.0.0.0 | CÓ (80 chỉ redirect sang 443) | Cửa ngõ duy nhất đón người dùng Internet; xử lý mã hóa TLS, nén dữ liệu và Rate-Limit. |
| App Node.js (3000) | 127.0.0.1 | KHÔNG | Chỉ nhận lưu lượng chuyển tiếp nội bộ từ Nginx; mở ra ngoài sẽ bị bypass HTTPS và Rate-Limit. |
| PostgreSQL (5432) | 127.0.0.1 | KHÔNG | Chứa toàn bộ dữ liệu khách hàng; mở ra ngoài sẽ bị bot dò mật khẩu 24/7 và lộ lỗ hổng DB. |
| Redis (6379) | 127.0.0.1 | KHÔNG | Redis ưu tiên tốc độ, mặc định rất dễ bị chiếm quyền xóa sạch dữ liệu hoặc ghi mã độc nếu phơi cổng. |
| SSH (22) | 0.0.0.0 | CHỈ MỞ IP VĂN PHÒNG (/32) / VPN | Tuyệt đối không mở 0.0.0.0/0. Tắt đăng nhập bằng mật khẩu, chỉ cho phép SSH Key. |

Biện pháp vận hành bổ sung: nâng giới hạn File Descriptor (ulimit -n 65535) cho Nginx và Node.js để tránh lỗi EMFILE vào giờ cao điểm.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Nếu 10.000 người dùng cùng lúc gửi request tới cổng 443, dữ liệu của họ có bị trộn lẫn vào nhau trong cùng 1 Socket không?',
      expectedPoints: 'Không! Cổng 443 chỉ dùng cho 1 Listening Socket gọi `accept()`. Mỗi khi 1 khách hàng mới kết nối tới, hệ điều hành tách ra một Connected Socket hoàn toàn riêng biệt (File Descriptor riêng) gắn với 4-tuple riêng của khách đó, nên 10.000 luồng dữ liệu độc lập tuyệt đối.',
    },
    {
      role: 'Security Lead',
      question: 'Một lập trình viên đổi cổng SSH từ 22 sang 2222 rồi bảo "thế là an toàn tuyệt đối khỏi hacker". Nhận xét của bạn?',
      expectedPoints: 'Đổi cổng chỉ giảm lượng log rác từ bot quét tự động ("security through obscurity"), KHÔNG phải bảo mật thực sự vì công cụ như Nmap quét toàn bộ 65.535 cổng rất nhanh. Bảo mật thật phải dùng SSH Key, tắt password login, bật fail2ban và giới hạn IP nguồn (/32) hoặc đi qua VPN.',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Server đột ngột báo `EMFILE: too many open files` vào giờ Flash Sale dù ổ cứng trống 500 GB và RAM trống 70%. Bạn giải thích thế nào cho sếp và xử lý ra sao?',
      expectedPoints: 'Trong Linux/Unix, "mọi thứ đều là file" — kể cả Socket mạng! Lỗi này không liên quan đến ổ cứng mà là số lượng Socket mở đồng thời vượt quá trần File Descriptor mặc định (thường 1.024). Cách xử lý: kiểm tra bằng `lsof` xem app có rò rỉ (quên đóng) socket không, đặt idle timeout, và nâng `ulimit -n` / `LimitNOFILE` lên 65.535+.',
    },
  ],
};
