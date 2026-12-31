import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FormRow, Input } from '@/components/ui/Field';
import { useAuth } from '@/contexts/AuthContext';
import { errorMessage } from '@/services/errors';

interface LoginForm {
  identifier: string;
  password: string;
}
export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>();

  if (user) return <Navigate to="/documents" replace />;

  const redirectTo =
    (location.state as { from?: string } | null)?.from ?? '/documents';

  const handleLogin = async (values: LoginForm) => {
    setServerError(null);

    try {
      await login(values.identifier, values.password);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setServerError(errorMessage(error));
    }
  };

  return (
    <div className="bg-page flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-95">
        <div className="text-primary mb-6 flex flex-col items-center gap-2">
          <span className="bg-primary flex size-14 items-center justify-center rounded-2xl text-white">
            <FileText size={28} />
          </span>
          <h1 className="text-ink m-0 text-2xl font-semibold">Văn thư số</h1>
          <p className="text-ink-muted m-0 text-sm">
            Vui lòng đăng nhập để tiếp tục.
          </p>
        </div>

        <form
          onSubmit={handleSubmit(handleLogin)}
          noValidate
          className="border-line bg-surface rounded-lg border p-5 shadow-sm"
        >
          {serverError && (
            <div
              role="alert"
              className="rounded-ctl border-danger/30 bg-danger-soft text-danger mb-3 border px-3 py-2 text-sm"
            >
              {serverError}
            </div>
          )}
          <FormRow
            label="Tên đăng nhập hoặc email"
            htmlFor="identifier"
            error={errors.identifier?.message}
          >
            <Input
              id="identifier"
              autoComplete="username"
              autoFocus
              invalid={!!errors.identifier}
              {...register('identifier', {
                required: 'Nhập tên đăng nhập hoặc email.',
                validate: (value) =>
                  value.trim() !== '' || 'Nhập tên đăng nhập hoặc email.',
              })}
            />
          </FormRow>
          <FormRow
            label="Mật khẩu"
            htmlFor="password"
            error={errors.password?.message}
          >
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              invalid={!!errors.password}
              {...register('password', {
                required: 'Nhập mật khẩu.',
              })}
            />
          </FormRow>
          <Button
            type="submit"
            size="lg"
            className="mt-1 w-full"
            loading={isSubmitting}
          >
            Đăng nhập
          </Button>
        </form>

        <p className="text-ink-muted mt-4 text-center text-xs">
          Tài khoản demo: admin / admin123 (hoặc admin@gmail.com), vanthu1 /
          123456, vanthu3 / 123456 (đã khóa)
        </p>
      </div>
    </div>
  );
}
