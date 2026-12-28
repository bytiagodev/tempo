import { Select } from '@/components/Select'
import { timeChoices } from '@/lib/workingHours'

export function TimeSelect({ value, onChange, ...selectProps }) {
  const choices = timeChoices.includes(value)
    ? timeChoices
    : [value, ...timeChoices]

  return (
    <div className="w-24 sm:w-28">
      <Select
        density="backoffice"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...selectProps}
      >
        {choices.map((time) => (
          <option key={time} value={time}>
            {time}
          </option>
        ))}
      </Select>
    </div>
  )
}
