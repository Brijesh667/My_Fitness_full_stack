import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Field } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { applyFieldErrors } from '@/lib/api';
import { signupSchema, type SignupValues } from '@/lib/schemas/auth';
import { formatWait } from '@/lib/utils';
import { useSignup } from './api';

const inputClassName =
  'h-12 rounded-xl border-white/10 bg-white/[0.04] px-4 text-[#f7f2e8] placeholder:text-white/25 focus-visible:border-[#e11d2e] focus-visible:ring-[#e11d2e]/30';

export default function SignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const signup = useSignup();
  const [formError, setFormError] = useState<string | null>(null);
  const nextParam = searchParams.get('next');
  const safeNext =
    nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/plan';
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors }
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '' }
  });

  const onSubmit = (values: SignupValues) => {
    setFormError(null);
    signup.mutate(values, {
      onSuccess: () => {
        toast.success(
          safeNext === '/journeys'
            ? 'Account created. Choose your journey next.'
            : 'Account created. Set your weekly plan next.'
        );
        navigate(safeNext, { replace: true });
      },
      onError: (error) => {
        const apiError = applyFieldErrors(error, setError);
        if (apiError.status === 429) {
          setFormError(
            `Too many attempts. Try again in ${formatWait(apiError.retryAfterSec ?? 60)}.`
          );
        } else {
          setFormError(apiError.fields ? null : apiError.message);
        }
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
        Create your <span className="italic text-[#e11d2e]">account.</span>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-white/50">
        Start with your name, email, and a password.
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

        <Field label="Name" htmlFor="name" error={errors.name?.message}>
          <Input
            id="name"
            autoComplete="name"
            placeholder="Your name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'name-error' : undefined}
            className={inputClassName}
            {...register('name')}
          />
        </Field>

        <Field label="Email address" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Enter your email address"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className={inputClassName}
            {...register('email')}
          />
        </Field>

        <Field
          label="Password"
          htmlFor="password"
          error={errors.password?.message}
          hint="8–64 characters, with at least one letter and one number."
        >
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="Create a password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'password-error' : undefined}
            className={inputClassName}
            {...register('password')}
          />
        </Field>

        <Button
          type="submit"
          disabled={signup.isPending}
          className="h-12 w-full rounded-full text-sm font-semibold"
        >
          {signup.isPending ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="mt-7 text-center text-sm text-white/45">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-[#e11d2e] transition-colors hover:text-[#ff5a6b]"
        >
          Sign in
        </Link>
      </p>

      <p className="mt-5 text-center text-[11px] leading-relaxed text-white/25">
        Your password is stored as a hash, never as plain text.
      </p>
    </div>
  );
}
