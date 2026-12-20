import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Camera, Compass, Loader2, LogOut, Plus, Trash2, X } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Field } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { getApiError } from '@/lib/api';
import {
  DIET_LABELS,
  EXPERIENCE_LABELS,
  GENDER_LABELS,
  GOAL_LABELS
} from '@/lib/dates';
import { profileFormSchema, type ProfileFormValues } from '@/lib/schemas/profile';
import { assetUrl, initials } from '@/lib/utils';
import { useAvatarMutations, useLogout, useMe, useUpdateProfile } from '@/features/auth/api';
import {
  useJourneyProfile,
  useJourneyState,
  useSaveJourneyProfile
} from '@/features/journeys/api';
import { JOURNEY_META } from '@/features/journeys/config';
import { CONDITION_OPTIONS } from '@/features/journeys/triage';
import { toggleMulti } from '@/features/journeys/onboarding/step-types';
import {
  ChipSelect,
  YesNoToggle
} from '@/features/journeys/components/wizard-shell';
import type { JourneyType } from '@/features/journeys/types';
import type { User } from '@/lib/types';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function baseValuesFromUser(user: User | undefined): ProfileFormValues {
  return {
    name: user?.name ?? '',
    age: user?.profile?.age,
    gender: user?.profile?.gender,
    heightCm: user?.profile?.heightCm,
    weightKg: user?.profile?.weightKg,
    goal: user?.profile?.goal,
    experience: user?.profile?.experience,
    dietPreference: user?.profile?.dietPreference,
    allergiesText: user?.profile?.allergies?.join(', ') ?? '',
    conditions: [],
    medicationsText: '',
    pregnancy: undefined,
    waistCm: undefined,
    availableFoods: [],
    budget: undefined,
    cookingTime: undefined
  };
}

