import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { Building2, CreditCard, FileText, LayoutDashboard, LogOut, Menu, Receipt, Settings, Users, X } from 'lucide-react'
import './App.css'

const API = '/api'
const fmt = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0)

async function api(path, options = {}) {
  const token = localStorage.getItem('tax_token')
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers }
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message || 'Request failed')
  return data
}

function Brand() {
  return <Link className="brand" to="/"><div className="brand-mark"><Building2 size={24}/></div><div><strong>Digital Tax Portal</strong><small>House Tax Management</small></div></Link>
}

function PublicNav() {
  return <nav className="public-nav"><Brand/><div className="nav-links"><Link to="/">Home</Link><a href="/#services">Services</a><a href="/#awareness">Awareness</a><Link to="/login">User Login</Link><Link to="/admin-login">Admin Login</Link><Link className="btn btn-primary btn-small" to="/register">Register</Link></div></nav>
}

function Home() {
  return <><PublicNav/><main>
    <section className="hero"><div className="hero-content"><span className="eyebrow">Official Digital Services</span><h1>Pay Your House Tax Online – <em>Fast, Secure and Convenient</em></h1><p>Manage property taxes, make verified online payments, and download receipts anytime, anywhere.</p><div className="hero-actions"><Link className="btn btn-primary" to="/login">Login Now</Link><Link className="btn btn-outline" to="/register">Register Now</Link></div></div><div className="hero-panel"><div className="hero-panel-head"><span>Quick Tax Payment</span><CreditCard/></div><div className="tax-summary"><div><small>Assessment Year</small><strong>2026 - 2027</strong></div><div><small>Digital receipts</small><strong>Instant PDF</strong></div></div><Link className="btn btn-light" to="/login">Pay House Tax</Link></div></section>
    <section className="services" id="services"><div className="section-head"><span>Our Services</span><h2>Simple, transparent tax services</h2></div><div className="service-grid">{[['01','Property Registration','Register properties and submit details for administrative verification.'],['02','Online Tax Payment','View dues and complete payments through secure sandbox gateway.'],['03','Instant Receipts','Download professional PDF receipts linked to verified transactions.'],['04','Compliance Tracking','Track tax status, deadlines, payment history and notices.']].map(([n,t,d])=><article key={n}><b>{n}</b><h3>{t}</h3><p>{d}</p></article>)}</div></section>
    <section className="awareness" id="awareness"><div><span>Tax Awareness</span><h2>Pay on time. Build stronger communities.</h2></div><p>Online payments help maintain accurate records, reduce delays, and support better civic services. Penalties may apply for late payments.</p></section>
  </main></>
}

function AuthPage({ mode }) {
  const [form,setForm]=useState({name:'',email:'',password:'',confirmPassword:'',mobile:'',address:''})
  const [error,setError]=useState(''); const [loading,setLoading]=useState(false); const navigate=useNavigate()
  const register=mode==='register'
  const adminLogin=mode==='admin'
  const submit=async e=>{
    e.preventDefault();setError('');setLoading(true)
    if(register&&form.password!==form.confirmPassword){setError('Passwords do not match');setLoading(false);return}
    try{
      const endpoint=adminLogin?'/auth/admin/login':register?'/auth/register':'/auth/login'
      const data=await api(endpoint,{method:'POST',body:JSON.stringify(form)})
      localStorage.setItem('tax_token',data.token)
      localStorage.setItem('tax_user',JSON.stringify(data.user))
      navigate(data.user.role==='admin'?'/admin':'/dashboard')
    }
    catch(err){setError(err.message)}finally{setLoading(false)}
  }
  return <div className="auth-wrap"><PublicNav/><div className="auth-card"><div className="auth-icon"><Building2/></div><h1>{register?'Create your account':adminLogin?'Administrator Login':'Welcome back'}</h1><p>{register?'Register to manage property taxes digitally.':adminLogin?'Secure access to the municipal administration panel.':'Sign in to your tax portal.'}</p>{error&&<div className="alert">{error}</div>}<form onSubmit={submit}>
    {register&&<label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>}
    <label>Email address<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
    {register&&<><label>Mobile number<input required value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})}/></label><label>Address<textarea required value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label></>}
    <label>Password<input type="password" required minLength={6} value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>
    {register&&<label>Confirm password<input type="password" required value={form.confirmPassword} onChange={e=>setForm({...form,confirmPassword:e.target.value})}/></label>}
    <button className="btn btn-primary" disabled={loading}>{loading?'Please wait...':register?'Create Account':'Login'}</button>
  </form>{!adminLogin&&<p className="auth-switch">{register?'Already registered?':'New citizen?'} <Link to={register?'/login':'/register'}>{register?'Login':'Register now'}</Link></p>}</div></div>
}

