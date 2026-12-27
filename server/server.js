require('dotenv').config()
const express=require('express')
const cors=require('cors')
const bcrypt=require('bcryptjs')
const jwt=require('jsonwebtoken')
const mongoose=require('mongoose')
const PDFDocument=require('pdfkit')
const path=require('path')
const {User,Property,TaxAssessment,Payment,Receipt,Notification,AwarenessContent,AuditLog}=require('./models')

const app=express()
app.use(cors())
app.use(express.json({limit:'1mb'}))
const clientBuild=path.join(__dirname,'../client/dist')
app.use(express.static(clientBuild))

const JWT_SECRET=process.env.JWT_SECRET||'local-development-secret'
const STATIC_ADMIN={email:'admin@housetax.gov',password:'Admin@123',name:'System Administrator'}
let mongoConnected=false
const memory={users:[],properties:[],taxes:[],payments:[],receipts:[],notifications:[],awareness:[],audits:[]}

mongoose.set('strictQuery',false)
mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/digital_house_tax',{serverSelectionTimeoutMS:1500})
  .then(async()=>{mongoConnected=true;await seedMongo();console.log('MongoDB connected')})
  .catch(()=>{console.log('MongoDB unavailable: using demo in-memory store');seedMemory()})

function id(){return new mongoose.Types.ObjectId().toString()}
function oid(){return new mongoose.Types.ObjectId()}

async function seedMongo(){
  if(await User.countDocuments()) return
  const password=await bcrypt.hash('Admin@123',10)
  await User.create({name:'System Administrator',email:'admin@housetax.gov',password,mobile:'9999999999',address:'Municipal Office',role:'admin'})
  await seedMemory(false)
}

async function seedMemory(mongoCreate=true){
  if(memory.users.length)return
  const hash=await bcrypt.hash('Admin@123',10)
  memory.users.push({_id:id(),name:'System Administrator',email:'admin@housetax.gov',password:hash,mobile:'9999999999',address:'Municipal Office',role:'admin',active:true,createdAt:new Date()})
  if(mongoCreate){
    const demoHash=await bcrypt.hash('User@123',10)
    const uid=id();memory.users.push({_id:uid,name:'Demo Citizen',email:'citizen@example.com',password:demoHash,mobile:'9876543210',address:'Bagalkot, Karnataka',role:'user',active:true,createdAt:new Date()})
    const pid=id();memory.properties.push({_id:pid,propertyId:'PROP-1001',assessmentNumber:'ASN-2026-1001',ownerName:'Demo Citizen',owner:uid,propertyAddress:'12, Gandhi Nagar, Bagalkot',wardNumber:'7',propertyType:'Residential',buildingArea:1200,status:'approved',createdAt:new Date()})
    memory.taxes.push({_id:id(),propertyId:pid,owner:uid,assessmentYear:'2026-2027',previousPending:1200,currentYearTax:3800,penalty:0,totalAmount:5000,dueDate:new Date('2026-12-31'),status:'pending',createdAt:new Date()})
  }
  if(mongoConnected&&!await User.findOne({email:'citizen@example.com'})){
    const demoHash=await bcrypt.hash('User@123',10)
    const u=await User.create({name:'Demo Citizen',email:'citizen@example.com',password:demoHash,mobile:'9876543210',address:'Bagalkot, Karnataka',role:'user'})
    const p=await Property.create({propertyId:'PROP-1001',assessmentNumber:'ASN-2026-1001',ownerName:u.name,owner:u._id,propertyAddress:'12, Gandhi Nagar, Bagalkot',wardNumber:'7',propertyType:'Residential',buildingArea:1200,status:'approved'})
    await TaxAssessment.create({propertyId:p._id,owner:u._id,assessmentYear:'2026-2027',previousPending:1200,currentYearTax:3800,penalty:0,totalAmount:5000,dueDate:new Date('2026-12-31'),status:'pending'})
  }
}

