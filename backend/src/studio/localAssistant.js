import {randomUUID} from 'node:crypto'
import {db} from './catalogue.js'
import {defaults} from '../studioGuide.js'
const live=()=>({revoked:false,expiresAt:{$gt:new Date()}})
export async function initLocalChat(){
  await db('sharedChats').createIndex({expiresAt:1},{expireAfterSeconds:0})
  for(const [key,entry] of Object.entries(defaults))
    await db('answers').updateOne({_id:key},{$setOnInsert:{key,entry,revision:1}},{upsert:true})
}
export const localAssistant = {
  answers:()=>db('answers').find().toArray(),
  async publishAnswer(key,revision,entry,actor){
    if(!revision) return db('answers').insertOne({_id:key,key,entry,actor,revision:1})
    return db('answers').findOneAndUpdate({_id:key,revision},{$set:{entry,actor},$inc:{revision:1}})
  },
  async appendTurn(token,turn){
    const chats=db('sharedChats')
    const at=new Date()
    await chats.updateOne({_id:token},{$setOnInsert:{id:randomUUID(),at,revoked:false,expiresAt:new Date(+at+90*86400000),turns:[],needsReview:false}},{upsert:true})
    return chats.findOneAndUpdate({_id:token,...live(),'turns.id':{$ne:turn.id},'turns.59':{$exists:false}},
      {$push:{turns:turn},$set:{updated:at,...(turn.needsReview?{needsReview:true}:{})}},{projection:{id:1}})
  },
  forgetChat:token=>db('sharedChats').updateOne({_id:token},{$set:{revoked:true,turns:[],needsReview:false},$setOnInsert:{expiresAt:new Date(Date.now()+90*86400000)}},{upsert:true}),
  async conversations(page,review){
    const rows=await db('sharedChats').find({...live(),...(review?{needsReview:true}:{})}).sort({updated:-1}).skip(page*20).limit(21).toArray()
    return rows.map(({id,updated,needsReview,turns})=>({id,at:updated,needsReview,count:turns.length,preview:turns.at(-1).question.slice(0,140),service:turns.at(-1).service}))
  },
  conversation:id=>db('sharedChats').findOne({id,...live()},{projection:{_id:0,at:1,turns:1}})
}
