import type { Lesson } from '../../types';

export const m0_04_git_docker: Lesson = {
  slug: 'm0-04-git-docker',
  module: 0,
  order: 4,
  code: '0.4',
  title: 'Git & Docker cơ bản',
  subtitle: 'Hiểu sâu từ gốc: 3 vùng lưu trữ của Git, Image vs Container, ánh xạ cổng `-p`, Volume `-v` và mạng nội bộ Docker.',
  minutes: 20,
  level: 'beginner',
  practicalGoal: {
    goal: 'Giúp bạn biết cách sao lưu lịch sử code an toàn bằng Git/GitHub và dựng nhanh các dịch vụ hạ tầng thật (Redis, Nginx, Database) chỉ bằng 1 dòng lệnh Docker mà không làm bẩn máy Windows.',
    applications: [
      {
        situation: 'Quản lý bài tập, dự án cá nhân và đẩy code lên GitHub/Vercel an toàn',
        howYouUseIt: 'Dùng quy trình `git status` → `git add` → `git commit` → `git push` kết hợp `.gitignore` để không bao giờ mất code hay đẩy nhầm `node_modules/` và mật khẩu `.env`.',
      },
      {
        situation: 'Bật nhanh Redis, PostgreSQL, Nginx trong 5 giây để làm Lab & dự án thật',
        howYouUseIt: 'Chạy `docker run --rm -p <host>:<container>` hoặc `docker compose up` thay vì mất cả ngày cài tay từng phần mềm dễ xung đột trên Windows.',
      },
      {
        situation: 'Tránh 3 sự cố thực tế hay gặp nhất khi đưa ứng dụng vào Docker',
        howYouUseIt: 'Gắn **Volume (`-v`)** để không mất dữ liệu DB, dùng tên service thay cho `localhost` giữa 2 Container, và ghim phiên bản Image thay vì dùng `:latest`.',
      },
    ],
    usedBy: ['Frontend / Backend', 'Full-stack', 'DevOps / SRE', 'Sinh viên & Người tự học'],
  },
  outcomes: [
    'Hiểu rõ luồng 3 vùng của Git (`Working Tree` → `Staging` → `Commit` → `GitHub`) để quản lý code không sợ mất',
    'Phân biệt bản chất Docker Image (khuôn chỉ đọc), Docker Container (tiến trình sống) và Máy ảo (VM)',
    'Đọc hiểu từng tham số của lệnh `docker run --rm -p <host>:<container> -v ...` và chạy nhiều container không đụng cổng',
    'Biết vì sao Database cần Docker Volume (`-v`) và vì sao `localhost` trong Container khác với Windows của bạn',
  ],
  nodes: [
    { id: 'host', kind: 'terminal', label: 'Máy Windows', sublabel: 'localhost:6379', x: 170, y: 230 },
    { id: 'img', kind: 'db', label: 'Docker Image', sublabel: 'redis:7.4-alpine (khuôn)', x: 500, y: 110 },
    { id: 'ctr', kind: 'docker', label: 'Container Redis', sublabel: 'Chạy cô lập · cổng 6379', x: 825, y: 230 },
    { id: 'vol', kind: 'cache', label: 'Docker Volume', sublabel: 'Lưu dữ liệu bền vững', x: 500, y: 365 },
  ],
  edges: [
    { from: 'img', to: 'ctr', label: 'docker run (khởi tạo)', dashed: true },
    { from: 'host', to: 'ctr', label: 'Port -p 6379:6379' },
    { from: 'ctr', to: 'vol', label: 'Gắn ổ đĩa -v', dashed: true },
  ],
  steps: [
    {
      title: 'Bước 1: Nỗi đau số 1 — sửa hỏng code mà không nhớ đã sửa dòng nào!',
      shortTitle: 'Vấn đề Git',
      phase: 'problem',
      body: 'Trước khi có Git, người mới hay sao chép thư mục thành `bai-tap-v1`, `bai-tap-v2`, `bai-tap-cuoi-cung-THAT`. Hễ sửa hỏng là không biết dòng nào vừa đổi. **Git** sinh ra như nút **"Lưu Game" (Checkpoint)** cho toàn bộ thư mục dự án của bạn.',
      visibleNodes: ['host'],
      highlight: ['host'],
      packets: [],
      metrics: { 'Không có Git': 'Copy tay v1, v2, v3', 'Có Git': 'Lịch sử từng dòng' },
      callouts: [
        {
          kind: 'key',
          title: 'Git ≠ GitHub!',
          text: '**Git** là phần mềm lưu lịch sử chạy **ngay trên máy Windows của bạn** (không cần mạng). **GitHub** là dịch vụ đám mây lưu bản sao kho Git để cộng tác và deploy lên Vercel.',
        },
      ],
    },
    {
      title: 'Bước 2: Quy trình 3 nhịp của Git (`add` → `commit` → `push`)',
      shortTitle: '3 nhịp Git',
      phase: 'setup',
      body: 'Git chia việc lưu code thành 3 bước rõ ràng: bạn sửa file trong thư mục (**Working Tree**) → chọn file muốn lưu đưa lên khay chờ (**`git add`**) → chụp ảnh lưu mốc kèm ghi chú (**`git commit`**) → đẩy bản sao lưu lên đám mây GitHub (**`git push`**).',
      visibleNodes: ['host', 'img'],
      highlight: ['host'],
      packets: [{ from: 'host', to: 'img', type: 'event', label: 'git add → git commit → push' }],
      metrics: { 'Chọn file': 'git add .', 'Chụp mốc': 'git commit -m "..."' },
      callouts: [
        {
          kind: 'good',
          text: 'Nhớ luôn có file **`.gitignore`** để chặn `node_modules/` (hàng chục nghìn file thư viện nặng) không bị đẩy nhầm lên GitHub!',
        },
      ],
    },
    {
      title: 'Bước 3: Nỗi đau số 2 — "Trên máy tôi chạy bình thường mà!"',
      shortTitle: 'Lỗi môi trường',
      phase: 'problem',
      body: 'Ở các Module sau (5–11), bạn sẽ gặp **Redis**, **Nginx**, **PostgreSQL**, **Kafka**. Nếu cài thủ công từng phần mềm lên Windows: cài phức tạp, hay xung đột phiên bản, và lúc muốn gỡ đi lại để lại đầy rác trong máy!',
      visibleNodes: ['host'],
      highlight: ['host'],
      packets: [],
      metrics: { 'Cài thủ công': 'Khó & hay xung đột', 'Gỡ sạch': 'Rất phiền' },
    },
    {
      title: 'Bước 4: Docker Image — "bản khuôn mẫu" chỉ đọc đã đóng gói sẵn',
      shortTitle: 'Docker Image',
      phase: 'setup',
      body: 'Một **Docker Image** giống như cái khuôn đúc (hoặc file bộ cài hoàn chỉnh) chứa sẵn phần mềm và mọi thư viện nó cần, ví dụ `redis:7.4-alpine`. Image nằm yên trên ổ cứng, **chỉ đọc (bất biến)** và chạy trên Windows, Mac hay Linux đều giống nhau 100%.',
      visibleNodes: ['host', 'img'],
      highlight: ['img'],
      packets: [{ from: 'host', to: 'img', type: 'request', label: 'Tải khuôn redis:7.4-alpine' }],
      metrics: { 'Bản chất': 'Khuôn chỉ đọc', 'Kích thước': 'Chỉ ~15–40 MB (alpine)' },
    },
    {
      title: 'Bước 5: Docker Container — phần mềm sống đang chạy từ khuôn',
      shortTitle: 'Container',
      phase: 'solution',
      body: 'Khi chạy **`docker run`**, Docker đúc ra một **`Container`** sống chạy cô lập từ Image trong chưa tới **1 giây** (vì dùng chung nhân hệ điều hành chứ không khởi động cả máy ảo nặng!). Bạn có thể chạy 3 container từ cùng 1 image, dùng xong xóa gọn sạch bóng không để lại rác.',
      visibleNodes: ['host', 'img', 'ctr'],
      highlight: ['ctr'],
      packets: [{ from: 'img', to: 'ctr', type: 'event', label: 'docker run → Đúc Container (<1s)' }],
      metrics: { 'Khởi động': '< 1 giây', 'Cô lập': 'Tiến trình & Mạng riêng' },
      callouts: [
        {
          kind: 'myth',
          title: 'Hay nhầm Container với Máy ảo (VM)',
          text: 'Container **không** chạy thêm một bản Windows/Linux nặng 20 GB bên trong. Nó chia sẻ nhân hệ điều hành và chỉ cô lập tiến trình nên khởi động chưa tới 1 giây!',
        },
      ],
    },
    {
      title: 'Bước 6: Cờ `-p` (Port Mapping) — nối cổng Windows vào Container',
      shortTitle: 'Port mapping',
      phase: 'solution',
      body: 'Mặc định Container nằm trong hộp kín nên trình duyệt Windows không gọi vào được. Cờ **`-p 6379:6379`** mở đúng 1 đường hầm nối cổng bên trái (**cổng máy Windows**) vào cổng bên phải (**cổng bên trong Container**).',
      visibleNodes: ['host', 'ctr'],
      highlight: ['host', 'ctr'],
      packets: [
        { from: 'host', to: 'ctr', type: 'request', label: 'Windows :6379 → Container :6379' },
        { from: 'ctr', to: 'host', type: 'response', label: 'PONG!' },
      ],
      metrics: { 'Bên trái `:`': 'Cổng máy Windows', 'Bên phải `:`': 'Cổng trong Container' },
      callouts: [
        {
          kind: 'key',
          text: 'Muốn chạy 2 Redis cùng lúc? Container #1 dùng `-p 6379:6379`, Container #2 đổi cổng ngoài thành **`-p 6380:6379`** — cổng bên trong vẫn là `6379` không hề đụng nhau!',
        },
      ],
    },
    {
      title: 'Bước 7: Docker Volume (`-v`) — tại sao xóa Container có thể mất sạch Database?',
      shortTitle: 'Volume (-v)',
      phase: 'problem',
      body: 'Ổ đĩa bên trong Container là **tạm thời (ephemeral)** — hễ bạn xóa Container để nâng cấp phiên bản là toàn bộ dữ liệu bên trong bay màu theo! Với Database (PostgreSQL, Redis), bắt buộc gắn thêm **Docker Volume (`-v`)** nằm ngoài Container để giữ dữ liệu an toàn vĩnh viễn.',
      visibleNodes: ['host', 'ctr', 'vol'],
      highlight: ['vol'],
      packets: [
        { from: 'ctr', to: 'vol', type: 'event', label: 'Ghi dữ liệu DB ra Volume bền vững' },
      ],
      metrics: { 'Không có -v': 'Xóa container = mất DB!', 'Có Volume -v': 'Dữ liệu sống mãi ✓' },
      callouts: [
        {
          kind: 'changed',
          title: 'Bẫy mạng nội bộ Docker',
          text: 'Nếu Container App gọi `localhost:6379` để tìm Container Redis, nó sẽ gọi nhầm chính nó! Giữa 2 Container phải gọi bằng **tên service** (ví dụ `redis:6379`) trong cùng Docker Network.',
        },
      ],
    },
    {
      title: 'Bước 8: Hoàn tất Module 00 — chính thức bước vào Module 01: Nền tảng mạng!',
      shortTitle: 'Tóm tắt M0',
      phase: 'recap',
      body: 'Bạn đã nắm xong cả Git lẫn Docker! Tin vui: **Module 1 đến Module 4 chỉ cần Node.js**, bạn chưa cần cài Docker ngay hôm nay. Khi tới Module 5–7 cần bật Redis hay Nginx, chỉ cần gõ đúng 1 lệnh `docker run` là xong!',
      visibleNodes: ['host', 'img', 'ctr', 'vol'],
      packets: [
        { from: 'host', to: 'ctr', type: 'request', label: 'docker ps' },
        { from: 'ctr', to: 'host', type: 'response', label: 'Sẵn sàng vào Module 1!' },
      ],
      metrics: { 'Module 00': 'Hoàn thành 4/4 bài', 'Tiếp theo': '1.1 Gói tin Internet' },
    },
  ],
  theory: {
    intro:
      'Nghe hai chữ "Git" và "Docker" có vẻ đáng sợ, nhưng bản chất của chúng giải quyết đúng 2 nỗi đau đời thường nhất của kỹ sư phần mềm: **Git giúp bạn không bao giờ sợ sửa hỏng code**, còn **Docker giúp phần mềm chạy ở đâu cũng y hệt nhau không lỗi môi trường**.',
    beginnerAnalogy: {
      headline: 'Git là nút "Lưu Game", còn Docker là "Ki-ốt trà sữa nhượng quyền đóng sẵn"!',
      story:
        '1) **Git (Nút Lưu Game):** Trước khi vào đánh trùm trong game, bạn luôn bấm **Save Game** để lỡ thua còn quay lại đúng giây phút an toàn đó. `Git` tạo các điểm lưu (`commit`) cho toàn bộ mã nguồn; còn **GitHub** là kho đám mây giữ các bản Save đó phòng khi máy tính hỏng.\n2) **Docker (Ki-ốt nhượng quyền):** Muốn mở 100 quán trà sữa có vị y hệt nhau khắp cả nước, thay vì bắt từng chủ quán tự đi mua nồi, tự tìm nguồn sữa (rất dễ pha lệch vị), hãng đóng sẵn toàn bộ quầy + máy móc + nguyên liệu chuẩn vào một **ki-ốt container**:\n- **Docker Image** = Bản thiết kế và công thức gốc của ki-ốt.\n- **Docker Container** = Chiếc ki-ốt thực tế đang mở cửa bán hàng (cần mở 3 quán thì đúc 3 ki-ốt từ 1 bản thiết kế).\n- **Port Mapping (`-p 8080:80`)** = Cửa sổ mặt tiền số `8080` nối thẳng vào quầy nhận đơn số `80` bên trong ki-ốt.\n- **Docker Volume (`-v`)** = Kho lạnh xây bên ngoài để khi thay vỏ ki-ốt mới, toàn bộ sổ sách và nguyên liệu vẫn còn nguyên vẹn!',
      mapping: [
        {
          realLife: 'Điểm lưu game (Save checkpoint) có ghi chú ngày giờ',
          techConcept: '`git commit`',
          meaning: 'Chụp lại trạng thái toàn bộ các file đã chọn để bất cứ lúc nào cũng quay ngược thời gian được.',
        },
        {
          realLife: 'Bản thiết kế & công thức gốc của ki-ốt nhượng quyền',
          techConcept: 'Docker Image (`redis:7.4-alpine`)',
          meaning: 'Khuôn mẫu chỉ đọc chứa sẵn phần mềm + thư viện chuẩn, không thay đổi theo thời gian.',
        },
        {
          realLife: 'Chiếc ki-ốt thực tế đang chạy bán hàng',
          techConcept: 'Docker `Container`',
          meaning: 'Tiến trình đang chạy cô lập tạo ra từ Image — bật dưới 1 giây, tắt và xóa sạch không để lại rác.',
        },
        {
          realLife: 'Cửa sổ mặt tiền số 8080 nối vào quầy số 80 bên trong',
          techConcept: 'Port mapping (`-p 8080:80`)',
          meaning: 'Mở cầu nối từ cổng máy Windows vào đúng cổng dịch vụ lắng nghe bên trong Container.',
        },
        {
          realLife: 'Kho lạnh xây riêng bên ngoài ki-ốt',
          techConcept: 'Docker Volume (`-v`)',
          meaning: 'Nơi lưu dữ liệu Database bền vững tách khỏi vòng đời tạm thời của Container.',
        },
      ],
    },
    sections: [
      {
        heading: '1. Sơ đồ 3 vùng của Git và 6 câu lệnh dùng 95% thời gian đi làm',
        paragraphs: [
          'Nhiều người mới cứ gõ thuộc lòng `git add` rồi `git commit` mà không hiểu tại sao phải có 2 bước. Lý do: **khay chờ Staging Area** giúp bạn chọn lọc chỉ đóng gói những file liên quan thành 1 mốc sạch sẽ, thay vì gom bừa cả file đang làm dở!',
        ],
        code: {
          language: 'text',
          caption: 'Dòng chảy dữ liệu trong Git từ máy bạn lên GitHub',
          content: `[1. Thư mục máy bạn]  ── git add . ──▶  [2. Khay chờ Staging]  ── git commit ──▶  [3. Kho Git cục bộ]
   (Working Tree)                          (Chọn file sẽ lưu)                       (Các mốc lịch sử)
                                                                                            │
                                                                                       git push
                                                                                            ▼
                                                                                    [4. GitHub Cloud]`,
        },
        table: {
          headers: ['Lệnh Git', 'Tác dụng dễ hiểu'],
          rows: [
            ['`git status`', 'Xem file nào vừa sửa, file nào đã lên khay chờ (gõ thường xuyên nhất!)'],
            ['`git add .`', 'Đưa toàn bộ thay đổi hiện tại lên khay chờ Staging'],
            ['`git commit -m "Mô tả"`', 'Lưu thành 1 mốc lịch sử vĩnh viễn trên máy bạn'],
            ['`git log --oneline`', 'Xem danh sách các mốc đã lưu gọn gàng mỗi mốc 1 dòng'],
            ['`git push` / `git pull`', 'Đẩy các mốc mới lên GitHub / kéo code mới từ GitHub về máy'],
            ['`git diff`', 'Soi từng dòng chữ xanh (thêm) và đỏ (xóa) bạn vừa sửa'],
          ],
        },
      },
      {
        heading: '2. Vì sao Docker Container nhẹ và nhanh gấp 20 lần Máy ảo (VM)?',
        paragraphs: [
          'Nhiều người mới nhầm Docker là một phần mềm máy ảo giống VirtualBox hay VMware. Sự khác biệt nằm ở chỗ **Container không cần khởi động thêm cả một hệ điều hành Windows/Linux đầy đủ**:',
        ],
        table: {
          headers: ['Tiêu chí', 'Máy ảo (VM — VirtualBox/VMware)', 'Docker Container'],
          rows: [
            ['Hệ điều hành bên trong', 'Phải cài & chạy nguyên 1 Guest OS riêng (tốn 2–4 GB RAM/máy)', 'Chia sẻ nhân (Kernel) của máy chủ, chỉ cô lập tiến trình (namespace/cgroups)'],
            ['Thời gian khởi động', '30 giây – 2 phút', '**< 1 giây**'],
            ['Dung lượng trên ổ đĩa', '10 – 40 GB mỗi máy ảo', '**15 – 200 MB** mỗi Image (nhất là bản `-alpine`)'],
            ['Số lượng chạy trên 1 laptop', '2–3 máy là quạt kêu ầm ĩ', 'Chạy nhẹ nhàng 10–20 container cùng lúc'],
          ],
        },
      },
      {
        heading: '3. Giải phẫu từng mảnh của một câu lệnh `docker run` thực tế',
        paragraphs: [
          'Đừng học vẹt lệnh Docker dài ngoằng — hãy tách nó thành 5 mảnh ghép rất logic:',
        ],
        code: {
          language: 'text',
          caption: 'Giải phẫu lệnh: docker run --rm -d -p 6380:6379 -v redis_data:/data redis:7.4-alpine',
          content: `docker run            → Tạo và chạy một Container mới từ Image
  --rm                → Khi dừng Container thì tự dọn xóa sạch luôn (khỏi để rác!)
  -d                  → Chạy ngầm ở nền (detached) để trả lại cửa sổ PowerShell cho bạn
  -p 6380:6379        → Nối cổng 6380 của Windows vào cổng 6379 bên trong Container
  -v redis_data:/data → Gắn kho bền vững tên "redis_data" vào thư mục /data của Redis
  redis:7.4-alpine    → Tên Image + phiên bản ghim cố định (7.4) nền Alpine siêu nhẹ`,
        },
      },
      {
        heading: '4. Bộ 5 lệnh Docker cốt lõi & Docker Compose',
        paragraphs: [
          'Khi làm dự án thật có cả Backend + PostgreSQL + Redis + Nginx, thay vì gõ 4 lệnh `docker run` dài, kỹ sư viết tất cả vào 1 file `docker-compose.yml` rồi gõ đúng 1 lệnh `docker compose up`:',
        ],
        table: {
          headers: ['Lệnh Docker', 'Ý nghĩa'],
          rows: [
            ['`docker ps`', 'Liệt kê các Container hiện đang chạy (thêm `-a` để thấy cả container đã dừng)'],
            ['`docker logs -f <id>`', 'Xem nhật ký (console output) đang chạy bên trong Container theo thời gian thực'],
            ['`docker stop <id>`', 'Gửi tín hiệu dừng lịch sự tới Container'],
            ['`docker rm <id>`', 'Xóa hẳn một Container đã dừng khỏi ổ đĩa'],
            ['`docker compose up -d`', 'Khởi động cả cụm nhiều Container (App + DB + Redis) và tự tạo mạng nối chúng với nhau'],
          ],
        },
      },
      {
        heading: '5. Mạng nội bộ Docker — vì sao `localhost` trong Container KHÔNG phải Windows của bạn?',
        paragraphs: [
          'Mỗi Container được cấp một **không gian mạng riêng (Network Namespace)** với địa chỉ `127.0.0.1` của riêng nó! Nếu App chạy ở Container A gọi `localhost:6379`, nó đang tự gọi vào chính Container A chứ không hề chạm tới Redis ở Container B!',
        ],
        bullets: [
          'Trong cùng một `docker-compose.yml`, Docker tự tạo 1 mạng ảo chung kèm **DNS nội bộ**: Container `app` chỉ cần gọi **`redis:6379`** (dùng đúng tên service) là Docker tự phân giải ra IP của Container Redis!',
          'Nếu Container cần gọi một server đang chạy trực tiếp trên máy Windows bên ngoài, Docker Desktop cung cấp tên miền đặc biệt **`host.docker.internal`**.',
        ],
      },
    ],
    edgeCases: [
      {
        title: 'Mất sạch dữ liệu Database khi xóa/nâng cấp Container',
        scenario: 'Bạn chạy PostgreSQL trong Docker mà quên gắn Volume (`-v`). Sau 1 tháng làm việc, bạn xóa container cũ để nâng lên bản PostgreSQL mới hơn.',
        impact: 'Toàn bộ bảng dữ liệu bên trong container biến mất vĩnh viễn vì lớp file hệ thống của container là tạm thời.',
        mitigation: 'Mọi dịch vụ lưu trạng thái (Database, Redis persistence, MinIO) bắt buộc phải gắn **Docker Volume (`-v`)** để dữ liệu nằm tách biệt hoàn toàn với container.',
      },
      {
        title: 'Lỗi `ECONNREFUSED` vì gọi `localhost` giữa hai Container khác nhau',
        scenario: 'Backend chạy trong Container A cấu hình `REDIS_URL=redis://localhost:6379` để nối sang Redis ở Container B.',
        impact: 'App báo `connect ECONNREFUSED 127.0.0.1:6379` dù Redis đang chạy khỏe mạnh.',
        mitigation: 'Đặt cả 2 service trong cùng 1 Docker Network (hoặc `docker-compose.yml`) và đổi địa chỉ thành tên service: `redis://redis:6379`.',
      },
      {
        title: 'Đụng cổng `port is already allocated` khi chạy Container thứ 2',
        scenario: 'Bạn đã bật sẵn 1 container Redis chiếm `-p 6379:6379`, sau đó mở thêm 1 dự án khác cũng chạy `-p 6379:6379`.',
        impact: 'Docker từ chối khởi chạy với lỗi: `Bind for 0.0.0.0:6379 failed: port is already allocated`.',
        mitigation: 'Chỉ cần đổi **cổng bên trái** (cổng trên máy Windows), ví dụ `-p 6380:6379`, trong khi cổng bên phải bên trong container vẫn giữ nguyên `6379`.',
      },
    ],
    juniorVsSenior: [
      {
        topic: 'Chọn thẻ phiên bản (Tag) cho Docker Image',
        junior: 'Dùng `redis:latest` hay `node:latest` ở mọi nơi cho nhanh khỏi nghĩ.',
        senior: 'Luôn ghim phiên bản cụ thể kèm nền nhẹ (ví dụ `node:22.14-alpine`, `redis:7.4-alpine`) để bản build hôm nay và 6 tháng sau giống hệt nhau 100%.',
      },
      {
        topic: 'Kết nối giữa các dịch vụ trong Docker',
        junior: 'Chạy `docker inspect` lấy IP nội bộ `172.17.0.3` dán cứng vào code — hôm sau restart container đổi thành `.4` là hệ thống sập.',
        senior: 'Dùng **tên service** qua Docker Internal DNS (`postgres:5432`, `redis:6379`) trong `docker-compose.yml`.',
      },
      {
        topic: 'Quản lý file nhạy cảm khi commit Git & build Docker',
        junior: 'Chạy `git add .` không có `.gitignore`, đẩy luôn cả `node_modules/` lẫn file `.env` chứa mật khẩu lên GitHub công khai!',
        senior: 'Luôn tạo `.gitignore` và `.dockerignore` ngay phút đầu tiên, truyền biến bí mật lúc chạy (`-e` / Secret Manager), không bao giờ commit `.env`.',
      },
    ],
    myths: [
      {
        myth: 'Docker là một loại máy ảo (Virtual Machine) nặng nề giống VirtualBox.',
        truth: 'Container không ảo hóa phần cứng và không chạy hệ điều hành khách riêng; nó chạy trực tiếp trên nhân hệ điều hành (Kernel) với cơ chế cô lập namespace/cgroups nên siêu nhẹ và khởi động dưới 1 giây.',
      },
      {
        myth: 'Git và GitHub là một.',
        truth: '**Git** là phần mềm quản lý lịch sử chạy ngay trên máy tính của bạn (dùng được cả khi không có Internet). **GitHub** là dịch vụ web đám mây lưu trữ các kho Git (giống như ảnh chụp trên máy bạn vs Google Photos).',
      },
      {
        myth: 'Phải cài Docker Desktop ngay từ bài 0.1 mới học được khóa học này.',
        truth: 'Không cần! Toàn bộ Module 0 đến Module 4 chạy 100% bằng Node.js và trình duyệt. Docker chỉ dùng như công cụ hỗ trợ tiện lợi từ Module 5–8 trở đi.',
      },
    ],
    references: [
      { label: 'Docker Official — Get Started Guide', url: 'https://docs.docker.com/get-started/' },
      { label: 'Pro Git Book — Sách Git chuẩn miễn phí', url: 'https://git-scm.com/book/en/v2' },
      { label: 'Docker Docs — Networking Overview', url: 'https://docs.docker.com/engine/network/' },
    ],
  },
  realWorld: [
    {
      app: 'Quy trình Onboarding tại mọi công ty công nghệ',
      tag: 'docker compose up',
      title: 'Kỹ sư mới ngày đầu đi làm dựng xong cả hệ thống 5 dịch vụ trong 3 phút',
      story:
        'Ngày xưa, nhân viên mới nhận máy phải mất 1–2 ngày cài đúng phiên bản Node, PostgreSQL 15, Redis 7, RabbitMQ và sửa hàng chục lỗi xung đột trên Windows. Ngày nay chỉ cần gõ `git clone` tải mã nguồn về rồi chạy đúng 1 lệnh `docker compose up -d` là toàn bộ hạ tầng khớp 100% với môi trường production.',
      takeaway: 'Docker giúp bạn thực hành các kiến trúc hạ tầng lớn (Load Balancer, Redis, Queue) ngay trên một chiếc laptop cá nhân.',
    },
    {
      app: 'Triển khai CI/CD lên Cloud (AWS / GCP / Vercel)',
      tag: 'Immutable Image',
      title: 'Đóng gói cả ứng dụng thành 1 Image bất biến rồi nhân bản ra 20 server',
      story:
        'Thay vì SSH vào từng máy chủ cài tay thư viện rồi lo sợ máy số 1 chạy được còn máy số 2 lỗi thiếu gói, hệ thống CI/CD build duy nhất 1 Docker Image, chạy kiểm thử tự động trên đúng Image đó, rồi triển khai đồng loạt lên cả cụm 20 máy chủ giống hệt từng byte.',
      takeaway: 'Image bất biến (immutable) xóa sổ vĩnh viễn câu nói kinh điển "Trên máy tôi chạy bình thường mà!".',
    },
  ],
  lab: {
    summary: 'Kiểm tra Git, làm quen vòng đời Container và thử tình huống đụng cổng `-p` ngay trong Terminal mô phỏng (hoặc trên Docker Desktop thật nếu bạn đã cài).',
    tools: ['PowerShell', 'Git', 'Docker (tùy chọn ở Module 0–4)'],
    steps: [
      {
        title: 'Bước 1: Kiểm tra phiên bản Git trên máy',
        instruction: 'Chạy lệnh `git --version` để xác nhận máy đã có Git (nếu chưa có, tải bản Windows miễn phí tại `git-scm.com`).',
        command: 'git --version',
        expectedOutput: 'git version 2.47.x.windows.1',
      },
      {
        title: 'Bước 2: Chạy thử Container Redis mở cổng `6379:6379`',
        instruction: 'Bấm **Chạy thử ngay** để xem Docker tải Image `redis:alpine`, khởi tạo Container và ánh xạ cổng `6379` của máy Windows vào cổng `6379` bên trong Container.',
        command: 'docker run -p 6379:6379 redis',
        expectedOutput: 'Container started → localhost:6379 nối vào cổng 6379 bên trong container.\nReady to accept connections tcp',
        tip: 'Trên máy thật, thêm cờ `--rm` (`docker run --rm -p 6379:6379 redis:7.4-alpine`) để khi bạn nhấn `Ctrl + C` tắt đi, Docker tự dọn sạch container không để rác!',
      },
      {
        title: 'Bước 3: Kiểm tra danh sách Container đang hoạt động bằng `docker ps`',
        instruction: 'Dùng `docker ps` để xem ID, tên Image và ánh xạ cổng `0.0.0.0:6379->6379/tcp` của Container vừa khởi chạy.',
        command: 'docker ps',
        expectedOutput: 'CONTAINER ID   IMAGE          PORTS                    STATUS\nc...           redis:alpine   0.0.0.0:6379->6379/tcp   Up ...',
      },
      {
        title: 'Bước 4: Thử chạy Container Redis thứ 2 với cổng khác (`-p 6380:6379`)',
        instruction: 'Thử chạy thêm 1 Container Redis nữa nhưng đổi cổng Host sang `6380` (cổng trong Container vẫn là `6379`) để thấy 2 container sống chung hoàn toàn không đụng nhau! *(Bạn cũng có thể thử gõ lại `docker run -p 6379:6379 redis` để tận mắt thấy lỗi `port is already allocated`!)*',
        command: 'docker run -p 6380:6379 redis',
        expectedOutput: 'Container started → localhost:6380 nối vào cổng 6379 bên trong container.',
      },
    ],
    reflectionQuestions: [
      'Trong lệnh `docker run -p 8080:80 nginx`, số `8080` và số `80` mỗi số thuộc về phía nào?',
      'Vì sao khi chạy Database (như PostgreSQL) trong Docker, bạn luôn cần thêm cờ `-v` (Volume)?',
      'Sự khác nhau cốt lõi giữa **Git** (chạy trên máy bạn) và **GitHub** (trên Internet) là gì?',
    ],
  },
  quiz: [
    {
      id: 'm0-04-q1',
      kind: 'single',
      prompt: 'Mối quan hệ giữa Docker Image và Docker Container giống cặp hình ảnh nào nhất?',
      options: [
        'Bản thiết kế chỉ đọc và thực thể đang chạy tạo từ khuôn đó',
        'Thư mục mã nguồn trên máy cục bộ và bản sao lưu đẩy lên Docker Hub',
        'File cấu hình `docker-compose.yml` và ổ đĩa lưu dữ liệu Volume',
        'Hệ điều hành máy chủ (Host OS) và card mạng ảo kết nối ra Internet',
      ],
      correctIndex: 0,
      explanation: 'Image là khuôn mẫu chỉ đọc bất biến; Container là thực thể sống đang chạy được tạo ra từ Image.',
    },
    {
      id: 'm0-04-q2',
      kind: 'single',
      prompt: 'Với lệnh `docker run -p 8080:80 nginx`, bạn gõ địa chỉ nào trên Chrome máy Windows để mở trang Nginx?',
      options: [
        'http://localhost:80',
        'http://localhost:8080',
        'http://host.docker.internal:80',
        'http://172.17.0.1:8080',
      ],
      correctIndex: 1,
      explanation: 'Quy tắc `-p <cổng-máy-bạn>:<cổng-trong-container>` → số đứng trước dấu `:` (`8080`) là cổng mở trên máy Windows.',
    },
    {
      id: 'm0-04-q3',
      kind: 'single',
      prompt: 'Lệnh nào liệt kê tất cả các Docker Container hiện đang chạy cùng thông tin cổng của chúng?',
      options: ['docker images', 'docker ps', 'docker inspect', 'docker container ls-all'],
      correctIndex: 1,
      explanation: '`docker ps` (process status) hiển thị danh sách container đang chạy kèm ID, Image và Port mapping.',
    },
    {
      id: 'm0-04-q4',
      kind: 'incident',
      context: 'Bạn chạy `docker run -p 6379:6379 redis` nhưng Docker báo đỏ: `"Bind for 0.0.0.0:6379 failed: port is already allocated"`.',
      prompt: 'Nguyên nhân là gì và cách xử lý nhanh nhất là gì?',
      options: [
        'Cổng `6379` bên trong Container Redis bị trùng → đổi sang `-p 6379:6380`',
        'Windows Firewall đang chặn cổng `6379` → thêm cờ `--privileged` khi chạy Docker',
        'Cổng `6379` trên máy Host đã bị chiếm → đổi sang `-p 6380:6379`',
        'Image `redis` chưa được tải đủ lớp → chạy `docker pull redis:latest` rồi thử lại',
      ],
      correctIndex: 2,
      explanation: 'Mỗi cổng trên máy host chỉ cấp cho 1 chương trình tại một thời điểm. Đổi cổng phía host sang `6380` (giữ nguyên `:6379` bên trong) giải quyết ngay lập tức.',
    },
    {
      id: 'm0-04-q5',
      kind: 'incident',
      context: 'Bạn chạy Backend trong Container A và Redis trong Container B bằng `docker-compose.yml`. Code trong Container A kết nối tới `redis://localhost:6379` và nhận ngay lỗi `ECONNREFUSED`.',
      prompt: 'Vì sao bị từ chối kết nối và sửa thế nào cho đúng chuẩn?',
      options: [
        'Container Redis chưa mở cờ `-p 6379:6379` ra Windows → cần publish cổng rồi gọi `127.0.0.1`',
        'Container A thiếu quyền truy cập mạng Host → đổi sang `redis://host.docker.internal:6379`',
        'Phải chạy `docker inspect` lấy IP tĩnh `172.17.0.3` rồi gắn cứng vào biến môi trường',
        '`localhost` trỏ về chính Container A → đổi thành `redis://redis:6379`',
      ],
      correctIndex: 3,
      explanation: 'Mỗi Container có không gian mạng (`127.0.0.1`) riêng. Trong Docker Compose, các container gọi nhau bằng tên service qua Internal DNS (`redis:6379`).',
    },
    {
      id: 'm0-04-q6',
      kind: 'single',
      prompt: 'File `.gitignore` đặt ở thư mục gốc dự án có tác dụng gì quan trọng nhất?',
      options: [
        'Chỉ định file/thư mục như `node_modules/`, `.env` để Git không theo dõi',
        'Tự động xóa các file thừa như `dist/` và `node_modules/` trên ổ đĩa trước khi commit',
        'Mã hóa các file cấu hình chứa mật khẩu như `.env` trước khi đẩy lên kho GitHub',
        'Ngăn Docker đóng gói thư mục mã nguồn tạm khi chạy lệnh `docker compose build`',
      ],
      correctIndex: 0,
      explanation: '`.gitignore` ngăn Git theo dõi các file phụ thuộc nặng (`node_modules/`), file build (`dist/`) và đặc biệt là file bí mật (`.env`).',
    },
  ],
  interview: [
    {
      question: 'Tại sao Docker Container lại nhẹ hơn và khởi động nhanh hơn nhiều so với Máy ảo (VM)?',
      answer:
        'Máy ảo (VM) phải ảo hóa toàn bộ phần cứng qua Hypervisor và khởi động riêng một Hệ điều hành khách (Guest OS) đầy đủ tốn hàng GB RAM. Ngược lại, **Container** chạy trực tiếp trên nhân (Kernel) của máy chủ và chỉ dùng tính năng Linux **Namespaces** (cô lập tiến trình/mạng/file) + **cgroups** (giới hạn CPU/RAM), nên nhẹ và khởi động dưới 1 giây.',
    },
    {
      question: 'Giải thích 3 vùng làm việc của Git (`Working Directory`, `Staging Area`, `Local Repository`)?',
      answer:
        '`Working Directory` là nơi bạn đang sửa file trực tiếp. `Staging Area` (Index) là khay chuẩn bị sau lệnh `git add`, cho phép chọn lọc đúng các thay đổi liên quan. `Local Repository` là kho chứa các mốc `commit` bất biến sau lệnh `git commit` — tách khỏi kho từ xa (`Remote`) như GitHub.',
    },
    {
      question: 'Điều gì xảy ra với dữ liệu trong Container khi bạn chạy `docker rm`, và làm sao thiết kế đúng cho Database?',
      answer:
        'Lớp ghi (writable layer) của Container là tạm thời nên bị xóa sạch cùng Container. Với Database (PostgreSQL, MySQL, Redis), luôn phải gắn **Docker Volume** (`-v pgdata:/var/lib/postgresql/data`) để tách dữ liệu bền vững khỏi vòng đời Container.',
    },
  ],
  deliverable: {
    title: 'Thiết kế lệnh chạy 2 Container Web & giải thích kiến trúc mạng Docker cho người mới',
    brief: `Một bạn mới học hỏi bạn 3 câu sau:
1) Trong lệnh \`docker run -p 8080:80 nginx:1.27-alpine\`, tại sao có 2 số cổng và muốn chạy thêm container Nginx thứ 2 thì sửa lệnh thế nào?
2) Tại sao khi tôi chạy PostgreSQL trong Docker rồi xóa container để nâng bản mới thì mất sạch dữ liệu? Cần thêm cờ gì?
3) Tại sao App trong Container A gọi \`localhost:5432\` không chạm được vào PostgreSQL trong Container B?
Hãy viết câu trả lời rõ ràng, ngắn gọn chuẩn Senior để bạn ấy hiểu ngay trong 1 phút.`,
    rubric: [
      '35% Phân biệt rõ cổng Host (`8080`) vs cổng nội bộ Container (`80`), và chỉ đúng cách chạy container thứ 2 bằng `-p 8081:80`',
      '35% Giải thích đúng bản chất ổ đĩa tạm thời của Container và cách dùng Docker Volume (`-v`) giữ dữ liệu bền vững',
      '30% Giải thích chính xác `localhost` cô lập theo từng Container và cách gọi nhau qua tên service (Internal DNS) trong Docker Compose',
    ],
    sampleSolution: `- **1) Hai số cổng \`-p 8080:80\`:** \`8080\` là cổng mở trên máy Windows (Host), còn \`80\` là cổng Nginx lắng nghe bên trong Container. Để chạy Container thứ 2 không đụng cổng, chỉ cần đổi số bên trái thành \`-p 8081:80\` (bên trong container thứ 2 vẫn dùng cổng \`80\` bình thường nhờ mạng cô lập!).
- **2) Chống mất dữ liệu Database:** Hệ thống file bên trong Container là tạm thời (xóa container là xóa sạch). Bắt buộc gắn thêm **Docker Volume** bằng cờ \`-v pg_data:/var/lib/postgresql/data\` để dữ liệu nằm bền vững ngoài Container.
- **3) Gọi nhau giữa 2 Container:** Mỗi Container có \`localhost\` (\`127.0.0.1\`) riêng của nó. Khi chạy chung trong \`docker-compose.yml\`, Container App phải gọi bằng **tên service** (ví dụ \`postgres:5432\`) thông qua DNS nội bộ của Docker thay vì \`localhost:5432\`.`,
  },
  viva: [
    {
      role: 'Tech Lead',
      question: 'Tại sao trên môi trường dự án thật, đội kỹ thuật thường cấm chạy `docker run` rời rạc bằng tay và yêu cầu khai báo mọi thứ trong `docker-compose.yml` đưa lên Git?',
      expectedPoints: 'Gõ lệnh rời rạc rất dễ quên cờ `-p`, `-v`, biến môi trường hoặc phiên bản image giữa các thành viên. `docker-compose.yml` lưu trong Git biến toàn bộ hạ tầng cục bộ thành **Infrastructure as Code**: ai kéo về chạy `docker compose up` cũng ra đúng một hệ thống giống hệt nhau 100%.',
    },
    {
      role: 'Security Lead',
      question: 'Một lập trình viên chép file `.env` chứa mật khẩu Database vào trong Docker Image lúc build rồi đẩy Image lên Docker Hub. Rủi ro nghiêm trọng ở đây là gì?',
      expectedPoints: 'Mọi lớp (layer) của Image đều có thể bị giải nén đọc nguyên văn mật khẩu bởi bất kỳ ai tải được Image; kể cả xóa file ở bước sau vẫn còn vết trong lịch sử layer cũ! Bí mật tuyệt đối không được đóng vào Image — luôn thêm `.env` vào `.dockerignore` và truyền bí mật lúc chạy (`-e` / Secret Manager).',
    },
    {
      role: 'SRE / Vận hành',
      question: 'Vì sao trên production tuyệt đối không nên dùng thẻ `:latest` (như `redis:latest` hay `nginx:latest`)?',
      expectedPoints: 'Thẻ `:latest` trỏ tới phiên bản mới nhất tại thời điểm kéo về — hôm nay chạy bản 7.2 ổn định, tháng sau server tự khởi động lại kéo bản 8.0 có thay đổi phá vỡ tương thích (breaking change) sẽ làm sập hệ thống đột ngột không rõ nguyên nhân và không thể rollback chính xác.',
    },
  ],
};
