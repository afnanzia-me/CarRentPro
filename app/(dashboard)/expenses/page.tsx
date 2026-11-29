'use client'

import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { useToast } from '@/hooks/useToast'
import { formatPKR, formatDate } from '@/lib/utils'
import { Plus, Receipt, TrendingDown } from 'lucide-react'

const CATEGORIES = ['Fuel','Maintenance','Insurance','Salary','Rent','Utilities','Other']
const CAT_COLORS: Record<string,string> = {
  Fuel:'bg-orange-100 text-orange-700', Maintenance:'bg-blue-100 text-blue-700',
  Insurance:'bg-purple-100 text-purple-700', Salary:'bg-green-100 text-green-700',
  Rent:'bg-red-100 text-red-700', Utilities:'bg-yellow-100 text-yellow-700',
  Other:'bg-gray-100 text-gray-700'
}

export default function ExpensesPage() {
  const toast = useToast()
  const [expenses, setExpenses] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ category:'Fuel', amount:'', description:'', date: new Date().toISOString().split('T')[0] })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [catFilter, setCatFilter] = useState('All')

  const fetchExpenses = useCallback(async () => {
    setIsLoading(true)
    const res = await fetch('/api/expenses?pageSize=50')
    const json = await res.json()
    setExpenses(json.data ?? [])
    setIsLoading(false)
  }, [])

  useEffect(() => { fetchExpenses() }, [fetchExpenses])

  const totalExpenses = expenses.reduce((s,e) => s + Number(e.amount), 0)
  const filtered = catFilter === 'All' ? expenses : expenses.filter(e => e.category === catFilter)

  const handleSubmit = async () => {
    setIsSubmitting(true)
    const res = await fetch('/api/expenses', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    })
    setIsSubmitting(false)
    if (res.ok) { toast.success('Expense recorded'); setShowModal(false); setForm({ category:'Fuel', amount:'', description:'', date: new Date().toISOString().split('T')[0] }); fetchExpenses() }
    else toast.error('Failed to save expense')
  }

  return (
    <div className="page-wrapper">
      <PageHeader title="Expenses" subtitle="Track all operational expenses"
        breadcrumbs={[{label:'Dashboard',href:'/dashboard'},{label:'Expenses'}]}
        actions={<button onClick={()=>setShowModal(true)} className="btn btn-primary"><Plus size={16}/>Add Expense</button>}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="kpi-card"><div className="kpi-icon bg-red-100"><TrendingDown size={22} className="text-red-600"/></div>
          <div><p className="text-xs text-gray-500">Total Expenses</p><p className="text-xl font-bold text-gray-900">{formatPKR(totalExpenses)}</p></div></div>
        {['Fuel','Maintenance','Salary'].map(cat => {
          const catTotal = expenses.filter(e=>e.category===cat).reduce((s,e)=>s+Number(e.amount),0)
          return <div key={cat} className="kpi-card"><div className={`kpi-icon ${CAT_COLORS[cat].replace('text-','bg-').split(' ')[0]}`}><Receipt size={22} className={CAT_COLORS[cat].split(' ')[1]}/></div>
            <div><p className="text-xs text-gray-500">{cat}</p><p className="text-lg font-bold text-gray-900">{formatPKR(catTotal)}</p></div></div>
        })}
      </div>

      {/* Category filter */}
      <div className="flex gap-2 flex-wrap mb-4">
        {['All',...CATEGORIES].map(c=>(
          <button key={c} onClick={()=>setCatFilter(c)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${catFilter===c?'bg-blue-600 text-white':'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{c}</button>
        ))}
      </div>

      {isLoading ? <LoadingSkeleton rows={8}/> : (
        <div className="card p-0 overflow-hidden">
          <table className="data-table">
            <thead><tr><th>Category</th><th>Description</th><th>Amount</th><th>Date</th></tr></thead>
            <tbody>
              {filtered.length===0
                ? <tr><td colSpan={4} className="text-center py-12 text-gray-400">No expenses found</td></tr>
                : filtered.map((e:any)=>(
                  <tr key={e.id}>
                    <td><span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${CAT_COLORS[e.category]??'bg-gray-100 text-gray-600'}`}>{e.category}</span></td>
                    <td className="text-sm text-gray-700">{e.description}</td>
                    <td className="font-bold text-red-600 text-sm">{formatPKR(Number(e.amount))}</td>
                    <td className="text-sm text-gray-500">{formatDate(e.date)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={()=>setShowModal(false)}/>
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 p-6 animate-fade-in">
            <h3 className="font-bold text-gray-900 text-lg mb-4">Add Expense</h3>
            <div className="space-y-4">
              <div><label className="form-label">Category</label>
                <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} className="form-input">
                  {CATEGORIES.map(c=><option key={c} value={c}>{c}</option>)}
                </select></div>
              <div><label className="form-label">Description *</label>
                <input value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} className="form-input" placeholder="e.g. Fuel for LHR-1234"/></div>
              <div><label className="form-label">Amount (PKR) *</label>
                <input type="number" value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} className="form-input" placeholder="0"/></div>
              <div><label className="form-label">Date *</label>
                <input type="date" value={form.date} onChange={e=>setForm(f=>({...f,date:e.target.value}))} className="form-input"/></div>
            </div>
            <div className="flex gap-3 mt-5 justify-end">
              <button onClick={()=>setShowModal(false)} className="btn btn-secondary">Cancel</button>
              <button onClick={handleSubmit} disabled={isSubmitting||!form.description||!form.amount} className="btn btn-primary">{isSubmitting?'Saving...':'Save Expense'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
