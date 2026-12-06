import {
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  HelpCircle,
  MonitorSmartphone,
  ScanFace,
  ShieldCheck,
  UserPlus,
  Wrench,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  AdminGuideIllustration,
  ClassroomSetupIllustration,
  KioskCheckinIllustration,
  RegisterFlowIllustration,
} from "@/components/DocsIllustrations";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Hướng dẫn sử dụng — Điểm danh Khuôn mặt AI THPT Cần Đước",
  description:
    "Tài liệu hướng dẫn từng bước kèm hình minh họa dành cho giáo viên quản lý và học sinh Trường THPT Cần Đước.",
};

const QUICK_SECTIONS = [
  {
    href: "#lap-dat",
    title: "1. Lắp đặt tại lớp",
    desc: "Cắm camera USB, ánh sáng & bật toàn màn hình F11",
    icon: Camera,
    color: "text-blue-600 bg-blue-50",
  },
  {
    href: "#hoc-sinh",
    title: "2. Dành cho Học sinh",
    desc: "Đăng ký khuôn mặt lần đầu & quét điểm danh mỗi sáng",
    icon: ScanFace,
    color: "text-emerald-600 bg-emerald-50",
  },
  {
    href: "#quan-ly",
    title: "3. Dành cho Quản lý",
    desc: "Xem chuyên cần theo ngày, lọc vắng & xuất file Excel CSV",
    icon: ShieldCheck,
    color: "text-indigo-600 bg-indigo-50",
  },
  {
    href: "#khac-phuc",
    title: "4. Xử lý sự cố",
    desc: "Camera không lên, ngược sáng hoặc cần chụp lại mặt",
    icon: Wrench,
    color: "text-amber-600 bg-amber-50",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "Bấm mở camera nhưng hiện webcam laptop thay vì camera USB gắn trước cửa lớp?",
    a: "Ngay phía trên khung hình camera có thanh chọn \"Nguồn camera\". Hãy bấm vào đó và chọn tên camera USB gắn ngoài của lớp, hệ thống sẽ tự chuyển hình ảnh ngay lập tức.",
  },
  {
    q: "Tại sao lần đầu tiên bấm quét hơi chậm khoảng 3–5 giây?",
    a: "Lần đầu tiên trên mỗi máy tính, trình duyệt sẽ tải mô hình AI (~14 MB) về bộ nhớ đệm. Từ lượt quét thứ hai trở đi (kể cả các ngày sau), nhận diện diễn ra gần như tức thì (~0,2–0,4 giây).",
  },
  {
    q: "Hệ thống báo \"Không phát hiện khuôn mặt\" hoặc \"Nhiều hơn 1 khuôn mặt\"?",
    a: "Kiểm tra ánh sáng không bị ngược nắng từ cửa sổ sau lưng học sinh, đứng cách camera 50–70 cm và đảm bảo chỉ có một học sinh đứng trong khung ngắm tại một thời điểm.",
  },
  {
    q: "Học sinh quét nhiều lần trong cùng một ngày có bị trùng dữ liệu không?",
    a: "Không. Cơ sở dữ liệu tự động giữ duy nhất 1 bản ghi điểm danh đầu tiên cho mỗi học sinh trong mỗi ngày, không bao giờ ghi trùng.",
  },
  {
    q: "Học sinh thay đổi ngoại hình (đổi kính, cắt tóc) hoặc lỡ đăng ký nhầm mã số?",
    a: "Giáo viên/Quản trị viên vào trang Quản trị (/admin), bấm nút Xóa bên cạnh mã số học sinh đó, sau đó để học sinh vào /register đăng ký lại khuôn mặt mới trong 15 giây.",
  },
] as const;

function DiagramFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <div className="relative overflow-x-auto rounded-xl border border-border bg-white shadow-2xs">
        <div className="min-w-[540px] sm:min-w-0">{children}</div>
      </div>
      <p className="text-center text-[11px] font-medium text-muted-foreground sm:hidden">
        Vuốt ngang hình minh họa để xem rõ chi tiết →
      </p>
    </div>
  );
}

