'use client'
import { useState, useEffect } from 'react'
import { Bell, Search, Menu } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { getInitials } from '@/lib/utils'

export function Navbar() {
  const { data: session, status } = useSession()
  const [notifications, setNotifications] = useState<any[]>([])
  const [notificationsLoading, setNotificationsLoading] = useState(true)
  const [notificationsError, setNotificationsError] = useState('')
  const [showNotifs, setShowNotifs] = useState(false)
  const [search, setSearch] = useState('')
  const role=(session?.user as any)?.role
  const searchPages:any={Customer:[['Vehicles','/customer/vehicles'],['New booking','/customer/bookings/new'],['My bookings','/customer/bookings'],['Payments','/customer/payments'],['Profile','/customer/profile']],Driver:[['Assignments','/driver/assignments'],['Schedule','/driver/schedule'],['Trip history','/driver/history'],['Incidents','/driver/incidents'],['Profile','/driver/profile']],Maintenance:[['Vehicles','/maintenance/vehicles'],['Repair requests','/maintenance/requests'],['Work orders','/maintenance/work-orders'],['Inspections','/maintenance/inspections'],['Parts','/maintenance/parts']],Admin:[['Vehicles','/vehicles'],['Bookings','/bookings'],['Customers','/customers'],['Drivers','/drivers'],['Payments','/payments'],['Reports','/reports/analytics']]}
  const matches=(searchPages[role]||searchPages.Admin).filter((x:any)=>x[0].toLowerCase().includes(search.toLowerCase()))

  useEffect(() => {
    if(status!=='authenticated'){setNotifications([]);setNotificationsLoading(false);return}
    setNotificationsLoading(true);setNotificationsError('')
    fetch('/api/notifications').then(async r=>{if(r.status===401)throw new Error('Session expired');if(!r.ok)throw new Error('Notifications unavailable');const j=await r.json();return Array.isArray(j?.data)?j.data:Array.isArray(j)?j:[]}).then(setNotifications).catch(e=>{setNotifications([]);setNotificationsError(e.message)}).finally(()=>setNotificationsLoading(false))
  }, [status])

  const unread = notifications.filter(n => !n.isRead).length

  return (
    <header className="fixed top-0 left-0 md:left-[240px] right-0 h-[64px] bg-white border-b border-gray-200 flex items-center justify-between px-3 md:px-6 z-40">
      <div className="flex items-center gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search permitted pages..."
            className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg w-44 sm:w-72 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50"
          />
          {search&&<div className="absolute top-11 left-0 w-72 bg-white border rounded-xl shadow-xl overflow-hidden">{matches.length?matches.map((x:any)=><a key={x[1]} href={x[1]} onClick={()=>setSearch('')} className="block px-4 py-3 text-sm hover:bg-blue-50">{x[0]}</a>):<p className="p-4 text-sm text-gray-500">No permitted pages found</p>}</div>}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Notifications */}
        <div className="relative">
          <button onClick={() => setShowNotifs(!showNotifs)}
            className="relative w-9 h-9 flex items-center justify-center rounded-lg hover:bg-gray-100 transition">
            <Bell className="w-5 h-5 text-gray-600" />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
          {showNotifs && (
            <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-lg border border-gray-200 z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b">
                <p className="font-semibold text-sm">Notifications</p>
                <button className="text-xs text-blue-600 hover:underline"
                  onClick={async () => { await fetch('/api/notifications', { method: 'PUT' }); setNotifications(n => n.map(x => ({ ...x, isRead: true }))) }}>
                  Mark all read
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y">
                {notificationsLoading ? <p className="text-center text-sm text-gray-400 py-8">Loading notifications…</p> : notificationsError ? <p className="text-center text-sm text-red-500 py-8">{notificationsError}</p> : notifications.length === 0 ? (
                  <p className="text-center text-sm text-gray-400 py-8">No notifications</p>
                ) : notifications.slice(0, 10).map(n => (
                  <div key={n.id} className={`px-4 py-3 text-sm ${!n.isRead ? 'bg-blue-50' : ''}`}>
                    <p className="font-medium text-gray-800">{n.title}</p>
                    <p className="text-gray-500 text-xs mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Avatar */}
        <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">
          {getInitials(session?.user?.name || 'U')}
        </div>
      </div>
    </header>
  )
}