function Shell({admin=false,children}) {
  const [open,setOpen]=useState(false); const navigate=useNavigate(); const user=JSON.parse(localStorage.getItem('tax_user')||'{}')
  const logout=()=>{localStorage.clear();navigate('/')}
  const items=admin?[['Dashboard','/admin',LayoutDashboard],['Users','/admin/users',Users],['Properties','/admin/properties',Building2],['Tax Records','/admin/taxes',Receipt],['Payments','/admin/payments',CreditCard],['Reports','/admin/reports',FileText],['System','/admin/settings',Settings]]:[['Dashboard','/dashboard',LayoutDashboard],['My Property','/property',Building2],['Tax Details','/taxes',Receipt],['Pay House Tax','/pay',CreditCard],['Payment History','/history',FileText],['Receipts','/receipts',Receipt]]
  return <div className="app-shell"><aside className={open?'sidebar open':'sidebar'}><div className="side-brand"><Brand/><button className="close" onClick={()=>setOpen(false)}><X/></button></div><nav>{items.map(([label,path,Icon])=><Link key={path} to={path}><Icon size={18}/>{label}</Link>)}</nav><button className="logout" onClick={logout}><LogOut size={18}/>Logout</button></aside><div className="main-area"><header><button className="menu" onClick={()=>setOpen(true)}><Menu/></button><div><small>{admin?'Administrator':'Citizen Portal'}</small><strong>{user.name||(admin?'System Admin':'User')}</strong></div></header><main className="content">{children}</main></div></div>
}

function Protected({admin=false,children}) {
  const token=localStorage.getItem('tax_token'); const user=JSON.parse(localStorage.getItem('tax_user')||'{}')
  if(!token)return <Navigate to="/login"/>
  if(admin&&user.role!=='admin')return <Navigate to="/dashboard"/>
  return <Shell admin={admin}>{children}</Shell>
}

function StatCard({label,value,icon:Icon,color='blue'}){return <article className="stat-card"><div className={`stat-icon ${color}`}><Icon/></div><div><small>{label}</small><strong>{value}</strong></div></article>}

function Dashboard({admin=false}) {
  const [data,setData]=useState(null); const [error,setError]=useState('')
  useEffect(()=>{api(admin?'/admin/dashboard':'/dashboard').then(setData).catch(e=>setError(e.message))},[admin])
  if(error)return <div className="alert">{error}</div>
  if(!data)return <p>Loading dashboard...</p>
  const stats=admin?[['Registered Users',data.totalUsers,Users,'blue'],['Properties',data.totalProperties,Building2,'cyan'],['Tax Collected',fmt(data.totalCollected),CreditCard,'green'],['Pending Tax',fmt(data.pendingTax),Receipt,'orange']]:[['Registered Properties',data.properties?.length||0,Building2,'blue'],['Total Tax Due',fmt(data.totalDue),Receipt,'orange'],['Paid Tax',fmt(data.paid),CreditCard,'green'],['Available Receipts',data.receipts?.length||0,FileText,'cyan']]
  const chartData=admin?(data.monthly||[]):[]
  return <>
    <div className="page-heading"><div><span>{admin?'Administration':'Personal Dashboard'}</span><h1>{admin?'System overview':'Welcome, '+(data.user?.name||'Citizen')+'!'}</h1></div></div>
    <div className="stats-grid">{stats.map(s=><StatCard key={s[0]} label={s[0]} value={s[1]} icon={s[2]} color={s[3]}/>)}</div>
    {admin?<div className="grid-2">
      <article className="panel"><h3>Monthly Tax Collection</h3><div className="chart"><ResponsiveContainer><BarChart data={chartData}><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="value" fill="#1565c0" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></article>
      <article className="panel"><h3>Payment Status</h3><div className="chart"><ResponsiveContainer><PieChart><Pie data={[{name:'Paid',value:data.totalCollected},{name:'Pending',value:data.pendingTax}]} dataKey="value" nameKey="name" innerRadius={55}><Cell fill="#20a464"/><Cell fill="#e7a52b"/></Pie><Tooltip/></PieChart></ResponsiveContainer></div></article>
    </div>:<>
      <div className="grid-2">
        <article className="panel"><h3>Property status</h3>{data.properties?.length?<div className="property-row">{data.properties.map(p=><div key={p._id}><Building2/><div><strong>{p.propertyId}</strong><small>{p.propertyAddress}</small></div><b className={p.status==='approved'?'status paid':'status pending'}>{p.status}</b></div>)}</div>:<p>No properties yet.</p>}</article>
        <article className="panel action-panel"><h3>Dashboard actions</h3><div><Link className="btn btn-outline" to="/property">View Property</Link><Link className="btn btn-outline" to="/pay">Pay House Tax</Link><Link className="btn btn-outline" to="/history">Payment History</Link><Link className="btn btn-outline" to="/receipts">Download Receipt</Link></div></article>
      </div>
      <article className="panel"><h3>Payment history</h3><HistoryTable payments={data.payments||[]}/></article>
    </>}
  </>
}

