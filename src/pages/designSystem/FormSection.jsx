import { Checkbox } from '@/components/Checkbox'
import { Field } from '@/components/Field'
import { Input } from '@/components/Input'
import { Section } from '@/components/Section'
import { Select } from '@/components/Select'
import { Textarea } from '@/components/Textarea'
import { ShowcaseGroup } from '@/pages/designSystem/ShowcaseGroup'

export function FormSection() {
  return (
    <Section heading="Campos de formulário">
      <div className="flex flex-col gap-10">
        <ShowcaseGroup title="Público, 48 px">
          <div className="grid gap-6 md:grid-cols-2">
            <Field
              label="Nome completo"
              hint="Como consta no cartão de cidadão"
            >
              <Input />
            </Field>
            <Field
              label="Telefone"
              error="Indique um número de telefone válido."
            >
              <Input type="tel" />
            </Field>
            <Field label="Tipo de consulta" hint="Escolha a opção mais próxima">
              <Select defaultValue="">
                <option value="" disabled>
                  Escolha uma opção
                </option>
                <option>Primeira consulta</option>
                <option>Sessão de seguimento</option>
              </Select>
            </Field>
            <Field label="Código de acesso" hint="Indisponível neste momento">
              <Input disabled />
            </Field>
          </div>
          <Field label="Observações" hint="Opcional">
            <Textarea />
          </Field>
          <Field
            label="Motivo da consulta"
            error="Escreva o motivo da consulta."
          >
            <Textarea />
          </Field>
        </ShowcaseGroup>
        <ShowcaseGroup title="Backoffice, 40 px">
          <div className="grid gap-6 md:grid-cols-3">
            <Field label="Pesquisar paciente">
              <Input density="backoffice" />
            </Field>
            <Field label="Telefone" error="Indique um telefone.">
              <Input density="backoffice" type="tel" />
            </Field>
            <Field label="Serviço" hint="Só leitura">
              <Select density="backoffice" disabled>
                <option>Primeira consulta</option>
              </Select>
            </Field>
          </div>
        </ShowcaseGroup>
        <ShowcaseGroup title="Caixa de seleção">
          <div className="flex flex-col gap-2">
            <Checkbox label="Aceito receber lembretes por mensagem" />
            <Checkbox
              label="Aceito receber lembretes por mensagem"
              defaultChecked
            />
            <Checkbox
              label="Li e aceito as condições"
              error="Para continuar, aceite as condições."
            />
            <Checkbox label="Opção indisponível" disabled />
          </div>
        </ShowcaseGroup>
      </div>
    </Section>
  )
}