function JourneyCard() {
  const navigate = useNavigate();
  const stateQuery = useJourneyState();
  const state = stateQuery.data;
  const activeGuided = state?.activeGuided ?? null;
  const gymActive = Boolean(state?.gymActive);
  const primary: JourneyType | null = activeGuided ?? (gymActive ? 'gym' : null);
  const record = primary ? state?.records[primary] : undefined;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-2xl">
          <Compass className="size-4 text-[#e11d2e]" aria-hidden="true" /> Journey
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {primary ? (
          <>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Active journey
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#f7f2e8]">
                {JOURNEY_META[primary].label}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/45">
                {primary === 'gym'
                  ? `Ongoing${record?.plan.splitLabel ? ` · ${record.plan.splitLabel}` : ''}`
                  : record
                    ? `Week ${record.week} of 3 · ${record.plan.overallGoal ?? 'Safe gradual change'} · ${
                        record.triage.level === 'yellow'
                          ? 'Clinician review'
                          : record.triage.level === 'red'
                            ? 'Urgent care'
                            : 'Green'
                      }`
                    : 'In progress'}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
              <Button
                className="rounded-full"
                onClick={() => navigate(JOURNEY_META[primary].dashboardPath)}
              >
                Go to dashboard
              </Button>
              {primary !== 'gym' ? (
                <Button
                  variant="outline"
                  className="rounded-full border-white/12 text-white/65 hover:bg-white/[0.05] hover:text-white"
                  onClick={() => navigate('/journeys')}
                >
                  Switch journey
                </Button>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">Abhi koi journey active nahi hai.</p>
            <Button className="w-full rounded-full" onClick={() => navigate('/journeys')}>
              Choose a journey
            </Button>
          </>
        )}
        <Link
          to="/journeys"
          className="inline-block text-xs font-medium text-[#e11d2e] transition-colors hover:text-[#ff5a6b]"
        >
          Open Journey Hub
        </Link>
      </CardContent>
    </Card>
  );
}

export default function ProfilePage() {
  const { data: user } = useMe();
  const journeyProfileQuery = useJourneyProfile();
  const saveJourneyProfile = useSaveJourneyProfile();
  const updateProfile = useUpdateProfile();
  const { upload, remove } = useAvatarMutations();
  const logout = useLogout();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [foodInput, setFoodInput] = useState('');
  const hydrated = useRef(false);

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    reset,
    formState: { errors, isDirty }
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: baseValuesFromUser(user)
  });

  useEffect(() => {
    if (hydrated.current || !journeyProfileQuery.isSuccess) return;
    hydrated.current = true;
    const jp = journeyProfileQuery.data;
    reset({
      ...baseValuesFromUser(user),
      conditions: jp?.conditions ?? [],
      medicationsText: jp?.medications ?? '',
      pregnancy: jp?.pregnancy || undefined,
      waistCm: jp?.waistCm,
      availableFoods: jp?.availableFoods ?? [],
      budget: jp?.budget || undefined,
      cookingTime: jp?.cookingTime || undefined
    });
  }, [journeyProfileQuery.isSuccess, journeyProfileQuery.data, reset, user]);

  if (!user) return null;

  const avatar = assetUrl(user.avatarUrl);
  const pending = updateProfile.isPending || saveJourneyProfile.isPending;
  const availableFoods = watch('availableFoods') ?? [];

  const onSubmit = (values: ProfileFormValues) => {
    updateProfile.mutate(
      {
        name: values.name,
        profile: {
          age: values.age,
          gender: values.gender,
          heightCm: values.heightCm,
          weightKg: values.weightKg,
          goal: values.goal,
          experience: values.experience,
          dietPreference: values.dietPreference,
          allergies: (values.allergiesText ?? '')
            .split(',')
            .map((value) => value.trim())
            .filter(Boolean)
            .slice(0, 10)
        }
      },
      {
        onSuccess: () => {
          saveJourneyProfile.mutate(
            {
              conditions: (values.conditions ?? []).filter((value) => value !== 'none'),
              medications: values.medicationsText ?? '',
              pregnancy: values.pregnancy ?? '',
              availableFoods: values.availableFoods ?? [],
              budget: values.budget ?? '',
              cookingTime: values.cookingTime ?? '',
              ...(values.waistCm !== undefined ? { waistCm: values.waistCm } : {})
            },
            {
              onSuccess: () => {
                toast.success('Profile saved.');
                reset(values);
              },
              onError: (error) => toast.error(getApiError(error).message)
            }
          );
        },
        onError: (error) => {
          const apiError = getApiError(error);
          if (apiError.fields) {
            for (const [key, message] of Object.entries(apiError.fields)) {
              setError(key.replace(/^profile\./, '') as keyof ProfileFormValues, {
                type: 'server',
                message
              });
            }
          } else {
            toast.error(apiError.message);
          }
        }
      }
    );
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!AVATAR_TYPES.includes(file.type)) {
      toast.error('Choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error('Image must be 2 MB or smaller.');
      return;
    }

    upload.mutate(file, {
      onSuccess: () => toast.success('Photo updated.'),
      onError: (error) => toast.error(getApiError(error).message)
    });
  };

  const onLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => {
        toast.success('Logged out.');
        navigate('/', { replace: true });
      }
    });
  };

  const addFood = () => {
    const value = foodInput.trim().slice(0, 30);
    if (!value) return;
    if (availableFoods.some((food) => food.toLowerCase() === value.toLowerCase())) {
      setFoodInput('');
      return;
    }
    if (availableFoods.length >= 30) {
      toast.error('Maximum 30 foods.');
      return;
    }
    setValue('availableFoods', [...availableFoods, value], { shouldDirty: true });
    setFoodInput('');
  };

  const removeFood = (food: string) => {
    setValue(
      'availableFoods',
      availableFoods.filter((item) => item !== food),
      { shouldDirty: true }
    );
  };

  return (
    <div className="container-page space-y-4 py-4 sm:py-6">
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0c] p-6 sm:p-8">
        <div
          className="pointer-events-none absolute -right-28 -top-28 size-[22rem] rounded-full bg-[#e11d2e]/10 blur-[110px]"
          aria-hidden="true"
        />
        <div className="relative">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/35">
            Account settings
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.8rem,5vw,4rem)] font-extrabold leading-[0.9] tracking-[-0.015em] text-[#f7f2e8]">
            Your <span className="italic text-[#e11d2e]">profile.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/45">
            Keep your details current so your plan and diet stay tuned to you.
          </p>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="font-display text-2xl">Account</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col items-center text-center">
                <div className="relative">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/[0.04] font-display text-3xl font-bold text-[#f7f2e8]">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt={`${user.name}'s avatar`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      initials(user.name)
                    )}
                  </div>
                  {upload.isPending ? (
                    <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
                      <Loader2
                        className="h-6 w-6 animate-spin text-white"
                        aria-label="Uploading"
                      />
                    </div>
                  ) : null}
                </div>
                <p className="mt-3 font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>

              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={onFileChange}
              />
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  onClick={() => fileInput.current?.click()}
                  disabled={upload.isPending}
                >
                  <Camera className="h-4 w-4" /> Upload photo
                </Button>
                {user.avatarUrl ? (
                  <Button
                    variant="ghost"
                    className="text-destructive hover:bg-destructive/10"
                    onClick={() => setConfirmRemove(true)}
                    disabled={remove.isPending}
                  >
                    <Trash2 className="h-4 w-4" /> Remove photo
                  </Button>
                ) : null}
                <p className="text-center text-xs text-muted-foreground">
                  JPG, PNG or WebP up to 2 MB.
                </p>
              </div>

              <div className="border-t pt-4">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={onLogout}
                  disabled={logout.isPending}
                >
                  <LogOut className="h-4 w-4" /> Log out
                </Button>
              </div>
            </CardContent>
          </Card>

          <JourneyCard />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl">Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" htmlFor="profile-name" error={errors.name?.message}>
                  <Input id="profile-name" autoComplete="name" {...register('name')} />
                </Field>

                <Field label="Age" htmlFor="profile-age" error={errors.age?.message}>
                  <Input
                    id="profile-age"
                    type="number"
                    inputMode="numeric"
                    min={13}
                    max={100}
                    placeholder="e.g. 28"
                    {...register('age')}
                  />
                </Field>

                <Field label="Gender" htmlFor="profile-gender" error={errors.gender?.message}>
                  <Select id="profile-gender" {...register('gender')}>
                    <option value="">Not set</option>
                    {Object.entries(GENDER_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Goal" htmlFor="profile-goal" error={errors.goal?.message}>
                  <Select id="profile-goal" {...register('goal')}>
                    <option value="">Not set</option>
                    {Object.entries(GOAL_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Height (cm)" htmlFor="profile-height" error={errors.heightCm?.message}>
                  <Input
                    id="profile-height"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min={50}
                    max={260}
                    placeholder="e.g. 174"
                    {...register('heightCm')}
                  />
                </Field>

                <Field label="Weight (kg)" htmlFor="profile-weight" error={errors.weightKg?.message}>
                  <Input
                    id="profile-weight"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    min={20}
                    max={400}
                    placeholder="e.g. 72.5"
                    {...register('weightKg')}
                  />
                </Field>

                <Field
                  label="Experience"
                  htmlFor="profile-experience"
                  error={errors.experience?.message}
                >
                  <Select id="profile-experience" {...register('experience')}>
                    <option value="">Not set</option>
                    {Object.entries(EXPERIENCE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <section id="health" className="scroll-mt-24 space-y-4 border-t pt-5">
                <div>
                  <h2 className="font-display text-xl font-bold">Health</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Ye details sirf plan personalization aur safety ke liye hain; doctor ki advice
                    replace nahi karti. Ye health details is device par save hoti hain.
                  </p>
                </div>

                <div>
                  <p className="mb-1.5 text-sm font-medium">Conditions</p>
                  <Controller
                    control={control}
                    name="conditions"
                    render={({ field }) => (
                      <ChipSelect
                        options={CONDITION_OPTIONS}
                        selected={field.value?.length ? field.value : ['none']}
                        onToggle={(value) => field.onChange(toggleMulti(field.value, value))}
                        label="Conditions"
                      />
                    )}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Medications / supplements"
                    htmlFor="profile-medications"
                    error={errors.medicationsText?.message}
                    hint="Optional — prescribed, OTC ya herbal"
                  >
                    <Input
                      id="profile-medications"
                      placeholder="e.g. Metformin, vitamin D"
                      maxLength={300}
                      {...register('medicationsText')}
                    />
                  </Field>

                  <Field
                    label="Pregnancy / breastfeeding"
                    htmlFor="profile-pregnancy"
                    error={errors.pregnancy?.message}
                  >
                    <Controller
                      control={control}
                      name="pregnancy"
                      render={({ field }) => (
                        <YesNoToggle
                          value={field.value}
                          onChange={(value) => field.onChange(value)}
                        />
                      )}
                    />
                  </Field>

                  <Field
                    label="Waist (cm)"
                    htmlFor="profile-waist"
                    error={errors.waistCm?.message}
                    hint="Optional — weekly review / progress me dikhta hai"
                  >
                    <Input
                      id="profile-waist"
                      type="number"
                      inputMode="decimal"
                      min={40}
                      max={200}
                      step="0.1"
                      placeholder="e.g. 86"
                      {...register('waistCm')}
                    />
                  </Field>
                </div>
              </section>

              <section className="space-y-4 border-t pt-5">
                <div>
                  <h2 className="font-display text-xl font-bold">Food</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Diet preference, allergies, ghar me available foods, budget aur cooking time.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Diet preference"
                    htmlFor="profile-diet"
                    error={errors.dietPreference?.message}
                  >
                    <Select id="profile-diet" {...register('dietPreference')}>
                      <option value="">Not set</option>
                      {Object.entries(DIET_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field
                    label="Allergies"
                    htmlFor="profile-allergies"
                    error={errors.allergiesText?.message}
                    hint="Comma separated; used to keep assistant suggestions safe."
                  >
                    <Input
                      id="profile-allergies"
                      placeholder="peanuts, dairy"
                      maxLength={300}
                      {...register('allergiesText')}
                    />
                  </Field>

                  <Field
                    label="Budget"
                    htmlFor="profile-budget"
                    error={errors.budget?.message}
                  >
                    <Select id="profile-budget" {...register('budget')}>
                      <option value="">Not set</option>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </Select>
                  </Field>

                  <Field
                    label="Cooking time"
                    htmlFor="profile-cooking"
                    error={errors.cookingTime?.message}
                  >
                    <Select id="profile-cooking" {...register('cookingTime')}>
                      <option value="">Not set</option>
                      <option value="under_15">Under 15 min</option>
                      <option value="15_30">15–30 min</option>
                      <option value="over_30">30+ min</option>
                    </Select>
                  </Field>
                </div>

                <div>
                  <p className="mb-1.5 text-sm font-medium">Available foods</p>
                  <p className="mb-2 text-xs text-muted-foreground">
                    Ghar me kya kya milta hai — chips ki tarah add karein.
                  </p>
                  {availableFoods.length ? (
                    <div className="mb-2 flex flex-wrap gap-2">
                      {availableFoods.map((food) => (
                        <span
                          key={food}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#e11d2e]/30 bg-[#e11d2e]/10 px-3 py-1 text-xs font-medium text-[#e11d2e]"
                        >
                          {food}
                          <button
                            type="button"
                            aria-label={`Remove ${food}`}
                            onClick={() => removeFood(food)}
                            className="rounded-full p-0.5 transition-colors hover:bg-[#e11d2e]/20"
                          >
                            <X className="size-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="flex gap-2">
                    <Input
                      value={foodInput}
                      onChange={(event) => setFoodInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          addFood();
                        }
                      }}
                      maxLength={30}
                      placeholder="e.g. dal, paneer, oats, eggs"
                      aria-label="Add available food"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="shrink-0 rounded-xl"
                      onClick={addFood}
                      disabled={!foodInput.trim() || availableFoods.length >= 30}
                    >
                      <Plus className="h-4 w-4" /> Add
                    </Button>
                  </div>
                </div>
              </section>

              <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">Every field is optional.</p>
                <Button type="submit" disabled={pending || !isDirty}>
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Save changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title="Remove profile photo?"
        description="Your avatar will be deleted and replaced with your initials."
        confirmLabel="Remove photo"
        destructive
        pending={remove.isPending}
        onConfirm={() => {
          remove.mutate(undefined, {
            onSuccess: () => {
              setConfirmRemove(false);
              toast.success('Photo removed.');
            },
            onError: (error) => toast.error(getApiError(error).message)
          });
        }}
      />
    </div>
  );
}
