export function ClassroomSetupIllustration() {
  return (
    <svg
      viewBox="0 0 640 280"
      className="h-auto w-full rounded-xl border border-border bg-gradient-to-br from-slate-50 to-blue-50/50"
      role="img"
      aria-label="Sơ đồ lắp đặt camera USB trước cửa lớp học"
    >
      {/* Floor line */}
      <line x1="24" y1="240" x2="616" y2="240" stroke="#cbd5e1" strokeWidth="2" />

      {/* Ceiling light */}
      <rect x="175" y="18" width="90" height="10" rx="5" fill="#f59e0b" />
      <path d="M190 28 L155 95 M220 28 L220 95 M250 28 L285 95" stroke="#fbbf24" strokeWidth="2" strokeDasharray="4 4" />
      <rect x="145" y="34" width="150" height="22" rx="11" fill="#fef3c7" stroke="#fcd34d" />
      <text x="220" y="49" textAnchor="middle" fontSize="11" fontWeight="600" fill="#92400e">
        Ánh sáng chiếu vào mặt
      </text>

      {/* Student silhouette */}
      <circle cx="135" cy="112" r="22" fill="#dbeafe" stroke="#2563eb" strokeWidth="2.5" />
      <circle cx="143" cy="109" r="2.5" fill="#1e3a8a" />
      <path d="M105 240 L108 164 C108 148 162 148 162 164 L165 240" fill="#eff6ff" stroke="#2563eb" strokeWidth="2.5" />
      <text x="135" y="260" textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
        Học sinh đứng nhìn thẳng
      </text>

      {/* Distance indicator 50-70cm */}
      <line x1="168" y1="112" x2="310" y2="112" stroke="#10b981" strokeWidth="2" strokeDasharray="5 4" />
      <polygon points="310,112 301,107 301,117" fill="#10b981" />
      <polygon points="168,112 177,107 177,117" fill="#10b981" />
      <rect x="198" y="95" width="84" height="22" rx="11" fill="#ecfdf5" stroke="#6ee7b7" />
      <text x="240" y="110" textAnchor="middle" fontSize="11" fontWeight="700" fill="#047857">
        50 – 70 cm
      </text>

      {/* Door frame + Camera stand */}
      <rect x="330" y="55" width="14" height="185" rx="4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Camera unit */}
      <rect x="312" y="100" width="38" height="24" rx="6" fill="#1e293b" />
      <circle cx="322" cy="112" r="6" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" />
      {/* Height measurement */}
      <line x1="364" y1="112" x2="364" y2="240" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="352" y="160" width="76" height="22" rx="6" fill="#ffffff" stroke="#cbd5e1" />
      <text x="390" y="175" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#334155">
        Cao ~1,5m
      </text>

      {/* USB Cable to classroom PC */}
      <path d="M350 112 C400 112, 410 198, 462 198" fill="none" stroke="#2563eb" strokeWidth="2.5" />
      <rect x="380" y="122" width="86" height="20" rx="10" fill="#eff6ff" stroke="#93c5fd" />
      <text x="423" y="136" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1d4ed8">
        Dây USB 3–5m
      </text>

      {/* Classroom PC / Laptop */}
      <rect x="462" y="124" width="128" height="84" rx="10" fill="#0f172a" />
      <rect x="470" y="132" width="112" height="62" rx="5" fill="#ffffff" />
      <rect x="478" y="140" width="52" height="36" rx="4" fill="#1e293b" />
      <rect x="488" y="146" width="32" height="24" rx="3" fill="none" stroke="#34d399" strokeWidth="1.5" strokeDasharray="3 2" />
      <rect x="536" y="140" width="38" height="10" rx="3" fill="#dbeafe" />
      <rect x="536" y="154" width="38" height="22" rx="3" fill="#dcfce7" />
      <text x="555" y="168" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#15803d">
        OK ✓
      </text>
      <rect x="478" y="181" width="96" height="7" rx="3.5" fill="#e2e8f0" />
      {/* Desk stand */}
      <rect x="514" y="208" width="24" height="18" fill="#64748b" />
      <rect x="492" y="226" width="68" height="6" rx="3" fill="#475569" />
      <rect x="454" y="232" width="144" height="8" rx="3" fill="#cbd5e1" />
      <text x="526" y="260" textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">
        Máy tính lớp (Chrome F11)
      </text>

      {/* Numbered callouts */}
      <circle cx="322" cy="84" r="11" fill="#1d4ed8" />
      <text x="322" y="88" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
        1
      </text>
      <circle cx="526" cy="108" r="11" fill="#1d4ed8" />
      <text x="526" y="112" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
        2
      </text>
    </svg>
  );
}