export default function DocsPage() {
  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Hero */}
      <section className="rounded-2xl border border-border bg-white p-4 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">
                <BookOpen className="h-3 w-3" />
                Tài liệu hướng dẫn sử dụng
              </Badge>
              <Badge variant="outline">Trường THPT Cần Đước</Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Hướng dẫn sử dụng Hệ thống Điểm danh Khuôn mặt AI
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Hướng dẫn từng bước kèm hình minh họa trực quan dành cho{" "}
              <strong className="font-semibold text-foreground">Giáo viên / Người quản lý</strong>{" "}
              và <strong className="font-semibold text-foreground">Học sinh</strong>. Không cần kiến
              thức kỹ thuật — ai cũng có thể thiết lập và sử dụng trong vài phút.
            </p>
          </div>
          <Link href="/">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Về trang chủ điểm danh
            </Button>
          </Link>
        </div>

        {/* Quick Jump Cards */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_SECTIONS.map(({ href, title, desc, icon: Icon, color }) => (
            <a
              key={href}
              href={href}
              className="group flex items-start gap-3 rounded-xl border border-border bg-secondary/35 p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-foreground group-hover:text-blue-700">
                  {title}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Section 1: Classroom Hardware Setup */}
      <section id="lap-dat" className="scroll-mt-32 md:scroll-mt-20">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="info">Phần 1</Badge>
              <span className="text-xs font-medium text-muted-foreground">
                Dành cho Người phụ trách lớp học
              </span>
            </div>
            <CardTitle className="pt-1 text-xl">
              Lắp đặt camera &amp; thiết lập Trạm Kiosk trước cửa lớp
            </CardTitle>
            <CardDescription>
              Tận dụng máy tính có sẵn của lớp và camera USB trường cấp — không cần mua thiết bị
              chuyên dụng đắt tiền.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 sm:space-y-6">
            <DiagramFrame>
              <ClassroomSetupIllustration />
            </DiagramFrame>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-border bg-secondary/30 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                    1
                  </span>
                  <h3 className="text-sm font-semibold text-foreground">Đặt camera đúng vị trí</h3>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Gắn camera USB ngay cửa lớp ở độ cao khoảng <strong>1,45m – 1,55m</strong> (ngang
                  tầm mắt học sinh). Hướng camera sao cho ánh sáng đèn/hành lang chiếu vào mặt học
                  sinh, tránh ngược sáng cửa sổ.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-secondary/30 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                    2
                  </span>
                  <h3 className="text-sm font-semibold text-foreground">Kết nối máy tính lớp</h3>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Cắm dây USB của camera vào máy tính bàn hoặc laptop của lớp (nếu xa 3–5m dùng dây
                  nối dài USB chủ động). Mở trình duyệt <strong>Google Chrome</strong> truy cập vào
                  trang chủ hệ thống và bấm <strong>Cho phép (Allow)</strong> quyền camera.
                </p>
              </div>

              <div className="rounded-xl border border-border bg-secondary/30 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                    3
                  </span>
                  <h3 className="text-sm font-semibold text-foreground">Bật toàn màn hình Kiosk</h3>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Chọn đúng tên camera USB ở mục <strong>Nguồn camera</strong>, chọn tab{" "}
                  <strong>Kiosk cửa lớp (Tự động)</strong> rồi bấm phím{" "}
                  <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-border">
                    F11
                  </kbd>{" "}
                  để hiển thị gọn đẹp trên toàn màn hình.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 2: Student Guide */}
      <section id="hoc-sinh" className="scroll-mt-32 md:scroll-mt-20 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="success">Phần 2A</Badge>
              <span className="text-xs font-medium text-muted-foreground">
                Làm 1 lần duy nhất cho mỗi học sinh
              </span>
            </div>
            <CardTitle className="pt-1 text-xl">
              Đăng ký khuôn mặt học sinh mới (/register)
            </CardTitle>
            <CardDescription>
              Học sinh không cần tạo mật khẩu — chỉ cần mã số học sinh và quét 3 khung hình khuôn
              mặt.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 sm:space-y-6">
            <DiagramFrame>
              <RegisterFlowIllustration />
            </DiagramFrame>

            <ol className="space-y-3 text-sm text-foreground/90">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  1
                </span>
                <div>
                  <strong>Nhập thông tin học sinh:</strong> Mở trang{" "}
                  <Link href="/register" className="font-semibold text-blue-700 hover:underline">
                    Đăng ký HS (/register)
                  </Link>
                  , nhập <strong>Mã số học sinh</strong> (ví dụ <code className="rounded bg-secondary px-1.5 py-0.5 text-xs">12A1-01</code>) và Họ tên (tuỳ chọn, nên nhập để giáo viên dễ xem danh sách).
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  2
                </span>
                <div>
                  <strong>Đứng thẳng trước camera:</strong> Căn khuôn mặt vào giữa 4 góc trắng của
                  khung ngắm, bỏ khẩu trang và đảm bảo chỉ có một mình mình trong khung hình.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  3
                </span>
                <div>
                  <strong>Bấm &ldquo;Quét 3 mẫu &amp; Đăng ký&rdquo;:</strong> AI sẽ chụp nhanh 3
                  khung hình liên tiếp, tính vector đặc trưng khuôn mặt (không lưu ảnh thô) và đăng
                  nhập vào hồ sơ. Bấm <strong>Đăng xuất</strong> để nhường máy cho bạn tiếp theo.
                </div>
              </li>
            </ol>

            <div className="flex flex-wrap gap-3">
              <Link href="/register">
                <Button size="sm">
                  <UserPlus className="h-3.5 w-3.5" />
                  Đi tới trang Đăng ký học sinh
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="success">Phần 2B</Badge>
              <span className="text-xs font-medium text-muted-foreground">
                Sử dụng mỗi buổi đi học
              </span>
            </div>
            <CardTitle className="pt-1 text-xl">
              Điểm danh hàng ngày bằng khuôn mặt (Trang chủ /)
            </CardTitle>
            <CardDescription>
              Hỗ trợ cả chế độ Kiosk cửa lớp không chạm và chế độ Đăng nhập cá nhân xem lịch sử.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 sm:space-y-6">
            <DiagramFrame>
              <KioskCheckinIllustration />
            </DiagramFrame>

            <ol className="space-y-3 text-sm text-foreground/90">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  1
                </span>
                <div>
                  <strong>Chọn chế độ Kiosk cửa lớp (Tự động):</strong> Tại trang chủ, chọn tab{" "}
                  <strong>Kiosk cửa lớp (Tự động)</strong> và bấm{" "}
                  <strong>Bật Kiosk điểm danh tự động</strong>. Hệ thống sẽ tự quét liên tục mỗi 2
                  giây mà không cần học sinh chạm chuột hay bàn phím.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  2
                </span>
                <div>
                  <strong>Nhìn vào camera 1 giây để điểm danh:</strong> Khi AI nhận diện đúng hồ sơ
                  trong lớp, loa sẽ phát tiếng <strong>bíp</strong> nhẹ và màn hình hiện khung xanh
                  lá chào mừng kèm giờ điểm danh &amp; độ khớp AI.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  3
                </span>
                <div>
                  <strong>Theo dõi trực tiếp &amp; Xem lịch sử cá nhân:</strong> Tên học sinh vừa
                  quét xuất hiện ngay ở cột <strong>Vừa điểm danh trực tiếp</strong> bên phải. Nếu
                  học sinh muốn tự xem lại các ngày đã đi học của mình, chỉ cần chuyển sang tab{" "}
                  <strong>Đăng nhập khuôn mặt</strong> rồi quét 1 lần.
                </div>
              </li>
            </ol>

            <div className="flex flex-wrap gap-3">
              <Link href="/">
                <Button size="sm" variant="success">
                  <MonitorSmartphone className="h-3.5 w-3.5" />
                  Mở Trạm Kiosk điểm danh
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 3: Admin / Teacher Guide */}
      <section id="quan-ly" className="scroll-mt-32 md:scroll-mt-20">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="info">Phần 3</Badge>
              <span className="text-xs font-medium text-muted-foreground">
                Dành cho Giáo viên chủ nhiệm &amp; Ban quản trị
              </span>
            </div>
            <CardTitle className="pt-1 text-xl">
              Xem lịch điểm danh, lọc học sinh vắng &amp; xuất Excel CSV (/admin)
            </CardTitle>
            <CardDescription>
              Toàn bộ dữ liệu chuyên cần được lưu tự động theo từng ngày trên Cloudflare D1.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 sm:space-y-6">
            <DiagramFrame>
              <AdminGuideIllustration />
            </DiagramFrame>

            <ol className="space-y-3 text-sm text-foreground/90">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  1
                </span>
                <div>
                  <strong>Đăng nhập &amp; chọn ngày cần kiểm tra:</strong> Vào mục{" "}
                  <Link href="/admin" className="font-semibold text-blue-700 hover:underline">
                    Quản trị (/admin)
                  </Link>{" "}
                  trên thanh menu, đăng nhập bằng tài khoản giáo viên/quản trị. Mặc định hệ thống
                  hiển thị ngày hôm nay — có thể bấm ô chọn ngày ở góc phải trên để xem lại bất kỳ
                  ngày nào trước đó.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                  2
                </span>
                <div>
                  <strong>Xem thống kê &amp; lọc học sinh chưa điểm danh:</strong> 4 thẻ trên cùng
                  cho biết ngay <em>Tổng HS</em>, <em>Có mặt</em>, <em>Chưa quét</em> và{" "}
                  <em>Tỷ lệ chuyên cần %</em>. Bấm nút lọc <strong>Chưa quét</strong> để thấy ngay
                  danh sách học sinh vắng buổi hôm đó, hoặc gõ mã số/tên vào ô tìm kiếm.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                  3
                </span>
                <div>
                  <strong>Xuất file báo cáo CSV cho Excel:</strong> Bấm nút{" "}
                  <strong>Xuất CSV</strong> ở góc trên bên phải để tải bảng điểm danh của ngày đang
                  chọn về máy tính. File đã tích hợp mã hóa UTF-8 BOM nên mở trực tiếp bằng{" "}
                  <strong>Microsoft Excel</strong> hiển thị đầy đủ dấu tiếng Việt.
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-700 text-xs font-bold text-white">
                  4
                </span>
                <div>
                  <strong>Xóa / đặt lại khuôn mặt học sinh:</strong> Khi có học sinh đăng ký nhầm
                  hoặc cần cập nhật lại ảnh khuôn mặt mới, bấm nút <strong>Xóa</strong> ở cuối dòng
                  học sinh đó để học sinh đăng ký lại.
                </div>
              </li>
            </ol>

            <Alert variant="info">
              <CheckCircle2 className="h-4 w-4" />
              <div>
                <AlertTitle>Bảo mật &amp; Quyền riêng tư học sinh</AlertTitle>
                <AlertDescription>
                  Hệ thống chỉ lưu <strong>vector toán học 512 chiều</strong> để so khớp khuôn mặt,{" "}
                  <strong>không lưu trữ ảnh chụp khuôn mặt thô</strong> lên máy chủ. Ảnh từ camera
                  được xử lý trực tiếp trên trình duyệt tại lớp học.
                </AlertDescription>
              </div>
            </Alert>

            <div className="flex flex-wrap gap-3">
              <Link href="/admin">
                <Button size="sm" variant="outline">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Mở trang Quản trị (/admin)
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 4: Troubleshooting / FAQ */}
      <section id="khac-phuc" className="scroll-mt-32 md:scroll-mt-20">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="warning">Phần 4</Badge>
              <span className="text-xs font-medium text-muted-foreground">
                Câu hỏi thường gặp
              </span>
            </div>
            <CardTitle className="flex items-start gap-2 pt-1 text-xl">
              <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <span>Xử lý nhanh các sự cố thường gặp</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-border/90 bg-secondary/30 p-4"
              >
                <h3 className="text-sm font-semibold text-foreground">{item.q}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.a}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