function auth(req,res,next){
  const header=req.headers.authorization
  if(!header?.startsWith('Bearer '))return res.status(401).json({message:'Authentication required'})
  try{req.user=jwt.verify(header.slice(7),JWT_SECRET);next()}catch{return res.status(401).json({message:'Invalid or expired token'})}
}
function admin(req,res,next){if(req.user.role!=='admin')return res.status(403).json({message:'Administrator access required'});next()}
function sign(user){return jwt.sign({sub:String(user._id),id:String(user._id),role:user.role,name:user.name,email:user.email},JWT_SECRET,{expiresIn:'8h'})}
function publicUser(u){return {_id:u._id,name:u.name,email:u.email,role:u.role,mobile:u.mobile,address:u.address,active:u.active}}

app.post('/api/auth/register',async(req,res)=>{
  const {name,email,password,mobile,address}=req.body
  if(!name||!email||!password)return res.status(400).json({message:'Name, email and password are required'})
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({message:'Invalid email format'})
  if(password.length<6)return res.status(400).json({message:'Password must be at least 6 characters'})
  try{
    const hashed=await bcrypt.hash(password,10)
    if(mongoConnected){
      if(await User.findOne({email:email.toLowerCase()}))return res.status(409).json({message:'Email is already registered'})
      const u=await User.create({name,email,password:hashed,mobile,address,role:'user'})
      return res.status(201).json({token:sign(u),user:publicUser(u)})
    }
    if(memory.users.find(u=>u.email===email.toLowerCase()))return res.status(409).json({message:'Email is already registered'})
    const u={_id:id(),name,email:email.toLowerCase(),password:hashed,mobile,address,role:'user',active:true,createdAt:new Date()}
    memory.users.push(u);res.status(201).json({token:sign(u),user:publicUser(u)})
  }catch(e){res.status(500).json({message:e.message})}
})

app.post('/api/auth/admin/login',async(req,res)=>{
  const {email,password}=req.body
  if(email?.toLowerCase()!==STATIC_ADMIN.email||password!==STATIC_ADMIN.password){
    return res.status(401).json({message:'Invalid administrator credentials'})
  }
  const adminUser={
    _id:'static-administrator',
    name:STATIC_ADMIN.name,
    email:STATIC_ADMIN.email,
    role:'admin',
    active:true
  }
  res.json({token:sign(adminUser),user:publicUser(adminUser)})
})

app.post('/api/auth/login',async(req,res)=>{
  const {email,password}=req.body
  if(mongoConnected){
    const u=await User.findOne({email:(email||'').toLowerCase()})
    if(!u||!(await bcrypt.compare(password,u.password)))return res.status(401).json({message:'Invalid email or password'})
    if(u.role==='admin')return res.status(403).json({message:'Administrators must use the administrator login'})
    if(!u.active)return res.status(403).json({message:'Account is inactive'})
    return res.json({token:sign(u),user:publicUser(u)})
  }
  const u=memory.users.find(x=>x.email===email?.toLowerCase())
  if(!u||!(await bcrypt.compare(password,u.password)))return res.status(401).json({message:'Invalid email or password'})
  if(u.role==='admin')return res.status(403).json({message:'Administrators must use the administrator login'})
  if(!u.active)return res.status(403).json({message:'Account is inactive'})
  res.json({token:sign(u),user:publicUser(u)})
})

app.get('/api/dashboard',auth,async(req,res)=>{
  if(mongoConnected){
    const uid=new mongoose.Types.ObjectId(req.user.id)
    const properties=await Property.find({owner:uid})
    const taxes=await TaxAssessment.find({owner:uid})
    const payments=await Payment.find({user:uid}).sort({createdAt:-1})
    const receipts=await Receipt.find({owner:uid})
    const paid=taxes.filter(t=>t.status==='paid').reduce((n,t)=>n+(t.totalAmount||0),0)
    const totalDue=taxes.reduce((n,t)=>n+(t.status==='paid'?0:t.totalAmount||0),0)
    return res.json({user:publicUser(await User.findById(uid)),properties,taxes,payments,receipts,totalDue,paid})
  }
  const uid=req.user.id
  const properties=memory.properties.filter(p=>String(p.owner)===uid)
  const taxes=memory.taxes.filter(t=>String(t.owner)===uid).map(t=>({...t,propertyId:properties.find(p=>p._id===String(t.propertyId))||null}))
  const payments=memory.payments.filter(p=>String(p.user)===uid)
  const receipts=memory.receipts.filter(r=>String(r.owner)===uid)
  const paid=taxes.filter(t=>t.status==='paid').reduce((n,t)=>n+(t.totalAmount||0),0)
  const totalDue=taxes.reduce((n,t)=>n+(t.status==='paid'?0:t.totalAmount||0),0)
  res.json({user:memory.users.find(u=>u._id===uid),properties,taxes,payments,receipts,totalDue,paid})
})

