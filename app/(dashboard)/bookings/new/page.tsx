'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Search, User, Car, CreditCard, Plus, AlertTriangle, CheckCircle, Loader2, ShieldAlert } from 'lucide-react'
import Link from 'next/link'
import { formatPKR, daysBetween } from '@/lib/utils'
import { useToast } from '@/hooks/useToast'

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Card', 'Cheque']
const FUEL_LEVELS = ['Full', '3/4', '1/2', '1/4', 'Empty']

export default function NewBookingPage() {
  const router = useRouter()
  const toast  = useToast()

  const [step, setStep] = useState<1|2|3>(1)

  // Customer
  const [custSearch,  setCustSearch]  = useState('')
  const [custResults, setCustResults] = useState<any[]>([])
  const [customer,    setCustomer]    = useState<any>(null)
  const [showNewCust, setShowNewCust] = useState(false)
  const [newCust,     setNewCust]     = useState({ fullName:'', cnic:'', phone:'', email:'', licenseNumber:'', licenseExpiry:'' })
  const [savingCust,  setSavingCust]  = useState(false)

  // Vehicle
  const [vehicleSearch, setVehicleSearch] = useState('')
  const [vehicles,      setVehicles]      = useState<any[]>([])
  const [vehicle,       setVehicle]       = useState<any>(null)
  const [startDate,     setStartDate]     = useState('')
  const [endDate,       setEndDate]       = useState('')
  const [availability,  setAvailability]  = useState<'idle'|'checking'|'available'|'conflict'>('idle')
  const [conflictMsg,   setConflictMsg]   = useState('')
  const [branches,      setBranches]      = useState<any[]>([])
  const [pickupBranchId,setPickupBranchId]= useState('')
  const [returnBranchId,setReturnBranchId]= useState('')

  // Payment
  const [notes,           setNotes]           = useState('')
  const [securityDeposit, setSecurityDeposit] = useState('')
  const [upfrontPayment,  setUpfrontPayment]  = useState('')
  const [paymentMethod,   setPaymentMethod]   = useState('Cash')
  const [fuelLevelOut,    setFuelLevelOut]    = useState('Full')
  const [submitting,      setSubmitting]      = useState(false)

  const totalDays   = startDate && endDate ? Math.max(1, daysBetween(startDate, endDate)) : 0
  const totalAmount = vehicle ? totalDays * Number(vehicle.dailyRate) : 0
  const remaining   = totalAmount - Number(upfrontPayment || 0)

  const licenseExpired    = customer && new Date(customer.licenseExpiry) < new Date()
  const licenseExpireSoon = customer && !licenseExpired && daysBetween(new Date(), customer.licenseExpiry) <= 30

  const searchCustomers = useCallback(async (q: string) => {
    if (!q || q.length < 2) { setCustResults([]); return }
    const r = await fetch(`/api/customers?search=${encodeURIComponent(q)}`)
    const d = await r.json()
    setCustResults(Array.isArray(d) ? d : [])
  }, [])

  useEffect(() => {
    const t = setTimeout(() => searchCustomers(custSearch), 300)
    return () => clearTimeout(t)
  }, [custSearch, searchCustomers])

  useEffect(() => {
    fetch('/api/vehicles?pageSize=100&status=Available')
      .then(r => r.json())
      .then(d => setVehicles(Array.isArray(d?.data) ? d.data : []))
  }, [])
  useEffect(()=>{fetch('/api/branches').then(r=>r.json()).then(data=>setBranches(Array.isArray(data?.data)?data.data.filter((item:any)=>item.isActive):[]))},[])

  const filteredVehicles = vehicles.filter(v =>
    !vehicleSearch ||
    `${v.make} ${v.model} ${v.registrationNumber}`.toLowerCase().includes(vehicleSearch.toLowerCase())
  )

  useEffect(() => {
    if (!vehicle || !startDate || !endDate) { setAvailability('idle'); return }
    setAvailability('checking')
    const params = new URLSearchParams({ vehicleId: vehicle.id, startDate, endDate })
    fetch(`/api/bookings/availability?${params}`)
      .then(r => r.json())
      .then(d => {
        if (d.available) { setAvailability('available'); setConflictMsg('') }
        else { setAvailability('conflict'); setConflictMsg(d.message || 'Vehicle not available') }
      })
      .catch(() => setAvailability('idle'))
  }, [vehicle, startDate, endDate])

  const saveNewCustomer = async () => {
    if (!newCust.fullName || !newCust.cnic || !newCust.phone || !newCust.licenseNumber || !newCust.licenseExpiry) {
      toast.error('Fill all required customer fields'); return
    }
    setSavingCust(true)
    const r = await fetch('/api/customers', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCust),
    })
    const d = await r.json()
    setSavingCust(false)
    if (r.ok) {
      setCustomer(d); setShowNewCust(false); setCustSearch(d.fullName)
      toast.success('Customer saved')
    } else toast.error(d.error || 'Failed to save customer')
  }

  const handleSubmit = async () => {
    if (!customer) { toast.error('Select a customer'); return }
    if (!vehicle)  { toast.error('Select a vehicle');  return }
    if (!startDate || !endDate) { toast.error('Select dates'); return }
    if (!pickupBranchId || !returnBranchId) { toast.error('Select pickup and return branches'); return }
    if (availability === 'conflict') { toast.error('Vehicle has a booking conflict'); return }
    setSubmitting(true)
    const r = await fetch('/api/bookings', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerId: customer.id, vehicleId: vehicle.id,
        startDate, endDate, pickupBranchId:Number(pickupBranchId), returnBranchId:Number(returnBranchId), notes,
        securityDeposit: securityDeposit ? Number(securityDeposit) : null,
        upfrontPayment:  upfrontPayment  ? Number(upfrontPayment)  : 0,
        paymentMethod, fuelLevelOut,
      }),
    })
    const d = await r.json()
    setSubmitting(false)
    if (r.ok) {
      toast.success('Booking created successfully!')
      router.push(`/bookings/${d.data.id}`)
    } else toast.error(d.error || 'Failed to create booking')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/bookings" className="p-2 hover:bg-gray-100 rounded-lg transition">
          <ArrowLeft className="w-5 h-5 text-gray-600"/>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">New Booking</h1>
          <p className="text-sm text-gray-500">Step {step} of 3</p>
        </div>
      </div>

      {/* Step progress */}
      <div className="flex items-center gap-2">
        {[['1','Customer'],['2','Vehicle'],['3','Payment']].map(([n, label], i) => (
          <div key={n} className="flex items-center gap-2 flex-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
              Number(n) < step ? 'bg-green-500 text-white'
              : Number(n) === step ? 'bg-blue-600 text-white'
              : 'bg-gray-200 text-gray-500'}`}>
              {Number(n) < step ? '✓' : n}
            </div>
            <span className={`text-sm font-medium hidden sm:block ${Number(n) === step ? 'text-blue-600' : 'text-gray-400'}`}>{label}</span>
            {i < 2 && <div className={`flex-1 h-0.5 ${Number(n) < step ? 'bg-green-300' : 'bg-gray-200'}`}/>}
          </div>
        ))}
      </div>

      {/* Step 1: Customer */}
      {step === 1 && (
        <div className="card space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <User className="w-5 h-5 text-blue-600"/>
            <h2 className="font-semibold text-gray-900">Select Customer</h2>
          </div>

          {licenseExpired && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
              <ShieldAlert className="w-4 h-4 flex-shrink-0"/>
              <span><strong>License Expired</strong> on {new Date(customer.licenseExpiry).toDateString()}</span>
            </div>
          )}
          {licenseExpireSoon && (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-lg px-4 py-3 text-sm">
              <AlertTriangle className="w-4 h-4 flex-shrink-0"/>
              <span>License expires in {daysBetween(new Date(), customer.licenseExpiry)} days</span>
            </div>
          )}
          {customer?.isBlacklisted && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-300 text-red-800 rounded-lg px-4 py-3 text-sm font-medium">
              <ShieldAlert className="w-4 h-4"/> ⚠ Customer is blacklisted: {customer.blacklistNote || 'No reason given'}
            </div>
          )}

          {!customer ? (
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
                <input
                  value={custSearch}
                  onChange={e => setCustSearch(e.target.value)}
                  placeholder="Search by name, CNIC, or phone..."
                  className="form-input pl-9"
                  autoComplete="off"
                />
              </div>
              {custResults.length > 0 && (
                <div className="border rounded-xl overflow-hidden shadow-sm">
                  {custResults.map(c => (
                    <button key={c.id} onClick={() => { setCustomer(c); setCustSearch('') }}
                      className="w-full text-left px-4 py-3 hover:bg-blue-50 transition border-b last:border-b-0">
                      <p className="font-medium text-gray-900">{c.fullName}</p>
                      <p className="text-xs text-gray-500">{c.phone} · {c.cnic}</p>
                    </button>
                  ))}
                </div>
              )}
              <div className="border-t pt-3">
                <button onClick={() => setShowNewCust(!showNewCust)}
                  className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                  <Plus className="w-4 h-4"/>
                  {showNewCust ? 'Cancel new customer' : 'Add new customer inline'}
                </button>
                {showNewCust && (
                  <div className="mt-3 p-4 bg-blue-50 rounded-xl border border-blue-100 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="form-label">Full Name *</label>
                        <input value={newCust.fullName} onChange={e => setNewCust(p => ({...p, fullName: e.target.value}))} className="form-input" placeholder="Muhammad Ali"/></div>
                      <div><label className="form-label">CNIC *</label>
                        <input value={newCust.cnic} onChange={e => setNewCust(p => ({...p, cnic: e.target.value}))} className="form-input" placeholder="42201-1234567-1"/></div>
                      <div><label className="form-label">Phone *</label>
                        <input value={newCust.phone} onChange={e => setNewCust(p => ({...p, phone: e.target.value}))} className="form-input" placeholder="03xx-xxxxxxx"/></div>
                      <div><label className="form-label">Email</label>
                        <input value={newCust.email} onChange={e => setNewCust(p => ({...p, email: e.target.value}))} className="form-input" placeholder="optional"/></div>
                      <div><label className="form-label">License No. *</label>
                        <input value={newCust.licenseNumber} onChange={e => setNewCust(p => ({...p, licenseNumber: e.target.value}))} className="form-input"/></div>
                      <div><label className="form-label">License Expiry *</label>
                        <input type="date" value={newCust.licenseExpiry} onChange={e => setNewCust(p => ({...p, licenseExpiry: e.target.value}))} className="form-input"/></div>
                    </div>
                    <button onClick={saveNewCustomer} disabled={savingCust} className="btn btn-primary w-full">
                      {savingCust ? 'Saving...' : 'Save Customer & Select'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 bg-green-50 border border-green-200 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-600 flex items-center justify-center text-white font-bold">
                  {customer.fullName?.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{customer.fullName}</p>
                  <p className="text-sm text-gray-500">{customer.phone} · {customer.cnic}</p>
                  <p className="text-xs text-gray-400">License: {customer.licenseNumber} · Expires {new Date(customer.licenseExpiry).toLocaleDateString()}</p>
                </div>
              </div>
              <button onClick={() => setCustomer(null)} className="text-sm text-red-500 hover:underline">Change</button>
            </div>
          )}

          <button onClick={() => setStep(2)} disabled={!customer} className="btn btn-primary w-full disabled:opacity-50">
            Continue to Vehicle →
          </button>
        </div>
      )}

      {/* Step 2: Vehicle + Dates */}
      {step === 2 && (
        <div className="card space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Car className="w-5 h-5 text-blue-600"/>
            <h2 className="font-semibold text-gray-900">Select Vehicle & Dates</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div><label className="form-label">Pickup Date *</label>
              <input type="date" value={startDate} min={new Date().toISOString().split('T')[0]}
                onChange={e => setStartDate(e.target.value)} className="form-input"/></div>
            <div><label className="form-label">Return Date *</label>
              <input type="date" value={endDate} min={startDate || new Date().toISOString().split('T')[0]}
                onChange={e => setEndDate(e.target.value)} className="form-input"/></div>
          </div>
          <div className="grid grid-cols-2 gap-4"><div><label className="form-label">Pickup Branch *</label><select value={pickupBranchId} onChange={e=>setPickupBranchId(e.target.value)} className="form-input"><option value="">Select branch</option>{branches.map(branch=><option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></div><div><label className="form-label">Return Branch *</label><select value={returnBranchId} onChange={e=>setReturnBranchId(e.target.value)} className="form-input"><option value="">Select branch</option>{branches.map(branch=><option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></div></div>

          <div>
            <label className="form-label">Search Vehicle</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
              <input
                value={vehicleSearch}
                onChange={e => setVehicleSearch(e.target.value)}
                placeholder="Toyota, Corolla, KHI-1234..."
                className="form-input pl-9"
                autoComplete="off"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
            {filteredVehicles.map(v => (
              <button key={v.id} onClick={() => setVehicle(v === vehicle ? null : v)}
                className={`text-left p-3 rounded-xl border-2 transition ${vehicle?.id === v.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <p className="font-semibold text-sm text-gray-900">{v.make} {v.model} {v.year}</p>
                <p className="text-xs text-gray-500">{v.registrationNumber} · {v.category}</p>
                <p className="text-sm font-bold text-blue-600 mt-1">{formatPKR(v.dailyRate)}/day</p>
              </button>
            ))}
            {filteredVehicles.length === 0 && (
              <p className="col-span-2 text-center text-sm text-gray-400 py-6">No available vehicles found</p>
            )}
          </div>

          {vehicle && startDate && endDate && (
            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium ${
              availability === 'available' ? 'bg-green-50 text-green-700 border border-green-200'
              : availability === 'conflict' ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-gray-50 text-gray-500 border border-gray-200'}`}>
              {availability === 'checking' && <Loader2 className="w-4 h-4 animate-spin"/>}
              {availability === 'available' && <CheckCircle className="w-4 h-4"/>}
              {availability === 'conflict'  && <AlertTriangle className="w-4 h-4"/>}
              {availability === 'checking'  && 'Checking availability...'}
              {availability === 'available' && `Available! ${totalDays} day(s) → ${formatPKR(totalAmount)}`}
              {availability === 'conflict'  && conflictMsg}
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="btn btn-secondary flex-1">← Back</button>
            <button onClick={() => setStep(3)} disabled={!vehicle || !startDate || !endDate || !pickupBranchId || !returnBranchId || availability === 'conflict'}
              className="btn btn-primary flex-1 disabled:opacity-50">
              Continue to Payment →
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Payment & Confirm */}
      {step === 3 && (
        <div className="card space-y-5">
          <div className="flex items-center gap-2 mb-1">
            <CreditCard className="w-5 h-5 text-blue-600"/>
            <h2 className="font-semibold text-gray-900">Payment & Confirmation</h2>
          </div>

          <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Customer</span><span className="font-medium">{customer?.fullName}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Vehicle</span><span className="font-medium">{vehicle?.make} {vehicle?.model} ({vehicle?.registrationNumber})</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Duration</span><span className="font-medium">{totalDays} day(s) — {new Date(startDate).toLocaleDateString()} → {new Date(endDate).toLocaleDateString()}</span></div>
            <div className="border-t pt-2 flex justify-between font-bold text-base"><span>Total</span><span className="text-blue-600">{formatPKR(totalAmount)}</span></div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div><label className="form-label">Security Deposit (PKR)</label>
              <input type="number" value={securityDeposit} onChange={e => setSecurityDeposit(e.target.value)}
                placeholder="0" className="form-input"/></div>
            <div><label className="form-label">Fuel Level at Pickup</label>
              <select value={fuelLevelOut} onChange={e => setFuelLevelOut(e.target.value)} className="form-input">
                {FUEL_LEVELS.map(f => <option key={f}>{f}</option>)}
              </select></div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold text-blue-800">Collect Payment Now</p>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="form-label">Amount Collected (PKR)</label>
                <input type="number" value={upfrontPayment} onChange={e => setUpfrontPayment(e.target.value)}
                  placeholder="0" max={totalAmount} className="form-input"/></div>
              <div><label className="form-label">Payment Method</label>
                <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} className="form-input">
                  {PAYMENT_METHODS.map(m => <option key={m}>{m}</option>)}
                </select></div>
            </div>
            {upfrontPayment && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Remaining balance</span>
                <span className={`font-bold ${remaining > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {remaining > 0 ? formatPKR(remaining) : 'Fully Paid ✓'}
                </span>
              </div>
            )}
          </div>

          <div><label className="form-label">Notes (optional)</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} className="form-input resize-none"/></div>

          <div className="flex gap-3">
            <button onClick={() => setStep(2)} className="btn btn-secondary flex-1">← Back</button>
            <button onClick={handleSubmit} disabled={submitting || availability === 'conflict'}
              className="btn btn-primary flex-1 disabled:opacity-50">
              {submitting ? <><Loader2 className="w-4 h-4 animate-spin"/>Creating...</> : '✓ Create Booking'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
