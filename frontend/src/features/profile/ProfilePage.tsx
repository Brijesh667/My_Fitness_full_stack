import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Camera, Loader2, LogOut, Trash2 } from 'lucide-react';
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

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const EQUIPMENT = [
  ['bodyweight', 'Bodyweight'],
  ['dumbbells', 'Dumbbells'],
  ['barbell', 'Barbell'],
  ['machines', 'Machines'],
  ['resistance_bands', 'Bands'],
  ['cardio_machine', 'Cardio machine']
] as const;

export default function ProfilePage() {
  const { data: user } = useMe();
  const updateProfile = useUpdateProfile();
  const { upload, remove } = useAvatarMutations();
  const logout = useLogout();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [journeyDetails, setJourneyDetails] = useState({
    activityLevel: 'moderately_active',
    workoutDaysPerWeek: 4,
    injuries: '',
    medicalConditions: '',
    equipment: [] as string[]
  });

  useEffect(() => {
    if (!user) return;
    setJourneyDetails({
      activityLevel: user.profile?.activityLevel ?? 'moderately_active',
      workoutDaysPerWeek: user.profile?.workoutDaysPerWeek ?? 4,
      injuries: (user.profile?.injuries ?? []).join(', '),
      medicalConditions: (user.profile?.medicalConditions ?? []).join(', '),
      equipment: user.profile?.equipment ?? []
    });
  }, [user]);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty }
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name ?? '',
      age: user?.profile?.age,
      gender: user?.profile?.gender,
      heightCm: user?.profile?.heightCm,
      weightKg: user?.profile?.weightKg,
      goal: user?.profile?.goal,
      experience: user?.profile?.experience,
      dietPreference: user?.profile?.dietPreference,
      allergiesText: user?.profile?.allergies?.join(', ') ?? ''
    }
  });

  if (!user) return null;

  const avatar = assetUrl(user.avatarUrl);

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
          toast.success('Profile saved.');
          reset(values);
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
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/[0.04] font-display text-3xl font-bold text-[#f7f2e8]">
                  {avatar ? (
                    <img src={avatar} alt={`${user.name}'s avatar`} className="h-full w-full object-cover" />
                  ) : (
                    initials(user.name)
                  )}
                </div>
                {upload.isPending ? (
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
                    <Loader2 className="h-6 w-6 animate-spin text-white" aria-label="Uploading" />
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
              <p className="text-center text-xs text-muted-foreground">JPG, PNG or WebP up to 2 MB.</p>
            </div>

            <div className="border-t pt-4">
              <Button variant="outline" className="w-full" onClick={onLogout} disabled={logout.isPending}>
                <LogOut className="h-4 w-4" /> Log out
              </Button>
            </div>
          </CardContent>
        </Card>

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

                <Field label="Experience" htmlFor="profile-experience" error={errors.experience?.message}>
                  <Select id="profile-experience" {...register('experience')}>
                    <option value="">Not set</option>
                    {Object.entries(EXPERIENCE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>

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
              </div>

              <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">Every field is optional.</p>
                <Button type="submit" disabled={updateProfile.isPending || !isDirty}>
                  {updateProfile.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Save changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl">Journey details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-white/35">
            Ye details plan aur suggestions ko personalised banati hain. Sab optional hain.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Activity level" htmlFor="journey-activity">
              <Select
                id="journey-activity"
                value={journeyDetails.activityLevel}
                onChange={(event) =>
                  setJourneyDetails((current) => ({ ...current, activityLevel: event.target.value }))
                }
              >
                <option value="sedentary">Sedentary</option>
                <option value="lightly_active">Lightly active</option>
                <option value="moderately_active">Moderately active</option>
                <option value="very_active">Very active</option>
                <option value="extremely_active">Extremely active</option>
              </Select>
            </Field>
            <Field label="Workout days / week" htmlFor="journey-days">
              <Input
                id="journey-days"
                type="number"
                min={1}
                max={7}
                value={journeyDetails.workoutDaysPerWeek}
                onChange={(event) =>
                  setJourneyDetails((current) => ({
                    ...current,
                    workoutDaysPerWeek: Number(event.target.value)
                  }))
                }
              />
            </Field>
            <Field label="Injuries" htmlFor="journey-injuries" hint="Comma separated">
              <Input
                id="journey-injuries"
                placeholder="lower back, knee"
                value={journeyDetails.injuries}
                onChange={(event) =>
                  setJourneyDetails((current) => ({ ...current, injuries: event.target.value }))
                }
              />
            </Field>
            <Field label="Medical conditions" htmlFor="journey-medical" hint="Comma separated">
              <Input
                id="journey-medical"
                placeholder="none"
                value={journeyDetails.medicalConditions}
                onChange={(event) =>
                  setJourneyDetails((current) => ({ ...current, medicalConditions: event.target.value }))
                }
              />
            </Field>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Available equipment</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {EQUIPMENT.map(([value, label]) => {
                const active = journeyDetails.equipment.includes(value);
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setJourneyDetails((current) => ({
                        ...current,
                        equipment: active
                          ? current.equipment.filter((item) => item !== value)
                          : [...current.equipment, value]
                      }))
                    }
                    className={`min-h-11 rounded-xl border px-3 text-sm font-medium ${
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

          <Button
            type="button"
            className="rounded-full"
            disabled={updateProfile.isPending}
            onClick={() =>
              updateProfile.mutate(
                {
                  profile: {
                    activityLevel: journeyDetails.activityLevel as never,
                    workoutDaysPerWeek: journeyDetails.workoutDaysPerWeek,
                    injuries: journeyDetails.injuries
                      .split(',')
                      .map((item) => item.trim())
                      .filter(Boolean),
                    medicalConditions: journeyDetails.medicalConditions
                      .split(',')
                      .map((item) => item.trim())
                      .filter(Boolean),
                    equipment: journeyDetails.equipment as never
                  }
                },
                {
                  onSuccess: () => toast.success('Journey details saved.'),
                  onError: (error) => toast.error(getApiError(error).message)
                }
              )
            }
          >
            {updateProfile.isPending ? 'Saving…' : 'Save journey details'}
          </Button>
        </CardContent>
      </Card>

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