app.get('/api/properties',auth,async(req,res)=>{
  if(mongoConnected)return res.json(await Property.find({owner:req.user.id}).sort({createdAt:-1}))
  res.json(memory.properties.filter(p=>p.owner===req.user.id||p.owner===req.user.id))
})
app.post('/api/properties',auth,async(req,res)=>{
  const b=req.body
  if(!b.propertyAddress||!b.ownerName)return res.status(400).json({message:'Owner name and address are required'})
  if(mongoConnected){
    const p=await Property.create({propertyId:`PROP-${Date.now().toString().slice(-6)}`,assessmentNumber:`ASN-${Date.now().toString().slice(-8)}`,ownerName:b.ownerName,owner:req.user.id,propertyAddress:b.propertyAddress,wardNumber:b.wardNumber,propertyType:b.propertyType,buildingArea:Number(b.buildingArea),status:'pending'})
    return res.status(201).json(p)
  }
  const p={_id:id(),propertyId:`PROP-${Date.now().toString().slice(-6)}`,assessmentNumber:`ASN-${Date.now().toString().slice(-8)}`,ownerName:b.ownerName,owner:req.user.id,propertyAddress:b.propertyAddress,wardNumber:b.wardNumber,propertyType:b.propertyType,buildingArea:Number(b.buildingArea),status:'pending',createdAt:new Date()}
  memory.properties.push(p);res.status(201).json(p)
})

app.get('/api/taxes',auth,async(req,res)=>{
  if(mongoConnected)return res.json(await TaxAssessment.find({owner:req.user.id}).populate('propertyId'))
  const uid=req.user.id
  res.json(memory.taxes.filter(t=>t.owner===uid).map(t=>({...t,propertyId:memory.properties.find(p=>p._id===t.propertyId)||null})))
})

app.get('/api/payments',auth,async(req,res)=>{
  if(mongoConnected)return res.json(await Payment.find({user:req.user.id}).sort({createdAt:-1}))
  res.json(memory.payments.filter(p=>p.user===req.user.id).sort((a,b)=>b.createdAt-a.createdAt))
})

app.post('/api/payments/sandbox',auth,async(req,res)=>{
  const {taxId,method='sandbox'}=req.body
  if(mongoConnected){
    const tax=await TaxAssessment.findOne({_id:taxId,owner:req.user.id})
    if(!tax||tax.status==='paid')return res.status(400).json({message:'Tax assessment is not payable'})
    const existing=await Payment.findOne({tax:tax._id,status:'success'})
    if(existing)return res.status(409).json({message:'This assessment has already been paid'})
    const transactionId=`TXN-SBX-${Date.now()}`
    const payment=await Payment.create({transactionId,tax:tax._id,property:tax.propertyId,user:req.user.id,amount:tax.totalAmount,method,status:'success',verified:true,verificationReference:`sandbox_verified_${Date.now()}`})
    tax.status='paid';await tax.save()
    const property=await Property.findById(tax.propertyId)
    const receipt=await Receipt.create({receiptNumber:`RCP-${Date.now()}-${String(payment._id).slice(-4).toUpperCase()}`,payment:payment._id,tax:tax._id,property:property?._id,owner:req.user.id,amountPaid:tax.totalAmount,penaltyAmount:tax.penalty,status:'PAID'})
    return res.status(201).json({payment,receipt})
  }
  const tax=memory.taxes.find(t=>t._id===taxId&&t.owner===req.user.id)
  if(!tax||tax.status==='paid')return res.status(400).json({message:'Tax assessment is not payable'})
  const transactionId=`TXN-SBX-${Date.now()}`
  const payment={_id:id(),transactionId,tax:tax._id,property:tax.propertyId,user:req.user.id,amount:tax.totalAmount,method,status:'success',verified:true,createdAt:new Date()}
  memory.payments.push(payment);tax.status='paid'
  const receipt={_id:id(),receiptNumber:`RCP-${Date.now()}-${payment._id.slice(-4).toUpperCase()}`,payment:payment._id,tax:tax._id,property:tax.propertyId,owner:req.user.id,amountPaid:tax.totalAmount,penaltyAmount:tax.penalty,status:'PAID',createdAt:new Date()}
  memory.receipts.push(receipt)
  res.status(201).json({payment,receipt})
})

