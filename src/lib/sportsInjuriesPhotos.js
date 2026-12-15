import guidedExercise640 from '@/assets/sports-injuries/guided-exercise-640.avif'
import guidedExercise960 from '@/assets/sports-injuries/guided-exercise-960.avif'
import guidedExercise1440 from '@/assets/sports-injuries/guided-exercise-1440.avif'
import guidedExercise1920 from '@/assets/sports-injuries/guided-exercise-1920.avif'
import guidedExerciseFallback from '@/assets/sports-injuries/guided-exercise-960.webp'
import shoulderMobility640 from '@/assets/sports-injuries/shoulder-mobility-640.avif'
import shoulderMobility960 from '@/assets/sports-injuries/shoulder-mobility-960.avif'
import shoulderMobility1440 from '@/assets/sports-injuries/shoulder-mobility-1440.avif'
import shoulderMobilityFallback from '@/assets/sports-injuries/shoulder-mobility-960.webp'

export const sportsInjuriesPhotos = {
  guidedExercise: {
    alt: 'Homem de gatas estica um braço para a frente, com a fisioterapeuta de pé atrás dele a segurar-lhe o tronco',
    width: 960,
    height: 640,
    fallback: guidedExerciseFallback,
    sources: [
      { url: guidedExercise640, width: 640 },
      { url: guidedExercise960, width: 960 },
      { url: guidedExercise1440, width: 1440 },
      { url: guidedExercise1920, width: 1920 },
    ],
  },
  shoulderMobility: {
    alt: 'Fisioterapeuta segura o braço levantado de um homem inclinado para a frente, para lhe mover o ombro',
    width: 960,
    height: 727,
    fallback: shoulderMobilityFallback,
    sources: [
      { url: shoulderMobility640, width: 640 },
      { url: shoulderMobility960, width: 960 },
      { url: shoulderMobility1440, width: 1440 },
    ],
  },
}
