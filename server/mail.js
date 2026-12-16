const messages = {
  requested:'Request received. Your time is pending club approval.',
  confirmed:'Your booking is confirmed.',
  waitlisted:'You are on the waitlist. Your time is not confirmed yet.',
  declined:'We cannot accommodate this request.'
}

export function createMailer({key=process.env.RESEND_API_KEY,from=process.env.EMAIL_FROM,send=fetch}={}) {
  return async booking => {
    if (!key || !from) return 'unconfigured'
    const kind = booking.tastingId ? 'Private tasting' : 'Event'
    const location = booking.timeZone === 'Asia/Kolkata' ? 'IST · Bandra West, Mumbai' : 'ET'
    const text = [
      messages[booking.status], '',
      booking.packageName || kind,
      booking.date + ' · ' + booking.time + ' ' + location,
      'Guests: ' + booking.guests,
      'Reference: ' + booking._id,
      '', 'Ettara Coffee Super Club'
    ].join('\n')
    try {
      const response = await send('https://api.resend.com/emails',{
        method:'POST',signal:AbortSignal.timeout(6000),
        headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',
          'Idempotency-Key':[booking._id,booking.status,booking.updatedAt?.getTime() || 'new'].join('/')},
        body:JSON.stringify({from,to:[booking.email],subject:'Ettara · '+kind+' '+booking.status,text})
      })
      return response.ok ? 'accepted' : 'failed'
    } catch {
      return 'failed'
    }
  }
}
