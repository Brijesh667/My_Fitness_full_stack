import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowRight, Check } from 'lucide-react';
import { Field } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { getApiError } from '@/lib/api';
import { signupSchema } from '@/lib/schemas/auth';
import { formatWait } from '@/lib/utils';
import { useSignup, useUpdateProfile } from './api';
import type { Profile } from '@/lib/types';

const inputClassName =
  'h-12 rounded-xl border-white/10 bg-white/[0.04] px-4 text-[#f7f2e8] placeholder:text-white/25 focus-visible:border-[#e11d2e] focus-visible:ring-[#e11d2e]/30';

const GENDERS = [
  ['male', 'Male'],
  ['female', 'Female'],
  ['other', 'Other']
] as const;

const ACTIVITY = [
  ['sedentary', 'Sedentary'],
  ['lightly_active', 'Lightly active'],
  ['moderately_active', 'Moderately active'],
  ['very_active', 'Very active'],
  ['extremely_active', 'Extremely active']
] as const;

const EQUIPMENT = [
  ['bodyweight', 'Bodyweight'],
  ['dumbbells', 'Dumbbells'],
  ['barbell', 'Barbell'],
  ['machines', 'Machines'],
  ['resistance_bands', 'Bands'],
  ['cardio_machine', 'Cardio machine']
] as const;

