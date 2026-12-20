import type { Lesson } from '../../types';

export const m0_04_git_docker: Lesson = {
  slug: 'm0-04-git-docker',
  module: 0,
  order: 4,
  code: '0.4',
  title: 'Git & Docker cơ bản',
  subtitle: 'Hiểu Image vs Container để sau này bật Redis, Nginx, MinIO chỉ bằng 1 dòng lệnh.',
  minutes: 10,
  level: 'beginner',
  outcomes: [
    'Hiểu vai trò của Git (lưu lịch sử code) và Docker (đóng gói môi trường chạy)',
    'Phân biệt Docker Image và Docker Container',
    'Hiểu ý nghĩa ánh xạ cổng `-p 6379:6379` khi chạy container',
    'Biết khi nào khóa học sẽ bắt đầu cần tới Docker (từ Module 5 trở đi)',
  ],
  nodes: [
    { id: 'host', kind: 'terminal', label: 'Máy Windows', sublabel: 'localhost:6379', x: 200, y: 230 },
    { id: 'img', kind: 'db', label: 'Docker Image', sublabel: 'redis:alpine (khuôn)', x: 520, y: 120 },
    { id: 'ctr', kind: 'docker', label: 'Container Redis', sublabel: 'Đang chạy cô lập', x: 800, y: 230 },
  ],
  edges: [
    { from: 'img', to: 'ctr', label: 'docker run', dashed: true },
    { from: 'host', to: 'ctr', label: 'Port 6379 → 6379' },
  ],
  steps: [
    {
      title: 'Vấn đề: "Trên máy tôi chạy bình thường mà!"',
      shortTitle: 'Vấn đề',
      phase: 'problem',
      body: 'Ở các module nâng cao, ta cần chạy Redis, Nginx, hay máy chủ email giả (Mailpit). Cài tay từng phần mềm lên Windows vừa phức tạp, dễ xung đột phiên bản, vừa khó gỡ sạch.',
      visibleNodes: ['host'],
      highlight: ['host'],
      packets: [],
      metrics: { 'Cài thủ công': 'Khó & hay lỗi', 'Dọn dẹp': 'Rất phiền' },
    },
    {
      title: 'Docker Image: "khuôn mẫu" đã đóng gói sẵn',
      shortTitle: 'Image',
      phase: 'setup',
      body: 'Một **Docker Image** giống như bản thiết kế (hoặc đĩa cài) chứa sẵn phần mềm và mọi thư viện nó cần. Image nằm yên trên đĩa và không thay đổi.',
      visibleNodes: ['host', 'img'],
      highlight: ['img'],
      packets: [],
      metrics: { 'Image': 'Chỉ đọc (khuôn)', 'Ví dụ': 'redis:alpine' },
    },
    {
      title: 'Docker Container: phần mềm đang chạy thật từ khuôn',
      shortTitle: 'Container',
      phase: 'solution',
      body: 'Khi chạy `docker run`, Docker tạo ra một `Container` sống từ Image. Bạn có thể tạo 2–3 container từ cùng 1 image, dùng xong xóa gọn trong 1 giây không để lại rác trên Windows.',
      visibleNodes: ['host', 'img', 'ctr'],
      highlight: ['ctr'],
      packets: [{ from: 'img', to: 'ctr', type: 'event', label: 'Khởi tạo container' }],
      metrics: { 'Container': 'Tiến trình cô lập', 'Khởi động': '< 1 giây' },
    },
    {
      title: 'Ánh xạ cổng -p: nối máy thật vào trong Container',
      shortTitle: 'Port mapping',
      phase: 'solution',
      body: 'Container chạy trong mạng cô lập riêng. Cờ `-p 6379:6379` mở một "đường ống" nối `Port` 6379 của máy Windows vào `Port` 6379 bên trong container.',
      visibleNodes: ['host', 'ctr'],
      highlight: ['host', 'ctr'],
      packets: [
        { from: 'host', to: 'ctr', type: 'request', label: 'localhost:6379' },
        { from: 'ctr', to: 'host', type: 'response', label: 'PONG!' },
      ],
      metrics: { 'Cổng máy bạn': '6379', 'Cổng container': '6379' },
      callouts: [
        {
          kind: 'good',
          text: 'Cú pháp luôn là `-p <cổng-máy-bạn>:<cổng-trong-container>`. Ví dụ `-p 8080:80` nghĩa là truy cập `localhost:8080` sẽ đi vào cổng 80 của Nginx.',
        },
      ],
    },
    {
      title: 'Sẵn sàng bước vào Module 1: Nền tảng mạng!',
      shortTitle: 'Tóm tắt',
      phase: 'recap',
      body: 'Bạn chưa cần cài Docker ngay hôm nay cho Module 1–4. Khi tới Module 5 (Redis/Nginx), chỉ cần cài Docker Desktop và chạy đúng 1 lệnh `docker run` là xong!',
      visibleNodes: ['host', 'img', 'ctr'],
      packets: [{ from: 'host', to: 'ctr', type: 'response', label: 'Sẵn sàng!' }],
      metrics: { 'Module 0': 'Hoàn tất chuẩn bị' },
    },
  ],
  theory: {
    intro:
      'Nghe tên "Git" và "Docker" có vẻ rất kỹ thuật, nhưng ý tưởng gốc của chúng cực kỳ đời thường: một cái giúp bạn **không sợ sửa hỏng** và một cái giúp bạn **mang cả phần mềm chạy ở đâu cũng y hệt nhau**.',
    beginnerAnalogy: {
      headline: 'Git là nút "Lưu Game", còn Docker là "Xe bán trà sữa nhượng quyền"',
      story:
        '1) **Git:** Khi chơi game, trước khi đánh trùm bạn luôn bấm **Save game**. Nếu lỡ thua, bạn tải lại đúng điểm đã lưu. `Git` làm y hệt vậy cho các file code và bài tập của bạn — sửa hỏng lúc nào cũng quay lại được.\n2) **Docker:** Muốn mở 1 quán trà sữa giống hệt nhau ở 100 thành phố, thay vì bắt từng người tự đi mua nồi, tự đo đường sữa (rất dễ pha sai vị), hãng đóng sẵn toàn bộ quầy pha chế + máy móc + công thức vào một **ki-ốt container chuẩn**. Đưa container đó tới máy Windows, Mac hay máy chủ Linux mở lên là chạy y chang nhau!',
      mapping: [
        {
          realLife: 'Bản thiết kế & công thức gốc của ki-ốt nhượng quyền',
          techConcept: 'Docker Image',
          meaning: 'Khuôn mẫu đóng gói sẵn phần mềm và mọi thư viện cần thiết, nằm yên trên ổ đĩa.',
        },
        {
          realLife: 'Chiếc ki-ốt thực tế đang mở cửa bán hàng',
          techConcept: 'Docker `Container`',
          meaning: 'Phần mềm đang chạy thật từ Image, hoạt động cô lập sạch sẽ; dùng xong xóa gọn không để lại rác.',
        },
        {
          realLife: 'Cửa sổ số 8080 mặt tiền nối thẳng vào quầy số 80 bên trong',
          techConcept: '`-p 8080:80` (Port mapping)',
          meaning: 'Mở cầu nối từ cổng trên máy Windows của bạn đi vào đúng cổng dịch vụ bên trong Container.',
        },
        {
          realLife: 'Kho lạnh bên ngoài để đồ không mất khi đổi xe ki-ốt mới',
          techConcept: 'Docker Volume (`-v`)',
          meaning: 'Nơi lưu dữ liệu bền vững cho Database để khi xóa/nâng cấp Container không bị mất dữ liệu.',
        },
      ],
    },
    sections: [
      {
        heading: 'Image và Container khác nhau thế nào?',
        paragraphs: [
          'Hãy liên tưởng tới nấu ăn: **Image** là công thức + nguyên liệu đã chuẩn bị sẵn; **Container** là món ăn đang nấu trên bếp. Một Image có thể tạo ra nhiều Container độc lập.',
        ],
        table: {
          headers: ['Lệnh Docker hay dùng', 'Ý nghĩa'],
          rows: [
            ['`docker run -p 6379:6379 redis`', 'Tải image `redis` (nếu chưa có) và chạy container, nối cổng 6379'],
            ['`docker ps`', 'Xem danh sách các container đang chạy'],
            ['`docker stop <id>`', 'Dừng container'],
            ['`docker compose up`', 'Khởi động cùng lúc nhiều container (ví dụ app + Redis + Nginx)'],
          ],
        },
      },
      {
        heading: '3 lệnh Git cơ bản để quản lý bài làm của bạn',
        paragraphs: ['Bạn có thể dùng Git để lưu lại bài làm lab của chính mình sau mỗi module:'],
        code: {
          language: 'powershell',
          caption: 'Lưu tiến độ bài làm bằng Git',
          content: 'git status\ngit add .\ngit commit -m "Hoan thanh lab module 1"',
        },
      },
    ],
    edgeCases: [
      {
        title: 'Mất sạch dữ liệu Database khi xóa Container',
        scenario: 'Chạy PostgreSQL trong Docker mà quên gắn Volume (`-v`). Sau đó chạy `docker rm` để nâng cấp phiên bản.',
        impact: 'Toàn bộ dữ liệu trong container bị xóa sạch vĩnh viễn vì hệ thống file của container là tạm thời (ephemeral).',
        mitigation: 'Mọi database/stateful service chạy trong Docker bắt buộc gắn **Docker Volume** để lưu dữ liệu tách khỏi vòng đời container.',
      },
      {
        title: '`localhost` bên trong Container KHÔNG PHẢI máy Windows của bạn!',
        scenario: 'App chạy trong Container A gọi `http://localhost:6379` để nối tới Redis ở Container B → báo `ECONNREFUSED`.',
        impact: 'Mỗi Container có network namespace và địa chỉ `127.0.0.1` riêng biệt.',
        mitigation: 'Đặt 2 container chung 1 Docker Network (hoặc Docker Compose) và gọi nhau bằng **tên service** (ví dụ `redis:6379`).',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Kết nối giữa các Container',
        junior: 'Gắn cứng IP nội bộ `172.17.0.3` của container vào code — hôm sau restart container đổi IP là app chết.',
        senior: 'Dùng tên service trong `docker-compose.yml` để tận dụng **Internal DNS** tự động của Docker.',
      },
      {
        topic: 'Quản lý phiên bản Image',
        junior: 'Dùng `redis:latest` ở mọi nơi cho tiện.',
        senior: 'Luôn ghim phiên bản cụ thể (ví dụ `redis:7.4-alpine`) để đảm bảo bản chạy trên máy dev và production giống hệt 100%.',
      },
    ],
    myths: [
      {
        myth: 'Docker là một máy ảo (VM) nặng như VirtualBox/VMware.',
        truth:
          'Container chia sẻ nhân (kernel) của hệ điều hành chứ không khởi động cả một Windows/Linux mới, nên nhẹ hơn máy ảo rất nhiều và khởi động chỉ mất chưa tới 1 giây.',
      },
    ],
    references: [
      { label: 'Docker Get Started', url: 'https://docs.docker.com/get-started/' },
      { label: 'Pro Git Book (miễn phí)', url: 'https://git-scm.com/book/en/v2' },
    ],
  },
  realWorld: [
    {
      app: 'Mọi công ty công nghệ',
      tag: 'Môi trường nhất quán',
      title: 'Nhân viên mới ngày đầu đi làm chạy được cả hệ thống trong 5 phút',
      story:
        'Trước kia, lập trình viên mới mất cả 2 ngày cài đúng phiên bản database, Redis, queue cho khớp với server thật. Ngày nay chỉ cần `git clone` dự án về rồi gõ `docker compose up` là cả hệ thống chạy giống hệt nhau trên Windows, Mac hay Linux.',
      takeaway: 'Docker giúp bạn học hạ tầng thực tế ngay tại nhà mà không cần thuê nhiều server đắt tiền.',
    },
    {
      app: 'Triển khai tự động CI/CD',
      tag: 'Không lỗi môi trường',
      title: 'Đóng gói cả app thành 1 Image rồi đẩy thẳng lên Cloud',
      story:
        'Thay vì SSH vào server cài từng gói thư viện rồi lo lắng "sao trên máy tôi chạy mà lên server lại lỗi", đội kỹ thuật build đúng 1 Docker Image duy nhất, chạy kiểm thử tự động trên chính Image đó rồi triển khai lên hàng chục server giống hệt nhau.',
      takeaway: 'Image bất biến (immutable) loại bỏ hoàn toàn sai lệch cấu hình giữa máy dev và server thật.',
    },
  ],
  lab: {
    summary: 'Kiểm tra Git trên máy và (tùy chọn) thử chạy container Redis nếu bạn đã cài Docker Desktop.',
    tools: ['PowerShell', 'Git', 'Docker (tùy chọn ở GĐ 1)'],
    steps: [
      {
        title: 'Kiểm tra Git',
        instruction: 'Gõ lệnh kiểm tra phiên bản Git trên PowerShell.',
        command: 'git --version',
        expectedOutput: 'git version 2.x.x.windows.x',
      },
      {
        title: '(Tùy chọn) Chạy thử Redis bằng Docker',
        instruction: 'Nếu máy bạn đã có Docker Desktop đang chạy, thử bật Redis chỉ bằng 1 lệnh.',
        command: 'docker run --rm -p 6379:6379 redis:alpine',
        expectedOutput: 'Ready to accept connections tcp (Nhấn Ctrl + C để tắt và tự xóa container).',
        tip: 'Chưa cài Docker lúc này cũng hoàn toàn ổn — Module 1 đến Module 4 chỉ cần Node.js!',
      },
    ],
    reflectionQuestions: [
      'Trong lệnh `docker run -p 8080:80 nginx`, số `8080` và số `80` đại diện cho cổng ở đâu?',
      'Cờ `--rm` trong lệnh `docker run --rm` có tác dụng gì?',
    ],
  },
  quiz: [
    {
      id: 'm0-04-q1',
      kind: 'single',
      prompt: 'Mối quan hệ giữa Docker Image và Docker Container giống cặp nào nhất?',
      options: [
        'Bản thiết kế (khuôn) và ngôi nhà (sản phẩm đang chạy)',
        'Bàn phím và chuột',
        'Tên miền và trình duyệt',
        'Wi-Fi và dây mạng',
      ],
      correctIndex: 0,
      explanation: 'Image là bản mẫu chỉ đọc; Container là thực thể đang chạy được tạo ra từ Image đó.',
    },
    {
      id: 'm0-04-q2',
      kind: 'single',
      prompt: 'Trong lệnh `docker run -p 8080:80 nginx`, bạn cần gõ địa chỉ nào trên trình duyệt máy Windows để truy cập Nginx?',
      options: ['http://localhost:80', 'http://localhost:8080', 'http://localhost:6379', 'http://nginx:8080'],
      correctIndex: 1,
      explanation: 'Số đứng trước dấu `:` (8080) là cổng mở trên máy host (Windows), nối vào cổng 80 bên trong container.',
    },
    {
      id: 'm0-04-q3',
      kind: 'single',
      prompt: 'Lệnh nào liệt kê các Docker Container hiện đang chạy?',
      options: ['docker ls-all', 'docker ps', 'docker view', 'docker open'],
      correctIndex: 1,
      explanation: '`docker ps` (viết tắt của process status) hiển thị các container đang hoạt động.',
    },
    {
      id: 'm0-04-q4',
      kind: 'incident',
      context: 'Bạn chạy `docker run -p 6379:6379 redis` nhưng báo lỗi: "Bind for 0.0.0.0:6379 failed: port is already allocated".',
      prompt: 'Lỗi này nghĩa là gì và sửa nhanh thế nào?',
      options: [
        'Image redis bị hỏng, phải cài lại Docker',
        'Cổng 6379 trên máy bạn đang có tiến trình khác dùng — có thể đổi sang `-p 6380:6379` hoặc tắt tiến trình cũ',
        'Mạng Internet bị mất',
        'RAM không đủ 64 GB',
      ],
      correctIndex: 1,
      explanation: 'Mỗi cổng trên máy host chỉ có thể gán cho một chương trình tại một thời điểm. Đổi cổng phía host (6380) là cách xử lý nhanh nhất.',
    },
    {
      id: 'm0-04-q5',
      kind: 'single',
      prompt: 'Công cụ nào giúp khởi động cùng lúc nhiều container (ví dụ app + Redis + Nginx) từ 1 file cấu hình YAML?',
      options: ['Docker Compose', 'Notepad++', 'Windows Paint', 'nslookup'],
      correctIndex: 0,
      explanation: '`docker compose up` đọc file `docker-compose.yml` và chạy toàn bộ nhóm container kết nối với nhau.',
    },
  ],
  interview: [
    {
      question: 'Tại sao Container lại nhẹ và khởi động nhanh hơn máy ảo (VM)?',
      answer:
        'Máy ảo phải ảo hóa cả phần cứng và khởi động một hệ điều hành khách (Guest OS) riêng. Container chạy trực tiếp trên nhân (kernel) của máy chủ và chỉ cô lập tiến trình, hệ thống file và mạng bằng namespace/cgroups.',
    },
  ],
  deliverable: {
    title: 'Giải thích kiến trúc mạng cho `docker run -p 8080:80 nginx`',
    brief: 'Một người mới hỏi bạn: "Tại sao trong lệnh `docker run -p 8080:80 nginx` lại có 2 số cổng, và nếu tôi chạy thêm 1 container Nginx thứ hai thì lệnh phải sửa thế nào để không lỗi?" Hãy viết câu trả lời súc tích trong 4–5 dòng.',
    rubric: [
      '40% Phân biệt đúng cổng Host (8080) và cổng bên trong Container (80)',
      '40% Giải thích được container thứ hai vẫn giữ cổng nội bộ `:80` bình thường, chỉ cần đổi cổng Host (ví dụ `-p 8081:80`)',
      '20% Giải thích gọn gàng, không dùng thuật ngữ rườm rà',
    ],
    sampleSolution: `- \`8080\` là cổng mở trên máy Windows của bạn; \`80\` là cổng Nginx đang lắng nghe bên trong không gian mạng cô lập của Container.\n- Mỗi Container có mạng riêng nên Container thứ hai vẫn nghe cổng \`80\` bên trong bình thường — bạn chỉ cần đổi cổng bên ngoài máy host thành \`-p 8081:80\` để không đụng cổng \`8080\`.`,
  },
  viva: [
    {
      role: 'SRE / Vận hành',
      question: 'Tại sao trên production không nên chạy Docker image với thẻ `:latest` (ví dụ `redis:latest`)?',
      expectedPoints: 'Thẻ `:latest` thay đổi theo thời gian — hôm nay chạy bản 7.2, tháng sau triển khai lại tự kéo bản 8.0 có breaking change gây sập hệ thống không rõ nguyên nhân. Luôn ghim rõ phiên bản (ví dụ `redis:7.4-alpine`).',
    },
    {
      role: 'Security Lead',
      question: 'Một lập trình viên đưa file `.env` chứa mật khẩu Database vào thẳng bên trong Docker Image khi build. Rủi ro là gì?',
      expectedPoints: 'Bất kỳ ai kéo được Image đó từ registry đều giải nén đọc được mật khẩu; hơn nữa muốn đổi mật khẩu phải build lại toàn bộ Image. Luôn truyền biến bí mật lúc chạy (`docker run -e` / Secret Manager), tuyệt đối không đóng cứng vào Image.',
    },
  ],
};