app.get('/api/receipts',auth,async(req,res)=>{
  if(mongoConnected)return res.json(await Receipt.find({owner:req.user.id}).sort({createdAt:-1}).populate('payment property'))
  res.json(memory.receipts.filter(r=>r.owner===req.user.id))
})

app.get('/api/receipts/:id/pdf',auth,async(req,res)=>{
  let receipt
  if(mongoConnected)receipt=await Receipt.findOne({_id:req.params.id,owner:req.user.id}).populate('property payment')
  else receipt=memory.receipts.find(r=>r._id===req.params.id&&r.owner===req.user.id)
  if(!receipt)return res.status(404).json({message:'Receipt not found'})
  res.setHeader('Content-Type','application/pdf');res.setHeader('Content-Disposition',`inline; filename="${receipt.receiptNumber}.pdf"`)
  const doc=new PDFDocument({margin:50});doc.pipe(res)
  doc.fontSize(20).text(process.env.MUNICIPALITY_NAME||'Digital Municipal Corporation',{align:'center'})
  doc.moveDown().fontSize(16).text('DIGITAL HOUSE TAX PAYMENT RECEIPT',{align:'center'})
  doc.moveDown().fontSize(11)
  const property=mongoConnected?receipt.property:memory.properties.find(p=>p._id===receipt.property)
  const owner=mongoConnected?await User.findById(receipt.owner):memory.users.find(u=>u._id===receipt.owner)
  doc.text(`Receipt Number: ${receipt.receiptNumber}`).text(`Transaction ID: ${receipt.payment?.transactionId||receipt.payment}`).text(`Payment Date: ${new Date(receipt.createdAt||Date.now()).toLocaleString()}`)
  doc.moveDown().text(`Property ID: ${property?.propertyId||'-'}`).text(`Assessment Number: ${property?.assessmentNumber||'-'}`).text(`Owner Name: ${owner?.name||property?.ownerName||'-'}`).text(`Property Address: ${property?.propertyAddress||'-'}`).text(`Ward Number: ${property?.wardNumber||'-'}`)
  doc.moveDown().text(`Penalty Amount: INR ${receipt.penaltyAmount||0}`).text(`Amount Paid: INR ${receipt.amountPaid}`).text('Payment Status: PAID',{underline:true})
  doc.moveDown(2).text('Authorized Digital Signature: ____________________',{align:'right'})
  doc.end()
})

