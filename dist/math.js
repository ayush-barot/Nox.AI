// Explicit arithmetic only. No eval, JS execution or natural-language guesses.
const NoxMath=(()=>{
 function calculate(input,previous){
  let match=String(input).trim().replace(/[.!]$/,'').match(/^(multiply|divide) (?:that|it) by (-?\d+(?:\.\d+)?)\??$/i)
  if(match&&previous?.source==='Arithmetic calculator'){
   const prior=previous.content.match(/ = (-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)$/i)
   const value=prior?Number(prior[1]):NaN
   if(Number.isFinite(value)){
    const n=Number(match[2]),op=match[1].toLowerCase(),result=op==='multiply'?value*n:op==='divide'?value/n:op==='add'?value+n:value-n
    return Number.isFinite(result)?{expression:`(${value}) ${{multiply:'*',divide:'/',add:'+',subtract:'-'}[op]} (${n})`,value:Number(result.toPrecision(14))}:{expression:String(input),error:'Division by zero or out-of-range result'}
   }
  }
  let expression=String(input).trim().replace(/^(?:calculate|compute|what is)\s+/i,'').replace(/[?=]\s*$/,'').replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-')
  if(/^\d{4}-\d{1,2}-\d{1,2}$/.test(expression)&&!/^\s*(?:calculate|compute|what is)\b/i.test(input))return null
  if(expression.length>180||!/[+*/^()-]/.test(expression)||!/^[\d.\s+*/^()-]+$/.test(expression))return null
  const t=expression.match(/(?:\d+(?:\.\d*)?|\.\d+)|[+*/^()-]/g)||[];let i=0,depth=0
  if(t.length>100)return null
  function atom(){if(++depth>50)throw Error('Expression too deep');let v,token=t[i++];if(token==='('){v=sum();if(t[i++]!==')')throw Error('Missing closing parenthesis')}else if(/^\d|^\.\d/.test(token||'')){v=Number(token)}else throw Error('Expected number');depth--;return v}
  function power(){let a=atom();if(t[i]==='^'){i++;a=a**unary()}return a}
  function unary(){if(t[i]==='-'||t[i]==='+'){let sign=t[i++];return sign==='-'?-unary():unary()}return power()}
  function product(){let a=unary();while(t[i]==='*'||t[i]==='/'){let op=t[i++],b=unary();if(op==='/'&&b===0)throw Error('Division by zero');a=op==='*'?a*b:a/b}return a}
  function sum(){let a=product();while(t[i]==='+'||t[i]==='-'){let op=t[i++],b=product();a=op==='+'?a+b:a-b}return a}
  try{let value=sum();if(i!==t.length||!Number.isFinite(value))throw Error('Invalid or out-of-range expression');return {expression,value:Number(value.toPrecision(14))}}catch(e){return {expression,error:e.message}}
 }
 return {calculate}
})()
if(typeof module!=='undefined')module.exports=NoxMath