function PropertyPage(){
  const [properties,setProperties]=useState([]);const [form,setForm]=useState({propertyAddress:'',wardNumber:'',propertyType:'Residential',buildingArea:'',ownerName:''});const [msg,setMsg]=useState('')
  const load=()=>api('/properties').then(setProperties);useEffect(()=>{load()},[])
  const submit=async e=>{e.preventDefault();try{await api('/properties',{method:'POST',body:JSON.stringify(form)});setMsg('Property submitted for verification');load()}catch(e){setMsg(e.message)}}
  return <><div className="page-heading"><div><span>Property Management</span><h1>My Properties</h1></div></div>{msg&&<div className="alert success">{msg}</div>}<div className="grid-2"><article className="panel"><h3>Register property</h3><form className="form-grid" onSubmit={submit}><label>Owner name<input required value={form.ownerName} onChange={e=>setForm({...form,ownerName:e.target.value})}/></label><label>Property address<input required value={form.propertyAddress} onChange={e=>setForm({...form,propertyAddress:e.target.value})}/></label><label>Ward number<input required value={form.wardNumber} onChange={e=>setForm({...form,wardNumber:e.target.value})}/></label><label>Property type<select value={form.propertyType} onChange={e=>setForm({...form,propertyType:e.target.value})}><option>Residential</option><option>Commercial</option></select></label><label>Building area (sq ft)<input type="number" required value={form.buildingArea} onChange={e=>setForm({...form,buildingArea:e.target.value})}/></label><button className="btn btn-primary">Submit for Verification</button></form></article><article className="panel"><h3>Registered properties</h3>{properties.map(p=><div className="property-row" key={p._id}><div><Building2/><div><strong>{p.propertyId}</strong><small>{p.propertyAddress}</small></div><b className={`status ${p.status==='approved'?'paid':'pending'}`}>{p.status}</b></div></div>)}</article></div></>
}

function TaxPage(){
  const [taxes,setTaxes]=useState([])
  const [error,setError]=useState('')
  useEffect(()=>{api('/taxes').then(setTaxes).catch(e=>setError(e.message))},[])
  return <><div className="page-heading"><div><span>Tax Assessment</span><h1>House Tax Details</h1></div></div><article className="panel">{error?<div className="alert">{error}</div>:taxes.length?taxes.map(t=><div className="tax-detail" key={t._id}><div><small>Assessment year</small><strong>{t.assessmentYear}</strong></div><div><small>Base tax</small><strong>{fmt(t.currentYearTax)}</strong></div><div><small>Penalty</small><strong>{fmt(t.penalty)}</strong></div><div><small>Total due</small><strong>{fmt(t.totalAmount)}</strong></div><b className={`status ${t.status==='paid'?'paid':'pending'}`}>{t.status}</b></div>):<p>No tax assessments available yet. Assessments are created after an administrator approves a property.</p>}</article></>
}

