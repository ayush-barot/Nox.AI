const add=document.getElementById('add'),count=document.getElementById('count');if(add&&count){let n=0;add.addEventListener('click',()=>{count.textContent=String(++n)});}
