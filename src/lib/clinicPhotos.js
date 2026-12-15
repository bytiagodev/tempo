import roomTreatment640 from '@/assets/clinic/room-treatment-640.avif'
import roomTreatment960 from '@/assets/clinic/room-treatment-960.avif'
import roomTreatment1440 from '@/assets/clinic/room-treatment-1440.avif'
import roomTreatment1920 from '@/assets/clinic/room-treatment-1920.avif'
import roomTreatmentFallback from '@/assets/clinic/room-treatment-960.webp'

export const clinicPhotos = {
  roomTreatment: {
    alt: 'Sala clara com uma maca azul, onde um homem deitado de lado levanta uma perna enquanto a fisioterapeuta lhe segura o tornozelo',
    width: 960,
    height: 640,
    fallback: roomTreatmentFallback,
    sources: [
      { url: roomTreatment640, width: 640 },
      { url: roomTreatment960, width: 960 },
      { url: roomTreatment1440, width: 1440 },
      { url: roomTreatment1920, width: 1920 },
    ],
  },
}