app.get('/api/admin/dashboard',auth,admin,async(req,res)=>{
  if(mongoConnected){
    const [totalUsers,totalProperties,totalPayments,pendingTaxes,successfulPayments]=await Promise.all([User.countDocuments({role:'user'}),Property.countDocuments(),Payment.countDocuments(),TaxAssessment.countDocuments({status:'pending'}),Payment.find({status:'success'})])
    const totalCollected=successfulPayments.reduce((n,p)=>n+(p.amount||0),0)
    const pendingTaxDocs=await TaxAssessment.find({status:'pending'})
    const pendingTax=pendingTaxDocs.reduce((n,t)=>n+(t.totalAmount||0),0)
    const failedPayments=await Payment.countDocuments({status:'failed'})
    return res.json({totalUsers,totalProperties,totalCollected,pendingTax,totalSuccessful:successfulPayments.length,totalFailed:failedPayments,taxCompliance:totalProperties?Math.round((successfulPayments.length/totalProperties)*100):0,monthly:[{name:'Jan',value:0},{name:'Feb',value:0},{name:'Mar',value:0},{name:'Apr',value:0},{name:'May',value:0},{name:'Jun',value:0}]})
  }
  const totalUsers=memory.users.filter(u=>u.role==='user').length
  const successful=memory.payments.filter(p=>p.status==='success')
  const totalCollected=successful.reduce((n,p)=>n+p.amount,0)
  const pendingTax=memory.taxes.filter(t=>t.status!=='paid').reduce((n,t)=>n+t.totalAmount,0)
  res.json({totalUsers,totalProperties:memory.properties.length,totalCollected,pendingTax,totalSuccessful:successful.length,totalFailed:memory.payments.filter(p=>p.status==='failed').length,taxCompliance:memory.properties.length?Math.round((successful.length/memory.properties.length)*100):0,monthly:[{name:'Jan',value:0},{name:'Feb',value:0},{name:'Mar',value:0},{name:'Apr',value:0},{name:'May',value:0},{name:'Jun',value:totalCollected}]})
})

app.get('/api/admin/users',auth,admin,async(req,res)=>res.json(mongoConnected?await User.find().select('-password'):memory.users.map(u=>publicUser(u))))
app.patch('/api/admin/users/:id/active',auth,admin,async(req,res)=>{
  if(mongoConnected){const u=await User.findByIdAndUpdate(req.params.id,{active:req.body.active},{new:true});return res.json(publicUser(u))}
  const u=memory.users.find(x=>x._id===req.params.id);if(u)u.active=req.body.active;res.json(u?publicUser(u):{message:'Not found'})
})
app.get('/api/admin/properties',auth,admin,async(req,res)=>res.json(mongoConnected?await Property.find().populate('owner'):memory.properties))
app.patch('/api/admin/properties/:id/verify',auth,admin,async(req,res)=>{
  const status=req.body.status||'approved'
  if(mongoConnected){
    const p=await Property.findByIdAndUpdate(req.params.id,{status},{new:true})
    if(!p)return res.status(404).json({message:'Property not found'})
    if(status==='approved'&&!await TaxAssessment.findOne({propertyId:p._id})){
      await TaxAssessment.create({propertyId:p._id,owner:p.owner,assessmentYear:'2026-2027',previousPending:1200,currentYearTax:3800,penalty:0,totalAmount:5000,dueDate:new Date('2026-12-31'),status:'pending'})
    }
    return res.json(p)
  }
  const p=memory.properties.find(x=>x._id===req.params.id)
  if(!p)return res.status(404).json({message:'Property not found'})
  p.status=status
  if(status==='approved'&&!memory.taxes.some(t=>t.propertyId===p._id)){
    memory.taxes.push({_id:id(),propertyId:p._id,owner:p.owner,assessmentYear:'2026-2027',previousPending:1200,currentYearTax:3800,penalty:0,totalAmount:5000,dueDate:new Date('2026-12-31'),status:'pending',createdAt:new Date()})
  }
  res.json(p)
})
app.get('/api/admin/taxes',auth,admin,async(req,res)=>res.json(mongoConnected?await TaxAssessment.find().populate('propertyId'):memory.taxes))
app.get('/api/admin/payments',auth,admin,async(req,res)=>res.json(mongoConnected?await Payment.find().sort({createdAt:-1}).populate('user property'):memory.payments))

app.get(/.*/,(req,res,next)=>{
  if(req.path==='/api'||req.path.startsWith('/api/'))return next()
  res.sendFile(path.join(clientBuild,'index.html'),err=>{if(err)next(err)})
})

const port=process.env.PORT||5000
app.listen(port,()=>console.log(`House Tax API running on http://localhost:${port}`))
