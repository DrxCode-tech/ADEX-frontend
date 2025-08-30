import { db } from "./firebaseConfig.js";
import {
  getDoc,
  collection,
  doc,
  setDoc,
  arrayUnion,
} from "https://www.gstatic.com/firebasejs/11.5.0/firebase-firestore.js";

//init inputs...
const Course = document.getElementById('course');
const RegNm = document.getElementById('regnm');
const Dept = document.getElementById('dept');
const Time = document.getElementById('date');
const Submit = document.getElementById('button');
const status = document.getElementById('status');
const backTick = document.querySelector('.back-tick');

backTick.addEventListener('click',()=>{
  backTick.style.background = 'green';
  backTick.style.padding = '10px 5px';
  backTick.style.borderRadius = '5px'
  window.location.href = 'index.html';
})

const trueTxt = `
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="24" height="24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
  successfully mark Attendance.
`;

//status code
let timeout;
function statusDisplay(state,txt){
  clearInterval(timeout);
  status.innerHTML = txt;
  status.style.top = '3%';
  status.style.color = state ? 'green' : 'red';
  
  timeout = setTimeout(()=>{
    status.style.top = '-100%';
  },4000)
}

document.addEventListener('DOMContentLoaded',()=>{
  let txt = `
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="24" height="24"><path stroke-linecap="round" stroke-linejoin="round" d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
    You are offline! 
  `;
  if(!navigator.onLine) return statusDisplay(false,txt);
});

//verify signUp
async function verify(reg,dept){
  const collect = collection(db,'user_100','department',dept);
  
  try{
    const snapUsers = await getDoc(collect);
    
    if(snapUsers.empty) return statusDisplay(false,'No users for this department');
    
    for(const student of snapUsers){
      if(student.data().regNm === reg) return {
        nam : student.data().name,
        reg : reg,
      };
    };
    
    statusDisplay(false,'User has not created an account!');
    return false;
  }catch(err){
    statusDisplay(false,'Error internet connection!');
    return false;
  }
}

//submit attendance
async function markAttd(course,reg,dept,date){
  const verified = await verify(reg,dept);
  if(!verified) return ;
  
  const docm = doc(db,course,`${course}_${date}`);
  const userData = {
    name : verified.nam,
    regNm : verified.reg,
  };
  try{
    await setDoc(docm,{
      [dept]:arrayUnion(userData)
    },{merge : true});
    statusDisplay(true,trueTxt);
  }catch(err){
    console.error('Error marking attendance',err.message)
    return statusDisplay(false,'Error making attendance....check internet connection')
  }
  
}

Submit.addEventListener('click',async (e)=>{
  e.preventDefault();
  
  const course = Course.value;
  const regNm = RegNm.value;
  const dept = Dept.value;
  const time = Time.value;
  
  //checking inputs
  if(!course && !regNm && !dept && !time) return status(false,'please,make sure all inputs are filled');
  
  try{
    await markAttd(regNm,dept);
  }catch(err){
    console.error('Error trying to mark');
  }
});
