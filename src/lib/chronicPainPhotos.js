import neckAssessment640 from '@/assets/chronic-pain/neck-assessment-640.avif'
import neckAssessment960 from '@/assets/chronic-pain/neck-assessment-960.avif'
import neckAssessment1440 from '@/assets/chronic-pain/neck-assessment-1440.avif'
import neckAssessment1920 from '@/assets/chronic-pain/neck-assessment-1920.avif'
import neckAssessmentFallback from '@/assets/chronic-pain/neck-assessment-960.webp'
import backHands640 from '@/assets/chronic-pain/back-hands-640.avif'
import backHands960 from '@/assets/chronic-pain/back-hands-960.avif'
import backHands1440 from '@/assets/chronic-pain/back-hands-1440.avif'
import backHands1920 from '@/assets/chronic-pain/back-hands-1920.avif'
import backHandsFallback from '@/assets/chronic-pain/back-hands-960.webp'

export const chronicPainPhotos = {
  neckAssessment: {
    alt: 'Fisioterapeuta de pé atrás de um homem sentado, com as mãos pousadas na base do pescoço dele',
    width: 960,
    height: 640,
    fallback: neckAssessmentFallback,
    sources: [
      { url: neckAssessment640, width: 640 },
      { url: neckAssessment960, width: 960 },
      { url: neckAssessment1440, width: 1440 },
      { url: neckAssessment1920, width: 1920 },
    ],
  },
  backHands: {
    alt: 'Mulher de cabelo branco deitada de barriga para baixo, com duas mãos pousadas nas costas',
    width: 960,
    height: 435,
    fallback: backHandsFallback,
    sources: [
      { url: backHands640, width: 640 },
      { url: backHands960, width: 960 },
      { url: backHands1440, width: 1440 },
      { url: backHands1920, width: 1920 },
    ],
  },
}