export function RegisterFlowIllustration() {
  return (
    <svg
      viewBox="0 0 640 270"
      className="h-auto w-full rounded-xl border border-border bg-white"
      role="img"
      aria-label="Minh họa giao diện đăng ký khuôn mặt học sinh"
    >
      {/* Window chrome */}
      <rect x="16" y="14" width="608" height="242" rx="14" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />
      <rect x="16" y="14" width="608" height="32" rx="14" fill="#ffffff" />
      <line x1="16" y1="46" x2="624" y2="46" stroke="#e2e8f0" />
      <circle cx="34" cy="30" r="4.5" fill="#f87171" />
      <circle cx="48" cy="30" r="4.5" fill="#fbbf24" />
      <circle cx="62" cy="30" r="4.5" fill="#34d399" />
      <rect x="200" y="21" width="240" height="18" rx="9" fill="#f1f5f9" />
      <text x="320" y="33" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
        /register — Đăng ký hồ sơ học sinh
      </text>

      {/* Left card: Student form */}
      <rect x="34" y="62" width="244" height="178" rx="12" fill="#ffffff" stroke="#e2e8f0" />
      <text x="50" y="84" fontSize="12" fontWeight="700" fill="#0f172a">
        Thông tin học sinh
      </text>

      {/* Field 1: Student code */}
      <text x="50" y="106" fontSize="10" fontWeight="600" fill="#475569">
        Mã số học sinh *
      </text>
      <rect x="50" y="112" width="212" height="30" rx="7" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.5" />
      <text x="62" y="131" fontSize="12" fontWeight="700" fill="#1e3a8a">
        12A1-01
      </text>
      <circle cx="250" cy="112" r="10" fill="#1d4ed8" />
      <text x="250" y="116" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
        1
      </text>

      {/* Field 2: Optional name */}
      <text x="50" y="160" fontSize="10" fontWeight="600" fill="#475569">
        Họ và tên (Tuỳ chọn)
      </text>
      <rect x="50" y="166" width="212" height="28" rx="7" fill="#ffffff" stroke="#cbd5e1" />
      <text x="62" y="184" fontSize="11" fill="#334155">
        Nguyễn Minh Duy
      </text>

      {/* Badge no password */}
      <rect x="50" y="206" width="150" height="20" rx="10" fill="#ecfdf5" stroke="#a7f3d0" />
      <text x="125" y="219" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#047857">
        ✓ Không cần tạo mật khẩu
      </text>

      {/* Right card: Camera 3-frame capture */}
      <rect x="294" y="62" width="312" height="178" rx="12" fill="#ffffff" stroke="#e2e8f0" />
      <rect x="310" y="76" width="280" height="118" rx="10" fill="#0f172a" />

      {/* Face guide corners */}
      <path d="M405 102 L405 90 L417 90 M483 90 L495 90 L495 102 M405 162 L405 174 L417 174 M483 174 L495 174 L495 162" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
      {/* Simple face icon */}
      <circle cx="450" cy="126" r="20" fill="#334155" stroke="#60a5fa" strokeWidth="2" />
      <path d="M424 166 C428 150 472 150 476 166" fill="#334155" stroke="#60a5fa" strokeWidth="2" />

      {/* 3-sample progress pill */}
      <rect x="386" y="170" width="128" height="18" rx="9" fill="#1e293b" stroke="#38bdf8" />
      <text x="450" y="182" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#e0f2fe">
        Lấy mẫu AI: 3 / 3 khung hình
      </text>
      <circle cx="576" cy="88" r="10" fill="#1d4ed8" />
      <text x="576" y="92" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
        2
      </text>

      {/* Submit button */}
      <rect x="310" y="202" width="280" height="28" rx="8" fill="#1d4ed8" />
      <text x="450" y="220" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
        Quét 3 mẫu &amp; Đăng ký (12A1-01)
      </text>
      <circle cx="582" cy="204" r="10" fill="#059669" />
      <text x="582" y="208" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
        3
      </text>
    </svg>
  );
}

