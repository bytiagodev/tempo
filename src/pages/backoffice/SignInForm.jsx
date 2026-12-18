import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/Button'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { returnQueryName } from '@/lib/returnAddress'
import { signInSchema } from '@/lib/signInValidation'

export function SignInForm({ signIn, returnAddress = null }) {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  })
  const { errors } = formState

  return (
    <form
      noValidate
      onSubmit={handleSubmit((fields) =>
        signIn.send(
          returnAddress === null
            ? fields
            : { ...fields, [returnQueryName]: returnAddress },
        ),
      )}
      className="flex flex-col gap-4"
    >
      <Field label="Email" error={errors.email?.message}>
        <Input
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          {...register('email')}
        />
      </Field>
      <Field label="Palavra-passe" error={errors.password?.message}>
        <Input
          type="password"
          autoComplete="current-password"
          {...register('password')}
        />
      </Field>
      <Button
        type="submit"
        loading={signIn.isSending && signIn.sendingProfile === null}
        aria-disabled={signIn.isSending || undefined}
        loadingLabel="A entrar"
        className="mt-2 w-full sm:w-auto sm:self-start sm:px-10"
      >
        Entrar
      </Button>
    </form>
  )
}
