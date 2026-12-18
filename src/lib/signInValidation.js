import { z } from 'zod'

export const signInSchema = z.object({
  email: z.string().trim().min(1, 'Escreva o seu email.'),
  password: z.string().min(1, 'Escreva a palavra-passe.'),
})