export function KioskCheckinIllustration() {
  return (
    <svg
      viewBox="0 0 640 270"
      className="h-auto w-full rounded-xl border border-border bg-white"
      role="img"
      aria-label="Minh họa chế độ Kiosk cửa lớp tự động điểm danh"
    >
      <rect x="16" y="14" width="608" height="242" rx="14" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />

      {/* Mode tabs */}
      <rect x="34" y="30" width="356" height="32" rx="10" fill="#e2e8f0" />
      <rect x="38" y="34" width="174" height="24" rx="7" fill="#ffffff" />
      <text x="125" y="50" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#059669">
        ● Kiosk cửa lớp (Tự động)
      </text>
      <text x="300" y="50" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#64748b">
        Đăng nhập khuôn mặt
      </text>
      <circle cx="44" cy="30" r="10" fill="#059669" />
      <text x="44" y="34" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
        1
      </text>

      {/* Camera viewfinder */}
      <rect x="34" y="72" width="356" height="122" rx="12" fill="#0f172a" />
      <rect x="46" y="82" width="116" height="18" rx="9" fill="#064e3b" />
      <text x="104" y="94" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#6ee7b7">
        ● Tự động quét mỗi 2s
      </text>

      {/* Verified green scan frame */}
      <rect x="172" y="90" width="82" height="86" rx="12" fill="none" stroke="#10b981" strokeWidth="2.5" />
      <line x1="176" y1="132" x2="250" y2="132" stroke="#34d399" strokeWidth="2" />
      <circle cx="213" cy="126" r="18" fill="#1e293b" stroke="#6ee7b7" strokeWidth="1.8" />
      <path d="M192 162 C196 148 230 148 234 162" fill="#1e293b" stroke="#6ee7b7" strokeWidth="1.8" />

      {/* Sound chime badge */}
      <rect x="282" y="82" width="96" height="20" rx="10" fill="#1e293b" stroke="#34d399" />
      <text x="330" y="95" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#a7f3d0">
        ♪ Bíp! Xác nhận
      </text>

      {/* Success alert box */}
      <rect x="34" y="202" width="356" height="42" rx="10" fill="#ecfdf5" stroke="#6ee7b7" strokeWidth="1.5" />
      <text x="48" y="220" fontSize="11.5" fontWeight="700" fill="#065f46">
        ✓ Chào mừng Nguyễn Minh Duy (12A1-01)
      </text>
      <text x="48" y="235" fontSize="10" fill="#047857">
        Điểm danh thành công lúc 06:52:14 • Độ khớp AI 91.4%
      </text>
      <circle cx="384" cy="204" r="10" fill="#059669" />
      <text x="384" y="208" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
        2
      </text>

      {/* Right panel: Live Check-in Feed */}
      <rect x="406" y="30" width="200" height="214" rx="12" fill="#ffffff" stroke="#e2e8f0" />
      <text x="422" y="52" fontSize="11.5" fontWeight="700" fill="#0f172a">
        Vừa điểm danh trực tiếp
      </text>

      {[
        { y: 66, name: "Nguyễn Minh Duy", code: "12A1-01 • 06:52", pct: "91%" },
        { y: 112, name: "Trần Gia Bảo", code: "12A1-02 • 06:51", pct: "88%" },
        { y: 158, name: "Lê Ngọc Hân", code: "12A1-03 • 06:50", pct: "93%" },
      ].map((row) => (
        <g key={row.code}>
          <rect x="420" y={row.y} width="172" height="38" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
          <text x="430" y={row.y + 16} fontSize="10.5" fontWeight="700" fill="#0f172a">
            {row.name}
          </text>
          <text x="430" y={row.y + 30} fontSize="9.5" fill="#64748b">
            {row.code}
          </text>
          <rect x="548" y={row.y + 10} width="36" height="18" rx="9" fill="#dcfce7" />
          <text x="566" y={row.y + 22} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#15803d">
            {row.pct}
          </text>
        </g>
      ))}
      <circle cx="598" cy="36" r="10" fill="#1d4ed8" />
      <text x="598" y="40" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">
        3
      </text>
    </svg>
  );
}