function PayPage(){
  const [taxes,setTaxes]=useState([]);const [selected,setSelected]=useState('');const [status,setStatus]=useState('');const [error,setError]=useState('');const [paying,setPaying]=useState(false)
  useEffect(()=>api('/taxes').then(d=>{const unpaid=d.filter(t=>t.status!=='paid');setTaxes(unpaid);setSelected(unpaid[0]?._id||'')}).catch(e=>setError(e.message)),[])
  const tax=taxes.find(t=>t._id===selected)
  const pay=async()=>{
    setPaying(true);setError('');setStatus('')
    try{
      const d=await api('/payments/sandbox',{method:'POST',body:JSON.stringify({taxId:selected,method:'UPI'})})
      const remaining=taxes.filter(t=>t._id!==selected)
      setTaxes(remaining);setSelected(remaining[0]?._id||'')
      setStatus(`Payment verified successfully. Receipt ${d.receipt.receiptNumber}`)
    }catch(e){setError(e.message)}finally{setPaying(false)}
  }
  return <><div className="page-heading"><div><span>Secure Payment</span><h1>Pay House Tax</h1></div></div><div className="payment-layout"><article className="panel"><h3>Select tax assessment</h3>{error&&<div className="alert">{error}</div>}{taxes.length?<select value={selected} onChange={e=>setSelected(e.target.value)}>{taxes.map(t=><option key={t._id} value={t._id}>{t.assessmentYear} - {t.propertyId?.propertyId||'Property'}</option>)}</select>:!error&&<p>No unpaid tax assessments available. Assessments appear after an administrator approves a property.</p>}{tax&&<div className="tax-breakdown"><div><span>Previous pending</span><strong>{fmt(tax.previousPending)}</strong></div><div><span>Current year tax</span><strong>{fmt(tax.currentYearTax)}</strong></div><div><span>Late penalty</span><strong>{fmt(tax.penalty)}</strong></div><div className="total"><span>Total payable</span><strong>{fmt(tax.totalAmount)}</strong></div></div>}<button className="btn btn-primary" disabled={!tax||paying} onClick={pay}>{paying?'Processing...':'Pay securely'}</button>{status&&<div className="alert success">{status}</div>}</article><aside className="secure-box"><CreditCard/><h3>Sandbox payment</h3><p>No real card is charged. The server verifies and creates a receipt for this demonstration.</p></aside></div></>
}

function HistoryTable({payments=[]}){return <div className="table-wrap"><table><thead><tr><th>Transaction</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead><tbody>{payments.length?payments.map(p=><tr key={p._id}><td>{p.transactionId}</td><td>{new Date(p.createdAt).toLocaleDateString()}</td><td>{fmt(p.amount)}</td><td><b className={`status ${p.status==='success'?'paid':'pending'}`}>{p.status}</b></td></tr>):<tr><td colSpan="4">No payments found.</td></tr>}</tbody></table></div>}
function HistoryPage(){
  const [payments,setPayments]=useState([])
  const [error,setError]=useState('')
  useEffect(()=>{api('/payments').then(setPayments).catch(e=>setError(e.message))},[])
  return <><div className="page-heading"><h1>Payment History</h1></div>{error?<div className="alert">{error}</div>:<article className="panel"><HistoryTable payments={payments}/></article>}</>
}
function ReceiptsPage(){
  const [receipts,setReceipts]=useState([])
  const [error,setError]=useState('')
  useEffect(()=>{api('/receipts').then(setReceipts).catch(e=>setError(e.message))},[])
  const download=async receipt=>{
    setError('')
    try{
      const token=localStorage.getItem('tax_token')
      const response=await fetch(`${API}/receipts/${receipt._id}/pdf`,{headers:token?{Authorization:`Bearer ${token}`}:{}})
      if(!response.ok){
        const data=await response.json()
        throw new Error(data.message||'Receipt download failed')
      }
      const url=URL.createObjectURL(await response.blob())
      const link=document.createElement('a')
      link.href=url
      link.download=`${receipt.receiptNumber}.pdf`
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(()=>URL.revokeObjectURL(url),1000)
    }catch(e){setError(e.message)}
  }
  return <><div className="page-heading"><h1>Payment Receipts</h1></div>{error&&<div className="alert">{error}</div>}{receipts.length?<div className="receipt-grid">{receipts.map(r=><article className="receipt-card" key={r._id}><Receipt/><div><strong>{r.receiptNumber}</strong><small>{fmt(r.amountPaid)} · {new Date(r.createdAt).toLocaleDateString()}</small></div><button className="btn btn-outline" onClick={()=>download(r)}>Download PDF</button></article>)}</div>:!error&&<article className="panel"><p>No receipts available yet. Complete a tax payment to get a receipt.</p></article>}</>
}

