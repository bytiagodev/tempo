export const minutesBetweenStartTimes = 30
export const minimumNoticeMinutes = 120
export const bookingWindowDays = 28

export const onlineBookingRules = {
  minutesBetweenStartTimes,
  minimumNoticeMinutes,
  bookingWindowDays,
  startsFollowTheClock: false,
}

export const deskBookingRules = {
  minutesBetweenStartTimes: 15,
  minimumNoticeMinutes: 0,
  bookingWindowDays: 180,
  startsFollowTheClock: true,
}
