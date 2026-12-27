import { romeCalendarDate } from '../../features/attractions/bookingGuidance'
import { apiUrl } from './apiUrl'
import { fetchWhileWaking } from './fetchWhileWaking'

// The hosted backend can fall asleep while a page stays open. Waiting for a
// cheap read first means the write itself is sent once, to a server that is
// already awake, so one click can never create two trips.
// 写入前先用读取请求等后端醒来，写入请求本身只发送一次。
export async function wakeBackend() {
  const today = romeCalendarDate(new Date())
  const query = new URLSearchParams({
    stayStartDate: today,
    stayEndDate: today,
  })
  await fetchWhileWaking(apiUrl(`/api/v1/rome/booking-priorities?${query}`), {
    retryServerErrors: true,
  })
}
