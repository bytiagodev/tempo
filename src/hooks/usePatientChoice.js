import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { patientFieldFor } from '@/lib/deskBooking'
import { newPatientSchema } from '@/lib/validation'

export function usePatientChoice() {
  const [choice, setChoice] = useState({ mode: 'search' })
  const newPatientForm = useForm({
    resolver: zodResolver(newPatientSchema),
    defaultValues: { fullName: '', phone: '', email: '' },
  })

  function create(searchText) {
    const field = patientFieldFor(searchText)

    if (newPatientForm.getValues(field) === '') {
      newPatientForm.setValue(field, searchText.trim())
    }
    setChoice({ mode: 'new' })
  }

  return {
    ...choice,
    newPatientForm,
    create,
    choose: (patient) =>
      setChoice({ mode: 'chosen', patient, takesFocus: true }),
    replaceWith: (patient) => setChoice({ mode: 'chosen', patient }),
    searchAgain: () => setChoice({ mode: 'search' }),
  }
}
