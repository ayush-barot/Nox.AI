/* Desktop retains its phone-sized preview. A real touch device uses Nox in the
   top-level document, avoiding iframe keyboard, login and storage restrictions. */
(()=>{
  'use strict'
  if(window.top!==window)return
  const phone=matchMedia('(pointer: coarse) and (max-device-width: 1024px)').matches
  if(phone)location.replace('/')
})()
