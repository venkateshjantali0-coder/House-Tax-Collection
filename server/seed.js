require('dotenv').config()
const mongoose=require('mongoose')
const bcrypt=require('bcryptjs')
const {User,Property,TaxAssessment}=require('./models')

async function seed(){
 await mongoose.connect(process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/digital_house_tax')
 await Promise.all([User.deleteMany({}),Property.deleteMany({}),TaxAssessment.deleteMany({})])
 const admin=await User.create({name:'System Administrator',email:'admin@housetax.gov',password:await bcrypt.hash('Admin@123',10),role:'admin',active:true})
 const user=await User.create({name:'Demo Citizen',email:'citizen@example.com',password:await bcrypt.hash('User@123',10),mobile:'9876543210',address:'Bagalkot, Karnataka',role:'user',active:true})
 const property=await Property.create({propertyId:'PROP-1001',assessmentNumber:'ASN-2026-1001',ownerName:user.name,owner:user._id,propertyAddress:'12, Gandhi Nagar, Bagalkot',wardNumber:'7',propertyType:'Residential',buildingArea:1200,status:'approved'})
 await TaxAssessment.create({propertyId:property._id,owner:user._id,assessmentYear:'2026-2027',previousPending:1200,currentYearTax:3800,penalty:0,totalAmount:5000,dueDate:new Date('2026-12-31'),status:'pending'})
 console.log('Seeded demo users. Admin: admin@housetax.gov / Admin@123 — User: citizen@example.com / User@123')
 await mongoose.disconnect()
}
seed().catch(e=>{console.error(e);process.exit(1)})
