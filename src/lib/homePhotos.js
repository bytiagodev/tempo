import kneeAssessment640 from '@/assets/home/knee-assessment-640.avif'
import kneeAssessment960 from '@/assets/home/knee-assessment-960.avif'
import kneeAssessment1440 from '@/assets/home/knee-assessment-1440.avif'
import kneeAssessment1920 from '@/assets/home/knee-assessment-1920.avif'
import kneeAssessmentFallback from '@/assets/home/knee-assessment-960.webp'
import kneeHands640 from '@/assets/home/knee-hands-640.avif'
import kneeHands960 from '@/assets/home/knee-hands-960.avif'
import kneeHands1440 from '@/assets/home/knee-hands-1440.avif'
import kneeHandsFallback from '@/assets/home/knee-hands-960.webp'
import floorExercise640 from '@/assets/home/floor-exercise-640.avif'
import floorExercise960 from '@/assets/home/floor-exercise-960.avif'
import floorExercise1440 from '@/assets/home/floor-exercise-1440.avif'
import floorExerciseFallback from '@/assets/home/floor-exercise-960.webp'
import backTreatment640 from '@/assets/home/back-treatment-640.avif'
import backTreatment960 from '@/assets/home/back-treatment-960.avif'
import backTreatment1440 from '@/assets/home/back-treatment-1440.avif'
import backTreatmentFallback from '@/assets/home/back-treatment-960.webp'

export const homePhotos = {
  kneeAssessment: {
    alt: 'Fisioterapeuta de farda azul segura a perna dobrada de um homem, com uma mão no joelho e outra no tornozelo',
    width: 960,
    height: 790,
    fallback: kneeAssessmentFallback,
    sources: [
      { url: kneeAssessment640, width: 640 },
      { url: kneeAssessment960, width: 960 },
      { url: kneeAssessment1440, width: 1440 },
      { url: kneeAssessment1920, width: 1920 },
    ],
  },
  kneeHands: {
    alt: 'Duas mãos seguram um joelho dobrado e sentem a articulação com os polegares',
    width: 960,
    height: 713,
    fallback: kneeHandsFallback,
    sources: [
      { url: kneeHands640, width: 640 },
      { url: kneeHands960, width: 960 },
      { url: kneeHands1440, width: 1440 },
    ],
  },
  floorExercise: {
    alt: 'Homem apoiado num joelho e numa mão estica o braço, com a fisioterapeuta a guiar a anca',
    width: 960,
    height: 701,
    fallback: floorExerciseFallback,
    sources: [
      { url: floorExercise640, width: 640 },
      { url: floorExercise960, width: 960 },
      { url: floorExercise1440, width: 1440 },
    ],
  },
  backTreatment: {
    alt: 'Mãos sobre as costas de uma mulher de cabelo branco, deitada de barriga para baixo',
    width: 960,
    height: 720,
    fallback: backTreatmentFallback,
    sources: [
      { url: backTreatment640, width: 640 },
      { url: backTreatment960, width: 960 },
      { url: backTreatment1440, width: 1440 },
    ],
  },
}
