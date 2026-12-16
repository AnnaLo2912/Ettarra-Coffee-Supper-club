const guests = [
  ['Maya Patel','social','requested',18],
  ['Leo Vega','board','requested',12],
  ['Jamie Chen','master','waitlisted',6],
  ['Sam Brooks','board','confirmed',20],
  ['Robin Cole','social','confirmed',14]
]

export const sample = {
  tastings:[{_id:'SAMPLE-01',name:'Ira Shah',email:'ira@example.com',tastingId:'pour',packageName:'V60 origins',
    timeZone:'Asia/Kolkata',date:'2027-03-01',time:'19:00',guests:4,status:'requested'}],
  events:guests.map(([name,packageId,status,guests],i) => ({
    _id:'DEMO-10'+i, name, packageId, status, guests,
    email:name.split(' ')[0].toLowerCase()+'@example.com',
    date:'2027-02-'+(10+i), time:'19:00',timeZone:'Asia/Kolkata',
    items:[{id:'nitro',option:'No foam',quantity:guests}],
    drinksUSD:12*guests, notes:i ? '' : 'Please keep one table together for the birthday group.'
  })),
  members:['alex','jules','ravi','jordan'].map((name,i) => ({
    _id:name,email:name+'@example.com',joinedAt:'2026-12-'+(14-i)
  }))
}
