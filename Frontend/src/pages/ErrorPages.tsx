interface NoticeProps {
  code: string;
  title: string;
  text: string;
}

function Notice({ code, title, text }: NoticeProps) {
  return (
    <main className="bg-page flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="text-primary text-6xl font-semibold tracking-tight">
        {code}
      </span>
      <h1 className="m-0 text-xl font-semibold">{title}</h1>
      <p className="text-ink-muted m-0 max-w-sm">{text}</p>
    </main>
  );
}

export function ForbiddenPage() {
  return (
    <Notice
      code="403"
      title="Không có quyền truy cập"
      text="Tài khoản của bạn không được phép xem trang này."
    />
  );
}

export function NotFoundPage() {
  return (
    <Notice
      code="404"
      title="Không tìm thấy trang"
      text="Đường dẫn không tồn tại hoặc đã bị di chuyển."
    />
  );
}
