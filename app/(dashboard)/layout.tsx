import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { Navbar } from '@/components/layout/Navbar'
import { MobileNavigation } from '@/components/layout/MobileNavigation'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <MobileNavigation />
      <div className="md:ml-[240px] min-h-screen min-w-0 flex flex-col overflow-x-hidden">
        <Navbar />
        <main className="flex-1 pt-[80px] md:pt-[88px] p-3 md:px-6 md:pb-6 min-w-0 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}