export default function SignupPage() {
  const navigate = useNavigate();
  const signup = useSignup();
  const updateProfile = useUpdateProfile();
  const [step, setStep] = useState(1);
  const [formError, setFormError] = useState<string | null>(null);
  const [values, setValues] = useState({
    name: '',
    gender: 'male' as 'male' | 'female' | 'other',
    email: '',
    phone: '',
    password: ''
  });
  const [profile, setProfile] = useState({
    age: '',
    heightCm: '',
    weightKg: '',
    activityLevel: 'moderately_active',
    dietPreference: 'veg',
    allergies: '',
    injuries: '',
    medicalConditions: '',
    equipment: [] as string[],
    workoutDaysPerWeek: '4'
  });

  const update = (patch: Partial<typeof values>) => setValues((current) => ({ ...current, ...patch }));

  const onSubmitStep1 = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const parsed = signupSchema.safeParse({
      ...values,
      email: values.email || undefined,
      phone: values.phone || undefined
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Please check your details.');
      return;
    }
    signup.mutate(parsed.data, {
      onSuccess: () => {
        toast.success('Account created. Ab optional details add karo.');
        setStep(2);
      },
      onError: (error) => {
        const apiError = getApiError(error);
        setFormError(
          apiError.status === 429
            ? `Too many attempts. Try again in ${formatWait(apiError.retryAfterSec ?? 60)}.`
            : apiError.message
        );
      }
    });
  };

  const saveOptional = () => {
    const payload: Record<string, unknown> = {
      ...(profile.age ? { age: Number(profile.age) } : {}),
      ...(profile.heightCm ? { heightCm: Number(profile.heightCm) } : {}),
      ...(profile.weightKg ? { weightKg: Number(profile.weightKg) } : {}),
      activityLevel: profile.activityLevel,
      dietPreference: profile.dietPreference,
      ...(profile.allergies ? { allergies: profile.allergies.split(',').map((item) => item.trim()).filter(Boolean) } : {}),
      ...(profile.injuries ? { injuries: profile.injuries.split(',').map((item) => item.trim()).filter(Boolean) } : {}),
      ...(profile.medicalConditions
        ? { medicalConditions: profile.medicalConditions.split(',').map((item) => item.trim()).filter(Boolean) }
        : {}),
      ...(profile.equipment.length ? { equipment: profile.equipment } : {}),
      ...(profile.workoutDaysPerWeek ? { workoutDaysPerWeek: Number(profile.workoutDaysPerWeek) } : {})
    };
    updateProfile.mutate(
      { profile: payload as Partial<Profile> },
      {
        onSuccess: () => navigate('/journey', { replace: true }),
        onError: (error) => toast.error(getApiError(error).message)
      }
    );
  };

  return (
    <div className="w-full max-w-md">
      <Link to="/" className="inline-flex items-baseline font-display text-2xl font-extrabold italic tracking-tight text-[#f7f2e8]">
        Fit<span className="text-[#e11d2e]">Zone</span>
      </Link>

      <h1 className="mt-8 font-display text-[clamp(2.6rem,5vw,3.4rem)] font-extrabold leading-[0.9] tracking-[-0.015em]">
        {step === 1 ? (
          <>
            Create your <span className="italic text-[#e11d2e]">account.</span>
          </>
        ) : (
          <>
            A little <span className="italic text-[#e11d2e]">more.</span>
          </>
        )}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-white/50">
        {step === 1
          ? 'Sirf basic details. Baaki sab optional hai.'
          : 'Ye details plan ko aapke liye better banati hain — abhi skip bhi kar sakte ho.'}
      </p>

      {step === 1 ? (
        <form onSubmit={onSubmitStep1} noValidate className="mt-7 space-y-4">
          {formError ? (
            <p role="alert" className="rounded-xl border border-[#e11d2e]/30 bg-[#e11d2e]/10 px-4 py-3 text-sm text-[#ff8a94]">
              {formError}
            </p>
          ) : null}

          <Field label="Name" htmlFor="name">
            <Input id="name" autoComplete="name" placeholder="Your name" className={inputClassName} value={values.name} onChange={(event) => update({ name: event.target.value })} />
          </Field>

          <div>
            <p className="mb-2 text-sm font-medium text-white/70">Gender</p>
            <div className="grid grid-cols-3 gap-2">
              {GENDERS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={values.gender === value}
                  onClick={() => update({ gender: value })}
                  className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-medium ${
                    values.gender === value
                      ? 'border-[#e11d2e]/60 bg-[#e11d2e]/10 text-[#f7f2e8]'
                      : 'border-white/10 bg-white/[0.02] text-white/50'
                  }`}
                >
                  {values.gender === value ? <Check className="size-3.5 text-[#e11d2e]" /> : null}
                  {label}
                </button>
              ))}
            </div>
          </div>

          <Field label="Email (optional)" htmlFor="email">
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" className={inputClassName} value={values.email} onChange={(event) => update({ email: event.target.value })} />
          </Field>
          <Field label="Mobile (optional)" htmlFor="phone">
            <Input id="phone" type="tel" autoComplete="tel" placeholder="+91 98765 43210" className={inputClassName} value={values.phone} onChange={(event) => update({ phone: event.target.value })} />
          </Field>
          <p className="-mt-1 text-[11px] text-white/30">Email ya mobile me se ek zaroori hai.</p>

          <Field label="Password" htmlFor="password" hint="8–64 characters, with a letter and a number.">
            <Input id="password" type="password" autoComplete="new-password" placeholder="Create a password" className={inputClassName} value={values.password} onChange={(event) => update({ password: event.target.value })} />
          </Field>

          <Button type="submit" disabled={signup.isPending} className="h-12 w-full rounded-full text-sm font-semibold">
            {signup.isPending ? 'Creating account…' : 'Continue'} <ArrowRight className="size-4" />
          </Button>
        </form>
      ) : (
        <div className="mt-7 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Age" htmlFor="age">
              <Input id="age" type="number" min={13} max={100} value={profile.age} onChange={(event) => setProfile((p) => ({ ...p, age: event.target.value }))} className={inputClassName} />
            </Field>
            <Field label="Height (cm)" htmlFor="height">
              <Input id="height" type="number" min={50} max={260} value={profile.heightCm} onChange={(event) => setProfile((p) => ({ ...p, heightCm: event.target.value }))} className={inputClassName} />
            </Field>
            <Field label="Current weight (kg)" htmlFor="weight">
              <Input id="weight" type="number" min={20} max={400} value={profile.weightKg} onChange={(event) => setProfile((p) => ({ ...p, weightKg: event.target.value }))} className={inputClassName} />
            </Field>
            <Field label="Workout days / week" htmlFor="days">
              <Input id="days" type="number" min={1} max={7} value={profile.workoutDaysPerWeek} onChange={(event) => setProfile((p) => ({ ...p, workoutDaysPerWeek: event.target.value }))} className={inputClassName} />
            </Field>
          </div>

          <Field label="Activity level" htmlFor="activity">
            <Select id="activity" value={profile.activityLevel} onChange={(event) => setProfile((p) => ({ ...p, activityLevel: event.target.value }))} className="h-12">
              {ACTIVITY.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          </Field>

          <Field label="Diet type" htmlFor="diet">
            <Select id="diet" value={profile.dietPreference} onChange={(event) => setProfile((p) => ({ ...p, dietPreference: event.target.value }))} className="h-12">
              <option value="veg">Vegetarian</option>
              <option value="non_veg">Non-vegetarian</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="vegan">Vegan</option>
            </Select>
          </Field>

          <Field label="Allergies (optional)" htmlFor="allergies">
            <Input id="allergies" placeholder="peanuts, dairy" value={profile.allergies} onChange={(event) => setProfile((p) => ({ ...p, allergies: event.target.value }))} className={inputClassName} />
          </Field>
          <Field label="Injuries (optional)" htmlFor="injuries">
            <Input id="injuries" placeholder="lower back, knee" value={profile.injuries} onChange={(event) => setProfile((p) => ({ ...p, injuries: event.target.value }))} className={inputClassName} />
          </Field>
          <Field label="Medical conditions (optional)" htmlFor="medical">
            <Input id="medical" placeholder="none" value={profile.medicalConditions} onChange={(event) => setProfile((p) => ({ ...p, medicalConditions: event.target.value }))} className={inputClassName} />
          </Field>

          <div>
            <p className="mb-2 text-sm font-medium text-white/70">Available equipment</p>
            <div className="grid grid-cols-2 gap-2">
              {EQUIPMENT.map(([value, label]) => {
                const active = profile.equipment.includes(value);
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setProfile((p) => ({
                        ...p,
                        equipment: active
                          ? p.equipment.filter((item) => item !== value)
                          : [...p.equipment, value]
                      }))
                    }
                    className={`min-h-11 rounded-xl border text-sm font-medium ${
                      active
                        ? 'border-[#e11d2e]/60 bg-[#e11d2e]/10 text-[#f7f2e8]'
                        : 'border-white/10 bg-white/[0.02] text-white/45'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Button type="button" className="h-12 w-full rounded-full" onClick={saveOptional} disabled={updateProfile.isPending}>
              {updateProfile.isPending ? 'Saving…' : 'Save & continue'}
            </Button>
            <Button type="button" variant="ghost" className="h-11 w-full rounded-full text-white/45" onClick={() => navigate('/journey', { replace: true })}>
              Skip for now
            </Button>
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-white/40">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[#e11d2e] hover:text-[#ff5a6b]">
          Sign in
        </Link>
      </p>
    </div>
  );
}
