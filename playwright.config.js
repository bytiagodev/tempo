import { defineConfig, devices } from '@playwright/test'
import { readLocalStack } from './e2e/support/localStack.js'

readLocalStack()

const desktopOnlySpecs = [
  'appointmentStatusRules.spec.js',
  'backofficeAccess.spec.js',
  'backofficeData.spec.js',
  'deskBookingRules.spec.js',
  'moveAppointmentRules.spec.js',
  'patientRules.spec.js',
  'servicesRules.spec.js',
  'timeOffRules.spec.js',
  'workingHoursRules.spec.js',
]

const host = '127.0.0.1'
const port = 4173
const siteUrl = `http://${host}:${port}`

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: siteUrl,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'phone-chromium',
      use: devices['Pixel 7'],
      testIgnore: desktopOnlySpecs,
    },
    {
      name: 'phone-webkit',
      use: devices['iPhone 15'],
      testMatch: ['booking.spec.js', 'missingScript.spec.js'],
    },
    {
      name: 'desktop-chromium',
      use: devices['Desktop Chrome'],
      testMatch: [
        ...desktopOnlySpecs,
        'agenda.spec.js',
        'appointmentPanel.spec.js',
        'newAppointment.spec.js',
        'moveAppointment.spec.js',
        'patientList.spec.js',
        'patientRecord.spec.js',
        'patientEditing.spec.js',
        'workingHours.spec.js',
        'timeOff.spec.js',
        'services.spec.js',
      ],
    },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --host ${host} --port ${port} --strictPort`,
    url: siteUrl,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