export function AdminGuideIllustration() {
  return (
    <svg
      viewBox="0 0 640 270"
      className="h-auto w-full rounded-xl border border-border bg-white"
      role="img"
      aria-label="Minh họa bảng quản trị điểm danh và xuất CSV cho giáo viên"
    >
      <rect x="16" y="14" width="608" height="242" rx="14" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />

      {/* Top toolbar */}
      <rect x="32" y="28" width="576" height="40" rx="10" fill="#ffffff" stroke="#e2e8f0" />
      <text x="48" y="52" fontSize="12" fontWeight="700" fill="#0f172a">
        Quản trị điểm danh — THPT Cần Đước
      </text>

      {/* Date picker */}
      <rect x="330" y="36" width="112" height="24" rx="6" fill="#f8fafc" stroke="#cbd5e1" />
      <text x="386" y="52" textAnchor="middle" fontSize="10" fontWeight="600" fill="#334155">
        📅 2026-12-06
      </text>
      <circle cx="332" cy="34" r="9.5" fill="#1d4ed8" />
      <text x="332" y="38" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">
        1
      </text>

      {/* Export CSV button */}
      <rect x="454" y="36" width="84" height="24" rx="6" fill="#1d4ed8" />
      <text x="496" y="52" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">
        ⬇ Xuất CSV
      </text>
      <circle cx="536" cy="34" r="9.5" fill="#059669" />
      <text x="536" y="38" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">
        3
      </text>

      {/* Logout */}
      <rect x="546" y="36" width="52" height="24" rx="6" fill="#f1f5f9" stroke="#cbd5e1" />
      <text x="572" y="52" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#475569">
        Thoát
      </text>

      {/* 4 KPI cards */}
      {[
        { x: 32, label: "Tổng HS", val: "42", bg: "#ffffff", border: "#e2e8f0", text: "#0f172a" },
        { x: 180, label: "Có mặt", val: "40", bg: "#ecfdf5", border: "#a7f3d0", text: "#065f46" },
        { x: 328, label: "Chưa quét", val: "2", bg: "#fffbeb", border: "#fde68a", text: "#92400e" },
        { x: 476, label: "Chuyên cần", val: "95%", bg: "#eff6ff", border: "#bfdbfe", text: "#1e40af" },
      ].map((kpi) => (
        <g key={kpi.label}>
          <rect x={kpi.x} y="78" width="132" height="50" rx="10" fill={kpi.bg} stroke={kpi.border} />
          <text x={kpi.x + 12} y="95" fontSize="9.5" fontWeight="600" fill="#64748b">
            {kpi.label}
          </text>
          <text x={kpi.x + 12} y="118" fontSize="17" fontWeight="700" fill={kpi.text}>
            {kpi.val}
          </text>
        </g>
      ))}

      {/* Table with filter */}
      <rect x="32" y="138" width="576" height="106" rx="10" fill="#ffffff" stroke="#e2e8f0" />
      <rect x="44" y="148" width="150" height="22" rx="6" fill="#f8fafc" stroke="#cbd5e1" />
      <text x="54" y="162" fontSize="9.5" fill="#64748b">
        🔍 Tìm mã số hoặc tên...
      </text>
      <rect x="448" y="148" width="148" height="22" rx="6" fill="#f1f5f9" />
      <rect x="451" y="150" width="46" height="18" rx="4" fill="#ffffff" />
      <text x="474" y="162" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a">
        Tất cả
      </text>
      <text x="522" y="162" textAnchor="middle" fontSize="9" fill="#64748b">
        Có mặt
      </text>
      <text x="570" y="162" textAnchor="middle" fontSize="9" fill="#64748b">
        Vắng
      </text>
      <circle cx="446" cy="148" r="9.5" fill="#1d4ed8" />
      <text x="446" y="152" textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffff">
        2
      </text>

      {/* Sample rows */}
      <line x1="32" y1="178" x2="608" y2="178" stroke="#e2e8f0" />
      <text x="46" y="198" fontSize="10.5" fontWeight="700" fill="#0f172a">12A1-01</text>
      <text x="140" y="198" fontSize="10.5" fill="#475569">Nguyễn Minh Duy</text>
      <rect x="300" y="186" width="82" height="18" rx="9" fill="#dcfce7" />
      <text x="341" y="198" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#15803d">Đã điểm danh</text>
      <text x="424" y="198" fontSize="10.5" fill="#475569">06:52:14</text>
      <text x="520" y="198" fontSize="10.5" fill="#475569">91.4%</text>

      <line x1="32" y1="210" x2="608" y2="210" stroke="#f1f5f9" />
      <text x="46" y="230" fontSize="10.5" fontWeight="700" fill="#0f172a">12A1-08</text>
      <text x="140" y="230" fontSize="10.5" fill="#475569">Phạm Quốc Huy</text>
      <rect x="300" y="218" width="88" height="18" rx="9" fill="#fef3c7" />
      <text x="344" y="230" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#92400e">Chưa điểm danh</text>
      <text x="424" y="230" fontSize="10.5" fill="#94a3b8">—</text>
      <text x="520" y="230" fontSize="10.5" fill="#94a3b8">—</text>
    </svg>
  );
}