function AdminUsers(){const [users,setUsers]=useState([]);const load=()=>api('/admin/users').then(setUsers);useEffect(()=>{load()},[]);return <><div className="page-heading"><h1>Manage Users</h1></div><article className="panel"><div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>{users.map(u=><tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.active?'Active':'Inactive'}</td><td><button className="btn btn-small btn-outline" onClick={async()=>{await api(`/admin/users/${u._id}/active`,{method:'PATCH',body:JSON.stringify({active:!u.active})});load()}}>{u.active?'Deactivate':'Activate'}</button></td></tr>)}</tbody></table></div></article></>}
function AdminProperties(){const [properties,setProperties]=useState([]);const load=()=>api('/admin/properties').then(setProperties);useEffect(()=>{load()},[]);return <><div className="page-heading"><h1>Manage Properties</h1></div><article className="panel"><div className="table-wrap"><table><thead><tr><th>Property ID</th><th>Owner</th><th>Ward</th><th>Status</th><th>Action</th></tr></thead><tbody>{properties.map(p=><tr key={p._id}><td>{p.propertyId}</td><td>{p.ownerName}</td><td>{p.wardNumber}</td><td>{p.status}</td><td><button className="btn btn-small btn-outline" onClick={async()=>{await api(`/admin/properties/${p._id}/verify`,{method:'PATCH',body:JSON.stringify({status:'approved'})});load()}}>Approve</button></td></tr>)}</tbody></table></div></article></>}
function AdminGeneric({title,type}){const [rows,setRows]=useState([]);useEffect(()=>api(`/admin/${type}`).then(setRows).catch(()=>setRows([])),[type]);return <><div className="page-heading"><h1>{title}</h1></div><article className="panel"><div className="table-wrap"><table><thead><tr>{Object.keys(rows[0]||{name:'No records'}).filter(k=>k!=='_id').slice(0,5).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r._id}>{Object.entries(r).filter(([k])=>k!=='_id').slice(0,5).map(([k,v])=><td key={k}>{typeof v==='object'?JSON.stringify(v):String(v)}</td>)}</tr>)}</tbody></table></div></article></>}

export default function App(){
  return <BrowserRouter><Routes>
    <Route path="/" element={<Home/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/register" element={<AuthPage mode="register"/>}/>
    <Route path="/admin-login" element={<AuthPage mode="admin"/>}/>
    <Route path="/dashboard" element={<Protected><Dashboard/></Protected>}/><Route path="/property" element={<Protected><PropertyPage/></Protected>}/><Route path="/taxes" element={<Protected><TaxPage/></Protected>}/><Route path="/pay" element={<Protected><PayPage/></Protected>}/><Route path="/history" element={<Protected><HistoryPage/></Protected>}/><Route path="/receipts" element={<Protected><ReceiptsPage/></Protected>}/>
    <Route path="/admin" element={<Protected admin><Dashboard admin/></Protected>}/><Route path="/admin/users" element={<Protected admin><AdminUsers/></Protected>}/><Route path="/admin/properties" element={<Protected admin><AdminProperties/></Protected>}/><Route path="/admin/taxes" element={<Protected admin><AdminGeneric title="Manage House Tax" type="taxes"/></Protected>}/><Route path="/admin/payments" element={<Protected admin><AdminGeneric title="Manage Payments" type="payments"/></Protected>}/><Route path="/admin/reports" element={<Protected admin><AdminGeneric title="Tax Reports" type="payments"/></Protected>}/><Route path="/admin/settings" element={<Protected admin><AdminGeneric title="System Settings" type="users"/></Protected>}/>
  </Routes></BrowserRouter>
}
