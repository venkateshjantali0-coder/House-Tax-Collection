const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name: { type:String, required:true }, email:{type:String,required:true,unique:true,lowercase:true},
  password:{type:String,required:true}, mobile:String, address:String, role:{type:String,enum:['user','admin'],default:'user'}, active:{type:Boolean,default:true}
},{timestamps:true})

const propertySchema = new mongoose.Schema({
  propertyId:{type:String,unique:true}, ownerName:String, owner:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  propertyAddress:String, wardNumber:String, propertyType:String, buildingArea:Number,
  assessmentNumber:String, status:{type:String,enum:['pending','approved','rejected'],default:'pending'}
},{timestamps:true})

const taxSchema = new mongoose.Schema({
  propertyId:{type:mongoose.Schema.Types.ObjectId,ref:'Property',required:true},
  owner:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true}, assessmentYear:String,
  previousPending:{type:Number,default:0}, currentYearTax:{type:Number,default:0}, penalty:{type:Number,default:0},
  totalAmount:Number, dueDate:Date, status:{type:String,enum:['pending','paid','overdue'],default:'pending'}
},{timestamps:true})

const paymentSchema = new mongoose.Schema({
  transactionId:{type:String,required:true,unique:true}, tax:{type:mongoose.Schema.Types.ObjectId,ref:'TaxAssessment',required:true},
  property:{type:mongoose.Schema.Types.ObjectId,ref:'Property'}, user:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
  amount:Number, method:String, status:{type:String,enum:['pending','success','failed'],default:'pending'}, verified:Boolean, verificationReference:String
},{timestamps:true})

const receiptSchema = new mongoose.Schema({
  receiptNumber:{type:String,required:true,unique:true}, payment:{type:mongoose.Schema.Types.ObjectId,ref:'Payment',required:true},
  tax:{type:mongoose.Schema.Types.ObjectId,ref:'TaxAssessment'}, property:{type:mongoose.Schema.Types.ObjectId,ref:'Property'},
  owner:{type:mongoose.Schema.Types.ObjectId,ref:'User'}, amountPaid:Number, penaltyAmount:Number, status:{type:String,default:'PAID'}
},{timestamps:true})

const notificationSchema = new mongoose.Schema({user:{type:mongoose.Schema.Types.ObjectId,ref:'User'},title:String,message:String,read:{type:Boolean,default:false}},{timestamps:true})
const awarenessSchema = new mongoose.Schema({title:String,body:String,published:{type:Boolean,default:true}},{timestamps:true})
const auditSchema = new mongoose.Schema({actor:{type:mongoose.Schema.Types.ObjectId,ref:'User'},action:String,details:Object},{timestamps:true})

module.exports={
  User:mongoose.model('User',userSchema), Property:mongoose.model('Property',propertySchema),
  TaxAssessment:mongoose.model('TaxAssessment',taxSchema), Payment:mongoose.model('Payment',paymentSchema),
  Receipt:mongoose.model('Receipt',receiptSchema), Notification:mongoose.model('Notification',notificationSchema),
  AwarenessContent:mongoose.model('AwarenessContent',awarenessSchema), AuditLog:mongoose.model('AuditLog',auditSchema)
}
