import { useId } from 'react'
import { useNavigate } from 'react-router'
import { Select } from '@/components/Select'

export function ListSelect({ label, choices, chosenValue, addressOf }) {
  const selectId = useId()
  const navigate = useNavigate()

  function choose(event) {
    navigate(addressOf(event.target.value), { preventScrollReset: true })
  }

  return (
    <>
      <label htmlFor={selectId} className="text-small font-bold">
        {label}
      </label>
      <Select
        id={selectId}
        density="backoffice"
        value={chosenValue}
        onChange={choose}
      >
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </Select>
    </>
  )
}
