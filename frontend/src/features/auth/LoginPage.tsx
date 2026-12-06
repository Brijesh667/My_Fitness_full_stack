import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Field } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { applyFieldErrors } from '@/lib/api';
import { loginSchema, type LoginValues } from '@/lib/schemas/auth';
import { formatWait } from '@/lib/utils';
import { useLogin } from './api';

const inputClassName =
  'h-12 rounded-xl border-white/10 bg-white/[0.04] px-4 text-[#f7f2e8] placeholder:text-white/25 focus-visible:border-[#e11d2e] focus-visible:ring-[#e11d2e]/30';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors }
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' }
  });

  const returnTo = (() => {
    const state = location.state as { from?: string } | null;
    const value = state?.from;
    return value?.startsWith('/') ? value : '/journey';
  })();

  const onSubmit = (values: LoginValues) => {
    setFormError(null);
    login.mutate(values, {
      onSuccess: () => {
        toast.success('Welcome back.');
        navigate(returnTo, { replace: true });
      },
      onError: (error) => {
        const apiError = applyFieldErrors(error, setError);
        setFormError(
          apiError.status === 429
            ? `Too many attempts. Try again in ${formatWait(apiError.retryAfterSec ?? 60)}.`
            : apiError.message
        );
      }
    });
  };

  return (
    <div className="w-full max-w-md">
      <Link
        to="/"
        className="inline-flex items-baseline font-display text-2xl font-extrabold italic tracking-tight text-[#f7f2e8]"
      >
        Fit<span className="text-[#e11d2e]">Zone</span>
      </Link>

      <h1 className="mt-8 font-display text-[clamp(2.8rem,5vw,3.6rem)] font-extrabold leading-[0.9] tracking-[-0.015em]">
        Welcome <span className="italic text-[#e11d2e]">back.</span>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-white/50">
        Sign in to continue your fitness journey.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-5">
        {formError ? (
          <p
            role="alert"
            className="rounded-xl border border-[#e11d2e]/30 bg-[#e11d2e]/10 px-4 py-3 text-sm text-[#ff8a94]"
          >
            {formError}
          </p>
        ) : null}

        <Field label="Email or mobile number" htmlFor="login-identifier" error={errors.identifier?.message}>
          <Input
            id="login-identifier"
            type="text"
            inputMode="email"
            autoComplete="username"
            placeholder="Email ya mobile number"
            aria-invalid={Boolean(errors.identifier)}
            className={inputClassName}
            {...register('identifier')}
          />
        </Field>

        <Field label="Password" htmlFor="login-password" error={errors.password?.message}>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            aria-invalid={Boolean(errors.password)}
            className={inputClassName}
            {...register('password')}
          />
        </Field>

        <Button
          type="submit"
          disabled={login.isPending}
          className="h-12 w-full rounded-full text-sm font-semibold"
        >
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-white/45">
        New to FitZone?{' '}
        <Link
          to="/signup"
          className="font-medium text-[#e11d2e] transition-colors hover:text-[#ff5a6b]"
        >
          Create account
        </Link>
      </p>
    </div>
  );
}
